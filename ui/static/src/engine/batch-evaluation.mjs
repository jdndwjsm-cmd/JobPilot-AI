/**
 * Isolated serial batch evaluation state machine for free-mode workspaces.
 * Reuses the frozen APIStore.runTask / cancelTask / refresh contracts strictly serially (max 1 active task).
 * Never mutates backend contracts, never fabricates evaluations, never runs Promise.all.
 */
import { isActiveTask } from '../../api.mjs';
import { canProcessJob, isProcessedJob } from '../ui/free-mode.mjs';

const META_PREFIX = 'jobpilot.fix73.batch-meta.';
const TERMINAL_PAUSES = new Set([
  'task_busy',
  'budget_exhausted',
  'session_required',
  'workspace_required',
  'model_consent_stale',
  'stale_profile',
  'profile_changed',
]);

export function classifyPostingForBatch(job) {
  if (!job || job.excluded) return 'excluded';
  if (isProcessedJob(job)) return 'processed';
  if (job.evaluation) return 'analyzed';
  if (job.historicalEvaluation) return 'stale';
  return 'pending';
}

export function eligibleBatchPostings(ws) {
  return (ws?.postings || []).filter(canProcessJob);
}

export function pendingBatchPostings(ws) {
  return eligibleBatchPostings(ws).filter(job => !job.evaluation);
}

export function summarizeBatch(batch) {
  const counts = {
    total: 0,
    pending: 0,
    running: 0,
    done: 0,
    failed: 0,
    needsConfirm: 0,
    stopped: 0,
    unknown: 0,
    skipped: 0,
  };
  if (!batch?.items) return counts;
  counts.total = batch.items.length;
  for (const item of batch.items) {
    if (item.status === 'queued') counts.pending += 1;
    else if (item.status === 'running') counts.running += 1;
    else if (item.status === 'done') counts.done += 1;
    else if (item.status === 'failed') counts.failed += 1;
    else if (item.status === 'needs_confirm') counts.needsConfirm += 1;
    else if (item.status === 'stopped') counts.stopped += 1;
    else if (item.status === 'unknown') counts.unknown += 1;
    else if (item.status === 'skipped') counts.skipped += 1;
  }
  return counts;
}

export function isBatchActive(batch) {
  return Boolean(batch && (batch.status === 'running' || batch.status === 'stopping'));
}

export function createBatchWorkspaceState() {
  return {
    mode: 'single', // 'single' | 'batch'
    selectedIds: new Set(),
    monthlyConfirmedByJob: new Map(), // strictly per-job confirmation
    reanalyzeConfirmed: false,
    selectionKey: '',
    recoveredOlderIds: [],
    recoveredBlockedCount: 0,
    recoveredProfileChanged: false,
    activeBatch: null,
    recoveredPendingIds: [],
    historyLog: [],
    maxConcurrentObserved: 0,
  };
}

function metaKey(ws) {
  if (!ws?.ready || !ws.api?.workspace || ws.view === 'tutorial') return '';
  return `${META_PREFIX}${ws.view}.${ws.api.workspace}`;
}

export function saveBatchMeta(ws, batchState) {
  const key = metaKey(ws);
  if (!key) return;
  const batch = batchState?.activeBatch;
  if (!batch) return;
  try {
    const raw = readBatchRecord(ws, key);
    if (raw?.latestBatchStartedAt > batch.startedAt) return;
    const previous = loadRecoveryRecords(raw);
    const currentIds = new Set(batch.items.map(item => item.jobId));
    const unfinished = previous.filter(item => !currentIds.has(item.jobId));
    for (const { jobId, snapshotId, taskId, taskStatus, status } of batch.items) {
      if (!['done', 'skipped'].includes(status)) {
        unfinished.push({ jobId, snapshotId, taskId, taskStatus, status, batchId: batch.id, profileVersion: batch.profileVersion });
      }
    }
    if (!unfinished.length) {
      sessionStorage.removeItem(key);
      return;
    }
    sessionStorage.setItem(key, JSON.stringify({
      workspaceId: ws.api.workspace,
      view: ws.view,
      profileVersion: batch.profileVersion,
      latestBatchId: batch.id,
      latestBatchStartedAt: batch.startedAt,
      items: unfinished,
      updatedAt: Date.now(),
    }));
  } catch {}
}

