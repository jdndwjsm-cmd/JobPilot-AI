const key=value=>String(value??'').normalize('NFKC').trim().toLocaleLowerCase().replace(/\s+/g,'');
export const scopeNames={company:'整家公司',pair:'同一公司与岗位',record:'这条招聘记录'};
export function addRule(rules,scope,job,metadata) {
  const company=String(job.company??'').trim();
  const title=String(job.title??'').trim();
  const record=scope==='record'?String(job.id??''):'';
  if(!Object.hasOwn(scopeNames,scope)||!company||(scope!=='company'&&!title)||(scope==='record'&&!record)) return false;
  if(rules.some(rule=>rule.scope===scope&&key(rule.company)===key(company)&&
      (scope==='company'||key(rule.title)===key(title))&&rule.record===record)) return false;
  rules.push({...metadata,scope,company,title:scope==='company'?'':title,record});
  return true;
}
export function matchedRule(job,rules) {
  return rules.find(rule=>scopeNames[rule.scope]&&key(rule.company)===key(job.company)&&
    (rule.scope==='company'||key(rule.title)===key(job.title)&&(rule.scope==='pair'||rule.record===job.id)));
}
