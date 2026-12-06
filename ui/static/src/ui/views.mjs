import { FREE_CASES } from '../data/fixtures.mjs';
import { caseInitialProfile, isTutorialPracticePosting } from '../../experience.mjs';
import { canCommit, importLabels, usableFact } from '../engine/api-store.mjs';
import {
  classifyPostingForBatch,
  eligibleBatchPostings,
  isBatchActive,
  pendingBatchPostings,
  readBatchRecovery,
  summarizeBatch,
} from '../engine/batch-evaluation.mjs';
import { taskLabels, isActiveTask } from '../../api.mjs';
import {
  profileFields, editableFacts, personalDemoTools, importSideTools, importOfflineArchive,
  repairImport, importReceipt, taskHistory,
  filteredJobs, nextBoardJob, boardTools, postingScopeAction, evaluationHistory, draftVersions,
} from './product-tools.mjs';
import { CHAPTERS } from '../engine/tour.mjs';
import { PORTFOLIO_URL } from '../config/portfolio.mjs';
import { dossierEvidenceArt, icon } from './icons.mjs';
import {
  FREE_NAV_ITEMS,
  PUBLIC_CASE_IDS,
  canProcessJob,
  computeCaseNextStep,
  getFreeSpaceMeta,
  isWaitingToContact,
  jobProgress,
  jobProgressLabel,
  needsJobAnalysis,
  needsJobReview,
  reviewReasons,
  renderFreeContextBar,
  renderMobileSpaceBar,
  renderRailSpaceCard,
} from './free-mode.mjs';

export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const STATE_LABELS = {
  new: '未处理',
  contact: '待沟通',
  skipped: '已略过',
  deferred: '先放着',
  reviewed: '已阅读',
  contacted: '已沟通',
};

const CASE_PROFILE_VIEWS = new Set(['manufacture', 'ai', 'complex']);
const CASE_PROFILE_TEXT_FIELDS = ['direction', 'city', 'salary', 'years', 'skills', 'dealbreakers', 'education', 'career', 'projects', 'qualifications'];

function isUntouchedCaseProfile(ws) {
  if (!ws || !CASE_PROFILE_VIEWS.has(ws.view)) return false;
  const p = ws.profile;
  if (!p || p.version !== 1) return false;
  if (p.min_monthly_yuan != null || p.skills_complete || p.qualifications_complete) return false;
  if (p.stance && p.stance !== 'open') return false;
  if (CASE_PROFILE_TEXT_FIELDS.some(k => String(p[k] ?? '').trim() !== '')) return false;
  if ((ws.tasks || []).length > 0) return false;
  return true;
}

function effectiveCaseProfile(ws) {
  if (!isUntouchedCaseProfile(ws)) return ws?.profile || {};
  const preset = caseInitialProfile(ws.view);
  return preset ? { ...ws.profile, ...preset, _presetPending: true } : ws.profile;
}

function stageNumber(id) {
  return String(id).padStart(2, '0');
}

function renderTourRoute(activeAct) {
  return `<ol class="tour-route" aria-label="五阶段体验路线">
    ${CHAPTERS.map(ch => {
      const status = ch.id === activeAct ? 'current' : ch.id < activeAct ? 'done' : 'upcoming';
      return `<li class="tour-route-step is-${status}" ${status === 'current' ? 'aria-current="step"' : ''}>
        <span class="tour-route-num">${stageNumber(ch.id)}</span>
        <div><strong>${ch.label}</strong><small>${ch.module}</small></div>
        ${status === 'done' ? `<span class="tour-route-check" role="img" aria-label="已完成">${icon('check', 14)}</span>` : ''}
      </li>`;
    }).join('')}
  </ol>`;
}

function renderJD(jd) {
  let offset = 0;
  return jd.split('\n').map(line => {
    const start = offset;
    offset += [...line].length + 1;
    const isHeading = line.trim().length > 0 && line.trim().length <= 10 && !/[。，：:]/.test(line);
    if (!line.trim()) return '<div class="jd-spacer"></div>';
    return `<p class="jd-line verbatim${isHeading ? ' jd-heading' : ''}" data-jd-start="${start}">${esc(line)}</p>`;
  }).join('');
}

export function detailJob(state) {
  const ws = state.sandbox.current();
  return ws.postings.find(job => job.id === ws.selectedJobId) || ws.postings[0];
}

export function analysisJob(state) {
  const ws = state.sandbox.current();
  const eligible = state.sandbox.isTutorial() ? ws.postings.filter(job => !job.excluded) : eligibleBatchPostings(ws);
  return eligible.find(job => job.id === ws.selectedJobId) || eligible[0];
}

export function activeChatJob(state) {
  const ws = state.sandbox.current();
  const jobs = ws.postings.filter(isWaitingToContact);
  return jobs.find(job => job.id === ws.chatSelectedJobId) || jobs[0];
}

export function locatableEvidence(job) {
  const items = job?.evaluation?.evidence || [];
  if (!items.length || !job.jd) return [];
  const points = [...job.jd];
  return items.filter(({ start, end, quote }) => Number.isInteger(start) && Number.isInteger(end)
    && start >= 0 && end > start && end <= points.length && points.slice(start, end).join('') === quote);
}

export function syncDetailSelection(root, state) {
  const ws = state.sandbox.current();
  const evidence = locatableEvidence(detailJob(state)).find(item => item.id === ws.activeEvidenceId);
  const body = root.querySelector('.jd-body');
  if (!body) return;
  const previousId = body.dataset.activeEvidenceId || '';
  const nextId = evidence?.id || '';
  if (previousId !== nextId) {
    for (const mark of body.querySelectorAll('.jd-mark')) {
      const line = mark.parentNode;
      mark.replaceWith(document.createTextNode(mark.textContent));
      line.normalize();
    }
    if (evidence) {
      for (const line of body.querySelectorAll('[data-jd-start]')) {
        const start = Number(line.dataset.jdStart);
        const chars = [...line.textContent];
        const from = Math.max(0, evidence.start - start);
        const to = Math.min(chars.length, evidence.end - start);
        if (to <= from) continue;
        const mark = document.createElement('mark');
        mark.className = 'jd-mark';
        mark.dataset.tourId = 'detail-jd-mark';
        mark.dataset.evidenceId = evidence.id;
        mark.dataset.evidenceStart = evidence.start;
        mark.dataset.evidenceEnd = evidence.end;
        mark.textContent = chars.slice(from, to).join('');
        line.replaceChildren(chars.slice(0, from).join(''), mark, chars.slice(to).join(''));
      }
      const label = root.querySelector('[data-jd-location]');
      label.className = 'offset-chip';
      label.textContent = `已定位：${evidence.fieldLabel}`;
    }
    body.dataset.activeEvidenceId = nextId;
  }
  for (const card of root.querySelectorAll('[data-evidence-card]')) {
    const active = card.dataset.evidenceCard === nextId;
    if ((card.getAttribute('aria-pressed') === 'true') === active) continue;
    card.classList.toggle('is-active', active);
    card.setAttribute('aria-pressed', String(active));
    if (active) card.dataset.tourActiveEv = 'true';
    else delete card.dataset.tourActiveEv;
    const pill = card.querySelector('.ev-action-pill');
    pill.classList.toggle('is-active', active);
    pill.lastChild.textContent = active ? ' 已定位' : ' 定位原文';
  }
  const dialogView = state.ui.mobileDetailTab;
  const split = root.querySelector('.detail-split');
  split.classList.toggle('mobile-tab-jd', dialogView === 'jd');
  split.classList.toggle('mobile-tab-analysis', dialogView === 'analysis');
  for (const button of root.querySelectorAll('.mobile-detail-tabs button')) {
    const isJD = button.dataset.act === 'detail:tab:jd';
    const selected = dialogView === (isJD ? 'jd' : 'analysis');
    button.classList.toggle('primary', selected);
    button.classList.toggle('secondary', !selected);
    button.setAttribute('aria-pressed', String(selected));
    if (isJD) button.textContent = evidence ? '岗位原文 · 已定位' : '岗位原文';
  }
}

function renderWorkspaceProgress(ws, activeCase) {
  if (!ws.ready) {
    return `<section class="fm-workspace-progress" aria-label="当前工作区">
      <h2>当前工作区</h2><p role="status">工作区数据暂不可用</p>
    </section>`;
  }
  const jobs = ws.postings.filter(job => !job.excluded);
  const analyzed = jobs.filter(job => job.evaluation).length;
  const waiting = jobs.filter(isWaitingToContact).length;
  const contacted = jobs.filter(job => jobProgress(job) === 'contacted').length;
  const { primaryAction, primaryLabel } = computeCaseNextStep(ws, activeCase);
  const restoring = primaryAction === 'import:restore-case';
  const blocked = restoring && (ws.importDraft || ws.importPreview || ws.importRepair);
  return `<section class="fm-workspace-progress" aria-label="当前工作区">
    <h2>当前工作区</h2>
    <p class="fm-workspace-analysis"><strong>${analyzed} / ${jobs.length}</strong></p>
    <progress aria-label="岗位已分析" value="${analyzed}" max="${jobs.length || 1}"></progress>
    <p class="fm-workspace-meter-label">岗位已分析</p>
    <dl>
      <div><dt>待沟通</dt><dd>${waiting}</dd></div>
      <div><dt>已沟通</dt><dd>${contacted}</dd></div>
    </dl>
    <button type="button" class="btn secondary btn-sm" data-act="${esc(primaryAction)}" ${blocked ? 'disabled aria-describedby="workspace-resume-note"' : ''}>
      ${esc(primaryLabel)} ${icon('right', 14)}
    </button>
    ${blocked ? '<p id="workspace-resume-note">请先处理当前导入内容。</p>' : ''}
    <p class="fm-workspace-import-note">请先处理当前导入内容。</p>
    <p class="fm-workspace-running-note">分析进行中，可在智能分析页查看。</p>
  </section>`;
}

function syncWorkspaceProgress(root, state) {
  const shell = root.querySelector('.app-shell.mode-free');
  if (shell?.dataset.freeSpace !== state.sandbox.view) return;
  const current = shell.querySelector('.fm-workspace-progress');
  if (!current) return;
  const next = document.createElement('template');
  next.innerHTML = renderWorkspaceProgress(state.sandbox.current(), state.sandbox.activeCase());
  const replacement = next.content.firstElementChild;
  if (current.innerHTML === replacement.innerHTML) return;
  const hadFocus = current.contains(document.activeElement);
  current.replaceChildren(...replacement.childNodes);
  if (hadFocus) current.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}

function renderPortfolioRailSlot(locked = false) {
  return `<div class="rail-portfolio-slot">
            <a class="rail-portfolio-link${locked ? ' is-tour-locked' : ''}" href="${esc(PORTFOLIO_URL)}" target="_blank" rel="noopener noreferrer" data-portfolio-link="true" data-portfolio-entry="rail" aria-label="项目作品集：真实系统与项目成果（新标签页打开）" title="项目作品集 · 真实系统与项目成果"${locked ? ' aria-disabled="true" tabindex="-1"' : ''}>
              <span class="rail-portfolio-icon" aria-hidden="true">${icon('portfolio', 17)}</span>
              <span class="rail-portfolio-copy">
                <span class="rail-portfolio-label">项目作品集</span>
                <span class="rail-portfolio-sub">真实系统与项目成果</span>
              </span>
              <span class="rail-portfolio-ext" aria-hidden="true">${icon('external', 13)}</span>
            </a>
          </div>`;
}

export function renderShell(state) {
  const { sandbox, tour, route, ui } = state;
  const ws = sandbox.current();
  const activeCase = sandbox.activeCase();
  const isTutorial = sandbox.isTutorial();
  const isPortfolioHandoff = tour.active && tour.stepId === 'portfolio-handoff';
  const isFreeMode = !isTutorial && (!tour.active || tour.showOverview);

  const tourInActs = tour.active && !tour.showOverview && !tour.showFinale;
  const tourLockedNav = tourInActs && !tour.paused && !isPortfolioHandoff;
  const navLocked = tourLockedNav || isTutorial;
  const railView = isTutorial ? 'personal' : sandbox.view;
  const railWs = isTutorial ? (sandbox.personal || ws) : ws;
  const railActiveCase = isTutorial ? null : activeCase;
  const railContactCount = (railWs?.postings || []).filter(isWaitingToContact).length;
  const spaceMenuOrigin = ui.spaceMenuOrigin || '';
  const railSpace = renderRailSpaceCard(railView, spaceMenuOrigin === 'rail', esc);
  const lockAttrs = navLocked ? ' aria-disabled="true" tabindex="-1"' : '';
  const lockedCls = navLocked ? ' is-tour-locked' : '';

  return `
    <div class="app-shell has-product-navigation has-unified-rail${isFreeMode ? ' mode-free' : ''}${isTutorial ? ' has-tutorial-navigation' : ''}${tourInActs ? ' has-stage-pill' : ''}${tourLockedNav ? ' is-tour-guided' : ''}${isPortfolioHandoff && !tour.paused ? ' is-portfolio-handoff' : ''}" ${isFreeMode ? 'data-free-mode="1"' : ''} data-free-space="${esc(railView)}">
      <aside class="rail" aria-label="主导航">
        <div class="rail-head">
          <button type="button" class="brand${lockedCls}" data-act="nav:home" aria-label="JobPilot AI 首页"${lockAttrs}>
            <span class="brand-mark">${icon('brand', 17)}</span>
            <span class="brand-text">JobPilot <span class="brand-ai">AI</span></span>
          </button>
        </div>
        <div class="fm-rail-space">
          ${railSpace}
        </div>
        <nav class="rail-nav" aria-label="核心模块">
          ${FREE_NAV_ITEMS.map(item => {
            const current = route === item.id || (route === 'detail' && item.id === 'workbench');
            const label = item.id === 'home' && railActiveCase ? item.caseLabel : item.label;
            const badge = item.id === 'chat' && railContactCount > 0 ? railContactCount : 0;
            return `<button type="button" class="rail-link${current ? ' is-current' : ''}${lockedCls}"
              data-act="nav:${item.id}" data-nav-id="${item.id}" ${current ? 'aria-current="page"' : ''}${lockAttrs}>
              <span class="fm-nav-index${item.num ? ' is-numbered' : ''}" aria-hidden="true">${item.num || icon(item.ico, 16)}</span>
              <span class="rail-label">${label}</span>
              ${badge ? `<span class="fm-nav-pill" aria-label="待沟通 ${badge} 条">${badge}</span>` : ''}
            </button>`;
          }).join('')}
        </nav>
        ${renderPortfolioRailSlot(tourLockedNav)}
        ${renderWorkspaceProgress(railWs, railActiveCase)}
        ${railWs.modelConsent ? `<span class="fm-demo-status">${modelModeLabel(railWs)}可选</span>` : `<span class="fm-demo-status" title="分析与文案由本地模拟生成">演示模式<span class="sr">，分析与文案由本地模拟生成</span><span class="fm-demo-status-description" aria-hidden="true">分析与文案由本地模拟生成</span></span>`}
      </aside>

      <div class="workspace-column">
        <header class="mobile-top">
          <button type="button" class="brand${lockedCls}" data-act="nav:home" aria-label="JobPilot AI 首页"${lockAttrs}>
            <span class="brand-mark">${icon('brand', 15)}</span>
            <span class="brand-text">JobPilot <span class="brand-ai">AI</span></span>
          </button>
          ${renderMobileSpaceBar(railView, spaceMenuOrigin === 'mobile', esc)}
        </header>

        <main id="content" class="main-stage route-${route}" tabindex="-1">
          ${!isTutorial ? renderFreeContextBar(sandbox.view, route, esc) : ''}
          ${renderRouteBody(state)}
        </main>
      </div>

      <nav class="mobile-nav" aria-label="移动端导航">
        ${FREE_NAV_ITEMS.map(item => {
          const current = route === item.id || (route === 'detail' && item.id === 'workbench');
          const label = item.id === 'home' && railActiveCase ? item.caseMobileLabel : item.mobileLabel;
          return `<button type="button" class="mobile-nav-item${current ? ' is-current' : ''}${lockedCls}"
            data-act="nav:${item.id}" data-nav-id="${item.id}" aria-label="${item.num ? item.num + ' ' + item.label : label}" ${current ? 'aria-current="page"' : ''}${lockAttrs}>
            ${icon(item.ico, 17)}
            <span>${label}</span>
          </button>`;
        }).join('')}
        <a class="mobile-nav-item mobile-nav-portfolio${tourLockedNav ? ' is-tour-locked' : ''}" href="${esc(PORTFOLIO_URL)}" target="_blank" rel="noopener noreferrer" data-portfolio-link="true" data-portfolio-entry="mobile-nav" aria-label="项目作品集（新标签页打开）" title="项目作品集（新标签页打开）"${tourLockedNav ? ' aria-disabled="true" tabindex="-1"' : ''}>
          ${icon('portfolio', 17)}
          <span>作品集</span>
        </a>
      </nav>
    </div>
  `;
}