export function readBatchRecovery(ws) {
  const recovery = { ready: [], older: [], interrupted: [], blocked: [], profileChanged: false };
  const key = metaKey(ws);
  if (!key) return recovery;
  try {
    const raw = readBatchRecord(ws, key);
    for (const item of loadRecoveryRecords(raw)) {
      const job = ws.postings.find(posting => posting.id === item.jobId && !posting.excluded);
      if (!job || (item.snapshotId && job.snapshot_id !== item.snapshotId)) continue;
      const profileChanged = item.profileVersion !== ws.profile.version;
      recovery.profileChanged ||= profileChanged;
      const task = receiptForItem(ws, item);
      const active = ws.tasks.some(task => task.posting === job.id && isActiveTask(task));
      const ready = item.batchId && item.batchId === raw?.latestBatchId ? recovery.ready : recovery.older;
      if (active || (item.taskId && !task)) {
        recovery.blocked.push(job.id);
      } else if (task?.status === 'done' && task.result && job.evaluation?.id === task.result) {
        if (canProcessJob(job) && !profileChanged && resultNeedsPayDecision(job.evaluation)) ready.push(job.id);
      } else if (isUncertain(item, task) || (task?.status === 'done' && !profileChanged)) {
        recovery.blocked.push(job.id);
      } else if (canProcessJob(job) && !profileChanged && !job.evaluation) {
        ready.push(job.id);
        recovery.interrupted.push(job.id);
      }
    }
  } catch {}
  return recovery;
}

function readBatchRecord(ws, key) {
  const raw = JSON.parse(sessionStorage.getItem(key) || 'null');
  return raw?.workspaceId === ws.api.workspace && raw.view === ws.view ? raw : null;
}

function loadRecoveryRecords(raw) {
  if (!raw) return [];
  return (raw.items ?? (raw.pendingJobIds || []).map(jobId => ({ jobId, status: 'unknown' })))
    .map(item => ({ profileVersion: raw.profileVersion, ...item }));
}

function receiptForItem(ws, item) {
  return item.taskId && ws.tasks.find(task =>
    task.id === item.taskId && task.posting === item.jobId && task.kind === 'evaluation');
}

function isUncertain(item, task) {
  if (task) return isActiveTask(task) || task.status === 'unknown';
  return ['running', 'unknown'].includes(item.status)
    || (['queued', 'stopped'].includes(item.status) && ['submitting', 'queued', 'running'].includes(item.taskStatus));
}

function resultNeedsPayDecision(evaluation) {
  return Boolean(evaluation?.pay_interpretation?.monthly_inference
    && evaluation.pay_interpretation.monthly_basis !== 'user_confirmed');
}

export function loadBatchMeta(ws) {
  return readBatchRecovery(ws).ready;
}

export function clearBatchMeta(ws) {
  const key = metaKey(ws);
  if (!key) return;
  try { sessionStorage.removeItem(key); } catch {}
}

