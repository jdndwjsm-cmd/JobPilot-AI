import legacyShowcase from './data/showcase.mjs';
import legacyScenarios from './data/scenarios.mjs';
import editorial from './data/editorial.mjs';
import editorialDetails from './data/editorial-details.mjs';
import {seed} from './model.mjs';
export {parseSalary as getPay} from './model.mjs';

export const exampleProfile='演示画像：本科，约三年计划和 IE 经历，做过排产、产能分析、现场改善与 APS 需求协调。会 Excel、基础 SQL。尚无独立系统实施、AI 开发或带队经历。';

export const workspaceNames={
  showcase:'精品体验 · 34 条',
  scenarios:'历史精简场景 · 240 条',
  'legacy-showcase':'上一版精品 · 40 条',
  stress:'合成压力测试 · 1,200 条',
  personal:'我的岗位',
};
export const privateModes={
  'local-scenarios':'本机真实场景 · 300 条',
  'local-reference':'本机完整参考 · 477 条',
};
export const sourceNames={
  boss:'BOSS 直聘',zl:'智联招聘',archive:'案例资料',reference:'本机资料',
  synthetic:'合成来源',manual:'手动添加',file:'文件导入',
};

const pending={
  cat:'pending',fit:'',score:null,lo:null,hi:null,short:'等待分析',
  key:'可先阅读岗位材料，核对是否值得进一步了解。',evaluation:'',
};
const baseJob={state:'new',star:false,excluded:false,demo:true};
function publicCase(job,kind,index=0) {
  const jd=[...job.duties,...job.requirements].join('\n');
  const date=kind==='adapted'?'2026-11-'+String(28-index%11).padStart(2,'0'):'';
  return {...baseJob,...pending,...job,jd,source:job.platforms[0]??'archive',date,batch:date,kind};
}

let reference=null;
export function installLocalCatalog(payload) {
  if(!Array.isArray(payload.rows)||!Array.isArray(payload.scenario)||
     payload.scenario.some(i=>!Number.isInteger(i)||i<0||i>=payload.rows.length)) throw Error('本机案例索引格式无效');
  reference=payload;
}
export const localCatalogReady=()=>reference!==null;
function localJob(job) {
  return {...baseJob,...pending,...job,kind:'reference',source:'reference',batch:job.date};
}
const catalogs={
  showcase:()=>editorial.map(job=>publicCase({...job,...editorialDetails[job.id]},'editorial')),
  scenarios:()=>legacyScenarios.map((job,index)=>publicCase(job,'adapted',index)),
  'legacy-showcase':()=>legacyShowcase.map((job,index)=>publicCase(job,'adapted',index)),
  'local-scenarios':()=>reference?reference.scenario.map(i=>localJob(reference.rows[i])):[],
  'local-reference':()=>reference?reference.rows.map(localJob):[],
  stress:()=>seed().map(job=>({...job,kind:'synthetic',source:'synthetic',lo:job.cat==='pending'?null:job.lo,hi:job.cat==='pending'?null:job.hi,evaluation:job.score==null?'':'合成示例',tags:job.cat==='check'?['信息待核实']:[]})),
  personal:()=>[],
};
export function dataset(mode) {
  return (Object.hasOwn(catalogs,mode)?catalogs[mode]:catalogs.showcase)();
}
export function isExampleId(id) {
  return /^(?:(?:showcase|scenarios|demo)-\d+|e2-case-\d+|e2-local-[0-9a-f]{16})$/.test(id);
}
export function originLabel(job) {
  const labels={editorial:'编辑改写',adapted:'历史改写',reference:'本机参考',experience:'体验岗位',synthetic:'合成岗位'};
  return labels[job.kind]||'我的岗位';
}
export function analysisBrief(job) {
  if(job.brief) return job.brief;
  return {strengths:[],gaps:[],unclear:[
    ...(!job.city?['工作地点未提供。']:[]),
    ...(job.min==null?['薪资区间未明确或需核实。']:[]),
  ]};
}

export function migrateCatalogModes(saved) {
  if(!saved||saved.catalogVersion===2) return saved;
  const spaces={...saved.spaceStates};
  const prior=spaces.showcase;
  if(prior) {
    spaces['legacy-showcase']=prior;
    delete spaces.showcase;
  }
  return {...saved,catalogVersion:2,spaceStates:spaces,mode:saved.mode==='showcase'?'legacy-showcase':saved.mode};
}