function renderRouteBody(state) {
  switch (state.route) {
    case 'profile': return renderProfileView(state);
    case 'discover': return renderDiscoverView(state);
    case 'analysis': return renderAnalysisView(state);
    case 'workbench': return renderWorkbenchView(state);
    case 'detail': return renderDetailView(state);
    case 'chat': return renderChatView(state);
    default: return renderHomeView(state);
  }
}

function renderCaseFocusPanel(ws, activeCase) {
  const view = ws.view;
  const effProfile = effectiveCaseProfile(ws);
  const activeJobs = ws.postings.filter(j => !j.excluded);
  const excludedJobs = ws.postings.filter(j => j.excluded);
  const pendingJobs = activeJobs.filter(needsJobAnalysis);
  const contactJobs = activeJobs.filter(isWaitingToContact);
  const negotiableJobs = activeJobs.filter(j => j.pay?.monthly_lower_yuan == null);
  const analyzedWithEvidence = activeJobs.filter(j => locatableEvidence(j).length > 0);
  const usableFacts = ws.facts.filter(usableFact);
  const abnormalTasks = ws.tasks.filter(t => ['failed', 'unknown', 'queued', 'running', 'saved'].includes(t.status));
  const importDupTotal = ws.imports.reduce((sum, r) => sum + (r.duplicates || 0) + (r.cross || 0), 0);

  if (view === 'manufacture') {
    return `
      <section class="dossier-card fm-case-focus" data-case-focus="manufacture" aria-label="制造业硬门槛批筛重点">
        <div class="fm-case-focus-head">
          <div>
            <span class="fm-case-focus-kicker">场景重点 · 硬门槛批量筛选</span>
            <h2>按排产、物料与 IE 底线批量核对岗位</h2>
            <p class="card-sub">当前求职条件（月薪下限 ${effProfile.min_monthly_yuan ? `${(effProfile.min_monthly_yuan / 1000).toFixed(0)}K` : '未设'} · 底线：${esc(effProfile.dealbreakers || '未设')}）。${pendingJobs.length ? `还有 ${pendingJobs.length} 条待分析，可在批量分析中串行核对。` : activeJobs.length ? '当前在列岗位已完成本轮分析，可在工作台按行动建议筛选。' : '载入本案例示例岗位后，可一键进入批量筛选。'}</p>
          </div>
          <div class="fm-case-focus-actions">
            ${activeJobs.length ? `<button type="button" class="btn primary btn-sm" data-act="analysis:open-batch">${icon('analysis', 14)} 批量分析待筛岗位</button>` : `<button type="button" class="btn secondary btn-sm" data-act="nav:profile">查看案例预置画像</button>`}
            <button type="button" class="btn secondary btn-sm" data-act="import:favorites">预览完整收藏 JD</button>
          </div>
        </div>
        <div class="fm-case-chips">
          <span class="fm-case-chip">待分析 <strong>${pendingJobs.length}</strong></span>
          <span class="fm-case-chip">有原文依据 <strong>${analyzedWithEvidence.length}</strong></span>
          <span class="fm-case-chip">月薪待确认/面议 <strong>${negotiableJobs.length}</strong></span>
          <span class="fm-case-chip">已排除 <strong>${excludedJobs.length}</strong></span>
        </div>
      </section>
    `;
  }

  if (view === 'ai') {
    return `
      <section class="dossier-card fm-case-focus" data-case-focus="ai" aria-label="转型 AI 证据与沟通重点">
        <div class="fm-case-focus-head">
          <div>
            <span class="fm-case-focus-kicker">场景重点 · 能力边界与真实沟通</span>
            <h2>先核对技术深度与原文依据，再引用真实经历起草</h2>
            <p class="card-sub">当前求职条件包含已填技能与底线（月薪下限 ${effProfile.min_monthly_yuan ? `${(effProfile.min_monthly_yuan / 1000).toFixed(0)}K` : '未设'} · 底线：${esc(effProfile.dealbreakers || '未设')}），当前有 ${usableFacts.length} 条已核对示例经历可供沟通草稿勾选，绝不编造未做过的算法训练或架构履历。</p>
          </div>
          <div class="fm-case-focus-actions">
            ${activeJobs.length ? `<button type="button" class="btn primary btn-sm" data-act="analysis:open-batch">${icon('analysis', 14)} 批量核对转型岗位</button>` : `<button type="button" class="btn secondary btn-sm" data-act="nav:profile">核对转型预置画像</button>`}
            <button type="button" class="btn secondary btn-sm" data-act="nav:chat">前往沟通助手（${contactJobs.length}）</button>
          </div>
        </div>
        <div class="fm-case-chips">
          <span class="fm-case-chip">可引用经历 <strong>${usableFacts.length}</strong></span>
          <span class="fm-case-chip">已定位依据岗位 <strong>${analyzedWithEvidence.length}</strong></span>
          <span class="fm-case-chip">待分析 <strong>${pendingJobs.length}</strong></span>
          <span class="fm-case-chip">待沟通 <strong>${contactJobs.length}</strong></span>
        </div>
      </section>
    `;
  }

  if (view === 'complex') {
    const preImportHint = !ws.postings.length;
    return `
      <section class="dossier-card fm-case-focus is-complex" data-case-focus="complex" aria-label="复杂任务异常治理入口">
        <div class="fm-case-focus-head">
          <div>
            <span class="fm-case-focus-kicker">场景重点 · 异常治理与队列恢复</span>
            <h2>跨平台查重、缺字段补全、排除恢复与真实任务对账</h2>
            <p class="card-sub">${preImportHint
              ? `已预置画像（月薪下限 ${effProfile.min_monthly_yuan ? `${(effProfile.min_monthly_yuan / 1000).toFixed(0)}K` : '未设'} · 底线：${esc(effProfile.dealbreakers || '未设')}），当前尚未入库岗位（以下均为真实计数 0；案例预置 12 条初始岗 + 跨平台重复/缺公司/面议演练样本，均须由你触发导入与核验）。`
              : `已入库 ${ws.postings.length} 条岗位（含 ${excludedJobs.length} 条已排除），当前为真实实时态势统计，点击下方入口直接操作。`}</p>
          </div>
        </div>
        <div class="fm-governance-grid">
          <div class="fm-gov-tile">
            <span>导入去重 / 跨平台记录</span>
            <strong>${ws.imports.length} 批${importDupTotal ? ` · 识别 ${importDupTotal} 项` : ''}</strong>
            <button type="button" class="btn secondary btn-sm" data-act="complex:dup-missing">演练跨平台查重与缺字段补全</button>
          </div>
          <div class="fm-gov-tile">
            <span>待分析 / 面议待核岗位</span>
            <strong>${pendingJobs.length} 待分析 · ${negotiableJobs.length} 待核薪资</strong>
            <button type="button" class="btn secondary btn-sm" data-act="${activeJobs.length ? 'analysis:open-batch' : 'nav:discover'}">${activeJobs.length ? '批量分析与中断恢复' : '前往导入页载入岗位'}</button>
          </div>
          <div class="fm-gov-tile">
            <span>轻量名单排除与恢复</span>
            <strong>已排除 ${excludedJobs.length} 条</strong>
            <div class="inline-actions">
              <button type="button" class="btn secondary btn-sm" data-act="complex:favorites">按轻量名单排除</button>
              <button type="button" class="btn subtle btn-sm" data-act="board:open-excluded">排除清单与恢复</button>
            </div>
          </div>
          <div class="fm-gov-tile">
            <span>真实任务状态对账</span>
            <strong>${ws.tasks.length} 条记录${abnormalTasks.length ? ` · ${abnormalTasks.length} 项待核` : ''}</strong>
            <button type="button" class="btn subtle btn-sm" data-act="nav:analysis">查看任务与批次状态</button>
          </div>
        </div>
      </section>
    `;
  }

  return '';
}

function renderHomeView(state) {
  const { sandbox } = state;
  const activeCase = sandbox.activeCase();
  const ws = sandbox.current();

  if (sandbox.isTutorial()) {
    return `
      <div class="page-narrow">
        <header class="page-head"><div><h1 id="home-title">教程工作区</h1></div></header>
        <section class="dossier-card">
          <p>当前使用本地模拟和示例数据。</p>
          <div class="inline-actions">
            <button type="button" class="btn primary" data-act="tour:resume">恢复引导</button>
            <button type="button" class="btn subtle" data-act="tour:exit">退出演练</button>
          </div>
        </section>
      </div>`;
  }

  if (activeCase) {
    const meta = getFreeSpaceMeta(sandbox.view);
    const activeJobs = activeCase.jobs;
    const pendingCount = activeJobs.filter(needsJobAnalysis).length;
    const contactCount = activeJobs.filter(isWaitingToContact).length;
    const nextStep = computeCaseNextStep(ws, activeCase);
    const recentJobs = activeJobs.slice(0, 5);

    return `
      <div class="dossier-home fm-case-overview">
        <header class="fm-overview-head">
          <div>
            <h1>${esc(activeCase.name)}</h1>
            <p class="fm-overview-sub">${meta.persona ? `${esc(meta.persona)} · ` : ''}${esc(meta.summary)}</p>
          </div>
          <button type="button" class="btn subtle btn-sm" data-act="home:global">${icon('back', 15)} 产品首页 · 我的工作区</button>
        </header>

        <section class="fm-next-banner" aria-label="当前建议下一步">
          <div class="fm-next-copy">
            <span class="fm-next-eyebrow">${esc(nextStep.eyebrow)}</span>
            <h2>${esc(nextStep.title)}</h2>
            ${nextStep.description ? `<p>${esc(nextStep.description)}</p>` : ''}
          </div>
          <div class="fm-next-actions">
            <button type="button" class="btn fm-banner-primary" data-act="${nextStep.primaryAction}">
              ${esc(nextStep.primaryLabel)} ${icon('right', 15)}
            </button>
            <button type="button" class="btn fm-banner-ghost" data-act="${nextStep.secondaryAction}">
              ${esc(nextStep.secondaryLabel)}
            </button>
          </div>
        </section>

        <section class="fm-metrics-strip" aria-label="当前案例岗位统计">
          <div class="fm-metric-cell">
            <span>在列岗位</span>
            <strong>${activeJobs.length}</strong>
          </div>
          <div class="fm-metric-cell">
            <span>待分析</span>
            <strong>${pendingCount}</strong>
          </div>
          <div class="fm-metric-cell">
            <span>待沟通</span>
            <strong>${contactCount}</strong>
          </div>
        </section>

        ${ws.caseProfileInitError ? `
          <section class="dossier-card fm-init-alert" role="alert">
            <div>
              <strong>案例初始求职画像未能自动写入</strong>
              <p class="card-sub">${esc(ws.caseProfileInitError)}</p>
            </div>
            <button type="button" class="btn secondary btn-sm" data-act="profile:init-case">重试载入案例资料</button>
          </section>
        ` : ''}

        ${renderCaseFocusPanel(ws, activeCase)}

        <section class="section-block fm-recent-section">
          <header class="section-head">
            <div>
              <h2>最近岗位</h2>
              <p class="hint">${activeJobs.length ? '从工作台继续核对原文与准备沟通。' : '载入本案例预设岗位或粘贴任意 JD 开始体验。'}</p>
            </div>
            <div class="inline-actions">
              ${activeJobs.length ? `<button type="button" class="btn subtle btn-sm" data-act="import:restore-case">补回案例原始岗位</button>` : ''}
              <button type="button" class="btn secondary btn-sm" data-act="nav:workbench">查看全部岗位 ${icon('right', 14)}</button>
            </div>
          </header>

          ${recentJobs.length ? `
            <div class="dossier-card fm-recent-table">
              ${recentJobs.map(j => {
                const action = j.evaluation?.projection.action || 'pending';
                const actionLabel = j.state === 'contact'
                  ? '待沟通'
                  : (j.evaluation?.projection.actionLabel || '待分析');
                const pillTone = j.state === 'contact' ? 'advance' : action;
                return `<button type="button" class="fm-recent-row" data-act="case:open:${j.id}">
                  <div class="fm-recent-main">
                    <strong>${esc(j.title)}</strong>
                    <small>${esc(j.company)} · ${esc(j.city || '城市待确认')}</small>
                  </div>
                  <span class="fm-recent-salary">${esc(j.salary || '薪资待确认')}</span>
                  <span class="advice-pill tone-${pillTone}">${esc(actionLabel)}</span>
                  <span class="fm-recent-link">查看详情 ${icon('right', 13)}</span>
                </button>`;
              }).join('')}
            </div>
          ` : `
            <div class="dossier-card fm-empty-overview">
              <div>
                <h3>尚未载入案例岗位</h3>
                <p class="card-sub">你可以点击上方「载入本案例示例岗位」一键预览并入库，或直接前往导入岗位粘贴自定义原文。</p>
              </div>
              <div class="inline-actions">
                <button type="button" class="btn secondary btn-sm" data-act="nav:discover">手动导入岗位</button>
              </div>
            </div>
          `}
        </section>
      </div>
    `;
  }

  const personalWs = sandbox.personal;
  const personalActive = personalWs.postings.filter(j => !j.excluded);
  const personalPending = personalActive.filter(needsJobAnalysis).length;
  const personalContact = personalActive.filter(isWaitingToContact).length;
  const personalReview = personalActive.filter(needsJobReview).length;
  const personalStep = computeCaseNextStep(personalWs);

  return `
    <div class="dossier-home first-visit">
      <section class="home-hero is-first" aria-labelledby="home-title">
        <div class="hero-content">
          <h1 id="home-title">找工作，心里有数。</h1>
          <p>看清岗位要求，了解自己的匹配度，做好每一次沟通准备。</p>
        </div>
        ${dossierEvidenceArt}
      </section>

      <section class="tour-start" aria-labelledby="tour-start-title">
        <div class="tour-start-copy">
          <h2 id="tour-start-title">第一次使用？体验完整求职流程</h2>
          <p><span class="tour-start-step">设资料</span> · <span class="tour-start-step">导岗位</span> · <span class="tour-start-step">跑分析</span> · <span class="tour-start-step">核原文</span> · <span class="tour-start-step">写文案</span></p>
        </div>
        <button type="button" class="btn primary home-guide-entry" data-act="tour:start" data-tour-id="home-start-tour">
          开始引导体验 ${icon('right', 17)}
        </button>
      </section>

      ${personalWs.postings.length || personalWs.profile.version > 1 ? `
        <section class="personal-status-banner fm-personal-card">
          <div>
            <strong>我的工作区 · ${personalActive.length} 条在列岗位</strong>
            <p>${esc(personalStep.title)} · ${personalPending} 条待分析或更新 · ${personalReview} 条需核对 · ${personalContact} 条待沟通</p>
          </div>
          <div class="inline-actions">
            <button type="button" class="btn secondary btn-sm" data-act="${personalStep.primaryAction}">${esc(personalStep.primaryLabel)} ${icon('right', 14)}</button>
            <button type="button" class="btn subtle btn-sm" data-act="${personalStep.secondaryAction}">${esc(personalStep.secondaryLabel)}</button>
          </div>
        </section>
      ` : `
        <section class="personal-status-banner fm-personal-card is-empty">
          <div>
            <strong>我的工作区 · 个人独立空间</strong>
            <p>尚未录入个人岗位。可先设定求职条件，或直接粘贴真实岗位原文开始分析。</p>
          </div>
          <div class="inline-actions">
            <button type="button" class="btn secondary btn-sm" data-act="nav:profile">01 设定求职资料</button>
            <button type="button" class="btn subtle btn-sm" data-act="nav:discover">02 导入岗位原文</button>
          </div>
        </section>
      `}

      <section id="experience-picker" class="experience-picker" tabindex="-1" aria-labelledby="experience-title">
        <header class="section-head">
          <div>
            <h2 id="experience-title">自由探索场景案例</h2>
            <p class="hint">合成案例，与个人数据分开保存</p>
          </div>
        </header>
        <div class="experience-options fm-public-cases">
          ${PUBLIC_CASE_IDS.map(id => FREE_CASES[id]).map(c => `
            <div class="experience-entry">
              <button type="button" class="experience-option" data-case="${esc(c.id)}" data-act="scope:case:${c.id}">
                <span class="case-icon">${icon(c.icon, 23)}</span>
                <span class="experience-option-body">
                  <strong>${esc(c.name)}</strong>
                  <small>${esc(c.summary)}</small>
                </span>
                <span class="case-open">进入案例 ${icon('chevron', 16)}</span>
              </button>
            </div>
          `).join('')}
        </div>
      </section>
    </div>
  `;
}