export function syncBatchSelection(ws, batchState) {
  const valid = new Set(eligibleBatchPostings(ws).map(job => job.id));
  for (const id of [...batchState.selectedIds]) {
    if (!valid.has(id)) batchState.selectedIds.delete(id);
  }
  for (const id of [...batchState.monthlyConfirmedByJob.keys()]) {
    if (!valid.has(id)) batchState.monthlyConfirmedByJob.delete(id);
  }
  const selectionKey = batchSelectionKey(ws, batchState);
  if (selectionKey !== batchState.selectionKey) {
    batchState.selectionKey = selectionKey;
    batchState.reanalyzeConfirmed = false;
    const sameProfile = batchState.monthlySelectionContext === batchContextKey(ws);
    const eligible = new Map(ws.postings.filter(job => job.pay?.monthly_inference).map(job => [job.id, job.snapshot_id]));
    for (const [id, snapshot] of batchState.bulkMonthlySnapshots || []) {
      if (!sameProfile || !batchState.selectedIds.has(id) || eligible.get(id) !== snapshot) {
        batchState.bulkMonthlySnapshots.delete(id);
      }
    }
    batchState.bulkMonthlyKey = '';
  }
  if (!batchState.activeBatch) {
    const recovery = readBatchRecovery(ws);
    batchState.recoveredPendingIds = recovery.ready;
    batchState.recoveredOlderIds = recovery.older;
    batchState.recoveredBlockedCount = recovery.blocked.length;
    batchState.recoveredProfileChanged = recovery.profileChanged;
  }
}

function batchContextKey(ws) {
  return JSON.stringify([ws.view, ws.api.workspace, ws.profile.version]);
}

function batchSelectionKey(ws, batchState) {
  return JSON.stringify([batchContextKey(ws), ws.postings.filter(job => batchState.selectedIds.has(job.id))
    .map(job => [job.id, job.snapshot_id, job.evaluation?.id ?? '', Boolean(job.pay?.monthly_inference)])
    .sort(([a], [b]) => a.localeCompare(b)), [...batchState.monthlyConfirmedByJob].sort(([a], [b]) => a.localeCompare(b))]);
}

export function confirmBatchReanalysis(ws, batchState, confirmed) {
  syncBatchSelection(ws, batchState);
  batchState.reanalyzeConfirmed = confirmed ? batchState.selectionKey : false;
}

export function confirmBatchMonthly(ws, batchState, confirmed) {
  syncBatchSelection(ws, batchState);
  batchState.bulkMonthlySnapshots = new Map(confirmed ? eligibleBatchPostings(ws)
    .filter(job => batchState.selectedIds.has(job.id) && job.pay?.monthly_inference)
    .map(job => [job.id, job.snapshot_id]) : []);
  batchState.monthlySelectionContext = batchContextKey(ws);
  batchState.bulkMonthlyKey = confirmed ? batchState.selectionKey : '';
  batchState.reanalyzeConfirmed = false;
}

export function jobMonthlyConfirmed(ws, batchState, job) {
  return Boolean(job.pay?.monthly_inference && (batchState.monthlyConfirmedByJob.get(job.id)
    ?? (batchState.monthlySelectionContext === batchContextKey(ws) && batchState.bulkMonthlySnapshots?.get(job.id) === job.snapshot_id)));
}

export function selectAllPending(ws, batchState) {
  clearBatchSelection(batchState);
  for (const job of pendingBatchPostings(ws)) {
    batchState.selectedIds.add(job.id);
  }
  batchState.reanalyzeConfirmed = false;
  syncBatchSelection(ws, batchState);
}

export function clearBatchSelection(batchState) {
  batchState.selectedIds.clear();
  batchState.bulkMonthlySnapshots?.clear();
  batchState.bulkMonthlyKey = '';
  batchState.reanalyzeConfirmed = false;
}

export function toggleBatchJob(ws, batchState, jobId, checked) {
  const job = ws.postings.find(item => item.id === jobId && !item.excluded);
  if (!job) return false;
  if (checked) batchState.selectedIds.add(jobId);
  else batchState.selectedIds.delete(jobId);
  syncBatchSelection(ws, batchState);
  return true;
}

export function setJobMonthlyConfirm(batchState, jobId, confirmed) {
  batchState.monthlyConfirmedByJob.set(jobId, Boolean(confirmed));
  batchState.reanalyzeConfirmed = false;
}

