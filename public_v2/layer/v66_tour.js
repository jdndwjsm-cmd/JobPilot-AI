
(function () {
  'use strict';

  const STORAGE_KEY = 'jobpilot_public01_b03_case_completed_v1';
  function loadCompleted() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch (_) { return new Set(); }
  }
  function saveCompleted(set) {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(set))); } catch (_) {}
  }

  function injectSidebarPortfolio() {
    const settingsBtn = document.querySelector('.sidebar [data-nav="settings"]');
    if (settingsBtn && !document.getElementById('sidebarPortfolioLink')) {
      const a = document.createElement('button');
      a.type = 'button';
      a.id = 'sidebarPortfolioLink';
      a.className = 'nav-item';
      a.title = '项目作品集';
      if (window.JobPilotV66Bridge) a.setAttribute('data-portfolio-url', window.JobPilotV66Bridge.resolvePortfolioUrl());
      a.innerHTML =
        '<span class="nav-item-left">' +
          '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
          '<rect x="3" y="4" width="18" height="16" rx="2"></rect><line x1="7" y1="9" x2="17" y2="9"></line><line x1="7" y1="13" x2="13" y2="13"></line></svg>' +
          '<span class="hide-on-collapse">项目作品集</span>' +
        '</span>' +
        '<span class="nav-ext-ico hide-on-collapse" aria-hidden="true">' +
          '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>' +
        '</span>';
      settingsBtn.insertAdjacentElement('afterend', a);

      const badge = document.createElement('div');
      badge.className = 'sidebar-public-badge hide-on-collapse';
      badge.textContent = '公开体验 · 匿名模拟';
      a.insertAdjacentElement('afterend', badge);
    }
  }
  injectSidebarPortfolio();

  function clearStaleToast() {
    const t = document.getElementById('toast');
    if (t) t.classList.remove('show');
  }

  let guideInternalClick = 0;
  function internalClick(btn) {
    if (!btn) return;
    guideInternalClick++;
    try { btn.click(); } finally { guideInternalClick--; }
  }
  function goNav(navKey) {
    clearStaleToast();
    if (typeof window.__JP_V66_SAVE_ALL__ === 'function') window.__JP_V66_SAVE_ALL__();
    const btn = document.querySelector('.sidebar [data-nav="' + navKey + '"]');
    if (!btn) return;
    // PUBLIC-01-DESKTOP-FLICKER-ROOTCAUSE-FIX: desktop tour switches routes in place instead of triggering a
    // full multi-page navigation (location.assign). Full navigation unloaded the app frame (white/blank flash
    // in the cross-origin ModelScope iframe) and painted the new tooltip on the old page for one frame.
    if (!isMobileViewport() && window.JobPilotV66Bridge) {
      if (!window.JobPilotV66Bridge.isSamePageRoute(navKey)) {
        const prevRoute = document.body.dataset.publicRoute;
        document.body.dataset.publicRoute = navKey;
        try { internalClick(btn); } finally { document.body.dataset.publicRoute = prevRoute; }
        const se = document.scrollingElement || document.documentElement;
        if (se) se.scrollTop = 0;
        if (document.body) document.body.scrollTop = 0;
        return;
      }
    }
    internalClick(btn);
  }

  // PUBLIC-01-DESKTOP-FLICKER-ROOTCAUSE-FIX: guided desktop step actions that themselves carry [data-nav]
  // (e.g. agent_flow 3/3 "查看推荐岗位/查看评估并选岗") must also switch routes in place, not full-reload.
  // Capture phase temporarily presents the target route as current to app.js; window bubble restores it.
  let pendingInPlaceRouteRestore = null;
  window.addEventListener('click', function (e) {
    if (isMobileViewport() || guideInternalClick || tour.mode !== 'step' || tour.checklistOpen) return;
    if (!window.JobPilotV66Bridge) return;
    const navEl = e.target && e.target.closest ? e.target.closest('[data-nav]') : null;
    if (!navEl || navEl.closest('.sidebar')) return;
    const targetNav = navEl.getAttribute('data-nav');
    if (!targetNav) return;
    if (window.JobPilotV66Bridge.isSamePageRoute(targetNav)) return;
    const t = getTour(tour.activeTourId);
    const step = t && t.steps[tour.stepIdx];
    if (!step) return;
    let isGuidedAction = false;
    if (step.clickSelector) { try { isGuidedAction = navEl.matches(step.clickSelector); } catch (_) {} }
    if (!isGuidedAction && step.target) { try { isGuidedAction = navEl.matches(step.target); } catch (_) {} }
    if (!isGuidedAction) return;
    pendingInPlaceRouteRestore = { prevRoute: document.body.dataset.publicRoute };
    document.body.dataset.publicRoute = targetNav;
  }, true);
  window.addEventListener('click', function () {
    if (!pendingInPlaceRouteRestore) return;
    const prevRoute = pendingInPlaceRouteRestore.prevRoute;
    pendingInPlaceRouteRestore = null;
    document.body.dataset.publicRoute = prevRoute;
    const se = document.scrollingElement || document.documentElement;
    if (se) se.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
    try { if (!isMobileViewport() && tour.mode === 'step' && !tour.checklistOpen) syncLiveStep(); } catch (_) {}
  }, false);

  // Clear cross-page stale toast whenever user manually switches sidebar pages
  document.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('.sidebar [data-nav]')) {
      clearStaleToast();
    }
  }, true);

  function closeBusinessModals() {
    document.querySelectorAll('.overlay.open,.drawer-overlay.open,.c9-overlay.open').forEach(function (ov) {
      ov.classList.remove('open');
    });
    const backKb = document.getElementById('p3BackToKbBtn');
    if (backKb && backKb.offsetParent !== null) internalClick(backKb);
    syncBizModalBackdrop();
  }

  function hasOpenBizModal() {
    return !!document.querySelector('.overlay.open,.drawer-overlay.open,.c9-overlay.open');
  }

  function syncBizModalBackdrop() {
    document.body.classList.toggle('jp-biz-modal-open', hasOpenBizModal());
  }

  // Hero SVG Flow Graphic: answers What is JobPilot + Agent/Manual relationship in 3 seconds
  const HERO_FLOW_SVG =
    '<div class="jp-hero-visual" aria-hidden="true">' +
      '<svg viewBox="0 0 424 114" width="100%" height="114" xmlns="http://www.w3.org/2000/svg">' +
        '<defs>' +
          '<filter id="jpCardSh" x="-10%" y="-10%" width="120%" height="130%">' +
            '<feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#153c2d" flood-opacity="0.09"/>' +
          '</filter>' +
        '</defs>' +
        '<path d="M95 50 L115 50" stroke="#945430" stroke-width="2" stroke-dasharray="4 3" stroke-linecap="round"/>' +
        '<path d="M203 50 L223 50" stroke="#945430" stroke-width="2" stroke-dasharray="4 3" stroke-linecap="round"/>' +
        '<path d="M311 50 L331 50" stroke="#945430" stroke-width="2" stroke-dasharray="4 3" stroke-linecap="round"/>' +
        '<g filter="url(#jpCardSh)">' +
          '<rect x="7" y="14" width="88" height="72" rx="11" fill="#ffffff" stroke="#d5e2db" stroke-width="1.2"/>' +
          '<path d="M51 32 L51 44 M45 38 L57 38" stroke="#153c2d" stroke-width="2.2" stroke-linecap="round"/>' +
          '<text x="51" y="68" text-anchor="middle" font-size="13" font-weight="600" fill="#153c2d">搜索岗位</text>' +
        '</g>' +
        '<g filter="url(#jpCardSh)">' +
          '<rect x="115" y="14" width="88" height="72" rx="11" fill="#ffffff" stroke="#d5e2db" stroke-width="1.2"/>' +
          '<circle cx="159" cy="38" r="11" fill="#e9f2ed" stroke="#153c2d" stroke-width="1.6"/>' +
          '<text x="159" y="42.5" text-anchor="middle" font-size="11.5" font-weight="700" fill="#153c2d">91</text>' +
          '<text x="159" y="68" text-anchor="middle" font-size="13" font-weight="600" fill="#153c2d">岗位评估</text>' +
        '</g>' +
        '<g filter="url(#jpCardSh)">' +
          '<rect x="223" y="14" width="88" height="72" rx="11" fill="#f7efe7" stroke="#945430" stroke-width="1.4"/>' +
          '<path d="M261 39 L265.5 43.5 L274 34" fill="none" stroke="#945430" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<text x="267" y="68" text-anchor="middle" font-size="13" font-weight="700" fill="#945430">选择岗位</text>' +
        '</g>' +
        '<g filter="url(#jpCardSh)">' +
          '<rect x="331" y="14" width="86" height="72" rx="11" fill="#153c2d"/>' +
          '<rect x="363" y="30" width="22" height="15" rx="3" fill="none" stroke="#ffffff" stroke-width="1.8"/>' +
          '<path d="M367 37 L381 37" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>' +
          '<text x="374" y="68" text-anchor="middle" font-size="13" font-weight="600" fill="#ffffff">准备沟通</text>' +
        '</g>' +
        '<rect x="92" y="95" width="240" height="18" rx="9" fill="rgba(21,60,45,0.08)"/>' +
        '<text x="212" y="107.5" text-anchor="middle" font-size="11.5" font-weight="500" fill="#215743">AI 协助，也可自行操作</text>' +
      '</svg>' +
    '</div>';

  const EMBLEM_SVG =
    '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="12" cy="12" r="3"></circle>' +
      '<path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12"></path>' +
    '</svg>';

  // ========================================================================
  // V3.7 HIGH-CRAFT LIVE PRODUCT CAPABILITY SHOWCASES (AGENT & RAG+EVALS)
  // ========================================================================
  const prefersReducedMotion = function () {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  };

  let showcaseTimers = [];
  let activeShowcaseKind = null;
  let activeShowcaseStage = 0;
  let guidedJobId = null;

  function clearShowcaseTimers() {
    showcaseTimers.forEach(function (tid) { clearTimeout(tid); });
    showcaseTimers = [];
  }

  function buildShowcaseHtml(kind) {
    if (kind === 'agent') {
      return (
        '<div class="jp-sc" data-jp-sc="agent">' +
          '<div class="jp-sc-bar">' +
            '<div class="jp-sc-pills" role="tablist" aria-label="Agent 能力阶段">' +
              '<button type="button" class="jp-sc-pill is-active" data-sc-stage="0">1 制定计划</button>' +
              '<button type="button" class="jp-sc-pill is-gate" data-sc-stage="1">2 人工确认</button>' +
              '<button type="button" class="jp-sc-pill" data-sc-stage="2">3 推荐岗位</button>' +
            '</div>' +
            '<button type="button" class="jp-sc-replay" data-sc-replay="agent" aria-label="重播演示" title="重播">↻</button>' +
            '<div class="jp-sc-prog"><div class="jp-sc-prog-fill"></div></div>' +
          '</div>' +
          '<div class="jp-sc-stage">' +
            '<div class="jp-sc-frame is-active" data-sc-frame="0">' +
              '<div class="jp-sc-prompt"><span>✦ 苏州/杭州 · 制造数字化与 AI 实施岗</span><span class="jp-sc-caret"></span></div>' +
              '<div class="jp-sc-row"><span>搜索岗位 → 评估 → 选岗</span><span class="jp-sc-tag">先规划</span></div>' +
              '<div class="jp-sc-foot"><span>支持 BOSS 直聘和智联招聘</span><span>匿名模拟</span></div>' +
            '</div>' +
            '<div class="jp-sc-frame" data-sc-frame="1">' +
              '<div class="jp-sc-gate-box">' +
                '<div class="jp-sc-gate-head"><span>确认求职计划</span><span class="jp-sc-tag is-amber">等待确认</span></div>' +
                '<div class="jp-sc-gate-desc">确认计划后，AI 开始搜索和评估岗位。</div>' +
                '<div class="jp-sc-gate-actions"><span class="jp-sc-chip-btn">取消</span><span class="jp-sc-chip-btn is-approve jp-sc-pulse-btn">✓ 确认计划</span></div>' +
              '</div>' +
              '<div class="jp-sc-foot"><span>可以修改计划，再决定是否执行</span><span>人工确认</span></div>' +
            '</div>' +
            '<div class="jp-sc-frame" data-sc-frame="2">' +
              '<div class="jp-sc-row"><span>联科智造 · 制造业 AI 实施</span><span class="jp-sc-tag">91 分</span></div>' +
              '<div class="jp-sc-row"><span>汇川生态 · 工业 AI 前置部署</span><span class="jp-sc-tag">89 分</span></div>' +
              '<div class="jp-sc-foot"><span>6 个推荐岗位</span><span class="jp-sc-tag is-amber">由你选岗</span></div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }
    if (kind === 'rag') {
      return (
        '<div class="jp-sc" data-jp-sc="rag">' +
          '<div class="jp-sc-bar">' +
            '<div class="jp-sc-pills" role="tablist" aria-label="RAG 与测评阶段">' +
              '<button type="button" class="jp-sc-pill is-active" data-sc-stage="0">1 查询岗位</button>' +
              '<button type="button" class="jp-sc-pill" data-sc-stage="1">2 查看依据</button>' +
              '<button type="button" class="jp-sc-pill is-gate" data-sc-stage="2">3 检索测评</button>' +
            '</div>' +
            '<button type="button" class="jp-sc-replay" data-sc-replay="rag" aria-label="重播演示" title="重播">↻</button>' +
            '<div class="jp-sc-prog"><div class="jp-sc-prog-fill"></div></div>' +
          '</div>' +
          '<div class="jp-sc-stage">' +
            '<div class="jp-sc-frame is-active" data-sc-frame="0">' +
              '<div class="jp-sc-prompt"><span>⌕ 制造业 AI 岗需要哪些能力？</span><span class="jp-sc-caret"></span></div>' +
              '<div class="jp-sc-row"><span>查找 11 份历史岗位资料</span><span class="jp-sc-tag">历史岗位</span></div>' +
              '<div class="jp-sc-foot"><span>历史记录，不代表仍在招聘</span><span>RAG 检索</span></div>' +
            '</div>' +
            '<div class="jp-sc-frame" data-sc-frame="1">' +
              '<div class="jp-sc-row"><span>生产排程、现场交付</span><span class="jp-sc-tag">有据可查</span></div>' +
              '<div class="jp-sc-cite-row">' +
                '<span class="jp-sc-cite">联科智造 · 12-12 快照</span>' +
                '<span class="jp-sc-cite">汇川生态 · 12-13 快照</span>' +
              '</div>' +
              '<div class="jp-sc-foot"><span>点击来源可查看岗位原文</span><span>查看依据</span></div>' +
            '</div>' +
            '<div class="jp-sc-frame" data-sc-frame="2">' +
              '<div class="jp-sc-eval-grid">' +
                '<div class="jp-sc-eval-cell"><strong>30 道题</strong><span>测试样本</span></div>' +
                '<div class="jp-sc-eval-cell"><strong>人工判断</strong><span>核对岗位原文</span></div>' +
                '<div class="jp-sc-eval-cell"><strong>单独测评</strong><span>独立测试</span></div>' +
              '</div>' +
              '<div class="jp-sc-row"><span>判断检索结果是否符合题目要求</span><span class="jp-sc-tag">可交互</span></div>' +
              '<div class="jp-sc-foot"><span>标注进度不是准确率</span><span class="jp-sc-tag is-amber">RAG Evals</span></div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }
    return '';
  }

  function applyShowcaseStage(rootEl, stageIdx) {
    if (!rootEl) return;
    activeShowcaseStage = stageIdx;
    rootEl.querySelectorAll('.jp-sc-pill').forEach(function (b) {
      b.classList.toggle('is-active', Number(b.getAttribute('data-sc-stage')) === stageIdx);
    });
    rootEl.querySelectorAll('.jp-sc-frame').forEach(function (f) {
      f.classList.toggle('is-active', Number(f.getAttribute('data-sc-frame')) === stageIdx);
    });
    const fill = rootEl.querySelector('.jp-sc-prog-fill');
    if (fill) fill.style.width = (((stageIdx + 1) / 3) * 100).toFixed(0) + '%';
  }

  function startShowcasePlayback(containerEl, kind, forceReplay) {
    clearShowcaseTimers();
    if (!containerEl || !kind) { activeShowcaseKind = null; return; }
    const sc = containerEl.querySelector('.jp-sc[data-jp-sc="' + kind + '"]');
    if (!sc) return;
    activeShowcaseKind = kind;

    if (prefersReducedMotion() && !forceReplay) {
      applyShowcaseStage(sc, 2);
      return;
    }
    applyShowcaseStage(sc, 0);
    showcaseTimers.push(setTimeout(function () { applyShowcaseStage(sc, 1); }, 1000));
    showcaseTimers.push(setTimeout(function () { applyShowcaseStage(sc, 2); }, 2100));
  }

  // Click delegation for showcase stage pills and replay buttons (desktop + mobile)
  document.addEventListener('click', function (e) {
    const pill = e.target && e.target.closest ? e.target.closest('.jp-sc-pill[data-sc-stage]') : null;
    if (pill) {
      e.stopPropagation();
      clearShowcaseTimers();
      const sc = pill.closest('.jp-sc');
      applyShowcaseStage(sc, Number(pill.getAttribute('data-sc-stage')));
      return;
    }
    const replay = e.target && e.target.closest ? e.target.closest('.jp-sc-replay[data-sc-replay]') : null;
    if (replay) {
      e.stopPropagation();
      const sc = replay.closest('.jp-sc');
      const kind = replay.getAttribute('data-sc-replay');
      if (sc && sc.parentElement) startShowcasePlayback(sc.parentElement, kind, true);
    }
  });

  // ========================================================================
  // 4 COHERENT PRODUCT-NARRATIVE TOURS
  // ========================================================================
  const TOURS = [
    {
      id: 'modules_overview',
      title: '认识 JobPilot',
      subtitle: '了解各项功能如何配合',
      skipIntro: true,
      closingTitle: '认识了 JobPilot',
      closingBody: '接下来试试让 AI 制定求职计划，或自己选择岗位。',
      nextTourId: 'agent_flow',
      nextTourLabel: '体验 Agent',
      steps: [
        {
          actTag: 'Agent',
          kicker: '1 / 6 · Agent 工作台',
          title: '让 AI 协助求职',
          body: '告诉 AI 你想找什么工作，确认计划后开始执行。',
          showcase: 'agent',
          avoid: ['.f10-hero'],
          nav: 'workbench',
          beforeEnter: function () {
            const backKb = document.getElementById('p3BackToKbBtn');
            if (backKb && backKb.offsetParent !== null) internalClick(backKb);
          },
          target: null,
          prefer: 'bottom-right',
          mode: 'overview',
          autoPlayMs: 6500
        },
        {
          actTag: '',
          kicker: '2 / 6 · 岗位探索',
          title: '寻找工作机会',
          body: '预设关键词和城市，模拟搜索两个平台，并去除重复岗位。',
          nav: 'explore',
          target: null,
          prefer: 'bottom-right',
          mode: 'overview',
          autoPlayMs: 5000
        },
        {
          actTag: '',
          kicker: '3 / 6 · 岗位评估',
          title: '哪些岗位适合你？',
          body: '根据岗位要求和个人经历，查看匹配分数及理由。',
          nav: 'eval',
          target: null,
          prefer: 'bottom-right',
          mode: 'overview',
          autoPlayMs: 5000
        },
        {
          actTag: '',
          kicker: '4 / 6 · 沟通助手',
          title: '准备招呼语',
          body: '结合岗位要求和个人经历准备招呼语，由你确认后自行发送。',
          nav: 'comm',
          target: null,
          prefer: 'bottom-right',
          mode: 'overview',
          autoPlayMs: 5000
        },
        {
          actTag: '',
          actAux: false,
          kicker: '5 / 6 · 收藏管理',
          title: '整理收藏的岗位',
          body: '对接账号收藏页，按上次沟通位置自动采集未沟通 JD；导出不等于已沟通。',
          nav: 'fav',
          target: null,
          prefer: 'bottom-right',
          mode: 'overview',
          autoPlayMs: 5000
        },
        {
          actTag: 'RAG · Evals',
          actAux: true,
          kicker: '6 / 6 · 岗位知识库',
          title: '从历史岗位找答案',
          body: '查找相似岗位、分析能力要求，并核对原文依据。',
          showcase: 'rag',
          nav: 'kb',
          beforeEnter: function () {
            const backKb = document.getElementById('p3BackToKbBtn');
            if (backKb && backKb.offsetParent !== null) internalClick(backKb);
          },
          target: null,
          prefer: 'bottom-right',
          mode: 'overview',
          autoPlayMs: 6500
        }
      ]
    },
    {
      id: 'agent_flow',
      title: '体验 Agent',
      subtitle: '提出目标，查看 AI 推荐的岗位',
      skipIntro: true,
      closingTitle: '接下来，由你选岗',
      closingBody: 'AI 已模拟搜索和评估岗位。选哪些岗位，由你决定。',
      nextTourId: 'manual_flow',
      nextTourLabel: '继续选岗',
      steps: [
        {
          kicker: 'Agent · 1 / 3',
          title: '制定求职计划',
          body: '求职目标已准备好。点击制定计划，先查看 AI 将如何找岗与评估。',
          nav: 'workbench',
          beforeEnter: function () {
            const backKb = document.getElementById('p3BackToKbBtn');
            if (backKb && backKb.offsetParent !== null) internalClick(backKb);
            const idleChip = document.querySelector('#protoAgentChips [data-set-scenario="idle"]');
            if (idleChip && !document.querySelector('#heroPlanBtn')) internalClick(idleChip);
          },
          target: '#heroPlanBtn',
          avoid: ['.f10-hero'],
          prefer: 'bottom',
          mode: 'action',
          clickSelector: '#heroPlanBtn',
          arrow: true,
          // The business action already rendered this workbench. Do not navigate again.
          onRealClick: function (advance) {
            if (document.querySelector('[data-agent-act="approve"]')) advance({ stayOnPage: true });
            else syncLiveStep();
          }
        },
        {
          kicker: 'Agent · 2 / 3',
          title: '确认求职计划',
          body: '先查看计划中的搜索范围和评估步骤。确认后才开始模拟执行。',
          nav: 'workbench',
          target: '[data-agent-act="approve"]',
          avoid: ['.f10-hero'],
          prefer: 'bottom',
          mode: 'action',
          clickSelector: '[data-agent-act="approve"]',
          arrow: true,
          resolveSubState: function () {
            const band = document.querySelector('.agent-band');
            if (band && band.querySelector('.progress-bar-sm')) {
              return { subKey: 'agent_running', mode: 'waiting', target: null, arrow: false, suppressTipFade: true, keepPos: true,
                title: '正在模拟搜索和评估', body: '先按目标查找岗位，再依据示例个人资料评估匹配度。完成后由你选岗。', cue: '处理中' };
            }
            if (band && band.querySelector('[data-agent-act="approve"]')) {
              return { subKey: 'agent_approval' };
            }
            if (band && band.querySelector('.btn-gate[data-nav="eval"]')) {
              return { subKey: 'agent_result_ready', mode: 'overview', target: null, arrow: false,
                title: '求职计划已执行', body: '模拟搜索和评估已完成，可以继续查看推荐岗位。' };
            }
            return { subKey: 'agent_interrupted', mode: 'waiting', target: null, arrow: false,
              title: '当前任务未继续执行', body: '可以返回上一步，重新制定计划。', cue: '等待操作' };
          },
          onRealClick: function () {
            // Business completion is independent of guide visibility.
            syncLiveStep();
          }
        },
        {
          kicker: 'Agent · 3 / 3',
          title: '查看推荐岗位',
          body: '已按计划模拟找岗与评估。点击查看结果，核对推荐理由后由你选择。',
          nav: 'workbench',
          target: '.agent-band [data-nav="eval"], .f10-hero [data-nav="eval"]',
          avoid: ['.f10-hero'],
          prefer: 'bottom',
          mode: 'action',
          clickSelector: '.agent-band [data-nav="eval"], .f10-hero [data-nav="eval"]',
          arrow: true,
          // The evaluation page is already present; close the route before the next paint.
          onRealClick: function (advance) {
            if (tour.activeTourId !== 'agent_flow') return;
            if (window.jpGuideBusiness().nav === 'eval') advance();
            else syncLiveStep();
          }
        }
      ]
    },
    {
      id: 'manual_flow',
      title: '自己选岗，准备沟通', subtitle: '核对评估依据，选择岗位，生成招呼语', skipIntro:true,
      closingTitle:'已完成选岗与沟通体验',closingBody:'你已核对岗位依据、确认名单并准备模拟招呼语。系统不会自动发送。',nextTourId:'kb_eval_flow',nextTourLabel:'体验岗位知识库',
      steps:[{nav:'eval', mode:'action', prefer:'right',resolveSubState:function(){
        const b=window.jpGuideBusiness();const has=x=>document.querySelector(x);const v=(key,n,title,body,target,mode='action')=>({subKey:key,b02Stage:n,kicker:'选岗与沟通 · '+n+' / 5',title,body,target,mode,arrow:false,prefer:'right',cue:'完成页面中的操作'});
        if(!guidedJobId){const btn=Array.from(document.querySelectorAll('button[data-decide$=":advance"]')).find(x=>!x.classList.contains('is-advance')&&!b.batch.some(y=>y.jobId===x.dataset.decide.split(':')[0]))||Array.from(document.querySelectorAll('button[data-decide$=":advance"]')).find(x=>!x.classList.contains('is-advance'));if(btn)guidedJobId=btn.dataset.decide.split(':')[0];else{const first=document.querySelector('button[data-decide$=":advance"]');if(first)guidedJobId=first.dataset.decide.split(':')[0];}}
        const jid=guidedJobId;
        if(manualJoined){
          if(b.nav!=='comm')return v('open-comm',4,'查看沟通名单','名单已确认，进入沟通助手。','.sidebar [data-nav="comm"]');
          if(b.selected!==jid&&!manualAutoSelecting){const row=has('[data-comm-select="'+jid+'"]');if(row){manualAutoSelecting=true;try{internalClick(row);}finally{manualAutoSelecting=false;}}}
          if(has('#c6GenOneBtn'))return {...v('generate',4,'生成示例招呼语','名单确认不等于生成。点击生成，体验基于个人资料与 JD 的模拟文案。','#c6GenOneBtn'),prefer:'bottom',avoid:['.c6-col-right','.c6-empty-title']};
          if(!has('#commDraftTextarea'))return v('draft-wait',4,'等待文案','文案未准备好，可退出导览后重试。',null,'waiting');
          if(manualCopied)return v('copied',5,'已复制招呼语','复制成功，未向招聘平台发送。',null,'overview');if(manualCopyFailed)return {...v('copy-blocked',5,'浏览器未允许复制','可以再次点击复制，或结束体验（未复制）。', '#commCopyOneBtn'),extraAllowed:'#commDraftTextarea',allowSkip:true};
          return {...v('copy',5,'复制已核对的文案','点击复制；只有复制成功才算完成。','#commCopyOneBtn'),extraAllowed:'#commDraftTextarea',prefer:'bottom',avoid:['.c6-col-right','#commDraftTextarea']};
        }
        if(has('#confirmOverlay.open'))return {...v('confirm-roster',3,'确认沟通名单','先加入名单，再单独生成招呼语；不会自动发送。','#finalAdvancePendingBtn'),avoid:['#confirmOverlay .confirm-box'],prefer:'bottom'};
        if(has('#drawerOverlay.open'))return {...v('roster-confirm',3,'核对已选岗位','确认名单中的公司和岗位，再加入沟通助手。','#drawerConfirmAdvanceBtn'),avoid:['#drawerOverlay .drawer'],prefer:'left'};
        if(has('#dualModalOverlay.open'))return {...v('read-evidence',1,'理解评估依据','左侧是匹配情况和待确认问题，右侧是 JD 原文。点击底部「拟沟通」选中该岗位。','#dualFooter [data-modal-decide$=":advance"]'),avoid:['#dualModalOverlay .dual-modal'],prefer:'bottom'};
        if(!manualEvidence)return {...v('open-evidence',1,'先查看岗位评估','先理解岗位评分与匹配理由，再决定是否沟通。','button[data-open-job="'+jid+'"]'),prefer:'bottom',avoid:['.eval-list-row:first-child','.job-row:first-child','tr:first-child','.score-ring']};
        if(b.decisions[jid]!=='advance')return v('choose',2,'选中想沟通的岗位','点击拟沟通，表示将该岗位加入待确认名单。','button[data-decide="'+jid+':advance"]');
        const rosterBtn=has('#confirmAdvanceBtn');
        if((!rosterBtn||rosterBtn.disabled)&&b.batch.some(y=>y.jobId===jid)){manualJoined=true;return v('open-comm',4,'查看沟通名单','该岗位已在沟通名单中，进入沟通助手继续体验。','.sidebar [data-nav="comm"]');}
        return {...v('roster',3,'查看已选岗位','选岗成功后，核对名单并确认。','#confirmAdvanceBtn'),prefer:'bottom',avoid:['.eval-list-row:first-child','.job-row:first-child','.score-ring']};
      }}]
    },
    {
      id: 'kb_eval_flow',
      title: '岗位知识库与测评',
      subtitle: '从查找岗位到验证检索效果',
      skipIntro: true,
      closingTitle: '完成知识库检索与测评体验',
      closingBody: '你已体验查找、确认标准答案、试测、正式测评和结果核对。以上为离线模拟。',
      nextTourId: null,
      nextTourLabel: '返回首页自由体验',
      steps: [{nav:'kb', mode:'action', prefer:'bottom-right', arrow:true,
        resolveSubState: function(){
          const s=window.jpB02State();
          const has=id=>!!document.querySelector(id);
          const v=(key,n,title,body,target,mode='action')=>({subKey:key,kicker:'知识库 · '+({1:1,2:2,3:3,4:4,5:4,6:5}[n])+' / 5',title,body,target,mode,arrow:false,prefer:'right',cue:mode==='waiting'?'等待当前模拟操作结束':'完成页面中的操作',suppressTipFade:false,b02Stage:({1:1,2:2,3:3,4:4,5:4,6:5}[n])});
          if(s.nav!=='kb') return v('return',1,'返回岗位知识库','继续体验前，请先返回岗位知识库。','.sidebar [data-nav="kb"]');
          if(!s.kbOpen){
            if(!b02Searched) {
              const input=document.getElementById('kbMainSearchInput');
              if(input && !b02PreparedInputs.has(input)) {
                b02PreparedInputs.add(input);
                input.value='苏州 工业 AI';
              }
              return v('search',1,'搜索示例岗位','已填好「苏州 工业 AI」，直接点击搜索，查看知识库中的相关岗位。','#kbDoSearchBtn');
            }
            if(!has('.k8-raw-btn')) return v('empty',1,'试试示例搜索','未找到可核对的岗位，直接点击示例「搜索历史岗位」，即可查看相关岗位。','[data-kb-preset="search:苏州 工业 AI"]');
            return v('entry',2,'为什么要测评？','找到岗位不等于找得准确。用已确认的标准答案来检查知识库有没有漏找或误选。点击知识库测评。','#openKbEvalBtn');
          }
          if(s.view==='history') return v('history',6,'查看历史记录','这些是已有模拟测评记录。返回测评流程继续体验。',null,'waiting');
          if(s.view==='result'){
            clearStaleToast();
            if(s.receipt?.scopeLabel?.includes('最终独立检验') && s.ev.formal==='pass'){
              const ansEl = document.getElementById('p08Answers');
              if (ansEl && ansEl.hidden) {
                const tog = document.getElementById('p08ToggleAnswers');
                if (tog) internalClick(tog);
              }
              b02ViewedAnswers = true;
              return v('result-reviewed',6,'看看 AI 找得准不准','模拟结果：10 题中 8 题全对、1 题漏找、1 题误选。已展开明细，可查看具体错在哪里。',null,'overview');
            }
            if(s.ev.formal==='pass'){
              return v('oldresult-done',6,'查看已有测评回执','这是已保存的模拟测评记录，可直接浏览结果或点击完成结束导览。',null,'overview');
            }
            return v('oldresult',4,'查看已有测评回执','这是已保存的模拟记录，并非本次导览新跑出的结果。可返回测评流程继续体验。','#p3GoEvalBtn');
          }
          if(s.view==='home'||s.view==='task'){
            if(s.ready) return v('ready',3,'进入离线测评','30 道标准题已齐备。点击开始测评，一键运行 20 题调优校准与 10 题闭卷验收。',has('#p3GoEvalFromTaskBtn')?'#p3GoEvalFromTaskBtn':'#p3GoEvalBtn');
            if(s.review){
              return {...v('review',3,'确认本题答案','3 个候选岗位已标完，点击「确认本题答案 →」凑齐 30 道标准题库。','#p3CompleteCaseBtn'),prefer:'bottom',avoid:['.p04-row']};
            }
            return v('label-'+(document.querySelector('.p034-cand-count')?.textContent||''),3,'判断这个岗位是否符合','还差最后 1 道题。根据题目和 JD 判断 3 个岗位，建立用于检查 AI 的参考答案。','.p3-decision-btns');
          }
          if(document.querySelector('#confirmOverlay.open')){
            if(has('#p3ConfirmFreezeBtn')) return v('confirm-freeze',3,'确认本次题集','确认后本轮题目及标准答案不再修改。','#p3ConfirmFreezeBtn');
            if(has('#p3ConfirmHoldoutBtn')) return v('confirm-formal',5,'确认正式测评','确认后将使用本套题唯一一次正式测评名额。','#p3ConfirmHoldoutBtn');
            return v('other-modal',4,'处理当前弹窗','完成或关闭当前弹窗后继续。',null,'waiting');
          }
          if(s.busy) return v('running',s.ev.candidate?5:4,s.ev.candidate?'正在正式测评':'正在试测','系统正在模拟执行；完成后再继续。',null,'waiting');
          if(!s.frozen) return v('freeze',4,'运行离线测评','点击「运行离线测评 →」，系统将用 20 题做调优校准、用未见过的 10 题做闭卷验收，直接出具 8/10 报告。','#p3FreezeBtn');
          if(s.ev.dev!=='pass') return v('trial',4,'先用 20 道题试测','试测用于检查必要条件和发现可优化的问题。','#p3RunDevBtn');
          if(!s.ev.candidate) return v('candidate',4,'试测完成，开始正式检验','先用 20 道题排查检索流程。现在用没试过的 10 道题，检验 AI 能否准确找岗。','#p3FreezeCandBtn');
          if(s.ev.formal==='not_run') return v('formal',5,'开始独立正式测评','使用未参加试测的 10 道题验证效果；这套题仅能正式测评一次。','#p3RunHoldoutBtn');
          return v('finished',6,'查看已完成的测评','本套题已使用正式测评名额。查看回执，不自动重测。','#p3ViewLatestResBtn');
        }
      }]
    }
  ];

  // ========================================================================
  // MOBILE 5-SLIDE MANDATORY OVERVIEW (Notion Mobile V3.0 1:1 Fidelity)
  // ========================================================================
  const MOBILE_SLIDES = [
    {
      type: 'hero',
      title: 'JobPilot AI 求职助手',
      desc: '协助筛选岗位、评估匹配度并起草招呼语。选择与发送均由本人确认。',
      hint: '点击下方按钮或向左滑动',
      render: function () {
        return (
          '<svg width="268" height="72" viewBox="0 0 268 72" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
            '<rect x="6" y="12" width="54" height="48" rx="13" fill="#FFFFFF" stroke="#1F3B2C" stroke-width="2"/>' +
            '<circle cx="33" cy="30" r="9" fill="#E8F3EE"/>' +
            '<path d="M33 26V34M29 30H37" stroke="#1E6B4F" stroke-width="2" stroke-linecap="round"/>' +
            '<text x="33" y="52" text-anchor="middle" fill="#1F3B2C" font-size="9.5" font-weight="700">找岗</text>' +
            '<path d="M63 36H73" stroke="#C5D2CB" stroke-width="2" stroke-dasharray="3 3"/>' +
            '<rect x="76" y="12" width="54" height="48" rx="13" fill="#FFFFFF" stroke="#1F3B2C" stroke-width="2"/>' +
            '<circle cx="103" cy="30" r="9" fill="#E8F3EE"/>' +
            '<text x="103" y="33.5" text-anchor="middle" fill="#1E6B4F" font-size="9.5" font-weight="800">91</text>' +
            '<text x="103" y="52" text-anchor="middle" fill="#1F3B2C" font-size="9.5" font-weight="700">评估</text>' +
            '<path d="M133 36H143" stroke="#D9A78B" stroke-width="2" stroke-dasharray="3 3"/>' +
            '<rect x="146" y="12" width="54" height="48" rx="13" fill="#FDF5F0" stroke="#C85A32" stroke-width="2"/>' +
            '<circle cx="173" cy="30" r="9" fill="#F8E2D5"/>' +
            '<path d="M169 30.2L171.8 33L177.5 27" stroke="#B64B24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<text x="173" y="52" text-anchor="middle" fill="#8C3616" font-size="9.5" font-weight="700">选岗</text>' +
            '<path d="M203 36H213" stroke="#C5D2CB" stroke-width="2" stroke-dasharray="3 3"/>' +
            '<rect x="216" y="12" width="46" height="48" rx="13" fill="#1F3B2C"/>' +
            '<rect x="230" y="24" width="18" height="12" rx="3" stroke="#FFFFFF" stroke-width="1.8"/>' +
            '<path d="M233 30H245" stroke="#A7E0C5" stroke-width="1.8" stroke-linecap="round"/>' +
            '<text x="239" y="52" text-anchor="middle" fill="#FFFFFF" font-size="9.5" font-weight="700">沟通</text>' +
          '</svg>' +
          '<h1 class="nm-hero-h1">JobPilot<br>AI 求职助手</h1>' +
          '<div class="nm-version-pill">移动版 · 功能概览</div>' +
          '<p class="nm-hero-p">协助筛选岗位、评估匹配度并起草招呼语。<br>选择与发送均由本人确认。</p>' +
          '<div class="nm-swipe-hint">点击下方按钮或向左滑动</div>'
        );
      }
    },
    {
      type: 'overview',
      title: '先拟定方案，确认后再执行',
      desc: '系统先列出筛选范围与步骤，经本人确认后再开始检索评估。',
      render: function () {
        return (
          '<div class="ui-showcase">' +
            '<div class="ui-top">' +
              '<span class="ui-top-title"><span class="ui-dot"></span>1 · 制定找岗方案</span>' +
              '<span class="ui-badge is-amber">确认后执行</span>' +
            '</div>' +
            '<div class="ui-row is-hi"><span>目标：苏州/杭州 · 工业与 AI 岗位</span></div>' +
            '<div class="ui-row"><span>跨平台检索并自动去重</span><span class="ui-score">筛选</span></div>' +
            '<div class="ui-row"><span>对照简历评估匹配度</span><span class="ui-score">不自动投递</span></div>' +
          '</div>' +
          '<h2 class="nm-card-h2">先拟定方案，确认后再执行</h2>' +
          '<p class="nm-card-p">系统先列出筛选范围与步骤，<br>经本人确认后再开始检索评估。</p>'
        );
      }
    },
    {
      type: 'overview',
      title: '按简历打分，快速筛选岗位',
      desc: '结合个人经历逐项评分并附原文，核对后自主选择沟通对象。',
      render: function () {
        return (
          '<div class="ui-showcase">' +
            '<div class="ui-top">' +
              '<span class="ui-top-title"><span class="ui-dot"></span>2 · 岗位匹配评估</span>' +
              '<span class="ui-badge">附原文依据</span>' +
            '</div>' +
            '<div class="ui-row is-hi"><span>联科智造 · 制造业 AI 实施</span><span class="ui-score">91 分</span></div>' +
            '<div class="ui-row"><span>精工数智 · 工业 AI 落地</span><span class="ui-score">89 分</span></div>' +
            '<div class="ui-row"><span>云帆软件 · 供应链产品经理</span><span class="ui-score">87 分</span></div>' +
          '</div>' +
          '<h2 class="nm-card-h2">按简历打分，快速筛选岗位</h2>' +
          '<p class="nm-card-p">结合个人经历逐项评分并附原文，<br>核对后自主选择沟通对象。</p>'
        );
      }
    },
    {
      type: 'overview',
      title: '起草招呼语，整理新增收藏',
      desc: '仅生成草稿供核对，不自动发送；已沟通公司自动去重。',
      render: function () {
        return (
          '<div class="ui-showcase">' +
            '<div class="ui-top">' +
              '<span class="ui-top-title"><span class="ui-dot"></span>3 · 沟通准备与收藏整理</span>' +
              '<span class="ui-badge is-amber">不自动发送</span>' +
            '</div>' +
            '<div class="ui-bubble">依据岗位要求生成可编辑招呼语，支持复制或导出文档。</div>' +
            '<div class="ui-row"><span>已沟通岗位自动加入排除清单</span><span class="ui-score">避免重复</span></div>' +
          '</div>' +
          '<h2 class="nm-card-h2">起草招呼语，整理新增收藏</h2>' +
          '<p class="nm-card-p">仅生成草稿供核对，不自动发送；<br>已沟通公司自动去重。</p>'
        );
      }
    },
    {
      type: 'overview',
      title: '历史岗位随时检索，有据可查',
      desc: '概览已完成。接下来通过 5 步示例，完整体验主要功能。',
      render: function () {
        return (
          '<div class="ui-showcase">' +
            '<div class="ui-top">' +
              '<span class="ui-top-title"><span class="ui-dot"></span>4 · 历史岗位检索</span>' +
              '<span class="ui-badge">可溯源</span>' +
            '</div>' +
            '<div class="ui-row is-hi"><span>苏州 工业 AI</span><span class="ui-score">匹配 4 岗</span></div>' +
            '<div class="ui-bubble" style="margin-top:6px;margin-bottom:0;">每条结果均对应原始招聘说明，<br>超出范围不作编造。</div>' +
          '</div>' +
          '<h2 class="nm-card-h2">历史岗位随时检索，有据可查</h2>' +
          '<p class="nm-card-p">概览已完成。接下来通过 5 步示例，<br>完整体验主要功能。</p>'
        );
      }
    }
  ];

  // ========================================================================
  // STATE MACHINE, LIVE DOM OBSERVER & INSTANT RENDERING
  // ========================================================================
  let agentResultCommit = false;
  let lastAutoScrollKey = '';
  const tour = {
    mode: 'entry1',
    checklistOpen: false,
    activeTourId: null,
    stepIdx: 0,
    activeSubKey: null,
    completed: loadCompleted(),
    prevStateBeforeEnd: null,
    autoPlay: false,
    autoPlayTimer: null,
    mobileOpen: false,
    mobilePhase: 'overview', // 'overview' | 'guided' | 'closing' | 'sandbox'
    mobileSlideIdx: 0,
    mobileGuideStep: 1,
    mobilePlanRunning: false,
    mobileFavSynced: false,
    mobileKbStage: 'init',   // 'init' | 'ready' | 'filtered'
    mobileKbQuery: '',
    mobileKbTotal: 6,
    mobileDraftText: '您好，关注到贵司「制造业 AI 实施专家」岗位。我具备工业工程（IE）与离散制造数字化落地经验，熟悉 PMC 排产与现场交付，希望能进一步沟通！',
    mobileInitialized: false
  };

  const elBackdrop = document.getElementById('jpBackdropLayer');
  const elSpotSvg = document.getElementById('jp-spotlight-svg');
  const elMaskHole = document.getElementById('jpMaskHole');
  const elRing = document.getElementById('jp-spotlight-ring');
  const elBeacon = document.getElementById('jp-beacon-dot');
  const elArrowPath = document.getElementById('jpBronzeArrow');
  const elEvidencePath = document.getElementById('jpEvidenceLine');
  const elModalWrap = document.getElementById('jpModalWrap');
  const elModalCard = document.getElementById('jpModalCard');
  const elTooltip = document.getElementById('jp-tour-tooltip');
  const elTipInner = document.getElementById('jpTooltipInner');
  const elAutoplayBar = document.getElementById('jpAutoplayBar');
  const elAutoplayFill = document.getElementById('jpAutoplayFill');
  const elChecklist = document.getElementById('jp-tour-checklist');
  const elClList = document.getElementById('jpClList');
  const elClFill = document.getElementById('jpClFill');
  const elClPct = document.getElementById('jpClPct');
  const elClReset = document.getElementById('jpClResetBtn');
  const elLauncher = document.getElementById('jp-tour-launcher');
  const elLauncherPct = document.getElementById('jpLauncherPct');

  const elMobTour = document.getElementById('jp-mobile-tour');
  const elMobProg = document.getElementById('jpmProgressBar');
  const elMobStage = document.getElementById('jpmStage');
  const elMobFooter = elMobTour ? elMobTour.querySelector('.jpm-footer') : null;
  const elMobPrev = document.getElementById('jpmPrevBtn');
  const elMobNext = document.getElementById('jpmNextBtn');
  const elMobCount = document.getElementById('jpmSlideCount');
  const elMobSheet = document.getElementById('jp-mobile-guide-sheet');
  const elMobGsTitle = document.getElementById('jpmGsTitle');
  const elMobGsDesc = document.getElementById('jpmGsDesc');
  const elMobGsAction = document.getElementById('jpmGsActionBtn');
  const elMobDrawerBg = document.getElementById('jp-mobile-drawer-backdrop');
  const elSidebar = document.getElementById('sidebar');

  // Wrap Stage 1/3 Notion shell + append dedicated Stage 2 guided shell inside #jp-mobile-tour
  let elMobNotionShell = document.getElementById('jpmNotionShell');
  let elMobGuidedShell = document.getElementById('jpmGuidedShell');
  let elMobEvalModal = document.getElementById('jpmEvalModal');
  let elMobToast = document.getElementById('jpmMobToast');
  if (elMobTour && elMobProg && elMobStage) {
    if (!document.getElementById('jpmSheet')) {
      const sheet = document.createElement('div');
      sheet.className = 'jpm-sheet';
      sheet.id = 'jpmSheet';
      elMobTour.insertBefore(sheet, elMobFooter || elMobTour.firstChild);
      sheet.appendChild(elMobProg);
      sheet.appendChild(elMobStage);
    }
    if (!elMobNotionShell) {
      elMobNotionShell = document.createElement('div');
      elMobNotionShell.className = 'jpm-notion-shell';
      elMobNotionShell.id = 'jpmNotionShell';
      const sheetEl = document.getElementById('jpmSheet');
      if (sheetEl) elMobTour.insertBefore(elMobNotionShell, sheetEl);
      else elMobTour.appendChild(elMobNotionShell);
      if (sheetEl) elMobNotionShell.appendChild(sheetEl);
      if (elMobFooter) elMobNotionShell.appendChild(elMobFooter);
    }
    if (!elMobGuidedShell) {
      elMobGuidedShell = document.createElement('div');
      elMobGuidedShell.className = 'jpm-guided-shell is-hidden';
      elMobGuidedShell.id = 'jpmGuidedShell';
      elMobGuidedShell.innerHTML =
        '<header class="g-appbar">' +
          '<span class="g-appbar-title" id="jpmGAppTitle">工作台</span>' +
          '<span class="g-step-badge" id="jpmGStepBadge">实操引导 · 1 / 5</span>' +
        '</header>' +
        '<section class="g-banner">' +
          '<div class="g-banner-top">' +
            '<div class="g-dots" id="jpmGDots"></div>' +
            '<button class="g-back-btn" id="jpmGBackBtn" type="button">← 上一步</button>' +
          '</div>' +
          '<div class="g-banner-title" id="jpmGTitle"></div>' +
          '<div class="g-banner-desc" id="jpmGDesc"></div>' +
        '</section>' +
        '<main class="app-body" id="jpmGBody"></main>';
      elMobTour.appendChild(elMobGuidedShell);
    }
    if (!elMobEvalModal) {
      elMobEvalModal = document.createElement('div');
      elMobEvalModal.className = 'm-modal-overlay';
      elMobEvalModal.id = 'jpmEvalModal';
      elMobEvalModal.innerHTML =
        '<div class="m-modal">' +
          '<div class="m-modal-head">' +
            '<div>' +
              '<div style="font-size:14.5px;font-weight:800;color:#163125;">制造业 AI 实施专家</div>' +
              '<div style="font-size:11.5px;color:#66736c;">联科智造科技 · 苏州 · 28-38K · 91 分</div>' +
            '</div>' +
            '<button class="btn btn-sm" id="jpmCloseEvalBtn" type="button">关闭</button>' +
          '</div>' +
          '<div class="m-modal-body">' +
            '<div class="card" style="background:#f4f9f6;border-color:#d4e5dd;">' +
              '<div class="card-head">匹配理由（为什么评 91 分）</div>' +
              '<p class="muted">1. 离散制造 PMC 排产与 MES 现场落地经验高度贴合。<br>2. 具备工业 AI 场景拆解与客户交付背景。</p>' +
            '</div>' +
            '<div class="card">' +
              '<div class="card-head">JD 原文摘录</div>' +
              '<p class="muted">深入离散制造与装备制造客户现场，诊断生产计划（PMC）、排产调度及工艺流转痛点，协同研发完成工业 AI 应用交付。</p>' +
            '</div>' +
          '</div>' +
          '<div class="m-modal-foot">' +
            '<button class="btn" style="flex:1;" id="jpmSkipJobBtn" type="button">暂不考虑</button>' +
            '<button class="btn btn-primary is-hot" style="flex:1.4;" id="jpmAdvanceJobBtn" type="button">加入拟沟通</button>' +
          '</div>' +
        '</div>';
      elMobTour.appendChild(elMobEvalModal);
    }
    if (!elMobToast) {
      elMobToast = document.createElement('div');
      elMobToast.className = 'nm-toast';
      elMobToast.id = 'jpmMobToast';
      elMobTour.appendChild(elMobToast);
    }
  }
  const elMobAppbar = document.getElementById('jp-mobile-appbar');
  const elMobGsDots = null;
  const elMobGsBackBtn = null;

  function isMobileViewport() { return window.innerWidth <= 768; }
  function getTour(id) { return TOURS.find(function (t) { return t.id === id; }) || TOURS[0]; }
  function getProgressPct() { return Math.round((tour.completed.size / TOURS.length) * 100); }

  function stopAutoPlay() {
    if (tour.autoPlayTimer) { clearTimeout(tour.autoPlayTimer); tour.autoPlayTimer = null; }
    elAutoplayBar.classList.remove('is-active');
    elAutoplayFill.style.transition = 'none';
    elAutoplayFill.style.width = '0%';
  }

  function startAutoPlay(ms) {
    stopAutoPlay();
    if (!tour.autoPlay) return;
    elAutoplayBar.classList.add('is-active');
    elAutoplayFill.style.transition = 'none';
    elAutoplayFill.style.width = '0%';
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        elAutoplayFill.style.transition = 'width ' + ms + 'ms linear';
        elAutoplayFill.style.width = '100%';
      });
    });
    const route = tour.activeTourId, idx = tour.stepIdx;
    tour.autoPlayTimer = setTimeout(function () {
      if (tour.mode === 'step' && tour.autoPlay && !tour.checklistOpen && tour.activeTourId === route && tour.stepIdx === idx) nextStep();
    }, ms);
  }

  function renderChecklist() {
    const pct = getProgressPct();
    elClFill.style.width = pct + '%';
    elClPct.textContent = pct + '%';
    elLauncherPct.textContent = pct + '%';
    elClReset.style.display = pct > 0 ? 'inline-flex' : 'none';

    elClList.innerHTML = TOURS.map(function (t) {
      const done = tour.completed.has(t.id);
      const active = tour.activeTourId === t.id && tour.mode === 'step';
      return (
        '<button type="button" class="jp-cl-item ' + (done ? 'is-done ' : '') + (active ? 'is-active' : '') + '" data-jp-tour="' + t.id + '">' +
          '<span class="jp-cl-check" aria-hidden="true">' + (done ? '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>' : '') + '</span>' +
          '<span class="jp-cl-item-text">' +
            '<span class="jp-cl-item-name">' + t.title + '</span>' +
            '<span class="jp-cl-item-sub">' + t.subtitle + '</span>' +
          '</span>' +
        '</button>'
      );
    }).join('');
  }

  function finishToHome() {
    lastAutoScrollKey = '';
    window.jpGuideLeaveKB(false);routeResume.clear();clearShowcaseTimers();
    stopAutoPlay();
    closeBusinessModals();
    if (isMobileViewport()) { enterMobileApp('workbench'); return; }
    tour.mode = 'sandbox';
    tour.checklistOpen = false;
    goNav('workbench');
    renderDesktopState();
  }

  function clearOverlays() {
    lastAutoScrollKey = '';
    delete document.body.dataset.b03Guide;
    elBackdrop.classList.remove('is-visible', 'is-blocking', 'is-overview');
    elSpotSvg.classList.remove('is-visible');
    elRing.classList.remove('is-visible');
    elBeacon.classList.remove('is-visible');
    elArrowPath.setAttribute('d', '');
    elEvidencePath.setAttribute('d', '');
    elModalWrap.classList.remove('is-open');
    elTooltip.classList.remove('is-open', 'has-showcase', 'is-overview-tour');
    stopAutoPlay();
    clearShowcaseTimers();
  }

  function applyHoleRect(h) {
    elMaskHole.setAttribute('x', h.x.toFixed(1));
    elMaskHole.setAttribute('y', h.y.toFixed(1));
    elMaskHole.setAttribute('width', Math.max(0, h.w).toFixed(1));
    elMaskHole.setAttribute('height', Math.max(0, h.h).toFixed(1));
    elMaskHole.setAttribute('rx', h.r.toFixed(1));
    elMaskHole.setAttribute('ry', h.r.toFixed(1));
    elRing.style.left = h.x.toFixed(1) + 'px';
    elRing.style.top = h.y.toFixed(1) + 'px';
    elRing.style.width = Math.max(0, h.w).toFixed(1) + 'px';
    elRing.style.height = Math.max(0, h.h).toFixed(1) + 'px';
    elRing.style.borderRadius = h.r.toFixed(1) + 'px';
    elBeacon.style.left = h.x.toFixed(1) + 'px';
    elBeacon.style.top = (h.y + h.h / 2).toFixed(1) + 'px';
  }

  function rectOverlapArea(a, b) {
    const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
    const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    return x * y;
  }

  function placeTooltipSmart(targetRect, view) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const tw = elTooltip.offsetWidth || 320;
    const th = elTooltip.offsetHeight || 190;
    const margin = 16;
    const gap = 14;
    // PUBLIC-01-DESKTOP-NO-FLASH-3: overview cards without a target element and prefer bottom-right are
    // pinned with CSS right/bottom so card size changes never re-compute left/top (no 1-frame jump).
    if (view && view.mode === 'overview' && view.prefer === 'bottom-right' && (view.target === null || view.target === undefined)) {
      const anchorKey = (document.getElementById('viewRoot')?.dataset.jpRenderedNav || '') + ':' + tour.activeTourId;
      elTooltip.dataset.jpAnchorKey = anchorKey;
      elTooltip.dataset.jpAnchor = 'bottom-right';
      elTooltip.style.left = 'auto';
      elTooltip.style.top = 'auto';
      elTooltip.style.right = '24px';
      elTooltip.style.bottom = '24px';
      const pinned = elTooltip.getBoundingClientRect();
      return { left: pinned.left, top: pinned.top, right: pinned.right, bottom: pinned.bottom };
    }
    if (view && view.keepPos && elTooltip.style.left && elTooltip.style.top) {
      const kl = parseFloat(elTooltip.style.left), kt = parseFloat(elTooltip.style.top);
      if (Number.isFinite(kl) && Number.isFinite(kt)) {
        return { left: kl, top: kt, right: kl + tw, bottom: kt + th };
      }
    }

    const launcherRect = elLauncher.getBoundingClientRect();
    const protectedRects = launcherRect.width ? [launcherRect] : [];
    {const sb=elSidebar?.getBoundingClientRect();if(sb?.width)protectedRects.push(sb);}
    if (targetRect) {
      protectedRects.push({
        left: targetRect.left - 8, top: targetRect.top - 8,
        right: targetRect.right + 8, bottom: targetRect.bottom + 8
      });
    }
    if (view && Array.isArray(view.avoid)) {
      view.avoid.forEach(function (sel) {
        document.querySelectorAll(sel).forEach(function (el) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) {
            protectedRects.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
          }
        });
      });
    }

    function clampPos(x, y) {
      return {
        left: Math.max(margin, Math.min(x, vw - tw - margin)),
        top: Math.max(margin, Math.min(y, vh - th - margin))
      };
    }

    const candidates = [];
    if (targetRect) {
      const cx = targetRect.left + targetRect.width / 2 - tw / 2;
      const cy = targetRect.top + targetRect.height / 2 - th / 2;
      const map = {
        right: clampPos(targetRect.right + gap, cy),
        left: clampPos(targetRect.left - tw - gap, cy),
        bottom: clampPos(cx, targetRect.bottom + gap),
        top: clampPos(cx, targetRect.top - th - gap),
        'bottom-right': clampPos(vw - tw - 24, vh - th - 24),
        'bottom-left': clampPos(260, vh - th - 24)
      };
      const order = view.prefer && map[view.prefer]
        ? [view.prefer, 'bottom-right', 'left', 'right', 'bottom', 'top', 'bottom-left']
        : ['left', 'right', 'bottom-right', 'bottom', 'top', 'bottom-left'];
      if (view && Array.isArray(view.avoid)) {
        view.avoid.forEach(function (sel) {
          const el = document.querySelector(sel);
          if (!el) return;
          const ar = el.getBoundingClientRect();
          if (ar.width <= 0 || ar.height <= 0) return;
          const outGap = 12;
          candidates.push({ key: 'out-bottom', pos: clampPos(cx, ar.bottom + outGap) });
          candidates.push({ key: 'out-right', pos: clampPos(ar.right + outGap, cy) });
          candidates.push({ key: 'out-top', pos: clampPos(cx, ar.top - th - outGap) });
          candidates.push({ key: 'out-left', pos: clampPos(ar.left - tw - outGap, cy) });
          candidates.push({ key: 'out-top-right', pos: clampPos(ar.right - tw, ar.top - th - outGap) });
          candidates.push({ key: 'out-bottom-right', pos: clampPos(ar.right - tw, ar.bottom + outGap) });
        });
      }
      order.forEach(function (k) { if (map[k]) candidates.push({ key: k, pos: map[k] }); });
      {const sx=Math.max(margin,(elSidebar?.getBoundingClientRect().right||0)+margin);[sx,vw-tw-margin,cx].forEach(x=>[margin,vh-th-margin,targetRect.bottom+gap,targetRect.top-th-gap].forEach(y=>candidates.push({key:'safe',pos:clampPos(x,y)})));}
    } else {
      if (view.prefer === 'bottom-left') candidates.push({ key: 'bottom-left', pos: clampPos(260, vh - th - 24) });
      candidates.push({ key: 'bottom-right', pos: clampPos(vw - tw - 24, vh - th - 24) });
      candidates.push({ key: 'top-right', pos: clampPos(vw - tw - 24, 72) });
    }

    const anchorKey = (document.getElementById('viewRoot')?.dataset.jpRenderedNav || '') + ':' + tour.activeTourId;
    const previousAnchor = elTooltip.dataset.jpAnchorKey === anchorKey ? elTooltip.dataset.jpAnchor : '';
    let best = candidates[0];
    let bestScore = Infinity;
    candidates.forEach(function (c, idx) {
      const box = { left: c.pos.left, top: c.pos.top, right: c.pos.left + tw, bottom: c.pos.top + th };
      let overlap = 0;
      protectedRects.forEach(function (pr) { overlap += rectOverlapArea(box, pr); });
      const dx=targetRect?Math.max(targetRect.left-box.right,box.left-targetRect.right,0):0;
      const dy=targetRect?Math.max(targetRect.top-box.bottom,box.top-targetRect.bottom,0):0;
      const score=overlap*100+Math.hypot(dx,dy)+idx-(c.key===previousAnchor?0.5:0);
      if (score < bestScore) { bestScore = score; best = c; }
    });

    elTooltip.dataset.jpAnchorKey = anchorKey; elTooltip.dataset.jpAnchor = best.key;
    elTooltip.style.right = '';
    elTooltip.style.bottom = '';
    elTooltip.style.left = best.pos.left.toFixed(1) + 'px';
    elTooltip.style.top = best.pos.top.toFixed(1) + 'px';
    return { left: best.pos.left, top: best.pos.top, right: best.pos.left + tw, bottom: best.pos.top + th };
  }

  function drawBronzeArrow(tipBox, targetRect) {
    if (!tipBox || !targetRect) { elArrowPath.setAttribute('d', ''); return; }
    const tcx = targetRect.left + targetRect.width / 2;
    const tcy = targetRect.top + targetRect.height / 2;
    const bcx = tipBox.left + (tipBox.right - tipBox.left) / 2;
    const bcy = tipBox.top + (tipBox.bottom - tipBox.top) / 2;
    let sx, sy, ex, ey;
    if (tipBox.right < targetRect.left) {
      sx = tipBox.right + 4; sy = bcy; ex = targetRect.left - 8; ey = tcy;
    } else if (tipBox.left > targetRect.right) {
      sx = tipBox.left - 4; sy = bcy; ex = targetRect.right + 8; ey = tcy;
    } else if (tipBox.top > targetRect.bottom) {
      sx = bcx; sy = tipBox.top - 4; ex = tcx; ey = targetRect.bottom + 8;
    } else {
      sx = bcx; sy = tipBox.bottom + 4; ex = tcx; ey = targetRect.top - 8;
    }
    const mx = (sx + ex) / 2;
    const my = (sy + ey) / 2 - 18;
    elArrowPath.setAttribute('d', 'M ' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ' Q ' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1));
  }

  function drawEvidenceLine(pair) {
    if (!pair || pair.length !== 2) { elEvidencePath.setAttribute('d', ''); return; }
    const a = document.querySelector(pair[0]);
    const b = document.querySelector(pair[1]);
    if (!a || !b) { elEvidencePath.setAttribute('d', ''); return; }
    const ra = a.getBoundingClientRect();
    const rb = b.getBoundingClientRect();
    if (ra.width === 0 || rb.width === 0) { elEvidencePath.setAttribute('d', ''); return; }
    const sx = ra.left + 8, sy = ra.top + Math.min(ra.height / 2, 70);
    const ex = rb.right - 8, ey = rb.top + Math.min(rb.height / 2, 55);
    const cx = (sx + ex) / 2, cy = Math.min(sy, ey) - 34;
    elEvidencePath.setAttribute('d', 'M ' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ' Q ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1));
  }

  function resolveStepView(step) {
    if (typeof step.resolveSubState === 'function') {
      const sub = step.resolveSubState();
      return Object.assign({}, step, sub);
    }
    return Object.assign({ subKey: 'default', cue: '点击高亮按钮' }, step);
  }

  function renderDesktopState(options) {
    if (isMobileViewport()) return;
    if (tour.mode !== 'step') lastAutoScrollKey = '';
    // Commit the next state without tearing down the visible guide first.
    stopAutoPlay();
    clearShowcaseTimers();
    document.body.dataset.jpGuideActive = String(tour.mode === 'step' && !tour.checklistOpen);
    document.body.dataset.jpAgentGuide = String(tour.mode === 'step' && tour.activeTourId === 'agent_flow' && !tour.checklistOpen);
    elModalWrap.classList.toggle('is-initial', tour.mode === 'entry1');
    const modalMode = ['entry1', 'closing', 'end', 'portfolio'].includes(tour.mode);
    if (!modalMode) elModalWrap.classList.remove('is-open');
    if (tour.mode !== 'step' || tour.checklistOpen) {
      elTooltip.classList.remove('is-open', 'has-showcase', 'is-overview-tour');
      elSpotSvg.classList.remove('is-visible');
      elRing.classList.remove('is-visible');
      elBeacon.classList.remove('is-visible');
      elArrowPath.setAttribute('d', '');
      elEvidencePath.setAttribute('d', '');
      elBackdrop.classList.toggle('is-visible', modalMode);
      elBackdrop.classList.toggle('is-blocking', modalMode);
      elBackdrop.classList.remove('is-overview');
    }
    renderChecklist();
    syncBizModalBackdrop();

    const showLauncher = (tour.mode !== 'entry1' && tour.mode !== 'end' && tour.mode !== 'portfolio');
    elLauncher.classList.toggle('is-visible', showLauncher);
    elChecklist.classList.toggle('is-open', tour.checklistOpen && showLauncher);

    if (tour.mode === 'entry1') {
      elBackdrop.classList.add('is-visible', 'is-blocking');
      elModalWrap.classList.add('is-open');
      elModalCard.innerHTML =
        '<div class="jp-modal-topbar"><span></span><button type="button" class="jp-icon-btn" data-jp-act="open-end" aria-label="关闭">✕</button></div>' +
        '<div class="jp-modal-body">' +
          HERO_FLOW_SVG +
          '<h1 class="jp-modal-h1" style="font-size:27px;line-height:36px;">JobPilot · AI 求职助手</h1>' +
          '<p class="jp-modal-p">帮你找岗、分析岗位是否适合你，并准备招呼语。</p>' +
          '<div class="jp-modal-subnote">匿名模拟 · 可随时切换或退出导览</div>' +
        '</div>' +
        '<div class="jp-modal-actions" style="flex-direction:column;gap:8px;">' +
          '<button type="button" class="jp-btn jp-btn-primary" data-jp-act="enter-checklist" style="min-width:148px;height:38px;">开始体验</button>' +
          '<button type="button" class="jp-btn jp-btn-ghost" data-jp-act="free-explore">直接自由体验</button>' +
        '</div>';
      return;
    }

    if (tour.mode === 'sandbox') {
      if (!document.documentElement.hasAttribute('data-jp-initializing')) persistTourState();
      return;
    }

    if (tour.mode === 'step') {
      const t = getTour(tour.activeTourId), step = t.steps[tour.stepIdx];
      const desiredNav = (t.id === 'manual_flow' && manualJoined) ? 'comm' : step?.nav;
      const sameNav = document.getElementById('viewRoot')?.dataset.jpRenderedNav === desiredNav;
      if (tour.checklistOpen) {
        if (!document.documentElement.hasAttribute('data-jp-initializing')) persistTourState();
        return;
      }
      renderActiveStep(!(options?.resume && sameNav));
      if (options?.resume && sameNav && tour.autoPlay && step.autoPlayMs) startAutoPlay(step.autoPlayMs);
      if (!document.documentElement.hasAttribute('data-jp-initializing')) persistTourState();
      return;
    }

    if (tour.mode === 'closing') {
      const t = getTour(tour.activeTourId);
      elBackdrop.classList.add('is-visible', 'is-blocking');
      elModalWrap.classList.add('is-open');

      let cTitle = t.closingTitle;
      let cBody = t.closingBody;
      let cValues = t.valuePoints;
      let cNextId = t.nextTourId;
      let cNextLabel = t.nextTourLabel;

      // V3.7: Scoped KB closing — never falsely claim full core walkthrough completed
      if (t.id === 'kb_eval_flow') {
        const allCoreDone = tour.completed.has('agent_flow') && tour.completed.has('manual_flow') && tour.completed.has('kb_eval_flow');
        if (!allCoreDone) {
          cTitle = '知识库体验结束';
          cBody = '你可以查看历史岗位的依据，也可以评测检索效果。';
          cValues = [
            ['RAG', '查找历史岗位，查看原文依据'],
            ['Evals', '检查查到的岗位是否符合要求']
          ];
          if (!tour.completed.has('agent_flow')) {
            cNextId = 'agent_flow';
            cNextLabel = '体验 Agent';
          } else if (!tour.completed.has('manual_flow')) {
            cNextId = 'manual_flow';
            cNextLabel = '体验手动选岗';
          }
        }
      }

      const valHtml = Array.isArray(cValues)
        ? '<div class="jp-value-list">' + cValues.map(function (vp) {
            return '<div class="jp-value-row"><strong>' + vp[0] + '</strong><span>' + vp[1] + '</span></div>';
          }).join('') + '</div>'
        : '';
      elModalCard.innerHTML =
        '<div class="jp-modal-topbar"><span></span><button type="button" class="jp-icon-btn" data-jp-act="open-end" aria-label="关闭">✕</button></div>' +
        '<div class="jp-modal-body">' +
          '<div class="jp-modal-emblem">' + EMBLEM_SVG + '</div>' +
          '<div class="jp-modal-pill">体验进度 ' + getProgressPct() + '%</div>' +
          '<h2 class="jp-modal-h2">' + cTitle + '</h2>' +
          '<p class="jp-modal-p">' + cBody + '</p>' +
          valHtml +
        '</div>' +
        '<div class="jp-modal-actions">' +
          '<button type="button" class="jp-btn jp-btn-secondary" data-jp-act="step-back" aria-label="返回上一步">←</button>' +
          (cNextId
            ? '<button type="button" class="jp-btn jp-btn-primary" data-jp-act="jump-tour" data-tour-id="' + cNextId + '">' + cNextLabel + '</button>'
            : '<button type="button" class="jp-btn jp-btn-primary" data-jp-act="finish-to-home">' + cNextLabel + '</button>') +
          (cNextId
            ? '<button type="button" class="jp-btn jp-btn-secondary" data-jp-act="more-demos">其他路线</button>'
            : '<button type="button" class="jp-btn jp-btn-secondary" data-jp-act="open-portfolio">项目作品集 ↗</button>') +
        '</div>';
      return;
    }

    if (tour.mode === 'end') {
      elBackdrop.classList.add('is-visible', 'is-blocking');
      elModalWrap.classList.add('is-open');
      elModalCard.innerHTML =
        '<div class="jp-modal-topbar"><button type="button" class="jp-icon-btn" data-jp-act="back-to-tour" aria-label="返回导览">←</button><span></span></div>' +
        '<div class="jp-modal-body" style="padding-top:8px;">' +
          '<div class="jp-modal-emblem">' + EMBLEM_SVG + '</div>' +
          '<h2 class="jp-modal-h2">从找岗到准备沟通</h2>' +
          '<p class="jp-modal-p">返回首页自由体验，或查看项目作品集。</p>' +
        '</div>' +
        '<div class="jp-modal-actions">' +
          '<button type="button" class="jp-btn jp-btn-secondary" data-jp-act="finish-to-home">返回首页体验</button>' +
          '<button type="button" class="jp-btn jp-btn-primary" data-jp-act="more-demos">打开清单</button>' +
          '<button type="button" class="jp-btn jp-btn-secondary" data-jp-act="open-portfolio">项目作品集 ↗</button>' +
        '</div>';
      return;
    }

    if (tour.mode === 'portfolio') {
      elBackdrop.classList.add('is-visible', 'is-blocking');
      elModalWrap.classList.add('is-open');
      elModalCard.innerHTML =
        '<div class="jp-modal-topbar"><button type="button" class="jp-icon-btn" data-jp-act="back-to-tour" aria-label="返回">←</button><button type="button" class="jp-icon-btn" data-jp-act="free-explore" aria-label="关闭">✕</button></div>' +
        '<div class="jp-modal-body" style="padding-top:6px;">' +
          '<div class="jp-modal-pill">独立项目作品集</div>' +
          '<h2 class="jp-modal-h2">JobPilot 项目作品集</h2>' +
          '<p class="jp-modal-p">这是模拟体验。作品集介绍产品设计、AI 评测和实际工程。</p>' +
          '<div class="jp-portfolio-card-grid">' +
            '<div class="jp-port-stat"><strong>产品设计与交互</strong><span>七个模块及使用流程</span></div>' +
            '<div class="jp-port-stat"><strong>RAG 与 Evals</strong><span>岗位检索与效果评测</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="jp-modal-actions">' +
          '<button type="button" class="jp-btn jp-btn-primary" data-jp-act="finish-to-home">返回首页体验</button>' +
          '<button type="button" class="jp-btn jp-btn-secondary" data-jp-act="more-demos">打开清单</button>' +
        '</div>';
      return;
    }
  }

  function renderTooltipContent(t, view) {
    document.body.dataset.b02Modal=String(t.id==='kb_eval_flow' && ['confirm-freeze','confirm-formal','other-modal'].includes(view.subKey));
    const total = t.steps.length;
    const isLast = tour.stepIdx === total - 1;
    const showAutoBtn = (t.id === 'modules_overview');
    const isAction = (view.mode === 'action' || view.mode === 'waiting');
    const actBadge = view.actTag
      ? '<span class="jp-tip-act-tag ' + (view.actAux ? 'is-aux' : '') + '">' + view.actTag + '</span>'
      : '';

    elTooltip.classList.toggle('has-showcase', !!view.showcase);
    elTooltip.classList.toggle('is-overview-tour', t.id === 'modules_overview');
    const showcaseHtml = view.showcase ? buildShowcaseHtml(view.showcase) : '';
    elTipInner.classList.remove('is-anim');
    elTipInner.innerHTML =
      '<div class="jp-tip-head">' +
        '<span class="jp-tip-kicker">' + actBadge + view.kicker + '</span>' +
        '<div class="jp-tip-head-actions">' +
          (showAutoBtn ? '<button type="button" class="jp-btn jp-btn-ghost" data-jp-act="toggle-autoplay" style="font-size:12px;height:26px;padding:0 7px;">' + (tour.autoPlay ? '⏸ 暂停' : '▶ 播放') + '</button>' : '') +
          '<button type="button" class="jp-icon-btn" data-jp-act="open-end" aria-label="退出导览">✕</button>' +
        '</div>' +
      '</div>' +
      '<div class="jp-tip-body">' +
        '<h3 class="jp-tip-title">' + view.title + '</h3>' +
        '<p class="jp-tip-text">' + view.body + '</p>' +
        showcaseHtml +
      '</div>' +
      '<div class="jp-tip-foot">' +
        '<button type="button" class="jp-btn jp-btn-secondary" data-jp-act="step-back" style="height:32px;padding:0 12px;font-size:13.5px;">上一步</button>' +
        '<span class="jp-step-counter">' + (view.b02Stage ? view.b02Stage + ' / 5' : (tour.stepIdx + 1) + ' / ' + total) + '</span>' +
        (isAction
          ? (view.allowSkip?'<button type="button" class="jp-btn jp-btn-secondary" data-jp-act="step-next">结束（未复制）</button>':'<span class="jp-tip-action-cue">' + (view.cue || '点击高亮按钮') + '</span>')
          : '<button type="button" class="jp-btn jp-btn-primary" data-jp-act="step-next" style="height:32px;padding:0 13px;font-size:13.5px;">' + (view.subKey==='review-draft'?'下一步':isLast ? '完成' : '下一步') + '</button>') +
      '</div>';
    // PUBLIC-01-DESKTOP-NO-FLASH-2: desktop never forces a synchronous reflow / is-anim fade before repositioning.
    if (!view.suppressTipFade && isMobileViewport()) {
      void elTipInner.offsetWidth;
      elTipInner.classList.add('is-anim');
    }
    if (view.showcase) startShowcasePlayback(elTipInner, view.showcase, false);
    else clearShowcaseTimers();
  }

  function renderActiveStep(runHooks) {
    const t = getTour(tour.activeTourId);
    let step = t.steps[tour.stepIdx];
    if (!step) return;

    if (tour.checklistOpen) {
      elTooltip.classList.remove('is-open');
      elSpotSvg.classList.remove('is-visible');
      elBackdrop.classList.remove('is-visible', 'is-overview');
      elRing.classList.remove('is-visible');
      elBeacon.classList.remove('is-visible');
      elArrowPath.setAttribute('d', '');
      elEvidencePath.setAttribute('d', '');
      return;
    }

    if (runHooks) {
      guideInternalClick++;
      try {
        const desiredNav = (t.id === 'manual_flow' && manualJoined) ? 'comm' : step.nav;
        if (desiredNav) goNav(desiredNav);
        if (typeof step.beforeEnter === 'function') step.beforeEnter();
      } finally { guideInternalClick--; }
    }

    const view = resolveStepView(step);
    tour.activeSubKey = view.subKey;
    renderTooltipContent(t, view);
    elTooltip.classList.add('is-open');

    // Resolve and place all layers together after synchronous business rendering.
    positionCurrentStep(view);
    const activeId = tour.activeTourId, activeIdx = tour.stepIdx;
    requestAnimationFrame(function () {
      if (tour.mode !== 'step' || tour.checklistOpen || tour.activeTourId !== activeId || tour.stepIdx !== activeIdx) return;
      syncLiveStep();
      if (runHooks && tour.autoPlay && step.autoPlayMs) startAutoPlay(step.autoPlayMs);
    });
  }

  function positionCurrentStep(view) {
    if (tour.mode !== 'step' || tour.checklistOpen || isMobileViewport()) {
      if (tour.mode !== 'step' || tour.checklistOpen) lastAutoScrollKey = '';
      return;
    }
    syncBizModalBackdrop();

    let targetEl = view.target ? document.querySelector(view.target) : null;
    const autoScrollKey = tour.activeTourId + ':' + tour.stepIdx + ':' + (view.subKey || '') + ':' + (view.target || '');
    if (targetEl && autoScrollKey !== lastAutoScrollKey) {
      lastAutoScrollKey = autoScrollKey;
      const r0 = targetEl.getBoundingClientRect();
      if (r0.top < 12 || r0.bottom > window.innerHeight - 12) {
        // PUBLIC-01-DESKTOP-NO-FLASH: only scroll the nearest inner scrollable ancestor (overflow-y auto/scroll).
        // Never call scrollIntoView here: it may chain-scroll the outer iframe / ModelScope host page.
        let scroller = targetEl.parentElement;
        while (scroller && scroller !== document.body && scroller !== document.documentElement) {
          const oy = getComputedStyle(scroller).overflowY;
          if ((oy === 'auto' || oy === 'scroll') && scroller.scrollHeight > scroller.clientHeight + 1) break;
          scroller = scroller.parentElement;
        }
        if (scroller && scroller !== document.body && scroller !== document.documentElement) {
          const cRect = scroller.getBoundingClientRect();
          const delta = (r0.top + r0.height / 2) - (cRect.top + cRect.height / 2);
          const maxTop = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
          scroller.scrollTop = Math.max(0, Math.min(maxTop, scroller.scrollTop + delta));
        } else {
          // PUBLIC-01-DESKTOP-KB-AUTOSCROLL: root-document pages (e.g. kb_eval_flow 3/5 label-*) have no inner
          // scroll container. Scroll document.scrollingElement directly (sync, no scrollIntoView) once per step.
          const docEl = document.scrollingElement || document.documentElement;
          let delta = 0;
          if (r0.bottom > window.innerHeight - 12) delta = r0.bottom - (window.innerHeight - 72);
          else if (r0.top < 12) delta = r0.top - 72;
          const maxTop = Math.max(0, docEl.scrollHeight - docEl.clientHeight);
          docEl.scrollTop = Math.max(0, Math.min(maxTop, docEl.scrollTop + delta));
        }
      }
    }

    targetEl = view.target ? document.querySelector(view.target) : null;
    let targetRect = null;

    if (view.mode === 'overview' || !targetEl || !targetEl.getClientRects().length || targetEl.getBoundingClientRect().width <= 0 || targetEl.getBoundingClientRect().height <= 0) {
      elSpotSvg.classList.remove('is-visible');
      elRing.classList.remove('is-visible');
      elBeacon.classList.remove('is-visible');
      // A01: an overview/waiting step is not a modal; keep the actual product readable.
      elBackdrop.classList.remove('is-visible', 'is-overview', 'is-blocking');
    } else if (targetEl) {
      elBackdrop.classList.remove('is-visible', 'is-overview', 'is-blocking');
      const r = targetEl.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        const pad = view.mode === 'action' ? 6 : 4;
        const cs = getComputedStyle(targetEl);
        const rawR = parseFloat(cs.borderTopLeftRadius) || 8;
        const hole = {
          x: Math.max(4, r.left - pad),
          y: Math.max(4, r.top - pad),
          w: r.width + pad * 2,
          h: r.height + pad * 2,
          r: Math.min(rawR + 2, (r.width + pad * 2) / 2, (r.height + pad * 2) / 2)
        };
        elSpotSvg.classList.add('is-visible');
        elRing.classList.add('is-visible');
        elBeacon.classList.toggle('is-visible', view.mode === 'action');
        applyHoleRect(hole);
        targetRect = { left: hole.x, top: hole.y, right: hole.x + hole.w, bottom: hole.y + hole.h, width: hole.w, height: hole.h };
      }
    } else {
      elSpotSvg.classList.remove('is-visible');
      elRing.classList.remove('is-visible');
      elBeacon.classList.remove('is-visible');
      elBackdrop.classList.remove('is-visible', 'is-overview', 'is-blocking');
    }

    elBeacon.classList.remove('is-visible');
    if(tour.activeTourId==='kb_eval_flow'){
      if(view.subKey.startsWith('label-')) view.avoid=['.p3-q-title','.p034-jd'];
      if(view.subKey==='read') { view.avoid=['#dualModalOverlay .dual-modal']; view.prefer='right'; }
      if(view.subKey==='candidate') {view.avoid=['.p07-panel','.p07-steps'];clearStaleToast();}
      if(view.subKey==='result-reviewed') { view.avoid=[]; view.prefer='bottom-right'; }
      const b=document.getElementById('p3FreezeCandBtn');if(b&&view.subKey==='candidate'&&!b.disabled)b.textContent='用 10 道新题正式测评 →';
    }
    document.body.dataset.b03Guide=String(b03Guided()?1:0);
    let tipBox = placeTooltipSmart(targetRect, view);
    if (tour.activeTourId === 'kb_eval_flow' && view.subKey && view.subKey.startsWith('label-') && targetRect && elTooltip) {
      const tw = elTooltip.offsetWidth || 300;
      const th = elTooltip.offsetHeight || 190;
      const vw = window.innerWidth, vh = window.innerHeight;
      const rightX = Math.min(vw - tw - 16, targetRect.right + 14);
      const rightY = Math.max(16, Math.min(vh - th - 16, targetRect.bottom - th + 6));
      if (rightX >= targetRect.right + 6) {
        elTooltip.style.left = rightX + 'px';
        elTooltip.style.top = rightY + 'px';
        tipBox = { left: rightX, top: rightY, right: rightX + tw, bottom: rightY + th };
      }
    }
    (function updateTipPointer(tb, tr) {
      const ptr = document.getElementById('jpTipPointer');
      if (!ptr) return;
      if (!tb || !tr) { ptr.classList.remove('is-visible'); return; }
      const tw = tb.right - tb.left, th = tb.bottom - tb.top;
      const tcx = tr.left + tr.width / 2, tcy = tr.top + tr.height / 2;
      const bcx = tb.left + tw / 2, bcy = tb.top + th / 2;
      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      let side = 'top';
      if (tb.top >= tr.bottom - 4) side = 'top';
      else if (tb.bottom <= tr.top + 4) side = 'bottom';
      else if (tb.left >= tr.right - 4) side = 'left';
      else if (tb.right <= tr.left + 4) side = 'right';
      else side = Math.abs(tcx - bcx) > Math.abs(tcy - bcy) ? (tcx < bcx ? 'left' : 'right') : (tcy < bcy ? 'top' : 'bottom');
      ptr.dataset.side = side;
      ptr.style.left = ''; ptr.style.top = ''; ptr.style.right = ''; ptr.style.bottom = '';
      if (side === 'top') {
        ptr.style.top = '-6px';
        ptr.style.left = clamp(tcx - tb.left - 5.5, 22, tw - 33) + 'px';
      } else if (side === 'bottom') {
        ptr.style.bottom = '-6px';
        ptr.style.left = clamp(tcx - tb.left - 5.5, 22, tw - 33) + 'px';
      } else if (side === 'left') {
        ptr.style.left = '-6px';
        ptr.style.top = clamp(tcy - tb.top - 5.5, 22, th - 33) + 'px';
      } else {
        ptr.style.right = '-6px';
        ptr.style.top = clamp(tcy - tb.top - 5.5, 22, th - 33) + 'px';
      }
      ptr.classList.add('is-visible');
    })(tipBox, targetRect);
    elArrowPath.setAttribute('d',''); elEvidencePath.setAttribute('d','');
  }

  function syncLiveStep() {
    syncBizModalBackdrop();
    if (isMobileViewport() || tour.mode !== 'step' || tour.checklistOpen) return;
    const t = getTour(tour.activeTourId);
    const step = t.steps[tour.stepIdx];
    if (!step) return;
    const view = resolveStepView(step);
    if (view.subKey !== tour.activeSubKey) {
      tour.activeSubKey = view.subKey;
      renderTooltipContent(t, view);
    }
    positionCurrentStep(view);
  }

  const domObserver = new MutationObserver(function () {
    scheduleReposition();
  });
  ['confirmOverlay', 'drawerOverlay', 'dualModalOverlay'].forEach(function (id) {
    const el = document.getElementById(id);
    if (el) domObserver.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
  });

  let manualEvidence=false,manualJoined=false,manualReviewed=false,manualCopied=false,manualCopyFailed=false,manualAutoSelecting=false;
  let b02Searched=false,b02Evidence=false,b02RanFormal=false,b02ViewedAnswers=false;
  document.addEventListener('jp:kb-formal-done', function(){ b02RanFormal = true; setTimeout(syncLiveStep, 40); });
  let b02PreparedInputs=new WeakSet();
  let b03LockUntil=0;
  const b03Guided=()=>tour.mode==='step'&&!tour.checklistOpen&&!isMobileViewport();
  function b03View(){return resolveStepView(getTour(tour.activeTourId).steps[tour.stepIdx]);}
  function b03Controls(view){
    const target=view.target?document.querySelector(view.target):null;
    const extra=view.extraAllowed?Array.from(document.querySelectorAll(view.extraAllowed)):[];const active=target&&view.mode==='action'?[...(target.matches('button,input,a,select,textarea,[tabindex]')?[target]:target.querySelectorAll('button,input,a,select,textarea,[tabindex]'))]:[];
    const own=[...elTooltip.querySelectorAll('button'),...(!hasOpenBizModal()?[elLauncher]:[]),...document.querySelectorAll('.overlay.open #closeConfirmHeaderBtn,.overlay.open #closeConfirmBtn,.overlay.open #closeDualBtn,.drawer-overlay.open #closeDrawerBtn,.drawer-overlay.open #drawerCloseInline'),...(['agent_approval','agent_running'].includes(view.subKey)?document.querySelectorAll('[data-agent-act="cancel"]'):[])];
    return [...active,...extra,...own].filter(e=>!e.disabled&&e.getClientRects().length);
  }
  function b03TargetUnavailable(target){
    if(!target||!target.getClientRects().length)return true;
    if(target.disabled||target.getAttribute('aria-disabled')==='true')return true;
    const btns=target.querySelectorAll('button,input,select,textarea');
    return btns.length>0&&Array.from(btns).every(b=>b.disabled||b.getAttribute('aria-disabled')==='true');
  }
  function b03Allowed(e,view){
    const t=e.target;if(!(t instanceof Element))return false;
    if(elTooltip.contains(t))return !!t.closest('button[data-jp-act]');
    if(elLauncher.contains(t))return !hasOpenBizModal();
    const target=view.target?document.querySelector(view.target):null;
    if(hasOpenBizModal()&&t.closest('.overlay.open #closeConfirmHeaderBtn,.overlay.open #closeConfirmBtn,.overlay.open #closeDualBtn,.drawer-overlay.open #closeDrawerBtn,.drawer-overlay.open #drawerCloseInline'))return true;
    if(t.closest('[data-agent-act="cancel"]')&&['agent_approval','agent_running'].includes(view.subKey))return true;
    if(view.extraAllowed&&t.closest(view.extraAllowed))return true;
    if(view.mode==='action'&&b03TargetUnavailable(target))return true;
    if(view.mode!=='action'||!target||!target.contains(t))return false;
    if((view.subKey||'').startsWith('label-'))return !!t.closest('#p3BtnMatch,#p3BtnMismatch');
    return true;
  }
  function b03Stop(e){e.preventDefault();e.stopImmediatePropagation();}
  // No visual dimming needed: this gate is independent from the painted ring.
  window.addEventListener('click',e=>{if(!isMobileViewport()&&tour.checklistOpen&&!guideInternalClick&&!elChecklist.contains(e.target)&&!elLauncher.contains(e.target))b03Stop(e);},true);
  window.addEventListener('pointerdown',e=>{if(!b03Guided()||guideInternalClick)return;const v=b03View();if(!b03Allowed(e,v)&&!e.target.closest('.jd-text,.p3-jd-scroll,#dualRight,.c6-col-right'))b03Stop(e);},true);
  window.addEventListener('click',e=>{
    if(!b03Guided()||guideInternalClick)return;
    const v=b03View();if(!b03Allowed(e,v)){b03Stop(e);return;}
    if(elTooltip.contains(e.target)||elLauncher.contains(e.target))return;
    if(tour.activeTourId==='agent_flow'&&tour.stepIdx===2&&e.target.closest('.agent-band [data-nav="eval"], .f10-hero [data-nav="eval"]')){
      routeResume.delete('agent_flow');
      tour.completed.add('agent_flow');
      saveCompleted(tour.completed);
      tour.autoPlay=false;
      tour.activeTourId='manual_flow';
      tour.stepIdx=0;
      tour.activeSubKey=null;
      tour.checklistOpen=false;
      tour.mode='step';
      guidedJobId=null;
      manualEvidence=manualJoined=manualReviewed=manualCopied=manualCopyFailed=false;
      window.jpGuidePrepare('manual_flow',true);
      persistTourState();
    }
    const id=e.target.closest('button')?.id;
    // A deliberate start authorizes the existing internal preparation, not a new scoring algorithm.
    if(tour.activeTourId==='kb_eval_flow'&&v.subKey==='review'&&id==='p3CompleteCaseBtn')setTimeout(()=>{
      if(!b03Guided())return;
      const goBtn = document.getElementById('p3GoEvalFromTaskBtn') || document.getElementById('p3GoEvalBtn');
      if (goBtn) internalClick(goBtn);
      setTimeout(()=>{
        if(!b03Guided()||window.jpB02State().view!=='eval')return;
        internalClick(document.getElementById('p3FreezeBtn'));
        internalClick(document.getElementById('p3ConfirmFreezeBtn'));
        if(window.jpB02State().frozen)internalClick(document.getElementById('p3RunDevBtn'));
        syncLiveStep();
      }, 30);
    },0);
    if(tour.activeTourId==='kb_eval_flow'&&v.subKey==='ready'&&(id==='p3GoEvalFromTaskBtn'||id==='p3GoEvalBtn'))setTimeout(()=>{
      if(!b03Guided()||window.jpB02State().view!=='eval')return;
      internalClick(document.getElementById('p3FreezeBtn'));
      internalClick(document.getElementById('p3ConfirmFreezeBtn'));
      if(window.jpB02State().frozen)internalClick(document.getElementById('p3RunDevBtn'));
      syncLiveStep();
    },0);
    if(tour.activeTourId==='kb_eval_flow'&&v.subKey==='candidate'&&id==='p3FreezeCandBtn')setTimeout(()=>{
      if(b03Guided()&&window.jpB02State().ev.candidate)internalClick(document.getElementById('p3RunHoldoutBtn'));
      syncLiveStep();
    },0);
  },true);
  window.addEventListener('dblclick',e=>{if(b03Guided())b03Stop(e);},true);
  window.addEventListener('keydown',e=>{
    if(!b03Guided()||guideInternalClick)return;const v=b03View();
    if(e.key==='Tab'){const controls=b03Controls(v);if(!controls.length){b03Stop(e);return;}const i=controls.indexOf(document.activeElement);b03Stop(e);controls[(i+(e.shiftKey?-1:1)+controls.length)%controls.length].focus({preventScroll:true});return;}
    if(e.key==='Escape'){if(!hasOpenBizModal()){b03Stop(e);tour.prevStateBeforeEnd={mode:tour.mode,activeTourId:tour.activeTourId,stepIdx:tour.stepIdx};tour.mode='end';tour.checklistOpen=false;renderDesktopState();}return;}
    if((e.key==='Enter'||e.key===' ')&&(!b03Allowed(e,v)||e.repeat))b03Stop(e);
  },true);
  window.addEventListener('contextmenu',e=>{if(b03Guided()&&!b03Allowed(e,b03View()))b03Stop(e);},true);

  document.addEventListener('click',function(e){
    if(tour.mode!=='step'||tour.checklistOpen||guideInternalClick)return;
    if(tour.activeTourId==='manual_flow'){
      const b=e.target.closest('button');if(!b)return;
      if(b.matches('button[data-open-job]'))setTimeout(()=>{manualEvidence=!!document.querySelector('#dualModalOverlay.open');syncLiveStep();},0);
      if(b.matches('#dualFooter [data-modal-decide$=":advance"]'))setTimeout(()=>{const cb=document.getElementById('closeDualBtn');if(cb&&document.querySelector('#dualModalOverlay.open'))internalClick(cb);syncLiveStep();},0);
      if(b.id==='finalAdvancePendingBtn')setTimeout(()=>{const state=window.jpGuideBusiness();if(state.batch.some(x=>x.jobId===guidedJobId)&&!document.querySelector('#confirmOverlay.open')){manualJoined=true;goNav('comm');const row=document.querySelector('[data-comm-select="'+guidedJobId+'"]');if(row&&window.jpGuideBusiness().selected!==guidedJobId&&!manualAutoSelecting){manualAutoSelecting=true;try{internalClick(row);}finally{manualAutoSelecting=false;}}}syncLiveStep();},0);
      if(b.matches('[data-jp-act="step-next"]')&&b03View().subKey==='review-draft'){const item=window.jpGuideBusiness().batch.find(x=>x.jobId===guidedJobId);if(item?.saveState==='saved'&&item.text)manualReviewed=true;b03Stop(e);syncLiveStep();}
      return;
    }
    if(tour.activeTourId!=='kb_eval_flow')return;
    const b=e.target.closest('button');if(!b||b.disabled)return;
    if(b.id==='kbDoSearchBtn'||b.dataset.kbPreset?.startsWith('search:')) setTimeout(()=>{b02Searched=!!window.jpB02State().query.trim();syncLiveStep();});
    if(b.matches('.k8-raw-btn')) setTimeout(()=>{b02Evidence=!!(document.querySelector('.overlay.open')||document.querySelector('.drawer-overlay.open'));syncLiveStep();});
    if(b.id==='p3ConfirmHoldoutBtn') setTimeout(()=>{b02RanFormal=window.jpB02State().ev.formal==='running';syncLiveStep();});
    if(b.id==='p08ToggleAnswers') setTimeout(()=>{if(!document.getElementById('p08Answers')?.hidden)b02ViewedAnswers=true;syncLiveStep();});
  },true);
  document.addEventListener('jp:copy-failure',()=>{if(tour.activeTourId==='manual_flow'){manualCopyFailed=true;syncLiveStep();}});document.addEventListener('jp:copy-success',e=>{if(tour.activeTourId==='manual_flow'&&e.detail.jobId===guidedJobId){manualCopied=true;syncLiveStep();}}); new MutationObserver(()=>{if(tour.mode==='step')scheduleReposition();}).observe(document.getElementById('viewRoot'),{childList:true});
  const routeResume=new Map();
  function startTour(tourId) {
    if (tour.mode === 'step' && tour.checklistOpen && tour.activeTourId === tourId) {
      tour.checklistOpen = false; renderDesktopState({ resume: true }); return;
    }
    if(tour.mode==='step'&&tour.checklistOpen&&tour.activeTourId!==tourId){routeResume.set(tour.activeTourId,{idx:tour.stepIdx,manual:[guidedJobId,manualEvidence,manualJoined,manualReviewed,manualCopied,manualCopyFailed],kb:[b02Searched,b02Evidence,b02RanFormal,b02ViewedAnswers]});}
    const resume=routeResume.get(tourId);routeResume.delete(tourId);if(tourId==='kb_eval_flow'&&!resume&&tour.activeTourId==='kb_eval_flow')window.jpGuideLeaveKB(false);
    if(tour.activeTourId==='kb_eval_flow'&&tourId!=='kb_eval_flow')window.jpGuideLeaveKB(!!routeResume.get('kb_eval_flow'));
    closeBusinessModals();
    tour.activeTourId = tourId;
    window.jpGuidePrepare(tourId,!resume);
    if(tourId==='kb_eval_flow'){b02Searched=false;b02Evidence=false;b02RanFormal=false;b02ViewedAnswers=false;b02PreparedInputs=new WeakSet();}
    if(tourId==='manual_flow'){guidedJobId=null;manualEvidence=manualJoined=manualReviewed=manualCopied=manualCopyFailed=false;if(resume)[guidedJobId,manualEvidence,manualJoined,manualReviewed,manualCopied,manualCopyFailed]=resume.manual;}if(tourId==='kb_eval_flow'&&resume)[b02Searched,b02Evidence,b02RanFormal,b02ViewedAnswers]=resume.kb;
    tour.stepIdx = resume?.idx||0;
    tour.activeSubKey = null;
    tour.checklistOpen = false;
    tour.autoPlay = false;
    const t = getTour(tourId);
    tour.mode = 'step';
    renderDesktopState();
  }

  function nextStep(options) {
    const t = getTour(tour.activeTourId);
    if (tour.stepIdx < t.steps.length - 1) {
      tour.stepIdx += 1;
      tour.activeSubKey = null;
      if (options && options.stayOnPage) {
        clearStaleToast();
        renderActiveStep(false);
      } else {
        renderDesktopState();
      }
    } else {
      routeResume.delete(t.id);
      tour.completed.add(t.id);
      saveCompleted(tour.completed);
      tour.autoPlay = false;
      if (t.nextTourId) {
        startTour(t.nextTourId);
      } else {
        tour.mode = 'closing';
        renderDesktopState();
      }
    }
  }

  document.addEventListener('jp:guided-agent-result', function () {
    const resultBtn = document.querySelector('.agent-band [data-nav="eval"], .f10-hero [data-nav="eval"]');
    if (tour.activeTourId === 'agent_flow' && (tour.stepIdx === 1 || tour.stepIdx === 2) && tour.mode === 'step' && resultBtn) {
      tour.stepIdx = 2; tour.activeSubKey = null;
      if (!tour.checklistOpen && !isMobileViewport()) {
        renderActiveStep(false);
        requestAnimationFrame(function () {
          if (tour.mode === 'step' && !tour.checklistOpen && tour.activeTourId === 'agent_flow' && tour.stepIdx === 2 && !isMobileViewport()) {
            syncLiveStep();
          }
        });
      }
    }
  });

  function prevStep() {
    const t = getTour(tour.activeTourId);
    if (tour.mode === 'closing') {
      tour.stepIdx = t.steps.length - 1;
      tour.activeSubKey = null;
      tour.mode = 'step';
      renderDesktopState();
      return;
    }
    if (tour.stepIdx > 0) {
      tour.stepIdx -= 1;
      tour.activeSubKey = null;
      renderDesktopState();
    } else {
      tour.mode = 'sandbox';
      tour.checklistOpen = true;
      renderDesktopState();
    }
  }

  let caseStageNoticeTimer;
  document.addEventListener('click', function(e) {
    if (isMobileViewport() || tour.mode !== 'step' || tour.checklistOpen || tour.activeTourId !== 'agent_flow' || !e.target.closest('[data-stage-action]')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const note = document.getElementById('toast');
    if (!note) return;
    note.setAttribute('role','status');
    note.textContent = '请先完成当前高亮操作；可通过「切换体验」自由浏览。';
    note.classList.add('show');
    clearTimeout(caseStageNoticeTimer);
    caseStageNoticeTimer=setTimeout(() => note.classList.remove('show'), 2400);
  }, true);
  document.addEventListener('click', function (e) {
    if (guideInternalClick || (agentResultCommit && e.target.closest('#protoAgentChips [data-set-scenario="awaiting_human"]'))) return;
    const actEl = e.target.closest('[data-jp-act]');
    if (actEl) {
      const act = actEl.getAttribute('data-jp-act');
      if (act === 'enter-checklist' || act === 'more-demos') { tour.mode = 'sandbox'; tour.checklistOpen = true; renderDesktopState(); }
      else if (act === 'free-explore') { const shouldHome = (tour.mode === 'closing' || tour.mode === 'end' || (tour.completed && tour.completed.size >= TOURS.length)); window.jpGuideLeaveKB(false); routeResume.clear(); tour.mode = 'sandbox'; tour.checklistOpen = false; if (shouldHome) { closeBusinessModals(); goNav('workbench'); } renderDesktopState(); }
      else if (act === 'finish-to-home') { finishToHome(); }
      else if (act === 'step-next') { nextStep(); }
      else if (act === 'step-back') {
        if (tour.mode === 'step' && tour.activeTourId === 'agent_flow') {
          if (tour.stepIdx > 0) {
            tour.stepIdx -= 1;
            tour.activeSubKey = null;
            if (tour.stepIdx === 0) {
              const resetBtn = document.querySelector('#protoAgentChips [data-set-scenario="idle"]');
              if (resetBtn) internalClick(resetBtn);
            } else if (tour.stepIdx === 1) {
              const apprBtn = document.querySelector('#protoAgentChips [data-set-scenario="awaiting_approval"]');
              if (apprBtn) internalClick(apprBtn);
            }
            renderActiveStep(true);
          } else {
            tour.checklistOpen = true; renderDesktopState();
          }
        } else if (tour.mode === 'step' && tour.activeTourId === 'manual_flow') {
          const sk = b03View().subKey;
          if (sk === 'copied' || sk === 'copy' || sk === 'copy-blocked' || sk === 'generate' || sk === 'open-comm') {
            manualCopied = false; manualCopyFailed = false; manualReviewed = false; manualJoined = false;
            goNav('eval'); syncLiveStep();
          } else if (sk === 'confirm-roster') {
            const cb = document.getElementById('closeConfirmBtn'); if (cb) internalClick(cb); else closeBusinessModals();
            syncLiveStep();
          } else if (sk === 'roster-confirm') {
            const db = document.getElementById('closeDrawerBtn'); if (db) internalClick(db); else closeBusinessModals();
            syncLiveStep();
          } else if (sk === 'roster' || sk === 'choose') {
            manualEvidence = false; syncLiveStep();
          } else if (sk === 'read-evidence') {
            const db = document.getElementById('closeDualBtn'); if (db) internalClick(db); else closeBusinessModals();
            manualEvidence = false; syncLiveStep();
          } else {
            tour.checklistOpen = true; renderDesktopState();
          }
        } else if (tour.mode === 'step' && tour.activeTourId === 'kb_eval_flow') {
          const sk = b03View().subKey;
          if (sk === 'result' || sk === 'result-reviewed' || sk === 'oldresult' || sk === 'history') {
            const backBtn = document.getElementById('p3BackToEvalBtn') || document.getElementById('p3GoEvalBtn');
            if (backBtn) internalClick(backBtn);
            else { window.jpGuideLeaveKB(false); goNav('kb'); }
            syncLiveStep();
          } else if (sk === 'freeze' || sk === 'ready' || sk === 'review' || (sk && sk.startsWith('label-'))) {
            const backKb = document.getElementById('p3BackToKbBtn');
            if (backKb) internalClick(backKb);
            syncLiveStep();
          } else if (sk === 'entry') {
            b02Searched = false; b02Evidence = false; syncLiveStep();
          } else if (sk === 'read') {
            const cb = document.getElementById('closeDualBtn') || document.getElementById('closeDrawerBtn');
            if (cb) internalClick(cb); else closeBusinessModals();
            b02Evidence = false; syncLiveStep();
          } else if (sk === 'evidence') {
            b02Searched = false; syncLiveStep();
          } else {
            tour.checklistOpen = true; renderDesktopState();
          }
        } else {
          prevStep();
        }
      }
      else if (act === 'toggle-autoplay') { tour.autoPlay = !tour.autoPlay; renderDesktopState(); }
      else if (act === 'jump-tour') { startTour(actEl.getAttribute('data-tour-id')); }
      else if (act === 'open-end') {
        tour.prevStateBeforeEnd = { mode: tour.mode, activeTourId: tour.activeTourId, stepIdx: tour.stepIdx };
        tour.mode = 'end'; tour.checklistOpen = false; renderDesktopState();
      } else if (act === 'back-to-tour') {
        if (tour.prevStateBeforeEnd) {
          tour.mode = tour.prevStateBeforeEnd.mode;
          tour.activeTourId = tour.prevStateBeforeEnd.activeTourId;
          tour.stepIdx = tour.prevStateBeforeEnd.stepIdx;
        } else {
          tour.mode = 'sandbox'; tour.checklistOpen = true;
        }
        renderDesktopState({resume:true});
      } else if (act === 'open-portfolio') {
        openPortfolioExternal();
      }
      return;
    }

    const clBtn = e.target.closest('[data-jp-tour]');
    if (clBtn) { startTour(clBtn.getAttribute('data-jp-tour')); return; }

    if (e.target.closest('#sidebarPortfolioLink')) {
      e.preventDefault();
      if (isMobileViewport()) { closeMobileDrawer(); }
      openPortfolioExternal();
      return;
    }

    if (!isMobileViewport() && tour.mode === 'step' && !tour.checklistOpen) {
      const t = getTour(tour.activeTourId);
      const step = t.steps[tour.stepIdx];
      if (step && step.clickSelector && e.target.closest(step.clickSelector)) {
        const decision = e.target.closest('[data-decide]');
        if (decision && decision.dataset.decide.endsWith(':advance')) guidedJobId = decision.dataset.decide.split(':')[0];
        if (typeof step.onRealClick === 'function') {
          step.onRealClick(function (options) { nextStep(options); });
        } else {
          // Business handlers run before the guide listener; advance in the same paint.
          nextStep({ stayOnPage: true });
        }
      } else {
        // Modal opens/closes and other actions must update focus before paint.
        syncLiveStep();
      }
    }

    const navBtn = e.target.closest('[data-nav]');
    if (navBtn && isMobileViewport()) {
      updateMobileTitle(navBtn.getAttribute('data-nav'));
      closeMobileDrawer();
    }
  }, false);

  elLauncher.addEventListener('click', function () {
    tour.checklistOpen = !tour.checklistOpen;
    renderDesktopState({ resume: !tour.checklistOpen });
  });
  document.getElementById('jpClFreeExploreBtn').addEventListener('click', function () {
    window.jpGuideLeaveKB(false);routeResume.clear();tour.mode = 'sandbox'; tour.checklistOpen = false; renderDesktopState();
  });
  document.getElementById('jpClPortfolioBtn').addEventListener('click', function () {
    openPortfolioExternal();
  });
  elClReset.addEventListener('click', function () {
    tour.completed.clear(); saveCompleted(tour.completed); renderChecklist();
  });

  let repositionFrame = 0;
  function scheduleReposition() {
    if (tour.mode !== 'step') lastAutoScrollKey = '';
    if (isMobileViewport() || tour.mode !== 'step' || tour.checklistOpen || repositionFrame) return;
    repositionFrame = requestAnimationFrame(function () { repositionFrame = 0; syncLiveStep(); });
  }
  function alignLauncher() {
    if (!elSidebar || isMobileViewport()) return;
    const r = elSidebar.getBoundingClientRect();
    if (r.width <= 0) return;
    elLauncher.style.setProperty('--jp-launcher-center', (r.left + r.width / 2) + 'px');
    const compact = r.width < 158;
    elLauncher.dataset.compact = String(compact);
    elLauncher.firstElementChild.textContent = compact ? '体验' : '切换体验';
  }
  alignLauncher();
  if (window.ResizeObserver && elSidebar) new ResizeObserver(function () { alignLauncher(); scheduleReposition(); }).observe(elSidebar);
  let lastMobileViewport = isMobileViewport();
  window.addEventListener('resize', function () {
    alignLauncher();
    const mobileNow = isMobileViewport();
    if (mobileNow === lastMobileViewport) { scheduleReposition(); return; }
    lastMobileViewport = mobileNow;
    if (isMobileViewport()) {
      delete document.body.dataset.jpAgentGuide;
    delete document.body.dataset.jpGuideActive;
      clearOverlays();
      elLauncher.classList.remove('is-visible'); elChecklist.classList.remove('is-open');
      elTooltip.classList.remove('is-open'); elModalWrap.classList.remove('is-open');
      if (!tour.mobileInitialized) { tour.mobileInitialized = true; openMobileTour(0); }
    } else {
      elMobTour.classList.remove('is-open');
      document.documentElement.classList.remove('jp-mobile-tour-open');
      document.body.classList.remove('jp-mobile-tour-open');
      renderDesktopState();
    }
  });
  window.addEventListener('scroll', scheduleReposition, true);
  const collapseBtn = document.getElementById('collapseSidebarBtn');
  if (collapseBtn) collapseBtn.addEventListener('click', function () { setTimeout(scheduleReposition, 180); });

  // ========================================================================
  // MOBILE ENGINE (Notion V3.0 1:1 Port: 5-Page Overview -> 5-Step In-Tour -> Closing)
  // ========================================================================
  let mobileGuidanceEnabled = false;
  let mobileRoute = '';
  let kbAutoFillTimer = null;
  let mobStepActionTimer = null;
  let mobToastTimer = null;

  const DEFAULT_MOB_DRAFT = '您好，关注到贵司「制造业 AI 实施专家」岗位。我具备工业工程（IE）与离散制造数字化落地经验，熟悉 PMC 排产与现场交付，希望能进一步沟通！';

  const GUIDE_STEP_META = {
    1: { nav: 'workbench', app: '工作台', title: '第 1 步：确认找岗方案', desc: '示例目标已填好，点击下方按钮开始模拟检索。' },
    2: { nav: 'eval', app: '岗位评估', title: '第 2 步：查看依据并选岗', desc: '点「查看评估依据」核对详情，再点「加入拟沟通」。' },
    3: { nav: 'comm', app: '沟通助手', title: '第 3 步：核对并复制招呼语', desc: '草稿已生成，不自动发送，点击复制继续。' },
    4: { nav: 'fav', app: '收藏管理', title: '第 4 步：同步至排除清单', desc: '将已沟通岗位加入排除清单，后续检索自动跳过。' },
    5: { nav: 'kb', app: '历史岗位库', title: '第 5 步：历史岗位筛选', desc: '下方为全部 6 个岗位，即将自动填入关键词。' }
  };

  const ALL_KB_JOBS = [
    { id: 'j1', co: '联科智造科技', title: '制造业 AI 实施专家', city: '苏州', salary: '28-38K', match: true, quote: '原文依据：深入离散制造与装备制造客户现场，诊断生产计划（PMC）、排产调度及工艺流转痛点。' },
    { id: 'j2', co: '汇川生态伙伴·精工数智', title: 'FDE 前置部署工程师（工业 AI）', city: '苏州', salary: '25-35K', match: true, quote: '原文依据：负责工业现场大模型与知识库方案部署，联动产线完成交付验收。' },
    { id: 'j3', co: '云帆工业软件', title: 'AI 产品经理（供应链与排产）', city: '杭州', salary: '30-42K', match: false, quote: '面向制造业客户设计智能排产与供应链助手产品方案。' },
    { id: 'j4', co: '星辰智能装备', title: 'AI 解决方案架构师（制造交付）', city: '上海', salary: '32-45K', match: false, quote: '主导装备制造行业客户售前方案与交付架构设计。' },
    { id: 'j5', co: '华东精密电子集团', title: '数字化转型项目经理（IE/MES）', city: '苏州', salary: '24-32K', match: false, quote: '负责产线精益改善与 MES 系统推广实施。' },
    { id: 'j6', co: '南山智联科技', title: '电商内容运营专家', city: '深圳', salary: '20-28K', match: false, quote: '负责消费品品牌短视频与直播间内容运营。' }
  ];

  function getPortfolioUrl() {
    if (window.JobPilotPublicConfig && typeof window.JobPilotPublicConfig.resolvePortfolioUrl === 'function') {
      return window.JobPilotPublicConfig.resolvePortfolioUrl();
    }
    if (window.JobPilotV66Bridge && typeof window.JobPilotV66Bridge.resolvePortfolioUrl === 'function') {
      return window.JobPilotV66Bridge.resolvePortfolioUrl();
    }
    return 'https://www.modelscope.cn/studios/Liming1216/JobPilot-AI-Portfolio';
  }

  function openPortfolioExternal() {
    const url = getPortfolioUrl();
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    internalClick(a);
    a.remove();
  }

  function escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function escHtmlAttr(s) {
    return escHtml(s).replace(/"/g, '&quot;');
  }

  function clearMobTimers() {
    if (kbAutoFillTimer) { clearTimeout(kbAutoFillTimer); kbAutoFillTimer = null; }
    if (mobStepActionTimer) { clearTimeout(mobStepActionTimer); mobStepActionTimer = null; }
  }

  function hideMobToast() {
    clearTimeout(mobToastTimer);
    mobToastTimer = null;
    if (elMobToast) elMobToast.classList.remove('is-show');
  }

  function showMobToast(msg) {
    if (!elMobToast) return;
    elMobToast.textContent = msg;
    elMobToast.classList.add('is-show');
    clearTimeout(mobToastTimer);
    mobToastTimer = setTimeout(function () {
      if (elMobToast) elMobToast.classList.remove('is-show');
    }, 2200);
  }

  function copyMobDraft(text) {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).catch(function () {});
        return;
      }
    } catch (_) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    } catch (_) {}
  }

  function renderMobileSlide() {
    clearShowcaseTimers();
    clearMobTimers();
    if (!elMobTour || !elMobProg || !elMobStage || !elMobFooter) return;
    if (elMobNotionShell) elMobNotionShell.classList.remove('is-hidden');
    if (elMobGuidedShell) elMobGuidedShell.classList.add('is-hidden');
    if (elMobEvalModal) elMobEvalModal.classList.remove('is-open');
    elMobTour.classList.toggle('jp-first-paint', document.documentElement.hasAttribute('data-jp-initializing'));

    const total = MOBILE_SLIDES.length;
    if (tour.mobilePhase === 'closing') {
      elMobStage.scrollTop = 0;
      elMobStage.dataset.jpSlide = 'closing';
      elMobProg.innerHTML = MOBILE_SLIDES.map(function () {
        return '<div class="jpm-seg is-curr"></div>';
      }).join('');
      elMobStage.innerHTML =
        '<div class="nm-slide-inner">' +
          '<svg width="196" height="84" viewBox="0 0 196 84" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
            '<rect x="22" y="16" width="9" height="4" rx="2" transform="rotate(-24 22 16)" fill="#1E6B4F"/>' +
            '<rect x="160" y="14" width="9" height="4" rx="2" transform="rotate(28 160 14)" fill="#D98A2B"/>' +
            '<rect x="40" y="62" width="8" height="4" rx="2" transform="rotate(18 40 62)" fill="#C85A32"/>' +
            '<rect x="150" y="60" width="8" height="4" rx="2" transform="rotate(-22 150 60)" fill="#2F8E6A"/>' +
            '<rect x="67" y="12" width="62" height="62" rx="16" fill="#1F3B2C"/>' +
            '<text x="98" y="51" text-anchor="middle" fill="#FFFFFF" font-size="27" font-weight="800" letter-spacing="-1">JP</text>' +
          '</svg>' +
          '<h1 class="nm-hero-h1" style="margin-top:8px;">核心功能体验完成</h1>' +
          '<div class="nm-version-pill">推荐电脑桌面端使用</div>' +
          '<p class="nm-hero-p">完整功能与深度评测请前往电脑端体验，<br>或点击下方查看项目作品集。</p>' +
        '</div>';

      const pfUrl = escHtmlAttr(getPortfolioUrl());
      elMobFooter.innerHTML =
        '<a class="nm-cta-primary" id="jpmClosingPfBtn" href="' + pfUrl + '" target="_blank" rel="noopener noreferrer" style="flex:1.3;">查看项目作品集 ↗</a>' +
        '<button class="nm-cta-outline" id="jpmReplayAllBtn" type="button">重新体验</button>';

      const replayBtn = document.getElementById('jpmReplayAllBtn');
      if (replayBtn) {
        replayBtn.addEventListener('click', function () {
          resetMobileAll();
        });
      }
      return;
    }

    const idx = Math.max(0, Math.min(total - 1, tour.mobileSlideIdx || 0));
    tour.mobileSlideIdx = idx;
    const isLast = idx === total - 1;
    if (elMobStage.dataset.jpSlide !== String(idx)) elMobStage.scrollTop = 0;
    elMobStage.dataset.jpSlide = String(idx);

    elMobProg.innerHTML = MOBILE_SLIDES.map(function (_, i) {
      var cls = i < idx ? 'is-done' : i === idx ? 'is-curr' : '';
      return '<div class="jpm-seg ' + cls + '"></div>';
    }).join('');

    elMobStage.innerHTML = '<div class="nm-slide-inner">' + MOBILE_SLIDES[idx].render() + '</div>';

    if (!isLast) {
      elMobFooter.innerHTML =
        '<button class="nm-foot-circle" id="jpmFooterPrevBtn" type="button" aria-label="上一页"' + (idx === 0 ? ' disabled' : '') + '>‹</button>' +
        '<button class="nm-cta-primary" id="jpmFooterNextBtn" type="button" style="flex:1;">继续浏览（' + (idx + 1) + ' / ' + total + '）→</button>';
      document.getElementById('jpmFooterPrevBtn').addEventListener('click', function () {
        if (tour.mobileSlideIdx > 0) {
          tour.mobileSlideIdx -= 1;
          persistTourState();
          renderMobileSlide();
        }
      });
      document.getElementById('jpmFooterNextBtn').addEventListener('click', function () {
        tour.mobileSlideIdx += 1;
        persistTourState();
        renderMobileSlide();
      });
    } else {
      const pfUrl = escHtmlAttr(getPortfolioUrl());
      elMobFooter.innerHTML =
        '<button class="nm-foot-circle" id="jpmFooterPrevBtn" type="button" aria-label="上一页">‹</button>' +
        '<button class="nm-cta-primary" id="jpmFooterStartBtn" type="button" style="flex:1.3;">开始 5 步体验 →</button>' +
        '<a class="nm-cta-outline" id="jpmFooterPortfolioBtn" href="' + pfUrl + '" target="_blank" rel="noopener noreferrer" style="padding:0 12px;">作品集 ↗</a>';
      document.getElementById('jpmFooterPrevBtn').addEventListener('click', function () {
        tour.mobileSlideIdx -= 1;
        persistTourState();
        renderMobileSlide();
      });
      document.getElementById('jpmFooterStartBtn').addEventListener('click', function () {
        startMobileGuidedFlow();
      });
    }
  }

  function renderMobileGuidedStep() {
    if (!elMobTour || !elMobGuidedShell) return;
    clearMobTimers();
    if (elMobNotionShell) elMobNotionShell.classList.add('is-hidden');
    elMobGuidedShell.classList.remove('is-hidden');

    const step = Math.max(1, Math.min(5, tour.mobileGuideStep || 1));
    tour.mobileGuideStep = step;
    const meta = GUIDE_STEP_META[step];

    const elAppTitle = document.getElementById('jpmGAppTitle');
    const elStepBadge = document.getElementById('jpmGStepBadge');
    const elDots = document.getElementById('jpmGDots');
    const elTitle = document.getElementById('jpmGTitle');
    const elDesc = document.getElementById('jpmGDesc');
    const elBody = document.getElementById('jpmGBody');
    if (!elBody) return;

    elAppTitle.textContent = meta.app;
    elStepBadge.textContent = '实操引导 · ' + step + ' / 5';
    elDots.innerHTML = [1, 2, 3, 4, 5].map(function (n) {
      var cls = n < step ? 'is-done' : n === step ? 'is-curr' : '';
      return '<span class="g-dot ' + cls + '"></span>';
    }).join('');
    elTitle.textContent = meta.title;
    elDesc.textContent = meta.desc;
    elBody.scrollTop = 0;

    if (step === 1) {
      elBody.innerHTML =
        '<div class="card">' +
          '<div class="card-head">' +
            '<span>求职目标与执行计划</span>' +
            '<span class="ui-badge is-amber">待你确认</span>' +
          '</div>' +
          '<div class="ui-row is-hi"><span>目标：苏州/杭州 · 工业 AI 实施 / FDE</span></div>' +
          '<div class="ui-row"><span>1. 检索 BOSS / 智联并去重</span><span class="ui-score">模拟</span></div>' +
          '<div class="ui-row"><span>2. 对照简历打分并输出理由</span><span class="ui-score">自动</span></div>' +
          '<div class="ui-row"><span>3. 停在选岗页，绝不自动投递</span><span class="ui-score">安全</span></div>' +
          (tour.mobilePlanRunning
            ? '<div class="progress-track"><div class="progress-bar" id="jpmPlanFill"></div></div>' +
              '<p class="muted" style="text-align:center;margin-top:6px;">正在跨平台筛选岗位、对照简历打分并整理候选名单…</p>'
            : '<button class="btn btn-primary btn-block is-hot" id="jpmRunPlanBtn" type="button" style="margin-top:10px;">制定计划 →</button>') +
        '</div>';
      const runBtn = document.getElementById('jpmRunPlanBtn');
      if (runBtn) {
        runBtn.addEventListener('click', function () {
          tour.mobilePlanRunning = true;
          renderMobileGuidedStep();
          requestAnimationFrame(function () {
            const bar = document.getElementById('jpmPlanFill');
            if (bar) bar.style.width = '100%';
          });
          mobStepActionTimer = setTimeout(function () {
            mobStepActionTimer = null;
            tour.mobilePlanRunning = false;
            if (tour.mobileOpen && tour.mobilePhase === 'guided' && tour.mobileGuideStep === 1) {
              showMobToast('模拟寻岗完成，推荐高匹配岗位');
              goMobileGuideStep(2);
            }
          }, 680);
        });
      }
      return;
    }

    if (step === 2) {
      elBody.innerHTML =
        '<div class="card" style="border-color:#bfe0d0;background:#f7fbf9;">' +
          '<div class="card-head">' +
            '<span>制造业 AI 实施专家</span>' +
            '<span class="ui-score">91 分</span>' +
          '</div>' +
          '<div class="muted" style="margin-bottom:8px;">联科智造科技 · 苏州 · 28-38K<br>强匹配离散制造 PMC 排产与现场 AI 交付背景</div>' +
          '<button class="btn btn-primary btn-sm btn-block is-hot" id="jpmOpenDetailBtn" type="button">查看评估依据（看原文并选岗）</button>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><span>FDE 前置部署工程师（工业 AI）</span><span class="ui-score">89 分</span></div>' +
          '<div class="muted">汇川生态伙伴·精工数智 · 苏州 · 25-35K</div>' +
        '</div>';
      const detailBtn = document.getElementById('jpmOpenDetailBtn');
      if (detailBtn && elMobEvalModal) {
        detailBtn.addEventListener('click', function () {
          hideMobToast();
          elMobEvalModal.classList.add('is-open');
        });
      }
      return;
    }

    if (step === 3) {
      elBody.innerHTML =
        '<div class="card">' +
          '<div class="card-head">' +
            '<span>联科智造 · 制造业 AI 实施专家</span>' +
            '<span class="ui-badge is-amber">不自动发送</span>' +
          '</div>' +
          '<textarea class="draft-box" id="jpmDraftInput">' + escHtml(tour.mobileDraftText || DEFAULT_MOB_DRAFT) + '</textarea>' +
          '<button class="btn btn-primary btn-block is-hot" id="jpmCopyBtn" type="button" style="margin-top:9px;">复制招呼语（进入第 4 步）</button>' +
        '</div>' +
        '<div class="card">' +
          '<details class="m-jd-fold">' +
            '<summary>JD 原文核对（点击展开）</summary>' +
            '<p class="muted">深入离散制造与装备制造客户现场，诊断生产计划（PMC）、排产调度及工艺流转痛点，协同研发完成工业 AI 应用交付。</p>' +
          '</details>' +
        '</div>';
      const draftInput = document.getElementById('jpmDraftInput');
      if (draftInput) {
        draftInput.addEventListener('input', function (e) {
          tour.mobileDraftText = e.target.value;
          persistTourState();
        });
      }
      const copyBtn = document.getElementById('jpmCopyBtn');
      if (copyBtn) {
        copyBtn.addEventListener('click', function () {
          copyMobDraft(tour.mobileDraftText || DEFAULT_MOB_DRAFT);
          showMobToast('已复制招呼语，未向招聘平台发送');
          mobStepActionTimer = setTimeout(function () {
            mobStepActionTimer = null;
            if (tour.mobileOpen && tour.mobilePhase === 'guided' && tour.mobileGuideStep === 3) {
              goMobileGuideStep(4);
            }
          }, 420);
        });
      }
      return;
    }

    if (step === 4) {
      elBody.innerHTML =
        '<div class="card">' +
          '<div class="card-head">' +
            '<span>新增收藏与去重</span>' +
            '<span class="ui-badge">3 岗待整理</span>' +
          '</div>' +
          '<div class="ui-row is-hi"><span>▲ 上次沟通位置 · 星辰智能装备</span><span class="ui-score">已校准</span></div>' +
          '<div class="ui-row"><span>新增未沟通收藏：3 份 JD</span><span class="ui-score">可导出</span></div>' +
          '<div class="ui-row"><span>已沟通历史：8 个岗位</span><span class="ui-score">防重复</span></div>' +
          '<button class="btn btn-primary btn-block is-hot" id="jpmSyncExclBtn" type="button" style="margin-top:10px;">同步至排除清单（进入第 5 步）</button>' +
        '</div>';
      const syncBtn = document.getElementById('jpmSyncExclBtn');
      if (syncBtn) {
        syncBtn.addEventListener('click', function () {
          tour.mobileFavSynced = true;
          showMobToast('已同步 8 个已沟通岗位至排除清单');
          mobStepActionTimer = setTimeout(function () {
            mobStepActionTimer = null;
            if (tour.mobileOpen && tour.mobilePhase === 'guided' && tour.mobileGuideStep === 4) {
              tour.mobileKbQuery = '';
              tour.mobileKbStage = 'init';
              goMobileGuideStep(5);
            }
          }, 420);
        });
      }
      return;
    }

    // Step 5: 5-beat causal flow on prototype 6 historical jobs -> 2 matched jobs
    const isFiltered = tour.mobileKbStage === 'filtered';
    if (isFiltered) {
      elTitle.textContent = '已从 6 岗中筛出 2 个匹配岗位';
      elDesc.textContent = '每条结果均附招聘原文，查看后结束体验。';
    } else if (tour.mobileKbStage === 'ready') {
      elTitle.textContent = '第 5 步：点击「搜索」筛选岗位';
      elDesc.textContent = '已填入「苏州 工业 AI」，点击搜索查看结果。';
      if (!tour.mobileKbQuery) tour.mobileKbQuery = '苏州 工业 AI';
    } else {
      tour.mobileKbQuery = '';
    }

    const list = isFiltered
      ? ALL_KB_JOBS.filter(function (j) { return j.match; })
      : ALL_KB_JOBS;

    elBody.innerHTML =
      '<div class="card">' +
        '<div class="card-head">' +
          '<span>历史岗位检索</span>' +
          '<span class="ui-badge">' + (isFiltered ? '已筛出 2 / 6 岗' : '全部历史岗位 · 6 岗') + '</span>' +
        '</div>' +
        '<div class="kb-row">' +
          '<input class="kb-input" id="jpmKbInput" value="' + escHtmlAttr(tour.mobileKbQuery || '') + '" placeholder="正在自动填入示例关键词…" />' +
          '<button class="btn btn-primary ' + (tour.mobileKbStage === 'ready' ? 'is-hot' : '') + '" id="jpmKbGoBtn" type="button">搜索</button>' +
        '</div>' +
        (isFiltered ? '<button class="btn btn-primary btn-block is-hot" id="jpmKbFinishBtn" type="button" style="margin-top:9px;">完成体验 →</button>' : '') +
      '</div>' +
      list.map(function (j) {
        return '<div class="card" style="' + (isFiltered ? 'border-color:#bfe0d0;background:#f7fbf9;' : '') + '">' +
          '<div class="card-head">' +
            '<span>' + escHtml(j.co) + ' · ' + escHtml(j.title) + '</span>' +
            '<span class="ui-score">' + escHtml(j.city) + '</span>' +
          '</div>' +
          (isFiltered
            ? '<div class="kb-quote">' + escHtml(j.quote) + '</div>'
            : '<div class="muted">' + escHtml(j.salary) + ' · 历史收录快照</div>') +
        '</div>';
      }).join('');

    const kbInput = document.getElementById('jpmKbInput');
    if (kbInput) {
      let composing = false;
      kbInput.addEventListener('compositionstart', function () { composing = true; });
      kbInput.addEventListener('compositionend', function (e) {
        composing = false;
        tour.mobileKbQuery = e.target.value;
      });
      kbInput.addEventListener('input', function (e) {
        if (!composing && !e.isComposing) tour.mobileKbQuery = e.target.value;
      });
    }

    if (tour.mobileKbStage === 'init') {
      kbAutoFillTimer = setTimeout(function () {
        kbAutoFillTimer = null;
        if (tour.mobileOpen && tour.mobilePhase === 'guided' && tour.mobileGuideStep === 5 && tour.mobileKbStage === 'init') {
          tour.mobileKbQuery = '苏州 工业 AI';
          tour.mobileKbStage = 'ready';
          persistTourState();
          showMobToast('已自动填入示例：苏州 工业 AI');
          renderMobileGuidedStep();
        }
      }, 650);
    }

    const kbGoBtn = document.getElementById('jpmKbGoBtn');
    if (kbGoBtn) {
      kbGoBtn.addEventListener('click', function () {
        clearMobTimers();
        tour.mobileKbQuery = (kbInput && kbInput.value ? kbInput.value.trim() : '') || '苏州 工业 AI';
        tour.mobileKbStage = 'filtered';
        persistTourState();
        showMobToast('已从 6 个历史岗位中筛出 2 个匹配岗位');
        renderMobileGuidedStep();
      });
    }

    const kbFinBtn = document.getElementById('jpmKbFinishBtn');
    if (kbFinBtn) {
      kbFinBtn.addEventListener('click', function () {
        openMobileClosing();
      });
    }
  }

  function openMobileTour(startIdx, phase) {
    clearMobTimers();
    hideMobToast();
    mobileGuidanceEnabled = false;
    tour.mobileOpen = true;
    tour.mobilePhase = phase || 'overview';
    tour.mobileSlideIdx = typeof startIdx === 'number' ? startIdx : 0;
    document.documentElement.classList.add('jp-mobile-tour-open');
    document.body.classList.add('jp-mobile-tour-open');
    if (elMobTour) elMobTour.classList.add('is-open');
    if (elMobSheet) elMobSheet.classList.remove('is-open');
    persistTourState();
    if (tour.mobilePhase === 'guided') {
      renderMobileGuidedStep();
    } else {
      renderMobileSlide();
    }
  }

  function openMobileClosing() {
    openMobileTour(MOBILE_SLIDES.length - 1, 'closing');
  }

  function resetMobileAll() {
    clearMobTimers();
    manualEvidence = false;
    manualJoined = false;
    manualReviewed = false;
    manualCopied = false;
    manualCopyFailed = false;
    guidedJobId = null;
    tour.mobilePlanRunning = false;
    tour.mobileFavSynced = false;
    tour.mobileDraftText = DEFAULT_MOB_DRAFT;
    tour.mobileGuideStep = 1;
    tour.mobileKbStage = 'init';
    tour.mobileKbQuery = '';
    tour.mobilePhase = 'overview';
    tour.mobileSlideIdx = 0;
    tour.mobileOpen = true;
    mobileGuidanceEnabled = false;
    if (window.JobPilotV66Bridge && typeof window.JobPilotV66Bridge.clearAllSessionState === 'function') {
      window.JobPilotV66Bridge.clearAllSessionState();
    }
    openMobileTour(0, 'overview');
  }

  function startMobileGuidedFlow() {
    hideMobToast();
    tour.mobilePlanRunning = false;
    tour.mobileFavSynced = false;
    tour.mobileDraftText = DEFAULT_MOB_DRAFT;
    tour.mobileKbStage = 'init';
    tour.mobileKbQuery = '';
    goMobileGuideStep(1);
  }

  function goMobileGuideStep(stepNum) {
    clearMobTimers();
    clearShowcaseTimers();
    stopAutoPlay();
    closeBusinessModals();
    clearOverlays();
    closeMobileDrawer();
    const n = Math.max(1, Math.min(5, Number(stepNum) || 1));
    tour.mode = 'sandbox';
    tour.checklistOpen = false;
    tour.mobileOpen = true;
    tour.mobilePhase = 'guided';
    tour.mobileGuideStep = n;
    tour.mobilePlanRunning = false;
    if (n === 5 && tour.mobileKbStage !== 'ready' && tour.mobileKbStage !== 'filtered') {
      tour.mobileKbStage = 'init';
      tour.mobileKbQuery = '';
    }
    mobileGuidanceEnabled = true;
    mobileRoute = GUIDE_STEP_META[n].nav;
    delete document.body.dataset.jpAgentGuide;
    delete document.body.dataset.jpGuideActive;
    document.documentElement.classList.add('jp-mobile-tour-open');
    document.body.classList.add('jp-mobile-tour-open');
    if (elMobTour) elMobTour.classList.add('is-open');
    if (elMobEvalModal) elMobEvalModal.classList.remove('is-open');
    persistTourState();
    renderMobileGuidedStep();
    window.scrollTo(0, 0);
  }

  function enterMobileApp(navKey, guided) {
    if (guided) {
      startMobileGuidedFlow();
      return;
    }
    clearMobTimers();
    clearShowcaseTimers();
    stopAutoPlay();
    closeBusinessModals();
    clearOverlays();
    closeMobileDrawer();
    tour.mode = 'sandbox';
    tour.checklistOpen = false;
    tour.mobileOpen = false;
    tour.mobilePhase = 'sandbox';
    mobileGuidanceEnabled = false;
    delete document.body.dataset.jpAgentGuide;
    delete document.body.dataset.jpGuideActive;
    document.documentElement.classList.remove('jp-mobile-tour-open');
    document.body.classList.remove('jp-mobile-tour-open');
    if (elMobTour) elMobTour.classList.remove('is-open');
    const target = navKey || 'workbench';
    endMobileGuide(true);
    persistTourState();
    goNav(target);
    updateMobileTitle(target);
    window.scrollTo(0, 0);
  }

  function updateMobileTitle(navKey) {
    const names = {
      workbench: '工作台', explore: '岗位探索', eval: '岗位评估',
      fav: '收藏管理', kb: '历史岗位库', comm: '沟通助手', settings: '资料与设置'
    };
    const el = document.getElementById('jpmAppTitle');
    if (el) {
      if (mobileGuidanceEnabled && GUIDE_STEP_META[tour.mobileGuideStep]) {
        el.textContent = GUIDE_STEP_META[tour.mobileGuideStep].app;
      } else {
        el.textContent = names[navKey] || (navKey === 'history' ? '历史档案' : 'JobPilot');
      }
    }
  }

  function endMobileGuide(silent) {
    clearMobTimers();
    mobileGuidanceEnabled = false;
    delete document.body.dataset.jpmGuided;
    mobileRoute = '';
    if (elMobEvalModal) elMobEvalModal.classList.remove('is-open');
    if (elMobSheet) elMobSheet.classList.remove('is-open');
    if (!silent) persistTourState();
  }

  function closeMobileDrawer() {
    if (elSidebar) elSidebar.classList.remove('jp-mobile-open');
    const menuBtn = document.getElementById('jpmMenuBtn');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    if (elMobDrawerBg) elMobDrawerBg.classList.remove('is-open');
  }

  const elMobPfSheet = document.getElementById('jp-mobile-portfolio-sheet');
  function closeMobilePortfolioSheet() {
    if (elMobPfSheet) elMobPfSheet.classList.remove('is-open');
  }
  function openMobilePortfolioToast() {
    const url = getPortfolioUrl();
    window.open(url, '_blank', 'noopener,noreferrer');
  }
  if (elMobPfSheet) {
    elMobPfSheet.addEventListener('click', function (e) { if (e.target === elMobPfSheet) closeMobilePortfolioSheet(); });
    document.getElementById('jpmPfCloseBtn').addEventListener('click', closeMobilePortfolioSheet);
    document.getElementById('jpmPfBackBtn').addEventListener('click', closeMobilePortfolioSheet);
    document.getElementById('jpmPfEnterBtn').addEventListener('click', function () { closeMobilePortfolioSheet(); enterMobileApp('workbench', false); });
  }

  // Stage 2 in-tour Back button & Step 2 Eval modal buttons
  const elMobGBackBtn = document.getElementById('jpmGBackBtn');
  if (elMobGBackBtn) {
    elMobGBackBtn.addEventListener('click', function () {
      clearMobTimers();
      if (elMobEvalModal) elMobEvalModal.classList.remove('is-open');
      if (tour.mobileGuideStep <= 1) {
        openMobileTour(MOBILE_SLIDES.length - 1, 'overview');
      } else {
        goMobileGuideStep(tour.mobileGuideStep - 1);
      }
    });
  }
  const elMobCloseEvalBtn = document.getElementById('jpmCloseEvalBtn');
  const elMobSkipJobBtn = document.getElementById('jpmSkipJobBtn');
  const elMobAdvanceJobBtn = document.getElementById('jpmAdvanceJobBtn');
  if (elMobCloseEvalBtn) elMobCloseEvalBtn.addEventListener('click', function () { if (elMobEvalModal) elMobEvalModal.classList.remove('is-open'); });
  if (elMobSkipJobBtn) elMobSkipJobBtn.addEventListener('click', function () { if (elMobEvalModal) elMobEvalModal.classList.remove('is-open'); });
  if (elMobAdvanceJobBtn) {
    elMobAdvanceJobBtn.addEventListener('click', function () {
      if (elMobEvalModal) elMobEvalModal.classList.remove('is-open');
      showMobToast('已加入拟沟通名单，进入沟通助手');
      mobStepActionTimer = setTimeout(function () {
        mobStepActionTimer = null;
        if (tour.mobileOpen && tour.mobilePhase === 'guided' && tour.mobileGuideStep === 2) {
          goMobileGuideStep(3);
        }
      }, 420);
    });
  }
  if (elMobEvalModal) {
    elMobEvalModal.addEventListener('click', function (e) {
      if (e.target === elMobEvalModal) elMobEvalModal.classList.remove('is-open');
    });
  }

  // Swipe navigation for Stage 1 (Pointer + Touch unified without double fire)
  let swipeX0 = null;
  let swipeY0 = null;
  if (elMobStage) {
    elMobStage.addEventListener('pointerdown', function (e) {
      if (tour.mobilePhase !== 'overview') { swipeX0 = null; swipeY0 = null; return; }
      swipeX0 = e.clientX;
      swipeY0 = e.clientY;
    });
    elMobStage.addEventListener('pointerup', function (e) {
      if (swipeX0 === null || tour.mobilePhase !== 'overview') { swipeX0 = null; swipeY0 = null; return; }
      const dx = e.clientX - swipeX0;
      const dy = e.clientY - swipeY0;
      swipeX0 = null;
      swipeY0 = null;
      if (Math.abs(dx) <= Math.abs(dy) * 1.25) return;
      if (dx < -40 && tour.mobileSlideIdx < MOBILE_SLIDES.length - 1) {
        tour.mobileSlideIdx += 1;
        persistTourState();
        renderMobileSlide();
      } else if (dx > 40 && tour.mobileSlideIdx > 0) {
        tour.mobileSlideIdx -= 1;
        persistTourState();
        renderMobileSlide();
      }
    });
    elMobStage.addEventListener('pointercancel', function () { swipeX0 = null; swipeY0 = null; });
  }

  document.getElementById('jpmOpenTourBtn').addEventListener('click', function () { openMobileTour(0, 'overview'); });
  document.getElementById('jpmMenuBtn').addEventListener('click', function () {
    clearStaleToast();
    if (elSidebar) elSidebar.classList.add('jp-mobile-open');
    document.getElementById('jpmMenuBtn').setAttribute('aria-expanded', 'true');
    elMobDrawerBg.classList.add('is-open');
  });
  elMobDrawerBg.addEventListener('click', closeMobileDrawer);
  const elOldGsClose = document.getElementById('jpmGsCloseBtn');
  if (elOldGsClose) elOldGsClose.addEventListener('click', function () { endMobileGuide(); });

  const mobileMenu = document.getElementById('jpmMenuBtn');
  mobileMenu.setAttribute('aria-controls', 'sidebar');
  mobileMenu.setAttribute('aria-expanded', 'false');
  const mobileClose = document.createElement('button');
  mobileClose.type = 'button';
  mobileClose.className = 'jpm-drawer-close';
  mobileClose.textContent = '×';
  mobileClose.setAttribute('aria-label', '关闭模块导航');
  elSidebar.querySelector('.brand').append(mobileClose);
  mobileClose.addEventListener('click', closeMobileDrawer);
  document.addEventListener('keydown', function (e) {
    if (isMobileViewport() && e.key === 'Escape' && elSidebar.classList.contains('jp-mobile-open')) closeMobileDrawer();
    if (isMobileViewport() && e.key === 'Escape' && elMobPfSheet && elMobPfSheet.classList.contains('is-open')) closeMobilePortfolioSheet();
  });

  // Expose verification & accurate copy-counting hooks
  window.__JP_TOUR__ = {
    getState: function () {
      return {
        mode: tour.mode,
        checklistOpen: tour.checklistOpen,
        activeTourId: tour.activeTourId,
        stepIdx: tour.stepIdx,
        activeSubKey: tour.activeSubKey,
        progressPct: getProgressPct(),
        completed: Array.from(tour.completed),
        mobileOpen: tour.mobileOpen,
        mobilePhase: tour.mobilePhase,
        mobileSlideIdx: tour.mobileSlideIdx,
        mobileGuideStep: tour.mobileGuideStep,
        mobileKbStage: tour.mobileKbStage,
        bizModalOpen: hasOpenBizModal() || !!(elMobEvalModal && elMobEvalModal.classList.contains('is-open'))
      };
    },
    getCopyInventory: function () {
      return {
        tours: TOURS.map(function (t) {
          return {
            id: t.id, title: t.title, subtitle: t.subtitle,
            closingTitle: t.closingTitle, closingBody: t.closingBody,
            valuePoints: t.valuePoints || [],
            steps: t.steps.map(function (s) {
              return { actTag: s.actTag || '', kicker: s.kicker, title: s.title, body: s.body };
            })
          };
        }),
        mobileSlides: MOBILE_SLIDES.map(function (m) {
          return { type: m.type, title: m.title, desc: m.desc, hint: m.hint || '', tryLabel: m.tryLabel || '' };
        })
      };
    },
    startTour: startTour,
    goStep: function (tourId, idx) {
      closeBusinessModals();
      tour.activeTourId = tourId;
      tour.stepIdx = idx;
      tour.activeSubKey = null;
      tour.checklistOpen = false;
      tour.mode = 'step';
      renderDesktopState();
    },
    nextStep: nextStep,
    openMobileTour: openMobileTour,
    openMobileClosing: openMobileClosing,
    goMobileGuideStep: goMobileGuideStep,
    enterMobileApp: enterMobileApp,
    getShowcaseState: function () {
      return { kind: activeShowcaseKind, stage: activeShowcaseStage, activeTimers: showcaseTimers.length, reducedMotion: prefersReducedMotion() };
    },
    setShowcaseStage: function (idx) {
      clearShowcaseTimers();
      const sc = document.querySelector('#jp-tour-tooltip .jp-sc, #jpmStage .jp-sc');
      if (sc) applyShowcaseStage(sc, idx);
    },
    openChecklist: function () { tour.mode = 'sandbox'; tour.checklistOpen = true; renderDesktopState(); },
    freeExplore: function () { tour.mode = 'sandbox'; tour.checklistOpen = false; renderDesktopState(); },
    finishToHome: finishToHome
  };

  function persistTourState() {
    if (!window.JobPilotV66Bridge) return;
    try {
      window.JobPilotV66Bridge.saveTourState({
        mode: tour.mode,
        checklistOpen: tour.checklistOpen,
        activeTourId: tour.activeTourId,
        stepIdx: tour.stepIdx,
        pausedTourId: tour.pausedTourId,
        pausedStepIdx: tour.pausedStepIdx,
        mobileOpen: tour.mobileOpen,
        mobilePhase: tour.mobilePhase,
        mobileSlideIdx: tour.mobileSlideIdx,
        mobileGuideStep: tour.mobileGuideStep,
        mobileFavSynced: tour.mobileFavSynced,
        mobileKbStage: tour.mobileKbStage,
        mobileKbQuery: tour.mobileKbQuery,
        mobileKbTotal: tour.mobileKbTotal,
        mobileDraftText: tour.mobileDraftText,
        mobileInitialized: tour.mobileInitialized,
        mobileGuidanceEnabled: !!mobileGuidanceEnabled,
        mobileRoute: mobileRoute || null,
        b02Searched: b02Searched,
        b02Evidence: b02Evidence,
        b02RanFormal: b02RanFormal,
        b02ViewedAnswers: b02ViewedAnswers,
        manualEvidence: manualEvidence,
        manualJoined: manualJoined,
        manualReviewed: manualReviewed,
        manualCopied: manualCopied,
        manualCopyFailed: manualCopyFailed,
        guidedJobId: typeof guidedJobId !== 'undefined' ? guidedJobId : null,
      });
    } catch (_) {}
  }

  window.__JP_V66_SAVE_ALL__ = function () {
    persistTourState();
    if (typeof window.__JP_V66_APP_SAVE__ === 'function') window.__JP_V66_APP_SAVE__();
  };

  function restoreAndInitTour() {
    const bridge = window.JobPilotV66Bridge;
    const saved = bridge ? bridge.loadTourState() : null;
    const isRoot = bridge ? bridge.isRootEntryPage() : true;
    const curRoute = bridge ? bridge.getPageRoute() : 'workbench';

    if (saved) {
      tour.mode = saved.mode || 'sandbox';
      tour.checklistOpen = !!saved.checklistOpen;
      tour.activeTourId = saved.activeTourId || null;
      tour.stepIdx = typeof saved.stepIdx === 'number' ? saved.stepIdx : 0;
      tour.pausedTourId = saved.pausedTourId || null;
      tour.pausedStepIdx = typeof saved.pausedStepIdx === 'number' ? saved.pausedStepIdx : 0;
      tour.mobileOpen = !!saved.mobileOpen;
      tour.mobilePhase = saved.mobilePhase || (tour.mobileOpen ? 'overview' : 'sandbox');
      tour.mobileSlideIdx = typeof saved.mobileSlideIdx === 'number' ? saved.mobileSlideIdx : 0;
      tour.mobileGuideStep = typeof saved.mobileGuideStep === 'number' ? saved.mobileGuideStep : 1;
      tour.mobileFavSynced = !!saved.mobileFavSynced;
      tour.mobileKbStage = saved.mobileKbStage || 'init';
      tour.mobileKbQuery = saved.mobileKbQuery || '';
      tour.mobileKbTotal = typeof saved.mobileKbTotal === 'number' ? saved.mobileKbTotal : 6;
      tour.mobileDraftText = saved.mobileDraftText || DEFAULT_MOB_DRAFT;
      tour.mobileInitialized = !!saved.mobileInitialized;
      mobileGuidanceEnabled = !!saved.mobileGuidanceEnabled;
      mobileRoute = saved.mobileRoute || '';
      b02Searched = !!saved.b02Searched;
      b02Evidence = !!saved.b02Evidence;
      b02RanFormal = !!saved.b02RanFormal;
      b02ViewedAnswers = !!saved.b02ViewedAnswers;
      manualEvidence = !!saved.manualEvidence;
      manualJoined = !!saved.manualJoined;
      manualReviewed = !!saved.manualReviewed;
      manualCopied = !!saved.manualCopied;
      manualCopyFailed = !!saved.manualCopyFailed;
      if (typeof guidedJobId !== 'undefined' && saved.guidedJobId) guidedJobId = saved.guidedJobId;

      if (isMobileViewport()) {
        tour.mobileInitialized = true;
        if (tour.mobileOpen || tour.mobilePhase === 'guided') {
          if (tour.mobilePhase === 'guided') {
            goMobileGuideStep(tour.mobileGuideStep);
          } else {
            openMobileTour(tour.mobileSlideIdx, tour.mobilePhase);
          }
        } else {
          document.documentElement.classList.remove('jp-mobile-tour-open');
          document.body.classList.remove('jp-mobile-tour-open');
          if (elMobTour) elMobTour.classList.remove('is-open');
          const navName = curRoute === 'history' || curRoute === 'research' ? 'settings' : curRoute;
          updateMobileTitle(navName);
        }
      } else {
        renderDesktopState();
      }
      return;
    }

    // Fresh session (no prior sessionStorage)
    if (!isRoot) {
      tour.mode = 'sandbox';
      tour.checklistOpen = false;
      tour.mobileOpen = false;
      tour.mobilePhase = 'sandbox';
      if (isMobileViewport()) {
        tour.mobileInitialized = true;
        document.documentElement.classList.remove('jp-mobile-tour-open');
        document.body.classList.remove('jp-mobile-tour-open');
        if (elMobTour) elMobTour.classList.remove('is-open');
        const navName = curRoute === 'history' || curRoute === 'research' ? 'settings' : curRoute;
        updateMobileTitle(navName);
      } else {
        renderDesktopState();
      }
      persistTourState();
      return;
    }

    if (isMobileViewport()) {
      tour.mobileInitialized = true;
      openMobileTour(0, 'overview');
    } else {
      renderDesktopState();
    }
    persistTourState();
  }

  try {
    restoreAndInitTour();
  } finally { document.documentElement.removeAttribute('data-jp-initializing'); }
})();
