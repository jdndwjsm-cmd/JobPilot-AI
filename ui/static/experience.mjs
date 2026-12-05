import editorial from './data/editorial.mjs';
import details from './data/editorial-details.mjs';
import {identity,jdFingerprint} from './model.mjs';
import {caseDescriptions} from './data/case-evidence.mjs';

const missingSalary={
  title:'工厂物料协调专员',family:'供应链与计划',familyLabel:'制造供应链',salary:'面议',min:null,max:null,
  skills:['齐套管理','交付跟踪'],duties:['核对入库和欠料清单，与仓库和采购确认到料顺序。'],
  requirements:['有仓储或生产计划协作经历；学历与经验年限待确认。'],education:'未注明',experience:'具体年限未注明',
  tags:['齐套管理','交付跟踪','薪资面议'],city:'佛山',platforms:['zl'],demoFields:['全部字段'],
};
const busyShift={
  ...missingSalary,title:'车间班组长（轮班）',family:'运营与项目',familyLabel:'制造现场',
  salary:'10–14K/月',min:10,max:14,skills:['班组管理','排班'],tags:['夜班轮换','班组管理','产量考核'],
  education:'大专',experience:'3 年以上班组管理经历',
  duties:['安排夜班轮换、分配人员并承担本班次产量和安全检查。'],
  requirements:['三年以上直接带班经验；接受夜班。'],
};
const sparse={
  ...missingSalary,title:'供应协同项目助理',city:'广州',skills:['供应协同'],tags:['职责待核实','薪资面议'],
  duties:['协助对接物料交付业务。团队分工和日常交付物在岗位材料中未明确。'],
  requirements:['岗位材料未写明学历、工龄与排班。'],
};
const dayPlan={...missingSalary,title:'日班来料计划员',city:'佛山',salary:'12–16K/月',min:12,max:16,
  tags:['白班','物料齐套','Excel'],education:'大专',experience:'1–2 年计划协作',
  duties:['白班核对到料和缺件清单，与采购协调补货，不承担车间带班。'],
  requirements:['大专；有一到两年物料计划协作与 Excel 经验。']};
