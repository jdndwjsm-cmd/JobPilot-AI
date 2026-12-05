import {
  AUTHENTIC_DRAFTS,
  AUTHENTIC_EVALUATION,
  AUTHENTIC_EVIDENCE,
  FREE_CASES,
  GUIDE_PROFILE,
  GUIDE_SAMPLE,
  TUTORIAL_SEED_FACTS,
} from '../data/fixtures.mjs';

const PERSONAL_STORAGE_KEY = 'jobpilot.director.personal.v1';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function makeEmptyProfile() {
  return {
    skills: '',
    years: '',
    education: '',
    min_monthly_yuan: null,
    dealbreakers: '',
    stance: 'open',
    skills_complete: false,
    version: 1,
  };
}

function makeFreshTutorialState(runNumber = 1) {
  return {
    runId: `run-${runNumber}-${Math.random().toString(36).slice(2, 8)}`,
    runNumber,
    profile: makeEmptyProfile(),
    facts: clone(TUTORIAL_SEED_FACTS),
    importDraft: '',
    importPreview: null,
    postings: [],
    tasks: [],
    drafts: {},
    selectedJobId: '',
    activeEvidenceId: '',
    chatSelectedJobId: '',
    chatSelectedFactIds: [],
    draftCitationExpanded: false,
  };
}

function loadPersonalState() {
  try {
    const raw = localStorage.getItem(PERSONAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.profile && Array.isArray(parsed.postings)) return parsed;
    }
  } catch {}
  return {
    profile: makeEmptyProfile(),
    facts: [
      {
        id: 'personal-demo-01',
        version: 1,
        text: '在过往项目中使用 SQL 汇总业务报表并推进流程异常复盘。',
        tag: '个人已确认示例',
        confirmed: true,
        withdrawn: false,
        allow_draft: true,
        synthetic: false,
      },
    ],
    importDraft: '',
    importPreview: null,
    postings: [],
    tasks: [],
    drafts: {},
    selectedJobId: '',
    activeEvidenceId: '',
    chatSelectedJobId: '',
    chatSelectedFactIds: [],
    draftCitationExpanded: false,
  };
}

export function deterministicDigest(text) {
  if (text.trim() === GUIDE_SAMPLE.jd.trim()) return GUIDE_SAMPLE.digest;
  let h1 = 0x811c9dc5;
  let h2 = 0x12345678;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return (h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')).repeat(4).slice(0, 64);
}

export function parsePastedJD(rawText) {
  const text = (rawText || '').trim();
  if (!text) return null;
  const lines = text.split(/\r?\n/);
  const meta = {
    title: '',
    company: '',
    city: '',
    salary: '',
    platformLabel: '手动粘贴',
    url: '',
  };
  let jdStart = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (/^岗位名称[：:]/.test(line)) { meta.title = line.replace(/^岗位名称[：:]/, '').trim(); jdStart = i + 1; }
    else if (/^公司[：:]/.test(line)) { meta.company = line.replace(/^公司[：:]/, '').trim(); jdStart = i + 1; }
    else if (/^城市[：:]/.test(line)) { meta.city = line.replace(/^城市[：:]/, '').trim(); jdStart = i + 1; }
    else if (/^薪资[：:]/.test(line)) { meta.salary = line.replace(/^薪资[：:]/, '').trim(); jdStart = i + 1; }
    else if (/^来源[：:]/.test(line)) { meta.platformLabel = line.replace(/^来源[：:]/, '').trim(); jdStart = i + 1; }
    else if (/^来源网址[：:]/.test(line)) { meta.url = line.replace(/^来源网址[：:]/, '').trim(); jdStart = i + 1; }
    else if (/^岗位说明[：:]/.test(line)) { jdStart = i + 1; break; }
  }
  const jd = lines.slice(jdStart).join('\n').trim() || text;
  if (!meta.title) meta.title = lines[0].slice(0, 32) || '未命名岗位';
  if (!meta.company) meta.company = '手动导入企业';
  if (!meta.city) {
    const cityMatch = text.match(/(杭州|上海|北京|深圳|苏州|广州|成都|南京|宁波|武汉)/);
    meta.city = cityMatch ? cityMatch[1] : '城市待确认';
  }
  if (!meta.salary) {
    const salMatch = text.match(/(\d+\s*[-–~]\s*\d+\s*[KkWw万千](?:\/月)?(?:\s*[·*]\s*\d+薪)?)/);
    meta.salary = salMatch ? salMatch[1] : '薪资待确认';
  }
  const salaryBounds = parseSalaryBounds(meta.salary || jd);
  return {
    ...meta,
    jd,
    digest: deterministicDigest(jd),
    salaryBounds,
  };
}

