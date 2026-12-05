import { ProductAPI, isActiveTask } from '../../api.mjs';
import { caseStartingRows, experiences, favoriteDetails, fixture, repairDemoCompany } from '../../experience.mjs';
import { parseRows } from '../../model.mjs';
import { evidenceEntries } from '../../product-view.mjs';
import { formatSampleRawText, GUIDE_PROFILE } from '../data/fixtures.mjs';

export const views = ['personal', 'tutorial', 'manufacture', 'ai', 'complex'];
export const usableFact = fact => fact.confirmed && fact.allow_draft && !fact.withdrawn;
export const importLabels = {
  new: '全新岗位 · 无重复记录', same_record: '同一招聘记录 · 已存在', same_jd: '相同原文 · 已存在',
  update: '同一招聘记录 · 新版本', source_conflict: '来源网址与现有记录不符',
  cross: '跨平台疑似同岗', variant: '同岗不同原文', similar_other_company: '不同公司的相似原文',
};
export const platformLabels = { manual: '手动导入', file: '文件', boss: 'BOSS 直聘', zl: '智联招聘', liepin: '猎聘', other: '其他' };
const actionLabels = { advance: '值得沟通', explore: '先问清条件', hold: '信息待确认', skip: '有已知门槛' };
const fitLabels = { match: '高度适合', partial: '部分适合', gap: '存在差距', U: '待确认' };
const fieldLabels = { duties: '岗位职责', compensation: '薪资', schedule: '工作方式', requirements: '任职要求' };
const meaningLabels = {
  responsibility: '明确职责', deliverable: '明确交付物', negotiable: '薪资面议',
  stated_pay: '金额已披露', monthly_pay: '明确月薪', schedule: '明确工作时间',
  travel_required: '要求出差', travel_not_required: '明确无需出差', mandatory: '必需条件',
  preferred: '优先条件', not_required: '明确不限', conflict: '需进一步核对',
};
const autoImportable = new Set(['new','update','variant','similar_other_company']);
export const canCommit = preview => preview.rows.some(item => autoImportable.has(item.status)
  || item.status === 'cross' && preview.keep.has(item.index));

async function previewRow(item) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(item.row.jd_text));
  const digest = Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2,'0')).join('');
  return {
    ...item.row, jd: item.row.jd_text, digest, platformLabel: platformLabels[item.row.platform],
    salaryBounds: { label: item.row.salary || '未披露' },
  };
}
const importRow = (item, format) => ({
  title: item.title, company: item.company, city: item.city || '', url: item.url || '',
  jd_text: item.jd, salary: item.salary || '', platform: item.platform || (format === 'paste' ? 'manual' : 'file'),
});

function emptyWorkspace(view, api = new ProductAPI(view)) {
  return {
    view, api, profile: { version: 0 }, facts: [], postings: [], tasks: [], imports: [], drafts: {},
    history: {}, draftHistory: {}, draftEdits: {}, importDraft: '', importPreview: null, importRepair: null,
    selectedJobId: '', activeEvidenceId: '', chatSelectedJobId: '', chatSelectedFactIds: [],
    draftCitationExpanded: false, runNumber: 0, ready: false, preferences: {},
  };
}

export function bindPosting(row, profileVersion) {
  const { evaluation, ...job } = row;
  const current = evaluation && !evaluation.historical && evaluation.posting === job.id
    && evaluation.snapshot === job.snapshot_id && evaluation.digest === job.digest
    && evaluation.profile === profileVersion;
  if (!current) return { ...job, evaluation: null, historicalEvaluation: evaluation || null };
  const entries = evidenceEntries(evaluation, job.jd)
    .filter(({anchor, locatable}) => locatable && anchor.source === 'jd'
      && anchor.subject === job.id && anchor.sha256 === job.digest);
  const featured = new Set([
    ...entries.filter(entry => entry.fields.some(field => field.field === 'duties')).slice(0,2),
    ...entries.filter(entry => entry.fields.some(field => field.field === 'requirements')).slice(0,1),
  ]);
  if (!featured.size) entries.slice(0,3).forEach(entry => featured.add(entry));
  const evidence = entries
    .map(entry => {
      const { anchor, fields, rules } = entry;
      return {
        ...anchor, featured: featured.has(entry),
        fieldLabel: [...new Set(fields.map(field => fieldLabels[field.field]).filter(Boolean))].join(' / ') || '原文依据',
        meaningLabel: [...new Set(fields.map(field => meaningLabels[field.meaning]).filter(Boolean))].join(' / '),
        ruleNote: rules.map(rule => rule.name).join(' · '),
      };
    });
  return {
    ...job,
    evaluation: {
      ...evaluation, evidence,
      projection: {
        ...evaluation.projection,
        actionLabel: actionLabels[evaluation.projection.action],
        fitLabel: fitLabels[evaluation.projection.fit],
      },
    },
  };
}