const extra={supply:missingSalary,shift:busyShift,sparse,day:dayPlan};
const fields={
  manufacture:{
    name:'制造业工程师求职',person:'林禾（虚构）',summary:'从排产、物料和 IE 改善中筛选可聊岗位。',
    profile:{direction:'生产计划、IE、制造数字化',city:'广州、苏州、深圳、佛山',salary:'10–20K/月',years:'3 年',
      education:'本科 · 工业工程',career:'制造企业计划及 IE 协作工程师，约三年。',
      projects:'周排程及齐套协同；线平衡改善；APS 需求与测试协作。',
      skills:'Excel、基础 SQL、排产、产能测算、线平衡',dealbreakers:'长期驻场、夜班带班',
      facts:['负责周排程和缺料清单，拉通采购与生产确认交付风险','参与装配线节拍测量和线平衡改善','参与 APS 的需求梳理与排程测试，会用 Excel 和基础 SQL 核对数据']},
    initial:[1,2,3,4,5,6,7,8,9,14,15],pending:[6,7,8],contact:[1,2],incoming:[10,13,16],favorites:[12],duplicate:1,
  },
  ai:{
    name:'转型 AI 应用岗位',person:'周帆（虚构）',summary:'从制造业务转向 AI 产品与应用，判断产品职责和技术深度。',
    profile:{direction:'AI 应用实施、企业 AI 产品',city:'上海、杭州、深圳',salary:'12–22K/月',years:'3 年',
      education:'本科 · 信息管理',career:'制造业务系统需求协作三年，未负责生产模型训练或企业架构。',
      projects:'用 Python 和 SQL 自动化业务表；用编排工具做内部知识问答原型；组织用户测试。',
      skills:'Python、SQL、原型、检索问答、需求访谈',dealbreakers:'算法训练岗、长期驻场、独立负责企业架构',
      facts:['用 Python 和 SQL 整理采购与交付数据，做过内部报表自动化','在内部验证中搭建并测试过知识问答原型，使用工作流编排和基础检索评测','访谈制造业务同事并整理需求和验收清单，跟过原型试用']},
    initial:[17,19,20,21,22,23,24,25,26,30,32],pending:[22,23,24],contact:[17,21],incoming:[13,31,33],favorites:[33],duplicate:17,
  },
  complex:{
    name:'复杂求职任务管理',person:'许宁（虚构）',summary:'处理跨平台重复、缺公司、面议、方向不符及暂停恢复。',
    profile:{direction:'物料计划、生产排程，日班为主',city:'广州、佛山',salary:'12–17K/月',years:'2 年',
      education:'大专 · 物流管理',career:'仓储和物料计划支持约两年，没有带班和研发管理经历。',
      projects:'齐套跟踪、到货例会、库存缺料提醒。',
      skills:'Excel、齐套跟踪、库存盘点、到料协调',dealbreakers:'夜班、长期出差、直接带班',
      facts:['维护缺料明细并与采购、仓库核对到货计划','用 Excel 整理库存差异和物料齐套日报','组织到货例会，记录工厂、采购和仓库的例外事项']},
    initial:[5,7,11,12,18,27,28,29,34,'shift',3,'day'],pending:[11,12,28,29],contact:[5,3],incoming:['supply','sparse',31],duplicate:5,cross:true,missing:'sparse',
  },
};
export const experiences=Object.freeze(fields);
const reasons={
  manufacture:{
    13:['B','go','排程需求、业务访谈和验收经验能用于内部系统选型。','尚未独立负责低代码配置和上线。','需求与实施配置是否由同一人负责？'],
  },
  ai:{
    13:['B','go','需求访谈、SQL 和业务原型可以支撑内部工具试用。','尚无正式 ERP 配置和独立上线能力。','是需求与原型为主，还是承担接口与发布？'],
    17:['B','go','曾跟踪制造工具试用，可用于部署反馈和采用指标整理。','缺长期维护数字化产品路线图的经历。','前三个月需要独立负责哪些产品交付？'],
    19:['B','check','采购报表自动化和 Python 经验符合一部分工作。','未证明能维护日常生产级自动化。','管培生接受有工作经验的候选人吗？'],
    20:['B','check','知识问答原型及试用组织可以迁移。','招聘面向特定届别，真实推广和陪跑经验有限。','是否接受社会招聘候选人？'],
    21:['A','go','制造需求、应用评测和业务试用经历对应岗位。','尚缺正式推广后的效率回收数据。','试点是否有工程同事负责部署？'],
    22:['C','hold','有 Python 与需求梳理基础。','缺独立计算模型及工业 AI 正式落地。','业务侧能否参与而无需独立开发计算模块？'],
    23:['B','go','知识问答验证和验收清单可用于产品的需求与评测工作。','缺生产环境选型和 ERP 财务集成。','产品与架构团队如何分工？'],
    24:['B','check','需求访谈和组织试用能迁移到场景优先级判断。','缺多供应商协同与交付目标所有权。','需要独立管理采购与技术路线吗？'],
    25:['D','skip','有内部需求访谈与原型经验。','招聘限定毕业届别，当前画像不满足。','有社招同方向岗位吗？'],
    26:['C','check','有基础应用评测经验。','当前验证仅覆盖知识问答，未覆盖多模态或算法改进。','评测偏产品验收还是算法工程？'],
    30:['B','check','Python、SQL 与制造数据清洗有迁移性。','缺 QMS 数据建模与预测模型生产维护。','是否分设业务分析和数据工程？'],
    31:['B','check','Python 及 SQL 可以用于指标口径和异常核查。','英语沟通及招聘届别仍需确认。','能否用实际数据项目代替届别条件？'],
    32:['D','skip','理解基础工作流和业务需求。','未独立做系统架构、权限治理或审计。','有偏业务落地的协作岗吗？'],
    33:['D','skip','有需求和原型基础。','研究方向匹配有限，且所处阶段与校招属性不符。','是否接受现有三年业务经验？'],
  },
  complex:{
    3:['C','check','到货例会和物料日报可支持包材协同。','页面本科门槛高于现有学历，缺月度产销主导经历。','学历与日班是硬条件吗？'],
    5:['C','check','缺料处理、齐套日报和排程支持相关。','正文要求三年以上且页面年限口径冲突，本科学历也要核实。','学历和工龄采用哪条招聘口径？'],
    7:['C','hold','到料和库存协调可作为部分基础。','要求产能模型与本科学历，缺独立产能模型。','是否有执行支持方向而非独立建模？'],
    11:['D','skip','能做基础物料和库存数据统计。','没有采购成本模型、降本项目和对应学历。','有材料计划执行岗可另看吗？'],
    12:['C','hold','做过库存数据核对。','成本核算、行业材料价和经营对标经验不足。','岗位是否允许从物料计划转入？'],
    18:['D','skip','制造流程有部分共同背景。','限制毕业范围，建模方向和学历也不匹配。','另有面向有经验人员的排产岗吗？'],
    27:['D','skip','有物料风险识别和生产配合。','要求较高学历和人力调配，演示候选人不接受带班。','是否另有计划支持招聘？'],
    28:['C','check','例会闭环可以迁移到流程跟进。','研发预算及管理评审过往未做，学历也需确认。','是否主要做事务支持，还是独立负责预算？'],
    29:['D','skip','熟悉异常记录与跟催。','缺研发项目管理与项目绩效经验。','有工作内容更相关的交付支持岗吗？'],
    31:['D','skip','库存日报能支撑初步数据整理。','学历、SQL 与英语要求未满足。','有没有以 Excel 为主的供应运营岗？'],
    34:['D','skip','制造业务沟通经验部分可迁移。','轮岗与国际业务方向和日班物料目标不一致。','定岗地点与岗位方向能否提前得到确认？'],
    supply:['B','check','做过缺料检查、采购协作和到货例会。','学历与最低经验缺少明确说明。','薪资面议，先确认月薪、薪数与日班要求。'],
    sparse:['U','check','只可确认有物料交付协作内容。','无法判断岗位是否涉及计划责任或出差。','先问雇主、工作地、日常职责和工资。'],
    day:['A','go','缺料跟踪与 Excel 齐套日报正是已有经历。','需要补上一个可展示的库存差异复盘。','加急缺料由计划员跟催到哪一步？'],
    shift:['D','skip','库存协作不等同带班。','明确夜班与班组责任，违反候选人边界。','若另有日班物控才考虑。'],
  },
};
const prompts={
  manufacture:{
    1:[0,'看了主计划工作中的重点项目产能预留','重点项目需求变化时，计划岗是否直接协调产能调整与交期评审？'],
    2:[0,'关注贵司制造计划岗位的排程反馈','排程调整通常由计划端集中决策，还是各产线独立维护？'],
    10:[1,'留意到岗位在做工序瓶颈和节拍改善','入职后先从既有产线改善切入，还是会独立承担新线规划？'],
    13:[2,'贵司的信息化岗把需求与小规模试用串在一起，我很感兴趣','岗位在系统配置、需求澄清和试用验收之间怎样分工？'],
    12:[1,'关注精益降本岗位如何从现场找到制造费用改善点','岗位会直接做成本核算，还是先由财务提供成本口径？'],
    16:[2,'岗位里的制造需求梳理与项目跟踪很贴近我的方向','项目专员通常参与哪些交付节点和验收？'],
  },
  ai:{
    17:[2,'留意到贵司制造数字化岗会跟踪试用反馈','会由产品岗独立负责采用率复盘及路线图吗？'],
    21:[1,'我对研发和供应链 AI 工具落地很感兴趣','目前试点的成功标准是节约工时、质量提升，还是其他指标？'],
    13:[2,'我关注内部工具的小规模原型及真实业务采用','你们希望这个岗位多做需求和验证，还是也负责系统实施？'],
    31:[0,'看到数据分析岗需要把业务问题转成指标','目前团队最急需解决的是指标一致性还是自动化报表？'],
    33:[2,'我留意到岗位涉及需求整理与试用跟进','这一批是否接受有制造业务项目经验的社招候选人？'],
  },
  complex:{
    5:[0,'想了解跨厂区计划岗位的缺料和调配工作','招聘页与正文的工龄条件不同，筛选时以哪个为准？'],
    3:[2,'我注意到包材计划包含异常协调','日常更偏会议跟踪还是独立管理包材库存？'],
    supply:[0,'物料协调岗位的欠料跟踪与我的方向接近','能否先了解日班安排、薪资范围和薪数？'],
    sparse:[2,'我看到岗位提到物料交付协作','可以先介绍主要职责、工作地点，以及是否需要现场轮班吗？'],
    31:[1,'关注岗位的报表和指标核对','这项工作需要独立写 SQL，还是也有以库存数据核对为主的分工？'],
  },
};
const labels={go:'建议初聊',check:'先确认关键条件',hold:'先补证据',skip:'暂不优先'};
const bands={'manufacture-1':[72,86],'manufacture-10':[74,88],'ai-21':[73,88],'ai-13':[70,85],'complex-5':[47,67],'complex-supply':[50,71]};
const editorialById=new Map(editorial.map(job=>[Number(job.id.slice(-2)),job]));
const caseEvidenceVersion='06.2-case-jd-v1';
function definition(scene,k,legacy=false) {
  const src=editorialById.get(k);
  const data=src?{...src,...details[src.id]}:extra[k];
  const tailored=reasons[scene][k];
  const [fit,cat,strength,gap,unknown]=tailored||[src.fit,src.cat,src.brief.strengths[0],src.brief.gaps[0],src.brief.unclear[0]];
  const [lo,hi]=bands[scene+'-'+k]||[null,null];
  const verdict={cat,fit,score:null,lo,hi,short:labels[cat],key:strength,
    brief:{strengths:[strength],gaps:[gap],unclear:[unknown]},evaluation:'预置演示评价'};
  const company='场景企业 '+String(typeof k==='number'?k:{supply:41,shift:42,sparse:43,day:44}[k]).padStart(2,'0');
  const id='f-'+scene+'-'+k;
  const written=!legacy&&caseDescriptions[id];
  const jd=written?written.jd:[...data.duties,...data.requirements].join('\n');
  if(written) verdict.caseEvidenceVersion=caseEvidenceVersion;
  const prompt=prompts[scene][k]||[0,'我想进一步了解'+data.title+'的具体职责',unknown];
  return {id,kind:'experience',demo:true,title:data.title,company,city:data.city,
    salary:data.salary,min:data.min,max:data.max,salaryMonths:data.salaryMonths,education:data.education,experience:data.experience,
    family:data.family,familyLabel:data.familyLabel,platform:data.platforms[0],source:data.platforms[0],tags:data.tags,skills:data.skills??data.tags,
    demoFields:data.demoFields,jd,duties:data.duties,requirements:data.requirements,
    date:'2026-11-28',state:'new',star:false,excluded:false,verdict,prompt};
}
function allDefinitions(scene) {
  const spec=experiences[scene];
  return [...spec.initial,...spec.incoming,...(spec.favorites||[])].map(k=>definition(scene,k));
}
function matchingDefinition(scene,job) {
  const original=allDefinitions(scene).find(row=>row.id===job.id);
  if(!original) return null;
  if(same(original,job)&&(!caseDescriptions[job.id]||original.jd===job.jd)) return original;
  if(!caseDescriptions[job.id]) return null;
  const legacy=definition(scene,job.id.split('-').at(-1)*1,true);
  return legacy.jd===job.jd&&same(legacy,job)?legacy:null;
}
function pending(row) {
  const {verdict,prompt,...job}=row;
  return {...job,cat:'pending',score:null,lo:null,hi:null,fit:'',short:'等待分析',key:'可以先阅读岗位说明。',evaluation:''};
}
const evaluationVersion='04G-demo-v1';
const profileKeys=['direction','city','salary','years','education','career','projects','skills','dealbreakers'];
const normalized=value=>String(value??'').normalize('NFKC').trim().replace(/\s+/g,' ');
const factKey=text=>{let h=2166136261;for(const ch of String(text??'')){h^=ch.codePointAt(0);h=Math.imul(h,16777619);}return 'f'+(h>>>0).toString(36)};
export function evaluationContext(scene,profile) {
  if(!Object.hasOwn(experiences,scene)||!profile) return null;
  return {
    scene,candidate:experiences[scene].person,version:evaluationVersion,
    policy:profile.policy||'general',model:profile.model||'balanced',
    profile:Object.fromEntries(profileKeys.map(key=>[key,normalized(profile[key])])),
    facts:[...new Set((profile.facts||[]).map(normalized).filter(Boolean))].sort(),
  };
}
export function sameEvaluationContext(first,second) {
  return Boolean(first&&second&&JSON.stringify(first)===JSON.stringify(second));
}
function presetContext(scene) {
  return evaluationContext(scene,experiences[scene]?.profile);
}
export function demoVerdict(scene,job,context) {
  if(job.kind!=='experience'||job.cat!=='pending'||!sameEvaluationContext(context,presetContext(scene))) return null;
  const original=matchingDefinition(scene,job);
  return original?{...original.verdict,evaluationContext:presetContext(scene)}:null;
}
export function projectExperienceEvaluation(scene,job,context) {
  if(job.kind!=='experience'||!job.evaluation||job.cat==='pending') return job;
  const original=matchingDefinition(scene,job);
  const originalContext=job.evaluationContext||(original?presetContext(scene):null);
  if(original&&sameEvaluationContext(originalContext,context)) return {...job,evaluationContext:originalContext};
  const {cat,fit,score,lo,hi,short,key,brief,evaluation}=job;
  return {...job,cat:'pending',fit:'',score:null,lo:null,hi:null,brief:null,evaluation:'',
    short:'原评价仅供历史参考',key:'当前画像、策略或岗位已变化，需要重新评价。',
    previousEvaluation:{cat,fit,score,lo,hi,short,key,brief,evaluation,context:originalContext}};
}
export function presetCaseEvidence(scene,job,context) {
  const written=caseDescriptions[job.id];
  if(!written||job.kind!=='experience'||job.cat==='pending'||job.previousEvaluation||
    job.evaluation!=='预置演示评价'||job.caseEvidenceVersion!==caseEvidenceVersion||
    !sameEvaluationContext(job.evaluationContext,context)||
    !sameEvaluationContext(context,presetContext(scene))||
    job.jd!==written.jd||matchingDefinition(scene,job)?.verdict.caseEvidenceVersion!==caseEvidenceVersion) return null;
  const evidence=written.quotes.map(([label,quote],index)=>{
    const position=job.jd.indexOf(quote);
    if(position<0||job.jd.indexOf(quote,position+quote.length)!==-1) return null;
    const start=[...job.jd.slice(0,position)].length;
    return {id:job.id+':'+index,label,quote,start,end:start+[...quote].length};
  }).filter(Boolean);
  return evidence.length?{evidence,source:'预置案例证据',version:caseEvidenceVersion}:null;
}
function same(a,b) {
  return identity(a)===identity(b)&&jdFingerprint(a.jd)===jdFingerprint(b.jd)&&a.salary===b.salary&&a.platform===b.platform;
}
export function demoImport(scene,row) {
  if(!scene) return null;
  const found=experiences[scene].incoming.map(k=>definition(scene,k)).find(job=>same(job,row));
  return found?pending(found):null;
}
export function composeDraft(scene,job,facts) {
  const row=scene&&allDefinitions(scene).find(data=>data.id===job.id);
  const use=facts.length?facts.map(line=>line.replace(/。$/,'')).join('；')+'。':'';
  if(!row) return '您好，我想了解一下'+job.title+'。'+use+'方便介绍一下日常职责和需要优先处理的问题吗？';
  const [,opener,ask]=row.prompt;
  if(scene==='ai') return '您好，'+opener+'。'+(use?'我有相关的实践：'+use:'')+ask+'我想先核对职责侧重，再准备相应的案例。';
  if(scene==='complex') return '您好，'+opener+'。'+(use?'我的相关工作主要是：'+use:'')+ask+'多谢。';
  return '您好，'+opener+'。'+(use?'我的相关经历是：'+use:'')+ask+'方便时想和您进一步交流。';
}
const caseMinMonthlyYuan = { manufacture: 10000, ai: 12000, complex: 12000 };
const dutyVerbPrefix = /^(?:负责|协调|维护|制定|分析|编制|跟踪|设计|交付|产出|提交|参与|协助)/;
const reqPrefix = /^(?:必须|至少|具备|需具备|要求|不限经验|经验不限|不限学历|学历不限|无需|优先)/;