export function buildBatchPlan(ws, batchState, generation) {
  syncBatchSelection(ws, batchState);
  const selectedJobs = eligibleBatchPostings(ws).filter(job => batchState.selectedIds.has(job.id));
  if (!selectedJobs.length) {
    return { error: '请先勾选至少 1 个岗位再开始批量分析。' };
  }
  const blocked = new Set(readBatchRecovery(ws).blocked);
  for (const item of batchState.activeBatch?.items || []) {
    if (isUncertain(item, receiptForItem(ws, item))) blocked.add(item.jobId);
  }
  if (selectedJobs.some(job => blocked.has(job.id))) {
    return { error: '所选岗位包含状态待核对的任务。请先核对任务记录。' };
  }
  const analyzedJobs = selectedJobs.filter(job => Boolean(job.evaluation));
  if (analyzedJobs.length && batchState.reanalyzeConfirmed !== batchState.selectionKey) {
    return { error: '所选包含已分析岗位，请先确认更新这些分析结果。' };
  }
  const items = selectedJobs.map(job => ({
    jobId: job.id,
    title: job.title,
    company: job.company,
    snapshotId: job.snapshot_id,
    profileVersion: ws.profile.version,
    kind: classifyPostingForBatch(job),
    priorEvaluationId: job.evaluation?.id || '',
    monthlyConfirmed: jobMonthlyConfirmed(ws, batchState, job),
    requiresPayDecision: Boolean(job.pay?.monthly_inference),
    taskId: '',
    status: 'queued',
    taskStatus: '',
    error: '',
    errorCode: '',
    actionLabel: '',
    fitLabel: '',
    evidenceCount: 0,
  }));
  return {
    batch: {
      id: (globalThis.crypto?.randomUUID?.() || `batch-${Date.now()}-${generation}`),
      view: ws.view,
      workspaceId: ws.api.workspace,
      generation,
      profileVersion: ws.profile.version,
      status: 'running',
      pauseReason: '',
      stopRequested: false,
      currentJobId: '',
      currentTaskId: '',
      startedAt: Date.now(),
      finishedAt: null,
      items,
    },
  };
}

function classifyFailure(error) {
  const code = error?.code || '';
  const status = error?.status || 0;
  const msg = String(error?.message || '');
  if (error?.name === 'AbortError') {
    return { pause: true, itemStatus: 'stopped', reason: '工作区已切换或连接已中断，批量分析已安全停止后续提交。' };
  }
  if (code === 'task_busy' || status === 409 && msg.includes('正在处理')) {
    return { pause: true, itemStatus: 'queued', reason: '另有任务正在处理。完成后可以继续本批分析。' };
  }
  if (TERMINAL_PAUSES.has(code) || status >= 500 || error?.name === 'TypeError' || error?.name === 'NetworkError') {
    return { pause: true, itemStatus: 'unknown', reason: msg || '服务状态暂未确认，已暂停后续提交，请核对后再恢复。' };
  }
  if (msg.includes('仍在进行') || msg.includes('超时') || msg.includes('状态待确认')) {
    return { pause: true, itemStatus: 'unknown', reason: msg || '任务执行超时或状态未知，已暂停后续提交，请先核对任务记录。' };
  }
  if (msg.includes('版本已变化') || msg.includes('资料已更新')) {
    return { pause: true, itemStatus: 'stopped', reason: '求职画像或岗位原文已变化，已暂停后续提交，请刷新后重新核对。' };
  }
  if (code === 'posting_excluded' || code === 'no_salary_inference' || code === 'prompt_injection_unisolable'
      || code === 'input_budget' || status === 422 || status === 413 || status === 404) {
    return { pause: false, itemStatus: 'failed', reason: msg || '该岗位未能完成分析。' };
  }
  return { pause: false, itemStatus: 'failed', reason: msg || '任务未完成，可重试。' };
}

export class SerialBatchController {
  constructor({ store, getBatchState, onChange, onLog }) {
    this.store = store;
    this.getBatchState = getBatchState;
    this.onChange = onChange;
    this.onLog = onLog || (() => {});
    this.generation = 0;
    this.inFlightCount = 0;
    this.runningBatches = new WeakMap();
  }

