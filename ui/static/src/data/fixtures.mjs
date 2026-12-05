/**
 * 100% authentic fixtures extracted directly from JobPilot AI R2.6 B1-B
 * (commit 8ae05dfdddb065b440d81acbaa96efdcb68e3066, local-mock + grounded-render-2).
 * Zero fabricated model outputs, zero fabricated eval scores, zero personal data.
 */

export const BASELINE_META = Object.freeze({
  designBaseline: 'Stage 07.3 Gate B.6 (v0.7.3-gate-b6-baseline)',
  technicalBaseline: 'R2.6 B1-B (8ae05dfdddb065b440d81acbaa96efdcb68e3066)',
  runtimeMode: '本地确定性演示 · 零外部模型调用 · ¥0',
  renderEngine: 'grounded-render-2',
  policyVersion: 'general-draft-2',
  rulesEngine: 'release-r1-rules-1',
});

export const GUIDE_PROFILE = Object.freeze({
  skills: 'Python、SQL',
  years: '3',
  education: '本科',
  min_monthly_yuan: 12000,
  dealbreakers: '',
  stance: 'open',
  skills_complete: false,
});

export const PROFILE_RULE_HINTS = Object.freeze({
  skills: '用于与 JD 技能门槛逐项核对',
  years: '与 JD 经验年限要求硬性比对',
  education: '核对学历门槛，不自动推断未写明条件',
  min_monthly_yuan: '低于 12K/月 将触发薪资底线风险提示',
  dealbreakers: '若设置拒绝出差，将核对 JD 出差声明',
  stance: '决定行动建议倾向「值得沟通」还是「谨慎核对」',
});

export const GUIDE_JD = [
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
].join('\n');

export const GUIDE_SAMPLE = Object.freeze({
  version: 'manufacturing-ai-v2',
  title: '制造 AI 应用实施顾问',
  company: '虚构智联制造科技',
  city: '杭州',
  salary: '16–22K/月',
  platform: 'boss',
  platformLabel: 'BOSS 直聘',
  url: 'https://fixture.invalid/boss/manufacturing-ai-implementation-v2',
  digest: '3486dd08b8da2304df41dee8c0288188921948754329f2474c58188762b8e6ef',
  jd: GUIDE_JD,
});

export function formatSampleRawText() {
  return [
    '岗位名称：' + GUIDE_SAMPLE.title,
    '公司：' + GUIDE_SAMPLE.company,
    '城市：' + GUIDE_SAMPLE.city,
    '薪资：' + GUIDE_SAMPLE.salary,
    '来源：' + GUIDE_SAMPLE.platformLabel,
    '来源网址：' + GUIDE_SAMPLE.url,
    '岗位说明：',
    GUIDE_SAMPLE.jd,
  ].join('\n');
}

/**
 * Authentic synthetic verified experiences from app/workspace.py SEEDS['ai'].
 */
export const TUTORIAL_SEED_FACTS = Object.freeze([
  {
    id: 'fact-ai-01',
    version: 1,
    text: '用 Python 清洗过合成问答样本，记录失败分类。',
    tag: '数据处理 · 评测基础',
    confirmed: true,
    withdrawn: false,
    allow_draft: true,
    synthetic: true,
  },
  {
    id: 'fact-ai-02',
    version: 1,
    text: '参与过虚构团队的知识库需求访谈。',
    tag: '需求访谈 · 业务落地',
    confirmed: true,
    withdrawn: false,
    allow_draft: true,
    synthetic: true,
  },
]);

/**
 * Exact 9 evidence anchors with verified character offsets [start, end] from R2.6 B1-B ReleaseMockProvider.
 */