function formatCaseClauseForExtraction(row) {
  // Keep intentionally sparse sample genuinely sparse and honest.
  if (row.id.endsWith('-sparse')) {
    return [
      '岗位职责：协助对接物料交付业务。团队分工和日常交付物在岗位材料中未明确。',
      '任职要求：岗位材料未写明学历、工龄与排班。',
      `薪资：${row.salary || '面议'}。`,
    ].join('\n');
  }
  const hasWritten = Boolean(caseDescriptions[row.id]);
  if (hasWritten) {
    const lines = row.jd.split('\n');
    const out = [];
    let section = '';
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      if (line === '岗位职责：' || line === '任职要求：' || line === '待确认信息：') {
        section = line;
        out.push(line);
        continue;
      }
      if (section === '岗位职责：') {
        const prefix = dutyVerbPrefix.test(line) ? '岗位职责：' : '岗位职责：负责';
        out.push(prefix + line);
        section = '岗位职责-done';
      } else if (section === '任职要求：') {
        const prefix = reqPrefix.test(line) ? '任职要求：' : '任职要求：要求';
        out.push(prefix + line);
        section = '任职要求-done';
      } else {
        out.push(line);
      }
    }
    if (row.salary && !/^(?:薪酬|薪资|工资)/m.test(row.jd)) {
      out.push(`薪资：${row.salary}。`);
    }
    return out.join('\n');
  }
  const dutyLines = (row.duties || []).map(text => {
    const clean = String(text || '').trim();
    if (!clean) return '';
    return (dutyVerbPrefix.test(clean) ? '岗位职责：' : '岗位职责：负责') + clean;
  }).filter(Boolean);
  const reqLines = (row.requirements || []).map(text => {
    const clean = String(text || '').trim();
    if (!clean) return '';
    if (/待确认|未注明|未写明/.test(clean)) return `待确认信息：${clean}`;
    if (/优先/.test(clean) && !/必须|要求|至少|具备/.test(clean)) return `任职要求：${clean}`;
    return (reqPrefix.test(clean) ? '任职要求：' : '任职要求：要求') + clean;
  }).filter(Boolean);
  const extraLines = [];
  if (row.id.endsWith('-shift')) {
    extraLines.push('工作时间：轮班，安排夜班轮换，接受夜班。');
  }
  if (row.salary) {
    extraLines.push(`薪资：${row.salary}。`);
  }
  return [...dutyLines, ...reqLines, ...extraLines].join('\n');
}

