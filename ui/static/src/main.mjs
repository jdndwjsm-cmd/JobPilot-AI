import { icon } from './ui/icons.mjs';
import { PORTFOLIO_URL } from './config/portfolio.mjs?v=v23.2.1';
import { APIStore, canCommit, usableFact, views } from './engine/api-store.mjs';
import {
  SerialBatchController,
  confirmBatchMonthly,
  confirmBatchReanalysis,
  clearBatchSelection,
  createBatchWorkspaceState,
  isBatchActive,
  readBatchRecovery,
  selectAllPending,
  setJobMonthlyConfirm,
  summarizeBatch,
  syncBatchSelection,
  toggleBatchJob,
} from './engine/batch-evaluation.mjs';
import { caseInitialProfile, caseIntakePractice, favoriteDetails, isTutorialPracticePosting, tutorialPracticePosting } from '../experience.mjs';
import { parseRows } from '../model.mjs';
import { canProcessJob, isWaitingToContact } from './ui/free-mode.mjs';
import { filteredJobs, importSelection, nextBoardJob, syncImportSelection } from './ui/product-tools.mjs';
import { draftTaskLabels } from '../api.mjs';
import { SpotlightEngine } from './engine/spotlight.mjs?v=v23.2.2-r1';
import { TourDirector } from './engine/tour.mjs';
import {
  activeChatJob,
  analysisJob,
  detailJob,
  esc,
  locatableEvidence,
  renderFinaleDossier,
  renderOpeningOverview,
  renderPausedPill,
  renderShell,
  renderStagePillInner,
  renderStoryCardInner,
  syncDetailSelection,
  syncAnalysisView,
} from './ui/views.mjs?v=v23.2.1';

const appEl = document.getElementById('app');
const scrimRoot = document.getElementById('director-scrim-root');
const uiRoot = document.getElementById('director-ui-root');
const toastRoot = document.getElementById('toast-root');
const announcementEl = document.getElementById('announcement');

const sandbox = new APIStore();
const tour = new TourDirector();
const spotlight = new SpotlightEngine(scrimRoot, uiRoot);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const singleColumnDetail = window.matchMedia('(max-width: 900px)');
const mobileViewport = window.matchMedia('(max-width: 760px)');
const isEmbeddedFrame = (() => {
  try { return window.self !== window.top; } catch { return true; }
})();
if (isEmbeddedFrame) document.documentElement.classList.add('is-embedded-frame');
function syncEmbeddedModalOverflow(backdropEl) {
  if (!isEmbeddedFrame || !backdropEl) return;
  const hadFit = backdropEl.classList.contains('is-frame-fit-content');
  if (hadFit) backdropEl.classList.remove('is-frame-fit-content');
  const fitsFrame = mobileViewport.matches && backdropEl.scrollHeight <= backdropEl.clientHeight + 1;
  backdropEl.classList.toggle('is-frame-fit-content', fitsFrame);
}
if (isEmbeddedFrame) {
  window.addEventListener('resize', () => {
    if (overviewEl?.isConnected) syncEmbeddedModalOverflow(overviewEl);
    if (finaleEl?.isConnected) syncEmbeddedModalOverflow(finaleEl);
  }, { passive: true });
}
const freeExitFallback = 300;
const freeEnterFallback = 490;

const batchStates = new WeakMap();
const caseInitInFlight = new Map();
const caseInitDone = new Set();

function getBatchState(ws = sandbox.current()) {
  if (!ws) return createBatchWorkspaceState();
  let entry = batchStates.get(ws);
  if (!entry) {
    entry = createBatchWorkspaceState();
    batchStates.set(ws, entry);
  }
  syncBatchSelection(ws, entry);
  return entry;
}

const batchController = new SerialBatchController({
  store: sandbox,
  getBatchState,
  onChange: (ws) => {
    if (!retired && ws === sandbox.current() && state.route === 'analysis') {
      syncAnalysisView(appEl, state);
    }
  },
});

const CASE_VIEWS = new Set(['manufacture', 'ai', 'complex']);
const PROFILE_TEXT_FIELDS = ['direction', 'city', 'salary', 'years', 'skills', 'dealbreakers', 'education', 'career', 'projects', 'qualifications'];

function isUntouchedCaseProfile(ws) {
  if (!ws?.ready || !CASE_VIEWS.has(ws.view)) return false;
  const p = ws.profile;
  if (!p || p.version !== 1) return false;
  if (p.min_monthly_yuan != null || p.skills_complete || p.qualifications_complete) return false;
  if (p.stance && p.stance !== 'open') return false;
  if (PROFILE_TEXT_FIELDS.some(key => String(p[key] ?? '').trim() !== '')) return false;
  if ((ws.tasks || []).length > 0) return false;
  return true;
}

async function ensureCasePresetProfile(ws, { force = false } = {}) {
  if (!ws?.ready || !CASE_VIEWS.has(ws.view)) return false;
  const wsId = ws.api?.workspace;
  if (!wsId) return false;
  if (!force && caseInitDone.has(wsId)) return false;
  if (!isUntouchedCaseProfile(ws)) {
    caseInitDone.add(wsId);
    delete ws.caseProfileInitError;
    return false;
  }
  if (caseInitInFlight.has(wsId)) return caseInitInFlight.get(wsId);
  const preset = caseInitialProfile(ws.view);
  if (!preset) return false;
  const run = (async () => {
    try {
      await sandbox.saveProfile({ ...preset, version: 1 });
      if (ws === sandbox.current()) {
        caseInitDone.add(wsId);
        delete ws.caseProfileInitError;
      }
      return true;
    } catch (error) {
      if (error?.code === 'stale_profile' || error?.status === 409) {
        await sandbox.refresh(ws).catch(() => {});
        caseInitDone.add(wsId);
        delete ws.caseProfileInitError;
        return false;
      }
      if (ws === sandbox.current() && error?.name !== 'AbortError') {
        ws.caseProfileInitError = connectionError(error, '案例预设画像写入失败，可点击重试。');
      }
      return false;
    } finally {
      caseInitInFlight.delete(wsId);
    }
  })();
  caseInitInFlight.set(wsId, run);
  return run;
}

const state = {
  sandbox,
  tour,
  route: 'home',
  getBatchState,
  ui: {
    profileDraft: null,
    profileJustFilled: false,
    caseJobId: '',
    pipelineStage: 0,
    analysisRecheck: null,
    moreEvidenceOpen: false,
    mobileDetailTab: 'analysis',
    spaceMenuOpen: false,
  },
};
let openingArrivePending = false;

let toastTimer = 0;
let routeTransitioning = false;
let navigationIntent = 0;
let transitionGen = 0;
let transitionTimers = [];
let freeTransitionCleanups = [];
let freeScopeGen = 0;
const freeMotionEvents = [];
let tourResetReady = false;
let canResume = false;
try { canResume = Boolean(JSON.parse(sessionStorage.getItem('jobpilot.phase-b-fix.tour-position'))?.workspace); } catch {}
let scopeChanging = false;
let leaving = false;
let retired = false;
let exitId = 0;
const profileDrafts = new Map();
const chatWorkspaces = new Map();
const chatReads = new WeakMap();
let chatPickIntent = 0;
let boardSearchTimer;
const exitActions = new Set(['tour:exit','finale:personal','finale:cases','scope:personal']);

function personalExitRoute(action) {
  return action === 'finale:personal' ? 'profile' : 'home';
}

const isLoopback = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

function connectionError(error, fallback = '服务未能完成请求，请重试。') {
  if (error?.status >= 500 || error?.name === 'SyntaxError') return '服务暂时不可用，请稍后重试。';
  if (error?.name === 'TypeError' || error?.name === 'NetworkError') {
    return isLoopback ? '无法连接本机服务。' : '无法连接服务，请检查网络。';
  }
  if (error?.name === 'AbortError') return '连接已取消。';
  return ({
    provider_invalid_json: '模型返回格式异常。可以改用本地模拟分析。',
    provider_outcome_unknown: '模型结果待确认。本次请求可能已计入额度，可继续使用本地模拟。',
    model_budget_exhausted: '模型额度已用完，可继续使用本地模拟。',
    model_consent_stale: '实时确认已失效，请重新核对后确认。',
    model_rate_limit: '实时分析暂达频率上限，可继续使用本地模拟。',
    provider_timeout: '模型响应超时，本次可能已计入额度。可继续使用本地模拟。',
  })[error?.code || error?.message] || error?.message || fallback;
}

function confirmModel(ws, kind) {
  const config = ws.modelConsent;
  if (!config || ws.view !== 'personal' || (kind === 'draft' && ws.publicDemo)) return false;
  if (config.breaker || config.cooldown_until || config.remaining === 0) {
    showToast(config.cooldown_until ? '模型暂在冷却中，可继续使用本地模拟。'
      : '实时模型已暂停或额度已用完，可继续使用本地模拟。', 'warning');
    return false;
  }
  const simulation = config.mode === 'simulated_transport';
  const inputs = ws.publicDemo ? '服务器固定的合成岗位原文'
    : kind === 'draft' ? '当前岗位原文及已核对、勾选的真实经历' : '当前岗位原文';
  return window.confirm([
    simulation ? '模拟传输 · 无真实请求或费用' : '确认发起一次实时 AI 请求',
    simulation ? '测试输入：' + inputs : '发送给 ' + config.provider + '：' + inputs,
    '模型：' + config.model,
    config.remaining == null ? '' : '当前最多还能运行 ' + config.remaining + ' 次',
    simulation ? '' : config.privacy_summary + '\n' + config.privacy_url,
  ].filter(Boolean).join('\n'));
}

function profileDraftKey(ws = sandbox.current()) {
  return ws.ready && ws.api.workspace ? ws.view + ':' + ws.api.workspace : '';
}

function setProfileDraft(value, ws = sandbox.current()) {
  const key = profileDraftKey(ws);
  if (!key) return;
  if (value) profileDrafts.set(key, value);
  else profileDrafts.delete(key);
  if (ws === sandbox.current()) state.ui.profileDraft = value;
}

function recover(action, message) {
  retired = true;
  scopeChanging = leaving = false;
  appEl.inert = false;
  ++exitId;
  sandbox.invalidate();
  sandbox.current().api.close();
  stopEvaluationDisplay();
  batchController.stopOnLeave(sandbox.current(), getBatchState(), '连接中断，已停止后续批量提交。');
  cancelPendingTransition();
  tour.exit();
  spotlight.hide();
  clearToast();
  const url = new URL(location.href);
  url.search = '?recover=' + encodeURIComponent(action);
  url.hash = personalExitRoute(action);
  history.replaceState(null, '', url);
  const panel = document.createElement('main');
  panel.className = 'workspace-recovery';
  panel.innerHTML = `<span class="paper-brand"><span class="brand-mark">${icon('brand', 15)}</span> JobPilot AI</span><h1 tabindex="-1">重新连接个人工作区</h1><p role="status"></p><button class="btn primary" type="button">重试连接</button><p class="recovery-hint"></p>`;
  panel.querySelector('.recovery-hint').textContent = isLoopback
    ? '请确认 JobPilot AI 本机服务仍在运行。若已停止，用原启动入口重新启动后再试。'
    : '请检查网络连接。若网络正常，稍后再试。';
  const status = panel.querySelector('p');
  const button = panel.querySelector('button');
  status.textContent = message;
  button.onclick = async () => {
    const generation = ++exitId;
    const probe = new APIStore();
    button.disabled = true;
    status.textContent = '正在读取个人工作区…';
    const timer = setTimeout(() => {
      if (generation !== exitId) return;
      ++exitId;
      probe.invalidate();
      status.textContent = '连接超时，请重试。';
      button.disabled = false;
    }, 6000);
    try {
      await probe.enter('personal', { reload: true });
      if (generation === exitId) location.reload();
    } catch (error) {
      if (generation === exitId) status.textContent = connectionError(error);
    } finally {
      clearTimeout(timer);
      probe.current().api.close();
      if (generation === exitId) button.disabled = false;
    }
  };
  document.body.className = 'recovery-page';
  document.body.replaceChildren(panel);
  panel.querySelector('h1').focus();
  return button;
}
const pending = new Map();
let evaluationRun = null;
const routes = new Set(['home','profile','discover','analysis','workbench','detail','chat']);
const tourPositionKey = 'jobpilot.phase-b-fix.tour-position';
const tourCompletedKey = 'jobpilot.tour.completed.v1';
let overviewEl = null;
let stagePillEl = null;
let storyCardEl = null;
let pausedPillEl = null;
let finaleEl = null;
let restoreOverviewFocus = false;
let detailAnalysisScroll = null;

function isFreeMode() {
  return !tour.active && !sandbox.isTutorial();
}

let portfolioIntroSeen = false;

function recordFreeMotion(entry) {
  freeMotionEvents.push(entry);
  if (freeMotionEvents.length > 40) freeMotionEvents.shift();
}

function cancelFreeTransition() {
  const cleanups = freeTransitionCleanups;
  freeTransitionCleanups = [];
  for (const fn of cleanups) {
    try { fn(); } catch {}
  }
  const content = document.getElementById('content');
  if (content) content.classList.remove('fm-stage-exiting', 'fm-stage-entering', 'fm-stage-entered');
}

function waitForStageTransition(el, property, fallbackMs, gen) {
  return new Promise(resolve => {
    if (!el || reducedMotion.matches) {
      resolve();
      return;
    }
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      resolve();
    };
    const timer = setTimeout(finish, fallbackMs);
    const frame = requestAnimationFrame(() => {
      if (gen !== transitionGen || !el.isConnected) return;
      // Read the transition created by this stage, after its class write.
      // A queued transitionend from the previous stage can target the same node.
      const motion = el.getAnimations().find(animation => animation.transitionProperty === property
        && animation.playState === 'running');
      motion?.finished.then(() => {
        if (gen === transitionGen) finish();
      }, () => {});
    });
    freeTransitionCleanups.push(() => {
      if (gen !== transitionGen) finish();
    });
  });
}

function clearTransitionTimers() {
  for (const id of transitionTimers) clearTimeout(id);
  transitionTimers = [];
}

function cancelPendingTransition() {
  transitionGen += 1;
  clearTransitionTimers();
  cancelFreeTransition();
  routeTransitioning = false;
  const content = document.getElementById('content');
  if (content) content.classList.remove('stage-exiting', 'stage-entering', 'stage-entered');
}

function removeDismissedModals() {
  if (overviewEl && (!tour.active || !tour.showOverview)) {
    overviewEl.remove();
    overviewEl = null;
  }
  if (finaleEl && (!tour.active || !tour.showFinale)) {
    finaleEl.remove();
    finaleEl = null;
  }
  appEl.inert = Boolean(tour.active && (tour.showOverview || tour.showFinale));
}

function chatWorkspace(ws) {
  const id = ws.api.workspace;
  if (!chatWorkspaces.has(id)) {
    chatWorkspaces.set(id, { drafts: ws.draftEdits, editors: new Map(), busyJob: '', completed: false });
  }
  const context = chatWorkspaces.get(id);
  ws.draftEdits = context.drafts;
  ws.chatEditors = context.editors;
  ws.chatLoaded ??= new Set();
  ws.chatQueueCompleted = context.completed;
  return context;
}

function chatEditor(ws, jobId) {
  const { editors } = chatWorkspace(ws);
  if (!editors.has(jobId)) editors.set(jobId, { facts: new Map(), manual: false, cited: false, base: null });
  return editors.get(jobId);
}