function bindDraft(draft, job) {
  const source = draft.provenance;
  const anchor = source?.anchor;
  const anchored = source?.snapshot === job.snapshot_id && source?.jd_sha256 === job.digest
    && Number.isInteger(anchor?.start) && Number.isInteger(anchor?.end)
    && anchor.start >= 0 && anchor.end > anchor.start
    && [...job.jd].slice(anchor.start, anchor.end).join('') === anchor.raw;
  return {
    ...draft,
    jdAnchor: anchored ? { ...anchor, excerpt: anchor.raw } : null,
    generatedText: draft.edited ? null : draft.text,
    needs_review: draft.needs_review || Boolean(anchor && !anchored),
  };
}

export class APIStore {
  constructor() {
    this.generation = 0;
    this.loading = null;
    this.scope = 'personal';
    this.workspaces = { personal: emptyWorkspace('personal'), tutorial: emptyWorkspace('tutorial') };
  }

  get personal() { return this.workspaces.personal; }
  get tutorial() { return this.workspaces.tutorial; }
  get view() { return this.scope.replace(/^case:/, ''); }
  current() { return this.workspaces[this.view]; }
  isTutorial() { return this.view === 'tutorial'; }

  activeCase() {
    const spec = Object.hasOwn(experiences, this.view) && experiences[this.view];
    return spec ? { ...spec, profile: spec.profile, jobs: this.current().postings.filter(job => !job.excluded) } : null;
  }

  async refresh(ws = this.current()) {
    const boot = await ws.api.request('/bootstrap');
    if (boot.view !== ws.view || (ws.view !== 'personal' && (boot.mode !== 'local-mock' || boot.model_consent))
        || (boot.mode === 'live' ? !['live','simulated_transport'].includes(boot.model_consent?.mode)
          : boot.mode !== 'local-mock' || boot.model_consent)) {
      throw new Error('无法确认工作区的分析方式。');
    }
    if (!ws.api.workspace || boot.workspace_id !== ws.api.workspace) throw new Error('无法确认工作区身份。');
    const { postings } = await ws.api.request('/board');
    if (!ws.ready && ws.view !== 'tutorial') {
      try {
        ws.preferences = JSON.parse(localStorage.getItem(this.preferenceKey(ws))) || {};
        ws.boardFilter = ws.preferences.board || {};
      } catch {}
    }
    Object.assign(ws, {
      ready: true, profile: boot.profile, facts: boot.facts, imports: boot.imports,
      policy: boot.policy, tasks: boot.tasks, build: boot.build,
      modelConsent: boot.model_consent, publicDemo: Boolean(boot.public_demo), publicSampleId: boot.public_sample_id,
      postings: postings.map(row => bindPosting(row, boot.profile.version)),
    });
    ws.chatSelectedFactIds = ws.chatSelectedFactIds.filter(id => ws.facts.some(f => f.id === id && usableFact(f)));
    return ws;
  }

  invalidate() {
    this.generation++;
    this.loading?.api.close();
    this.loading = null;
  }

  checkGeneration(expected) {
    if (expected !== this.generation) throw new DOMException('操作已取消', 'AbortError');
  }

  async enter(view, { reload = false } = {}) {
    this.invalidate();
    const generation = this.generation;
    if (!views.includes(view)) throw new Error('工作区无效。');
    if (!reload && view === this.view && this.current().ready) return this.current();
    const previous = this.current();
    const target = emptyWorkspace(view);
    this.loading = target;
    try {
      await this.refresh(target);
      this.checkGeneration(generation);
    } catch (error) {
      target.api.close();
      throw error;
    } finally {
      if (this.loading === target) this.loading = null;
    }
    previous.api.close();
    this.workspaces[view] = target;
    this.scope = ['personal','tutorial'].includes(view) ? view : 'case:' + view;
    return target;
  }

  async startFreshTutorialRun() {
    const entering = this.enter('tutorial', { reload:true });
    const generation = this.generation;
    const old = await entering;
    this.checkGeneration(generation);
    const response = await old.api.request('/tutorial/reset', 'POST', { workspace_id: old.api.workspace });
    this.checkGeneration(generation);
    if (response.view !== 'tutorial' || response.workspace_id === old.api.workspace) {
      throw new Error('教程重玩回执不匹配。');
    }
    const next = emptyWorkspace('tutorial');
    next.api.workspace = response.workspace_id;
    next.runNumber = old.runNumber + 1;
    this.loading = next;
    try {
      await this.refresh(next);
      this.checkGeneration(generation);
      old.api.close();
      this.workspaces.tutorial = next;
      return next;
    } catch (error) {
      next.api.close();
      throw error;
    } finally {
      if (this.loading === next) this.loading = null;
    }
  }