export function caseInitialProfile(scene) {
  const spec = Object.hasOwn(experiences, scene) ? experiences[scene] : null;
  if (!spec) return null;
  const { facts, ...fields } = spec.profile;
  return {
    ...fields,
    years: fields.years.match(/\d+/)?.[0] || '',
    education: fields.education.split(' · ')[0],
    min_monthly_yuan: caseMinMonthlyYuan[scene] ?? null,
    stance: 'open',
    skills_complete: false,
    qualifications_complete: false,
  };
}

const publicCaseExamples = {
  manufacture: {
    city: '佛山',
    selected: [3, 6],
    roles: [
      ['生产排程工程师', '13000–17000元/月', '负责维护周排程，核对物料齐套并跟踪交付风险。', '必须掌握 Excel。'],
      ['产线改善协作专员', '12000–16000元/月', '负责记录工序节拍，协助输出改善前后的对照数据。', '有 Excel 使用经验者优先。'],
      ['物料齐套协调专员', '12500–15500元/月', '负责核对来料计划，维护缺件台账并向采购同步订单风险。', '必须掌握 Excel。'],
      ['高级产能规划工程师', '17000–23000元/月', '负责工厂产能测算与扩产方案评估。', '至少 8 年工作经验。'],
      ['制造数据工程师', '13500–18500元/月', '负责维护工厂交付数据和缺料看板，按周核对指标。', '至少 2 年工作经验。'],
      ['工业工程改善工程师', '14500–18500元/月', '负责分析工位节拍，编制线平衡改善方案并验证产能。', '要求本科学历。'],
      ['工单交付协作专员', '13000–16500元/月', '负责整理订单、工单与交付异常清单。', '有 Excel 使用经验者优先。'],
      ['产能改善项目助理', '12500–17000元/月', '负责汇总改善项目进度并维护交付记录。', '有 Excel 使用经验者优先。'],
      ['物料台账维护专员', '6500–8500元/月', '负责登记到货记录和整理物料台账。', '必须掌握 Excel。'],
      ['工艺排程项目专家', '17000–22000元/月', '负责编制产线排程与异常交付处置方案。', '至少 6 年工作经验。'],
    ],
  },
  ai: {
    city: '杭州',
    selected: [20, 32],
    roles: [
      ['企业 AI 应用实施工程师', '15000–20000元/月', '负责维护企业知识库，分析问答测试结果并跟踪试点反馈。', '必须掌握 Python。'],
      ['AI 产品验收专员', '14000–18000元/月', '负责整理试用反馈和维护应用验收清单。', '有 SQL 使用经验者优先。'],
      ['知识库运营工程师', '14000–19000元/月', '负责维护知识条目，抽查检索结果并复盘用户反馈。', '必须掌握 SQL。'],
      ['资深 AI 平台架构师', '25000–35000元/月', '负责企业 AI 应用架构设计与跨部门技术评审。', '至少 8 年工作经验。'],
      ['业务自动化交付工程师', '16000–21000元/月', '负责将采购核对流程接入自动化工具，交付回归测试记录。', '必须掌握 Python。'],
      ['AI 应用质量工程师', '15500–20500元/月', '负责维护知识问答测试集，定位检索差错并复验改动。', '必须掌握 SQL。'],
      ['企业 AI 需求协调专员', '14000–17500元/月', '负责访谈业务团队，编制场景清单并跟进验收。', '有 Python 使用经验者优先。'],
      ['智能助手试点专员', '13500–17500元/月', '负责整理用户试用反馈，跟踪上线后的问题处理。', '有 SQL 使用经验者优先。'],
      ['智能应用标注助理', '7500–10000元/月', '负责标注问答数据、复核分类并提交差异清单。', '必须掌握 Excel。'],
      ['企业 AI 应用交付经理', '20000–27000元/月', '负责验收多个落地项目并协调交付排期。', '至少 6 年工作经验。'],
    ],
  },
};