function parseSalaryBounds(salaryText) {
  const m = (salaryText || '').match(/(\d+(?:\.\d+)?)\s*[-–~]\s*(\d+(?:\.\d+)?)\s*[Kk]/);
  if (!m) return { lower: null, upper: null, basis: 'unknown', label: salaryText || '未披露' };
  const lower = Math.round(Number(m[1]) * 1000);
  const upper = Math.round(Number(m[2]) * 1000);
  return { lower, upper, basis: 'explicit', label: `${m[1]}–${m[2]}K/月（明确月薪）` };
}

export function evaluatePostingLocal(posting, profile) {
  // Exact authentic R2.6 B1-B evaluation when matching the official tutorial JD + profile
  if (posting.digest === GUIDE_SAMPLE.digest) {
    const ev = clone(AUTHENTIC_EVALUATION);
    const minYuan = Number(profile.min_monthly_yuan) || 0;
    const skills = (profile.skills || '').toLowerCase();
    const years = Number(profile.years) || 0;
    const matches = [];
    const gaps = [];
    const unknown = [];
    if (skills.includes('python')) matches.push('Python');
    else unknown.push('Python（画像未列出）');
    if (skills.includes('sql')) matches.push('SQL');
    else unknown.push('SQL（画像未列出）');
    if (years >= 2) matches.push(`${years} 年经验（满足 ≥2 年）`);
    else if (years > 0) gaps.push(`经验 ${years} 年，低于 JD 要求 2 年`);
    else unknown.push('经验年限未填写');
    if (minYuan > 0 && minYuan <= 16000) matches.push(`月薪 16–22K（满足 ≥${Math.round(minYuan / 1000)}K）`);
    else if (minYuan > 22000) gaps.push(`薪资上限 22K 低于你的月薪下限 ${Math.round(minYuan / 1000)}K`);

    ev.projection.matches = matches;
    ev.projection.gaps = gaps;
    ev.projection.unknown = unknown;
    if (gaps.length) {
      ev.projection.action = 'check';
      ev.projection.actionLabel = '核对后沟通';
      ev.projection.fit = 'partial';
      ev.projection.fitLabel = '存在差距';
      ev.projection.gate = 'review';
    } else if (unknown.length) {
      ev.projection.action = 'check';
      ev.projection.actionLabel = '核对后沟通';
      ev.projection.fit = 'partial';
      ev.projection.fitLabel = '部分待确认';
      ev.projection.gate = 'review';
    }
    ev.profileVersion = profile.version;
    ev.created = new Date().toISOString();
    return ev;
  }

  // Honest deterministic local evaluation for any custom JD pasted in Personal Workspace
  const jd = posting.jd || '';
  const lines = jd.split(/\n/).filter(l => l.trim().length > 4);
  const evidence = [];
  let cursor = 0;
  for (let i = 0; i < Math.min(lines.length, 5); i++) {
    const line = lines[i].trim();
    const start = jd.indexOf(line, cursor);
    if (start < 0) continue;
    cursor = start + line.length;
    const isReq = /(Python|SQL|经验|学历|本科|硕士|年|要求|具备|熟悉)/i.test(line);
    const isPay = /(\d+[-–~]\d+K|薪资|双休|出差)/i.test(line);
    evidence.push({
      id: `u${i + 1}`,
      field: isPay ? 'compensation' : isReq ? 'requirements' : 'duties',
      fieldLabel: isPay ? '条件/薪资' : isReq ? '要求' : '职责',
      meaningLabel: '原文已披露 · 本地规则抽取',
      start,
      end: start + line.length,
      quote: line.slice(0, 68),
      ruleNote: '字符偏移已锁定原文片段，可一键定位核验',
      featured: i < 2,
    });
  }

  const userSkills = (profile.skills || '').split(/[、,，\s/]+/).filter(Boolean);
  const matchedSkills = userSkills.filter(s => jd.toLowerCase().includes(s.toLowerCase()));
  const minYuan = Number(profile.min_monthly_yuan) || 0;
  const gaps = [];
  const unknown = [];
  const matches = [...matchedSkills];

  if (posting.salaryBounds?.lower != null) {
    if (minYuan && posting.salaryBounds.upper < minYuan) {
      gaps.push(`薪资上限 ${Math.round(posting.salaryBounds.upper / 1000)}K 低于月薪下限 ${Math.round(minYuan / 1000)}K`);
    } else if (minYuan) {
      matches.push(`薪资区间满足 ≥${Math.round(minYuan / 1000)}K`);
    }
  } else {
    unknown.push('JD 未明确可解析月薪范围，需沟通核实');
  }
  if (!/(双休|无需出差|不出差|远程|居家)/.test(jd)) {
    unknown.push('休假制度或出差要求原文未明确说明');
  }

  const action = gaps.length ? 'skip' : unknown.length ? 'check' : 'advance';
  return {
    engine: 'release-r1-rules-1',
    policy: 'general-draft-2',
    provider: 'mock',
    providerLabel: '本地确定性演示 · ¥0',
    coverage: evidence.length >= 3 ? 0.85 : 0.6,
    lower: gaps.length ? 48 : unknown.length ? 64 : 78,
    upper: gaps.length ? 70 : unknown.length ? 84 : 94,
    s_ref: gaps.length ? 59 : unknown.length ? 74 : 86,
    profileVersion: profile.version,
    created: new Date().toISOString(),
    projection: {
      action,
      actionLabel: action === 'advance' ? '值得沟通' : action === 'check' ? '核对后沟通' : '谨慎评估',
      fit: gaps.length ? 'gap' : unknown.length ? 'partial' : 'match',
      fitLabel: gaps.length ? '存在硬性差距' : unknown.length ? '部分条件待确认' : '较为适合',
      gate: gaps.length ? 'blocked' : unknown.length ? 'review' : 'pass',
      matches,
      gaps,
      unknown,
      hints: ['当前为本地确定性规则演示；接入真实大模型后将增强复杂语义与隐性职责抽取，规则校验继续生效。'],
    },
    rules: [
      { name: '职责明确度', field: 'duties', lower: 26, upper: 36, weight: 40, evidence_ids: evidence.slice(0, 1).map(e => e.id) },
      { name: '薪资可判断性', field: 'compensation', lower: posting.salaryBounds?.lower ? 20 : 8, upper: posting.salaryBounds?.lower ? 25 : 15, weight: 25, evidence_ids: [] },
      { name: '工作条件透明度', field: 'schedule', lower: 10, upper: 16, weight: 20, evidence_ids: [] },
      { name: '筛选条件透明度', field: 'requirements', lower: 8, upper: 14, weight: 15, evidence_ids: [] },
    ],
    evidence: evidence.length ? evidence : clone(AUTHENTIC_EVIDENCE.slice(0, 2)),
  };
}