  preferenceKey(ws = this.current()) {
    return 'jobpilot.phase-b-fix.preferences.' + ws.view + '.' + ws.api.workspace;
  }

  savePreferences(values) {
    const ws = this.current();
    if (ws.view === 'tutorial') return;
    const preferences = { ...ws.preferences, ...values };
    localStorage.setItem(this.preferenceKey(ws), JSON.stringify(preferences));
    ws.preferences = preferences;
  }

  previewFavorites() {
    const rows = favoriteDetails(this.view);
    if (!rows.length) throw new Error('当前案例没有完整原文的收藏示例。');
    return this.previewRows(rows);
  }

  sampleText() {
    return this.activeCase() ? fixture(this.view, this.current().postings) : formatSampleRawText();
  }

  sampleProfile() {
    const preset = this.activeCase()?.profile;
    if (!preset) return { ...this.current().profile, ...GUIDE_PROFILE };
    const { facts, ...fields } = preset;
    return { ...this.current().profile, ...fields, years: fields.years.match(/\d+/)?.[0] || '',
      education: fields.education.split(' · ')[0] };
  }

  async saveProfile(values) {
    const ws = this.current();
    const saved = await ws.api.request('/profile','PUT',{ ...ws.profile, ...values });
    await this.refresh(ws);
    return saved;
  }

  async saveFact(values) {
    const ws = this.current();
    const result = await ws.api.request('/facts','PUT',values);
    await this.refresh(ws);
    ws.drafts = {};
    ws.draftHistory = {};
    return result;
  }

  async addSyntheticFact() {
    const ws = this.current();
    await ws.api.request('/facts/synthetic','POST',{});
    await this.refresh(ws);
  }

  async previewImport(rawText, format = 'paste') {
    if (new TextEncoder().encode(rawText).length > 524288) throw new Error('内容超过 512 KiB，请分批导入。');
    const ws = this.current();
    const rows = parseRows(rawText,format);
    if (rows.length === 1 && !rows[0].title && !rows[0].company) rows[0].jd = rawText;
    for (const row of rows) row.company ||= this.activeCase() ? repairDemoCompany(this.view,row) : '';
    return this.previewRows(rows, format);
  }

  async previewRows(rows, format = 'paste') {
    const ws = this.current();
    if (!rows.length || rows.length > 200) throw new Error('单次可导入 1 至 200 条。');
    if (rows.some(row => !row.title?.trim() || !row.company?.trim() || !row.jd?.trim())) {
      ws.importRepair = { rows, format };
      return null;
    }
    const review = await ws.api.request('/imports/preview','POST',{ rows: rows.map(row => importRow(row, format)) });
    const entries = await Promise.all(review.rows.map(async item => ({ ...item, display: await previewRow(item) })));
    ws.api.controller.signal.throwIfAborted();
    ws.importRepair = null;
    ws.importPreview = {
      ...review, status: entries[0].status, row: entries[0].display, keep: new Set(), rows: entries,
    };
    return ws.importPreview;
  }

  restoreCase() {
    if (!this.activeCase()) throw new Error('仅能从当前案例补回示例岗位。');
    return this.previewRows(caseStartingRows(this.view));
  }

  async commitImport() {
    const ws = this.current();
    const preview = ws.importPreview;
    if (!preview || !canCommit(preview)) return null;
    let receipt;
    try {
      receipt = await ws.api.request('/imports/' + preview.id + '/commit','POST',{ keep: [...preview.keep] });
    } catch (error) {
      if (error.code === 'stale_preview') ws.importPreview = null;
      throw error;
    }
    await this.refresh(ws);
    ws.importPreview = null;
    ws.importDraft = '';
    ws.lastImport = receipt;
    ws.selectedJobId = receipt.postings[0] || '';
    return ws.postings.find(job => job.id === ws.selectedJobId);
  }

  async loadPosting(jobId) {
    const ws = this.current();
    const [job, history] = await Promise.all([
      ws.api.request('/postings/' + jobId),
      ws.api.request('/postings/' + jobId + '/evaluations'),
    ]);
    if (job.id !== jobId) throw new Error('岗位回执不一致。');
    ws.history[jobId] = history.evaluations.filter(ev => ev.posting === jobId);
    const current = ws.history[jobId].find(ev => !ev.historical);
    const record = bindPosting({ ...job, evaluation: current || ws.history[jobId][0] }, ws.profile.version);
    ws.postings = ws.postings.map(prior => prior.id === record.id ? record : prior);
    return record;
  }