  _record(ws, batchState, event) {
    const entry = { at: Date.now(), ...event };
    batchState.historyLog.push(entry);
    if (batchState.historyLog.length > 80) batchState.historyLog.shift();
    this.onLog(ws, entry);
  }

  _emit(ws, batchState) {
    if (batchState.activeBatch?.status === 'done') {
      for (const item of batchState.activeBatch.items) {
        if (item.status === 'done') batchState.selectedIds.delete(item.jobId);
      }
    }
    saveBatchMeta(ws, batchState);
    this.onChange(ws, batchState);
  }

  isRunning(ws) {
    return Boolean(this.runningBatches.get(ws));
  }

  async start(ws, batchState) {
    if (!ws?.ready || ws.view === 'tutorial') return { error: '教程模式仅保留单岗体验。' };
    if (this.runningBatches.get(ws) || isBatchActive(batchState.activeBatch)) {
      return { error: '当前已有批量分析正在执行。' };
    }
    const gen = ++this.generation;
    const built = buildBatchPlan(ws, batchState, gen);
    if (built.error) return built;
    batchState.activeBatch = built.batch;
    batchState.reanalyzeConfirmed = false;
    batchState.recoveredPendingIds = [];
    this._record(ws, batchState, { type: 'batch_start', batchId: built.batch.id, total: built.batch.items.length });
    this._emit(ws, batchState);
    await this._executeLoop(ws, batchState, built.batch);
    return { batch: built.batch };
  }

  async stop(ws, batchState) {
    const batch = batchState?.activeBatch;
    if (!batch || !isBatchActive(batch)) return null;
    batch.stopRequested = true;
    batch.status = 'stopping';
    batch.pauseReason = '已请求停止后续提交，等待当前任务状态确认…';
    for (const item of batch.items) {
      if (item.status === 'queued') item.status = 'stopped';
    }
    this._record(ws, batchState, { type: 'stop_requested', batchId: batch.id, currentTaskId: batch.currentTaskId });
    this._emit(ws, batchState);

    const activeTaskId = batch.currentTaskId;
    if (activeTaskId && ws === this.store.current()) {
      const serverTask = ws.tasks.find(item => item.id === activeTaskId);
      if (serverTask && serverTask.status === 'queued') {
        try {
          const cancelled = await this.store.cancelTask(activeTaskId);
          if (ws === this.store.current()) {
            ws.tasks = [cancelled, ...ws.tasks.filter(item => item.id !== cancelled.id)];
            const currentItem = batch.items.find(item => item.jobId === batch.currentJobId);
            if (currentItem) {
              currentItem.taskStatus = cancelled.status;
              if (cancelled.status === 'cancelled') {
                currentItem.status = 'stopped';
                currentItem.error = '排队任务已由服务确认取消。';
              } else if (cancelled.status === 'unknown') {
                currentItem.status = 'unknown';
                currentItem.error = '任务已进入执行，取消结果待确认。';
              }
            }
          }
        } catch (error) {
          batch.pauseReason = `停止后续已生效；当前任务取消未获确认：${error?.message || '请查看任务记录'}`;
        }
      } else if (serverTask && isActiveTask(serverTask)) {
        batch.pauseReason = '已停止后续提交；当前执行中的任务不能强杀，等待服务端返回真实回执。';
      }
      this._emit(ws, batchState);
    }
    return batch;
  }

  stopOnLeave(ws, batchState, reason = '离开页面已自动停止后续批量提交。') {
    const batch = batchState?.activeBatch;
    if (!batch || !isBatchActive(batch)) return;
    batch.stopRequested = true;
    batch.status = 'stopped';
    batch.pauseReason = reason;
    for (const item of batch.items) {
      if (item.status === 'queued') item.status = 'stopped';
    }
    this._record(ws, batchState, { type: 'stop_on_leave', batchId: batch.id, reason });
    this._emit(ws, batchState);
  }