export function generateGroundedDraftLocal(posting, selectedFacts) {
  const usable = selectedFacts.filter(f => f.confirmed && !f.withdrawn && f.allow_draft);
  if (posting.digest === GUIDE_SAMPLE.digest) {
    const ids = usable.map(f => f.id).sort();
    const key = ids.length === 0 ? 'none' : ids.join('+');
    const tpl = AUTHENTIC_DRAFTS[key] || AUTHENTIC_DRAFTS['fact-ai-01'];
    return {
      id: `draft-${Date.now().toString(36)}`,
      version: 1,
      text: tpl.text,
      generatedText: tpl.text,
      jdAnchor: tpl.jdAnchor,
      selected: clone(usable),
      cited: clone(usable),
      renderVersion: 'grounded-render-2',
      mode: 'local-mock',
      created: new Date().toISOString(),
    };
  }
  const excerpt = posting.evaluation?.evidence?.[0]?.quote?.slice(0, 24) || posting.title;
  const factLine = usable.length
    ? '过往实践中，' + usable.map(f => f.text.replace(/[。.]$/, '')).join('；') + '。'
    : '目前暂未附上直接对应的过往案例，希望能进一步了解岗位看重的核心能力。';
  const text = `您好，看到贵司岗位「${posting.title}」写明「${excerpt}」，${usable.length ? '我在相关方向有过实际经验。' : '对这个方向很有兴趣。'}${factLine}如方便沟通，期待进一步交流岗位详情。`;
  return {
    id: `draft-${Date.now().toString(36)}`,
    version: 1,
    text,
    generatedText: text,
    jdAnchor: { id: posting.evaluation?.evidence?.[0]?.id || 'u1', excerpt, start: 0, end: excerpt.length },
    selected: clone(usable),
    cited: clone(usable),
    renderVersion: 'grounded-render-2',
    mode: 'local-mock',
    created: new Date().toISOString(),
  };
}

