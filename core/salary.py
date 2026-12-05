"""Parse disclosed pay without assuming hours, pay periods or bonus inclusion."""
from decimal import Decimal
import re
from unicodedata import normalize

NUMBER = r'\d+(?:\.\d+)?'
UNIT = r'(?:k|w|千元?|万元?|元)'
AMOUNT = rf'(?P<low>{NUMBER})\s*(?P<lu>{UNIT})?(?:\s*[-–—~至到]\s*(?P<high>{NUMBER})\s*(?P<hu>{UNIT})?)?'
PREFIX = {'月薪': 'month', '年薪': 'year', '日薪': 'day', '时薪': 'hour',
          '每月': 'month', '每年': 'year', '每天': 'day', '每小时': 'hour'}
SUFFIX = {'月': 'month', '年': 'year', '天': 'day', '日': 'day', '小时': 'hour', '时': 'hour'}
PAY = re.compile(rf'^(?:约\s*)?(?P<prefix>{"|".join(PREFIX)})?\s*{AMOUNT}'
                 r'\s*(?P<open>以上|起|\+)?\s*(?:/\s*(?P<suffix>小时|月|年|天|日|时))?'
                 r'(?![\d.])', re.I)
SALARY_LABEL = re.compile(r'^\s*(?:薪资|薪酬|工资|薪水|底薪|基础薪资|固定薪资|基本薪资|薪资范围)\s*[:：]?\s*')
MONTHLY_LABEL = re.compile(r'^(?:boss(?:直聘)?\s*(?:标注|显示)?\s*月薪|基本月薪|固定月薪|保底月薪|月薪范围)\s*[:：]?\s*', re.I)
ANNUAL_LABEL = re.compile(r'^(?:年总包|年包|总包|全年总包|年综合薪资|年薪总包)\s*[:：]?\s*', re.I)
COMPREHENSIVE_LABEL = re.compile(r'^(?:综合月薪|综合薪资|综合薪酬|综合收入|综合到手|综合工资|绩效月薪|绩效薪资)\s*[:：]?\s*', re.I)
PERIOD_COLON = re.compile(r'^(月薪|年薪|日薪|时薪|每月|每年|每天|每小时)\s*[:：]\s*')
CONDITIONAL_PAY = re.compile(
    r'视情况|待确认|以实际为准|暂定|预计|不承诺|税费口径不明|试用期|转正后|若|如果|按绩效|'
    r'综合(?:月薪|薪资|薪酬|收入|到手|工资)|含(?:绩效|提成|奖金|补贴|年终)|最高可达|可达|上不封顶|到手约'
)
FOREIGN_CURRENCY = re.compile(r'(?:^|[^a-z])(?:usd|hkd|eur|gbp|sgd|jpy|cad|aud)(?:[^a-z]|$)|[$€£]|美元|美金|港币|港元|欧元|英镑|新币|日元', re.I)
CNY_MARKER = re.compile(r'元|人民币|rmb|¥', re.I)
TAX = re.compile(r'税前|税后|税费口径不明')
FLEX = re.compile(r'奖金|提成|绩效|加班费|补贴|年终奖?')
SCALE = {'k': 1000, '千': 1000, '千元': 1000, 'w': 10000, '万': 10000, '万元': 10000, '元': 1}