function draftSignature(draft) {
  return draft ? draft.id + ':' + draft.version : '';
}

function chatIsCurrent(ws, jobId, control) {
  const composer = document.querySelector('.chat-composer');
  return !retired && !leaving && !scopeChanging && state.route === 'chat'
    && !appEl.querySelector('.fm-stage-exiting') && ws === sandbox.current() && activeChatJob(state)?.id === jobId
    && composer?.dataset.chatJob === jobId && composer.dataset.chatWorkspace === ws.api.workspace
    && (!control || control.isConnected && composer.contains(control));
}

function showChatReadError(ws, error) {
  if (ws === sandbox.current() && !scopeChanging && !retired && error.name !== 'AbortError') {
    showToast(connectionError(error), 'error');
  }
}

function readChatDraft(ws, jobId) {
  const context = chatWorkspace(ws);
  if (context.busyJob === jobId) return Promise.resolve();
  if (!chatReads.has(ws)) chatReads.set(ws, new Map());
  const reads = chatReads.get(ws);
  if (!reads.has(jobId)) {
    const reading = sandbox.loadDrafts(jobId).then(() => ws.chatLoaded.add(jobId));
    reads.set(jobId, reading.finally(() => reads.delete(jobId)));
  }
  return reads.get(jobId);
}

async function selectChatJob(ws, jobId, control) {
  const intent = ++chatPickIntent;
  const fromRoute = state.route;
  const current = () => intent === chatPickIntent && state.route === fromRoute && ws === sandbox.current()
    && !retired && !scopeChanging && !appEl.querySelector('.fm-stage-exiting');
  const tag = control?.querySelector('.queue-tag');
  const priorTag = tag?.textContent;
  if (tag) tag.textContent = '正在读取';
  control?.setAttribute('aria-busy', 'true');
  try {
    if (jobId) {
      if (!ws.postings.some(job => job.id === jobId && isWaitingToContact(job))) return false;
      await readChatDraft(ws, jobId);
    }
    if (!current() || (jobId && !ws.postings.some(job => job.id === jobId && isWaitingToContact(job)))) return false;
    ws.chatSelectedJobId = jobId || '';
    if (state.route === 'chat') {
      renderImmediate();
      if (control?.dataset.act?.startsWith('chat:pick:')) {
        appEl.querySelector('.queue-item.is-selected')?.focus({ preventScroll: true });
      }
    } else {
      navigateRoute('chat');
    }
    return true;
  } catch (error) {
    if (current()) showChatReadError(ws, error);
    return false;
  } finally {
    if (tag?.isConnected) tag.textContent = priorTag;
    control?.removeAttribute('aria-busy');
  }
}

function persistPosition() {
  if (retired) return;
  const ws = sandbox.current();
  const params = new URLSearchParams(location.search);
  if (sandbox.view === 'personal' || tour.showOverview && !tourResetReady) params.delete('view');
  else params.set('view', sandbox.view);
  const job = ['detail','analysis'].includes(state.route) ? ws.selectedJobId : state.route === 'chat' ? (activeChatJob(state)?.id || '') : '';
  if (job) params.set('job',job);
  else params.delete('job');
  const query = params.toString();
  history.replaceState(null,'',location.pathname + (query ? '?' + query : '') + '#' + state.route);
  if (tour.active && sandbox.isTutorial() && !tour.showOverview) {
    try {
      sessionStorage.setItem(tourPositionKey, JSON.stringify({
        workspace: ws.api.workspace, step: tour.stepId, paused: tour.paused,
        jobId: ws.selectedJobId, chatJobId: ws.chatSelectedJobId,
        evidence: ws.activeEvidenceId, cited: ws.draftCitationExpanded,
        portfolioIntroSeen: Boolean(tour.showFinale || portfolioIntroSeen),
      }));
    } catch {}
  }
}

async function protectAction(control, action, redraw = renderImmediate) {
  const ws = sandbox.current();
  if (!ws.ready || pending.has(ws)) return;
  pending.set(ws, true);
  const focusSelector = control?.dataset.tourId ? '[data-tour-id="' + control.dataset.tourId + '"]'
    : control?.dataset.act ? '[data-act="' + CSS.escape(control.dataset.act) + '"]' : '';
  if (control) {
    control.disabled = true;
    control.setAttribute('aria-busy','true');
  }
  try {
    return await action(ws);
  } catch (error) {
    if (!leaving && !retired && error.name !== 'AbortError' && ws === sandbox.current()) {
      if (error.status === 409 && error.code !== 'stale_tutorial') {
        await sandbox.refresh(ws).catch(() => {});
        redraw();
      }
      showToast(connectionError(error), 'error');
    }
  } finally {
    pending.delete(ws);
    const rendered = ws === sandbox.current() && document.querySelector('[data-act="analysis:start"]');
    if (rendered && !state.ui.analysisPending) rendered.disabled = false;
    if (ws === sandbox.current() && !sandbox.isTutorial()) {
      const generate = appEl.querySelector('[data-act^="chat:generate:"]');
      if (generate && activeChatJob(state)?.evaluation) generate.disabled = false;
    }
    if (control?.isConnected) {
      control.disabled = false;
      control.removeAttribute('aria-busy');
    }
    const current = focusSelector && document.querySelector(focusSelector);
    if (ws === sandbox.current() && current && !routeTransitioning && document.activeElement === document.body) {
      current.focus({preventScroll:true});
    }
  }
}

async function switchWorkspace(view, after) {
  if (scopeChanging) return;
  scopeChanging = true;
  if (evaluationRun) {
    stopEvaluationDisplay();
    state.ui.taskStatus = '';
    if (state.route === 'analysis') syncAnalysisView(appEl, state);
    syncDirectorUI();
  }
  try {
    await sandbox.enter(view);
    if (!retired) await after();
  } catch (error) {
    showToast(connectionError(error), 'error');
  } finally {
    scopeChanging = false;
  }
}

function announce(msg) {
  announcementEl.textContent = msg;
}

function clearToast() {
  clearTimeout(toastTimer);
  toastRoot.style.removeProperty('--fm-toast-top');
  appEl.style.removeProperty('--fm-toast-inset');
  toastRoot.innerHTML = '';
}

function placeMobileToast() {
  if (!mobileViewport.matches || !isFreeMode() || !toastRoot.firstElementChild) return;
  const height = toastRoot.getBoundingClientRect().height;
  const nav = appEl.querySelector('.mobile-nav');
  if (!nav || !height) return;
  // The feedback sits outside the scrollport during its lifetime.
  // Keep the content scrollable and the navigation in its own row.
  appEl.style.setProperty('--fm-toast-inset', `${height + 16}px`);
  toastRoot.style.setProperty('--fm-toast-top', `${nav.getBoundingClientRect().top - height - 8}px`);
}

window.addEventListener('resize', placeMobileToast);

function showToast(message, tone = 'success') {
  if (retired) return;
  clearToast();
  const guided = tour.active && !tour.paused && storyCardEl?.isConnected;
  const status = document.createElement('div');
  status.className = `toast-pill${guided ? ' tour-status' : ''} toast-${tone}`;
  status.textContent = message;
  if (tone !== 'success') status.setAttribute('role', 'alert');
  toastRoot.append(status);
  placeMobileToast();
  toastTimer = setTimeout(clearToast, tone === 'success' ? 2600 : 7000);
}

let portfolioFallbackDialogEl = null;

function ensurePortfolioFallbackDialog() {
  if (portfolioFallbackDialogEl && portfolioFallbackDialogEl.isConnected) return portfolioFallbackDialogEl;
  const dialog = document.createElement('dialog');
  dialog.className = 'portfolio-fallback-dialog';
  dialog.setAttribute('closedby', 'any');
  dialog.setAttribute('aria-labelledby', 'portfolio-fallback-title');

  const title = document.createElement('h2');
  title.id = 'portfolio-fallback-title';
  title.className = 'portfolio-fallback-title';
  title.textContent = '未能自动打开项目作品集';

  const desc = document.createElement('p');
  desc.className = 'portfolio-fallback-desc';
  desc.textContent = '当前手机或内置浏览器可能拦截了嵌入窗口的新标签页跳转。您可以直接在当前页打开，或复制链接访问：';

  const urlInput = document.createElement('input');
  urlInput.type = 'text';
  urlInput.readOnly = true;
  urlInput.className = 'portfolio-fallback-url';
  urlInput.setAttribute('aria-label', '项目作品集链接');
  urlInput.value = PORTFOLIO_URL;
  urlInput.addEventListener('click', () => urlInput.select());

  const actions = document.createElement('div');
  actions.className = 'portfolio-fallback-actions';

  const topLink = document.createElement('a');
  topLink.className = 'btn primary';
  topLink.href = PORTFOLIO_URL;
  topLink.target = '_top';
  topLink.rel = 'noopener noreferrer';
  topLink.setAttribute('autofocus', '');
  topLink.textContent = '当前页打开作品集 →';

  const row = document.createElement('div');
  row.className = 'portfolio-fallback-row';

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'btn secondary';
  copyBtn.textContent = '复制链接';

  const form = document.createElement('form');
  form.method = 'dialog';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'submit';
  closeBtn.className = 'btn subtle';
  closeBtn.textContent = '关闭';
  form.append(closeBtn);

  row.append(copyBtn, form);
  actions.append(topLink, row);

  const status = document.createElement('p');
  status.className = 'portfolio-fallback-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  copyBtn.addEventListener('click', async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(PORTFOLIO_URL);
      } else {
        urlInput.select();
        document.execCommand('copy');
      }
      status.textContent = '已复制作品集链接，可在浏览器粘贴打开。';
    } catch {
      urlInput.select();
      status.textContent = '已选中链接，请长按或复制后在浏览器打开。';
    }
  });

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e); });
    dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e)) dialog.close(); });
  }

  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
    status.textContent = '';
  });

  dialog.append(title, desc, urlInput, actions, status);
  document.body.append(dialog);
  portfolioFallbackDialogEl = dialog;
  return dialog;
}

function openPortfolioExternal() {
  let popup = null;
  try {
    popup = window.open(PORTFOLIO_URL, '_blank');
  } catch {
    popup = null;
  }
  if (popup && !popup.closed) {
    try { popup.opener = null; } catch {}
    return;
  }
  const dialog = ensurePortfolioFallbackDialog();
  if (!dialog.open) dialog.showModal();
}

/**
 * Persistent in-place sync for #director-ui-root.
 * Supports Act 0 Opening Overview -> Acts 1..5 Persistent Spotlight & Card -> Closing Finale.
 */
function syncDirectorUI() {
  if (retired) return;
  appEl.inert = Boolean(tour.active && (tour.showOverview || tour.showFinale));
  if (!tour.active) {
    uiRoot.innerHTML = '';
    overviewEl = null;
    stagePillEl = null;
    storyCardEl = null;
    pausedPillEl = null;
    finaleEl = null;
    spotlight.hide();
    if (restoreOverviewFocus) {
      restoreOverviewFocus = false;
      appEl.querySelector('[data-tour-id="home-start-tour"]')?.focus({ preventScroll: true });
    }
    return;
  }

  // 0. Opening Flow Overview (Act 0)
  if (tour.showOverview) {
    if (stagePillEl) { stagePillEl.remove(); stagePillEl = null; }
    if (storyCardEl) { storyCardEl.remove(); storyCardEl = null; }
    if (pausedPillEl) { pausedPillEl.remove(); pausedPillEl = null; }
    if (finaleEl) { finaleEl.remove(); finaleEl = null; }
    spotlight.hide();
    if (!overviewEl || !overviewEl.isConnected) {
      const wrap = document.createElement('div');
      wrap.innerHTML = renderOpeningOverview(canResume && !tourResetReady).trim();
      overviewEl = wrap.firstElementChild;
      uiRoot.appendChild(overviewEl);
      overviewEl.scrollTop = 0;
      syncEmbeddedModalOverflow(overviewEl);
      requestAnimationFrame(() => syncEmbeddedModalOverflow(overviewEl));
      overviewEl.querySelector('[data-tour-id="overview-start-btn"]')?.focus({ preventScroll: true });
    }
    return;
  } else if (overviewEl) {
    overviewEl.remove();
    overviewEl = null;
  }

  // 1. Closing Outcome Review (Finale)
  if (tour.showFinale) {
    portfolioIntroSeen = true;
    if (stagePillEl) { stagePillEl.remove(); stagePillEl = null; }
    if (storyCardEl) { storyCardEl.remove(); storyCardEl = null; }
    if (pausedPillEl) { pausedPillEl.remove(); pausedPillEl = null; }
    spotlight.hide();
    if (!finaleEl || !finaleEl.isConnected) {
      const wrap = document.createElement('div');
      wrap.innerHTML = renderFinaleDossier(state).trim();
      finaleEl = wrap.firstElementChild;
      uiRoot.appendChild(finaleEl);
      finaleEl.scrollTop = 0;
      syncEmbeddedModalOverflow(finaleEl);
      requestAnimationFrame(() => syncEmbeddedModalOverflow(finaleEl));
      finaleEl.querySelector('[data-tour-id="finale-personal-btn"]')?.focus({ preventScroll: true });
    }
    return;
  } else if (finaleEl) {
    finaleEl.remove();
    finaleEl = null;
  }

  // 2. Persistent quiet floating deep-forest Stage Pill (top-right)
  if (!stagePillEl || !stagePillEl.isConnected) {
    stagePillEl = document.createElement('div');
    stagePillEl.className = 'director-stage-pill';
    stagePillEl.setAttribute('role', 'region');
    stagePillEl.setAttribute('aria-label', '引导进度与控制');
    uiRoot.appendChild(stagePillEl);
  }
  const stageKey = `${tour.currentStep()?.id === 'portfolio-handoff' ? 'portfolio-handoff' : tour.currentStep()?.act}|${tour.paused}`;
  if (stagePillEl.dataset.stageKey !== stageKey) {
    stagePillEl.dataset.stageKey = stageKey;
    stagePillEl.innerHTML = renderStagePillInner(state);
  }

  // 3. Paused mode vs Active Spotlight + Story Card
  if (tour.paused) {
    if (storyCardEl) { storyCardEl.remove(); storyCardEl = null; }
    spotlight.hide();
    if (!pausedPillEl || !pausedPillEl.isConnected) {
      const wrap = document.createElement('div');
      wrap.innerHTML = renderPausedPill().trim();
      pausedPillEl = wrap.firstElementChild;
      uiRoot.appendChild(pausedPillEl);
    }
    return;
  } else if (pausedPillEl) {
    pausedPillEl.remove();
    pausedPillEl = null;
  }

  const step = tour.currentStep();
  if (step?.id === 'analysis-receipt') {
    const evaluation = analysisJob(state)?.evaluation;
    if (evaluation) step.receipt = [
      evaluation.projection.actionLabel, evaluation.evidence.length + ' 条原文依据',
    ].filter(Boolean).join(' · ');
  }
  if (step?.id === 'import-commit') {
    const preview = sandbox.current().importPreview;
    if (preview && !canCommit(preview)) step.target = '[data-tour-id="import-back-btn"]';
  }
  if (!step) {
    if (storyCardEl) { storyCardEl.remove(); storyCardEl = null; }
    spotlight.hide();
    return;
  }

  // 4. Persistent floating Story Card (updated in-place so left/top glides smoothly)
  if (!storyCardEl || !storyCardEl.isConnected) {
    storyCardEl = document.createElement('aside');
    storyCardEl.className = 'director-story-card';
    storyCardEl.setAttribute('role', 'dialog');
    storyCardEl.setAttribute('aria-label', '引导说明');
    uiRoot.appendChild(storyCardEl);
  }
  const viewportMode = singleColumnDetail.matches ? 'm' : 'd';
  const phone = mobileViewport.matches;
  const cardKey = `${step.id}|${phone ? 'phone' : viewportMode}`;
  const stepSwapped = Boolean(storyCardEl.dataset.stepKey && storyCardEl.dataset.stepKey !== cardKey);
  if (storyCardEl.dataset.stepKey !== cardKey) {
    storyCardEl.dataset.step = step.id;
    storyCardEl.dataset.stepKey = cardKey;
    const previousToggle = storyCardEl.querySelector('.director-story-toggle');
    const restoreFocus = phone && previousToggle === document.activeElement;
    const expanded = phone && (step.id === 'portfolio-handoff' && stepSwapped
      ? true
      : previousToggle ? previousToggle.getAttribute('aria-expanded') === 'true' : step.id === 'portfolio-handoff');
    storyCardEl.innerHTML = renderStoryCardInner(step);
    storyCardEl.toggleAttribute('data-compact', phone && !expanded);
    if (phone) {
      const body = storyCardEl.querySelector('.story-card-body');
      body.id = 'director-story-body';
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'btn subtle director-story-toggle';
      toggle.setAttribute('aria-controls', body.id);
      const syncToggle = open => {
        toggle.textContent = open ? '收起' : '展开';
        toggle.setAttribute('aria-label', open ? '收起引导说明' : '展开引导说明');
        toggle.setAttribute('aria-expanded', String(open));
        storyCardEl.toggleAttribute('data-compact', !open);
      };
      syncToggle(expanded);
      toggle.addEventListener('click', () => syncToggle(toggle.getAttribute('aria-expanded') === 'false'));
      storyCardEl.prepend(toggle);
      if (restoreFocus) toggle.focus({ preventScroll: true });
    }
    if (stepSwapped && !reducedMotion.matches) {
      const body = storyCardEl.querySelector('.story-card-body');
      if (body) {
        body.classList.add('is-step-entering');
        body.addEventListener('animationend', () => body.classList.remove('is-step-entering'), { once: true });
      }
    }
  }

  const activeEv = sandbox.current().activeEvidenceId || '';
  spotlight.update({
    ...step,
    drawSightline: step.drawSightline && !singleColumnDetail.matches,
    mobileScrollTarget: phone && step.id === 'analysis-receipt'
      ? '[data-tour-id="analysis-to-board-btn"]' : step.mobileScrollTarget,
    skipAutoScroll: Boolean(step.skipAutoScroll) || step.id === 'detail-evidence' || (step.act === 3 && spotlight.model?.route === 'analysis'
      && !(phone && step.id === 'analysis-receipt')),
    key: `${step.id === 'analysis-running' ? 'analysis-run' : step.id}|${state.route}|${step.drawSightline ? activeEv : ''}|${sandbox.tutorial.runNumber}`,
  });
  if (openingArrivePending) {
    openingArrivePending = false;
    if (!reducedMotion.matches) {
      const layer = spotlight.layer;
      const card = storyCardEl;
      layer?.classList.add('is-opening-arrive');
      card?.classList.add('is-opening-arrive');
      setTimeout(() => {
        layer?.classList.remove('is-opening-arrive');
        card?.classList.remove('is-opening-arrive');
      }, 320);
    }
  }
}