export const AUTHENTIC_EVIDENCE = Object.freeze([
  {
    id: 'c1',
    field: 'duties',
    fieldLabel: '职责',
    meaningLabel: '原文已披露 · 明确职责',
    start: 5,
    end: 45,
    quote: '负责访谈制造现场和工艺团队，梳理知识库问答场景，把高频问题和业务限制写入需求清单',
    ruleNote: '核心职责具体可验证，支撑职责明确度评估',
    featured: true,
  },
  {
    id: 'c2',
    field: 'duties',
    fieldLabel: '职责',
    meaningLabel: '原文已披露 · 明确职责',
    start: 47,
    end: 73,
    quote: '设计面向一线员工的知识库问答原型，组织试用并跟踪反馈',
    ruleNote: '明确原型设计与试用闭环任务',
    featured: true,
  },
  {
    id: 'c3',
    field: 'duties',
    fieldLabel: '职责',
    meaningLabel: '原文已披露 · 明确交付物',
    start: 75,
    end: 107,
    quote: '交付需求清单、可试用的问答原型和验收记录，向业务团队说明使用范围',
    ruleNote: '存在清晰交付物，命中职责明确度最高档（34–40）',
    featured: false,
  },
  {
    id: 'c4',
    field: 'requirements',
    fieldLabel: '要求',
    meaningLabel: '硬性技能 · 匹配画像 Python、SQL',
    start: 115,
    end: 150,
    quote: '具备 Python 和 SQL 数据处理能力，能整理问答样本并核查结果',
    ruleNote: '与求职画像「Python、SQL」完全命中',
    featured: true,
  },
  {
    id: 'c5',
    field: 'requirements',
    fieldLabel: '要求',
    meaningLabel: '经验年限 · 匹配画像 3 年 ≥ 2 年',
    start: 152,
    end: 178,
    quote: '至少 2 年业务系统实施经验，能与产品和现场团队协作',
    ruleNote: '画像 3 年经验满足 ≥2 年硬门槛',
    featured: false,
  },
  {
    id: 'c6',
    field: 'requirements',
    fieldLabel: '要求',
    meaningLabel: '加分项 · 优先条件',
    start: 180,
    end: 195,
    quote: '有制造现场知识库项目经验者优先',
    ruleNote: '非一票否决硬门槛，计作参考优先项',
    featured: false,
  },
  {
    id: 'c7',
    field: 'compensation',
    fieldLabel: '薪资',
    meaningLabel: '明确月薪 · 高于下限 12K',
    start: 206,
    end: 217,
    quote: '薪资：16–22K/月',
    ruleNote: '月薪下限 16K ≥ 画像底线 12K，薪资口径明确',
    featured: false,
  },
  {
    id: 'c8',
    field: 'schedule',
    fieldLabel: '工作方式',
    meaningLabel: '工作制透明 · 双休常驻',
    start: 218,
    end: 225,
    quote: '双休，常驻杭州',
    ruleNote: '休假与常驻城市透明披露',
    featured: false,
  },
  {
    id: 'c9',
    field: 'schedule',
    fieldLabel: '工作方式',
    meaningLabel: '出差声明 · 无需出差',
    start: 226,
    end: 238,
    quote: '无需出差，以本地协作为主',
    ruleNote: '无隐藏出差风险，满足工作方式核对',
    featured: false,
  },
]);

export const AUTHENTIC_EVALUATION = Object.freeze({
  engine: 'release-r1-rules-1',
  policy: 'general-draft-2',
  provider: 'mock',
  providerLabel: '本地确定性演示 · ¥0',
  coverage: 1.0,
  lower: 80,
  upper: 100,
  s_ref: 90,
  projection: {
    action: 'advance',
    actionLabel: '值得沟通',
    fit: 'match',
    fitLabel: '高度适合',
    gate: 'pass',
    matches: ['Python', 'SQL', '2 年经验', '月薪 ≥ 12K'],
    gaps: [],
    unknown: [],
    hints: ['JD 中明确列出可验证交付物（需求清单、问答原型、验收记录），且薪资、休假、出差条件全部公开。'],
  },
  rules: [
    { name: '职责明确度', field: 'duties', lower: 34, upper: 40, weight: 40, evidence_ids: ['c1', 'c2', 'c3'] },
    { name: '薪资可判断性', field: 'compensation', lower: 21, upper: 25, weight: 25, evidence_ids: ['c7'] },
    { name: '工作条件透明度', field: 'schedule', lower: 13, upper: 20, weight: 20, evidence_ids: ['c8', 'c9'] },
    { name: '筛选条件透明度', field: 'requirements', lower: 12, upper: 15, weight: 15, evidence_ids: ['c4', 'c5'] },
  ],
  evidence: AUTHENTIC_EVIDENCE,
});