def parse_salary(text, *, monthly_context=False, infer_convention=False, corroborate_monthly=True):
    raw = normalize('NFKC', text).strip().lower()
    components = []
    comp_flags = []
    conventional_ranges = []

    # Recognize valid 12..24 salary months across '·14薪', '*14薪', '×14薪', 'x14薪', '14个月薪资'.
    raw_months = [int(x) for x in re.findall(r'(?<![\d.])(\d{1,3})\s*(?:薪|个月(?:薪资|工资))', raw)]
    abnormal_months = any(not (12 <= m <= 24) for m in raw_months)
    months = sorted({m for m in raw_months if 12 <= m <= 24})

    variable = sorted(set(FLEX.findall(raw)))
    tax_basis = sorted(set(TAX.findall(raw)))
    negotiable = bool(re.search(r'(?:^|[;,.。\n])\s*(?:(?:薪资|薪酬|工资|月薪)\s*[:：]?\s*)?面议(?:$|[;,.。\n])', raw))
    contradiction = len(months) > 1 or len(tax_basis) > 1 or abnormal_months

    has_foreign = bool(FOREIGN_CURRENCY.search(raw))
    if has_foreign:
        contradiction |= bool(CNY_MARKER.search(raw))
        return {
            'raw': text, 'components': [], 'salary_months': months[0] if len(months) == 1 else None,
            'variable': variable, 'contradiction': contradiction, 'tax_basis': tax_basis,
            'negotiable': negotiable, 'conditional': True, 'monthly_basis': None,
            'monthly_lower_yuan': None, 'monthly_upper_yuan': None,
            'note': '薪资口径需核实' if contradiction else '非人民币薪资口径，需换算核实',
            'monthly_inference': None,
        }

    # Split clauses including *14薪 / ×14薪 / x14薪 suffixes so '20-30K*14薪' parses cleanly.
    normalized_raw = re.sub(r'(?<=[k元千万w])\s*[*×x]\s*(?=\d{1,3}\s*薪)', '·', raw)
    for clause in re.split(r'[,;。\n·、]+', normalized_raw):
        clause = re.sub(
            r'^\s*(?:\d{1,2}[.)]?\s+|[-*•]\s*)(?=(?:boss|薪资|薪酬|工资|底薪|月薪|年薪|日薪|时薪|综合|年包|总包|基本|固定))',
            '', clause, flags=re.I,
        ).strip()
        is_comprehensive = False
        is_annual_pkg = False

        if ANNUAL_LABEL.match(clause):
            is_annual_pkg = True
            clause = ANNUAL_LABEL.sub('', clause).strip()
        elif COMPREHENSIVE_LABEL.match(clause):
            is_comprehensive = True
            declared_monthly = '月薪' in COMPREHENSIVE_LABEL.match(clause).group(0)
            clause = COMPREHENSIVE_LABEL.sub('', clause).strip()
        else:
            clause = SALARY_LABEL.sub('', clause).strip()
            declared_monthly = bool(MONTHLY_LABEL.match(clause))
            clause = MONTHLY_LABEL.sub('', clause)

        if is_annual_pkg:
            declared_monthly = False

        basis_prefix = TAX.match(clause)
        if basis_prefix:
            clause = clause[basis_prefix.end():].lstrip(' :：')
            if MONTHLY_LABEL.match(clause):
                declared_monthly = True
                clause = MONTHLY_LABEL.sub('', clause)
        clause = PERIOD_COLON.sub(r'\1 ', clause)
        match = PAY.match(clause)
        if not match:
            continue
        tail = clause[match.end():].strip()
        if re.match(r'^(?:薪|年经验|小时|天|%|周|/)', tail):
            continue
        if FLEX.match(tail):
            continue
        # Only recognized tax/variable annotations can trail a disclosed amount.
        if tail and not re.fullmatch(
                r'[\s()（）+:：]*(?:(?:税前|税后)[\s()（）]*)?'
                r'(?:(?:\+|另有|另计|另加|不含|含)[\s()]*(?:奖金|提成|绩效|加班费|补贴|年终奖?)[\s()]*)?', tail):
            if '面议' in tail:
                negotiable = True
            continue
        if re.search(r'含[\s()（）]*(?:奖金|提成|绩效|补贴|年终)', tail):
            is_comprehensive = True

        fields = match.groupdict()
        prefix, suffix = PREFIX.get(fields['prefix']), SUFFIX.get(fields['suffix'])
        if is_annual_pkg:
            contradiction |= bool((prefix or suffix) and (prefix or suffix) != 'year')
            prefix = prefix or 'year'
        if declared_monthly:
            contradiction |= bool((prefix or suffix) and (prefix or suffix) != 'month')
            prefix = prefix or 'month'
        contradiction |= bool(prefix and suffix and prefix != suffix)
        unit = fields['lu'] or fields['hu']
        if not unit:
            continue
        low = Decimal(fields['low']) * SCALE[fields['lu'] or unit]
        high = (Decimal(fields['high'] or fields['low']) * SCALE[fields['hu'] or unit]
                if not fields['open'] else None)
        if low <= 0 or low > 10_000_000 or (high is not None and not low <= high <= 10_000_000):
            contradiction = True
            continue
        inferred = not (suffix or prefix) and monthly_context and unit == 'k'
        if (infer_convention and not (prefix or suffix) and fields['high']
                and unit == 'k' and not fields['open'] and not is_comprehensive):
            conventional_ranges.append((float(low), float(high)))
        comp = {
            'period': suffix or prefix or ('month' if inferred else 'unknown'),
            'period_basis': 'explicit' if suffix or prefix else 'context' if inferred else 'unknown',
            'lower_yuan': float(low),
            'upper_yuan': None if high is None else float(high),
        }
        components.append(comp)
        comp_flags.append({'comprehensive': is_comprehensive, 'annual_pkg': is_annual_pkg, 'unit': unit})

    periods = {}
    for component in components:
        period = component['period']
        prior = periods.get(period)
        if prior and any(prior[key] != component[key] for key in ('lower_yuan', 'upper_yuan')):
            contradiction = True
        if not prior or component['period_basis'] == 'explicit':
            periods[period] = component

    month, year = periods.get('month'), periods.get('year')
    if month and year:
        factor = months[0] if len(months) == 1 else 12
        # The two disclosed amounts can coexist. Flag demonstrably inconsistent ranges.
        mlo, mhi = month['lower_yuan'], month['upper_yuan']
        ylo, yhi = year['lower_yuan'], year['upper_yuan']
        if (mhi is not None and mhi * factor < ylo) or (yhi is not None and yhi < mlo * factor):
            contradiction = True
    if any(period in periods for period in ('day', 'hour')) and (month or year or len(periods) > 1):
        contradiction = True

    any_comprehensive = any(flag['comprehensive'] for flag in comp_flags)
    # K-06: Corroborate BOSS-style '20-30K·14薪' (unknown period) with explicit JD '月薪 20–30K'
    # ONLY when bounds are identical, CNY currency, no comprehensive/package conflict, and no day/hour conflict.
    if 'unknown' in periods and len(periods) > 1:
        unk = periods['unknown']
        can_corroborate = (
            corroborate_monthly
            and month is not None
            and not any_comprehensive
            and not any(p in periods for p in ('day', 'hour'))
            and unk['lower_yuan'] == month['lower_yuan']
            and unk['upper_yuan'] == month['upper_yuan']
            and all(
                c['lower_yuan'] == month['lower_yuan'] and c['upper_yuan'] == month['upper_yuan']
                for c in components if c['period'] == 'unknown'
            )
        )
        if can_corroborate:
            del periods['unknown']
        else:
            contradiction = True

    contradiction |= negotiable and bool(components)
    conditional = bool(components and (CONDITIONAL_PAY.search(raw) or any_comprehensive))
    monthly = month if not contradiction and not conditional else None
    inferred_range = (conventional_ranges[0] if not contradiction and not conditional and
                      set(periods) == {'unknown'} and conventional_ranges
                      and len(set(conventional_ranges)) == 1 else None)
    note = ('按 K 区间推断为月薪，供参考，周期待确认' if inferred_range else
            '薪资口径需核实' if contradiction or conditional else '薪资周期待确认' if 'unknown' in periods
            else '保留标注周期，月薪待确认' if components and not monthly else '')
    return {'raw': text, 'components': components, 'salary_months': months[0] if len(months) == 1 else None,
            'variable': variable, 'contradiction': contradiction, 'tax_basis': tax_basis,
            'negotiable': negotiable, 'conditional': conditional, 'monthly_basis': monthly['period_basis'] if monthly else None,
            'monthly_lower_yuan': monthly['lower_yuan'] if monthly else None,
            'monthly_upper_yuan': monthly['upper_yuan'] if monthly else None, 'note': note,
            'monthly_inference': ({'basis': 'inferred', 'source': 'k_range_with_salary_months' if months else 'k_range',
                                   'lower_yuan': inferred_range[0], 'upper_yuan': inferred_range[1]}
                                  if inferred_range else None)}
