"""Versioned business mapping from validated facts to value, fit and action."""
from decimal import Decimal
from pathlib import Path
import json
import re
from unicodedata import normalize

from core.contracts import Criterion
from core.salary import parse_salary
from core.scoring import summarize
from profile_policy.projection import ActionFacts, action
from profile_policy.requirements import assess
from .db import digest, dump
from .extraction import (LIVE_CONTRACT, SEMANTIC_CONTRACT, SKILLS, explicit_pay_contexts,
                         validate_extraction, validate_semantic_candidate)
from .quarantine import detect_control_instruction, quarantine_jd
from .semantic_review import missing_conditions

LEGACY_SPEC = json.loads((Path(__file__).parents[1] / 'profile_policy/general-v1.json').read_text(encoding='utf-8'))
RELEASE_V1_SPEC = json.loads((Path(__file__).parents[1] / 'profile_policy/general-release-1.json').read_text(encoding='utf-8'))
SPEC = json.loads((Path(__file__).parents[1] / 'profile_policy/general-release-2.json').read_text(encoding='utf-8'))
POLICIES = {spec['version']: spec for spec in (LEGACY_SPEC, RELEASE_V1_SPEC, SPEC)}
POLICY_HASH = digest(dump(SPEC))
ENGINE_VERSION = SPEC['engine_version']
DEGREES = ('博士', '硕士', '本科', '大专', '高中')


def evidence_text(evidence, field):
    anchor = evidence[field.evidence_id]
    return anchor.get('context', anchor['quote'])


def same_years(value):
    match = re.fullmatch(r'([0-9]{1,2})\s*年?', normalize('NFKC', value).strip())
    return int(match[1]) if match else None


def same_degree(value):
    match = re.fullmatch(r'(?:全日制\s*)?(' + '|'.join(DEGREES) + ')', value.strip())
    return match[1] if match else None


def compensation(fields, evidence, metadata, text, *, release=False, confirmed=False, policy_version=None):
    corroborate = policy_version == SPEC['version']
    # K-05: Guard salary metadata field against injected directives (never trust injected pay string).
    meta_tainted = bool(metadata and detect_control_instruction(metadata))
    safe_metadata = '' if meta_tainted else metadata
    disclosed = []
    meanings = set()
    for field in fields:
        if field.field == 'compensation' and field.state in ('stated', 'ambiguous'):
            quote = evidence_text(evidence, field)
            if release:
                quote = re.sub(r'^\s*(?:福利待遇|薪资福利|薪资说明|薪酬说明|薪酬福利|薪资待遇|薪酬待遇|薪资范围|薪酬范围|薪资结构|薪酬与工作方式)\s*[:：]', '', quote)
                context = evidence[field.evidence_id]
                if 'context_end' in context:
                    tail = text[context['end']:context['context_end']]
                    months = re.match(r'^\s*[·*×x，,]\s*(\d{2}\s*薪)', tail, re.I)
                    if months:
                        quote += '·' + months[1]
            disclosed.append(quote)
            meanings.add(field.meaning)
    combined = parse_salary(
        '；'.join(filter(None, [safe_metadata, *disclosed])),
        infer_convention=release,
        corroborate_monthly=corroborate,
    )
    observed = parse_salary(
        '；'.join(filter(None, [safe_metadata, *disclosed, *explicit_pay_contexts(text)])),
        corroborate_monthly=corroborate,
    )
    # Metadata may provide an independent disclosed monthly amount. Disagreement
    # or an ambiguous JD pay condition always prevents a deterministic pay gate.
    # Under general-release-2, BOSS-style metadata (stated_pay) + JD monthly_pay with identical
    # corroborated bounds can coexist cleanly without false conflict when observed has no contradiction.
    meaning_conflict = len(meanings) > 1
    if corroborate and meanings == {'stated_pay', 'monthly_pay'} and not observed['contradiction'] and not observed['conditional'] and observed['monthly_lower_yuan'] is not None:
        meaning_conflict = False
    conflict = meta_tainted or observed['contradiction'] or observed['conditional'] or meaning_conflict
    conflict |= any(f.field == 'compensation' and f.state == 'ambiguous' for f in fields)
    if conflict:
        combined = combined | {'monthly_lower_yuan': None, 'monthly_upper_yuan': None,
                               'monthly_basis': None, 'monthly_inference': None, 'note': '薪资口径需核实'}
    elif confirmed and (inferred := combined['monthly_inference']) == confirmed:
        combined.update(monthly_lower_yuan=inferred['lower_yuan'], monthly_upper_yuan=inferred['upper_yuan'],
                        monthly_basis='user_confirmed', note='用户已确认按月薪口径理解')
    return conflict, combined | {'sources': {'manual_salary_field': bool(safe_metadata), 'jd_evidence': bool(disclosed)}}