/**
 * Exact authentic grounded-render-2 outputs produced by R2.6 B1-B backend for each fact selection combo.
 */
export const AUTHENTIC_DRAFTS = Object.freeze({
  'fact-ai-01': {
    text: '您好，看到贵司岗位职责写明「交付需求清单、可试用的问答原型和验收记录」，我在相关方向有过实际经验。过往实践中，我用 Python 清洗过合成问答样本，记录失败分类。如方便沟通，期待进一步交流岗位详情。',
    jdAnchor: { id: 'c3', excerpt: '交付需求清单、可试用的问答原型和验收记录', start: 75, end: 95 },
    citedIds: ['fact-ai-01'],
    templateKey: 'direct_match',
  },
  'fact-ai-02': {
    text: '您好，看到贵司岗位职责写明「设计面向一线员工的知识库问答原型」，我在其中相关环节有过一定实践基础。我此前参与过虚构团队的知识库需求访谈。如方便沟通，期待进一步了解岗位侧重点。',
    jdAnchor: { id: 'c2', excerpt: '设计面向一线员工的知识库问答原型', start: 47, end: 63 },
    citedIds: ['fact-ai-02'],
    templateKey: 'direct_match_partial',
  },
  'fact-ai-01+fact-ai-02': {
    text: '您好，看到贵司岗位职责写明「设计面向一线员工的知识库问答原型」，我有两段相关实践可以对应。过往实践中，我用 Python 清洗过合成问答样本，记录失败分类。另外，我还参与过虚构团队的知识库需求访谈。如有机会，希望能进一步聊下具体契合点。',
    jdAnchor: { id: 'c2', excerpt: '设计面向一线员工的知识库问答原型', start: 47, end: 63 },
    citedIds: ['fact-ai-01', 'fact-ai-02'],
    templateKey: 'multi_experience',
  },
  none: {
    text: '您好，仔细看过贵司岗位职责写明「负责访谈制造现场和工艺团队」的介绍，对这个方向很有兴趣。目前暂未附上直接对应的过往案例，希望能进一步了解岗位看重的核心能力。',
    jdAnchor: { id: 'c1', excerpt: '负责访谈制造现场和工艺团队', start: 5, end: 18 },
    citedIds: [],
    templateKey: 'sincere_interest',
  },
});

/**
 * Free-exploration industry case presets (isolated from Tutorial Sandbox & Personal Workspace).
 */