function freeScrollPort() {
  return mobileViewport.matches
    ? appEl.querySelector('.has-product-navigation:not(.has-tutorial-navigation) .workspace-column')
    : null;
}

function renderApp() {
  if (retired) return;
  const scrollPort = freeScrollPort();
  const keepScroll = scrollPort?.closest('.app-shell').dataset.freeSpace === sandbox.view
    && scrollPort.querySelector('.route-' + state.route);
  const scrollTop = keepScroll ? scrollPort.scrollTop : 0;
  const ws = sandbox.current();
  if (!sandbox.isTutorial() && ws.ready) chatWorkspace(ws);
  persistPosition();
  document.body.classList.toggle('mode-free', isFreeMode());
  state.ui.profileDraft = profileDrafts.get(profileDraftKey()) || null;
  appEl.innerHTML = renderShell(state);
  if (tour.active && !tour.paused && !tour.showOverview && !tour.showFinale) {
    for (const button of appEl.querySelectorAll('#content button[data-act^="nav:"]')) {
      button.disabled = true;
      button.title = '暂停引导后可自由切换页面';
    }
  }
  const contentEl = document.getElementById('content');
  if (contentEl) {
    contentEl.inert = Boolean(tour.active && !tour.paused && tour.stepId === 'portfolio-handoff');
  }
  if (state.route === 'detail') syncDetailSelection(appEl, state);
  if (scrollTop) {
    const nextScrollPort = freeScrollPort();
    if (nextScrollPort) nextScrollPort.scrollTop = scrollTop;
  }
  placeMobileToast();
  if (pending.has(sandbox.current())) {
    for (const control of appEl.querySelectorAll('[data-act="analysis:start"], [data-act^="chat:generate:"]')) {
      control.disabled = true;
    }
  }
}

function renderImmediate() {
  if (retired) return;
  cancelPendingTransition();
  removeDismissedModals();
  renderApp();
  syncDirectorUI();
}

function revealJDMark() {
  const mark = appEl.querySelector('.jd-mark');
  if (!mark) return;
  if (singleColumnDetail.matches) {
    mark.scrollIntoView({ block: 'center', behavior: 'instant' });
    appEl.querySelector('[data-act="detail:tab:jd"]')?.focus({ preventScroll: true });
    return;
  }
  const body = mark.closest('.jd-body');
  const bounds = body.getBoundingClientRect();
  const range = mark.getBoundingClientRect();
  if (range.top < bounds.top || range.bottom > bounds.bottom) {
    body.scrollTop += range.top - bounds.top - 12;
  }
}

function transitionToRoute(nextRoute, afterEnter, options = {}) {
  const modalExitMs = 220;
  const routeExitMs = 220;
  const routeEnterMs = 220;
  const prevRoute = state.route;
  const gen = ++transitionGen;
  clearTransitionTimers();
  routeTransitioning = false;
  clearToast();

  const closingModals = [];
  if (overviewEl && (!tour.active || !tour.showOverview)) closingModals.push(overviewEl);
  if (finaleEl && (!tour.active || !tour.showFinale)) closingModals.push(finaleEl);

  if (closingModals.length) {
    // Keep background inert and stay on the old route until the modal has fully exited,
    // so the old modal never lingers over the new route and background clicks cannot penetrate.
    appEl.inert = true;
    const content = document.getElementById('content');
    if (content) content.classList.remove('stage-exiting', 'stage-entering', 'stage-entered');

    const commitAfterModalExit = () => {
      if (gen !== transitionGen) return;
      removeDismissedModals();
      state.route = nextRoute;
      renderApp();
      window.scrollTo({ top: 0, behavior: 'instant' });
      syncDirectorUI();
      if (afterEnter) {
        afterEnter();
      } else if (!restoreOverviewFocus && (!document.activeElement || document.activeElement === document.body)) {
        document.getElementById('content')?.focus({ preventScroll: true });
      }
    };

    if (reducedMotion.matches || options.immediate) {
      commitAfterModalExit();
      return;
    }

    routeTransitioning = true;
    for (const modal of closingModals) modal.classList.add('is-exiting');
    transitionTimers.push(setTimeout(() => {
      routeTransitioning = false;
      commitAfterModalExit();
    }, modalExitMs));
    return;
  }

  // If leaving an active non-modal tour (e.g. stage pill Exit), clear overlays immediately.
  if (!tour.active || tour.paused) {
    syncDirectorUI();
  }

  if (prevRoute === nextRoute || reducedMotion.matches || options.immediate) {
    state.route = nextRoute;
    renderImmediate();
    if (afterEnter) afterEnter();
    return;
  }

  routeTransitioning = true;
  if (tour.active && !tour.paused && !tour.showOverview && !tour.showFinale) {
    spotlight.dimForRouteChange();
  } else {
    spotlight.hide();
  }
  const main = document.getElementById('content');
  if (main) main.classList.add('stage-exiting');

  transitionTimers.push(setTimeout(() => {
    if (gen !== transitionGen) return;
    state.route = nextRoute;
    renderApp();
    window.scrollTo({ top: 0, behavior: 'instant' });
    const nextMain = document.getElementById('content');
    if (nextMain) {
      nextMain.classList.add('stage-entering');
      requestAnimationFrame(() => {
        if (gen !== transitionGen) return;
        nextMain.classList.add('stage-entered');
      });
    }
    transitionTimers.push(setTimeout(() => {
      if (gen !== transitionGen) return;
      routeTransitioning = false;
      const entered = document.getElementById('content');
      if (entered) entered.classList.remove('stage-entering', 'stage-entered');
      syncDirectorUI();
      if (afterEnter) afterEnter();
    }, routeEnterMs));
  }, routeExitMs));
}

function openFreshTourOverview() {
  if (retired) return;
  stopEvaluationDisplay();
  batchController.stopOnLeave(sandbox.current(), getBatchState(), '连接中断，已停止后续批量提交。');
  cancelPendingTransition();
  clearToast();
  tour.openOverview();
  state.ui = {
    profileDraft: null,
    profileJustFilled: false,
    caseJobId: '',
    pipelineStage: 0,
    moreEvidenceOpen: false,
    mobileDetailTab: 'analysis',
    spaceMenuOpen: false,
  };
  announce('已打开流程概览');
  state.route = 'home';
  renderImmediate();
}

function transitionFreeRoute(nextRoute, afterEnter, options = {}) {
  if (!isFreeMode() || overviewEl || finaleEl) {
    transitionToRoute(nextRoute, afterEnter, options);
    return;
  }
  const prevRoute = state.route;
  if (prevRoute === nextRoute && !options.force) {
    if (routeTransitioning) {
      cancelPendingTransition();
      if (prevRoute === 'analysis') syncAnalysisView(appEl, state);
    }
    if (state.ui.spaceMenuOpen) {
      state.ui.spaceMenuOpen = false;
      state.ui.spaceMenuOrigin = '';
      renderImmediate();
    }
    if (afterEnter) afterEnter();
    return;
  }

  if (prevRoute === 'analysis' && nextRoute !== 'analysis') {
    stopEvaluationDisplay();
    batchController.stopOnLeave(sandbox.current(), getBatchState(), '离开分析页已停止后续批量提交。');
    state.ui.taskStatus = '';
  }
  const gen = ++transitionGen;
  clearTransitionTimers();
  cancelFreeTransition();
  clearToast();

  const motionEvent = {
    type: options.type || 'route',
    fromScope: options.fromScope || sandbox.scope,
    toScope: sandbox.scope,
    fromRoute: prevRoute,
    toRoute: nextRoute,
    clickAt: Math.round(performance.now() * 10) / 10,
    commitAt: null,
    doneAt: null,
    reduced: reducedMotion.matches,
    aborted: false,
    failed: false,
  };
  recordFreeMotion(motionEvent);

  const commitView = () => {
    state.ui.spaceMenuOpen = false;
    state.ui.spaceMenuOrigin = '';
    state.route = nextRoute;
    renderApp();
    window.scrollTo({ top: 0, behavior: 'instant' });
    motionEvent.commitAt = Math.round(performance.now() * 10) / 10;
  };

  if (reducedMotion.matches || options.immediate) {
    routeTransitioning = false;
    commitView();
    syncDirectorUI();
    motionEvent.doneAt = motionEvent.commitAt;
    if (afterEnter) afterEnter();
    return;
  }

  routeTransitioning = true;
  const main = document.getElementById('content');
  if (main) main.classList.add('fm-stage-exiting');

  void (async () => {
    await waitForStageTransition(main, 'opacity', freeExitFallback, gen);
    if (gen !== transitionGen) {
      motionEvent.aborted = true;
      return;
    }
    commitView();
    const nextMain = document.getElementById('content');
    if (nextMain) {
      nextMain.classList.add('fm-stage-entering');
      void nextMain.offsetHeight;
      requestAnimationFrame(() => {
        if (gen !== transitionGen) return;
        nextMain.classList.add('fm-stage-entered');
      });
      await waitForStageTransition(nextMain, 'opacity', freeEnterFallback, gen);
    }
    if (gen !== transitionGen) {
      motionEvent.aborted = true;
      return;
    }
    routeTransitioning = false;
    const entered = document.getElementById('content');
    if (entered) entered.classList.remove('fm-stage-entering', 'fm-stage-entered');
    syncDirectorUI();
    motionEvent.doneAt = Math.round(performance.now() * 10) / 10;
    if (afterEnter) afterEnter();
  })();
}

function navigateRoute(nextRoute, afterEnter, options = {}) {
  if (state.route !== nextRoute) ++chatPickIntent;
  if (isFreeMode() && !overviewEl && !finaleEl) {
    transitionFreeRoute(nextRoute, afterEnter, options);
  } else {
    transitionToRoute(nextRoute, afterEnter, options);
  }
}

