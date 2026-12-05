export const GUIDE_SAMPLE_V1 = Object.freeze({
  version: 'manufacturing-ai-v1',
  title: '制造 AI 应用实施顾问',
  company: '虚构智联制造科技',
  city: '杭州',
  salary: '16–22K/月',
  url: 'https://fixture.invalid/boss/manufacturing-ai-implementation-v1',
  jd: [
    '负责梳理制造企业知识库问答应用的业务需求。',
    '交付需求清单、知识库原型和验收记录。',
    '薪资：16–22K/月。',
    '双休。',
    '无需出差。',
    '必须具备 Python。',
    '知识库需求访谈经验优先。',
  ].join('\n'),
});

export const GUIDE_SAMPLE = Object.freeze({
  ...GUIDE_SAMPLE_V1,
  version:'manufacturing-ai-v2',
  url:'https://fixture.invalid/boss/manufacturing-ai-implementation-v2',
  jd:[
    '岗位职责',
    '负责访谈制造现场和工艺团队，梳理知识库问答场景，把高频问题和业务限制写入需求清单。',
    '设计面向一线员工的知识库问答原型，组织试用并跟踪反馈。',
    '交付需求清单、可试用的问答原型和验收记录，向业务团队说明使用范围。',
    '',
    '任职要求',
    '具备 Python 和 SQL 数据处理能力，能整理问答样本并核查结果。',
    '至少 2 年业务系统实施经验，能与产品和现场团队协作。',
    '有制造现场知识库项目经验者优先。',
    '',
    '薪酬与工作方式',
    '薪资：16–22K/月。双休，常驻杭州。无需出差，以本地协作为主。',
  ].join('\n'),
});

export function sampleFor(version) {
  return [GUIDE_SAMPLE,GUIDE_SAMPLE_V1].find(sample=>sample.version===version);
}

export const GUIDE_PROFILE = Object.freeze({
  skills:'Python、SQL', years:'3', education:'本科', min_monthly_yuan:12000,
  stance:'open', dealbreakers:'', skills_complete:false,
});

export function makeGuide(workspace, run = crypto.randomUUID(), sample = GUIDE_SAMPLE) {
  return {workspace, run, mode:'open', sampleVersion:sample.version};
}

export function guideSample(guide) {
  const {title,company,city,salary,url,jd}=sampleFor(guide?.sampleVersion)||GUIDE_SAMPLE;
  return ['岗位名称：'+title,'公司：'+company,'城市：'+city,'薪资：'+salary,
    '来源：BOSS 直聘','来源网址：'+url,'岗位说明：',jd].join('\n');
}

export function isGuideJob(job, version) {
  const samples=version?[sampleFor(version)]:[GUIDE_SAMPLE,GUIDE_SAMPLE_V1];
  return samples.some(sample=>sample&&job?.url===sample.url&&job.title===sample.title &&
    job.company===sample.company&&job.jd===sample.jd);
}

export function isExampleProfile(profile) {
  return Object.entries(GUIDE_PROFILE).every(([field,value])=>profile[field]===value);
}

export function hasGuideProfile(profile) {
  return ['direction','city','salary','years','skills','dealbreakers','education','career','projects',
    'min_monthly_yuan','skills_complete'].some(field=>Boolean(profile[field])) || profile.stance!=='open';
}

export function guideAnalysis(guide, job, tasks, profileVersion) {
  const task = tasks.find(item=>item.id===guide.evaluationTask && item.posting===job?.id && item.kind==='evaluation');
  const evaluation = job?.result;
  return task?.status==='done'&&evaluation&&!evaluation.historical&&evaluation.id===task.result&&
    evaluation.snapshot===job.snapshot_id&&evaluation.profile===profileVersion&&guide.profileVersion===profileVersion&&
    guide.job===job.id&&isGuideJob(job,guide.sampleVersion)?evaluation:null;
}

export function guideStep(guide, job, tasks, facts, profileVersion) {
  if (!guide.profileVersion || guide.profileVersion!==profileVersion) return 'profile';
  if (!guide.job) return 'import';
  if (!job || job.excluded || !isGuideJob(job,guide.sampleVersion)) return 'recover';
  const task = tasks.find(item=>item.id===guide.evaluationTask && item.posting===job.id && item.kind==='evaluation');
  if (task && ['queued','running','saved'].includes(task.status)) return 'wait';
  const evaluation = guideAnalysis(guide,job,tasks,profileVersion);
  if (!evaluation) return 'analysis';
  if (guide.board?.evaluation!==evaluation.id || guide.board?.snapshot!==evaluation.snapshot) return 'board';
  if (guide.located?.evaluation!==evaluation.id) return 'evidence';
  if (guide.decision!==evaluation.id || job.state!=='contact') return 'decision';
  const draft = guide.draft;
  if (draft?.task!==guide.draftTask || draft?.evaluation!==evaluation.id) return 'draft';
  return facts.some(fact=>fact.synthetic && draft.cited.some(item=>item.id===fact.id && item.version===fact.version))
    ? 'complete' : 'draft';
}

export function verifiedGuideDraft(guide, task, draft, facts) {
  if (guide.mode==='closed' || !task || task.status!=='done' || task.kind!=='draft' || task.id!==guide.draftTask ||
      task.posting!==guide.job || draft?.posting!==guide.job || draft?.id!==task.result ||
      draft.task!==task.id || draft.needs_review || !draft.text) return null;
  return draft.cited.filter(cited=>facts.some(fact=>fact.synthetic && fact.id===cited.id && fact.version===cited.version)
    && draft.selected.some(selected=>selected.id===cited.id && selected.version===cited.version)
    && (guide.draftFacts||[]).some(selected=>selected.id===cited.id && selected.version===cited.version));
}

