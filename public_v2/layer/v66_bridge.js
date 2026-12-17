/* JobPilot PUBLIC-01 V6.6-F1 Multi-Page Router, Session Persistence & Sandbox Adapter Bridge
 * - Maps static multi-page routes (root, subpath, refresh, legacy deep links) cleanly to V6.6-F1 modules
 * - Persists synthetic workspace & tour state across multi-page navigations and refreshes via sessionStorage
 * - Bridges real business protections to public_v2/adapter/public_sandbox_adapter.js & public_config.js
 */
(function () {
  'use strict';

  const STATE_KEY = 'jp_public_v66_app_state_v1';
  const TOUR_KEY = 'jp_public_v66_tour_state_v1';

  const ROUTE_TO_PATH = {
    workbench: 'index.html',
    explore: 'boss/index.html',
    boss: 'boss/index.html',
    zhaopin: 'zhaopin/index.html',
    eval: 'evaluation/index.html',
    fav: 'favorites/index.html',
    kb: 'knowledge/index.html',
    comm: 'greetings/index.html',
    settings: 'settings/index.html',
    history: 'history/index.html',
    results: 'results/index.html',
    research: 'research/index.html',
  };

  function getRoot() {
    return (document.body && document.body.dataset.publicRoot) || './';
  }

  function getPageRoute() {
    return (document.body && document.body.dataset.publicRoute) || 'workbench';
  }

  function getPageSub() {
    return (document.body && document.body.dataset.publicSub) || '';
  }

  function getQueryParam(key) {
    try {
      return new URLSearchParams(window.location.search).get(key) || '';
    } catch (_) {
      return '';
    }
  }

  function isRootEntryPage() {
    const r = getPageRoute();
    return r === 'workbench';
  }

  function routeUrl(navKey, extraQuery) {
    const rel = ROUTE_TO_PATH[navKey] || 'index.html';
    const root = getRoot();
    return root + rel + (extraQuery || '');
  }

  function isSamePageRoute(navKey) {
    const cur = getPageRoute();
    if (navKey === cur) return true;
    if ((navKey === 'boss' || navKey === 'zhaopin' || navKey === 'explore') && cur === 'explore') return true;
    if (navKey === 'history' && (cur === 'settings' || cur === 'history')) return true;
    return false;
  }

  function safeGet(key) {
    try {
      const raw = sessionStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function safeSet(key, val) {
    try {
      sessionStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (_) {
      return false;
    }
  }

  function safeRemove(key) {
    try {
      sessionStorage.removeItem(key);
    } catch (_) {}
  }

  function saveAppState(payload) {
    return safeSet(STATE_KEY, payload);
  }

  function loadAppState() {
    return safeGet(STATE_KEY);
  }

  function saveTourState(payload) {
    return safeSet(TOUR_KEY, payload);
  }

  function loadTourState() {
    return safeGet(TOUR_KEY);
  }

  function clearAllSessionState() {
    safeRemove(STATE_KEY);
    safeRemove(TOUR_KEY);
  }

  function navigateTo(navKey, opts) {
    const options = opts || {};
    if (typeof window.__JP_V66_SAVE_ALL__ === 'function') {
      try { window.__JP_V66_SAVE_ALL__(); } catch (_) {}
    }
    if (!options.forceReload && isSamePageRoute(navKey)) {
      return false;
    }
    const url = routeUrl(navKey, options.query || '');
    window.location.assign(url);
    return true;
  }

  /* ---- Mature Sandbox Adapter Bridge (Fix1/Fix2 Business Contracts) ---- */
  function sandbox() {
    return window.JobPilotPublicSandbox || null;
  }

  let _agentPlanMeta = null;
  let _agentSeq = 0;

  function planAgent(goal, requestId) {
    const sb = sandbox();
    const reqId = requestId || ('req-v66-' + Date.now() + '-' + (++_agentSeq));
    if (!sb) {
      _agentPlanMeta = { plan_id: 'plan-local-' + _agentSeq, task_id: 'plan-local-' + _agentSeq, plan_hash: 'hash-local-' + _agentSeq, plan_version: 1, generation: 1, request_id: reqId, goal: goal };
      return { ok: true, status: 200, data: _agentPlanMeta };
    }
    let res;
    try {
      res = sb.dispatch('/control/api/', 'v2/agent/tasks/from-goal', {
        goal_text: String(goal || '').trim(),
        request_id: reqId,
      });
    } catch (_) {
      return { ok: false, status: 500, data: { message: '制定计划时适配器调用异常' } };
    }
    const ts = res && res.ok && res.data && res.data.task_status;
    if (ts && ts.task_id) {
      _agentPlanMeta = {
        plan_id: ts.task_id,
        task_id: ts.task_id,
        plan_hash: ts.plan_hash || '',
        plan_version: ts.plan_version || 1,
        generation: ts.generation || 1,
        request_id: reqId,
        goal: String(goal || '').trim(),
      };
    }
    return res || { ok: false, status: 500, data: { message: '未收到制定计划响应' } };
  }

  function approveAgent(customMeta) {
    const sb = sandbox();
    const meta = customMeta || _agentPlanMeta;
    const tid = meta && (meta.task_id || meta.plan_id);
    if (!sb) {
      return { ok: true, status: 200, data: { approved: true } };
    }
    if (!tid) {
      return { ok: false, status: 404, data: { error_code: 'AGENT_TASK_NOT_FOUND', message: '未找到有效的计划元数据，请重新制定计划' } };
    }
    let res;
    try {
      res = sb.dispatch('/control/api/', 'v2/agent/tasks/' + encodeURIComponent(tid) + '/approve', {
        expected_plan_hash: meta.plan_hash,
        expected_plan_version: meta.plan_version,
        expected_generation: meta.generation,
        request_id: 'approve-' + tid + '-' + Date.now() + '-' + (++_agentSeq),
      });
    } catch (_) {
      return { ok: false, status: 500, data: { message: '审批计划时适配器调用异常' } };
    }
    if (res && res.ok && res.data && res.data.task_status && _agentPlanMeta && _agentPlanMeta.task_id === tid) {
      _agentPlanMeta.generation = res.data.task_status.generation || _agentPlanMeta.generation;
      _agentPlanMeta.plan_hash = res.data.task_status.plan_hash || _agentPlanMeta.plan_hash;
      _agentPlanMeta.plan_version = res.data.task_status.plan_version || _agentPlanMeta.plan_version;
    }
    return res || { ok: false, status: 500, data: { message: '未收到审批响应' } };
  }

  function pauseAgent(customMeta) {
    const sb = sandbox();
    const meta = customMeta || _agentPlanMeta;
    const tid = meta && (meta.task_id || meta.plan_id);
    if (!sb) return { ok: true, status: 200 };
    if (!tid) return { ok: false, status: 404, data: { error_code: 'AGENT_TASK_NOT_FOUND', message: '未找到可暂停的任务元数据' } };
    let res;
    try {
      res = sb.dispatch('/control/api/', 'v2/agent/tasks/' + encodeURIComponent(tid) + '/pause', {
        expected_plan_hash: meta.plan_hash,
        expected_plan_version: meta.plan_version,
        expected_generation: meta.generation,
        request_id: 'pause-' + tid + '-' + Date.now() + '-' + (++_agentSeq),
      });
    } catch (_) {
      return { ok: false, status: 500, data: { message: '暂停任务时适配器调用异常' } };
    }
    if (res && res.ok && res.data && res.data.task_status && _agentPlanMeta && _agentPlanMeta.task_id === tid) {
      _agentPlanMeta.generation = res.data.task_status.generation || _agentPlanMeta.generation;
    }
    return res || { ok: false, status: 500 };
  }

  function resumeAgent(customMeta) {
    const sb = sandbox();
    const meta = customMeta || _agentPlanMeta;
    const tid = meta && (meta.task_id || meta.plan_id);
    if (!sb) return { ok: true, status: 200 };
    if (!tid) return { ok: false, status: 404, data: { error_code: 'AGENT_TASK_NOT_FOUND', message: '未找到可恢复的任务元数据' } };
    let res;
    try {
      res = sb.dispatch('/control/api/', 'v2/agent/tasks/' + encodeURIComponent(tid) + '/resume', {
        expected_plan_hash: meta.plan_hash,
        expected_plan_version: meta.plan_version,
        expected_generation: meta.generation,
        request_id: 'resume-' + tid + '-' + Date.now() + '-' + (++_agentSeq),
      });
    } catch (_) {
      return { ok: false, status: 500, data: { message: '恢复任务时适配器调用异常' } };
    }
    if (res && res.ok && res.data && res.data.task_status && _agentPlanMeta && _agentPlanMeta.task_id === tid) {
      _agentPlanMeta.generation = res.data.task_status.generation || _agentPlanMeta.generation;
    }
    return res || { ok: false, status: 500 };
  }

  function cancelAgent(customMeta) {
    const sb = sandbox();
    const meta = customMeta || _agentPlanMeta;
    const tid = meta && (meta.task_id || meta.plan_id);
    if (!sb) {
      _agentPlanMeta = null;
      return { ok: true, status: 200 };
    }
    if (!tid) {
      return { ok: false, status: 404, data: { error_code: 'AGENT_TASK_NOT_FOUND', message: '未找到可取消的任务元数据' } };
    }
    let res;
    try {
      res = sb.dispatch('/control/api/', 'v2/agent/tasks/' + encodeURIComponent(tid) + '/cancel', {
        expected_plan_hash: meta.plan_hash,
        request_id: 'cancel-' + tid + '-' + Date.now() + '-' + (++_agentSeq),
      });
    } catch (_) {
      return { ok: false, status: 500, data: { message: '取消任务时适配器调用异常' } };
    }
    if ((res && res.ok) || (res && res.status === 404)) {
      _agentPlanMeta = null;
    }
    return res || { ok: false, status: 500, data: { message: '未收到取消响应' } };
  }

  function getAgentPlanMeta() {
    return _agentPlanMeta ? Object.assign({}, _agentPlanMeta) : null;
  }

  function setAgentPlanMeta(meta) {
    _agentPlanMeta = meta || null;
  }

  function syncScout(platform, action, payload) {
    const sb = sandbox();
    if (!sb) return { ok: true, status: 200 };
    const prefix = (platform === 'zhilian' || platform === 'zhaopin') ? '/zhaopin/api/' : '/control/api/';
    try {
      return sb.dispatch(prefix, action, payload === undefined ? undefined : payload);
    } catch (_) {
      return { ok: false, status: 500 };
    }
  }

  function syncRagEval(subpath, payload) {
    const sb = sandbox();
    if (!sb) return { ok: true, status: 200 };
    try {
      return sb.dispatch('/api/rag-eval/', subpath, payload === undefined ? undefined : payload);
    } catch (_) {
      return { ok: false, status: 500 };
    }
  }

  function resolvePortfolioUrl() {
    if (window.JobPilotPublicConfig && typeof window.JobPilotPublicConfig.resolvePortfolioUrl === 'function') {
      return window.JobPilotPublicConfig.resolvePortfolioUrl();
    }
    return 'https://www.modelscope.cn/studios/Liming1216/JobPilot-AI-Portfolio';
  }

  function getReadOnlyResearchRecords() {
    return [
      {
        id: 'RES-20261212-01',
        company: '联科智造科技',
        title: '制造数字化与 AI 应用实施专家',
        city: '苏州',
        verdict: '已核验 · 历史只读归档',
        verifiedAt: '2026-12-12 14:20',
        summary: '合成历史补证样本：核对离散制造 MES/APS 交付背景与客户现场实施职责边界，仅作历史归档查阅。',
        evidencePoints: [
          '来源快照：2026-12-11 历史归档（不代表当前实时在招状态）',
          '关键事实：苏州工业园区办公，要求 IE/PMC 产线数字化改造经验',
          '风险标注：汇报线偏向交付总监，产品规划占比需沟通确认'
        ]
      },
      {
        id: 'RES-20261212-02',
        company: '云帆工业软件',
        title: 'AI 产品经理（供应链与排产）',
        city: '杭州',
        verdict: '已核验 · 历史只读归档',
        verifiedAt: '2026-12-12 10:05',
        summary: '合成历史补证样本：核对 APS 排产引擎与大模型问答融合场景，已纳入知识库历史快照。',
        evidencePoints: [
          '来源快照：2026-12-11 历史归档（不代表当前实时在招状态）',
          '关键事实：明确欢迎制造业数字化/计划排程背景转岗',
          '只读边界：历史岗证记录不可在公开静态模式下触发外部抓取或模型重跑'
        ]
      }
    ];
  }

  window.JobPilotV66Bridge = Object.freeze({
    getRoot: getRoot,
    getPageRoute: getPageRoute,
    getPageSub: getPageSub,
    getQueryParam: getQueryParam,
    isRootEntryPage: isRootEntryPage,
    routeUrl: routeUrl,
    isSamePageRoute: isSamePageRoute,
    navigateTo: navigateTo,
    saveAppState: saveAppState,
    loadAppState: loadAppState,
    saveTourState: saveTourState,
    loadTourState: loadTourState,
    clearAllSessionState: clearAllSessionState,
    planAgent: planAgent,
    approveAgent: approveAgent,
    pauseAgent: pauseAgent,
    resumeAgent: resumeAgent,
    cancelAgent: cancelAgent,
    getAgentPlanMeta: getAgentPlanMeta,
    setAgentPlanMeta: setAgentPlanMeta,
    syncScout: syncScout,
    syncRagEval: syncRagEval,
    resolvePortfolioUrl: resolvePortfolioUrl,
    getReadOnlyResearchRecords: getReadOnlyResearchRecords,
  });
})();