function renderProfileView(state) {
  const { sandbox, tour, ui } = state;
  const ws = sandbox.current();
  const p = ws.profile;
  const eff = effectiveCaseProfile(ws);
  const step = tour.currentStep();
  const draft = ui.profileDraft || eff;
  const filled = Boolean(draft.skills || draft.years || draft.education || draft.min_monthly_yuan);
  const savedV2 = p.version >= 2;
  const isTutorial = sandbox.isTutorial();

  const activeCase = sandbox.activeCase();

  return `
    <div class="page-narrow profile-pane${!isTutorial ? ' fm-profile-pane' : ''}">
      <header class="page-head">
        <div>
          <h1>${isTutorial ? '资料与设置' : '求职资料'}</h1>
          <p>${isTutorial ? '教程工作区 · 示例人物周帆' : `${activeCase ? `当前作用于「${esc(activeCase.name)}」案例` : '当前作用于「我的工作区」'}`}</p>
        </div>
        ${isTutorial ? `<span class="version-pill">版本 v${p.version}</span>` : ''}
      </header>

      <section class="dossier-card profile-card" data-tour-id="profile-panel">
        <div class="card-head-row">
          <div>
            <h2>求职偏好与硬性底线</h2>
            <p class="card-sub">分析岗位时按这里保存的条件核对，未填写的技能会标为待确认。</p>
          </div>
          ${isTutorial && !filled ? `
            <button type="button" class="btn primary" data-act="profile:fill-sample" data-tour-id="profile-fill-btn">
              ${icon('spark', 15)} 载入示例求职画像
            </button>
          ` : ''}
        </div>

        <form class="profile-form" data-form="profile" data-tour-id="profile-fields">
          <div class="field-grid">
            <label class="field full-span${ui.profileJustFilled ? ' is-illuminated' : ''}">
              <span>已确认技能</span>
              <input name="skills" value="${esc(draft.skills)}" placeholder="例如：Python、SQL、生产计划">
            </label>

            <label class="field${ui.profileJustFilled ? ' is-illuminated' : ''}">
              <span>经验年限（年）</span>
              <input name="years" ${isTutorial ? 'type="number" min="0" max="40"' : 'maxlength="200"'} value="${esc(draft.years)}" placeholder="例如：3">
            </label>

            <label class="field${ui.profileJustFilled ? ' is-illuminated' : ''}">
              <span>最高学历</span>
              ${isTutorial ? `<select name="education">
                ${['', '大专', '本科', '硕士', '博士'].map(v => `<option value="${v}" ${draft.education === v ? 'selected' : ''}>${v || '未填写'}</option>`).join('')}
              </select>` : `<input name="education" list="fm-education-presets" maxlength="200" value="${esc(draft.education)}" placeholder="选择或输入，如 本科"><datalist id="fm-education-presets"><option value="大专"></option><option value="本科"></option><option value="硕士"></option><option value="博士"></option></datalist>`}
            </label>

            <label class="field${ui.profileJustFilled ? ' is-illuminated' : ''}">
              <span>月薪下限（元/月）</span>
              <input name="min_monthly_yuan" type="number" min="0" step="${isTutorial ? 1000 : 1}" max="1000000" value="${draft.min_monthly_yuan ?? ''}" placeholder="例如：12000">
            </label>

            ${isTutorial ? `
              <label class="field${ui.profileJustFilled ? ' is-illuminated' : ''}">
                <span>出差偏好</span>
                <select name="dealbreakers">
                  <option value="" ${!draft.dealbreakers ? 'selected' : ''}>无硬性限制</option>
                  <option value="不接受高频出差" ${draft.dealbreakers === '不接受高频出差' ? 'selected' : ''}>不接受高频出差</option>
                </select>
              </label>
            ` : profileFields(draft, esc)}
          </div>

          <div class="form-footer-row">
            <button type="submit" class="btn primary" data-tour-id="profile-save-btn">
              ${icon('check', 15)} 保存求职画像
            </button>
            ${!isTutorial && activeCase ? `<button type="button" class="btn secondary" data-act="profile:fill-sample">恢复填入案例参考资料</button>` : ''}
            ${!isTutorial && activeCase && ws.caseProfileInitError ? `<button type="button" class="btn subtle btn-sm" data-act="profile:init-case">重试载入案例资料</button>` : ''}
            <span class="save-hint" data-profile-save-status>${!isTutorial && ui.profileDraft ? '草稿未保存' : savedV2 ? '已保存' : eff._presetPending ? '已预填案例初始画像（可编辑保存，导入或分析时自动写入）' : ''}</span>
            ${!isTutorial && savedV2 && !ui.profileDraft && !ws.showFirstSaveCases ? (ws.postings.some(needsJobAnalysis)
              ? '<button type="button" class="btn subtle btn-sm" data-act="nav:analysis">查看待分析岗位</button>'
              : !ws.postings.some(job => !job.excluded) ? '<button type="button" class="btn subtle btn-sm" data-act="nav:discover">导入岗位</button>' : '') : ''}
          </div>
        </form>

        ${isTutorial && step?.id === 'profile-receipt' ? `
          <div class="receipt-callout" data-tour-id="profile-receipt">
            <div class="receipt-callout-copy">
              <strong>${icon('check', 16)} 求职画像已保存</strong>
              <p>后续分析将对照已填条件核对门槛与薪资。</p>
            </div>
            <button type="button" class="btn primary" data-act="tour:go-import" data-tour-id="profile-next-btn">
              前往导入岗位原文 ${icon('right', 16)}
            </button>
          </div>
        ` : ''}
      </section>

      ${!isTutorial && ws.view === 'personal' && ws.showFirstSaveCases ? `
        <section class="dossier-card fm-profile-next" aria-labelledby="profile-next-title">
          <div class="card-head-row">
            <h2 id="profile-next-title">体验精选案例</h2>
            <button type="button" class="btn subtle btn-sm" data-act="nav:discover">导入我的岗位 ${icon('right', 14)}</button>
          </div>
          <div class="fm-profile-case-grid">
            <button type="button" data-act="scope:case:manufacture">${icon('workbench', 18)} <span>制造业工程师求职</span> ${icon('right', 15)}</button>
            <button type="button" data-act="scope:case:ai">${icon('analysis', 18)} <span>转型 AI 应用岗位</span> ${icon('right', 15)}</button>
          </div>
        </section>` : ''}
      <section class="dossier-card">
        <div class="card-head-row">
          <div>
            <h2>已核对的可引用经历</h2>
            <p class="card-sub">起草沟通文案时仅允许勾选此处条目，避免编造。</p>
          </div>
        </div>
        ${!isTutorial ? editableFacts(ws, esc) : `<ul class="fact-list">
          ${ws.facts.map(f => `
            <li class="fact-row">
              <div class="fact-row-text">
                <span class="verified-chip">${icon('shield', 12)} 已核对</span>
                <span>${esc(f.text)}</span>
              </div>
              <span class="fact-tag">${f.synthetic ? '合成示例' : '个人经历'}</span>
            </li>
          `).join('')}
        </ul>`}
      </section>
      ${!isTutorial ? personalDemoTools(ws) : ''}
    </div>
  `;
}

function modelModeLabel(ws) {
  return ws.modelConsent?.mode === 'simulated_transport' ? '模拟传输' : '实时 AI';
}

function modelReceiptLabel(receipt) {
  const meta = receipt?.metadata;
  if (!['live', 'simulated_transport'].includes(meta?.mode) || !meta.actual_model) return '';
  return (meta.mode === 'live' ? '实时 AI' : '模拟传输 · ¥0') + ' · ' + meta.actual_model;
}