async function switchFreeWorkspace(targetView, nextRoute, control, afterEnter) {
  if (scopeChanging) return;
  if (targetView === sandbox.view && sandbox.current().ready) {
    state.ui.spaceMenuOpen = false;
    state.ui.spaceMenuOrigin = '';
    if (state.route !== nextRoute) {
      transitionFreeRoute(nextRoute, afterEnter);
    } else {
      renderImmediate();
      if (afterEnter) afterEnter();
    }
    return;
  }

  scopeChanging = true;
  const sGen = ++freeScopeGen;
  const gen = ++transitionGen;
  clearTransitionTimers();
  cancelFreeTransition();
  clearToast();

  if (evaluationRun) {
    stopEvaluationDisplay();
    state.ui.taskStatus = '';
  }
  batchController.stopOnLeave(sandbox.current(), getBatchState(), '切换工作区已停止后续批量提交。');

  const fromScope = sandbox.scope;
  const fromRoute = state.route;
  const motionEvent = {
    type: 'scope',
    fromScope,
    toScope: targetView === 'personal' ? 'personal' : 'case:' + targetView,
    fromRoute,
    toRoute: nextRoute,
    clickAt: Math.round(performance.now() * 10) / 10,
    commitAt: null,
    doneAt: null,
    reduced: reducedMotion.matches,
    aborted: false,
    failed: false,
  };
  recordFreeMotion(motionEvent);

  if (control?.isConnected) {
    control.classList.add('is-busy');
    control.setAttribute('aria-busy', 'true');
    control.disabled = true;
  }

  const main = document.getElementById('content');
  if (main) main.inert = true;
  const animate = !reducedMotion.matches;
  if (animate) {
    routeTransitioning = true;
    if (main) main.classList.add('fm-stage-exiting');
  }

  let enterDeadline;
  try {
    if (animate) await waitForStageTransition(main, 'opacity', freeExitFallback, gen);
    // Confirm and render the new identity in one turn. Keep the old DOM guarded
    // until the store has verified both bootstrap and board.
    const deadline = new Promise((_, reject) => {
      enterDeadline = setTimeout(() => {
        sandbox.invalidate();
        reject(new Error('切换空间超时，请重试。'));
      }, 4000);
    });
    await Promise.race([sandbox.enter(targetView), deadline]);
    clearTimeout(enterDeadline);
    if (sGen !== freeScopeGen || retired) {
      motionEvent.aborted = true;
      return;
    }
    tour.exit();
    state.ui.profileDraft = null;
    state.ui.profileJustFilled = false;
    state.ui.taskStatus = '';
    state.ui.analysisPending = false;
    state.ui.spaceMenuOpen = false;
    state.ui.spaceMenuOrigin = '';
    state.route = nextRoute;
    renderApp();
    window.scrollTo({ top: 0, behavior: 'instant' });
    motionEvent.commitAt = Math.round(performance.now() * 10) / 10;
    scopeChanging = false;

    if (!animate || gen !== transitionGen) {
      routeTransitioning = false;
      syncDirectorUI();
      motionEvent.doneAt = motionEvent.commitAt;
      if (afterEnter) afterEnter();
      return;
    }

    const nextMain = document.getElementById('content');
    if (nextMain) {
      nextMain.classList.add('fm-stage-entering');
      void nextMain.offsetHeight;
      requestAnimationFrame(() => {
        if (gen !== transitionGen) return;
        nextMain.classList.add('fm-stage-entered');
      });
      await waitForStageTransition(nextMain, 'opacity', freeEnterFallback, gen);
    }
    if (gen !== transitionGen) {
      motionEvent.aborted = true;
      return;
    }
    routeTransitioning = false;
    const entered = document.getElementById('content');
    if (entered) entered.classList.remove('fm-stage-entering', 'fm-stage-entered');
    syncDirectorUI();
    motionEvent.doneAt = Math.round(performance.now() * 10) / 10;
    if (afterEnter) afterEnter();
  } catch (error) {
    motionEvent.failed = true;
    motionEvent.doneAt = Math.round(performance.now() * 10) / 10;
    routeTransitioning = false;
    state.ui.spaceMenuOpen = false;
    state.ui.spaceMenuOrigin = '';
    for (const menu of appEl.querySelectorAll('.fm-space-menu')) menu.remove();
    for (const wrap of appEl.querySelectorAll('.fm-space-switcher.is-open, .fm-mobile-space-wrap.is-open')) {
      wrap.classList.remove('is-open');
    }
    for (const btn of appEl.querySelectorAll('[data-act="space:toggle"]')) {
      btn.setAttribute('aria-expanded', 'false');
    }
    const currentMain = document.getElementById('content');
    if (currentMain) {
      currentMain.inert = false;
      currentMain.classList.remove('fm-stage-exiting', 'fm-stage-entering', 'fm-stage-entered');
    }
    if (state.route === 'analysis') syncAnalysisView(appEl, state);
    showToast(connectionError(error, '切换空间失败。') + ' 仍在当前空间。', 'error');
  } finally {
    clearTimeout(enterDeadline);
    if (sGen === freeScopeGen) scopeChanging = false;
    if (control?.isConnected) {
      control.classList.remove('is-busy');
      control.removeAttribute('aria-busy');
      control.disabled = false;
    }
  }
}