export class WorkspaceSandbox {
  constructor() {
    this.scope = 'personal'; // 'personal' | 'tutorial' | 'case:manufacture' | 'case:ai' | 'case:complex'
    this.personal = loadPersonalState();
    this.tutorialRunCounter = 0;
    this.tutorial = makeFreshTutorialState(0);
    this.cases = {};
    for (const [id, preset] of Object.entries(FREE_CASES)) {
      this.cases[id] = clone(preset);
    }
  }

  savePersonal() {
    try {
      localStorage.setItem(PERSONAL_STORAGE_KEY, JSON.stringify(this.personal));
    } catch {}
  }

  /**
   * 100% deterministic fresh sandbox reset for every tutorial launch / replay.
   * Guarantees Pass 1 === Pass 2 === Pass N while NEVER touching personal or free-case data.
   */
  startFreshTutorialRun() {
    this.tutorialRunCounter += 1;
    this.tutorial = makeFreshTutorialState(this.tutorialRunCounter);
    this.scope = 'tutorial';
    return this.tutorial;
  }

  enterPersonal() {
    this.scope = 'personal';
  }

  enterCase(caseId) {
    if (!this.cases[caseId]) return;
    this.scope = `case:${caseId}`;
  }

  activeCase() {
    if (!this.scope.startsWith('case:')) return null;
    return this.cases[this.scope.slice(5)] || null;
  }

  current() {
    return this.scope === 'tutorial' ? this.tutorial : this.personal;
  }

  isTutorial() {
    return this.scope === 'tutorial';
  }

  saveProfile(values) {
    const ws = this.current();
    ws.profile = {
      ...ws.profile,
      ...values,
      min_monthly_yuan: values.min_monthly_yuan === '' || values.min_monthly_yuan == null ? null : Number(values.min_monthly_yuan),
      version: ws.profile.version + 1,
    };
    if (this.scope === 'personal') this.savePersonal();
    return ws.profile;
  }

  previewImport(rawText) {
    const ws = this.current();
    const parsed = parsePastedJD(rawText);
    if (!parsed) return null;
    const dup = ws.postings.find(p => p.digest === parsed.digest || (parsed.url && p.url === parsed.url));
    ws.importDraft = rawText;
    ws.importPreview = {
      id: `prev-${Date.now().toString(36)}`,
      status: dup ? 'same_record' : 'new',
      duplicateOf: dup ? dup.id : null,
      row: parsed,
    };
    if (this.scope === 'personal') this.savePersonal();
    return ws.importPreview;
  }

  commitImport() {
    const ws = this.current();
    const prev = ws.importPreview;
    if (!prev || prev.status !== 'new') return null;
    const job = {
      id: `job-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      ...prev.row,
      state: 'new',
      star: false,
      excluded: false,
      evaluation: null,
      created: new Date().toISOString(),
    };
    ws.postings.unshift(job);
    ws.importPreview = null;
    ws.importDraft = '';
    if (this.scope === 'personal') this.savePersonal();
    return job;
  }

  runEvaluation(jobId) {
    const ws = this.current();
    const job = ws.postings.find(p => p.id === jobId);
    if (!job) return null;
    const evaluation = evaluatePostingLocal(job, ws.profile);
    job.evaluation = evaluation;
    ws.tasks.unshift({
      id: `task-${Date.now().toString(36)}`,
      postingId: job.id,
      postingTitle: job.title,
      status: 'done',
      profileVersion: ws.profile.version,
      created: evaluation.created,
      providerLabel: evaluation.providerLabel,
    });
    if (this.scope === 'personal') this.savePersonal();
    return evaluation;
  }

  setJobState(jobId, state) {
    const ws = this.current();
    const job = ws.postings.find(p => p.id === jobId);
    if (!job) return null;
    job.state = state;
    if (state === 'contact') ws.chatSelectedJobId = job.id;
    if (this.scope === 'personal') this.savePersonal();
    return job;
  }

  toggleFactForChat(factId) {
    const ws = this.current();
    const set = new Set(ws.chatSelectedFactIds);
    if (set.has(factId)) set.delete(factId);
    else set.add(factId);
    ws.chatSelectedFactIds = [...set];
    if (this.scope === 'personal') this.savePersonal();
    return ws.chatSelectedFactIds;
  }

  generateDraft(jobId) {
    const ws = this.current();
    const job = ws.postings.find(p => p.id === jobId);
    if (!job) return null;
    const selected = ws.facts.filter(f => ws.chatSelectedFactIds.includes(f.id));
    const draft = generateGroundedDraftLocal(job, selected);
    ws.drafts[job.id] = draft;
    ws.draftCitationExpanded = false;
    if (this.scope === 'personal') this.savePersonal();
    return draft;
  }
}

export { GUIDE_PROFILE };