function renderDiscoverView(state) {
  const { sandbox } = state;
  const ws = sandbox.current();
  const activeCase = sandbox.activeCase();
  const isTutorial = sandbox.isTutorial();
  const prev = ws.importPreview;

  if (ws.publicDemo) {
    return `
      <div class="fm-discover-shell">
        <header class="page-head"><div><h1>导入岗位</h1><p>体验使用合成数据，会话一小时后过期。</p></div></header>
        <section class="dossier-card">
          <div class="card-head-row"><h2>固定合成岗位</h2></div>
          <div class="form-footer-row">
            <button type="button" class="btn primary" data-act="import:public-sample">载入库存数据分析示例</button>
          </div>
        </section>
      </div>`;
  }

  if (!isTutorial) {
    const sampleBtnLabel = activeCase ? '填入本案例示例' : '填入示例岗位原文';
    return `
      <div class="fm-discover-shell">
        <header class="page-head">
          <div>
            <h1>导入岗位</h1>
            <p>保留招聘原文，核对解析信息与查重结果后入库。</p>
          </div>
        </header>

        <div class="intake-steps" aria-label="导入步骤">
          <span class="step-pill${!prev ? ' is-active' : ' is-done'}">1. 粘贴或上传原文</span>
          <span class="step-sep">${icon('chevron', 14)}</span>
          <span class="step-pill${prev ? ' is-active' : ''}">2. 核对并入库</span>
        </div>

        ${ws.importRepair ? repairImport(ws.importRepair, esc) : !prev ? `
          <div class="fm-import-grid">
            <section class="dossier-card fm-import-main" data-tour-id="import-editor-card">
              <div class="card-head-row fm-compact-head">
                <div>
                  <h2>粘贴岗位原文</h2>
                  <p class="card-sub">支持招聘平台复制的完整职位描述，原文会完整留档供逐句核对。</p>
                </div>
              </div>

              <textarea
                class="jd-textarea fm-jd-textarea${ws.importDraft ? ' has-text' : ''}"
                name="importText"
                rows="10"
                placeholder="在此粘贴岗位名称、公司、薪资、职责与任职要求…"
                data-input="import-text"
              >${esc(ws.importDraft)}</textarea>

              <div class="form-footer-row">
                <button type="button" class="btn primary" data-act="import:preview" data-tour-id="import-parse-btn" ${!ws.importDraft.trim() ? 'disabled' : ''}>
                  ${icon('discover', 15)} 解析结构与查重
                </button>
                <button type="button" class="btn secondary" data-act="import:fill-sample" data-tour-id="import-fill-btn">
                  ${icon('doc', 15)} ${sampleBtnLabel}
                </button>
                ${ws.importDraft.trim() ? `<span class="save-hint">已载入 ${ws.importDraft.length} 字</span>` : ''}
              </div>
              <p class="fm-inline-note">解析后可以返回修改，确认无误再入库。</p>
            </section>
            ${importSideTools(ws, activeCase, esc)}
          </div>
        ` : (prev.rows.length !== 1 || prev.status === 'cross' || prev.selectionParent || prev.needsRefresh)
          ? importReceipt(prev, esc) : `
          <section class="dossier-card preview-card fm-panel-reveal" data-tour-id="import-preview-card">
            <div class="card-head-row">
              <div>
                <h2>导入确认预览</h2>
                <p class="card-sub">核对解析字段与查重结论后，点击确认入库。</p>
              </div>
              <span class="dedupe-pill ${prev.status === 'new' ? 'is-new' : 'is-dup'}">
                ${esc(importLabels[prev.status])}
              </span>
            </div>

            <div class="parsed-grid">
              <div class="parsed-cell"><span>岗位名称</span><strong>${esc(prev.row.title)}</strong></div>
              <div class="parsed-cell"><span>招聘企业</span><strong>${esc(prev.row.company)}</strong></div>
              <div class="parsed-cell"><span>工作城市</span><strong>${esc(prev.row.city || '未注明')}</strong></div>
              <div class="parsed-cell"><span>解析月薪</span><strong>${esc(prev.row.salaryBounds.label)}</strong></div>
              <div class="parsed-cell"><span>导入来源</span><strong>${esc(prev.row.platformLabel)}${!activeCase && ws.importDraft === sandbox.sampleText() ? '（示例原文）' : ''}</strong></div>
              <div class="parsed-cell"><span>原文校验码</span><strong class="mono">${esc(prev.row.digest.slice(0, 12))}</strong></div>
            </div>

            <details class="raw-jd-disclosure">
              <summary>查看留档原文（${prev.row.jd.length} 字）</summary>
              <pre class="raw-jd-pre">${esc(prev.row.jd)}</pre>
            </details>

            <div class="form-footer-row">
              ${canCommit(prev) ? `
                <button type="button" class="btn primary" data-act="import:commit" data-tour-id="import-commit-btn">
                  确认入库，进入智能分析 ${icon('right', 16)}
                </button>
              ` : `
                <button type="button" class="btn secondary" data-act="nav:analysis">前往智能分析</button>
              `}
              <button type="button" class="btn subtle" data-act="import:back" data-tour-id="import-back-btn">返回修改</button>
            </div>
          </section>
        `}
        ${!prev && !ws.importRepair ? importOfflineArchive(ws, esc) : ''}
      </div>
    `;
  }

  return `
    <div class="page-narrow">
      <header class="page-head">
        <div>
          <h1>发现与导入</h1>
          <p>粘贴招聘原文，确认解析字段与查重结果后入库。</p>
        </div>
      </header>

      <div class="intake-steps" aria-label="导入步骤">
        <span class="step-pill${!prev ? ' is-active' : ' is-done'}">1. 粘贴岗位原文</span>
        <span class="step-sep">${icon('chevron', 14)}</span>
        <span class="step-pill${prev ? ' is-active' : ''}">2. 核对并入库</span>
      </div>

      ${ws.importRepair ? repairImport(ws.importRepair, esc) : !prev ? `
        <section class="dossier-card" data-tour-id="import-editor-card">
          <div class="card-head-row">
            <div>
              <h2>岗位原文</h2>
              <p class="card-sub">原文会完整留档，供后续分析逐句核对。</p>
            </div>
            <button type="button" class="btn ${!ws.importDraft ? 'primary' : 'secondary'}" data-act="import:fill-sample" data-tour-id="import-fill-btn">
              ${icon('doc', 15)} 填入示例岗位原文
            </button>
          </div>

          <textarea
            class="jd-textarea${ws.importDraft ? ' has-text' : ''}"
            name="importText"
            rows="15"
            placeholder="在此粘贴招聘岗位原文，或点击右上角「填入示例岗位原文」…"
            data-input="import-text"
          >${esc(ws.importDraft)}</textarea>

          <div class="form-footer-row">
            <button type="button" class="btn primary" data-act="import:preview" data-tour-id="import-parse-btn" ${!ws.importDraft.trim() ? 'disabled' : ''}>
              ${icon('discover', 15)} 解析结构与查重
            </button>
            ${ws.importDraft.trim() ? `<span class="save-hint">已载入 ${ws.importDraft.length} 字原文</span>` : ''}
          </div>
        </section>
      ` : !isTutorial && (prev.rows.length !== 1 || prev.status === 'cross' || prev.selectionParent || prev.needsRefresh)
        ? importReceipt(prev, esc) : `
        <section class="dossier-card preview-card" data-tour-id="import-preview-card">
          <div class="card-head-row">
            <div>
              <h2>导入确认预览</h2>
            </div>
            <span class="dedupe-pill ${prev.status === 'new' ? 'is-new' : 'is-dup'}">
              ${esc(importLabels[prev.status])}
            </span>
          </div>

          ${prev.rows.filter(row => ['same_record', 'same_jd'].includes(row.status)).length ? `
            <p class="card-sub" role="status">发现 ${prev.rows.filter(row => ['same_record', 'same_jd'].includes(row.status)).length} 条重复岗位，入库时会跳过。</p>` : ''}
          ${prev.rows.some(row => isTutorialPracticePosting(row.row)) ? `<p class="card-sub">同时入库一条工作台练习用的示例岗位。</p>` : ''}

          <div class="parsed-grid">
            <div class="parsed-cell"><span>岗位名称</span><strong>${esc(prev.row.title)}</strong></div>
            <div class="parsed-cell"><span>招聘企业</span><strong>${esc(prev.row.company)}</strong></div>
            <div class="parsed-cell"><span>工作城市</span><strong>${esc(prev.row.city)}</strong></div>
            <div class="parsed-cell"><span>解析月薪</span><strong>${esc(prev.row.salaryBounds.label)}</strong></div>
            <div class="parsed-cell"><span>来源方式</span><strong>${esc(prev.row.platformLabel)}（模拟）</strong></div>
            <div class="parsed-cell"><span>原文校验码</span><strong class="mono">${esc(prev.row.digest.slice(0, 12))}</strong></div>
          </div>

          <details class="raw-jd-disclosure">
            <summary>查看留档原文（${prev.row.jd.length} 字）</summary>
            <pre class="raw-jd-pre">${esc(prev.row.jd)}</pre>
          </details>

          <div class="form-footer-row">
            ${canCommit(prev) ? `
              <button type="button" class="btn primary" data-act="import:commit" data-tour-id="import-commit-btn">
                确认入库，进入智能分析 ${icon('right', 16)}
              </button>
            ` : `
              <button type="button" class="btn secondary" data-act="nav:analysis">前往智能分析</button>
            `}
            <button type="button" class="btn subtle" data-act="import:back" data-tour-id="import-back-btn">返回修改</button>
          </div>
        </section>
      `}
      ${!isTutorial ? importTools(ws, sandbox.activeCase(), esc) : ''}
    </div>
  `;
}

function renderPayConfirmation(job, floor, active, openPay = false, freeMode = false) {
  const pay = job.pay;
  const inference = pay.monthly_inference;
  const raw = pay.raw || job.salary;
  const description = inference ? '原文未写明薪资周期，系统推测这是月薪。'
    : pay.monthly_lower_yuan != null ? '原文已明确月薪。'
    : pay.note || (raw ? '未能从原文确定月薪。' : '');
  if (!raw && !description) return '';
  const control = inference ? `
    <label class="analysis-pay-choice">
      <input type="checkbox" name="monthly_confirmed" aria-describedby="analysis-pay-help" ${active ? 'disabled' : ''}>
      <span>按月薪理解该薪资范围</span>
    </label>
    <p id="analysis-pay-help">勾选后，本次分析会记录你的确认${floor > 0 ? `，并与月薪下限 ${floor.toLocaleString('zh-CN')} 元比较` : '。当前未设月薪下限'}。不勾选时，月薪仅作推测，仍待确认。</p>
  ` : '';
  return `<div class="analysis-pay">
    <p>薪资原文 <strong>${esc(raw || '未披露')}</strong></p>
    <p>${esc(description)}</p>
    ${inference && (freeMode || !(floor > 0)) ? `<details${openPay ? ' open' : ''}><summary>${freeMode ? '确认薪资口径' : '确认薪资周期（可选）'}</summary>${control}</details>` : control}
  </div>`;
}

function renderPayReceipt(result) {
  const pay = result.pay_interpretation;
  if (!pay) return '';
  const label = pay.monthly_basis === 'user_confirmed' ? '已按你确认的月薪口径分析'
    : pay.monthly_inference ? '月薪仍待确认'
    : pay.monthly_lower_yuan != null ? '已按原文注明的月薪分析' : '';
  return label ? `<p class="analysis-pay-receipt">${label}</p>` : '';
}

const BATCH_ITEM_LABELS = {
  queued: '待处理',
  running: '分析中',
  done: '已完成',
  failed: '失败',
  needs_confirm: '月薪待确认',
  stopped: '已停止',
  unknown: '状态未知',
  skipped: '已跳过',
};

function renderBatchAnalysisPanel(state, ws, activeCase, eligibleJobs, pendingJobsCount) {
  const batchState = state.getBatchState ? state.getBatchState(ws) : null;
  const selectedIds = batchState?.selectedIds || new Set();
  const batch = batchState?.activeBatch || null;
  const running = isBatchActive(batch);
  const summary = summarizeBatch(batch);
  const selectedJobs = eligibleJobs.filter(item => selectedIds.has(item.id));
  const selectedAnalyzedCount = selectedJobs.filter(item => Boolean(item.evaluation)).length;
  const itemByJob = new Map((batch?.items || []).map(item => [item.jobId, item]));
  const canStart = !running && selectedJobs.length > 0 && (!selectedAnalyzedCount || Boolean(batchState?.reanalyzeConfirmed));
  const hasResumable = Boolean(batch && !running && (summary.pending + summary.stopped + summary.failed + summary.unknown > 0));
  const allSucceeded = summary.total > 0 && summary.done === summary.total;
  const showBoard = !running && summary.done + summary.needsConfirm > 0;
  const canRetryFailed = !running && summary.failed > 0;
  const labels = [['done', '分析成功'], ['needsConfirm', '待确认'], ['failed', '失败'],
    ['unknown', '状态未知'], ['stopped', '已停止'], ['skipped', '已跳过'],
    ['pending', '待处理'], ['running', '进行中']];
  const completedTotal = summary.done + summary.needsConfirm + summary.failed + summary.skipped;
  const progressPct = summary.total ? Math.round((completedTotal / summary.total) * 100) : 0;
  const recovery = !running ? readBatchRecovery(ws) : { ready: [], older: [], blocked: [], profileChanged: false };
  const recovered = !batch ? recovery.ready : [];
  const older = recovery.older;

  return `
    <div class="analysis-grid-layout fm-batch-layout" data-batch-root data-batch-status="${esc(batch?.status || 'idle')}">
      <section class="dossier-card fm-batch-selector">
        <div class="card-head-row fm-batch-head">
          <div>
            <h2>选择批量分析岗位</h2>
          </div>
          <span class="fm-batch-selected-pill">已选 <strong>${selectedJobs.length}</strong> / ${eligibleJobs.length}</span>
        </div>

        ${recovered.length ? `
          <div class="fm-batch-recovery-bar" role="status">
            <span>刚才批次有 ${recovered.length} 条岗位可继续。</span>
            <button type="button" class="btn secondary btn-sm" data-act="batch:select-recovered">勾选刚才批次剩余项</button>
          </div>
        ` : ''}

        ${older.length ? `
          <div class="fm-batch-recovery-bar" role="status">
            <span>${older.length} 条来自较早批次或旧记录，单独选择。</span>
            <button type="button" class="btn secondary btn-sm" data-act="batch:select-older">勾选较早待处理项</button>
          </div>
        ` : ''}
        ${!batch && (recovery.blocked.length || recovery.profileChanged) ? `
          <div class="fm-batch-recovery-bar" role="status">
            <span>${recovery.profileChanged ? '求职资料已更新，请核对岗位后再分析。' : ''}
              ${recovery.blocked.length ? `另有 ${recovery.blocked.length} 条任务状态待核对。` : ''}</span>
            <button type="button" class="btn secondary btn-sm" data-act="batch:recheck">核对任务状态</button>
          </div>` : ''}

        ${!eligibleJobs.length ? `
          <div class="empty-box">
            <p>${ws.postings.some(job => !job.excluded) ? '当前在列岗位已处理。' : '暂无在列岗位可分析。'}</p>
            <div class="inline-actions">
              ${activeCase ? '<button type="button" class="btn primary" data-act="import:restore-case">载入本案例示例岗位</button>' : ''}
              <button type="button" class="btn ${activeCase ? 'secondary' : 'primary'}" data-act="nav:discover">去导入岗位</button>
            </div>
          </div>
        ` : `
          <div class="fm-batch-toolbar">
            <button type="button" class="btn secondary btn-sm" data-act="batch:select-pending" ${running || !pendingJobsCount ? 'disabled' : ''}>
              全选待分析${pendingJobsCount ? `（${pendingJobsCount}）` : ''}
            </button>
            <button type="button" class="btn subtle btn-sm" data-act="batch:clear" ${running || !selectedJobs.length ? 'disabled' : ''}>
              取消全选
            </button>
          </div>

          <ul class="fm-eval-batch-list" aria-label="批量分析岗位列表">
            ${eligibleJobs.map(item => {
              const kind = classifyPostingForBatch(item);
              const checked = selectedIds.has(item.id);
              const runItem = itemByJob.get(item.id);
              const kindBadge = kind === 'analyzed'
                ? (item.evaluation.projection.actionLabel || '已分析')
                : kind === 'stale' ? '资料已更新 · 待重新分析' : '待分析';
              const kindClass = kind === 'analyzed' ? 'is-done' : kind === 'stale' ? 'is-stale' : 'is-pending';
              const runBadge = runItem ? (
                runItem.status === 'running'
                  ? (taskLabels[runItem.taskStatus] || '分析中')
                  : runItem.status === 'done'
                    ? (runItem.actionLabel || '分析成功')
                    : BATCH_ITEM_LABELS[runItem.status] || runItem.status
              ) : '';
              return `
                <li class="fm-batch-row${checked ? ' is-checked' : ''}${runItem ? ` is-run-${runItem.status}` : ''}" data-batch-row="${item.id}">
                  <div class="fm-batch-row-top">
                    <label class="fm-batch-check">
                      <input type="checkbox" data-batch-job="${item.id}" ${checked ? 'checked' : ''} ${running ? 'disabled' : ''}>
                      <span class="fm-batch-row-main">
                        <strong>${esc(item.title)}</strong>
                        <small>${esc(item.company)} · ${esc(item.city || '城市待确认')} · ${esc(item.salary || '薪资待披露')}</small>
                      </span>
                    </label>
                    <div class="fm-batch-row-tags">
                      ${runItem ? `<span class="fm-batch-run-tag tone-${runItem.status}">${esc(runBadge)}</span>`
                        : `<span class="status-tag ${kindClass}">${esc(kindBadge)}</span>`}
                      ${item.evaluation || item.historicalEvaluation ? `<button type="button" class="btn subtle btn-xs" data-act="job:open:${item.id}">查看详情</button>` : ''}
                    </div>
                  </div>
                  ${runItem?.error ? `<p class="fm-batch-row-note">${esc(runItem.error)}</p>` : ''}
                  ${runItem?.status === 'needs_confirm' ? `<button type="button" class="btn subtle btn-sm" data-act="job:review:${item.id}">确认薪资口径</button>` : ''}
                </li>
              `;
            }).join('')}
          </ul>
        `}
      </section>

      <aside class="dossier-card analysis-side fm-batch-console" data-batch-console>
        <h2>批量分析</h2>

        ${selectedAnalyzedCount > 0 ? `
          <label class="fm-batch-reconfirm">
            <input type="checkbox" data-batch-reanalyze ${batchState?.reanalyzeConfirmed ? 'checked' : ''} ${running ? 'disabled' : ''}>
            <span>重新分析并更新所选 ${selectedAnalyzedCount} 条岗位的结果</span>
          </label>
        ` : ''}

        ${batch ? `
          <div class="fm-batch-progress-card" role="status" aria-live="polite">
            <div class="fm-batch-progress-head">
              <strong>${batch.status === 'running' ? '正在分析…' : batch.status === 'stopping' ? '正在停止后续…' : batch.status === 'paused' ? '已暂停 · 待核对' : batch.status === 'stopped' ? '已停止后续提交' : allSucceeded ? '全部完成' : '本批处理结束'}</strong>
              <span>${completedTotal} / ${summary.total}</span>
            </div>
            <div class="fm-batch-bar"><div class="fm-batch-bar-fill" style="width:${progressPct}%"></div></div>
            <div class="fm-batch-counts">
              ${labels.filter(([key]) => summary[key] || key === 'done' && !running)
                .map(([key, label]) => `<span>${label} <strong>${summary[key]}</strong></span>`).join('')}
            </div>
            ${batch.pauseReason ? `<p class="fm-batch-pause-reason">${esc(batch.pauseReason)}</p>` : ''}
          </div>
        ` : `
          <p class="fm-inline-note">本地模拟。离开此页或切换工作区将停止提交剩余岗位。</p>
        `}
        <div class="fm-batch-controls">
          ${showBoard ? `
            <button type="button" class="btn primary btn-block" data-act="batch:workbench">前往求职工作台 ${icon('right', 16)}</button>
            <button type="button" class="btn subtle btn-sm" data-act="batch:select-jobs">重新选择岗位</button>
          ` : ''}
          ${running ? `
            <button type="button" class="btn secondary btn-block" data-act="batch:stop" ${batch.status === 'stopping' ? 'disabled' : ''}>
              ${batch.status === 'stopping' ? '正在停止后续任务…' : '停止后续任务'}
            </button>
          ` : !batch || selectedJobs.length ? `
            <button type="button" class="btn ${showBoard ? 'secondary' : 'primary'} btn-block" data-act="batch:start" ${canStart ? '' : 'disabled'}>
              ${icon('analysis', 16)} 开始批量分析${selectedJobs.length ? `（${selectedJobs.length} 条）` : ''}
            </button>
          ` : ''}
          ${hasResumable ? `
            <div class="fm-side-secondary-row">
              <button type="button" class="btn secondary btn-sm" data-act="batch:resume">核对并继续</button>
              ${canRetryFailed ? '<button type="button" class="btn subtle btn-sm" data-act="batch:retry-failed">仅重试失败项</button>' : ''}
            </div>
          ` : ''}
          ${batch && !running && !hasResumable && !summary.needsConfirm ? `
            <button type="button" class="btn subtle btn-sm btn-block" data-act="batch:reset">收起结果</button>
          ` : ''}
        </div>

      </aside>
    </div>
  `;
}