async function perform(action, control) {
  if (!action || retired || leaving) return;
  if (scopeChanging && !(tour.active && exitActions.has(action))) return;
  const ws = sandbox.current();

  if (action.startsWith('space:toggle')) {
    if (!isFreeMode()) return;
    const origin = action.split(':')[2] || 'rail';
    const nextOpen = state.ui.spaceMenuOrigin === origin ? '' : origin;
    state.ui.spaceMenuOrigin = nextOpen;
    state.ui.spaceMenuOpen = Boolean(nextOpen);
    renderImmediate();
    if (nextOpen) {
      appEl.querySelector('.fm-space-menu .fm-space-option.is-active, .fm-space-menu .fm-space-option')?.focus({ preventScroll: true });
    }
    return;
  }

  if (action === 'home:global') {
    if (isFreeMode() && (sandbox.view !== 'personal' || state.route !== 'home')) {
      await switchFreeWorkspace('personal', 'home', control, () => {
        document.getElementById('content')?.focus({preventScroll:true});
      });
    }
    return;
  }

  if (action.startsWith('nav:')) {
    if (tour.active && !tour.paused && !tour.showOverview && !tour.showFinale) return;
    const dest = action.slice(4);
    const intent = ++navigationIntent;
    ++chatPickIntent;
    const navGeneration = transitionGen;
    state.ui.spaceMenuOpen = false;
    state.ui.spaceMenuOrigin = '';
    if (state.route === 'analysis' && dest !== 'analysis') {
      stopEvaluationDisplay();
      batchController.stopOnLeave(ws, getBatchState(ws), '离开分析页已停止后续批量提交。');
      state.ui.taskStatus = '';
    }
    if (dest !== 'profile') state.ui.profileJustFilled = false;
    if (dest === 'chat' && !sandbox.isTutorial()) {
      if (state.route === 'chat') return;
      await selectChatJob(ws, activeChatJob(state)?.id, control);
      return;
    }
    if (dest === 'chat') {
      const job = activeChatJob(state);
      if (job) {
        await protectAction(control, () => sandbox.loadDrafts(job.id));
        if (intent !== navigationIntent || navGeneration !== transitionGen || ws !== sandbox.current()
            || scopeChanging || appEl.inert || retired) return;
      }
    }
    navigateRoute(dest);
    return;
  }

  if (action === 'tour:start') {
    tourResetReady = false;
    openFreshTourOverview();
    return;
  }

  if (action === 'tour:continue') {
    if (!tour.showOverview || !canResume) return;
    await switchWorkspace('tutorial', async () => {
      await resumeTutorial();
      if (!retired) transitionToRoute(tour.currentStep()?.route || 'chat');
    });
    return;
  }

  if (action === 'tour:restart' || action === 'tour:begin-act1') {
    if (!tour.active || action === 'tour:begin-act1' && !tour.showOverview) return;
    scopeChanging = true;
    if (control) control.disabled = true;
    try {
      stopEvaluationDisplay();
      if (!tourResetReady || action === 'tour:restart') {
        const previousTutorialDraft = profileDraftKey(sandbox.tutorial);
        await sandbox.startFreshTutorialRun();
        profileDrafts.delete(previousTutorialDraft);
      }
      if (retired) return;
      tourResetReady = true;
      canResume = false;
      portfolioIntroSeen = false;
      if (action === 'tour:restart') {
        tour.exit();
        transitionToRoute('home', openFreshTourOverview);
      } else {
        if (!reducedMotion.matches && overviewEl) {
          const paper = overviewEl;
          paper.classList.add('opening-departure');
          await Promise.allSettled(paper.getAnimations().map(animation => animation.finished));
          if (retired || !paper.isConnected) return;
        }
        tour.beginFromOverview();
        openingArrivePending = true;
        announce('进入第 1 阶段：设定条件');
        transitionToRoute('profile', undefined, { immediate:true });
        if (!reducedMotion.matches) document.getElementById('content')?.animate(
          [{ opacity: .72 }, { opacity: 1 }],
          { duration: 280, easing: 'ease-out' }
        );
      }
    } catch (error) {
      showToast(connectionError(error), 'error');
      if (control?.isConnected) control.disabled = false;
    } finally {
      scopeChanging = false;
    }
    return;
  }

  if (action === 'tour:pause') {
    tour.pause();
    renderImmediate(); // re-renders rail to unlock navigation links immediately
    return;
  }

  if (action === 'tour:resume') {
    tour.resume();
    const step = tour.currentStep();
    if (step && step.route && step.route !== state.route) {
      transitionToRoute(step.route);
    } else {
      renderImmediate();
    }
    return;
  }

  if (action === 'scope:personal' && isFreeMode()) {
    await switchFreeWorkspace('personal', 'home', control);
    return;
  }

  if (action === 'tour:exit' || action === 'finale:personal' || action === 'scope:personal' || action === 'finale:cases') {
    if (action.startsWith('finale:') && !tour.showFinale) return;
    const focus = action === 'tour:exit' && (tour.showOverview || tour.showFinale);
    if (tour.showFinale) {
      canResume = false;
      try { sessionStorage.removeItem(tourPositionKey); } catch {}
    }
    if (scopeChanging) {
      recover(action, '正在确认个人工作区。').click();
      return;
    }
    if (!tour.showFinale && tour.active && !tour.showOverview) canResume = true;
    tour.exit();
    leaving = scopeChanging = true;
    if (pending.has(ws)) {
      stopEvaluationDisplay();
      ws.api.close();
      cancelPendingTransition();
    }
    const generation = ++exitId;
    control?.setAttribute('aria-busy','true');
    announce('正在退出教程');
    const timer = setTimeout(() => {
      if (generation === exitId) recover(action, '连接超时，请重试。');
    }, 700);
    try {
      await sandbox.enter('personal', { reload: true });
      if (generation !== exitId) return;
      if (action === 'finale:personal') {
        portfolioIntroSeen = false;
        try {
          localStorage.setItem(tourCompletedKey, '1');
          sessionStorage.removeItem(tourPositionKey);
        } catch {}
      }
      restoreOverviewFocus = focus;
      tourResetReady = false;
      state.ui.profileDraft = null;
      state.ui.profileJustFilled = false;
      state.ui.taskStatus = '';
      state.ui.analysisPending = false;
      state.ui.spaceMenuOpen = false;
      state.ui.spaceMenuOrigin = '';
      transitionToRoute(personalExitRoute(action), action === 'finale:cases' ? () => {
        const picker = document.querySelector('#experience-picker');
        picker?.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'center' });
        picker?.focus({ preventScroll: true });
      } : undefined);
    } catch (error) {
      if (generation === exitId) recover(action, connectionError(error));
    } finally {
      clearTimeout(timer);
      if (generation === exitId) leaving = scopeChanging = false;
    }
    return;
  }

  if (action.startsWith('scope:case:')) {
    const targetCase = action.slice('scope:case:'.length);
    if (isFreeMode()) {
      await switchFreeWorkspace(targetCase, 'home', control);
      return;
    }
    await switchWorkspace(targetCase, async () => {
      if (retired) return;
      tour.exit();
      state.ui.profileDraft = null;
      state.ui.profileJustFilled = false;
      state.ui.taskStatus = '';
      state.ui.analysisPending = false;
      state.ui.spaceMenuOpen = false;
      state.ui.spaceMenuOrigin = '';
      transitionToRoute('home');
    });
    return;
  }

  // ---- Act 1: Profile ----
  if (action === 'profile:init-case') {
    await protectAction(control, async () => {
      const ok = await ensureCasePresetProfile(ws, { force: true });
      if (ws !== sandbox.current()) return;
      renderImmediate();
      if (ok) showToast('已载入案例求职资料');
      else if (ws.caseProfileInitError) showToast(ws.caseProfileInitError, 'error');
    });
    return;
  }

  if (action === 'profile:fill-sample') {
    const sample = !sandbox.isTutorial() && CASE_VIEWS.has(ws.view)
      ? { ...ws.profile, ...caseInitialProfile(ws.view) }
      : sandbox.sampleProfile();
    setProfileDraft(sample);
    state.ui.profileJustFilled = true;
    if (tour.active && tour.stepId === 'profile-fill') {
      tour.setStep('profile-save');
    }
    renderImmediate();
    if (!tour.active) showToast('已载入示例求职画像，核对后可保存');
    return;
  }

  if (action === 'tour:go-import') {
    state.ui.profileDraft = null;
    state.ui.profileJustFilled = false;
    if (tour.active) tour.setStep('import-fill');
    transitionToRoute('discover');
    return;
  }

  // ---- Act 2: Import ----
  if (action === 'import:fill-sample' || action === 'import:fill-practice') {
    const ws = sandbox.current();
    ws.importDraft = action === 'import:fill-practice' ? caseIntakePractice(ws.view) : sandbox.sampleText();
    ws.importRepair = null;
    ws.importPreview = null;
    if (tour.active && tour.stepId === 'import-fill') {
      tour.setStep('import-parse');
    }
    renderImmediate();
    if (!tour.active) showToast('已填入示例岗位原文');
    if (action === 'import:fill-practice') appEl.querySelector('[data-input="import-text"]')?.focus({ preventScroll: true });
    return;
  }

  if (['import:preview','import:restore-case','import:favorites'].includes(action)) {
    if (action === 'import:preview' && !ws.importDraft.trim()) return;
    await protectAction(control, async () => {
      const raw = ws.importDraft;
      let prev;
      if (action === 'import:preview') {
        if (ws.view === 'tutorial' && raw === sandbox.sampleText()) {
          const [sample] = parseRows(raw, 'paste');
          prev = await sandbox.previewRows([sample, sample, tutorialPracticePosting]);
        } else {
          prev = await sandbox.previewImport(raw);
        }
      } else if (action === 'import:favorites') {
        prev = ws.view === 'personal'
          ? await sandbox.previewRows(favoriteDetails('manufacture')) : await sandbox.previewFavorites();
      } else {
        prev = await sandbox.restoreCase();
      }
      if (ws !== sandbox.current()) return;
      if (action === 'import:preview' && ws.importDraft !== raw) {
        ws.importPreview = null;
        ws.importRepair = null;
        return;
      }
      if (prev && tour.active && tour.stepId === 'import-parse') tour.setStep('import-commit');
      if (action === 'import:restore-case') navigateRoute('discover');
      else renderImmediate();
    });
    return;
  }

  if (action === 'import:select-all' || action === 'import:clear-selection') {
    const preview = ws.importPreview;
    if (!isFreeMode() || !preview || pending.has(ws)) return;
    preview.unselected = new Set(action === 'import:clear-selection' ? importSelection(preview).automatic.map(item => item.index) : []);
    syncImportSelection(appEl, preview);
    return;
  }

  if (action === 'import:back') {
    if (pending.has(ws)) return;
    if (isFreeMode() && ws.importPreview?.selectionParent) {
      ws.importPreview = ws.importPreview.selectionParent;
      renderImmediate();
      appEl.querySelector('[data-import-review] [data-act="import:back"]')?.focus({ preventScroll: true });
      return;
    }
    ws.importPreview = null;
    ws.importRepair = null;
    if (tour.stepId === 'import-commit') tour.setStep('import-parse');
    renderImmediate();
    appEl.querySelector('[data-input="import-text"]')?.focus({preventScroll:true});
    return;
  }

  if (action === 'import:commit') {
    await protectAction(control, async () => {
      const preview = ws.importPreview;
      if (isFreeMode() && preview) {
        const { rows, requiresPreview } = importSelection(preview);
        if (!rows.length) return;
        if (requiresPreview) {
          const originals = rows.map(({ row }) => ({
            title: row.title, company: row.company, city: row.city,
            url: row.url, platform: row.platform, salary: row.salary, jd: row.jd_text,
          }));
          const next = await sandbox.previewRows(originals);
          if (!next || ws !== sandbox.current()) return;
          next.selectionParent = preview;
          // Cross-source confirmations belong only to the preview that the user saw.
          if (state.route === 'discover') renderImmediate();
          return;
        }
      }
      let job;
      try {
        job = await sandbox.commitImport();
      } catch (error) {
        if (isFreeMode() && preview && ws === sandbox.current() && error.code === 'stale_preview') {
          for (let prior = preview; prior; prior = prior.selectionParent) prior.needsRefresh = true;
          ws.importPreview = preview;
        }
        throw error;
      }
      if (!job || ws !== sandbox.current()) return;
      if (CASE_VIEWS.has(ws.view)) {
        await ensureCasePresetProfile(ws);
        if (ws !== sandbox.current()) return;
      }
      state.ui.taskStatus = '';
      state.ui.analysisPending = false;
      const addedCount = ws.lastImport?.added || 1;
      if (tour.active && tour.stepId === 'import-commit') tour.setStep('analysis-run');
      const msg = addedCount > 1
        ? `已入库 ${addedCount} 条岗位，可切换批量分析勾选执行`
        : `已入库「${job.title}」`;
      navigateRoute('analysis', tour.active ? undefined : () => showToast(msg));
    });
    return;
  }

  if (action === 'complex:dup-missing') {
    if (!isFreeMode()) return;
    ws.importDraft = sandbox.sampleText();
    ws.importRepair = null;
    ws.importPreview = null;
    navigateRoute('discover', () => {
      showToast('已载入跨平台重复、面议与待核样本，点击「解析结构与查重」开始演练');
      appEl.querySelector('[data-act="import:preview"]')?.focus({ preventScroll: true });
    });
    return;
  }

  if (action === 'favorites:cancel') {
    ws.favoriteMatch = null;
    renderImmediate();
    return;
  }

  if (action === 'complex:favorites') {
    if (!isFreeMode()) return;
    ws.importPreview = null;
    ws.importRepair = null;
    navigateRoute('discover', () => {
      const details = appEl.querySelector('[data-form="favorite-exclude"]')?.closest('details');
      if (details) {
        details.open = true;
        details.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'center' });
      }
    });
    return;
  }

  if (action === 'board:open-excluded') {
    if (!isFreeMode()) return;
    ws.boardFilter = { ...ws.boardFilter, group: 'excluded' };
    navigateRoute('workbench');
    return;
  }

  if (action === 'workbench:focus:review' || action === 'workbench:focus:undecided') {
    if (!isFreeMode()) return;
    ws.boardFilter = { group: action.split(':')[2] };
    ws.boardFiltersOpen = false;
    if (state.route === 'workbench') renderImmediate();
    else navigateRoute('workbench');
    return;
  }

  if (action === 'analysis:open-recovery') {
    if (!isFreeMode()) return;
    await protectAction(control, async () => {
      await sandbox.refresh(ws);
      if (scopeChanging || ws !== sandbox.current()) return;
      getBatchState(ws).mode = 'batch';
      if (state.route === 'analysis') renderImmediate();
      else navigateRoute('analysis');
    });
    return;
  }

  if (action === 'analysis:open-batch') {
    if (!isFreeMode()) return;
    const bs = getBatchState(ws);
    if (!isBatchActive(bs.activeBatch)) {
      bs.mode = 'batch';
      clearBatchSelection(bs);
    } else {
      bs.mode = 'batch';
    }
    navigateRoute('analysis');
    return;
  }

  if (action === 'analysis:mode:single' || action === 'analysis:mode:batch') {
    if (!isFreeMode()) return;
    const bs = getBatchState(ws);
    if (isBatchActive(bs.activeBatch) || state.ui.analysisPending) return;
    const nextMode = action.endsWith(':batch') ? 'batch' : 'single';
    if (bs.mode === nextMode) return;
    bs.mode = nextMode;
    syncBatchSelection(ws, bs);
    renderImmediate();
    return;
  }

  if (action === 'batch:select-pending') {
    if (!isFreeMode()) return;
    const bs = getBatchState(ws);
    if (isBatchActive(bs.activeBatch)) return;
    selectAllPending(ws, bs);
    syncAnalysisView(appEl, state);
    return;
  }

  if (action === 'batch:clear') {
    if (!isFreeMode()) return;
    const bs = getBatchState(ws);
    if (isBatchActive(bs.activeBatch)) return;
    clearBatchSelection(bs);
    syncAnalysisView(appEl, state);
    return;
  }

  if (action === 'batch:select-recovered' || action === 'batch:select-older') {
    if (!isFreeMode()) return;
    await protectAction(control, async () => {
      await sandbox.refresh(ws);
      if (ws !== sandbox.current() || state.route !== 'analysis' || scopeChanging) return;
      const bs = getBatchState(ws);
      if (isBatchActive(bs.activeBatch)) return;
      const recovery = readBatchRecovery(ws);
      const ids = action === 'batch:select-recovered' ? recovery.ready : recovery.older;
      if (ids.length && action === 'batch:select-older') bs.activeBatch = null;
      clearBatchSelection(bs);
      for (const id of ids) toggleBatchJob(ws, bs, id, true);
      syncAnalysisView(appEl, state);
      showToast(ids.length ? `已勾选 ${ids.length} 条，请核对后手动开始。` : '该批次暂无可安全继续的岗位。');
    });
    return;
  }

  if (action === 'batch:workbench') {
    if (!isFreeMode() || isBatchActive(getBatchState(ws).activeBatch)) return;
    ws.boardFilter = {};
    ws.boardFiltersOpen = false;
    navigateRoute('workbench');
    return;
  }

  if (action === 'batch:select-jobs') {
    appEl.querySelector('[data-batch-job]:not(:disabled)')?.focus();
    return;
  }

  if (action === 'batch:recheck') {
    await protectAction(control, async () => {
      await sandbox.refresh(ws);
      if (ws === sandbox.current()) syncAnalysisView(appEl, state);
    });
    return;
  }

  if (action === 'batch:start') {
    if (!isFreeMode()) return;
    if (CASE_VIEWS.has(ws.view)) {
      await ensureCasePresetProfile(ws);
      if (ws !== sandbox.current()) return;
    }
    const bs = getBatchState(ws);
    if (readBatchRecovery(ws).blocked.some(id => bs.selectedIds.has(id))) {
      showToast('选中岗位含结果待核对的任务，请先核对状态。', 'warning');
      return;
    }
    const res = await batchController.start(ws, bs);
    if (res?.error) showToast(res.error, 'warning');
    else if (res?.batch && ws === sandbox.current()) {
      if (res.batch.status === 'paused') showToast(res.batch.pauseReason || '批次已暂停，请先核对状态', 'warning');
    }
    return;
  }

  if (action === 'batch:stop') {
    if (!isFreeMode()) return;
    const bs = getBatchState(ws);
    await batchController.stop(ws, bs);
    showToast('已停止后续提交，正在核对当前任务', 'warning');
    return;
  }

  if (action === 'batch:resume' || action === 'batch:retry-failed') {
    if (!isFreeMode()) return;
    if (CASE_VIEWS.has(ws.view)) {
      await ensureCasePresetProfile(ws);
      if (ws !== sandbox.current()) return;
    }
    const bs = getBatchState(ws);
    const res = await batchController.resumeOrRetry(ws, bs, { retryFailedOnly: action === 'batch:retry-failed' });
    if (res?.error) showToast(res.error, 'warning');

    return;
  }

  if (action === 'batch:reset') {
    if (!isFreeMode()) return;
    const bs = getBatchState(ws);
    if (isBatchActive(bs.activeBatch)) return;
    bs.activeBatch = null;
    bs.recoveredPendingIds = [];
    clearBatchSelection(bs);
    syncAnalysisView(appEl, state);
    return;
  }

  if (action === 'analysis:configure') {
    const job = analysisJob(state);
    if (!isFreeMode() || !job || pending.has(ws)) return;
    state.ui.analysisRecheck = {ws, id: job.id};
    state.ui.taskStatus = '';
    syncAnalysisView(appEl, state);
    appEl.querySelector('.analysis-side h2')?.focus();
    return;
  }

  if (action === 'import:public-sample') {
    if (!ws.publicDemo) return;
    await protectAction(control, async () => {
      const job = await ws.api.request('/public-sample', 'POST', {});
      await sandbox.refresh(ws);
      if (ws !== sandbox.current() || job.id !== ws.publicSampleId) return;
      ws.selectedJobId = job.id;
      state.ui.taskStatus = '';
      state.ui.analysisRecheck = null;
      navigateRoute('analysis');
    });
    return;
  }

  if (action === 'analysis:start' || action === 'analysis:model' || action.startsWith('analysis:resume:')) {
    const resume = action.startsWith('analysis:resume:') ? action.slice('analysis:resume:'.length) : '';
    const task = resume && ws.tasks.find(item => item.id === resume);
    const job = task ? ws.postings.find(item => item.id === task.posting) : analysisJob(state);
    if (!job || (resume ? !task : !sandbox.isTutorial() && !canProcessJob(job))) return;
    if (!resume && CASE_VIEWS.has(ws.view)) {
      await ensureCasePresetProfile(ws);
      if (ws !== sandbox.current() || !canProcessJob(ws.postings.find(item => item.id === job.id))) return;
    }
    let authorization;
    if (action === 'analysis:model') {
      if ((ws.publicDemo && ws.publicSampleId !== job.id) || !confirmModel(ws, 'evaluation')) return;
      authorization = ws.publicDemo ? await ws.api.request('/public-sample/' + job.id + '/consent')
        : { consent: ws.modelConsent.binding };
      if (ws !== sandbox.current() || analysisJob(state)?.id !== job.id) return;
    }
    ws.selectedJobId = job.id;
    await runEvaluation(control, ws, job, resume, authorization);
    return;
  }

  if (action.startsWith('analysis:cancel:')) {
    try {
      const task = await sandbox.cancelTask(action.slice('analysis:cancel:'.length));
      if (ws !== sandbox.current()) return;
      ws.tasks = [task, ...ws.tasks.filter(item => item.id !== task.id)];
      if (task.status === 'cancelled' && evaluationRun?.ws === ws && evaluationRun.job === task.posting) {
        stopEvaluationDisplay();
        state.ui.taskStatus = 'cancelled';
        syncAnalysisView(appEl, state);
        syncDirectorUI();
      }
      if (state.route === 'analysis' && !pending.has(ws)) renderImmediate();
    } catch (error) {
      showToast(connectionError(error), 'error');
    }
    return;
  }

  if (action === 'analysis:to-workbench') {
    stopEvaluationDisplay();
    if (tour.active && tour.stepId === 'analysis-receipt') {
      tour.setStep('workbench-open');
    }
    navigateRoute('workbench');
    return;
  }

  // ---- Act 4: Workbench -> Detail -> Whole-Card Evidence -> Decision -> Handoff ----
  if (action.startsWith('tour:practice:')) {
    if (ws.view !== 'tutorial' || !tour.active || state.route !== 'workbench') return;
    const job = ws.postings.find(isTutorialPracticePosting);
    const command = action.slice('tour:practice:'.length);
    if (!job || !['exclude', 'restore'].includes(command) || job.excluded === (command === 'exclude')) return;
    await protectAction(control, async () => {
      await sandbox.setJobState(job.id, { excluded: command === 'exclude' });
      if (ws !== sandbox.current()) return;
      ws.practiceRestored = command === 'restore';
      renderImmediate();
      appEl.querySelector('[data-act^="tour:practice:"]')?.focus({ preventScroll: true });
    });
    return;
  }
  if (action.startsWith('job:open:') || action.startsWith('case:open:') || action.startsWith('job:next:')) {
    const requested = action.split(':')[2];
    const next = action.startsWith('job:next:');
    const fromBoard = state.route === 'workbench' && !sandbox.isTutorial();
    if (next && (state.route !== 'detail' || detailJob(state)?.id !== requested)) return;
    const jobId = next ? nextBoardJob(ws, requested)?.id : requested;
    if (!jobId) return;
    const origin = transitionGen;
    const job = await protectAction(control, () => sandbox.loadPosting(jobId));
    if (!job || ws !== sandbox.current() || scopeChanging || transitionGen !== origin) return;
    if (fromBoard) ws.detailBoardOrder = filteredJobs(ws).map(item => item.id);
    ws.selectedJobId = jobId;
    ws.activeEvidenceId = '';
    detailAnalysisScroll = null;
    state.ui.moreEvidenceOpen = false;
    state.ui.mobileDetailTab = 'analysis';
    if (tour.active && tour.stepId === 'workbench-open') {
      tour.setStep(job.evaluation?.evidence.length ? 'detail-locate' : 'detail-decide');
    }
    if (next) {
      renderImmediate();
      (freeScrollPort() || window).scrollTo({ top: 0, behavior: 'instant' });
      appEl.querySelector('.detail-header h1')?.focus({ preventScroll: true });
    } else navigateRoute('detail');
    return;
  }

  if (action.startsWith('detail:tab:')) {
    const tab = action.slice('detail:tab:'.length);
    if (state.ui.mobileDetailTab === tab) return;
    state.ui.mobileDetailTab = tab;
    syncDetailSelection(appEl, state);
    if (tab === 'jd') {
      detailAnalysisScroll = freeScrollPort()?.scrollTop ?? window.scrollY;
      revealJDMark();
    } else if (detailAnalysisScroll !== null) {
      (freeScrollPort() || window).scrollTo({ top: detailAnalysisScroll, behavior: 'instant' });
    }
    spotlight.scheduleLayout();
    return;
  }

  if (action.startsWith('evidence:locate:')) {
    const evId = action.slice('evidence:locate:'.length);
    const ws = sandbox.current();
    const evidence = locatableEvidence(detailJob(state)).find(item => item.id === evId);
    if (!evidence) return;
    const mobile = singleColumnDetail.matches;
    const changed = ws.activeEvidenceId !== evId;
    if (!changed && !mobile) return;

    ws.activeEvidenceId = evId;
    if (mobile) {
      detailAnalysisScroll = freeScrollPort()?.scrollTop ?? window.scrollY;
      state.ui.mobileDetailTab = 'jd';
    }
    const firstLocate = tour.active && tour.stepId === 'detail-locate';
    if (firstLocate) tour.setStep('detail-evidence');
    syncDetailSelection(appEl, state);
    revealJDMark();
    if (firstLocate || changed) syncDirectorUI();
    if (mobile || changed) announce(`已定位岗位原文：${evidence.fieldLabel}`);
    return;
  }

  if (action === 'tour:advance-to-decide') {
    if (tour.active && tour.stepId === 'detail-evidence') {
      tour.setStep('detail-decide');
      syncDirectorUI();
    }
    return;
  }

  if (/^job:(contact|skip|star|exclude|restore):/.test(action)) {
    const [, command, jobId] = action.split(':');
    const job = ws.postings.find(item => item.id === jobId);
    if (!job || (job.excluded && ['contact', 'skip'].includes(command))) return;
    if (pending.has(ws)) return showToast('当前操作正在处理，请稍后再试。', 'warning');
    if (command === 'exclude' && !sandbox.isTutorial() &&
        !window.confirm('将此岗位移出当前工作区的在列清单？原决定会保留，可在「已排除」里恢复。')) return;
    const decision = command === 'skip' ? 'skipped' : command;
    const changes = command === 'star' ? { star: !job.star }
      : ['exclude','restore'].includes(command) ? { excluded: command === 'exclude' }
      : { state: !sandbox.isTutorial() && job.state === decision ? 'new' : decision };
    await protectAction(control, async () => {
      const saved = await sandbox.setJobState(jobId, changes);
      if (Object.entries(changes).some(([key, value]) => saved[key] !== value)) throw new Error('服务端未确认此次更改。');
      if (ws !== sandbox.current() || scopeChanging) return;
      if (saved.state === 'contact' && tour.active && ['detail-evidence','detail-decide'].includes(tour.stepId)) {
        tour.setStep('detail-handoff');
      }
      renderImmediate();
      if (!tour.active || command !== 'contact') {
        const labels = { new: '已回到「未决定」', contact: '已加入待沟通队列', skipped: '已略过此岗位' };
        const scopeLabel = command === 'exclude' ? '已排除，可在工作台恢复'
          : command === 'restore' && isWaitingToContact(saved) ? '已恢复并重新加入待沟通队列' : '岗位状态已保存';
        showToast(labels[changes.state] || scopeLabel);
      }
    });
    return;
  }

  if (action.startsWith('job:analyse:') || action.startsWith('job:review:')) {
    const [, command, jobId] = action.split(':');
    if (!ws.postings.some(job => job.id === jobId && (sandbox.isTutorial() ? !job.excluded : canProcessJob(job)))) return;
    if (!sandbox.isTutorial() && isBatchActive(getBatchState(ws).activeBatch)) {
      showToast('批量分析正在进行，请先等待或停止后续提交。', 'warning');
      return;
    }
    stopEvaluationDisplay();
    getBatchState(ws).mode = 'single';
    ws.selectedJobId = jobId;
    state.ui.analysisRecheck = command === 'review' ? { ws, id: jobId, openPay: true } : null;
    state.ui.taskStatus = '';
    state.ui.analysisPending = false;
    if (state.route === 'analysis') renderImmediate();
    else navigateRoute('analysis');
    return;
  }

  if (action.startsWith('job:to-chat:') || action.startsWith('chat:pick:')) {
    const jobId = action.split(':')[2];
    if (sandbox.isTutorial()) {
      const origin = transitionGen;
      const loaded = await protectAction(control, async () => {
        await sandbox.loadDrafts(jobId);
        return true;
      });
      if (!loaded || scopeChanging || ws !== sandbox.current() || transitionGen !== origin) return;
      ws.chatSelectedJobId = jobId;
      state.ui.manualDraft = false;
      ws.draftCitationExpanded = false;
      if (tour.active && tour.stepId === 'detail-handoff') tour.setStep('chat-fact');
      if (state.route === 'chat') renderImmediate();
      else navigateRoute('chat');
      return;
    }
    if (action.startsWith('chat:pick:')) {
      if (state.route === 'chat' && !appEl.querySelector('.fm-stage-exiting')) await selectChatJob(ws, jobId, control);
      return;
    }
    if (pending.has(ws)) return showToast('当前操作正在处理，请稍后再试。', 'warning');
    const origin = transitionGen;
    const intent = ++chatPickIntent;
    const stillHere = () => !scopeChanging && ws === sandbox.current() && transitionGen === origin && intent === chatPickIntent;
    const original = ws.postings.find(job => job.id === jobId);
    const expected = original?.evaluation?.id ?? null;
    const ready = await protectAction(control, async () => {
      await sandbox.refresh(ws);
      if (!stillHere()) return false;
      let job = ws.postings.find(item => item.id === jobId);
      checkGreetingJob(job, expected);
      if (job.state === 'contacted' || job.state === 'skipped') {
        throw new Error('此岗位已有处理决定，请先在岗位详情明确重新加入待沟通。');
      }
      if (original.state !== 'contact' && job.state !== 'contact') {
        const receipt = await sandbox.setJobState(jobId, { state: 'contact' });
        if (receipt.state !== 'contact' || receipt.excluded) throw new Error('服务端未确认待沟通状态。');
        job = ws.postings.find(item => item.id === jobId);
        if (!stillHere()) return false;
        renderImmediate();
      }
      return isWaitingToContact(job);
    });
    if (ready && ws === sandbox.current() && !scopeChanging && intent === chatPickIntent) {
      await selectChatJob(ws, jobId, control);
    }
    return;
  }

  if (action.startsWith('job:draft-history:') && !sandbox.isTutorial()) {
    const jobId = action.split(':')[2];
    if (state.route !== 'detail' || detailJob(state)?.id !== jobId || appEl.querySelector('.fm-stage-exiting')) return;
    if (pending.has(ws)) return showToast('当前操作正在处理，请稍后再试。', 'warning');
    await protectAction(control, async () => {
      await readChatDraft(ws, jobId);
      if (ws !== sandbox.current() || state.route !== 'detail' || detailJob(state)?.id !== jobId || appEl.querySelector('.fm-stage-exiting')) return;
      ws.openDraftHistory = jobId;
      renderImmediate();
    });
    return;
  }

  if (!sandbox.isTutorial() && action.startsWith('chat:')) {
    await performWorkspaceChat(action, control, ws);
    return;
  }

  if (action.startsWith('chat:toggle-fact:')) {
    const factId = action.slice('chat:toggle-fact:'.length);
    const list = sandbox.toggleFactForChat(factId);
    if (tour.active) {
      if (tour.stepId === 'chat-fact' && list.length > 0) {
        tour.setStep('chat-generate');
      } else if (tour.stepId === 'chat-generate' && list.length === 0) {
        tour.setStep('chat-fact');
      }
    }
    renderImmediate();
    return;
  }

  if (action.startsWith('chat:generate:') || action.startsWith('chat:resume:')) {
    const resume = action.startsWith('chat:resume:') ? action.split(':')[2] : '';
    const jobId = resume ? ws.tasks.find(item => item.id === resume)?.posting : action.split(':')[2];
    if (!jobId) return;
    if (resume && state.route !== 'chat') {
      ws.chatSelectedJobId = jobId;
      navigateRoute('chat');
    }
    await protectAction(control, async () => {
      if (!sandbox.isTutorial() && !resume) {
        const expected = ws.postings.find(job => job.id === jobId)?.evaluation?.id ?? null;
        await sandbox.refresh(ws);
        if (ws !== sandbox.current() || scopeChanging || state.route !== 'chat') return;
        checkGreetingJob(ws.postings.find(job => job.id === jobId), expected);
      }
      const draft = await sandbox.runTask('draft', jobId, task => {
        if (control?.isConnected) control.textContent = draftTaskLabels[task.status] || '生成中';
      }, resume);
      if (!draft || ws !== sandbox.current() || state.route !== 'chat') return;
      delete ws.draftEdits[jobId];
      state.ui.manualDraft = false;
      if (tour.active && ['chat-fact', 'chat-generate'].includes(tour.stepId)) tour.setStep('chat-verify');
      renderImmediate();
      if (!tour.active) showToast('沟通文案已生成，可展开核验引用');
    });
    if (control?.isConnected && state.route === 'chat' && !pending.has(ws)) {
      control.textContent = ws.drafts[jobId] ? '重新生成沟通文案' : '生成沟通文案';
    }
    return;
  }

  if (action.startsWith('chat:copy:')) {
    const draft = sandbox.current().drafts[action.split(':')[2]];
    const text = document.querySelector('#chat-text')?.value ?? draft?.text;
    if (text) {
      try {
        await navigator.clipboard.writeText(text);
        if (ws === sandbox.current() && state.route === 'chat') showToast('已复制到剪贴板');
      } catch {
        if (ws === sandbox.current() && state.route === 'chat') showToast('剪贴板不可用，可选中文字后手动复制。', 'warning');
      }
    }
    return;
  }

  if (action === 'chat:manual') {
    state.ui.manualDraft = true;
    renderImmediate();
    document.querySelector('#chat-text')?.focus();
    return;
  }

  if (action.startsWith('chat:save:')) {
    const [, , jobId] = action.split(':');
    const text = document.querySelector('#chat-text')?.value;
    if (!text?.trim()) return showToast('请输入沟通文案。', 'warning');
    await protectAction(control, async () => {
      await sandbox.saveDraft(jobId, text);
      if (ws !== sandbox.current()) return;
      delete ws.draftEdits[jobId];
      state.ui.manualDraft = false;
      renderImmediate();
      showToast('人工编辑已保存');
    });
    return;
  }

  if (action.startsWith('chat:previous:')) {
    const [, , jobId, draftId] = action.split(':');
    const draft = ws.draftHistory[jobId]?.find(item => item.id === draftId);
    if (draft) {
      ws.drafts[jobId] = draft;
      delete ws.draftEdits[jobId];
      ws.draftCitationExpanded = true;
      renderImmediate();
    }
    return;
  }

  if (action === 'facts:synthetic') {
    await protectAction(control, async () => {
      await sandbox.addSyntheticFact();
      if (ws === sandbox.current()) renderImmediate();
    });
    return;
  }

  if (action.startsWith('board:')) {
    if (action === 'board:clear') ws.boardFilter = {};
    else if (action.startsWith('board:group:')) ws.boardFilter = { ...ws.boardFilter, group: action.slice('board:group:'.length) };
    else if (action === 'board:save') {
      sandbox.savePreferences({ board: ws.boardFilter || {} });
      showToast('已保存为当前工作区默认视图');
    }
    else if (action === 'board:load' && ws.preferences.board) ws.boardFilter = { ...ws.preferences.board };
    else if (action === 'board:forget') {
      sandbox.savePreferences({ board: null });
      showToast('已移除默认视图');
    }
    renderImmediate();
    return;
  }

  if (action === 'chat:toggle-citation') {
    const ws = sandbox.current();
    const job = activeChatJob(state);
    if (!job || pending.has(ws)) return;
    const existing = ws.drafts[job.id];
    const expanded = !ws.draftCitationExpanded;
    if (expanded && existing) {
      const fresh = await protectAction(control, () => sandbox.loadDrafts(job.id, existing.id));
      if (!fresh || ws !== sandbox.current() || state.route !== 'chat') return;
    }
    ws.draftCitationExpanded = expanded;
    if (tour.active) {
      if (ws.draftCitationExpanded && tour.stepId === 'chat-verify') {
        tour.setStep('chat-complete-ready');
      } else if (!ws.draftCitationExpanded && tour.stepId === 'chat-complete-ready') {
        tour.setStep('chat-verify');
      }
    }
    renderImmediate();
    return;
  }

  if (action === 'tour:portfolio-to-finale') {
    if (routeTransitioning || !tour.active || tour.paused || tour.showOverview || tour.showFinale
        || tour.stepId !== 'portfolio-handoff' || state.route !== 'chat' || !sandbox.isTutorial()) return;
    portfolioIntroSeen = true;
    clearToast();
    tour.setStep('finale');
    announce('已打开本轮演练总结');
    renderImmediate();
    return;
  }

  if (action === 'tour:open-finale') {
    const job = activeChatJob(state);
    if (!tour.active || tour.showFinale || tour.showOverview || tour.paused || !job || !ws.drafts[job.id] || !ws.draftCitationExpanded) return;
    clearToast();
    portfolioIntroSeen = false;
    tour.setStep('portfolio-handoff');
    openingArrivePending = true;
    announce('业务演练完成，通过左侧项目作品集可随时查看真实系统与项目成果');
    renderImmediate();
    return;
  }
}