  async resumeOrRetry(ws, batchState, { retryFailedOnly = false } = {}) {
    const batch = batchState?.activeBatch;
    if (!batch || isBatchActive(batch) || this.runningBatches.get(ws)) return { error: '请等待当前任务状态核对完成。' };
    if (ws !== this.store.current() || ws.api.workspace !== batch.workspaceId) {
      return { error: '工作区已变化，请重新选择岗位发起批量分析。' };
    }
    try {
      await this.store.refresh(ws);
    } catch (error) {
      return { error: `恢复前对账失败：${error?.message || '无法连接本机服务。'}` };
    }
    if (ws !== this.store.current()) return { error: '工作区已切换。' };

    if (ws.profile.version !== batch.profileVersion) {
      batch.status = 'paused';
      batch.pauseReason = '求职资料已更新。请重新核对所选岗位，再开始新的分析。';
      this._emit(ws, batchState);
      return { error: batch.pauseReason };
    }

    const activeServerTask = ws.tasks.find(task => isActiveTask(task));
    const targetStatuses = retryFailedOnly
      ? new Set(['failed'])
      : new Set(['queued', 'stopped', 'failed', 'unknown', 'running', 'needs_confirm']);

    let requeued = 0;
    for (const item of batch.items) {
      if (!targetStatuses.has(item.status)) continue;
      const liveJob = ws.postings.find(job => job.id === item.jobId);
      if (!liveJob || liveJob.excluded) {
        item.status = 'skipped';
        item.error = '岗位已排除或不存在。';
        continue;
      }
      if (liveJob.snapshot_id !== item.snapshotId) {
        item.status = 'skipped';
        item.error = '岗位原文已变更，需重新选择。';
        continue;
      }
      const task = receiptForItem(ws, item);
      if (task?.status === 'done' && task.result && liveJob.evaluation?.id === task.result) {
        this._applyEvaluation(item, liveJob.evaluation);
        continue;
      }
      if (task && isActiveTask(task)) {
        item.status = 'queued'; // Resume polling the exact existing receipt.
        requeued++;
        continue;
      }
      if (task?.status === 'done' || isUncertain(item, task)) {
        item.status = 'unknown';
        item.error = '当前任务结果未核实，请查看任务记录。';
        continue;
      }
      if (isProcessedJob(liveJob)) {
        item.status = 'skipped';
        item.error = '岗位已处理。';
        continue;
      }
      if (item.status === 'needs_confirm') continue;
      if (liveJob.evaluation && liveJob.evaluation.id !== item.priorEvaluationId) {
        item.status = 'skipped';
        item.error = '已有其他分析结果，请先核对详情。';
        continue;
      }
      item.monthlyConfirmed = jobMonthlyConfirmed(ws, batchState, liveJob);
      item.taskId = '';
      item.taskStatus = '';
      item.status = 'queued';
      item.error = '';
      item.errorCode = '';
      requeued++;
    }

    if (activeServerTask && !batch.items.some(item => item.status === 'queued' && item.taskId === activeServerTask.id)) {
      batch.status = 'paused';
      batch.pauseReason = '当前工作区存在其他正在处理的活动任务，已暂停恢复以避免冲突。';
      this._emit(ws, batchState);
      return { error: batch.pauseReason };
    }

    if (!requeued) {
      const unresolved = batch.items.some(item => item.status === 'unknown');
      batch.status = unresolved ? 'paused' : 'done';
      batch.pauseReason = unresolved ? '仍有待核对的任务，未重新提交这些岗位。' : '';
      batch.finishedAt = Date.now();
      this._emit(ws, batchState);
      return { batch };
    }

    batch.generation = ++this.generation;
    batch.stopRequested = false;
    batch.status = 'running';
    batch.pauseReason = '';
    batch.finishedAt = null;
    this._record(ws, batchState, { type: retryFailedOnly ? 'batch_retry' : 'batch_resume', batchId: batch.id, requeued });
    this._emit(ws, batchState);
    await this._executeLoop(ws, batchState, batch);
    return { batch };
  }