function renderAnalysisView(state) {
  const { sandbox, ui } = state;
  const ws = sandbox.current();
  const job = analysisJob(state);
  const isTutorial = sandbox.isTutorial();
  const activeCase = sandbox.activeCase();
  const batchState = !isTutorial && state.getBatchState ? state.getBatchState(ws) : null;
  const analysisMode = !isTutorial && batchState?.mode === 'batch' ? 'batch' : 'single';
  const task = ws.tasks.find(item => item.kind === 'evaluation' && item.posting === job?.id);
  const recheck = ui.analysisRecheck?.ws === ws && ui.analysisRecheck.id === job?.id;
  const status = ui.taskStatus || ((recheck || !isTutorial && !job?.evaluation) && task?.status === 'done' ? '' : task?.status);
  const runnable = !ui.analysisPending;
  const active = !runnable || Boolean(task && isActiveTask(task) && status === task.status);
  const result = job?.evaluation;
  const completed = Boolean(result) && !active && !recheck;
  const taskDone = completed || isTutorial && status === 'done';
  const statusText = status === 'submitting' ? '正在连接…'
    : !isTutorial && ui.analysisPending && status === 'done' ? '分析完成，正在整理展示…'
    : !isTutorial && ui.analysisPending && ui.analysisCadenceDone ? '等待分析结果…'
    : taskLabels[status] || (completed ? '已完成' : '等待启动');
  const evidenceCount = locatableEvidence(job).length;
  const pipelineStage = ui.pipelineStage || 0;

  const effProfile = effectiveCaseProfile(ws);
  const eligibleJobs = eligibleBatchPostings(ws);
  const pendingJobsCount = pendingBatchPostings(ws).length;
  const years = String(effProfile.years ?? '').trim();
  const yearsLabel = !years ? '年限未填' : /年|月/.test(years) ? years : `${years} 年`;
  const floor = effProfile.min_monthly_yuan;
  const floorLabel = floor > 0
    ? '≥' + (floor % 1000 === 0 ? `${floor / 1000}K` : `${floor.toLocaleString('zh-CN')}元`)
    : '薪资下限未设';
  const batchRunning = isBatchActive(batchState?.activeBatch);

  return `
    <div class="page-wide">
      <header class="page-head">
        <div>
          <h1>智能分析</h1>
          <p>${isTutorial ? '安全扫描、条件抽取与规则核对分离执行，每条判断均可回溯原文。' : `按求职条件核对岗位，每条判断均可回看原文。${pendingJobsCount ? `还有 ${pendingJobsCount} 条待分析。` : ''}`}</p>
        </div>
        <button type="button" class="btn secondary" data-act="nav:workbench">前往工作台</button>
      </header>

      ${!isTutorial ? `
        <div class="fm-analysis-mode-bar" role="tablist" aria-label="分析模式切换">
          <button type="button" class="fm-mode-tab${analysisMode === 'single' ? ' is-active' : ''}" role="tab" aria-selected="${analysisMode === 'single'}" data-act="analysis:mode:single" ${batchRunning ? 'disabled' : ''}>单岗分析</button>
          <button type="button" class="fm-mode-tab${analysisMode === 'batch' ? ' is-active' : ''}" role="tab" aria-selected="${analysisMode === 'batch'}" data-act="analysis:mode:batch" ${ui.analysisPending ? 'disabled' : ''}>批量分析${pendingJobsCount ? ` <span class="fm-tab-count">${pendingJobsCount}</span>` : ''}</button>
        </div>
      ` : ''}

      ${analysisMode === 'batch'
        ? renderBatchAnalysisPanel(state, ws, activeCase, eligibleJobs, pendingJobsCount)
        : `<div class="analysis-grid-layout">
        <section class="dossier-card">
          <div class="card-head-row">
            <h2>当前岗位</h2>
            
          </div>

          ${!job ? `
            <div class="empty-box">
              <p>暂无待分析岗位，请先导入岗位原文${activeCase ? '或载入本案例示例岗位' : ''}。</p>
              <div class="inline-actions">
                ${activeCase ? '<button type="button" class="btn primary" data-act="import:restore-case">载入本案例示例岗位</button>' : ''}
                <button type="button" class="btn ${activeCase ? 'secondary' : 'primary'}" data-act="nav:discover">去导入岗位</button>
              </div>
            </div>
          ` : `
            <div class="analysis-target-row is-selected${!isTutorial && eligibleJobs.length > 1 ? ' fm-analysis-job-switch' : ''}">
              <div>
                <div class="target-title-line">
                  <strong>${esc(job.title)}</strong>
                  <span class="status-tag ${taskDone ? 'is-done' : 'is-pending'}">${taskDone ? '已完成' : active ? '分析中' : '待分析'}</span>
                </div>
                <p class="card-sub">${esc(job.company)} · ${esc(job.city)} · ${esc(job.salary)}</p>
              </div>
              ${!isTutorial && eligibleJobs.length > 1 ? `
                <span class="fm-analysis-job-cue" aria-hidden="true">${eligibleJobs.findIndex(item => item.id === job.id) + 1} / ${eligibleJobs.length} ${icon('chevron', 15)}</span>
                <select data-analysis-job aria-label="切换分析岗位（共 ${eligibleJobs.length} 条）">
              ${eligibleJobs.map(item => `<option value="${item.id}" ${item.id === job?.id ? 'selected' : ''}>${item.evaluation ? '[已分析] ' : item.historicalEvaluation ? '[待重评] ' : '[待分析] '}${esc(item.title)} · ${esc(item.company)}</option>`).join('')}
                </select>` : ''}
            </div>
          `}

          <div class="pipeline-box" data-tour-id="analysis-pipeline" data-pipeline-stage="${pipelineStage}" data-task-status="${esc(status || '')}">
            <div class="pipeline-head">
              <h3>${pipelineStage ? '执行步骤 · 流程展示' : '执行步骤'}</h3>
              <span class="muted-meta" role="status">${statusText}</span>
            </div>
            <ol class="pipeline-steps">
              <li class="pipe-step ${completed || pipelineStage > 1 ? 'is-done' : pipelineStage === 1 ? 'is-running' : ''}">
                <span class="pipe-num">${completed ? icon('check', 13) : '01'}</span>
                <div class="pipe-body">
                  <strong>原文安全扫描</strong>
                  <p>排查异常控制指令与隐藏文本，保障分析输入干净。</p>
                </div>
                <span class="pipe-tag">${completed ? '通过' : '规则校验'}</span>
              </li>
              <li class="pipe-step ${completed || pipelineStage > 2 ? 'is-done' : pipelineStage === 2 ? 'is-running' : ''}">
                <span class="pipe-num">${completed ? icon('check', 13) : '02'}</span>
                <div class="pipe-body">
                  <strong>岗位条件抽取</strong>
                  <p>提取技能、年限、薪资和职责。</p>
                </div>
                <span class="pipe-tag">${completed ? evidenceCount + ' 条依据' : '提取条件'}</span>
              </li>
              <li class="pipe-step ${completed ? 'is-done' : pipelineStage === 3 ? 'is-running' : ''}">
                <span class="pipe-num">${completed ? icon('check', 13) : '03'}</span>
                <div class="pipe-body">
                  <strong>求职底线核对与原文定位</strong>
                  <p>${isTutorial ? `对照画像 v${ws.profile.version}` : '按当前求职条件'}核对门槛与月薪，并将每条判断绑定回原句位置。</p>
                </div>
                <span class="pipe-tag">${completed ? '已核对' : '规则核对'}</span>
              </li>
            </ol>
          </div>
        </section>

        <aside class="dossier-card analysis-side" data-analysis-focus data-tour-id="${completed ? 'analysis-result-card' : 'analysis-confirm-card'}">
          ${job && !completed ? `
            <h2 tabindex="-1">分析配置</h2>
            <dl class="kv-list">
              <div><dt>待分析岗位</dt><dd>${esc(job.title)}</dd></div>
              <div><dt>${isTutorial ? '绑定画像' : '当前求职条件'}</dt><dd>${isTutorial ? `v${ws.profile.version} · ` : ''}${esc(effProfile.skills || '技能未填')} · ${esc(yearsLabel)} · ${floorLabel}</dd></div>
              ${isTutorial ? '<div><dt>运行方式</dt><dd><strong>本地模拟</strong></dd></div>' : ''}
            </dl>
            ${!isTutorial || job.pay.monthly_inference ? renderPayConfirmation(job, floor, active, Boolean(recheck && ui.analysisRecheck?.openPay), !isTutorial) : ''}
            <button type="button" class="btn primary btn-block" data-act="analysis:start" data-tour-id="analysis-start-btn" ${runnable ? '' : 'disabled'}>
              ${!runnable ? (status === 'done' ? (isTutorial ? '分析已完成' : '正在整理结果…') : status === 'submitting' ? '正在提交…' : '正在分析…') : active ? '继续查看分析状态' : `${icon('analysis', 16)} 开始单岗分析`}
            </button>
            ${ws.modelConsent && (!ws.publicDemo || ws.publicSampleId === job.id) ? `
              <button type="button" class="btn secondary btn-block" data-act="analysis:model" ${!runnable || active ? 'disabled' : ''}>
                ${modelModeLabel(ws)}分析
              </button>` : ''}
          ` : completed ? `
            <span class="receipt-badge">${icon('check', 13)} 分析已完成</span>
            <h2>结果摘要</h2>
            ${modelReceiptLabel(result.model_receipt) || ws.modelConsent
              ? `<p class="card-sub">${esc(modelReceiptLabel(result.model_receipt) || '本地模拟')}</p>` : ''}
            <div class="verdict-banner">
              <span class="advice-pill tone-${job.evaluation.projection.action}">${esc(job.evaluation.projection.actionLabel)}</span>
              <span class="fit-text">${esc(job.evaluation.projection.fitLabel)}</span>
              <span class="score-pill">${evidenceCount} 条原文依据</span>
            </div>
            <ul class="rule-bars">
              ${job.evaluation.rules.map(r => `
                <li>
                  <div class="rule-bar-head"><span>${esc(r.name)}</span><strong>${r.lower}–${r.upper} / ${r.weight}</strong></div>
                  <div class="rule-bar-track"><div class="rule-bar-fill" style="width:${Math.round((r.upper / r.weight) * 100)}%"></div></div>
                </li>
              `).join('')}
            </ul>
            ${isTutorial ? `<p class="honest-foot">已定位 ${evidenceCount} 条原文依据</p>` : renderPayReceipt(result)}
            ${!isTutorial ? `
              ${!['contacted', 'skipped'].includes(job.state) ? `<button type="button" class="btn primary btn-block" data-act="job:to-chat:${job.id}">${prepareDraftLabel(job)}</button>` : ''}
              <div class="fm-side-secondary-row">
                <button type="button" class="btn secondary btn-sm" data-act="analysis:to-workbench" data-tour-id="analysis-to-board-btn">查看工作台 ${icon('right', 14)}</button>
                <button type="button" class="btn subtle btn-sm" data-act="${job.pay.monthly_inference || ws.modelConsent ? 'analysis:configure' : 'analysis:start'}">重新分析</button>
              </div>
            ` : `
              <button type="button" class="btn primary btn-block" data-act="analysis:to-workbench" data-tour-id="analysis-to-board-btn">
                前往工作台查看详情 ${icon('right', 16)}
              </button>
            `}
          ` : `
            <h2>分析配置</h2>
            <p class="card-sub">导入岗位后即可在这里启动分析。</p>
          `}
        </aside>
      </div>`}
      ${!isTutorial ? `<div data-analysis-history>${taskHistory(ws, esc)}</div>` : ''}
    </div>
  `;
}