async function performWorkspaceChat(action, control, ws) {
  const [, actionName, target, version] = action.split(':');
  const modelDraft = actionName === 'model-draft';
  const command = modelDraft ? 'generate' : actionName;
  const job = activeChatJob(state);
  if (!job) return;
  const jobId = job.id;
  if (!chatIsCurrent(ws, jobId, control) ||
      (['generate', 'save', 'copy', 'complete', 'previous'].includes(command) && target !== jobId)) return;
  const context = chatWorkspace(ws);
  const editor = chatEditor(ws, jobId);
  const draft = ws.drafts[jobId];
  const current = () => chatIsCurrent(ws, jobId);
  if (pending.has(ws) && (context.busyJob === jobId || !['toggle-fact', 'manual'].includes(command))) {
    return showToast('工作区正在处理另一项操作，请稍后再试。', 'warning');
  }
  if (command === 'toggle-fact') {
    ws.chatSelectedFactIds = ws.facts.filter(f => usableFact(f) && editor.facts.get(f.id) === f.version).map(f => f.id);
    const ids = sandbox.toggleFactForChat(target);
    editor.facts = new Map(ws.facts.filter(f => ids.includes(f.id)).map(f => [f.id, f.version]));
    renderImmediate();
    return;
  }
  if (command === 'manual') {
    editor.manual = true;
    renderImmediate();
    document.querySelector('#chat-text')?.focus();
    return;
  }
  if (command === 'previous') {
    const selected = ws.draftHistory[jobId]?.find(item => item.id === version);
    if (!selected) return;
    if (ws.draftEdits[jobId] != null && !window.confirm('切换历史版本会放弃此岗位尚未保存的编辑。继续？')) return;
    ws.drafts[jobId] = selected;
    delete ws.draftEdits[jobId];
    editor.base = null;
    editor.cited = true;
    renderImmediate();
    return;
  }
  if (command === 'complete') {
    if (!window.confirm('你已经在招聘平台实际联系了这个岗位？确认后，岗位将移出待沟通队列。')) return;
    const queue = ws.postings.filter(isWaitingToContact);
    const position = queue.findIndex(item => item.id === jobId);
    const intent = chatPickIntent;
    const followups = [...queue.slice(position + 1), ...queue.slice(0, position)];
    await protectAction(control, async () => {
      const receipt = await sandbox.setJobState(jobId, { state: 'contacted' });
      if (receipt.state !== 'contacted') throw new Error('服务端未确认已沟通状态。');
      if (ws !== sandbox.current() || state.route !== 'chat' || scopeChanging || routeTransitioning) return;
      if ((ws.chatSelectedJobId === jobId || !ws.chatSelectedJobId) && chatPickIntent === intent) {
        const remaining = ws.postings.filter(isWaitingToContact);
        const next = followups.find(item => remaining.some(row => row.id === item.id)) || remaining[0];
        context.completed = !next;
        ws.chatSelectedJobId = next?.id || '';
        renderImmediate();
        await selectChatJob(ws, next?.id);
      } else {
        renderImmediate();
      }
      showToast('已标为「已沟通」');
    });
    return;
  }

  const text = document.querySelector('#chat-text')?.value;
  if (command === 'save' && !text?.trim()) return showToast('请输入沟通文案。', 'warning');
  if (command === 'copy' && (!text?.trim() || !draft || draft.needs_review)) return;
  if (command === 'generate' && ws.draftEdits[jobId] != null
      && !window.confirm('生成新稿会替换此岗位正在编辑的文案。继续？')) return;
  if (!['save', 'copy', 'generate', 'toggle-citation'].includes(command)) return;
  if (modelDraft && (!editor.facts.size || !confirmModel(ws, 'draft'))) return;
  const modelBinding = modelDraft ? ws.modelConsent.binding : null;
  if (command === 'toggle-citation' && (!draft || editor.cited)) {
    editor.cited = false;
    renderImmediate();
    return;
  }
  context.busyJob = jobId;
  try {
    await protectAction(control, async () => {
      if (command === 'generate') {
        const facts = new Map(editor.facts);
        const expected = job.evaluation?.id;
        await sandbox.refresh(ws);
        if (!current()) {
          if (ws === sandbox.current() && state.route === 'chat') showToast('已切换岗位，本次生成未提交。', 'warning');
          return;
        }
        const freshJob = ws.postings.find(item => item.id === jobId);
        checkGreetingJob(freshJob, expected);
        if (!isWaitingToContact(freshJob)) throw new Error('岗位已移出待沟通队列，请重新选择。');
        if ([...facts].some(([id, factVersion]) =>
          !ws.facts.some(f => f.id === id && usableFact(f) && f.version === factVersion))) {
          editor.facts = new Map([...facts].filter(([id, factVersion]) =>
            ws.facts.some(f => f.id === id && usableFact(f) && f.version === factVersion)));
          renderImmediate();
          throw new Error('经历已修改或撤回，请重新核对后勾选。');
        }
        ws.chatSelectedFactIds = [...facts.keys()];
        if (modelBinding && ws.modelConsent?.binding !== modelBinding) {
          throw new Error('模型设置已更新，请重新核对。');
        }
        // runTask snapshots the chosen facts synchronously before its first await.
        const result = await sandbox.runTask('draft', jobId, task => {
          if (control?.isConnected) control.textContent = draftTaskLabels[task.status] || '生成中';
        }, undefined, false, modelBinding ? { consent: modelBinding } : undefined);
        if (!result || ws !== sandbox.current() || scopeChanging) return;
        if (ws.draftEdits[jobId] === text) {
          delete ws.draftEdits[jobId];
          editor.base = null;
          editor.manual = false;
        }
        editor.cited = false;
        if (current()) {
          renderImmediate();
          showToast('沟通文案已生成，可展开核验引用');
        } else if (state.route === 'chat') {
          const tag = appEl.querySelector('.queue-item[data-act="chat:pick:' + CSS.escape(jobId) + '"] .queue-tag');
          if (tag) tag.textContent = result.needs_review ? '需复核' : '已起草';
        }
        return;
      }
      if (command === 'save') {
        if (editor.base !== null && editor.base !== draftSignature(draft)) {
          if (window.confirm('此稿已有新版本。是否把当前编辑应用到屏幕所示的新版本？')) editor.base = draftSignature(draft);
          else return;
        }
        const saved = await sandbox.saveDraft(jobId, text);
        if (!saved) throw new Error('未能读取已保存的文案，请重进岗位核对。');
        if (ws.draftEdits[jobId] === text) {
          delete ws.draftEdits[jobId];
          editor.base = null;
          editor.manual = false;
        } else if (ws.draftEdits[jobId] != null) {
          editor.base = draftSignature(saved);
        }
        if (current()) {
          renderImmediate();
          showToast('人工编辑已保存');
        }
        return;
      }
      const fresh = await sandbox.loadDrafts(jobId, draft.id);
      if (!current()) return;
      if (!fresh || draftSignature(fresh) !== draftSignature(draft)) {
        renderImmediate();
        throw new Error('稿件版本已更新，请核对当前版本。');
      }
      if (command === 'toggle-citation') {
        editor.cited = true;
        renderImmediate();
        return;
      }
      if (fresh.needs_review) {
        renderImmediate();
        throw new Error('稿件引用需复核，请核对经历并重新生成。');
      }
      try {
        await navigator.clipboard.writeText(text);
        if (current()) showToast(text === fresh.text ? '已复制到剪贴板' : '已复制，修改尚未保存。');
      } catch {
        if (current()) showToast('剪贴板不可用，可选中文字后手动复制。', 'warning');
      }
    });
  } finally {
    context.busyJob = '';
    if (current() && control?.isConnected && command === 'generate') {
      control.textContent = ws.drafts[jobId] ? '重新生成沟通文案' : '生成沟通文案';
    }
  }
}

