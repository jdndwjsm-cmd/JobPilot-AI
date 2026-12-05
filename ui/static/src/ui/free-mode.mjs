import { readBatchRecovery } from '../engine/batch-evaluation.mjs';
import { isActiveTask } from '../../api.mjs';
import { FREE_CASES } from '../data/fixtures.mjs';
import { experiences } from '../../experience.mjs';
import { icon } from './icons.mjs';

export const PUBLIC_CASE_IDS = Object.freeze(['manufacture', 'ai']);

export const FREE_SPACES = Object.freeze([
  {
    id: 'personal',
    kind: 'personal',
    name: '我的工作区',
    badge: '个人独立空间',
    dataTag: '个人独立保存',
    shortTag: '个人空间',
    summary: '独立保存个人求职画像、真实岗位与沟通草稿',
    action: 'scope:personal',
    dotClass: 'dot-personal',
  },
  {
    id: 'manufacture',
    kind: 'case',
    name: FREE_CASES.manufacture.name,
    badge: '场景案例 · 合成数据',
    dataTag: '合成案例',
    shortTag: '制造业案例',
    summary: experiences.manufacture.summary,
    persona: experiences.manufacture.person,
    action: 'scope:case:manufacture',
    dotClass: 'dot-case-mfg',
  },
  {
    id: 'ai',
    kind: 'case',
    name: FREE_CASES.ai.name,
    badge: '场景案例 · 合成数据',
    dataTag: '合成案例',
    shortTag: 'AI 转型案例',
    summary: experiences.ai.summary,
    persona: experiences.ai.person,
    action: 'scope:case:ai',
    dotClass: 'dot-case-ai',
  },
  {
    id: 'complex',
    kind: 'case',
    name: FREE_CASES.complex.name,
    badge: '场景案例 · 合成数据',
    dataTag: '合成案例',
    shortTag: '复杂任务案例',
    summary: experiences.complex.summary,
    persona: experiences.complex.person,
    action: 'scope:case:complex',
    dotClass: 'dot-case-complex',
  },
]);

const tutorialSpace = {
  kind: 'tutorial', badge: '本地模拟 · 示例数据', name: '教程工作区',
  shortTag: '教程工作区', dotClass: 'dot-case-mfg',
};

export function getFreeSpaceMeta(view) {
  if (view === 'tutorial') return tutorialSpace;
  return FREE_SPACES.find(item => item.id === view) || FREE_SPACES[0];
}

export const FREE_NAV_ITEMS = Object.freeze([
  { id: 'home', num: '', label: '首页', caseLabel: '概览', mobileLabel: '首页', caseMobileLabel: '概览', ico: 'home' },
  { id: 'profile', num: '01', label: '求职资料', mobileLabel: '资料', ico: 'profile' },
  { id: 'discover', num: '02', label: '导入岗位', mobileLabel: '导入', ico: 'discover' },
  { id: 'analysis', num: '03', label: '智能分析', mobileLabel: '分析', ico: 'analysis' },
  { id: 'workbench', num: '04', label: '求职工作台', mobileLabel: '工作台', ico: 'workbench' },
  { id: 'chat', num: '05', label: '沟通助手', mobileLabel: '沟通', ico: 'chat' },
]);

export function isWaitingToContact(job) {
  return !job.excluded && job.state === 'contact';
}

const ROUTE_TITLES = Object.freeze({
  home: '概览',
  profile: '01 求职资料',
  discover: '02 导入岗位',
  analysis: '03 智能分析',
  workbench: '04 求职工作台',
  detail: '04 岗位详情',
  chat: '05 沟通助手',
});