export function syncAnalysisView(root, state) {
  const current = root.querySelector('.route-analysis');
  if (!current) return;
  syncWorkspaceProgress(root, state);
  const next = document.createElement('template');
  next.innerHTML = renderAnalysisView(state);
  const update = selector => {
    const before = current.querySelector(selector);
    const after = next.content.querySelector(selector);
    if (before && after && before.innerHTML !== after.innerHTML) before.replaceChildren(...after.childNodes);
  };
  const currentBatch = current.querySelector('[data-batch-root]');
  const nextBatch = next.content.querySelector('[data-batch-root]');
  if (currentBatch || nextBatch) {
    if (currentBatch && nextBatch) {
      currentBatch.dataset.batchStatus = nextBatch.dataset.batchStatus;
      const focus = document.activeElement;
      const attributes = ['data-batch-job', 'data-batch-monthly', 'data-batch-pay-group', 'data-batch-reanalyze', 'data-act'];
      const attr = currentBatch.contains(focus) && attributes.find(name => focus.hasAttribute(name));
      if (currentBatch.innerHTML !== nextBatch.innerHTML) {
        currentBatch.replaceChildren(...nextBatch.childNodes);
        if (attr) currentBatch.querySelector(`[${attr}="${CSS.escape(focus.getAttribute(attr))}"]:not(:disabled)`)?.focus({ preventScroll: true });
        if (attr && focus.dataset.act === 'batch:start' && currentBatch.dataset.batchStatus === 'done') {
          currentBatch.querySelector('[data-act="batch:workbench"]')?.focus();
        }
      }
      update('.page-head p');
      update('.fm-analysis-mode-bar');
      update('[data-analysis-history]');
    } else {
      const currentPage = current.querySelector('.page-wide');
      const nextPage = next.content.querySelector('.page-wide');
      if (currentPage && nextPage) currentPage.replaceChildren(...nextPage.childNodes);
    }
    return;
  }
  const status = current.querySelector('.pipeline-head [role="status"]');
  const nextStatus = next.content.querySelector('.pipeline-head [role="status"]');
  if (status && nextStatus && status.textContent !== nextStatus.textContent) status.textContent = nextStatus.textContent;
  const pipeline = current.querySelector('[data-pipeline-stage]');
  const nextPipeline = next.content.querySelector('[data-pipeline-stage]');
  if (!pipeline || !nextPipeline) return;
  pipeline.dataset.pipelineStage = nextPipeline.dataset.pipelineStage;
  pipeline.dataset.taskStatus = nextPipeline.dataset.taskStatus;
  update('.pipeline-head h3');
  const nextSteps = nextPipeline.querySelectorAll('.pipe-step');
  pipeline.querySelectorAll('.pipe-step').forEach((row, index) => {
    const nextRow = nextSteps[index];
    if (row.className !== nextRow.className) row.className = nextRow.className;
    for (const selector of ['.pipe-num', '.pipe-tag']) {
      const cell = row.querySelector(selector);
      const nextCell = nextRow.querySelector(selector);
      if (cell.innerHTML !== nextCell.innerHTML) cell.replaceChildren(...nextCell.childNodes);
    }
  });
  const tag = current.querySelector('.analysis-target-row .status-tag');
  const nextTag = next.content.querySelector('.analysis-target-row .status-tag');
  if (tag && nextTag) {
    tag.textContent = nextTag.textContent;
    tag.className = nextTag.className;
  }
  const select = current.querySelector('[data-analysis-job]');
  const nextSelect = next.content.querySelector('[data-analysis-job]');
  if (select && nextSelect) {
    select.disabled = Boolean(nextSelect.disabled);
    if (!state.sandbox.isTutorial()) {
      const nextOpts = [...nextSelect.options];
      [...select.options].forEach((opt, i) => {
        if (nextOpts[i] && opt.textContent !== nextOpts[i].textContent) opt.textContent = nextOpts[i].textContent;
      });
    }
  }
  if (!state.sandbox.isTutorial()) {
    update('.page-head p');
    update('.fm-analysis-mode-bar');
  }
  const focus = current.querySelector('[data-analysis-focus]');
  const nextFocus = next.content.querySelector('[data-analysis-focus]');
  const button = focus?.querySelector('[data-act="analysis:start"]');
  const nextButton = nextFocus?.querySelector('[data-act="analysis:start"]');
  if (focus && nextFocus && focus.dataset.tourId === nextFocus.dataset.tourId && button && nextButton) {
    if (button.innerHTML !== nextButton.innerHTML) button.replaceChildren(...nextButton.childNodes);
    button.disabled = nextButton.disabled;
    const model = focus.querySelector('[data-act="analysis:model"]');
    const nextModel = nextFocus.querySelector('[data-act="analysis:model"]');
    if (model && nextModel) model.disabled = nextModel.disabled;
    const pay = focus.querySelector('[name="monthly_confirmed"]');
    const nextPay = nextFocus.querySelector('[name="monthly_confirmed"]');
    if (pay && nextPay) pay.disabled = nextPay.disabled;
  } else if (focus && nextFocus && focus.dataset.tourId !== nextFocus.dataset.tourId) {
    focus.dataset.tourId = nextFocus.dataset.tourId;
    focus.toggleAttribute('data-analysis-reveal', !state.sandbox.isTutorial() && nextFocus.dataset.tourId === 'analysis-result-card');
    focus.replaceChildren(...nextFocus.childNodes);
  }
  update('[data-analysis-history]');
}

function renderWorkbenchView(state) {
  const { sandbox } = state;
  const activeCase = sandbox.activeCase();
  const ws = sandbox.current();
  const isTutorial = sandbox.isTutorial();
  const practice = isTutorial ? ws.postings.find(isTutorialPracticePosting) : null;
  const jobs = isTutorial ? ws.postings.filter(job => job !== practice) : filteredJobs(ws);
  const allActive = ws.postings.filter(j => !j.excluded);
  const allPending = allActive.filter(needsJobAnalysis).length;
  const allContact = allActive.filter(isWaitingToContact).length;
  const allReview = allActive.filter(needsJobReview).length;

  return `
    <div class="page-wide">
      <header class="page-head">
        <div>
          <h1>求职工作台</h1>
          <p>${activeCase ? `${esc(activeCase.name)} · 按行动建议与适合度分流岗位，点开核对原文。` : '按行动建议与适合度分流岗位，点开核对原文。'}</p>
        </div>
        <div class="inline-actions">
          ${!isTutorial && allPending > 0 ? `<button type="button" class="btn primary" data-act="analysis:open-batch" data-workbench-batch>${icon('analysis', 15)} 批量分析（${allPending}）</button>` : ''}
          <button type="button" class="btn secondary" data-act="nav:discover">${icon('plus', 15)} 导入岗位</button>
        </div>
      </header>

      <div class="board-kpi-row">
        ${isTutorial ? `
          <div class="kpi-card"><span>全部岗位</span><strong>${jobs.length}</strong></div>
          <div class="kpi-card is-accent"><span>值得沟通</span><strong>${jobs.filter(j => (j.evaluation?.projection.action || j.action) === 'advance').length}</strong></div>
          <div class="kpi-card"><span>待沟通</span><strong>${allContact}</strong></div>
          <div class="kpi-card"><span>待分析</span><strong>${jobs.filter(j => !j.evaluation).length}</strong></div>
        ` : `
          <button type="button" class="kpi-card fm-kpi-filter" data-act="board:group:active" aria-pressed="${(ws.boardFilter?.group || 'active') === 'active'}"><span>在列岗位</span><strong>${allActive.length}</strong></button>
          <button type="button" class="kpi-card fm-kpi-filter" data-act="board:group:pending" aria-pressed="${(ws.boardFilter?.group || 'active') === 'pending'}"><span>待分析</span><strong>${allPending}</strong></button>
          <button type="button" class="kpi-card fm-kpi-filter" data-act="board:group:review" aria-pressed="${(ws.boardFilter?.group || 'active') === 'review'}"><span>需核对</span><strong>${allReview}</strong></button>
          <button type="button" class="kpi-card fm-kpi-filter" data-act="board:group:contact" aria-pressed="${(ws.boardFilter?.group || 'active') === 'contact'}"><span>待沟通</span><strong>${allContact}</strong></button>
        `}
      </div>

      ${!isTutorial ? boardTools(ws, esc) : ''}
      ${practice ? `<section class="dossier-card fm-tour-practice" data-tour-id="workbench-practice">
        <div>
          <strong>${esc(practice.title)}</strong>
          <p class="card-sub" role="status">${practice.excluded ? '已移出在列岗位，仍可恢复。' : ws.practiceRestored ? '已恢复至在列岗位。' : '这条辅助样例需要夜间轮班，可练习排除与恢复。'}</p>
        </div>
        <button type="button" class="btn secondary btn-sm" data-act="tour:practice:${practice.excluded ? 'restore' : 'exclude'}">
          ${practice.excluded ? '恢复在列' : '排除示例岗位'}
        </button>
      </section>` : ''}
      ${!jobs.length ? `
        <section class="dossier-card empty-box">
          <h2>${ws.postings.length ? '没有符合当前筛选条件的岗位' : '工作台还没有岗位'}</h2>
          <p>${ws.postings.length ? '可以放宽筛选条件，或切换到其他分组查看。' : activeCase ? '可以先载入本案例预设岗位，或手动粘贴一条招聘原文。' : '可以先粘贴一条真实招聘原文，或先设定求职资料。'}</p>
          <div class="inline-actions">
            ${ws.postings.length ? `
              <button type="button" class="btn primary" data-act="board:clear">清除筛选条件</button>
            ` : activeCase ? `
              <button type="button" class="btn primary" data-act="import:restore-case">载入本案例示例岗位</button>
              <button type="button" class="btn secondary" data-act="nav:discover">粘贴岗位原文</button>
            ` : `
              <button type="button" class="btn primary" data-act="nav:discover">粘贴岗位原文</button>
              <button type="button" class="btn secondary" data-act="nav:profile">设定求职资料</button>
            `}
          </div>
        </section>
      ` : `
        <section class="dossier-card table-card">
          <div class="board-table-head">
            <span>岗位与公司</span>
            <span>AI 建议</span>
            <span>适合度 · 原文依据</span>
            <span>月薪</span>
            <span>进度</span>
          </div>
          <div class="board-rows">
            ${jobs.map((j, idx) => {
              const action = j.evaluation?.projection.action || j.action || 'pending';
              const isStale = !j.evaluation && Boolean(j.historicalEvaluation);
              const actionLabel = j.evaluation?.projection.actionLabel || j.actionLabel || (isStale ? '待重评' : '待分析');
              const fitLabel = j.evaluation?.projection.fitLabel || j.fitLabel || (isStale ? '画像已更新' : '待评估');
              const score = j.evaluation ? `${locatableEvidence(j).length} 条依据` : (isStale ? '旧评估已归档' : '—');
              const isGuideTarget = idx === 0 && !activeCase;
              const progress = isTutorial ? j.state : jobProgress(j);
              const rowBtn = `
                <button
                  type="button"
                  class="board-row"
                  data-act="${activeCase ? `case:open:${j.id}` : `job:open:${j.id}`}"
                  ${isGuideTarget ? 'data-tour-id="workbench-guide-row"' : ''}
                >
                  <div class="row-primary">
                    <div class="fm-row-title-line">
                      <strong>${esc(j.title)}</strong>
                      ${j.star ? `<span class="fm-star-tag" title="已收藏">${icon('star', 12)} 收藏</span>` : ''}
                      ${j.excluded ? '<span class="fm-excluded-tag">已排除</span>' : ''}
                      ${isStale && !j.excluded ? '<span class="fm-stale-tag">历史评估失效</span>' : ''}
                    </div>
                    <span>${esc(j.company)} · ${esc(j.city)}</span>
                  </div>
                  <div>
                    <span class="advice-pill tone-${action}">${esc(actionLabel)}</span>
                    ${!isTutorial && needsJobReview(j) && reviewReasons(j)[0] ? `<small class="fm-row-review">${esc(reviewReasons(j)[0])}</small>` : ''}
                  </div>
                  <div class="row-fit"><strong>${esc(fitLabel)}</strong><small>${esc(score)}</small></div>
                  <div class="row-salary">${esc(j.salary)}</div>
                  <div><span class="state-chip state-${progress}">${esc(j.excluded ? '已排除' : isTutorial ? STATE_LABELS[j.state] : jobProgressLabel(j))}</span></div>
                </button>`;
              return !isTutorial && j.excluded
                ? `<div class="fm-excluded-row-wrap">${rowBtn}<button type="button" class="btn secondary btn-xs fm-inline-restore" data-act="job:restore:${j.id}">恢复在列</button></div>`
                : rowBtn;
            }).join('')}
          </div>
        </section>
      `}
    </div>
  `;
}

function renderEvidenceCard(item, activeEvidence, isFeaturedFirst = false) {
  const isActive = activeEvidence?.id === item.id;
  return `
    <article
      class="evidence-card${isActive ? ' is-active' : ''}"
      role="button"
      tabindex="0"
      aria-pressed="${isActive ? 'true' : 'false'}"
      aria-label="定位原文：${esc(item.fieldLabel)}，${esc(item.quote)}"
      data-act="evidence:locate:${item.id}"
      data-evidence-card="${item.id}"
      data-evidence-start="${item.start}"
      data-evidence-end="${item.end}"
      ${isFeaturedFirst ? 'data-tour-id="detail-evidence-featured"' : ''}
      ${isActive ? 'data-tour-active-ev="true"' : ''}
    >
      <div class="ev-top">
        <span class="ev-field">${esc(item.fieldLabel)}</span>
        <span class="ev-meaning">${esc(item.meaningLabel)}</span>
        <span class="ev-action-pill${isActive ? ' is-active' : ''}" ${isFeaturedFirst ? 'data-tour-id="detail-locate-btn"' : ''}>
          ${icon('target', 13)} ${isActive ? '已定位' : '定位原文'}
        </span>
      </div>
      <p class="ev-quote">“${esc(item.quote)}”</p>
      ${item.ruleNote ? `<small class="ev-note">${esc(item.ruleNote)}</small>` : ''}
    </article>
  `;
}