function checkGreetingJob(job, expected) {
  if (!job || job.excluded) throw new Error('此岗位已排除或不在当前工作区。');
  if (job.state === 'skipped') throw new Error('此岗位已略过，请先在岗位详情明确更改状态。');
  // The store binds only the current workspace, JD snapshot, digest and profile version.
  if (!job.evaluation || job.evaluation.id !== expected) {
    throw new Error('请先按当前岗位原文和画像完成分析，再准备文案。');
  }
}

function stopEvaluationDisplay() {
  if (evaluationRun) {
    clearTimeout(evaluationRun.timer);
    evaluationRun.finishDisplay();
    evaluationRun = null;
  }
  state.ui.pipelineStage = 0;
  state.ui.analysisCadenceDone = false;
  state.ui.analysisPending = false;
  if (tour.stepId === 'analysis-running') tour.setStep('analysis-run');
}

async function runEvaluation(control, ws, job, resume, authorization) {
  const run = { ws, job: job.id, timer: 0, finishDisplay: () => {} };
  const sameJob = () => ws === sandbox.current() && analysisJob(state)?.id === job.id;
  const current = () => evaluationRun === run && sameJob();
  const visible = () => sameJob() && state.route === 'analysis';
  const show = () => {
    if (visible()) syncAnalysisView(appEl, state);
  };
  const director = () => {
    if (visible() && !routeTransitioning) syncDirectorUI();
  };
  const monthlyConfirmed = Boolean(document.querySelector('[name="monthly_confirmed"]')?.checked);
  await protectAction(control, async () => {
    evaluationRun = run;
    state.ui.analysisPending = true;
    state.ui.taskStatus = 'submitting';
    const guided = tour.active && tour.stepId === 'analysis-run';
    const animate = guided || (isFreeMode() && !reducedMotion.matches);
    const display = animate ? new Promise(resolve => {
      // Phase A's display cadence, independent of the server's task status.
      const stepMs = reducedMotion.matches ? 50 : 560;
      run.finishDisplay = resolve;
      const advance = () => {
        if (!current()) return resolve();
        if (state.ui.pipelineStage === 3) {
          state.ui.analysisCadenceDone = true;
          if (!guided) show();
          resolve();
          return;
        }
        state.ui.pipelineStage += 1;
        show();
        run.timer = setTimeout(advance, stepMs);
      };
      advance();
    }) : null;
    if (guided) tour.setStep('analysis-running');
    show();
    director();
    try {
      await sandbox.runTask('evaluation', job.id, task => {
        if (!current() || state.ui.taskStatus === task.status) return;
        state.ui.taskStatus = task.status;
        show();
      }, resume, monthlyConfirmed && !(authorization && ws.publicDemo), authorization);
      if (!current()) return;
      state.ui.taskStatus = 'done';
      state.ui.analysisRecheck = null;
      show();
      await display;
      if (!current()) return;
      if (tour.active && tour.stepId === 'analysis-running') tour.setStep('analysis-receipt');
    } catch (error) {
      if (!current()) return;
      if (!['failed','cancelled','unknown'].includes(state.ui.taskStatus)) state.ui.taskStatus = 'failed';
      throw error;
    } finally {
      if (current()) {
        stopEvaluationDisplay();
        show();
        director();
      }
    }
  }, show);
}

function handleAction(action, control) {
  void perform(action, control).catch(error => showToast(connectionError(error), 'error'));
}

document.addEventListener('click', event => {
  if (retired || leaving) return;
  if (!scopeChanging && state.ui.spaceMenuOpen && !event.target.closest('.fm-space-switcher, .fm-mobile-space-wrap')) {
    state.ui.spaceMenuOpen = false;
    state.ui.spaceMenuOrigin = '';
    renderImmediate();
  }
  if (isFreeMode() && !event.target.closest('.fm-more-menu')) {
    for (const menu of appEl.querySelectorAll('.fm-more-menu[open]')) menu.open = false;
  }
  const portfolioLink = event.target.closest('a[data-portfolio-link]');
  if (portfolioLink) {
    if (portfolioLink.getAttribute('aria-disabled') === 'true'
        || (tour.active && !tour.paused && !tour.showFinale && sandbox.isTutorial())) {
      event.preventDefault();
      return;
    }
    if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      openPortfolioExternal();
      return;
    }
    return;
  }
  const trigger = event.target.closest('[data-act]');
  if (!trigger || trigger.disabled || trigger.getAttribute('aria-disabled') === 'true') return;
  if (trigger.tagName === 'INPUT' && trigger.type === 'checkbox') return;
  event.preventDefault();
  handleAction(trigger.dataset.act, trigger);
});

document.addEventListener('change', event => {
  if (retired || leaving || scopeChanging) return;
  const target = event.target;
  const ws = sandbox.current();
  if (target.matches('input[type="checkbox"][data-act]')) {
    if (pending.has(ws) && (sandbox.isTutorial() || !target.dataset.act.startsWith('chat:toggle-fact:')
        || ws.chatEditors && chatWorkspace(ws).busyJob === activeChatJob(state)?.id)) {
      target.checked = !target.checked;
      if (!sandbox.isTutorial()) showToast('正在处理此岗位，请稍后再改选经历。', 'warning');
      return;
    }
    handleAction(target.dataset.act, target);
  } else if (target.matches('[data-keep], [data-import-include]')) {
    const preview = ws.importPreview;
    if (!preview) return;
    if (isFreeMode() && pending.has(ws)) {
      target.checked = !target.checked;
      return;
    }
    const keep = target.matches('[data-keep]');
    const index = Number(keep ? target.dataset.keep : target.dataset.importInclude);
    const set = keep ? preview.keep : (preview.unselected ??= new Set());
    if (target.checked === keep) set.add(index);
    else set.delete(index);
    if (target.closest('[data-import-review]')) syncImportSelection(appEl, preview);
    else renderImmediate();
  } else if (target.matches('[data-batch-job]')) {
    const bs = getBatchState(ws);
    if (isBatchActive(bs.activeBatch)) { target.checked = !target.checked; return; }
    toggleBatchJob(ws, bs, target.dataset.batchJob, target.checked);
    syncAnalysisView(appEl, state);
  } else if (target.matches('[data-batch-monthly]')) {
    const bs = getBatchState(ws);
    if (isBatchActive(bs.activeBatch)) { target.checked = !target.checked; return; }
    setJobMonthlyConfirm(bs, target.dataset.batchMonthly, target.checked);
    syncAnalysisView(appEl, state);
  } else if (target.matches('[data-batch-reanalyze]')) {
    const bs = getBatchState(ws);
    if (isBatchActive(bs.activeBatch)) { target.checked = !target.checked; return; }
    confirmBatchReanalysis(ws, bs, target.checked);
    syncAnalysisView(appEl, state);
  } else if (target.matches('[data-batch-pay-group]')) {
    const bs = getBatchState(ws);
    if (isBatchActive(bs.activeBatch)) { target.checked = !target.checked; return; }
    confirmBatchMonthly(ws, bs, target.checked);
    syncAnalysisView(appEl, state);
  } else if (target.matches('[data-analysis-job]')) {
    const next = ws.postings.find(job => job.id === target.value && canProcessJob(job));
    if (!next || isBatchActive(getBatchState(ws).activeBatch)) {
      target.value = analysisJob(state)?.id || '';
      return;
    }
    stopEvaluationDisplay();
    ws.selectedJobId = next.id;
    state.ui.taskStatus = '';
    state.ui.analysisPending = false;
    renderImmediate();
    appEl.querySelector('[data-analysis-job]')?.focus({ preventScroll: true });
  } else if (target.matches('[data-board-filter]:not([name="query"])')) {
    ws.boardFilter = { ...ws.boardFilter, [target.name]: target.value };
    ws.boardFiltersOpen = Boolean(target.closest('details'));
    renderImmediate();
  } else if (target.matches('[data-import-file]') && target.files[0]) {
    const file = target.files[0];
    void protectAction(target, async () => {
      if (file.size > 524288) throw new Error('文件超过 512 KiB，请分批导入。');
      const format = file.name.toLowerCase().split('.').at(-1);
      if (!['txt','md','csv','json'].includes(format)) throw new Error('请选择 TXT、MD、CSV 或 JSON。');
      const text = new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
      if (ws !== sandbox.current()) return;
      await sandbox.previewImport(text,format);
      if (ws === sandbox.current()) renderImmediate();
    });
  }
});

document.addEventListener('input', event => {
  if (retired || leaving || scopeChanging || appEl.inert) return;
  const target = event.target;
  if (target.matches('[data-board-filter][name="query"]')) {
    const ws = sandbox.current();
    ws.boardFilter = { ...ws.boardFilter, query: target.value };
    clearTimeout(boardSearchTimer);
    boardSearchTimer = setTimeout(() => {
      if (ws !== sandbox.current() || state.route !== 'workbench' || scopeChanging || !target.isConnected) return;
      const focused = document.activeElement === target;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      renderImmediate();
      if (focused) {
        const search = appEl.querySelector('[data-board-filter][name="query"]');
        search?.focus({ preventScroll: true });
        search?.setSelectionRange(start, end);
      }
    }, 160);
  } else if (target.matches('[data-input="import-text"]')) {
    sandbox.current().importDraft = target.value;
    const parseBtn = document.querySelector('[data-act="import:preview"]');
    if (parseBtn) parseBtn.disabled = !target.value.trim();
  } else if (target.matches('[data-input="draft-text"]')) {
    const ws = sandbox.current();
    const job = activeChatJob(state);
    const draft = ws.drafts[job?.id];
    if (job && (sandbox.isTutorial() || chatIsCurrent(ws, job.id, target))) {
      if (!sandbox.isTutorial()) {
        const editor = chatEditor(ws, job.id);
        if (editor.base === null) editor.base = draftSignature(draft);
        if (target.value === draft?.text) editor.base = null;
      }
      if (target.value === draft?.text) delete ws.draftEdits[job.id];
      else ws.draftEdits[job.id] = target.value;
    }
    const meta = document.querySelector('[data-draft-meta]');
    const save = document.querySelector('[data-act^="chat:save:"]');
    if (save) {
      if (sandbox.isTutorial() && draft) save.style.display = draft.text === target.value ? 'none' : '';
      if (!sandbox.isTutorial()) save.hidden = !target.value.trim() || target.value === draft?.text;
    }
    if (meta) meta.textContent = `${target.value.length} 字 · ${target.value !== (draft?.text ?? '') ? '编辑未保存' : draft && !sandbox.isTutorial() ? '已保存' : '可编辑'}`;
  } else if (target.closest('[data-form="profile"]')) {
    const form = target.closest('[data-form="profile"]');
    const fd = new FormData(form);
    const nextDraft = {
      ...(state.ui.profileDraft || sandbox.current().profile),
      skills: String(fd.get('skills') || ''),
      years: String(fd.get('years') || ''),
      education: String(fd.get('education') || ''),
      min_monthly_yuan: fd.get('min_monthly_yuan') ? Number(fd.get('min_monthly_yuan')) : null,
      dealbreakers: String(fd.get('dealbreakers') || ''),
    };
    for (const key of ['direction', 'city', 'salary', 'career', 'qualifications', 'stance', 'projects']) {
      if (form.elements.namedItem(key)) nextDraft[key] = String(fd.get(key) || '');
    }
    for (const key of ['skills_complete', 'qualifications_complete']) {
      if (form.elements.namedItem(key)) nextDraft[key] = fd.has(key);
    }
    setProfileDraft(nextDraft);
    const status = form.querySelector('[data-profile-save-status]');
    if (!sandbox.isTutorial() && status) status.textContent = '草稿未保存';
  }
});

