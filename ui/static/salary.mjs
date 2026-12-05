// Offline preset values. Runtime workspace pay always comes from the API.
const prefix = {'月薪':'month','年薪':'year','日薪':'day','时薪':'hour','每月':'month','每年':'year','每天':'day','每小时':'hour'};
const suffix = {'月':'month','年':'year','天':'day','日':'day','小时':'hour','时':'hour'};
const units = {k:1000,'千':1000,'千元':1000,'万':10000,'万元':10000,'元':1};
const pattern = /^(?:约\s*)?(?<prefix>月薪|年薪|日薪|时薪|每月|每年|每天|每小时)?\s*(?<low>\d+(?:\.\d+)?)\s*(?<lu>k|千元?|万元?|元)?(?:\s*[-–—~至到]\s*(?<high>\d+(?:\.\d+)?)\s*(?<hu>k|千元?|万元?|元)?)?\s*(?<open>以上|起|\+)?\s*(?:\/\s*(?<suffix>小时|月|年|天|日|时))?(?![\d.])/u;
const variablePattern = /奖金|提成|绩效|加班费|补贴/g;

export function salaryDetails(text, {monthlyContext=false}={}) {
  const raw = text.normalize('NFKC').trim().toLowerCase();
  const months = [...new Set([...raw.matchAll(/(?<![\d.])(\d{1,2})\s*薪/g)].map(m=>Number(m[1])).filter(n=>n>=12&&n<=24))];
  const variable = [...new Set(raw.match(variablePattern)||[])].sort();
  const rates = new Map();
  const periods = [];
  const taxBasis = [...new Set(raw.match(/税前|税后|税费口径不明/g)||[])].sort();
  let negotiable = /(?:^|[;,.。\n])\s*(?:(?:薪资|薪酬|工资|月薪)\s*[:：]?\s*)?面议(?:$|[;,.。\n])/.test(raw);
  let contradiction = months.length > 1 || taxBasis.length > 1;
  let monthlyBasis = null;
  for (const segment of raw.split(/[,;。\n·、]+/)) {
    const monthlyLabel = /^boss(?:直聘)?\s*(?:标注|显示)?\s*月薪\s*[:：]?\s*/;
    let clause = segment.trim().replace(/^(?:\d{1,2}[.)]?\s+|[-*•]\s*)(?=(?:boss|薪资|薪酬|工资|底薪|月薪|年薪|日薪|时薪))/,'').replace(/^(?:薪资|薪酬|工资|薪水|底薪|基础薪资|固定薪资)\s*[:：]?\s*/,'').trim();
    const declaredMonthly = monthlyLabel.test(clause);
    clause = clause.replace(monthlyLabel,'').replace(/^(?:税前|税后|税费口径不明)[ :：]*/,'');
    clause = clause.replace(/^(月薪|年薪|日薪|时薪|每月|每年|每天|每小时)\s*[:：]\s*/,'$1 ');
    const match = clause.match(pattern);
    if (!match) continue;
    if (/^(?:薪|年经验|小时|天|%|周|\/|奖金|提成|绩效|加班费|补贴)/.test(clause.slice(match[0].length).trim())) continue;
    const tail = clause.slice(match[0].length).trim();
    if(tail&&!/^[\s()（）+:：]*(?:(?:税前|税后)[\s()（）]*)?(?:(?:\+|另有|另计|另加|不含|含)[\s()]*(?:奖金|提成|绩效|加班费|补贴)[\s()]*)?$/.test(tail)) {
      if(tail.includes('面议')) negotiable = true;
      continue;
    }
    const fields = match.groups;
    const explicit = prefix[fields.prefix], after = suffix[fields.suffix];
    if(declaredMonthly&&(explicit||after)&&(explicit||after)!=='month') contradiction = true;
    const before = explicit || (declaredMonthly?'month':undefined);
    if (before && after && before!==after) contradiction = true;
    const unit = fields.lu || fields.hu;
    if (!unit) continue;
    const low = Number(fields.low)*units[fields.lu||unit];
    const high = fields.open ? null : Number(fields.high||fields.low)*units[fields.hu||unit];
    if (low<=0||low>10000000||(high!==null&&(high<low||high>10000000))) {
      contradiction = true;
      continue;
    }
    const inferred = !after && !before && monthlyContext && unit==='k';
    const period = after || before || (inferred?'month':'unknown');
    if(period==='month'&&(!monthlyBasis||!inferred)) monthlyBasis = inferred?'context':'explicit';
    periods.push(period);
    const prior = rates.get(period);
    if (prior && (prior[0]!==low || prior[1]!==high)) contradiction = true;
    rates.set(period,[low,high]);
  }
  const month = rates.get('month'), year = rates.get('year');
  if (month && year) {
    const factor = months.length===1 ? months[0] : 12;
    if ((month[1]!==null&&month[1]*factor<year[0])||(year[1]!==null&&year[1]<month[0]*factor)) contradiction = true;
  }
  if ((rates.has('day')||rates.has('hour'))&&rates.size>1 || rates.has('unknown')&&rates.size>1) contradiction = true;
  contradiction ||= negotiable && periods.length>0;
  const conditional = periods.length>0 && /视情况|待确认|以实际为准|暂定|预计|不承诺|税费口径不明/.test(raw);
  const monthly = contradiction || conditional ? null : month;
  const note = contradiction || conditional ? '薪资口径需核实' : rates.has('unknown') ? '薪资周期待确认' :
    periods.length && !monthly ? '保留标注周期，月薪待确认' : '';
  return {periods, contradiction, variable, tax_basis:taxBasis, negotiable, conditional, monthly_basis:monthly?monthlyBasis:null, salary_months:months.length===1?months[0]:null,
    monthly_lower_yuan:monthly?.[0]??null, monthly_upper_yuan:monthly?.[1]??null, note};
}

export function parseSalary(text, options) {
  const pay = salaryDetails(String(text??''),options);
  return {min:pay.monthly_lower_yuan==null?null:pay.monthly_lower_yuan/1000,
    max:pay.monthly_upper_yuan==null?null:pay.monthly_upper_yuan/1000, payNote:pay.note};
}