export const FREE_CASES = Object.freeze({
  manufacture: {
    id: 'manufacture',
    name: '制造业工程师求职',
    persona: '林工 · 工艺与排产方向（虚构）',
    summary: '批量筛选排产、物料与 IE 岗位',
    icon: 'workbench',
    jobs: [
      {
        id: 'mfg-1',
        title: '生产计划与排产专员（PMC）',
        company: '虚构华东精密部件',
        city: '苏州',
        salary: '12–16K/月',
        action: 'advance',
        actionLabel: '值得沟通',
        fit: 'match',
        fitLabel: '高度适合',
        score: '78–94 分',
        state: 'contact',
        jd: '岗位职责\n负责装配线周排程编制与换线协调，跟踪物料齐套与缺料预警。\n每周输出产能达成率与停线异常复盘报表。\n\n任职要求\n2 年以上制造业 PMC / IE 经验，熟练使用 Excel 与 ERP 系统。\n\n薪酬与工作方式\n薪资：12–16K/月，双休，无需出差。',
      },
      {
        id: 'mfg-2',
        title: '制造数字化现场工程师',
        company: '虚构星河装备制造',
        city: '宁波',
        salary: '14–19K/月',
        action: 'check',
        actionLabel: '核对后沟通',
        fit: 'partial',
        fitLabel: '部分适合',
        score: '64–82 分',
        state: 'new',
        jd: '岗位职责\n配合 MES 实施团队整理产线工单与质量采集点。\n\n任职要求\n了解生产流程与 SQL 查询，能接受华东区短期驻厂。\n\n薪酬与工作方式\n薪资：14–19K/月，具体出差频率面议。',
      },
      {
        id: 'mfg-3',
        title: '驻外工艺主管（高频出差）',
        company: '虚构远拓工业科技',
        city: '无锡',
        salary: '10–13K/月',
        action: 'skip',
        actionLabel: '建议略过',
        fit: 'gap',
        fitLabel: '硬性冲突',
        score: '42–60 分',
        state: 'skipped',
        jd: '岗位职责\n长期驻客户现场负责产线爬坡。\n\n任职要求\n接受全年 70% 以上全国出差与单双休轮班。\n\n薪酬与工作方式\n薪资：10–13K/月。',
      },
    ],
  },
  ai: {
    id: 'ai',
    name: '转型 AI 应用岗位',
    persona: '周帆 · 业务转 AI 实施方向（虚构）',
    summary: '核对转型岗位的要求与经历',
    icon: 'analysis',
    jobs: [
      {
        id: 'ai-case-1',
        title: '企业知识库 AI 产品专员',
        company: '虚构明镜数科',
        city: '杭州',
        salary: '18–25K/月',
        action: 'advance',
        actionLabel: '值得沟通',
        fit: 'match',
        fitLabel: '高度适合',
        score: '82–96 分',
        state: 'contact',
        jd: '岗位职责\n梳理企业内部客服与售后知识库场景，建立问答评测集并持续迭代召回质量。\n\n任职要求\n具备 Python / SQL 数据分析能力，理解 RAG 与 Prompt 评测方法。\n\n薪酬与工作方式\n薪资：18–25K/月，双休，杭州本地办公。',
      },
      {
        id: 'ai-case-2',
        title: 'AI 应用实施工程师（售前+交付）',
        company: '虚构智帆云算',
        city: '上海',
        salary: '15–22K/月',
        action: 'check',
        actionLabel: '核对后沟通',
        fit: 'partial',
        fitLabel: '部分适合',
        score: '66–84 分',
        state: 'new',
        jd: '岗位职责\n对接大客户梳理 Agent 工作流需求并交付试运行版本。\n\n任职要求\n有 2 年以上 SaaS / 业务系统实施经验；薪资构成含绩效，需进一步确认底薪比例。\n\n薪酬与工作方式\n薪资：15–22K/月（含 20% 绩效），偶发江浙沪出差。',
      },
    ],
  },
  complex: {
    id: 'complex',
    name: '复杂求职任务管理',
    persona: '陈默 · 跨平台多岗并行筛选（虚构）',
    summary: '跨平台查重、排除与恢复',
    icon: 'filter',
    jobs: [
      {
        id: 'cx-1',
        title: '供应链数据分析师',
        company: '虚构海川物流集团',
        city: '上海',
        salary: '16–21K/月',
        action: 'advance',
        actionLabel: '值得沟通',
        fit: 'match',
        fitLabel: '高度适合',
        score: '79–93 分',
        state: 'contact',
        jd: '岗位职责\n搭建库存周转与缺货异常看板，支持月度供需复盘。\n\n任职要求\n精通 SQL 与 Python，有仓储/供应链业务背景优先。\n\n薪酬与工作方式\n薪资：16–21K/月，双休，无需出差。',
      },
      {
        id: 'cx-2',
        title: '业务运营专家（待核实外包主体）',
        company: '虚构速达人力服务',
        city: '杭州',
        salary: '面议',
        action: 'hold',
        actionLabel: '暂缓核对',
        fit: 'unknown',
        fitLabel: '待确认',
        score: '38–68 分',
        state: 'deferred',
        jd: '岗位职责\n协助项目团队推进日常运营与数据整理。\n\n薪酬与工作方式\n薪资面议，工作地点与合同主体面试沟通。',
      },
    ],
  },
});