document.addEventListener('submit', event => {
  if (event.target?.method === 'dialog' || event.target?.closest?.('.portfolio-fallback-dialog')) return;
  if (retired || leaving || scopeChanging || appEl.inert) { event.preventDefault(); return; }
  const form = event.target.closest('[data-form]');
  if (!form) return;
  event.preventDefault();
  const fd = new FormData(form);
  const control = event.submitter;
  const ws = sandbox.current();

  if (form.dataset.form === 'profile') {
    const values = Object.fromEntries(fd);
    values.min_monthly_yuan = values.min_monthly_yuan ? Number(values.min_monthly_yuan) : null;
    for (const field of ['skills_complete','qualifications_complete']) {
      if (form.elements.namedItem(field)) values[field] = fd.has(field);
    }
    const submittedDraft = state.ui.profileDraft;
    void protectAction(control, async () => {
      const firstPersonalSave = isFreeMode() && ws.view === 'personal' && ws.profile.version < 2;
      await sandbox.saveProfile({ ...submittedDraft, ...values, version: ws.profile.version });
      if (firstPersonalSave && ws.profile.version >= 2) ws.showFirstSaveCases = true;
      if (profileDrafts.get(profileDraftKey(ws)) === submittedDraft) setProfileDraft(null, ws);
      if (ws !== sandbox.current()) return;
      state.ui.profileJustFilled = false;
      if (tour.active && ['profile-fill', 'profile-save'].includes(tour.stepId)) tour.setStep('profile-receipt');
      if (state.route === 'profile') renderImmediate();
      if (!tour.active) showToast('求职画像已保存');
    });
  } else if (form.dataset.form === 'fact') {
    const old = ws.facts.find(fact => fact.id === form.dataset.fact);
    const withdrawn = control?.value === 'withdraw';
    const confirmed = fd.has('confirmed');
    void protectAction(control, async () => {
      await sandbox.saveFact({
        id: old?.id || null, version: old?.version || 0, text: String(fd.get('text')),
        confirmed, withdrawn, allow_draft: !withdrawn && confirmed && fd.has('allow_draft'),
      });
      if (ws === sandbox.current()) {
        renderImmediate();
        showToast(withdrawn ? '已撤回，可在旧稿查看引用复核状态' : '经历已保存');
      }
    });
  } else if (form.dataset.form === 'platform') {
    const platform = form.dataset.platform;
    if (!['boss','zl'].includes(platform) || ws.view === 'tutorial') return;
    const platforms = ws.preferences.platforms || {};
    const stage = platforms[platform]?.stage || 0;
    void protectAction(control, async () => {
      sandbox.savePreferences({ platforms: { ...platforms, [platform]: {
        city: String(fd.get('city')).trim(), keywords: String(fd.get('keywords')).trim(),
        stage: control?.value === 'advance' ? Math.min(2,stage+1) : stage,
      } } });
      ws.platformOpen = platform;
      renderImmediate();
    });
  } else if (form.dataset.form === 'favorite-match') {
    const text = String(fd.get('pairs') || '');
    const lines = text.trim().split(/\r?\n/).filter(line => line.trim());
    if (text.length > 12000 || lines.length > 200) return showToast('一次最多核对 200 条名单。', 'warning');
    const pairs = lines.map(line => line.split(/\t|[，,]/).map(field => field.trim()));
    if (!pairs.length || pairs.some(fields => fields.length !== 2 || fields.some(field => !field))) {
      return showToast('每行填写公司与岗位，用制表符或逗号分隔。', 'warning');
    }
    ws.favoriteMatch = { text, pairs };
    renderImmediate();
    appEl.querySelector('[data-form="favorite-exclude"]')?.focus();
  } else if (form.dataset.form === 'favorite-exclude') {
    const ids = [...new Set(fd.getAll('posting'))];
    if (!ids.length) return showToast('请先勾选需要排除的岗位。', 'warning');
    void protectAction(control, async () => {
      let excluded = 0;
      try {
        for (const id of ids) {
          if (ws !== sandbox.current()) return;
          const job = ws.postings.find(item => item.id === id && !item.excluded);
          const pairs = ws.favoriteMatch?.pairs;
          if (!job || (ws.view !== 'complex' && !pairs?.some(([company, title]) => company === job.company && title === job.title))) continue;
          const saved = await sandbox.setJobState(id, { excluded: true });
          if (saved.excluded) excluded++;
        }
      } catch (error) {
        if (ws === sandbox.current() && excluded) {
          renderImmediate();
          showToast(`已排除 ${excluded} 条，剩余岗位请重新核对。`, 'warning');
        }
        throw error;
      }
      if (ws !== sandbox.current()) return;
      ws.favoriteMatch = null;
      renderImmediate();
      showToast(excluded ? `已排除 ${excluded} 个岗位，可在工作台的「已排除」中恢复。` : '没有可排除的匹配项。');
    });
  } else if (form.dataset.form === 'import-repair') {
    const repair = ws.importRepair;
    if (!repair) return;
    const rows = repair.rows.map((row,index) => ({
      ...row, title: fd.get('title-' + index) ?? row.title,
      company: fd.get('company-' + index) ?? row.company, jd: fd.get('jd-' + index) ?? row.jd,
    }));
    void protectAction(control, async () => {
      await sandbox.previewRows(rows, repair.format);
      if (ws === sandbox.current()) renderImmediate();
    });
  }
});

document.addEventListener('keydown', event => {
  if (retired || leaving) return;
  if (event.key === 'Tab' && isFreeMode()) {
    const nav = appEl.querySelector('.mobile-nav');
    if (nav?.getClientRects().length) requestAnimationFrame(() => {
      const focused = document.activeElement;
      if (focused?.closest('#content') && focused.getBoundingClientRect().bottom > nav.getBoundingClientRect().top) {
        focused.scrollIntoView({block:'center', behavior:'instant'});
      }
    });
  }
  // Accessible Enter / Space activation for whole-card evidence triggers
  if (!event.repeat && (event.key === 'Enter' || event.key === ' ') && event.target.matches('[role="button"][data-act]')) {
    event.preventDefault();
    handleAction(event.target.dataset.act, event.target);
    return;
  }
  if (event.key === 'Escape' && isFreeMode()) {
    const openMore = appEl.querySelector('.fm-more-menu[open]');
    if (openMore) {
      event.preventDefault();
      openMore.open = false;
      openMore.querySelector('summary')?.focus({ preventScroll: true });
      return;
    }
  }
  if (!scopeChanging && state.ui.spaceMenuOpen && isFreeMode()) {
    if (event.key === 'Escape') {
      event.preventDefault();
      const origin = state.ui.spaceMenuOrigin;
      state.ui.spaceMenuOpen = false;
      state.ui.spaceMenuOrigin = '';
      renderImmediate();
      appEl.querySelector('[data-act="space:toggle:' + origin + '"]')?.focus({ preventScroll: true });
      return;
    }
    const menu = event.target.closest('.fm-space-menu');
    if (menu && ['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const options = [...menu.querySelectorAll('[role="menuitemradio"]')];
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
        : (options.indexOf(event.target) + (event.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length;
      options[next]?.focus();
      return;
    }
  }
  if (event.key === 'Escape' && tour.active) {
    if (tour.showOverview || tour.showFinale) {
      handleAction('tour:exit');
    } else if (!tour.paused) {
      tour.pause();
      renderImmediate();
    }
  }
});

// Remeasure only after the responsive breakpoint has changed the rendered tabs.
singleColumnDetail.addEventListener('change', syncDirectorUI);
mobileViewport.addEventListener('change', syncDirectorUI);
appEl.addEventListener('toggle', event => {
  if (!event.target.matches('details.more-evidence')) return;
  state.ui.moreEvidenceOpen = event.target.open;
  spotlight.scheduleLayout();
}, true);

window.addEventListener('beforeunload', event => {
  if (!isBatchActive(batchStates.get(sandbox.current())?.activeBatch)) return;
  event.preventDefault();
  event.returnValue = '';
});
window.addEventListener('beforeunload', event => {
  if ([...chatWorkspaces.values()].some(context => Object.values(context.drafts).some(text => text != null))) {
    event.preventDefault();
    event.returnValue = '';
  }
});

window.addEventListener('pagehide', () => {
  const ws = sandbox.current();
  batchController.stopOnLeave(ws, batchStates.get(ws), '已离开分析页，后续岗位尚未提交。');
});

window.addEventListener('popstate', () => {
  if (location.hash !== '#chat' || state.route !== 'chat' || sandbox.isTutorial() || scopeChanging) return;
  const ws = sandbox.current();
  const params = new URLSearchParams(location.search);
  if ((params.get('view') || 'personal') !== sandbox.view) return;
  const requested = params.get('job');
  const job = ws.postings.find(item => item.id === requested && isWaitingToContact(item));
  if (requested && job?.id !== ws.chatSelectedJobId) void selectChatJob(ws, job?.id || activeChatJob(state)?.id);
});

window.addEventListener('hashchange', () => {
  if (retired || leaving) return;
  if (!isFreeMode() || scopeChanging) return;
  const dest = location.hash.slice(1);
  if (dest === 'chat' && !sandbox.isTutorial()) {
    const ws = sandbox.current();
    const requested = new URLSearchParams(location.search).get('job');
    const target = ws.postings.find(job => job.id === requested && isWaitingToContact(job)) || activeChatJob(state);
    if (target || state.route !== 'chat') void selectChatJob(ws, target?.id);
  } else if (routes.has(dest) && dest !== state.route) {
    ++chatPickIntent;
    transitionFreeRoute(dest);
  }
});

// Read-only free-mode motion telemetry for Ego verification
window.__JOBPILOT_FREE_MOTION__ = {
  getState: () => ({
    freeMode: isFreeMode(),
    scope: sandbox.scope,
    view: sandbox.view,
    route: state.route,
    routeTransitioning,
    scopeChanging,
    spaceMenuOpen: Boolean(state.ui.spaceMenuOpen),
  }),
  getEvents: () => freeMotionEvents.map(item => ({ ...item })),
};

// Read-only diagnostic hook for Ego verification of Fix7.3 serial batch orchestration
window.__JOBPILOT_BATCH__ = {
  getState: () => {
    const ws = sandbox.current();
    const bs = getBatchState(ws);
    return {
      view: ws.view,
      workspaceId: ws.api.workspace,
      mode: bs.mode,
      selectedIds: [...bs.selectedIds],
      reanalyzeConfirmed: bs.reanalyzeConfirmed,
      maxConcurrentObserved: bs.maxConcurrentObserved,
      inFlightCount: batchController.inFlightCount,
      recoveredPendingIds: [...(bs.recoveredPendingIds || [])],
      batch: bs.activeBatch ? {
        id: bs.activeBatch.id,
        status: bs.activeBatch.status,
        pauseReason: bs.activeBatch.pauseReason,
        profileVersion: bs.activeBatch.profileVersion,
        summary: summarizeBatch(bs.activeBatch),
        items: bs.activeBatch.items.map(item => ({ ...item })),
      } : null,
      historyLog: bs.historyLog.map(entry => ({ ...entry })),
    };
  },
};

// Read-only diagnostic hook for Ego verification
window.__JOBPILOT_DIRECTOR__ = {
  getState: () => ({
    scope: sandbox.scope,
    view: sandbox.view,
    isTutorial: sandbox.isTutorial(),
    freeMode: isFreeMode(),
    portfolioIntroActive: false,
    portfolioIntroSeen,
    route: state.route,
    tourActive: tour.active,
    tourPaused: tour.paused,
    showOverview: tour.showOverview,
    stepId: tour.stepId,
    showFinale: tour.showFinale,
    runNumber: sandbox.tutorial.runNumber,
    tutorialProfileVersion: sandbox.tutorial.profile.version,
    tutorialPostingsCount: sandbox.tutorial.postings.length,
    personalPostingsCount: sandbox.personal.postings.length,
    personalProfileVersion: sandbox.personal.profile.version,
    activeEvidenceId: sandbox.current().activeEvidenceId,
    evidenceSelections: spotlight.selectionCount,
    spotlightAnimating: Boolean(spotlight.motion),
    routeTransitioning,
    modalDismissing: Boolean((overviewEl && !tour.showOverview) || (finaleEl && !tour.showFinale)),
    overviewMounted: Boolean(overviewEl?.isConnected),
    finaleMounted: Boolean(finaleEl?.isConnected),
    appInert: Boolean(appEl.inert),
  }),
};

async function resumeTutorial() {
  const ws = sandbox.current();
  tour.beginFromOverview();
  tourResetReady = true;
  const primary = ws.postings.filter(item => !isTutorialPracticePosting(item));
  const job = primary.find(item => item.id === ws.selectedJobId) || primary[0];
  let position;
  try { position = JSON.parse(sessionStorage.getItem(tourPositionKey)); } catch {}
  const restored = position?.workspace === ws.api.workspace ? position : null;
  if (job) {
    ws.selectedJobId = job.id;
    ws.chatSelectedJobId = job.id;
    if (job.evaluation?.evidence.some(item => item.id === restored?.evidence)) {
      ws.activeEvidenceId = restored.evidence;
    }
  }
  let step = !job ? (ws.profile.version > 1 ? 'profile-receipt' : 'profile-fill')
    : !job.evaluation ? 'analysis-run'
    : job.state !== 'contact' ? (ws.activeEvidenceId ? 'detail-evidence' : job.evaluation.evidence.length ? 'detail-locate' : 'detail-decide') : 'chat-fact';
  if (job?.evaluation && job.state !== 'contact' && restored?.step === 'workbench-open') step = 'workbench-open';
  if (job?.state === 'contact') {
    const draft = await sandbox.loadDrafts(job.id);
    if (draft) {
      ws.draftCitationExpanded = Boolean(restored?.cited);
      if (restored?.step === 'finale' && ws.draftCitationExpanded && restored?.portfolioIntroSeen) {
        portfolioIntroSeen = true;
        step = 'finale';
      } else if ((restored?.step === 'portfolio-handoff' || restored?.step === 'finale') && ws.draftCitationExpanded) {
        portfolioIntroSeen = false;
        step = 'portfolio-handoff';
      } else {
        step = ws.draftCitationExpanded ? 'chat-complete-ready' : 'chat-verify';
      }
    }
  }
  if (retired || ws !== sandbox.current()) return;
  tour.setStep(step);
  if (restored?.paused && !tour.showFinale) tour.pause();
}

async function initialize() {
  const params = new URLSearchParams(location.search);
  const recovering = params.has('recover');
  if (!recovering && (location.hash === '#qa' || params.get('qa') === '1')) {
    location.replace('/qa-archive.html?qa=1#qa');
    return;
  }
  const view = !recovering && views.includes(params.get('view')) ? params.get('view') : 'personal';
  const route = recovering ? personalExitRoute(params.get('recover')) : location.hash.slice(1);
  const jobId = params.get('job');
  const recoveryAction = params.get('recover') || 'tour:exit';
  const deadline = setTimeout(() => recover(recoveryAction, '连接超时，请重试。'), 6000);
  try {
    await sandbox.refresh(sandbox.personal);
    if (retired) return;
    if (view !== 'personal') await sandbox.enter(view);
    const ws = sandbox.current();
    if (retired) return;
    state.route = routes.has(route) ? route : 'home';
    if (ws.postings.some(job => job.id === jobId)) {
      ws.selectedJobId = jobId;
      ws.chatSelectedJobId = jobId;
    }
    if (view === 'tutorial') {
      await resumeTutorial();
      if (!tour.paused) state.route = tour.currentStep()?.route || 'chat';
    } else if (state.route === 'chat') {
      const job = activeChatJob(state);
      ws.chatSelectedJobId = job?.id || '';
      if (job) await readChatDraft(ws, job.id).catch(error => showChatReadError(ws, error));
      if (jobId && jobId !== job?.id) showToast('原岗位已不在待沟通队列，已更新当前队列。', 'warning');
    } else if (state.route === 'detail' && ws.selectedJobId) {
      await sandbox.loadPosting(ws.selectedJobId);
    }
    if (retired) return;
    if (params.has('recover')) history.replaceState(null, '', location.pathname + location.hash);
    renderImmediate();
    if (params.get('recover') === 'finale:cases') document.querySelector('#experience-picker')?.focus();
    if (params.get('recover') === 'finale:personal') {
      try {
        localStorage.setItem(tourCompletedKey, '1');
        sessionStorage.removeItem(tourPositionKey);
      } catch {}
    }
  } catch (error) {
    if (!retired) recover(recoveryAction, connectionError(error));
  } finally {
    clearTimeout(deadline);
  }
}

void initialize();