  async setJobState(jobId, changes) {
    const ws = this.current();
    const job = ws.postings.find(item => item.id === jobId);
    const saved = await ws.api.request('/postings/' + jobId + '/user-state','PUT',{ revision: job.revision, ...changes });
    if (saved.id !== jobId) throw new Error('岗位回执不一致。');
    await this.refresh(ws);
    if (changes.state === 'contact') ws.chatSelectedJobId = job.id;
    return saved;
  }

  toggleFactForChat(factId) {
    const ws = this.current();
    if (!ws.facts.some(f => f.id === factId && usableFact(f))) return ws.chatSelectedFactIds;
    const selected = new Set(ws.chatSelectedFactIds);
    if (selected.has(factId)) selected.delete(factId);
    else if (selected.size < 12) selected.add(factId);
    ws.chatSelectedFactIds = [...selected];
    return ws.chatSelectedFactIds;
  }

  async loadDrafts(jobId, resultId) {
    const ws = this.current();
    const job = ws.postings.find(item => item.id === jobId);
    if (!job) return null;
    const result = await ws.api.request('/postings/' + jobId + '/drafts');
    ws.draftHistory[jobId] = result.drafts.filter(draft => draft.posting === jobId).map(draft => bindDraft(draft, job));
    const draft = resultId
      ? ws.draftHistory[jobId].find(item => item.id === resultId)
      : ws.draftHistory[jobId][0];
    if (draft) ws.drafts[jobId] = draft;
    else delete ws.drafts[jobId];
    return draft;
  }

  async saveDraft(jobId, text) {
    const ws = this.current();
    const draft = ws.drafts[jobId];
    const result = await ws.api.request('/postings/' + jobId + '/drafts','PUT',{
      id: draft?.id || null, version: draft?.version || 0, text,
    });
    if (result.posting !== jobId) throw new Error('稿件回执不一致。');
    return this.loadDrafts(jobId, result.id);
  }

  async runTask(kind, jobId, onUpdate, existingId, monthlyConfirmed = false, authorization) {
    const ws = this.current();
    const job = ws.postings.find(item => item.id === jobId);
    if (!job) throw new Error('找不到当前岗位。');
    const profile = ws.profile.version;
    const isDraft = kind === 'draft';
    const path = isDraft ? '/postings/' + jobId + '/drafts' : '/evaluation-tasks';
    const facts = ws.facts.filter(f => ws.chatSelectedFactIds.includes(f.id) && usableFact(f))
      .map(({ id, version }) => ({ id, version }));
    const resume = existingId || !authorization && ws.tasks.find(task => task.posting === jobId && task.kind === kind && isActiveTask(task))?.id;
    const payload = isDraft ? { facts } : { posting_id: jobId, monthly_confirmed: monthlyConfirmed };
    if (authorization) payload.consent = authorization.consent;
    let task = resume ? await ws.api.request('/evaluation-tasks/' + resume)
      : authorization?.idempotency_key
        ? await ws.api.request(path, 'POST', { ...payload, idempotency_key: authorization.idempotency_key })
        : await ws.api.submit(path, payload, job.snapshot_id + ':' + profile);
    const id = task.id;
    const deadline = Date.now() + 90000;
    while (true) {
      if (ws !== this.current() || task.posting !== jobId || task.id !== id || task.kind !== kind) {
        throw new DOMException('工作区或任务已切换。','AbortError');
      }
      ws.tasks = [task, ...ws.tasks.filter(item => item.id !== id)];
      onUpdate(task);
      if (!isActiveTask(task)) break;
      if (Date.now() > deadline) throw new Error('任务仍在进行，可继续查看状态。');
      await new Promise(resolve => setTimeout(resolve, 150));
      task = await ws.api.request('/evaluation-tasks/' + id);
    }
    if (task.status !== 'done' || !task.result) throw new Error(task.error || '任务未完成，可重试。');
    await this.refresh(ws);
    const current = ws.postings.find(item => item.id === jobId);
    if (current?.snapshot_id !== job.snapshot_id || ws.profile.version !== profile) {
      throw new Error('岗位或资料版本已变化，本次结果可在历史记录查看。');
    }
    if (isDraft) {
      const draft = await this.loadDrafts(jobId, task.result);
      if (!draft || draft.task !== id) throw new Error('稿件回执不一致。');
      ws.draftCitationExpanded = false;
      return draft;
    }
    const result = await ws.api.request('/evaluations/' + task.result);
    if (result.task !== id || current.evaluation?.id !== result.id) {
      throw new Error('当前结果已更新，请查看历史评估。');
    }
    return current.evaluation;
  }

  cancelTask(taskId) {
    return this.current().api.request('/evaluation-tasks/' + taskId + '/cancel','POST',{});
  }
}