export function formatLocalTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return String(isoString);
  const now = new Date();
  const sameDay = date.getFullYear() === now.getFullYear()
    && date.getMonth() === now.getMonth()
    && date.getDate() === now.getDate();
  const timeText = new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
  if (sameDay) return `今天 ${timeText}`;
  const sameYear = date.getFullYear() === now.getFullYear();
  const dateText = new Intl.DateTimeFormat(undefined, sameYear
    ? { month: '2-digit', day: '2-digit' }
    : { year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  return `${dateText.replace(/\//g, '-')} ${timeText}`;
}

export function renderTimeTag(isoString, esc) {
  if (!isoString) return '';
  const friendly = formatLocalTime(isoString);
  return `<time class="fm-time" datetime="${esc(isoString)}" title="${esc(isoString)}">${esc(friendly)}</time>`;
}

export function renderSpaceSwitcherMenu(currentView, esc, id = 'fm-space-menu') {
  const personal = FREE_SPACES[0];
  const cases = FREE_SPACES.filter(space => PUBLIC_CASE_IDS.includes(space.id));
  const renderOption = item => {
    const active = item.id === currentView;
    return `<button type="button" class="fm-space-option${active ? ' is-active' : ''}"
      role="menuitemradio" aria-checked="${active ? 'true' : 'false'}"
      data-act="${item.action}" data-space-option="${item.id}">
      <span class="fm-space-dot ${item.dotClass}" aria-hidden="true"></span>
      <span class="fm-space-option-copy">
        <strong>${esc(item.name)}</strong>
        <small>${esc(item.kind === 'personal' ? '个人数据独立保存' : item.summary)}</small>
      </span>
      ${active ? `<span class="fm-space-check" aria-hidden="true">${icon('check', 14)}</span>` : ''}
    </button>`;
  };
  return `<div class="fm-space-menu" id="${id}" role="menu" aria-label="切换工作区与场景案例">
    ${id === 'fm-mobile-space-menu' ? '<div class="fm-space-group-label" role="presentation">演示模式 · 分析与文案由本地模拟生成</div>' : ''}
    <div class="fm-space-group-label">个人空间</div>
    ${renderOption(personal)}
    <div class="fm-space-divider" role="separator"></div>
    <div class="fm-space-group-label">合成案例</div>
    ${cases.map(renderOption).join('')}
  </div>`;
}

export function renderRailSpaceCard(view, menuOpen, esc) {
  const meta = getFreeSpaceMeta(view);
  const scopeClass = meta.kind === 'case' ? 'is-case' : 'is-personal';
  if (view !== 'tutorial') {
    return `<div class="fm-space-switcher${menuOpen ? ' is-open' : ''}">
      <button type="button" class="rail-scope fm-space-card fm-space-trigger fm-space-selector ${scopeClass}"
        data-free-space="${esc(view)}" data-act="space:toggle:rail" aria-label="切换工作区 · ${esc(meta.name)}"
        aria-haspopup="menu" aria-expanded="${menuOpen}" aria-controls="fm-rail-space-menu">
        <span class="fm-space-title-row">
          <strong>${esc(meta.name)}</strong>
          <span class="fm-space-eyebrow"><span class="fm-space-dot ${meta.dotClass}" aria-hidden="true"></span>${esc(meta.badge)}</span>
        </span>
        <span class="fm-space-arrows" aria-hidden="true">${icon('chevron', 12)}${icon('chevron', 12)}</span>
      </button>
      ${menuOpen ? renderSpaceSwitcherMenu(view, esc, 'fm-rail-space-menu') : ''}
    </div>`;
  }
  return `<div class="fm-space-switcher${menuOpen ? ' is-open' : ''}">
    <div class="rail-scope fm-space-card ${scopeClass}" data-free-space="${esc(view)}">
      <div class="fm-space-eyebrow">
        <span class="scope-dot fm-space-dot ${meta.dotClass}" aria-hidden="true"></span>
        <span>${esc(meta.badge)}</span>
      </div>
      <div class="fm-space-title-row">
        <strong>${esc(meta.name)}</strong>
      </div>
      <button type="button" class="fm-space-trigger" data-act="tour:exit">退出演练</button>
    </div>
  </div>`;
}

export function renderMobileSpaceBar(view, menuOpen, esc) {
  const meta = getFreeSpaceMeta(view);
  if (view === 'tutorial') return `<span class="mobile-scope-pill">${esc(meta.shortTag)} · 本地模拟</span>`;
  return `<div class="fm-mobile-space-wrap${menuOpen ? ' is-open' : ''}">
    <button type="button" class="fm-mobile-space-btn ${meta.kind === 'case' ? 'is-case' : 'is-personal'}"
      data-act="space:toggle:mobile" aria-label="切换工作区 · ${esc(meta.shortTag)}"
      aria-haspopup="menu" aria-expanded="${menuOpen ? 'true' : 'false'}" aria-controls="fm-mobile-space-menu">
      <span class="fm-space-dot ${meta.dotClass}" aria-hidden="true"></span>
      <span class="fm-mobile-space-name">${esc(meta.shortTag)}</span>
      <span class="fm-space-caret" aria-hidden="true">${icon('chevron', 12)}</span>
    </button>
    ${menuOpen ? renderSpaceSwitcherMenu(view, esc, 'fm-mobile-space-menu') : ''}
  </div>`;
}

export function renderFreeContextBar(view, route, esc) {
  if (view === 'personal' && route === 'home') return '';
  const meta = getFreeSpaceMeta(view);
  const pageTitle = ROUTE_TITLES[route] || '概览';
  return `<div class="fm-context-bar" aria-label="当前空间位置">
    <div class="fm-crumb">
      <button type="button" class="fm-crumb-space" data-act="nav:home">
        <span class="fm-space-dot ${meta.dotClass}" aria-hidden="true"></span>
        <span>${esc(meta.name)}</span>
      </button>
      <span class="fm-crumb-sep" aria-hidden="true">/</span>
      <span class="fm-crumb-page">${esc(pageTitle)}</span>
    </div>
    <span class="fm-context-tag ${meta.kind === 'case' ? 'is-case' : 'is-personal'}">${esc(meta.dataTag)}</span>
  </div>`;
}

const progressLabels = {
  new: '未决定', contact: '待沟通', contacted: '已沟通', skipped: '已略过',
};

export function jobProgress(job) {
  return Object.hasOwn(progressLabels, job.state) ? job.state : 'new';
}

export function jobProgressLabel(job) {
  return progressLabels[jobProgress(job)];
}

export function reviewReasons(job) {
  const evaluation = job.evaluation;
  const projection = evaluation?.projection;
  if (!projection) return [];
  const pay = evaluation.pay_interpretation;
  const needsPay = pay?.monthly_inference && pay.monthly_basis !== 'user_confirmed';
  if (!needsPay && !pay?.contradiction && !projection.unknown?.length &&
      projection.gate !== 'unknown' && !['hold', 'explore'].includes(projection.action)) return [];
  return [...new Set([
    ...(needsPay ? ['原文薪资周期未注明，请核对计薪周期。'] : []),
    ...(pay?.contradiction && pay.note ? [pay.note] : []),
    ...(projection.unknown || []),
    ...(projection.reasons || []),
  ])];
}

export function isProcessedJob(job) {
  return job?.state === 'skipped' || job?.state === 'contacted';
}

export function canProcessJob(job) {
  return Boolean(job && !job.excluded && !isProcessedJob(job));
}

export function needsJobReview(job) {
  const projection = job.evaluation?.projection;
  return canProcessJob(job)
    && Boolean(reviewReasons(job).length || projection?.action === 'hold' || projection?.gate === 'unknown');
}

export function needsJobAnalysis(job) {
  return canProcessJob(job) && !job.evaluation;
}

export function computeCaseNextStep(ws, activeCase) {
  const jobs = ws.postings.filter(job => !job.excluded);
  const pending = jobs.filter(needsJobAnalysis);
  const review = jobs.filter(needsJobReview);
  const waiting = jobs.filter(isWaitingToContact);
  const undecided = jobs.filter(job => job.evaluation && jobProgress(job) === 'new');
  const recovery = readBatchRecovery(ws);
  const activeTask = ws.tasks?.some(task => task.kind === 'evaluation' && isActiveTask(task));
  const secondary = { secondaryLabel: '查看工作台', secondaryAction: 'nav:workbench' };
  const next = (title, primaryLabel, primaryAction, description = '') => ({
    eyebrow: '下一步', title, description, primaryLabel, primaryAction, ...secondary,
  });
  if (activeTask || recovery.blocked.length) {
    return next('有分析任务待核对', '核对批量状态', 'analysis:open-recovery', '核对结果后可决定是否继续。');
  }
  if (recovery.interrupted.length) {
    return next('有 ' + recovery.interrupted.length + ' 条批量分析待继续', '查看可继续的岗位', 'analysis:open-recovery', '核对范围后，由你开始分析。');
  }
  if (!jobs.length) {
    if (activeCase) return {
      ...next('先载入本案例岗位', '载入本案例示例岗位', 'import:restore-case', '载入岗位后可开始分析。'),
      secondaryLabel: '查看案例求职资料', secondaryAction: 'nav:profile',
    };
    return next('导入岗位原文', '导入岗位原文', 'nav:discover');
  }
  if (waiting.length) return next('有 ' + waiting.length + ' 条岗位待沟通', '进入沟通助手', 'nav:chat');
  if (review.length) return next('有 ' + review.length + ' 条岗位需核对', '查看需核对岗位', 'workbench:focus:review');
  if (pending.length && (ws.profile?.version || 1) <= 1 && !ws.profile?.skills) {
    return next('先核对求职条件', '查看求职资料', 'nav:profile', '保存资料后可按当前条件分析岗位。');
  }
  if (pending.length) return next('有 ' + pending.length + ' 条岗位待分析或更新', '前往智能分析', 'nav:analysis');
  if (undecided.length) return next('有 ' + undecided.length + ' 条已分析岗位尚未决定', '查看未决定岗位', 'workbench:focus:undecided');
  return next('可以开始下一批岗位', '导入新岗位', 'nav:discover');
}