  _applyEvaluation(item, evaluation) {
    const payUnconfirmed = resultNeedsPayDecision(evaluation);
    item.status = payUnconfirmed ? 'needs_confirm' : 'done';
    item.taskStatus = 'done';
    item.actionLabel = evaluation.projection?.actionLabel || '';
    item.fitLabel = evaluation.projection?.fitLabel || '';
    item.evidenceCount = evaluation.evidence?.length || 0;
    item.error = payUnconfirmed ? '薪资周期待确认，可核对原文后重新分析。' : '';
  }

  async _executeLoop(ws, batchState, batch) {
    this.runningBatches.set(ws, batch);
    const runGen = batch.generation;
    try {
      for (const item of batch.items) {
        if (item.status !== 'queued') continue;
        if (batch.stopRequested || ws !== this.store.current() || ws.api.workspace !== batch.workspaceId || batch.generation !== runGen) {
          item.status = 'stopped';
          continue;
        }
        const liveJob = ws.postings.find(job => job.id === item.jobId);
        if (!liveJob || liveJob.excluded) {
          item.status = 'skipped';
          item.error = '提交前核验发现该岗位已排除或不存在。';
          this._emit(ws, batchState);
          continue;
        }
        if (ws.profile.version !== batch.profileVersion) {
          batch.status = 'paused';
          batch.pauseReason = `求职画像已变更为 v${ws.profile.version}，已暂停后续提交。`;
          for (const rest of batch.items) {
            if (rest.status === 'queued') rest.status = 'stopped';
          }
          this._emit(ws, batchState);
          return;
        }
        if (liveJob.snapshot_id !== item.snapshotId) {
          item.status = 'skipped';
          item.error = '岗位原文快照已变更，需重新选择分析。';
          this._emit(ws, batchState);
          continue;
        }
        if (isProcessedJob(liveJob)) {
          const activeReceipt = ws.tasks.some(task => task.kind === 'evaluation' && task.posting === item.jobId &&
            (!item.taskId || task.id === item.taskId) && isActiveTask(task));
          if (!activeReceipt) {
            const receipt = receiptForItem(ws, item);
            if (receipt?.status === 'done' && receipt.result && liveJob.evaluation?.id === receipt.result) {
              this._applyEvaluation(item, liveJob.evaluation);
            } else if (isUncertain(item, receipt)) {
              item.status = 'unknown';
              item.error = '原任务结果未核实，请查看任务记录。';
            } else {
              item.status = 'skipped';
              item.error = '提交前核验发现该岗位已处理。';
            }
            this._emit(ws, batchState);
            continue;
          }
        }
        // Check if another tab already created an active task for a different posting
        const otherActive = ws.tasks.find(task => isActiveTask(task) && task.posting !== item.jobId);
        if (otherActive) {
          batch.status = 'paused';
          batch.pauseReason = '检测到工作区存在其他活动任务，已暂停后续提交。';
          this._emit(ws, batchState);
          return;
        }

        const existingTask = item.taskId
          ? ws.tasks.find(t => t.id === item.taskId && isActiveTask(t))
          : ws.tasks.find(t => t.posting === item.jobId && t.kind === 'evaluation' && isActiveTask(t));

        item.status = 'running';
        item.taskStatus = existingTask ? existingTask.status : 'submitting';
        item.error = '';
        batch.currentJobId = item.jobId;
        batch.currentTaskId = existingTask?.id || '';
        this._emit(ws, batchState);

        this.inFlightCount += 1;
        if (this.inFlightCount > batchState.maxConcurrentObserved) {
          batchState.maxConcurrentObserved = this.inFlightCount;
        }
        try {
          const evaluation = await this.store.runTask(
            'evaluation',
            item.jobId,
            task => {
              item.taskId = task.id;
              item.taskStatus = task.status;
              batch.currentTaskId = task.id;
              this._emit(ws, batchState);
            },
            existingTask?.id || '',
            Boolean(item.monthlyConfirmed),
          );
          if (ws !== this.store.current() || ws.api.workspace !== batch.workspaceId || batch.generation !== runGen) {
            return;
          }
          const updatedJob = ws.postings.find(job => job.id === item.jobId);
          const verified = updatedJob?.evaluation && evaluation && updatedJob.evaluation.id === evaluation.id;
          if (!verified) {
            item.status = 'unknown';
            item.error = '分析回执与当前岗位快照未完成一致核验，请查看历史评估。';
            batch.status = 'paused';
            batch.pauseReason = item.error;
            this._emit(ws, batchState);
            return;
          }
          this._applyEvaluation(item, evaluation);
          this._record(ws, batchState, {
            type: 'item_done', jobId: item.jobId, taskId: item.taskId, status: item.status,
            action: evaluation.projection?.action, evidenceCount: item.evidenceCount,
          });
          this._emit(ws, batchState);
        } catch (error) {
          if (ws !== this.store.current() || ws.api.workspace !== batch.workspaceId) {
            item.status = 'stopped';
            batch.status = 'stopped';
            batch.pauseReason = '工作区已切换，批量分析已安全停止。';
            this._emit(ws, batchState);
            return;
          }
          const latestTask = item.taskId ? ws.tasks.find(t => t.id === item.taskId) : null;
          if (latestTask?.status === 'cancelled') {
            item.status = 'stopped';
            item.taskStatus = 'cancelled';
            item.error = '任务已由服务确认取消。';
          } else if (latestTask?.status === 'unknown') {
            item.status = 'unknown';
            item.taskStatus = 'unknown';
            item.error = latestTask.error || '任务状态待确认，已暂停后续提交。';
            batch.status = 'paused';
            batch.pauseReason = item.error;
            this._emit(ws, batchState);
            return;
          } else {
            const verdict = classifyFailure(error);
            item.status = verdict.itemStatus;
            if (verdict.itemStatus === 'queued') item.taskStatus = '';
            item.errorCode = error?.code || '';
            item.error = verdict.reason;
            this._record(ws, batchState, {
              type: 'item_error', jobId: item.jobId, taskId: item.taskId,
              status: item.status, pause: verdict.pause, code: item.errorCode, error: item.error,
            });
            if (verdict.pause) {
              batch.status = 'paused';
              batch.pauseReason = verdict.reason;
              this._emit(ws, batchState);
              return;
            }
            // Confirm no active backend task remains before advancing to the next item.
            try {
              await this.store.refresh(ws);
              if (ws.tasks.some(t => isActiveTask(t))) {
                batch.status = 'paused';
                batch.pauseReason = '单岗失败后检测到工作区仍有活动任务，已暂停后续提交以先对账。';
                this._emit(ws, batchState);
                return;
              }
            } catch {
              batch.status = 'paused';
              batch.pauseReason = '单岗失败后无法确认服务状态，已暂停后续提交。';
              this._emit(ws, batchState);
              return;
            }
          }
          this._emit(ws, batchState);
        } finally {
          this.inFlightCount = Math.max(0, this.inFlightCount - 1);
          batch.currentJobId = '';
          batch.currentTaskId = '';
        }

        if (batch.stopRequested) {
          for (const rest of batch.items) {
            if (rest.status === 'queued') rest.status = 'stopped';
          }
          batch.status = 'stopped';
          batch.pauseReason = '已停止后续提交，已完成项保留。';
          batch.finishedAt = Date.now();
          this._emit(ws, batchState);
          return;
        }
      }

      if (batch.stopRequested) {
        batch.status = 'stopped';
        if (!batch.pauseReason) batch.pauseReason = '已停止后续提交，已完成项保留。';
      } else {
        batch.status = 'done';
        batch.pauseReason = '';
      }
      batch.finishedAt = Date.now();
      this._record(ws, batchState, { type: 'batch_finish', batchId: batch.id, status: batch.status, summary: summarizeBatch(batch) });
      this._emit(ws, batchState);
    } finally {
      if (this.runningBatches.get(ws) === batch) {
        this.runningBatches.delete(ws);
      }
    }
  }
}