function renderDetailView(state) {
  const { sandbox, ui } = state;
  const ws = sandbox.current();
  const job = detailJob(state);

  if (!job) {
    return `<div class="page-narrow"><div class="dossier-card empty-box"><h2>未找到岗位</h2><button type="button" class="btn primary" data-act="nav:workbench">返回工作台</button></div></div>`;
  }

  const ev = job.evaluation;
  const allEvidence = locatableEvidence(job);
  const activeEvidence = allEvidence.find(e => e.id === ws.activeEvidenceId) || null;
  const featured = allEvidence.filter(e => e.featured);
  const rest = allEvidence.filter(e => !e.featured);
  const readingTab = ui.mobileDetailTab || 'analysis';
  const tutorial = sandbox.isTutorial();
  const progress = tutorial ? job.state : jobProgress(job);
  const next = !tutorial && nextBoardJob(ws, job.id);
  const review = !tutorial ? reviewReasons(job) : [];
  const needsPay = ev?.pay_interpretation?.monthly_inference && ev.pay_interpretation.monthly_basis !== 'user_confirmed';

  return `
    <div class="detail-shell">
      <div class="detail-topbar">
        <button type="button" class="btn subtle" data-act="nav:workbench">${icon('back', 15)} 返回工作台</button>
        <div class="detail-decision-bar" data-tour-id="detail-decision-bar">
          ${!job.excluded ? `
            <button
              type="button"
              class="btn ${job.state === 'contact' ? 'secondary is-checked' : 'primary'}"
              data-act="job:contact:${job.id}"
              data-tour-id="detail-contact-btn"
              ${tutorial ? '' : `aria-pressed="${progress === 'contact'}" title="${progress === 'contact' ? '再次点击回到未决定' : '加入待沟通队列'}"`}
            >
              ${job.state === 'contact' ? `${icon('check', 15)} 已标为待沟通`
                : !sandbox.isTutorial() && ['contacted', 'skipped'].includes(job.state) ? '重新加入待沟通' : '待沟通'}
            </button>
            ${tutorial || progress !== 'contacted' ? `
              <button type="button" class="btn secondary${!tutorial && progress === 'skipped' ? ' is-checked' : ''}" data-act="job:skip:${job.id}"
                ${tutorial ? '' : `aria-pressed="${progress === 'skipped'}" title="${progress === 'skipped' ? '再次点击回到未决定' : '略过岗位'}"`}>
                ${!tutorial && progress === 'skipped' ? `${icon('check', 15)} 已略过` : '略过'}
              </button>` : ''}
            ${sandbox.isTutorial() || !['contacted', 'skipped'].includes(job.state) ? `
              <button
                type="button"
                class="btn ${job.state === 'contact' ? 'primary' : 'secondary'}"
                data-act="job:to-chat:${job.id}"
                data-tour-id="detail-to-chat-btn"
              >
                ${sandbox.isTutorial() ? '准备文案' : prepareDraftLabel(job)} ${icon('right', 14)}
              </button>` : ''}

          ` : `<span class="state-chip state-${job.state}">已排除</span>`}
          ${next ? `<button type="button" class="btn subtle" data-act="job:next:${job.id}">下一条 ${icon('right', 14)}</button>` : ''}
        </div>
      </div>

      ${job.state === 'contact' && !job.excluded ? `
        <div class="detail-inline-receipt">
          ${icon('check', 15)} <strong>已加入待沟通队列</strong> · 可继续核对原文，或点击「准备文案」进入沟通助手。
        </div>
      ` : !tutorial && progress === 'skipped' && !job.excluded ? `
        <div class="detail-inline-receipt">${icon('check', 15)} <strong>已略过此岗位</strong></div>
      ` : ''}

      <header class="detail-header">
        <div>
          ${tutorial ? `<h1>${esc(job.title)}</h1>` : `
            <div class="fm-detail-title-line">
              <h1 tabindex="-1">${esc(job.title)}</h1>
              <button type="button" class="btn subtle btn-sm fm-detail-star" aria-label="${job.star ? '取消收藏' : '收藏岗位'}"
                aria-pressed="${Boolean(job.star)}" data-act="job:star:${job.id}">${icon('star',15)} ${job.star ? '已收藏' : '收藏'}</button>
            </div>`}
          <div class="detail-facts-line">
            <span>${esc(job.company)}</span>
            <strong>${esc(job.salary)}</strong>
            <span>${icon('pin', 14)} ${esc(job.city)}</span>
            ${tutorial && job.star ? `<span class="fm-star-tag">${icon('star', 12)} 已收藏</span>` : ''}
          </div>
        </div>
        <span class="state-chip state-${progress}">${esc(job.excluded ? '已排除' : tutorial ? STATE_LABELS[job.state] : jobProgressLabel(job))}</span>
      </header>

      <div class="mobile-detail-tabs">
        <button type="button" class="btn ${readingTab === 'analysis' ? 'primary' : 'secondary'} btn-sm" data-act="detail:tab:analysis" aria-pressed="${readingTab === 'analysis'}">分析与依据</button>
        <button type="button" class="btn ${readingTab === 'jd' ? 'primary' : 'secondary'} btn-sm" data-act="detail:tab:jd" aria-pressed="${readingTab === 'jd'}">岗位原文${activeEvidence ? ' · 已定位' : ''}</button>
      </div>

      <div class="detail-split mobile-tab-${readingTab}">
        <section class="dossier-card detail-jd-pane" aria-label="岗位原文">
          <div class="pane-head">
            <h3>岗位原文</h3>
            ${activeEvidence
              ? `<span class="offset-chip" data-jd-location>已定位：${esc(activeEvidence.fieldLabel)}</span>`
              : `<span class="muted-meta" data-jd-location>逐字保留 · ${job.jd.length} 字</span>`}
          </div>
          <div class="jd-body">
            ${renderJD(job.jd)}
          </div>
        </section>

        <section class="dossier-card detail-analysis-pane" aria-label="分析结果与原文依据">
          <div class="pane-head">
            <h3>分析与原文依据</h3>
            
          </div>

          <div class="verdict-card" data-tour-protect="verdict">
            <div class="verdict-main">
              <div>
                <span class="verdict-label">${tutorial ? '行动建议' : 'AI 建议'}</span>
                <div class="verdict-row">
                  <span class="advice-pill tone-${ev?.projection.action || job.action || 'pending'}">${esc(ev?.projection.actionLabel || job.actionLabel || '待分析')}</span>
                  <span class="fit-dot">${esc(ev?.projection.fitLabel || job.fitLabel || '待评估')}</span>
                </div>
              </div>
              <div class="verdict-score">
                <span>原文依据</span>
                <strong>${ev ? `${allEvidence.length} 条` : '—'}</strong>
              </div>
            </div>

            ${ev?.projection.matches?.length ? `
              <div class="match-strip">
                <span class="match-label">匹配项</span>
                <div class="match-tags">
                  ${ev.projection.matches.map(m => `<span class="match-tag">${icon('check', 12)} ${esc(m)}</span>`).join('')}
                </div>
              </div>
            ` : ''}

            ${ev?.projection.gaps?.length ? `
              <div class="gap-strip"><strong>硬性差距：</strong>${ev.projection.gaps.map(esc).join('；')}</div>
            ` : ''}
            ${(tutorial ? ev?.projection.unknown?.length : review.length) ? `
              <div class="unknown-strip"><strong>${tutorial ? '待确认' : '需核对'}：</strong>${(tutorial ? ev.projection.unknown : review).map(esc).join('；')}</div>
            ` : ''}
            ${!tutorial && ev && canProcessJob(job) ? `
              <div class="inline-actions fm-detail-ai-actions">
                ${needsPay ? `<button type="button" class="btn secondary btn-sm" data-act="job:review:${job.id}">确认薪资口径</button>` : ''}
                <button type="button" class="btn subtle btn-sm" data-act="job:analyse:${job.id}">重新分析</button>
              </div>` : ''}
          </div>

          ${!sandbox.isTutorial() && !ev && canProcessJob(job) ? `
            <div class="fm-analyse-callout">
              <div>
                <strong>该岗位尚未按当前画像完成分析</strong>
                <p class="card-sub">按当前求职条件重新核对。</p>
              </div>
              <button type="button" class="btn primary" data-act="job:analyse:${job.id}">立即分析此岗位</button>
            </div>
          ` : ''}

          ${allEvidence.length ? `
            <div class="evidence-section" data-tour-id="detail-evidence-section">
              <div class="evidence-head">
                <h4>原文依据</h4>
                <span class="muted-meta">共 ${allEvidence.length} 条 · 点任意卡片定位原文</span>
              </div>
              <div class="evidence-list">
                ${featured.map((item, idx) => renderEvidenceCard(item, activeEvidence, idx === 0)).join('')}
              </div>

              ${rest.length ? `
                <details class="more-evidence" ${ui.moreEvidenceOpen ? 'open' : ''}>
                  <summary>展开其余 ${rest.length} 条原文依据</summary>
                  <div class="evidence-list compact">
                    ${rest.map(item => renderEvidenceCard(item, activeEvidence, false)).join('')}
                  </div>
                </details>
              ` : ''}
            </div>
          ` : ''}
          ${!sandbox.isTutorial() ? evaluationHistory(ws.history[job.id] || [], esc) : ''}
          ${!sandbox.isTutorial() && ['contacted', 'skipped'].includes(job.state) ? `
            <button type="button" class="btn subtle btn-sm" data-act="job:draft-history:${job.id}">查看历史文案</button>
            ${ws.openDraftHistory === job.id ? draftVersions(ws, job, esc, true) || '<p class="card-sub">此岗位暂无历史文案。</p>' : ''}
          ` : ''}
          ${!tutorial ? `<div class="fm-detail-scope">${postingScopeAction(job)}</div>` : ''}
        </section>
      </div>
    </div>
  `;
}

function prepareDraftLabel(job) {
  return job.state === 'contact' ? '准备文案' : '加入待沟通并准备文案';
}