def conflicting_requirements(fields, evidence):
    mandatory = [evidence_text(evidence, f) for f in fields if f.meaning == 'mandatory' and f.state == 'stated']
    exempt = [evidence_text(evidence, f) for f in fields if f.meaning == 'not_required' and f.state == 'stated']
    return any(re.search(positive, required) and negative in waiver for positive, negative in (
        (r'\d{1,2}\s*年|经验', '经验'), (r'博士|硕士|本科|大专|高中|学历', '学历')
    ) for required in mandatory for waiver in exempt)


def projection(fields, evidence, profile, salary, *, release=False, city='', omitted=(),
               policy_version=None, quarantine=None):
    requirements = [evidence_text(evidence, f) for f in fields
                    if f.meaning == 'mandatory' and f.state == 'stated']
    unverified_requirements = any(re.search(
        r'无须|无需|不要求|不强制|并非必须|不是硬性|学历不限|优先|加分|或|除外|但需', quote)
        for quote in requirements)
    filtered_reqs = [quote for quote in requirements if not re.search(
        r'无须|无需|不要求|不强制|并非必须|不是硬性|学历不限|优先|加分|或|除外|但需', quote)]
    candidate_skills = {piece.strip().casefold() for piece in re.split(r'[,，;；、\n]', profile['skills']) if piece.strip()}
    skills = {skill for skill in SKILLS if any(re.search(r'(?<![a-z])' + re.escape(skill) + r'(?![a-z])', text, re.I)
                                               for text in filtered_reqs)}
    gaps, matches = [], []
    unknown = ['需人工核对必需条件'] if unverified_requirements else []
    for skill in sorted(skills):
        target = (matches if skill.casefold() in candidate_skills else
                  gaps if profile.get('skills_complete', False) else unknown)
        target.append(skill)
    for quote in filtered_reqs:
        constraint = normalize('NFKC', quote)
        years = re.search(r'(?<![\d.])(\d{1,2})\s*年(?:经验|工作经验|相关经验|及以上|以上)', constraint)
        if not years:
            years = re.search(r'(?:至少|不少于|不低于)\s*(\d{1,2})\s*年(?![半零又])', constraint)
        ambiguous_years = re.search(r'\d\s*年?\s*[-–—~至到]\s*\d|约\s*\d|\d\s*年半|不满|最多|不足', constraint)
        degree_matches = [item for item in DEGREES if item in constraint]
        degree = degree_matches[0] if len(degree_matches) == 1 else None
        if years and not ambiguous_years:
            actual_years = same_years(profile['years'])
            target = unknown if actual_years is None else matches if actual_years >= int(years[1]) else gaps
            target.append(years[1] + ' 年经验')
        elif re.search(r'\d\s*年', constraint):
            unknown.append('年限条件待确认')
        if degree:
            actual = same_degree(profile['education'])
            target = unknown if actual is None else matches if DEGREES.index(actual) <= DEGREES.index(degree) else gaps
            target.append(degree)
        elif degree_matches:
            unknown.append('学历条件待确认')
        if not years and not degree and not any(skill.casefold() in quote.casefold() for skill in skills):
            unknown.append('需人工核对必需条件')
    preferred = [evidence_text(evidence, f) for f in fields
                 if f.meaning == 'preferred' and f.state == 'stated']
    preference_match = any(skill.casefold() in q.casefold() for q in preferred for skill in candidate_skills)
    conflict = unverified_requirements or any(f.field == 'requirements' and f.state == 'ambiguous' for f in fields)
    conflict |= conflicting_requirements(fields, evidence)
    hints = []
    if release:
        # In general-release-2, deterministic OR-alternative clauses (e.g. '必须掌握 SQL 或 Python',
        # tagged state='ambiguous' by extraction) can be evaluated by assess_v2 without being treated
        # as opaque conflict when no conditional/waiver/priority uncertainty exists.
        if policy_version == SPEC['version']:
            alt_ambig_reqs = []
            other_ambig_req = False
            for f in fields:
                if f.field == 'requirements' and f.state == 'ambiguous':
                    q = evidence_text(evidence, f)
                    is_clean_alt = (
                        f.meaning == 'mandatory'
                        and bool(re.search(r'或|二选一|可替代', q))
                        and not re.search(r'可能|预计|待确认|视情况|尚未确定|不一定|或许|暂定|无须|无需|不要求|不强制|并非必须|不是硬性|学历不限|优先|加分|除外|但需', q)
                    )
                    if is_clean_alt:
                        alt_ambig_reqs.append(q)
                    else:
                        other_ambig_req = True
            req_for_assess = [quote for quote in requirements if not re.search(
                r'无须|无需|不要求|不强制|并非必须|不是硬性|学历不限|除外|但需', quote)] + alt_ambig_reqs
            unverified_v2 = any(re.search(
                r'无须|无需|不要求|不强制|并非必须|不是硬性|学历不限|除外|但需', quote) for quote in requirements)
            conflict = unverified_v2 or other_ambig_req
            conflict |= conflicting_requirements(fields, evidence)
        else:
            req_for_assess = filtered_reqs
        matches, gaps, unknown, hints, preference_match = assess(
            req_for_assess, preferred, profile, SKILLS, policy_version=policy_version or SPEC['version']
        )
        if city and profile.get('city') and city.strip() != profile['city'].strip():
            hints.append('岗位城市与资料中的意向城市不同')
        if salary.get('monthly_inference') and salary.get('monthly_basis') != 'user_confirmed':
            hints.append('K 区间的月薪推断仅供参考')
        if conflict:
            unknown.append('筛选条件存在不确定或冲突')
        if set(omitted) & {'mandatory', 'not_required'}:
            unknown.append('部分重要任职条款尚无经核验的模型引文')
    # A contradictory requirement is not a proven gap. An independent
    # confirmed gap still fails even when unrelated information is unknown.
    hard_gap = bool(gaps) and (not conflict or release and not conflicting_requirements(fields, evidence))
    fit = ('gap' if hard_gap else 'U' if conflict or unknown else
           'match' if matches else 'partial' if preference_match else 'U')
    reasons = []
    gate = 'pass'
    minimum = profile['min_monthly_yuan']
    if minimum:
        lo, hi = salary['monthly_lower_yuan'], salary['monthly_upper_yuan']
        if hi is not None and hi < minimum:
            gate = 'fail'
            reasons.append('书面月薪上限低于设定下限')
        elif lo is None or lo < minimum:
            gate = 'unknown'
            reasons.append('月薪是否达到下限待确认')
    avoid_travel = any(text in profile['dealbreakers'] for text in ('不出差', '拒绝出差', '排除出差'))
    travel = {f.meaning for f in fields if f.field == 'schedule' and f.state == 'stated'}
    if avoid_travel and set(omitted) & {'travel_required', 'travel_not_required'}:
        if gate != 'fail':
            gate = 'unknown'
        reasons.append('部分出差条款待核对')
    elif avoid_travel and travel & {'travel_not_required', 'travel_required'} != {'travel_not_required'}:
        if 'travel_required' in travel and 'travel_not_required' not in travel:
            gate = 'fail'
            reasons.append('岗位明确要求出差')
        elif gate != 'fail':
            gate = 'unknown'
            reasons.append('出差条件待确认')
    if hard_gap:
        gate = 'fail'
        reasons.append('已知必需条件存在差距')
    clear_duties = any(f.field == 'duties' and f.state == 'stated' for f in fields)
    intent = ('unknown' if fit == 'U' else 'advance' if fit == 'match' and clear_duties
              and profile['stance'] == 'open' else 'explore')

    # K-05: Conservative post-quarantine decision cap.
    # - Confirmed hard fail/skip MUST stay fail/skip (never downgraded to hold/unknown).
    # - Otherwise auto-recommendation NEVER exceeds hold; gate becomes unknown only if
    #   the quarantined span touched gate-sensitive signals (never overwriting fail).
    if quarantine and quarantine.get('status') == 'quarantined':
        if gate != 'fail':
            if quarantine.get('gate_sensitive') and gate == 'pass':
                # Only escalate gate to unknown when profile actually has active constraints or pay/req sensitivity.
                if minimum or avoid_travel or any(f.field == 'requirements' and f.state != 'unknown' for f in fields):
                    gate = 'unknown'
                    reasons.append('文本含已隔离指令片段，硬门槛条件待人工复核')
            intent = 'unknown'
            unknown.append('已隔离文本中的疑似指令片段，请人工复核后再决定')

    final_action = action(ActionFacts(hard_gate=gate, intent=intent))
    return {'fit': fit, 'gate': gate, 'action': final_action,
            'reasons': reasons, 'matches': matches, 'gaps': gaps, 'unknown': sorted(set(unknown))} | ({'hints': hints} if release else {})