export function caseStartingRows(scene) {
  const example = Object.hasOwn(publicCaseExamples, scene) && publicCaseExamples[scene];
  if (!example) {
    return experiences[scene].initial.map(key => {
      const row = definition(scene, key);
      return { ...row, jd: formatCaseClauseForExtraction(row) };
    });
  }
  const rows = example.selected.map(key => {
    const { id, title, company, city, url, platform, salary, jd } = definition(scene, key);
    return { id, title, company, city, url, platform, salary, jd };
  });
  return rows.concat(example.roles.map(([title, salary, duty, requirement], index) => ({
    id: 'synthetic-' + scene + '-' + (index + 1),
    title,
    company: '合成示例企业 ' + (index + 1),
    city: example.city,
    platform: 'zl',
    salary,
    jd: ['合成示例，仅用于产品演示。', '岗位职责：' + duty, '任职要求：' + requirement, '薪资：' + salary + '。'].join('\n'),
  })));
}

export function writeSeed(scene) {
  const spec=experiences[scene];
  const initial=spec.initial.map(key=>{
    const row=definition(scene,key), job=pending(row);
    return spec.pending.includes(key)?job:{...job,...row.verdict,evaluationContext:presetContext(scene),batch:'seed-analysis',state:spec.contact.includes(key)?'contact':'new'};
  });
  const drafts={}, chatFacts={}, draftEvidence={};
  for(const k of spec.contact) {
    const row=definition(scene,k), [i]=row.prompt;
    drafts[row.id]=composeDraft(scene,row,[spec.profile.facts[i]]);
    chatFacts[row.id]=[factKey(spec.profile.facts[i])];
    draftEvidence[row.id]=[spec.profile.facts[i]];
  }
  const ids=initial.filter(job=>job.cat!=='pending').map(job=>job.id);
  return {profile:structuredClone(spec.profile),imports:initial,patches:{},drafts,chatFacts,draftEvidence,receipts:[
    {id:'seed-capture',mode:'file',date:'2026-11-28',ok:initial.length,variant:0,dup:0,cross:0,missing:0,seed:true},
  ],tasks:[{id:'seed-analysis',ids,cursor:ids.length,status:'done',scope:'manual',estimate:0,seed:true}]};
}
export function favoriteDetails(scene) {
  return (experiences[scene]?.favorites||[]).map(k=>{
    const row = definition(scene,k);
    return pending({ ...row, jd: formatCaseClauseForExtraction(row) });
  });
}
export function favoritePairs(scene) {
  if (scene === 'manufacture' || scene === 'ai') {
    return [definition(scene, experiences[scene].initial[0])].map(({ company, title }) => ({ company, title }));
  }
  if(scene!=='complex') return [];
  return [
    {company:'场景企业 05',title:'生产计划管理（跨厂区）'},
    {company:'场景企业 42',title:'车间班组长（轮班）'},
  ];
}
export const tutorialPracticePosting = Object.freeze({
  title: '现场运维轮班专员',
  company: '远昼设备（教程示例）',
  city: '苏州',
  salary: '10–12K/月',
  jd: '岗位职责：巡查产线终端，记录设备异常，并按周汇总故障清单。\n工作方式：需要夜间轮班。',
});