function renderChatView(state) {
  const { sandbox, tour } = state;
  const ws = sandbox.current();
  const queue = ws.postings.filter(isWaitingToContact);
  const activeJob = activeChatJob(state);
  const draft = activeJob ? ws.drafts[activeJob.id] : null;
  const edit = ws.draftEdits[activeJob?.id];
  const text = edit ?? draft?.text ?? '';
  const facts = ws.facts.filter(usableFact);
  const tutorial = sandbox.isTutorial();
  const editor = ws.chatEditors?.get(activeJob?.id);
  const cited = tutorial ? ws.draftCitationExpanded : Boolean(editor?.cited);
  const manual = tutorial ? state.ui.manualDraft : editor?.manual || edit != null;
  const loaded = tutorial || ws.chatLoaded?.has(activeJob?.id);
  const selectedIds = new Set(tutorial ? ws.chatSelectedFactIds
    : facts.filter(f => editor?.facts.get(f.id) === f.version).map(f => f.id));
  const step = tour.currentStep();

  if (!activeJob) {
    const activeCase = sandbox.activeCase();
    const completed = ws.chatQueueCompleted || ws.postings.some(job => !job.excluded && job.state === 'contacted');
    return `
      <div class="page-narrow">
        <header class="page-head">
          <div>
            <h1>沟通助手</h1>
            <p>仅引用已核对的经历与岗位职责生成草稿，人工核验后复制发送。</p>
          </div>
        </header>
        <div class="dossier-card empty-box">
          <h2>${completed ? '待沟通队列已处理完毕' : '暂无待沟通岗位'}</h2>
          ${completed ? '' : '<p>将岗位标为「待沟通」后，可在这里准备文案。</p>'}
          <div class="inline-actions">
            <button type="button" class="btn primary" data-act="nav:workbench">前往工作台</button>
            ${activeCase && !ws.postings.length ? '<button type="button" class="btn secondary" data-act="import:restore-case">载入本案例示例岗位</button>' : '<button type="button" class="btn secondary" data-act="nav:discover">去导入岗位</button>'}
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="page-wide">
      <header class="page-head">
        <div>
          <h1>沟通助手</h1>
          <p>${sandbox.isTutorial() || ws.publicDemo ? '以勾选的示例经历和岗位职责起草。 本地模拟。复制后可手动发送。' : '以勾选的经历和岗位职责起草。复制后由你手动发送。'}</p>
        </div>
      </header>

      <div class="chat-layout">
        <aside class="dossier-card chat-queue" data-tour-protect="chat-queue">
          <div class="pane-head">
            <h3>待沟通</h3>
            <span class="muted-meta">${queue.length} 个岗位</span>
          </div>
          <div class="queue-list">
            ${queue.map(j => `
              <button type="button" class="queue-item${j.id === activeJob.id ? ' is-selected' : ''}" data-act="chat:pick:${j.id}">
                <strong>${esc(j.title)}</strong>
                <span>${esc(j.company)} · ${esc(j.city)}</span>
                <em class="queue-tag">${ws.drafts[j.id]?.needs_review ? '需复核' : ws.drafts[j.id] ? '已起草' : '待起草'}</em>
              </button>
            `).join('')}
            ${!queue.length ? '<p class="card-sub">在工作台标为「待沟通」后，岗位会出现在这里。</p>' : ''}
          </div>
        </aside>

        <section class="dossier-card chat-composer" data-chat-job="${activeJob.id}" data-chat-workspace="${esc(ws.api.workspace)}">
          <div class="composer-head">
            <div>
              <h2>${esc(activeJob.title)}</h2>
              <p class="card-sub">${esc(activeJob.company)} · ${esc(activeJob.salary)} · ${esc(activeJob.city)}</p>
            </div>
          </div>

          ${!loaded ? `
            <p class="card-sub">请读取此岗位的文案后继续。</p>
            <button type="button" class="btn secondary" data-act="chat:pick:${activeJob.id}">读取文案</button>
          ` : `
          ${!tutorial && !activeJob.evaluation ? `
            <div class="inline-actions">
              <span class="card-sub">按当前求职资料完成分析后可生成文案。</span>
              <button type="button" class="btn secondary" data-act="job:analyse:${activeJob.id}">前往智能分析</button>
            </div>
          ` : ''}
          <div class="chat-facts-box" data-tour-id="chat-facts-box">
            <div class="facts-box-head">
              <h3>选择允许引用的经历</h3>
              <span class="selected-count">已选 ${selectedIds.size} / ${facts.length} 条</span>
            </div>
            <p class="facts-box-note">未勾选的经历不会被写入草稿。</p>
            ${!facts.length && !sandbox.isTutorial() ? `
              <div class="fm-empty-facts">
                <p>当前暂无已核对且允许引用的经历，草稿将只基于岗位职责生成。</p>
                <button type="button" class="btn secondary btn-sm" data-act="nav:profile">前往 01 求职资料添加经历</button>
              </div>
            ` : `
            <div class="facts-checklist">
              ${facts.map(f => {
                const checked = selectedIds.has(f.id);
                return `
                  <label class="fact-check-item${checked ? ' is-checked' : ''}">
                    <input type="checkbox" data-act="chat:toggle-fact:${f.id}" ${checked ? 'checked' : ''}>
                    <div class="fact-check-body">
                      <span class="fact-check-text">${esc(f.text)}</span>
                      <span class="fact-check-meta">
                        <span class="verified-chip">${icon('shield', 11)} 已核对</span>
                      </span>
                    </div>
                  </label>
                `;
              }).join('')}
            </div>
            `}
          </div>

          <div class="chat-actions-bar" data-tour-id="chat-actions-bar">
            <button
              type="button"
              class="btn primary"
              data-act="chat:generate:${activeJob.id}"
              data-tour-id="chat-generate-btn"
              ${(tutorial ? selectedIds.size === 0 : !activeJob.evaluation) ? 'disabled' : ''}
            >
              ${icon('spark', 15)} ${draft ? '重新生成沟通文案' : '生成沟通文案'}
            </button>
            ${ws.modelConsent && !ws.publicDemo ? `<button type="button" class="btn secondary"
              data-act="chat:model-draft:${activeJob.id}" ${selectedIds.size && activeJob.evaluation ? '' : 'disabled'}>
                ${modelModeLabel(ws)}起草
              </button>` : ''}
            ${draft ? `<button type="button" class="btn secondary" ${!tutorial && draft.needs_review ? 'disabled' : ''} data-act="chat:copy:${activeJob.id}">${icon('copy', 15)} 复制文案</button>
              ${tutorial ? `<button type="button" class="btn secondary" data-act="chat:save:${activeJob.id}" ${edit == null ? 'style="display:none"' : ''}>保存人工编辑</button>` : ''}` : ''}
            ${!draft && !sandbox.isTutorial() ? '<button type="button" class="btn secondary" data-act="chat:manual">手写文案</button>' : ''}
            ${!tutorial ? `<button type="button" class="btn secondary" data-act="chat:complete:${activeJob.id}">已发送，标为已沟通</button>` : ''}
            ${sandbox.isTutorial() && selectedIds.size === 0 ? `<span class="save-hint">请先勾选至少 1 条经历</span>` : ''}
          </div>

          <div class="chat-draft-stage${draft ? ' has-draft' : ''}" data-tour-id="chat-draft-stage">
            <div class="draft-editor-box${draft ? ' has-draft' : ''}">
              <div class="draft-editor-head">
                <span>首轮沟通草稿${draft && (ws.publicDemo || ws.modelConsent)
                  ? ' · ' + esc(draft.edited ? '人工编辑' : modelReceiptLabel(draft.provenance?.model_receipt) || '本地模拟') : ''}</span>
                ${!tutorial && (draft || manual) ? `<button type="button" class="btn secondary btn-sm fm-draft-save" data-act="chat:save:${activeJob.id}" ${edit != null && text.trim() ? '' : 'hidden'}>保存修改</button>` : ''}
                ${draft || !tutorial && manual ? `<span class="muted-meta" data-draft-meta>${text.length} 字 · ${edit != null ? '编辑未保存' : draft && !tutorial ? '已保存' : '可编辑'}</span>` : `<span class="muted-meta">等待生成</span>`}
              </div>
              ${draft ? `
                <textarea id="chat-text" class="draft-textarea" rows="5" data-input="draft-text">${esc(text)}</textarea>
              ` : manual ? `
                <textarea id="chat-text" class="draft-textarea" rows="5" data-input="draft-text">${esc(text)}</textarea>
              ` : `
                <div class="draft-placeholder">勾选上方经历并点击「生成沟通文案」，将结合岗位职责生成自然可核验的沟通草稿。</div>
              `}
            </div>

            ${draft ? `
              <div class="chat-cited-box${cited ? ' is-open' : ''}" data-tour-id="chat-cited-box">
                <div class="cited-head">
                  <div>
                    <strong>${icon('shield', 15)} 本稿引用核验 · ${draft.cited.length} 条经历${draft.jdAnchor ? ' + 1 处岗位职责' : ''}${draft.needs_review ? ' · 需复核' : ''}</strong>
                  </div>
                  <button
                    type="button"
                    class="btn ${cited ? 'secondary' : 'primary'} btn-sm"
                    data-act="chat:toggle-citation"
                    data-tour-id="chat-cite-btn"
                  >
                    ${cited ? '收起核验' : '核验本稿引用'}
                  </button>
                </div>

                ${cited ? `
                  <div class="cited-detail">
                    ${edit != null ? '<p class="muted-meta">下方记录来自已保存版本。</p>' : ''}
                    ${draft.jdAnchor ? `<div class="cited-group">
                      <span class="cited-label">对应岗位职责原句</span>
                      <p class="cited-quote" data-anchor-start="${draft.jdAnchor.start}" data-anchor-end="${draft.jdAnchor.end}">“${esc(draft.jdAnchor.excerpt)}”</p>
                    </div>` : ''}
                    <div class="cited-group">
                      <span class="cited-label">已引用的${sandbox.isTutorial() ? '示例' : ''}经历</span>
                      <ul class="cited-facts">
                        ${draft.cited.map(c => `<li><span class="verified-chip">${icon('check', 11)} ${draft.needs_review ? '引用快照 · 待复核' : '已核对'}</span> ${esc(c.text)}</li>`).join('')}
                      </ul>
                    </div>
                    <div class="cited-proof-bar">
                      <span>${icon('check', 14)} 引用来源</span>
                      ${step?.id === 'chat-complete-ready' || sandbox.isTutorial() ? `
                        <button type="button" class="btn primary" data-act="tour:open-finale" data-tour-id="chat-finale-btn">
                          查看本轮演练总结 ${icon('right', 16)}
                        </button>
                      ` : ''}
                    </div>
                  </div>
                ` : ''}
              </div>
            ` : ''}
          </div>
          ${!tutorial ? draftVersions(ws, activeJob, esc) : ''}`}
        </section>
      </div>
    </div>
  `;
}

export function renderOpeningOverview(canResume = false) {
  return `
    <div class="overview-backdrop" role="dialog" aria-modal="true" aria-labelledby="overview-title">
      <div class="overview-sheet">
        <header class="overview-hero">
          <div class="paper-masthead">
            <span class="paper-brand"><span class="brand-mark">${icon('brand', 15)}</span> JobPilot AI</span>
            <button type="button" class="overview-close" data-act="tour:exit" data-tour-id="overview-close-btn" aria-label="关闭流程概览">
              ${icon('close', 18)}
            </button>
          </div>
          <h2 id="overview-title"><span>从看懂岗位，</span><wbr><span>到准备好沟通。</span></h2>
          <p>用本地模拟和一份示例岗位，体验完整求职流程。</p>
        </header>

        <ol class="flow-map" aria-label="五阶段流程概览">
          ${CHAPTERS.map(ch => `
            <li class="flow-node">
              <span class="flow-node-num">${stageNumber(ch.id)}</span>
              <strong>${ch.label}</strong>
              <p>${ch.outcome}</p>
            </li>
          `).join('')}
        </ol>

        <footer class="overview-footer">
          <div class="overview-footer-actions">

            ${canResume ? '<button type="button" class="btn secondary" data-act="tour:continue">继续上次体验</button>' : ''}
            <button type="button" class="btn subtle" data-act="tour:exit">暂不体验</button>
            <button type="button" class="btn primary btn-lg" data-act="tour:begin-act1" data-tour-id="overview-start-btn">
              开始体验 ${icon('right', 17)}
            </button>
          </div>
          
        </footer>
      </div>
    </div>
  `;
}

export function renderStagePillInner(state) {
  const { tour } = state;
  const step = tour.currentStep();
  if (step?.id === 'portfolio-handoff') {
    return `
      <div class="stage-pill-progress">
        <span class="stage-label">业务演练完成 · 最后一步</span>
        <span class="stage-completed">已完成 5/5</span>
      </div>
      <div class="stage-pill-actions">
        ${tour.paused
          ? `<button type="button" class="pill-btn is-accent" data-act="tour:resume">${icon('play', 11)} 继续</button>`
          : `<button type="button" class="pill-btn" data-act="tour:pause">暂停</button>`}
        <button type="button" class="pill-btn" data-act="tour:restart" title="重置演练并重新开始">重玩</button>
        <button type="button" class="pill-btn" data-act="tour:exit">退出</button>
      </div>
    `;
  }
  const activeAct = step?.act || 1;
  const currentChapter = CHAPTERS[activeAct - 1];
  const stepLabel = `第 ${stageNumber(activeAct)} 阶段 · ${currentChapter.label}`;

  return `
    <div class="stage-pill-progress">
      <span class="stage-label">${stepLabel}</span>
      <span class="stage-completed">已完成 ${activeAct - 1}/5</span>
    </div>
    ${tour.paused ? '' : `<details class="mobile-tour-route">
      <summary aria-label="当前${stepLabel}，展开体验路线">${stageNumber(activeAct)}/05 ${currentChapter.label} ${icon('chevron', 12)}</summary>
      <div class="mobile-tour-panel">
        <p>已完成 ${activeAct - 1}/5</p>
        ${renderTourRoute(activeAct)}
      </div>
    </details>`}
    <div class="stage-pill-actions">
      ${tour.paused
        ? `<button type="button" class="pill-btn is-accent" data-act="tour:resume">${icon('play', 11)} 继续</button>`
        : `<button type="button" class="pill-btn" data-act="tour:pause">暂停</button>`}
      <button type="button" class="pill-btn" data-act="tour:restart" title="重置演练并重新开始">重玩</button>
      <button type="button" class="pill-btn" data-act="tour:exit">退出</button>
    </div>
  `;
}

export function renderStoryCardInner(step) {
  const isMobile = window.innerWidth <= 900;
  const isPhone = window.innerWidth <= 760;
  const analysisInstruction = {
    'analysis-run': '核对岗位与求职画像后，点击「开始单岗分析」。',
    'analysis-receipt': '核对原文依据后，点击「前往工作台查看详情」。',
  };
  const instruction = (step.actions === 'portfolio-handoff' ? isPhone && step.mobileInstruction : isMobile && step.mobileInstruction)
    || analysisInstruction[step.id]
    || step.instruction;
  return `
    <div class="story-card-accent"></div>
    <div class="story-card-body">
      ${step.receipt ? `<p class="story-receipt">${icon('check', 14)} ${esc(step.receipt)}</p>` : ''}
      <h3 class="story-title">${esc(step.title)}</h3>
      <p class="story-instruction">${esc(instruction)}</p>
      ${step.actions === 'portfolio-handoff' ? `
        <div class="story-cta-row story-cta-row-dual">
          <a class="btn btn-portfolio-secondary" href="${esc(PORTFOLIO_URL)}" target="_blank" rel="noopener noreferrer" data-portfolio-link="true" data-tour-id="tour-portfolio-btn">
            查看项目作品集 ↗
          </a>
          <button type="button" class="btn primary" data-act="tour:portfolio-continue" data-tour-id="tour-continue-btn">
            继续体验
          </button>
        </div>
      ` : step.ctaLabel ? `
        <div class="story-cta-row">
          <button type="button" class="btn primary btn-block" data-act="${esc(step.ctaAction)}">
            ${esc(step.ctaLabel)} ${icon('right', 15)}
          </button>
        </div>
      ` : ''}
    </div>
  `;
}

export function renderPausedPill() {
  return `
    <div class="director-paused-pill">
      <span>${icon('eye', 15)} 引导已暂停，可以自由浏览</span>
      <button type="button" class="btn primary btn-sm" data-act="tour:resume">${icon('play', 13)} 恢复引导</button>
    </div>
  `;
}

export function renderFinaleDossier(state) {
  const ws = state.sandbox.tutorial;
  const job = ws.postings.find(item => item.id === ws.chatSelectedJobId)
    || ws.postings.find(item => !isTutorialPracticePosting(item));
  const practice = ws.postings.find(isTutorialPracticePosting);
  const duplicateCount = (ws.lastImport || ws.imports.find(receipt => receipt.postings.includes(job?.id)))?.duplicates || 0;
  const ev = job?.evaluation;
  const draft = job && ws.drafts[job.id];
  const hasDraft = Boolean(draft?.text?.trim());
  const evidenceCount = locatableEvidence(job).length;
  const hasDecision = job?.state && job.state !== 'new';
  const notes = [
    ws.profile.version > 1 ? '求职条件已保存' : '求职条件尚未保存',
    job?.jd ? `原文已保存${duplicateCount ? ` · 跳过 ${duplicateCount} 条重复` : ''}` : '尚未保存岗位原文',
    ev ? `已分析 · ${evidenceCount} 条原文依据` : '尚未分析',
    hasDecision ? `已标为「${STATE_LABELS[job.state]}」${practice?.excluded ? ' · 示例岗位已排除' : ws.practiceRestored ? ' · 示例岗位已恢复' : ''}` : '尚未作出决定',
    hasDraft ? (ws.draftCitationExpanded ? '已展开草稿引用' : '可查看草稿的引用来源') : '暂无草稿',
  ];

  return `
    <div class="finale-backdrop" role="dialog" aria-modal="true" aria-labelledby="finale-title">
      <div class="finale-dossier">
        <header class="finale-hero">
          <div class="paper-masthead">
            <span class="paper-brand"><span class="brand-mark">${icon('brand', 15)}</span> JobPilot AI</span>
          </div>
          <h2 id="finale-title">你的岗位判断</h2>
          ${job ? `<p class="finale-job">${esc(job.title)}</p>` : ''}
        </header>

        <dl class="finale-results">
          <div>
            <dt>你的决定</dt>
            <dd>${hasDecision ? esc(STATE_LABELS[job.state]) : '尚未决定'}</dd>
            ${ev?.projection.actionLabel ? `<small>系统建议 · ${esc(ev.projection.actionLabel)}</small>` : ''}
          </div>
          <div>
            <dt>原文依据</dt>
            <dd>${evidenceCount ? `${evidenceCount} 条` : '暂无'}</dd>
            ${evidenceCount ? '<small>来自这份岗位的原文</small>' : ''}
          </div>
          <div>
            <dt>沟通草稿</dt>
            <dd>${hasDraft ? '已准备' : '暂无'}</dd>
            ${hasDraft ? `<small class="finale-draft-meta">${draft.cited?.length ? `<span>${draft.cited.length} 条示例经历</span>` : ''}<span>未发送</span></small>` : ''}
          </div>
        </dl>

        <section class="finale-section">
          <h3>体验回顾</h3>
          <ol class="finale-ledger">
            ${CHAPTERS.map(ch => `
              <li><span>${stageNumber(ch.id)}</span><strong>${ch.label}</strong><small>${esc(notes[ch.id - 1])}</small></li>
            `).join('')}
          </ol>
          <p class="finale-principles">依据可回查原文，关键门槛按规则核对，沟通以已确认经历为依据。</p>
        </section>

        <footer class="finale-actions">
          <button type="button" class="btn primary btn-lg" data-act="finale:next" data-tour-id="finale-next-btn">
            下一步 ${icon('right', 17)}
          </button>
          <button type="button" class="btn secondary" data-act="tour:restart" data-tour-id="finale-restart-btn">再体验一次</button>
          <button type="button" class="btn subtle" data-act="finale:cases">浏览案例</button>
        </footer>
      </div>
    </div>
  `;
}