def evaluate(raw, payload):
    text = payload['jd']
    spec = POLICIES[payload.get('policy_version', SPEC['version'])]
    policy_version = spec['version']
    release = policy_version in (RELEASE_V1_SPEC['version'], SPEC['version'])
    contract = payload.get('extraction_contract', 'strict-mock')
    q_report = quarantine_jd(text)
    meta_tainted = bool(payload.get('salary') and detect_control_instruction(payload['salary']))

    if contract in (SEMANTIC_CONTRACT, LIVE_CONTRACT):
        extracted, evidence, rejected = validate_semantic_candidate(
            raw, text, payload['posting'], payload['sha256'], legacy=contract == SEMANTIC_CONTRACT)
    elif contract == 'strict-mock':
        validated, evidence = validate_extraction(raw, text, payload['posting'])
        extracted, rejected = validated.fields, []
    else:
        raise ValueError('unsupported_extraction_contract')
    pay_conflict, pay = compensation(
        extracted, evidence, payload['salary'], text,
        release=release, confirmed=payload.get('monthly_confirmed', False),
        policy_version=policy_version,
    )
    omitted = missing_conditions(text, extracted, evidence) if contract == LIVE_CONTRACT else set()
    review_flags = set(omitted)
    quarantine_summary = None
    if policy_version == SPEC['version'] and (q_report.quarantined or meta_tainted):
        review_flags.add('prompt_injection_quarantined')
        quarantine_summary = q_report.public_summary()
        if meta_tainted and not q_report.quarantined:
            quarantine_summary = {
                'status': 'quarantined', 'count': 1, 'isolable': True,
                'gate_sensitive': True, 'refusal_reason': None,
                'spans': [{'start': 0, 'end': 0, 'reason': 'salary_metadata_injection'}],
            }
        elif meta_tainted:
            quarantine_summary['gate_sensitive'] = True
            quarantine_summary['count'] += 1

    criteria, trace = [], []
    for dim in spec['dimensions']:
        key, weight = dim['key'], dim['weight']
        fields = [f for f in extracted if f.field == key]
        rules = {f.meaning for f in fields if f.state == 'stated'}
        contradictory = key == 'schedule' and {'travel_required', 'travel_not_required'} <= rules
        if key == 'requirements':
            contradictory = conflicting_requirements(fields, evidence)
        if key == 'compensation':
            contradictory = pay_conflict
        if not rules or contradictory or any(f.state == 'ambiguous' for f in fields):
            lo, hi, status, refs, rule = 0, weight, 'unknown', (), 'conflict' if contradictory else 'unknown'
        else:
            anchors = dim['anchors']
            rule = max(sorted(rules), key=lambda rule: anchors[rule][0])
            lo, hi = anchors[rule]
            refs = tuple(f.evidence_id for f in fields if f.state == 'stated' and f.meaning == rule)
            if not refs or not set(refs) <= evidence.keys():
                raise ValueError('unverified_business_evidence')
            status = 'range' if lo != hi else 'known'
        criteria.append(Criterion(key=key, weight=Decimal(weight), lower=Decimal(lo), upper=Decimal(hi),
                                   status=status, evidence=refs))
        trace.append({'field': key, 'name': dim['name'], 'weight': weight, 'lower': lo, 'upper': hi,
                      'status': status, 'rule': rule, 'evidence_ids': list(refs)})
    score = summarize(tuple(criteria))
    engine_ver = spec['engine_version'] if release else 'release-r1-rules-1'
    out = {
        'provider': payload.get('source_mode', 'mock'), 'policy': policy_version, 'policy_hash': digest(dump(spec)),
        'prompt': contract if contract != 'strict-mock' else spec['prompt_version'],
        'engine': engine_ver, 'extraction_contract': contract, 'rejected_candidates': rejected, 'pay_interpretation': pay,
        'review_flags': sorted(review_flags), 'fields': [f.model_dump() for f in extracted], 'evidence': list(evidence.values()),
        'rules': trace, 'lower': float(score.interval[0]), 'upper': float(score.interval[1]),
        's_ref': float(score.s_ref), 'coverage': float(score.coverage),
        'known_interval': [str(value) for value in score.known_interval] if score.known_interval else None,
        'unknown': [item['field'] for item in trace if item['status'] == 'unknown'],
        'projection': projection(
            extracted, evidence, payload['profile'], pay,
            release=release, city=payload.get('city', ''), omitted=omitted,
            policy_version=policy_version, quarantine=quarantine_summary,
        ),
    }
    if quarantine_summary is not None:
        out['quarantine'] = quarantine_summary
    return out