export function isTutorialPracticePosting(job) {
  return job.title === tutorialPracticePosting.title && job.company === tutorialPracticePosting.company;
}

export function caseIntakePractice(scene) {
  const caseSpec = experiences[scene];
  if (!caseSpec || !['manufacture', 'ai'].includes(scene)) return '';
  const first = definition(scene, caseSpec.duplicate);
  const second = definition(scene, caseSpec.incoming[0]);
  const practice = {
    ...first,
    title: first.title + '（查重练习）',
    jd: formatCaseClauseForExtraction(first),
  };
  return [
    { ...practice, platform: 'boss' },
    { ...practice, platform: 'zl' },
    { ...second, company: '', jd: formatCaseClauseForExtraction(second) },
  ].map(formatIntakePracticeRow).join('\n---\n');
}

function formatIntakePracticeRow(job) {
  return [
    '岗位名称：' + job.title, '公司：' + job.company, '城市：' + job.city,
    '薪资：' + job.salary, '来源：' + job.platform, '岗位说明：' + job.jd,
  ].join('\n');
}

export function fixture(scene,saved=[]) {
  const spec=experiences[scene];
  const current=definition(scene,spec.duplicate);
  const previous=saved.find(job=>job.id===current.id&&matchingDefinition(scene,job));
  const savedProduct = !previous && saved.find(job => job.title === current.title && job.company === current.company);
  const source=previous || (savedProduct ? { ...current, jd: savedProduct.jd, salary: savedProduct.salary || current.salary } : { ...current, jd: formatCaseClauseForExtraction(current) });
  const rows=[{...source,platform:spec.cross?(source.platform==='boss'?'zl':'boss'):source.platform},
    ...spec.incoming.map(k=>{
      const def = definition(scene,k);
      return {...def, jd: formatCaseClauseForExtraction(def), company:spec.missing===k?'':def.company};
    })];
  return rows.map(job=>[
    '岗位名称：'+job.title,'公司：'+job.company,'城市：'+job.city,'薪资：'+job.salary,'来源：'+job.platform,'岗位说明：'+job.jd,
  ].join('\n')).join('\n---\n');
}
export function repairDemoCompany(scene,row) {
  if(row.company||!experiences[scene]?.missing) return '';
  const job=definition(scene,experiences[scene].missing);
  const normalizedJd = formatCaseClauseForExtraction(job);
  return job.title===row.title&&(jdFingerprint(job.jd)===jdFingerprint(row.jd)||jdFingerprint(normalizedJd)===jdFingerprint(row.jd))?job.company:'';
}
