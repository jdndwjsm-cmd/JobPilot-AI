/* JobPilot V2.0 Public Static Sandbox Adapter
 * Implements safe browser-local simulation aligned with all 6 mature backend contracts:
 *   - w3c1-agent-control-v2 + d4-wire01-agent-receipt-v1
 *   - be02-scout-ev-v1 (BOSS & Zhaopin dual scout)
 *   - be01-comm-v1 (tri-source shortlist, review, OpenXML .docx export)
 *   - fav-recovery-http-contract.json & fav-recovery-error-matrix.json
 *   - rag-biz-01-v1 (deterministic in-browser lexical search, similar jobs, cohort capability stats, gap analysis)
 *   - be01r-rag-eval-v1 + rag-eval-annotation-service-v2 (5 judgments, 409 conflict guard, confirm & run gates)
 * Zero external requests, zero real credentials, zero private data, visitor-isolated localStorage namespace.
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'jp_public_v2_sandbox_state_v1';
  const fixtures = globalThis.JobPilotPublicFixtures;
  const docxBuilder = globalThis.JobPilotPublicDocx;
  const fakeSha256 = fixtures.fakeSha256;

  let memoryState = null;
  let storageDegraded = false;
  let storageWarningShown = false;

  function nowIso() {
    return new Date().toISOString().replace('Z', '+08:00');
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    if (memoryState) return memoryState;
    try {
      const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.schema_version === 'jp-public-v2-sandbox-20261215') {
          memoryState = parsed;
          return memoryState;
        }
      }
    } catch {
      storageDegraded = true;
      globalThis.__JP_PUBLIC_STORAGE_DEGRADED__ = true;
    }
    memoryState = fixtures.createInitialState();
    saveState();
    return memoryState;
  }

  function saveState() {
    if (!memoryState) return;
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(memoryState));
    } catch {
      storageDegraded = true;
      globalThis.__JP_PUBLIC_STORAGE_DEGRADED__ = true;
      if (!storageWarningShown) {
        storageWarningShown = true;
        globalThis.JobPilotShell?.showToast?.('当前处于隐私/无痕模式或存储受限，演练变更仅保留在本次页面内存，关闭标签后将自动恢复默认合成状态。');
      }
    }
  }

  function resetState() {
    memoryState = fixtures.createInitialState();
    try {
      globalThis.localStorage?.removeItem(STORAGE_KEY);
      globalThis.localStorage?.removeItem('jp-g4-f01-rounds-v1');
      globalThis.sessionStorage?.removeItem('jp-shell-display-v1');
      globalThis.sessionStorage?.removeItem('greeting-word-downloads');
    } catch {
      storageDegraded = true;
    }
    saveState();
    return memoryState;
  }

  function addAudit(state, moduleName, eventText, status = 'OK') {
    const nextId = (state.agent.audit[0]?.id || state.agent.audit.length || 0) + 1;
    state.agent.audit.unshift({
      id: nextId,
      at: nowIso(),
      module: moduleName,
      event: eventText,
      status,
    });
    if (state.agent.audit.length > 60) state.agent.audit.length = 60;
  }

  function ok(data, status = 200) {
    return { ok: true, status, data };
  }

  function fail(status, error, extra = {}) {
    return {
      ok: false,
      status,
      data: {
        ok: false,
        error,
        error_code: error,
        ...extra,
      },
    };
  }

  function parseQuery(subpath) {
    const idx = subpath.indexOf('?');
    if (idx === -1) return { path: subpath, params: new URLSearchParams() };
    return { path: subpath.slice(0, idx), params: new URLSearchParams(subpath.slice(idx + 1)) };
  }

  function isPositiveIntStr(v) {
    return typeof v === 'string' && /^[1-9]\d*$/.test(v.trim());
  }

  /* ===================== HELPER: KB DETERMINISTIC ANALYSIS ===================== */
  function findQuoteSpan(jdText, term) {
    const jd = String(jdText || '');
    const t = String(term || '').trim();
    if (!t) return null;
    let idx = jd.indexOf(t);
    if (idx === -1) {
      const lowerIdx = jd.toLowerCase().indexOf(t.toLowerCase());
      if (lowerIdx !== -1) idx = lowerIdx;
    }
    if (idx === -1) {
      // Try first token of compound capability (e.g., 'SQL 数据分析' -> 'SQL')
      const head = t.split(/[\s/]+/)[0];
      if (head && head.length >= 2) {
        idx = jd.toLowerCase().indexOf(head.toLowerCase());
        if (idx !== -1) {
          const matchedText = jd.slice(idx, idx + head.length);
          const qStart = Math.max(0, idx - 18);
          const qEnd = Math.min(jd.length, idx + head.length + 26);
          return {
            term_start: idx,
            term_end: idx + head.length,
            matched_text: matchedText,
            quote_start: qStart,
            quote_end: qEnd,
            start: qStart,
            end: qEnd,
            quote: jd.slice(qStart, qEnd),
          };
        }
      }
      return null;
    }
    const matchedText = jd.slice(idx, idx + t.length);
    const qStart = Math.max(0, idx - 18);
    const qEnd = Math.min(jd.length, idx + t.length + 26);
    return {
      term_start: idx,
      term_end: idx + t.length,
      matched_text: matchedText,
      quote_start: qStart,
      quote_end: qEnd,
      start: qStart,
      end: qEnd,
      quote: jd.slice(qStart, qEnd),
    };
  }

  function filterCorpus(filters = {}, titleKeyword = '', keywords = [], detailIds = []) {
    let list = [...fixtures.KB_CORPUS];
    if (Array.isArray(detailIds) && detailIds.length) {
      const idSet = new Set(detailIds.map(Number));
      list = list.filter((d) => idSet.has(d.detail_id));
    }
    if (filters && typeof filters === 'object') {
      const platforms = Array.isArray(filters.platforms)
        ? filters.platforms
        : (filters.platform ? [filters.platform] : []);
      if (platforms.length) {
        const pSet = new Set(platforms.map((p) => String(p).toLowerCase()));
        list = list.filter((d) => pSet.has(String(d.platform).toLowerCase()));
      }
      if (filters.city) {
        const c = String(filters.city).trim();
        list = list.filter((d) => d.city.includes(c));
      }
      if (filters.effective_status) {
        list = list.filter((d) => d.effective_status === filters.effective_status);
      }
      if (filters.version) {
        list = list.filter((d) => d.version === filters.version);
      }
    }
    if (titleKeyword && String(titleKeyword).trim()) {
      const tk = String(titleKeyword).trim().toLowerCase();
      list = list.filter((d) => d.title.toLowerCase().includes(tk) || d.jd.toLowerCase().includes(tk));
    }
    if (Array.isArray(keywords) && keywords.length) {
      const kws = keywords.map((k) => String(k).trim().toLowerCase()).filter(Boolean);
      if (kws.length) {
        list = list.filter((d) => {
          const hay = `${d.title} ${d.company} ${d.city} ${d.jd} ${d.capabilities.join(' ')}`.toLowerCase();
          return kws.some((k) => hay.includes(k));
        });
      }
    }
    return list;
  }

  function buildEvalBuckets(rows) {
    const counts = { 直接沟通: 0, 备选: 0, 暂缓: 0, 不考虑: 0, 待评: 0, 历史评估: 0, 全部: rows.length };
    for (const r of rows) {
      const b = r.bucket || r.action || '待评';
      if (counts[b] !== undefined) counts[b] += 1;
    }
    return counts;
  }

  function buildShellTasks(state) {
    const evalPending = state.evaluation_rows.filter((r) => r.bucket === '待评').length;
    const bossState = state.boss.run?.state || 'IDLE';
    const zhState = state.zhaopin.run?.state || 'IDLE';
    const bossTone = bossState === 'RUNNING' ? 'active' : (bossState === 'BLOCKED' ? 'warning' : 'idle');
    const zhTone = zhState === 'RUNNING' ? 'active' : (zhState === 'BLOCKED' ? 'warning' : 'idle');
    const bossLabel = bossState === 'RUNNING' ? '模拟采集中' : (bossState === 'PAUSED' ? '已暂停' : (bossState === 'PARTIAL_COMPLETE' ? '可继续' : '已就绪'));
    const zhLabel = zhState === 'RUNNING' ? '模拟采集中' : (zhState === 'PAUSED' ? '已暂停' : '已就绪');
    const evLabel = state.evaluation_engine.paused ? '已暂停' : (evalPending > 0 ? `待评 ${evalPending}` : '已就绪');
    const evTone = state.evaluation_engine.paused ? 'warning' : (evalPending > 0 ? 'active' : 'idle');
    return {
      candidate_env: true,
      candidate_label: '公开纯静态模拟环境（合成数据 · ¥0）',
      simulated: true,
      tasks: {
        BOSS: { label: bossLabel, tone: bossTone, state: bossState },
        智联: { label: zhLabel, tone: zhTone, state: zhState },
        eval: { label: evLabel, tone: evTone, state: state.evaluation_engine.state },
      },
      detail: {
        BOSS: { label: bossLabel, tone: bossTone, state: bossState, counts: state.boss.run?.counts },
        智联: { label: zhLabel, tone: zhTone, state: zhState, counts: state.zhaopin.run?.counts },
        eval: { label: evLabel, tone: evTone, pending: evalPending, total: state.evaluation_rows.length },
      },
      counts: {
        eval: state.evaluation_rows.filter((r) => r.bucket === '直接沟通').length,
        fav: state.favorites.items.length,
        kb: fixtures.KB_CORPUS.length,
        comm: state.greetings.rows.length,
      },
      progress: {
        counts: { pending: evalPending, evaluated: state.evaluation_rows.length - evalPending, total: state.evaluation_rows.length },
      },
    };
  }

  /* ===================== DOMAIN: /control/api/* ===================== */
  function handleControlApi(rawSubpath, body) {
    const state = loadState();
    const { path, params } = parseQuery(rawSubpath);
    const isPost = body !== undefined && body !== null;

    if (path === 'shell-tasks') {
      return ok(buildShellTasks(state));
    }

    if (path === 'overview') {
      const sh = buildShellTasks(state);
      const evalRecs = state.evaluation_rows
        .filter((r) => r.evaluation_id !== null && (r.bucket === '直接沟通' || r.bucket === '备选'))
        .slice(0, 5)
        .map((r) => ({
          id: r.id,
          posting_id: r.id,
          detail_id: r.detail_id,
          evaluation_id: r.evaluation_id,
          evaluated: true,
          company: r.company,
          title: r.title,
          city: r.city,
          salary: r.salary,
          salary_text: r.salary,
          platform: r.platform,
          platform_label: r.platform === 'boss' ? 'BOSS' : '智联',
          source: r.platform === 'boss' ? 'BOSS' : '智联',
          action: r.action,
          contact_action: r.action,
          fit: r.fit,
          fit_grade: r.fit,
          score: r.score,
          value_score: r.score,
          value_range: r.value_range,
          summary: r.summary,
          evaluated_at: r.evaluated_at,
          synthetic: true,
        }));
      const recTotal = state.evaluation_rows.filter((r) => r.evaluation_id !== null && r.bucket === '直接沟通').length;
      const evaluatedTotal = state.evaluation_rows.filter((r) => r.evaluation_id !== null).length;
      return ok({
        simulated: true,
        candidate_env: true,
        candidate_label: '公开纯静态模拟环境（合成数据 · ¥0）',
        environment: 'public-static-sandbox',
        tasks: sh.tasks,
        counts: sh.counts,
        knowledge: {
          indexed_count: fixtures.KB_CORPUS.length,
          documents_total: fixtures.KB_CORPUS.length,
        },
        recommendations: {
          rows: evalRecs,
          total: recTotal,
          recent_period_count: recTotal,
          all_history_count: evaluatedTotal,
          evaluated_total: evaluatedTotal,
          pending_count: state.evaluation_rows.filter((r) => r.bucket === '待评').length,
          latest_eval_day: '2026-12-14',
          latest_evaluated_at: '2026-12-14 10:20',
        },
        favorites: { connected: true, count: state.favorites.items.length, excluded: state.favorites.exclusions.length },
        boss: { connected: state.boss.connected, state: state.boss.run?.state || 'IDLE', counts: state.boss.run?.counts },
        zhaopin: { connected: state.zhaopin.connected, state: state.zhaopin.run?.state || 'IDLE', counts: state.zhaopin.run?.counts },
        evaluation: {
          total: state.evaluation_rows.length,
          recommend: state.evaluation_rows.filter((r) => r.bucket === '直接沟通').length,
          pending: state.evaluation_rows.filter((r) => r.bucket === '待评').length,
        },
        greetings: {
          total: state.greetings.rows.length,
          approved: state.greetings.rows.filter((r) => r.approved).length,
        },
        agent_latest: state.agent.tasks[0] || null,
      });
    }

    /* ----- WB: Agent v2 (w3c1-agent-control-v2 + d4-wire01-agent-receipt-v1) ----- */
    if (path === 'v2/agent/contract') {
      return ok({
        api_version: 'w3c1-agent-control-v2',
        contract_version: 'w3c1-agent-control-v2',
        receipt_version: 'd4-wire01-agent-receipt-v1',
        simulated: true,
        capabilities: {
          create_task: true,
          from_goal: true,
          approve: true,
          cancel: true,
          real_model_enabled: false,
          external_effects_enabled: false,
        },
        notice: '公开纯静态模拟模式：计划、审批与推进仅更新浏览器本地合成状态，不调用真实付费模型，不操作真实招聘平台。',
      });
    }

    if (path === 'v2/agent/model-status') {
      return ok({
        ready: true,
        available: true,
        simulated: true,
        status: 'PUBLIC_SIMULATION_READY',
        provider: 'local-browser-rule-simulator',
        model: '公开纯静态规则模拟器（¥0）',
        real_key_configured: false,
      });
    }

    if (path === 'v2/agent/tasks' && !isPost) {
      return ok({
        api_version: 'w3c1-agent-control-v2',
        receipt_version: 'd4-wire01-agent-receipt-v1',
        simulated: true,
        rows: clone(state.agent.tasks),
      });
    }

    if (path === 'v2/agent/audit') {
      return ok({
        api_version: 'w3c1-agent-control-v2',
        rows: clone(state.agent.audit),
      });
    }

    if (path === 'v2/agent/recommendations') {
      const top = state.evaluation_rows
        .filter((r) => r.bucket === '直接沟通' || r.bucket === '备选')
        .slice(0, 6)
        .map((r) => ({
          posting_id: r.id,
          detail_id: r.detail_id,
          company: r.company,
          title: r.title,
          city: r.city,
          salary: r.salary,
          fit: r.fit,
          action: r.action,
          score: r.score,
          summary: r.summary,
          synthetic: true,
        }));
      return ok({ api_version: 'w3c1-agent-control-v2', rows: top });
    }

    if ((path === 'v2/agent/tasks' || path === 'v2/agent/tasks/from-goal') && isPost) {
      const goal = String(body.goal_text || body.goal || body.plan?.goal_summary || '').trim();
      const reqId = String(body.request_id || `req-${Date.now()}`).trim();
      if (!goal) {
        return fail(422, 'AGENT_GOAL_EMPTY', { message: '请先输入清晰的求职目标。' });
      }
      // Out-of-scope safety feedback
      if (/自动投递|自动发送|绕过风控|抓取真实|破解|登录我的|真实密钥|付款|转账/i.test(goal)) {
        return fail(409, 'AGENT_GOAL_OUT_OF_SCOPE', {
          message: '该目标超出公开安全模拟边界：JobPilot 绝不自动投递、绝不自动发送消息，也不访问真实招聘账号。请改为探索、评估或整理合成岗位草稿。',
        });
      }
      const cities = body.plan?.cities || body.cities || ['城市 A', '城市 B'];
      const keywords = body.plan?.keywords || body.keywords || [goal.slice(0, 18)];
      const payloadHash = fakeSha256(JSON.stringify({
        goal_text: goal,
        cities,
        keywords,
        plan: body.plan || null,
      }));
      // Fix1-1: Strict idempotency by request_id + canonical payload fingerprint
      const existing = state.agent.tasks.find((t) => t.request_id === reqId);
      if (existing) {
        const prevHash = existing.request_payload_hash || fakeSha256(JSON.stringify({ goal_text: existing.goal_text }));
        if (prevHash !== payloadHash || existing.goal_text !== goal) {
          return fail(409, 'AGENT_REQUEST_ID_CONFLICT', {
            message: '相同 request_id 的求职目标或计划参数与原请求不一致，已拒绝（原任务未受影响）。',
            request_id: reqId,
            existing_task_id: existing.task_id,
          });
        }
        return ok({
          api_version: 'w3c1-agent-control-v2',
          receipt_version: 'd4-wire01-agent-receipt-v1',
          replayed: true,
          simulated: true,
          task_status: clone(existing),
          receipt: { request_id: reqId, task_id: existing.task_id, plan: existing.plan, simulated: true },
        });
      }
      state.agent.seq += 1;
      const taskId = `agt-sim-${String(state.agent.seq).padStart(3, '0')}`;
      const planHash = fakeSha256(`${taskId}:${reqId}:${goal}`);
      const task = {
        task_id: taskId,
        request_id: reqId,
        request_payload_hash: payloadHash,
        goal,
        goal_text: goal,
        goal_summary: goal,
        state: 'WAITING_APPROVAL',
        status: 'WAITING_APPROVAL',
        sub_stage: 'WAITING_APPROVAL',
        plan_version: 1,
        generation: 1,
        plan_hash: planHash,
        approval_id: '',
        approve_request_id: '',
        cancel_request_id: '',
        created_at: nowIso(),
        updated_at: nowIso(),
        simulated: true,
        summary: `已根据「${goal.slice(0, 28)}」制定 5 阶段模拟计划（创建不等于执行，等待你显式确认）。`,
        plan: {
          cities,
          keywords,
          platforms: [
            { platform: 'boss', cities, keywords },
            { platform: 'zhaopin', cities, keywords },
          ],
        },
        steps: [
          { stage: 1, title: '制定模拟执行计划', status: 'WAITING_APPROVAL', detail: `目标已绑定计划哈希 ${planHash.slice(0, 8)}，确认前零动作` },
          { stage: 2, title: '双平台模拟岗位探索', status: 'PENDING', detail: `计划覆盖 ${cities.join('、')} · ${keywords.join('、')}` },
          { stage: 3, title: '模拟五维岗评', status: 'PENDING', detail: '按五维合成规则补全待评岗位并排序' },
          { stage: 4, title: '人工选岗确认（必经门禁）', status: 'PENDING', detail: '默认零预选，仅由用户手动勾选拟沟通名单' },
          { stage: 5, title: '沟通草稿准备（不自动发送）', status: 'PENDING', detail: '人审后本地复制或导出合成 Word' },
        ],
      };
      state.agent.tasks.unshift(task);
      addAudit(state, 'Agent 工作台', `制定模拟计划 ${taskId}：${goal.slice(0, 32)}（待人工确认）`, 'WAITING');
      saveState();
      if (typeof document !== 'undefined') {
        document.dispatchEvent(new CustomEvent('jp:agent-state-changed', { detail: { action: 'create', task: clone(task) } }));
      }
      return ok({
        api_version: 'w3c1-agent-control-v2',
        receipt_version: 'd4-wire01-agent-receipt-v1',
        simulated: true,
        task_status: clone(task),
        receipt: { request_id: reqId, task_id: taskId, plan: task.plan, simulated: true },
      });
    }

    const reqLookup = path.match(/^v2\/agent\/requests\/([^/]+)$/);
    if (reqLookup) {
      const rid = decodeURIComponent(reqLookup[1]);
      const t = state.agent.tasks.find((x) => x.request_id === rid || x.last_action_request_id === rid || x.approve_request_id === rid || x.cancel_request_id === rid);
      if (!t) return fail(404, 'AGENT_REQUEST_NOT_FOUND', { request_id: rid });
      return ok({
        api_version: 'w3c1-agent-control-v2',
        request_id: rid,
        status: t.state,
        state: t.state,
        task_status: clone(t),
      });
    }

    const taskAct = path.match(/^v2\/agent\/tasks\/([^/]+)\/(approve|cancel|pause|resume)$/);
    if (taskAct && isPost) {
      const taskId = decodeURIComponent(taskAct[1]);
      const action = taskAct[2];
      const task = state.agent.tasks.find((t) => t.task_id === taskId);
      if (!task) return fail(404, 'AGENT_TASK_NOT_FOUND');

      const providedHash = body.expected_plan_hash !== undefined ? body.expected_plan_hash : body.plan_hash;
      const providedVer = body.expected_plan_version !== undefined ? body.expected_plan_version : body.plan_version;
      const providedGen = body.expected_generation !== undefined ? body.expected_generation : body.generation;
      const reqId = String(body.request_id || '').trim();

      // Fix1-2: Strict plan_hash / plan_version / generation validation BEFORE any state change
      if (action === 'approve' && (!providedHash || String(providedHash) !== String(task.plan_hash))) {
        return fail(409, 'AGENT_PLAN_HASH_MISMATCH', {
          message: '审批请求的计划版本哈希缺失或不匹配，已拒绝（原任务状态未改变）。',
          expected_plan_hash: task.plan_hash,
        });
      }
      if (action !== 'approve' && providedHash !== undefined && providedHash !== '' && String(providedHash) !== String(task.plan_hash)) {
        return fail(409, 'AGENT_PLAN_HASH_MISMATCH', { message: '计划版本哈希已变化，请先刷新核对。' });
      }
      if (providedVer !== undefined && providedVer !== '' && String(providedVer) !== String(task.plan_version)) {
        return fail(409, 'AGENT_PLAN_VERSION_MISMATCH', { message: '计划版本号不匹配，请先刷新核对。' });
      }

      // Fix1-3: Strict state transition & duplicate/cancelled guards (zero side effects on reject)
      if (action === 'approve') {
        if (task.state === 'CANCELLED') {
          return fail(409, 'AGENT_TASK_CANCELLED', { message: '任务已取消，不可通过审批复活。' });
        }
        if (task.state !== 'WAITING_APPROVAL') {
          // Same request_id replay is strictly idempotent with ZERO re-execution; different request_id is rejected 409
          if (reqId && task.approve_request_id && reqId === task.approve_request_id) {
            return ok({
              api_version: 'w3c1-agent-control-v2',
              receipt_version: 'd4-wire01-agent-receipt-v1',
              replayed: true,
              simulated: true,
              task_status: clone(task),
              approval: {
                approval_id: task.approval_id,
                plan_hash: task.plan_hash,
                plan_version: task.plan_version,
                simulated: true,
              },
              receipt: {
                action: 'approve',
                replayed: true,
                generation_before: task.generation - 1,
                generation_after: task.generation,
                simulated: true,
              },
            });
          }
          return fail(409, 'AGENT_TASK_ALREADY_APPROVED', {
            message: '该计划已完成审批，拒绝重复审批与二次执行。',
            current_state: task.state,
            current_generation: task.generation,
          });
        }
        if (providedGen !== undefined && providedGen !== '' && Number(providedGen) !== Number(task.generation)) {
          return fail(409, 'AGENT_GENERATION_CONFLICT', { message: '任务代次已更新，请先刷新对账。' });
        }
        const genBefore = task.generation;
        task.generation += 1;
        task.updated_at = nowIso();
        task.last_action_request_id = reqId;
        task.approve_request_id = reqId || `apr-req-${task.generation}`;
        const approvalId = body.approval_id || `apr-sim-${Date.now().toString(36)}`;
        task.approval_id = approvalId;
        task.state = 'RUNNING';
        task.status = 'RUNNING';
        task.sub_stage = 'WAITING_HUMAN';
        task.summary = '模拟审批已生效：已完成模拟双岗探校验与待评更新，现可前往「岗位评估」完成人工选岗（零预选）。';
        task.steps = [
          { stage: 1, title: '制定模拟执行计划', status: 'DONE', detail: `审批编号 ${approvalId}（仅作用于本地模拟状态）` },
          { stage: 2, title: '双平台模拟岗位探索', status: 'DONE', detail: '已核对 BOSS 与智联合并去重结果，共 12 条合成 JD' },
          { stage: 3, title: '模拟五维岗评', status: 'DONE', detail: '已为当前批次补齐合成五维评分与证据摘录' },
          { stage: 4, title: '人工选岗确认（必经门禁）', status: 'WAITING_HUMAN', detail: '等待你在「岗位评估」手动勾选拟沟通岗位' },
          { stage: 5, title: '沟通草稿准备（不自动发送）', status: 'PENDING', detail: '确认名单后再前往沟通助手审校与导出合成 Word' },
        ];
        // Evaluate any pending row deterministically so the user sees tangible new simulated evaluation results
        const pendingRow = state.evaluation_rows.find((r) => r.bucket === '待评');
        if (pendingRow) {
          pendingRow.bucket = '直接沟通';
          pendingRow.action = '直接沟通';
          pendingRow.contact_action = '直接沟通';
          pendingRow.fit = 'A';
          pendingRow.fit_grade = 'A';
          pendingRow.fit_label = 'A · 高度适配';
          pendingRow.score = 80.4;
          pendingRow.value_score = 80.4;
          pendingRow.value_range = '73.5–87.3';
          pendingRow.evaluation_id = 5099;
          pendingRow.evaluated_at = nowIso().slice(0, 19).replace('T', ' ');
          pendingRow.summary = '由 Agent 模拟流水线完成五维合成评估：工作流与审批产品经验高度贴合（合成模拟）。';
          pendingRow.result = {
            evaluation_id: 5099,
            contact_action: '直接沟通',
            personal_fit: 'A',
            personal_fit_label: 'A · 高度适配',
            value_score: 80.4,
            value_range: '73.5–87.3',
            summary: pendingRow.summary,
            dimensions: [
              { code: 'A', name: '核心职责与专业积累', verdict: '强匹配', evidence: '主导审批工作流、状态机与权限隔离系统的 PRD 原型设计与需求分析' },
              { code: 'B', name: '具体产品与赛道', verdict: 'B 端工作流 + AI 辅助', evidence: '结合 AI 工作流编排能力探索智能辅助决策体验' },
              { code: 'C', name: '企业平台', verdict: '500-999人 · 合成样本', evidence: pendingRow.company },
              { code: 'D', name: '薪酬价值', verdict: pendingRow.salary, evidence: pendingRow.salary },
              { code: 'E', name: '城市与产业就业机会', verdict: pendingRow.city, evidence: pendingRow.city },
            ],
          };
        }
        addAudit(state, 'Agent 工作台', `确认执行模拟任务 ${taskId}（审批 ${approvalId}），完成模拟评估并停在人工选岗门禁`, 'OK');
        saveState();
        if (typeof document !== 'undefined') {
          document.dispatchEvent(new CustomEvent('jp:agent-state-changed', { detail: { action: 'approve', task: clone(task) } }));
          document.dispatchEvent(new CustomEvent('jp:guided-agent-result', { detail: { task_id: taskId, generation: task.generation } }));
        }
        return ok({
          api_version: 'w3c1-agent-control-v2',
          receipt_version: 'd4-wire01-agent-receipt-v1',
          simulated: true,
          task_status: clone(task),
          approval: {
            approval_id: approvalId,
            plan_hash: task.plan_hash,
            plan_version: task.plan_version,
            simulated: true,
          },
          receipt: {
            action: 'approve',
            generation_before: genBefore,
            generation_after: task.generation,
            simulated: true,
          },
        });
      }

      if (action === 'pause') {
        if (task.state !== 'RUNNING') {
          return fail(409, 'AGENT_TASK_NOT_RUNNING', { message: '当前任务未处于运行状态，无法暂停。' });
        }
        if (providedGen !== undefined && providedGen !== '' && Number(providedGen) !== Number(task.generation)) {
          return fail(409, 'AGENT_GENERATION_CONFLICT', { message: '任务代次已更新，请先刷新对账。' });
        }
        const genBefore = task.generation;
        task.generation += 1;
        task.state = 'PAUSED';
        task.status = 'PAUSED';
        task.updated_at = nowIso();
        task.summary = '用户已暂停该模拟任务，需显式恢复才可继续。';
        addAudit(state, 'Agent 工作台', `暂停模拟任务 ${taskId}`, 'PAUSED');
        saveState();
        if (typeof document !== 'undefined') {
          document.dispatchEvent(new CustomEvent('jp:agent-state-changed', { detail: { action: 'pause', task: clone(task) } }));
        }
        return ok({
          api_version: 'w3c1-agent-control-v2',
          receipt_version: 'd4-wire01-agent-receipt-v1',
          simulated: true,
          task_status: clone(task),
          receipt: { action: 'pause', generation_before: genBefore, generation_after: task.generation, simulated: true },
        });
      }

      if (action === 'resume') {
        if (task.state !== 'PAUSED') {
          return fail(409, 'AGENT_TASK_NOT_PAUSED', { message: '仅已暂停的任务允许显式恢复，已取消任务不可恢复。' });
        }
        if (providedGen !== undefined && providedGen !== '' && Number(providedGen) !== Number(task.generation)) {
          return fail(409, 'AGENT_GENERATION_CONFLICT', { message: '任务代次已更新，请先刷新对账。' });
        }
        const genBefore = task.generation;
        task.generation += 1;
        task.state = 'RUNNING';
        task.status = 'RUNNING';
        task.updated_at = nowIso();
        task.summary = '用户已显式恢复模拟任务。';
        addAudit(state, 'Agent 工作台', `恢复模拟任务 ${taskId}`, 'OK');
        saveState();
        if (typeof document !== 'undefined') {
          document.dispatchEvent(new CustomEvent('jp:agent-state-changed', { detail: { action: 'resume', task: clone(task) } }));
        }
        return ok({
          api_version: 'w3c1-agent-control-v2',
          receipt_version: 'd4-wire01-agent-receipt-v1',
          simulated: true,
          task_status: clone(task),
          receipt: { action: 'resume', generation_before: genBefore, generation_after: task.generation, simulated: true },
        });
      }

      // Cancel
      if (task.state === 'CANCELLED') {
        if (reqId && task.cancel_request_id && reqId === task.cancel_request_id) {
          return ok({
            api_version: 'w3c1-agent-control-v2',
            receipt_version: 'd4-wire01-agent-receipt-v1',
            replayed: true,
            simulated: true,
            task_status: clone(task),
            receipt: { action: 'cancel', replayed: true, generation_before: task.generation - 1, generation_after: task.generation, simulated: true },
          });
        }
        return fail(409, 'AGENT_TASK_ALREADY_CANCELLED', { message: '该任务已取消。' });
      }
      if (providedGen !== undefined && providedGen !== '' && Number(providedGen) !== Number(task.generation)) {
        return fail(409, 'AGENT_GENERATION_CONFLICT', { message: '任务代次已更新，请先刷新对账。' });
      }
      const genBefore = task.generation;
      task.generation += 1;
      task.updated_at = nowIso();
      task.last_action_request_id = reqId;
      task.cancel_request_id = reqId || `can-req-${task.generation}`;
      task.state = 'CANCELLED';
      task.status = 'CANCELLED';
      task.sub_stage = 'CANCELLED';
      task.summary = '用户已取消该模拟计划，未触发任何后台执行。';
      task.steps = task.steps.map((s) => ({ ...s, status: s.status === 'DONE' ? 'DONE' : 'CANCELLED' }));
      addAudit(state, 'Agent 工作台', `取消模拟任务 ${taskId}`, 'CANCELLED');
      saveState();
      if (typeof document !== 'undefined') {
        document.dispatchEvent(new CustomEvent('jp:agent-state-changed', { detail: { action: 'cancel', task: clone(task) } }));
      }
      return ok({
        api_version: 'w3c1-agent-control-v2',
        receipt_version: 'd4-wire01-agent-receipt-v1',
        simulated: true,
        task_status: clone(task),
        receipt: {
          action: 'cancel',
          generation_before: genBefore,
          generation_after: task.generation,
          simulated: true,
        },
      });
    }

    const taskGet = path.match(/^v2\/agent\/tasks\/([^/]+)$/);
    if (taskGet) {
      const taskId = decodeURIComponent(taskGet[1]);
      const task = state.agent.tasks.find((t) => t.task_id === taskId);
      if (!task) return fail(404, 'AGENT_TASK_NOT_FOUND');
      return ok({ api_version: 'w3c1-agent-control-v2', task_status: clone(task) });
    }

    /* ----- SC: BOSS Scout (be02-scout-ev-v1) ----- */
    if (path === 'scope-capabilities') {
      return ok({
        scope_editor: true,
        new_run: true,
        continue_ended: true,
        features: { new_run: true, continue_ended: true, scope_editor: true },
        cities: ['城市 A', '城市 B', '城市 C', '苏州', '杭州', '上海', '南京'],
        company_scales: [
          { code: '301', label: '0-20人' },
          { code: '302', label: '20-99人' },
          { code: '303', label: '100-499人' },
          { code: '304', label: '500-999人' },
          { code: '305', label: '1000-9999人' },
          { code: '306', label: '10000人以上' },
        ],
        experience_options: [
          { value: 'within_5_years', label: '≤5年（默认）', default: true },
          { value: 'unlimited', label: '不限', default: false },
        ],
        simulated: true,
      });
    }

    if (path === 'status') {
      const run = state.boss.run;
      const rState = run?.state || 'IDLE';
      const locked = ['RUNNING', 'PAUSED', 'BLOCKED'].includes(rState);
      const allowed = rState === 'RUNNING' ? ['pause', 'finish']
        : rState === 'PAUSED' ? ['resume', 'finish']
        : rState === 'PARTIAL_COMPLETE' ? ['new-run', 'continue-ended']
        : rState === 'COMPLETE' ? ['new-run']
        : ['start'];
      return ok({
        simulated: true,
        server_time: Math.floor(Date.now() / 1000),
        bridge: {
          paired: state.boss.paired,
          connected: state.boss.connected,
          bound: state.boss.bound,
          identity_checked: state.boss.identity_checked,
          blocked: false,
          stage: rState === 'RUNNING' ? 'COLLECTING' : 'IDLE',
          last_seen: Math.floor(Date.now() / 1000),
          version: '2.0.0-public-sim',
          pair_code: state.boss.pair_code,
        },
        pairing: {
          paired: state.boss.paired,
          code: state.boss.pair_code,
        },
        site_access: { status: 'OK', reason: '公开纯静态模拟模式（未访问外部招聘网站）' },
        readiness: { exclusions_loaded: true, simulated: true },
        exclusion_keys: state.favorites.exclusions.length,
        scope_progress: {
          total_segments: 4,
          processed_segments: 3,
          current: { city: '城市 A', keyword: 'AI 应用实施', page: 2 },
        },
        counts: {
          NEW_FULL_JD: run?.counts?.full ?? 7,
          OLD_JD_COMPLETED: 0,
          UPDATED_JD: 0,
        },
        summary: {
          full: run?.counts?.full ?? 7,
          seen: (run?.counts?.full ?? 7) + (run?.counts?.skipped ?? 4) + (run?.counts?.pending ?? 1),
          confirmed_list_pages: 3,
          pending: run?.counts?.pending ?? 1,
          skipped: run?.counts?.skipped ?? 4,
          issues: run?.counts?.error ?? 0,
        },
        handoffs: [
          { wave: 1, snapshot_sha256: fakeSha256('boss-demo-wave-1'), posting_ids: JSON.stringify([101, 103, 104, 106, 108, 111, 113]) },
        ],
        coverage_summary: {
          total_segments: 4,
          source_exhausted: 3,
          early_stopped: 1,
          city_unverified: 0,
          page_unconfirmed: 0,
          unsearched: 0,
          pending_details: run?.counts?.pending ?? 1,
          held_details: 0,
        },
        config: clone(state.boss.config),
        next_scope: clone(state.boss.next_scope),
        run: run ? { ...clone(run), reason: String(run.reason || run.reason_code || '') } : null,
        experience: {
          engine: 'boss',
          supported_options: [
            { value: 'within_5_years', label: '≤5年（默认）', default: true },
            { value: 'unlimited', label: '不限', default: false },
          ],
          default: 'within_5_years',
          current: run ? run.config.experience_filter : 'within_5_years',
          next: (state.boss.next_scope || state.boss.config).experience_filter,
          current_detail: run ? { run_id: run.run_id, state: run.state, experience_filter: run.config.experience_filter } : null,
          locked,
          lock_reason: locked ? rState : '',
          scope_editable: !locked,
          next_editable: true,
          allowed_actions: allowed,
        },
      });
    }

    if (path === 'decisions') {
      return ok({
        run_id: state.boss.run?.run_id || '',
        rows: clone(state.boss.run?.decisions || []),
        total: (state.boss.run?.decisions || []).length,
        simulated: true,
      });
    }

    if ((path === 'scope' || path === 'configure') && isPost) {
      if (state.boss.run?.state === 'RUNNING') {
        return fail(409, 'PAUSE_BEFORE_CONFIGURING', { message: '当前采集轮次运行中，请先暂停再修改下一轮范围。' });
      }
      if (body.experience_filter !== undefined && !['within_5_years', 'unlimited'].includes(body.experience_filter)) {
        return fail(409, 'EXPERIENCE_FILTER_INVALID', { message: '仅支持 within_5_years（≤5年）或 unlimited（不限）。' });
      }
      if (body.company_scales !== undefined) {
        const validCodes = new Set(['301', '302', '303', '304', '305', '306']);
        if (!Array.isArray(body.company_scales) || body.company_scales.some((c) => !validCodes.has(String(c)))) {
          return fail(409, 'COMPANY_SCALE_INVALID', { message: '公司规模代码超出平台允许范围（空数组表示不限规模）。' });
        }
      }
      const hasUnfinished = ['PAUSED', 'BLOCKED', 'PARTIAL_COMPLETE'].includes(state.boss.run?.state);
      const target = hasUnfinished
        ? (state.boss.next_scope = { ...(state.boss.next_scope || state.boss.config) })
        : state.boss.config;
      if (Array.isArray(body.cities)) target.cities = body.cities;
      if (Array.isArray(body.keywords)) target.keywords = body.keywords;
      if (Array.isArray(body.company_scales)) target.company_scales = body.company_scales;
      if (body.experience_filter) target.experience_filter = body.experience_filter;
      if (body.target_limit) target.target_limit = Number(body.target_limit);
      addAudit(state, 'BOSS 岗探（模拟）', `更新${hasUnfinished ? '下一轮' : '采集'}范围配置（经验=${target.experience_filter}，规模=${target.company_scales.length ? target.company_scales.join(',') : '不限'}）`, 'OK');
      saveState();
      return ok({ ok: true, config: clone(state.boss.config), next_scope: clone(state.boss.next_scope) });
    }

    if (['start', 'new-run', 'continue-ended', 'pause', 'resume', 'finish', 'renew-code'].includes(path) && isPost) {
      if (path === 'renew-code') {
        state.boss.pair_code = 'DEMO-BOSS-' + Math.floor(1000 + Math.random() * 9000);
        saveState();
        return ok({ ok: true, pair_code: state.boss.pair_code });
      }
      if (path === 'pause') {
        if (state.boss.run) state.boss.run.state = 'PAUSED';
        addAudit(state, 'BOSS 岗探（模拟）', '暂停模拟采集，当前轮范围保持冻结', 'PAUSED');
      } else if (path === 'resume' || path === 'continue-ended') {
        if (state.boss.run) {
          state.boss.run.state = 'RUNNING';
          state.boss.run.counts.full += 1;
          state.boss.run.counts.pending = Math.max(0, state.boss.run.counts.pending - 1);
          state.boss.run.decisions.unshift({
            id: Date.now() % 100000,
            company: '新纪元云原生（合成）',
            title: 'LLM 应用交付工程师',
            city: '城市 C',
            state: 'FULL_JD',
            reason: '续采补齐完整 JD（模拟入库待评）',
            experience: '1-3年',
          });
        }
        addAudit(state, 'BOSS 岗探（模拟）', '恢复模拟采集并补齐 1 条合成完整 JD', 'OK');
      } else if (path === 'finish') {
        if (state.boss.run) {
          state.boss.run.state = 'PARTIAL_COMPLETE';
          state.boss.run.reason_code = 'USER_ENDED_UNFINISHED_SCOPE';
        }
        addAudit(state, 'BOSS 岗探（模拟）', '结束并封存本轮模拟采集结果，已交接岗评队列', 'OK');
      } else if (path === 'start' || path === 'new-run') {
        const cfg = clone(state.boss.next_scope || state.boss.config);
        state.boss.config = clone(cfg);
        state.boss.next_scope = null;
        state.boss.run = {
          run_id: `scout_boss_sim_${Date.now().toString(36)}`,
          state: 'RUNNING',
          reason_code: '',
          scope_complete: false,
          config: cfg,
          counts: { full: 4, pending: 2, skipped: cfg.experience_filter === 'unlimited' ? 0 : 1, error: 0, target: cfg.target_limit || 30 },
          decisions: [
            { id: 11, company: '云帆智造科技（合成）', title: 'AI 应用实施顾问（制造数字化）', city: cfg.cities[0] || '城市 A', state: 'FULL_JD', reason: '新轮模拟采集入库', experience: '1-3年' },
            { id: 12, company: '智汇供应链科技（合成）', title: '数字化交付项目经理', city: cfg.cities[0] || '城市 C', state: cfg.experience_filter === 'unlimited' ? 'FULL_JD' : 'SKIPPED', reason: cfg.experience_filter === 'unlimited' ? '不限经验策略放行（模拟）' : 'EXPERIENCE_OVER_FIVE（≤5年策略过滤）', experience: '5-10年' },
          ],
        };
        addAudit(state, 'BOSS 岗探（模拟）', `启动新模拟轮次 ${state.boss.run.run_id}（经验=${cfg.experience_filter}）`, 'OK');
      }
      saveState();
      return handleControlApi('status', undefined);
    }

    /* ----- EV: Evaluation & Detail ----- */
    if (path === 'evaluation') {
      const bucket = params.get('bucket') || '直接沟通';
      const platform = (params.get('platform') || '').toLowerCase();
      const city = params.get('city') || '';
      const fit = params.get('fit') || '';
      const q = (params.get('query') || '').trim().toLowerCase();
      const sort = params.get('sort') || 'fit_then_value';
      const page = Math.max(1, parseInt(params.get('page') || '1', 10) || 1);
      const size = Math.max(1, Math.min(50, parseInt(params.get('size') || '10', 10) || 10));

      const buckets = buildEvalBuckets(state.evaluation_rows);
      let rows = [...state.evaluation_rows];
      if (bucket && bucket !== '全部') rows = rows.filter((r) => (r.bucket || r.action) === bucket);
      if (platform) rows = rows.filter((r) => String(r.platform).toLowerCase() === platform);
      if (city) rows = rows.filter((r) => r.city === city);
      if (fit) rows = rows.filter((r) => r.fit === fit);
      if (q) {
        rows = rows.filter((r) =>
          `${r.company} ${r.title} ${r.city} ${r.summary} ${(r.tags || []).join(' ')} ${r.jd_text}`.toLowerCase().includes(q)
        );
      }

      const fitRank = { A: 1, B: 2, C: 3, U: 4, D: 5 };
      rows.sort((a, b) => {
        if (sort === 'score') return (b.score ?? -1) - (a.score ?? -1);
        if (sort === 'newest') return String(b.evaluated_at || '').localeCompare(String(a.evaluated_at || ''));
        return (fitRank[a.fit] || 9) - (fitRank[b.fit] || 9) || (b.score ?? -1) - (a.score ?? -1);
      });

      const total = rows.length;
      const start = (page - 1) * size;
      const paged = rows.slice(start, start + size).map((r) => ({
        ...clone(r),
        salary_text: r.salary_text || r.salary || '',
        experience_requirement: r.experience_requirement || r.experience || '1-3年 / ≤5年策略',
        platform_label: r.platform === 'boss' ? 'BOSS' : '智联',
        fit_band: typeof r.fit === 'string' ? r.fit : (r.fit?.band || 'B'),
        fit: typeof r.fit === 'object' && r.fit !== null
          ? { fit_band: r.fit.fit_band || r.fit.band || 'B', fit_summary: r.fit.fit_summary || r.summary || '', ...r.fit }
          : {
              fit_band: r.fit || 'U',
              band: r.fit || 'U',
              grade: r.fit || 'U',
              label: r.fit_label || r.fit || 'U · 待核',
              fit_summary: r.summary || '',
              fit_source: r.bucket === '待评' ? 'pending' : 'evaluated',
            },
        action_basis: {
          action: r.action || r.bucket || '待评',
          evaluation_id: r.evaluation_id,
          reason: r.summary || r.result?.summary || '核心职责与数字化/AI 落地背景匹配。',
          summary: r.summary || '',
        },
        result: r.result
          ? { ...clone(r.result), S_ref: r.result.S_ref ?? r.score, bucket: r.bucket }
          : (r.score != null ? { S_ref: r.score, bucket: r.bucket, summary: r.summary } : null),
      }));
      const cities = [...new Set(state.evaluation_rows.map((r) => r.city))].sort();

      return ok({
        simulated: true,
        rows: paged,
        total,
        page,
        size,
        counts: buckets,
        buckets,
        cities,
        policy_version: 'public-sim-eval-v2',
      });
    }

    if (path === 'evaluation-progress') {
      const pending = state.evaluation_rows.filter((r) => r.bucket === '待评').length;
      const evaluated = state.evaluation_rows.length - pending;
      return ok({
        simulated: true,
        state: state.evaluation_engine.paused ? 'PAUSED' : (pending > 0 ? 'READY' : 'IDLE'),
        paused: state.evaluation_engine.paused,
        counts: { pending, evaluated, total: state.evaluation_rows.length, failed: 0 },
        model: '公开规则模拟器（非真实 LLM）',
      });
    }

    if (path === 'evaluation-detail') {
      const pid = Number(params.get('posting_id'));
      const row = state.evaluation_rows.find((r) => r.id === pid);
      if (!row) return fail(404, 'EVALUATION_DETAIL_NOT_FOUND');
      return ok({
        id: row.id,
        posting_id: row.id,
        detail_id: row.detail_id,
        jd_hash: row.jd_hash,
        evaluation_id: row.evaluation_id,
        job: clone(row),
        jd_text: row.jd_text,
        result: clone(row.result),
        history: clone(row.history || []),
        simulated: true,
      });
    }

    if (path === 'posting-state' && isPost) {
      const pid = Number(body.posting_id || body.id);
      const row = state.evaluation_rows.find((r) => r.id === pid);
      if (!row) return fail(404, 'POSTING_NOT_FOUND');
      row.user_state = String(body.state || body.user_state || '');
      saveState();
      return ok({ ok: true, posting_id: pid, user_state: row.user_state });
    }

    if (path === 'posting-state-batch' && isPost) {
      const items = Array.isArray(body.items) ? body.items : [];
      for (const it of items) {
        const row = state.evaluation_rows.find((r) => r.id === Number(it.posting_id || it.id));
        if (row) row.user_state = String(it.state || '');
      }
      saveState();
      return ok({ ok: true, updated: items.length });
    }

    if (path === 'evaluation-control' && isPost) {
      const act = String(body.action || '');
      if (act === 'pause') {
        state.evaluation_engine.paused = true;
        state.evaluation_engine.state = 'PAUSED';
      } else if (act === 'resume' || act === 'start' || act === 'run_pending') {
        state.evaluation_engine.paused = false;
        state.evaluation_engine.state = 'IDLE';
        for (const r of state.evaluation_rows) {
          if (r.bucket === '待评') {
            r.bucket = '直接沟通';
            r.action = '直接沟通';
            r.contact_action = '直接沟通';
            r.fit = 'A';
            r.fit_grade = 'A';
            r.fit_label = 'A · 高度适配';
            r.score = 80.4;
            r.value_score = 80.4;
            r.value_range = '73.5–87.3';
            r.evaluation_id = 5100 + r.id;
            r.evaluated_at = nowIso().slice(0, 19).replace('T', ' ');
            r.summary = '模拟评估完成：工作流产品与跨部门协作匹配度高（合成模拟）。';
            r.result = {
              evaluation_id: r.evaluation_id,
              contact_action: '直接沟通',
              personal_fit: 'A',
              personal_fit_label: 'A · 高度适配',
              value_score: 80.4,
              value_range: '73.5–87.3',
              summary: r.summary,
              dimensions: [
                { code: 'A', name: '核心职责与专业积累', verdict: '强匹配', evidence: r.jd_text.slice(0, 64) },
              ],
            };
          }
        }
        addAudit(state, '岗位评估（模拟）', '执行待评岗位模拟评估，更新推荐清单', 'OK');
      }
      saveState();
      return handleControlApi('evaluation-progress', undefined);
    }

    /* ----- EV -> COMM Tri-Source Batch Handoff (be01-comm-v1) ----- */
    if (path === 'greetings/batches' && isPost) {
      const source = String(body.source || '').toUpperCase();
      if (source === 'AGENT') {
        return fail(403, 'COMM_AGENT_CONFIRMED_HANDOFF_REQUIRED', { message: 'Agent 来源禁止普通 HTTP 直接提交，必须经确认交接门禁。' });
      }
      if (!['EV', 'FAV', 'MANUAL'].includes(source)) {
        return fail(422, 'INPUT_VALIDATION_FAILED', { message: '不支持的名单来源。' });
      }
      const reqId = String(body.request_id || '').trim();
      const roundId = String(body.source_round_id || 'round-default').trim();
      const items = Array.isArray(body.items) ? body.items : [];
      if (!reqId || !/^[A-Za-z0-9_.:-]{1,128}$/.test(roundId) || !items.length) {
        return fail(422, 'INPUT_VALIDATION_FAILED', { message: '缺少合法的 request_id、source_round_id 或选中岗位。' });
      }
      const reqKey = JSON.stringify({ source, roundId, items: items.map((i) => [i.posting_id, i.detail_id, i.jd_hash, i.evaluation_id ?? null]) });
      const prev = state.greetings.batches.find((b) => b.request_id === reqId);
      if (prev) {
        if (prev.req_key && prev.req_key !== reqKey) {
          return fail(409, 'COMM_REQUEST_ID_CONFLICT', { message: '相同 request_id 的请求内容不一致，已拒绝。' });
        }
        return ok({
          api_version: 'be01-comm-v1',
          batch_id: prev.batch_id,
          source: prev.source,
          source_version: { round_id: prev.source_round_id },
          accepted_count: prev.receipt_items.length,
          state: 'AWAITING_AUTHORIZATION',
          items: prev.receipt_items,
          rules_version: prev.rules_version,
          rules_hash: prev.rules_hash,
          fact_version: prev.fact_version,
          created_at: prev.created_at,
          replayed: true,
        });
      }
      const seenPids = new Set();
      const accepted = [];
      for (const it of items) {
        const pid = Number(it.posting_id);
        if (seenPids.has(pid)) return fail(409, 'COMM_SELECTION_INVALID', { message: '存在重复岗位。' });
        seenPids.add(pid);
        const row = state.evaluation_rows.find((r) => r.id === pid);
        if (!row || Number(it.detail_id) !== row.detail_id || String(it.jd_hash) !== row.jd_hash) {
          return fail(409, 'COMM_SNAPSHOT_CHANGED', { message: `岗位 ${pid} 的 JD 快照已变化，请刷新后再确认名单。` });
        }
        if (it.evaluation_id !== null && it.evaluation_id !== undefined && Number(it.evaluation_id) !== row.evaluation_id) {
          return fail(409, 'COMM_EVALUATION_VERSION_MISMATCH', { message: `岗位 ${pid} 的评估版本不匹配当前 JD。` });
        }
        accepted.push({
          posting_id: row.id,
          detail_id: row.detail_id,
          jd_hash: row.jd_hash,
          evaluation_id: row.evaluation_id,
          platform: row.platform,
          job_id: row.job_id,
          company: row.company,
          title: row.title,
          synthetic: true,
          state: 'AWAITING_AUTHORIZATION',
        });
      }
      const batchId = reqId;
      const createdAt = nowIso();
      // Add to greetings queue (confirmation does NOT generate drafts!)
      for (const acc of accepted) {
        if (!state.greetings.rows.some((r) => r.id === acc.posting_id)) {
          const ev = state.evaluation_rows.find((r) => r.id === acc.posting_id);
          state.greetings.rows.unshift({
            id: ev.id,
            posting_id: ev.id,
            detail_id: ev.detail_id,
            jd_hash: ev.jd_hash,
            evaluation_id: ev.evaluation_id,
            platform: ev.platform,
            company: ev.company,
            title: ev.title,
            city: ev.city,
            salary: ev.salary,
            source,
            batch_id: batchId,
            state: 'PENDING',
            approved: false,
            current: true,
            version_id: null,
            version_number: 0,
            text: '',
            jd_text: ev.jd_text,
            synthetic: true,
            clauses: [],
            versions: [],
          });
        }
      }
      const batchRec = {
        batch_id: batchId,
        id: batchId,
        source,
        source_round_id: roundId,
        request_id: reqId,
        req_key: reqKey,
        state: 'AWAITING_AUTHORIZATION',
        created_at: createdAt,
        rules_version: 'comm-public-sim-v2',
        rules_hash: fakeSha256('comm-public-sim-v2'),
        fact_version: state.profile.profile_version,
        receipt_items: accepted,
      };
      state.greetings.batches.unshift(batchRec);
      // Real causality: advance active approved Agent task Stage 4 -> DONE, Stage 5 -> WAITING_HUMAN (never touch CANCELLED/unapproved tasks)
      const activeAgent = state.agent.tasks.find((t) => t.state === 'RUNNING' && t.sub_stage === 'WAITING_HUMAN');
      if (activeAgent && Array.isArray(activeAgent.steps)) {
        activeAgent.sub_stage = 'COMM_READY';
        activeAgent.updated_at = nowIso();
        activeAgent.summary = `已完成人工选岗（${accepted.length} 岗加入沟通名单），可在沟通助手生成并人审定稿。`;
        const s4 = activeAgent.steps.find((s) => s.stage === 4);
        const s5 = activeAgent.steps.find((s) => s.stage === 5);
        if (s4) { s4.status = 'DONE'; s4.detail = `已人工确认 ${accepted.length} 岗加入沟通名单（零预选）`; }
        if (s5) { s5.status = 'WAITING_HUMAN'; s5.detail = '名单已就绪，等待显式模拟生成与人工核校'; }
      }
      addAudit(state, '沟通助手（模拟）', `确认 ${source} 拟沟通名单（${accepted.length} 岗，未自动生成草稿）`, 'OK');
      saveState();
      if (typeof document !== 'undefined') {
        document.dispatchEvent(new CustomEvent('jp:comm-batch-confirmed', { detail: { batch_id: batchId, accepted_count: accepted.length, items: accepted } }));
      }
      return ok({
        api_version: 'be01-comm-v1',
        batch_id: batchId,
        source,
        source_version: { round_id: roundId },
        accepted_count: accepted.length,
        state: 'AWAITING_AUTHORIZATION',
        items: accepted,
        rules_version: batchRec.rules_version,
        rules_hash: batchRec.rules_hash,
        fact_version: batchRec.fact_version,
        created_at: createdAt,
        replayed: false,
      });
    }

    /* ----- CM: Greetings Workbench ----- */
    if (path === 'greetings') {
      return ok({
        simulated: true,
        model_ready: true,
        model: { model: 'public-rule-simulator-v2', reasoning_effort: 'standard' },
        model_inherited: false,
        rules: { version: 'comm-public-sim-v2' },
        config_summary: '公开纯静态规则模拟 · 确认名单与生成分离 · 绝不自动发送',
        rows: clone(state.greetings.rows).map((r) => ({ ...r, jd_ready: r.jd_ready !== false, salary_text: r.salary_text || r.salary || '' })),
        batches: clone(state.greetings.word_exports),
      });
    }

    if (path === 'greeting-posting') {
      const pid = Number(params.get('posting_id'));
      const row = state.greetings.rows.find((r) => r.id === pid);
      if (!row) return fail(404, 'GREETING_POSTING_NOT_FOUND');
      const ev = state.evaluation_rows.find((e) => e.id === pid);
      return ok({
        posting: { ...clone(row), salary_text: row.salary_text || row.salary || '' },
        jd_text: row.jd_text,
        evaluation: ev && ev.evaluation_id ? {
          id: ev.evaluation_id,
          action: ev.action || ev.bucket || '直接沟通',
          stage: `${ev.fit || 'A'} 级 · ${ev.score ?? 82} 分`,
          what_do: ev.summary || '负责制造数字化与 AI 应用场景方案梳理与交付落地。',
          hard_requirements: '具备业务流程梳理、数据分析与跨部门项目推进经验。',
        } : null,
        simulated: true,
      });
    }

    if (path === 'greeting-history') {
      const pid = Number(params.get('posting_id'));
      const row = state.greetings.rows.find((r) => r.id === pid);
      if (!row) return fail(404, 'GREETING_POSTING_NOT_FOUND');
      const versions = clone(row.versions || []).map((v) => ({
        origin: 'generated',
        rule_version: 'comm-public-sim-v2',
        prompt_version: 'prompt-v2',
        rules_hash: fakeSha256('comm-public-sim-v2'),
        evaluation_id: row.evaluation_id,
        clauses: ['固定开头', '已核实经历句段', '字数 120-160 校验'],
        ...v,
        model: typeof v.model === 'object' && v.model ? v.model : { model: v.model || 'public-rule-simulator-v2', reasoning_effort: 'standard' },
      }));
      return ok({ posting_id: pid, versions, simulated: true });
    }

    if (path === 'greeting-models') {
      return ok({
        models: [
          { id: 'public-rule-simulator-v2', name: '公开规则模拟生成器（零付费 · 无外部模型）', reasoning_efforts: ['standard'] },
        ],
        selected: { model: 'public-rule-simulator-v2', reasoning_effort: 'standard' },
        inherited: false,
        simulated: true,
      });
    }

    if (path === 'greeting-selection' && isPost) {
      const action = String(body.action || '');
      const pid = Number(body.posting_id);
      if (action === 'remove' && pid) {
        state.greetings.rows = state.greetings.rows.filter((r) => r.id !== pid);
        addAudit(state, '沟通助手（模拟）', `将岗位 #${pid} 移出拟推进名单`, 'OK');
      } else if (action === 'clear') {
        state.greetings.rows = [];
      }
      saveState();
      return ok({ ok: true, count: state.greetings.rows.length });
    }

    if (path === 'greeting-generate' && isPost) {
      const ids = Array.isArray(body.posting_ids) ? body.posting_ids.map(Number) : (body.posting_id ? [Number(body.posting_id)] : []);
      let count = 0;
      for (const pid of ids) {
        const row = state.greetings.rows.find((r) => r.id === pid);
        if (!row) continue;
        const verNum = (row.versions?.length || 0) + 1;
        const verId = 9100 + Math.floor(Math.random() * 800) + verNum;
        const text = `您好，关注到贵司「${row.title.slice(0, 18)}」岗位对业务流程梳理与数字化落地的需求。我在合成示例中具备需求分析、SQL 与 Python 自动化核验、MES 数字化上线验证以及 AI 工作流评测闭环实践，期待与您进一步交流该岗位的核心业务场景与团队分工，方便发一份简历供参考吗？`;
        const ver = {
          id: verId,
          version_number: verNum,
          text,
          approved: false,
          current: true,
          created_at: nowIso(),
          model: 'public-rule-simulator-v2',
        };
        row.versions = [ver, ...(row.versions || [])];
        row.version_id = verId;
        row.version_number = verNum;
        row.text = text;
        row.state = 'DRAFT';
        row.approved = false;
        row.clauses = [
          { label: '固定开头', ok: true, detail: `已对齐岗位名称（${row.title.slice(0, 16)}）` },
          { label: '已核实经历句段', ok: true, detail: '基于合成个人资料生成，未编造经历' },
          { label: '字数规则', ok: true, detail: `${Array.from(text).length} 字（处于 120–160 区间）` },
          { label: '人审状态', ok: false, detail: '请逐字核校并手动确认定稿' },
        ];
        count += 1;
      }
      const activeAgentGen = state.agent.tasks.find((t) => t.state === 'RUNNING' && (t.sub_stage === 'COMM_READY' || t.sub_stage === 'WAITING_HUMAN'));
      if (activeAgentGen && count > 0 && Array.isArray(activeAgentGen.steps)) {
        activeAgentGen.updated_at = nowIso();
        const s5 = activeAgentGen.steps.find((s) => s.stage === 5);
        if (s5) { s5.status = 'WAITING_HUMAN'; s5.detail = `已模拟生成 ${count} 份草稿，待人审定稿与本地导出`; }
      }
      addAudit(state, '沟通助手（模拟）', `按规则模拟生成 ${count} 份合成沟通草稿（待人审定稿）`, 'OK');
      saveState();
      return ok({ ok: true, generated: count, message: `已按规则模拟生成 ${count} 份合成草稿（请人工核校后确认定稿，绝不自动发送）。` });
    }

    if (path === 'greeting-review' && isPost) {
      const pid = Number(body.posting_id || body.id);
      const row = state.greetings.rows.find((r) => r.id === pid) || state.greetings.rows.find((r) => r.version_id === Number(body.version_id));
      if (!row) return fail(404, 'GREETING_POSTING_NOT_FOUND');
      const text = String(body.text ?? row.text ?? '').trim();
      const approve = Boolean(body.approve || body.action === 'approve' || body.action === 'confirm');
      const len = Array.from(text).length;
      if (!text) return fail(422, 'GREETING_TEXT_EMPTY', { message: '文案不能为空。' });
      const verNum = (row.versions?.length || 0) + 1;
      const verId = 9200 + Math.floor(Math.random() * 700) + verNum;
      const ver = {
        id: verId,
        version_number: verNum,
        text,
        approved: approve,
        current: true,
        created_at: nowIso(),
        model: approve ? 'human-approved-public-sim' : 'human-edited-draft',
      };
      row.versions = [ver, ...(row.versions || [])];
      row.version_id = verId;
      row.version_number = verNum;
      row.text = text;
      row.approved = approve;
      row.confirmed = approve;
      row.review_state = approve ? 'CONFIRMED' : 'DRAFT';
      row.state = approve ? 'CONFIRMED' : 'DRAFT';
      row.clauses = [
        { label: '人工编辑留痕', ok: true, detail: `已保存为版本 v${verNum}` },
        { label: '字数校验', ok: len >= 80 && len <= 220, detail: `当前 ${len} 字（建议 120–160 字）` },
        { label: '人审定稿状态', ok: approve, detail: approve ? '已人工确认定稿，可导出合成 Word' : '草稿已保存，尚未定稿' },
      ];
      addAudit(state, '沟通助手（模拟）', `${approve ? '人审定稿' : '保存草稿'}：${row.company} · ${row.title} (v${verNum})`, 'OK');
      saveState();
      return ok({ ok: true, row: clone(row), version: ver });
    }

    if (path === 'greeting-export' && isPost) {
      const verIds = Array.isArray(body.version_ids) ? body.version_ids.map(Number) : [];
      const selected = state.greetings.rows.filter((r) => r.approved && (!verIds.length || verIds.includes(r.version_id)));
      if (!selected.length) {
        return fail(409, 'GREETING_EXPORT_REQUIRES_APPROVED', { message: '仅允许导出已人工确认定稿且匹配当前 JD 的文案。' });
      }
      const expId = `word-sim-${Date.now().toString(36)}`;
      const filename = `JobPilot_V2_合成沟通文案_${selected.length}岗_${new Date().toISOString().slice(0, 10)}.docx`;
      const built = docxBuilder.buildGreetingsDocxBase64({
        title: `JobPilot V2.0 公开模拟沟通文案（共 ${selected.length} 岗）`,
        items: selected,
      });
      const rec = {
        id: expId,
        filename,
        created_at: nowIso(),
        docx: built.base64,
        byte_size: built.byteLength,
        word: { ready: selected.length, total: selected.length, status: 'READY' },
      };
      state.greetings.word_exports.unshift(rec);
      addAudit(state, '沟通助手（模拟）', `导出合成 Word 文件 ${filename}（${built.byteLength} 字节，${selected.length} 岗）`, 'OK');
      saveState();
      return ok({
        ok: true,
        batch_id: expId,
        id: expId,
        filename,
        docx: built.base64,
        byte_size: built.byteLength,
        word: rec.word,
        batch: { id: expId, word: rec.word },
      });
    }

    if (path === 'greeting-word-download' && isPost) {
      const bid = String(body.batch_id || '');
      const rec = state.greetings.word_exports.find((w) => w.id === bid) || state.greetings.word_exports[0];
      if (!rec) return fail(404, 'WORD_EXPORT_NOT_FOUND');
      return ok({ ok: true, filename: rec.filename, docx: rec.docx, byte_size: rec.byte_size });
    }

    if (path === 'greeting-control' && isPost) {
      return ok({ ok: true, model: state.greetings.model_config.model, effort: state.greetings.model_config.effort });
    }

    /* ----- ST_HI: Profile / Model Status / History Snapshots / Audit Logs / Research ----- */
    if (path === 'profile' && !isPost) {
      return ok(clone(state.profile));
    }

    if (path === 'profile' && isPost) {
      if (typeof body.name === 'string' && body.name.trim()) state.profile.name = body.name.trim().slice(0, 60);
      if (typeof body.background === 'string' && body.background.trim()) state.profile.background = body.background.trim().slice(0, 300);
      if (typeof body.target_roles === 'string' && body.target_roles.trim()) state.profile.target_roles = body.target_roles.trim().slice(0, 160);
      if (typeof body.target_cities === 'string' && body.target_cities.trim()) state.profile.target_cities = body.target_cities.trim().slice(0, 160);
      state.profile.profile_version = `pub-syn-profile-${Date.now().toString(36)}`;
      addAudit(state, '资料与设置', '更新本地浏览器合成求职资料（仅存于当前访客命名空间）', 'OK');
      saveState();
      return ok({ ok: true, ...clone(state.profile) });
    }

    if (path === 'model-status') {
      return ok({
        status: 'PUBLIC_SIMULATION_ONLY',
        model_name: '公开纯静态规则模拟器（零付费调用）',
        default_effort: '标准规则模拟（不调用外部云模型）',
        key_configured: false,
        web_key_entry_forbidden: true,
        simulated: true,
      });
    }

    if (path === 'history-snapshots') {
      const day = params.get('day') || '';
      const rows = day ? state.history_snapshots.filter((s) => s.day === day) : state.history_snapshots;
      const days = [...new Set(state.history_snapshots.map((s) => s.day))];
      return ok({ rows: clone(rows), days, total: rows.length, simulated: true });
    }

    if (path === 'history-snapshot') {
      const sid = params.get('snapshot_id') || '';
      const snap = state.history_snapshots.find((s) => s.snapshot_id === sid);
      if (!snap) return fail(404, 'HISTORY_SNAPSHOT_NOT_FOUND');
      return ok({ snapshot: clone(snap), ...clone(snap), simulated: true });
    }

    if (path === 'history-logs') {
      const rows = clone(state.agent.audit).map((a) => ({
        ...a,
        time: a.time || String(a.at || '').replace('T', ' ').slice(0, 16) || '2026-12-14 10:00',
        summary: a.summary || a.event || a.detail || '本机模拟操作',
      }));
      return ok({ rows, total: rows.length, simulated: true });
    }

    if (path === 'research-board') {
      const offset = Math.max(0, parseInt(params.get('offset') || '0', 10) || 0);
      const rows = state.research_board.slice(offset, offset + 30);
      return ok({
        rows: clone(rows),
        total: state.research_board.length,
        counts: { FROZEN_READONLY: state.research_board.length },
        simulated: true,
      });
    }

    return fail(404, 'PUBLIC_ROUTE_NOT_REGISTERED', { message: `未登记的模拟控制路由：/control/api/${path}` });
  }

  /* ===================== DOMAIN: /zhaopin/api/* ===================== */
  function handleZhaopinApi(rawSubpath, body) {
    const state = loadState();
    const { path } = parseQuery(rawSubpath);
    const isPost = body !== undefined && body !== null;

    if (path === 'cities') {
      return ok({ cities: ['城市 A', '城市 B', '城市 C', '苏州', '杭州', '上海', '南京'], simulated: true });
    }

    if (path === 'status') {
      const run = state.zhaopin.run;
      const rState = run?.state || 'IDLE';
      const locked = ['RUNNING', 'WAITING', 'PAUSED', 'BLOCKED'].includes(rState);
      const allowed = rState === 'RUNNING' ? ['pause', 'target']
        : rState === 'PAUSED' ? ['resume', 'finish', 'config', 'target']
        : ['start', 'config', 'target'];
      return ok({
        simulated: true,
        connected: state.zhaopin.connected,
        paired: state.zhaopin.paired,
        pair_code: state.zhaopin.pair_code,
        reason_code: run?.reasonCode || 'COMPLETED',
        config: clone(state.zhaopin.settings),
        run: run ? { ...clone(run), reason: String(run.reason || run.reason_code || '') } : null,
        rows: clone(run?.rows || []),
        commands: [],
        batches: [
          { id: 1, jobs: run?.counts?.full ?? 5, state: 'QUEUED', evaluation_state: '已进入模拟岗评' },
        ],
        extension: {
          bound: true,
          status: rState,
          reason: '',
          reasonCode: run?.reasonCode || 'COMPLETED',
          terminal: rState === 'COMPLETED' ? 'COMPLETED' : '',
          run: {
            id: run?.id || 'zl_demo_run_01',
            remaining: run?.counts?.pending ?? 0,
            full: run?.counts?.full ?? 5,
            counts: clone(run?.counts || {}),
            config: clone(run?.config || state.zhaopin.settings),
          },
          logs: [
            { at: Date.now() - 45000, message: '公开模拟智联通道已就绪（零外部招聘网站访问）' },
          ],
        },
        experience: {
          engine: 'zhaopin',
          connected: state.zhaopin.connected,
          reason_code: run?.reasonCode || 'COMPLETED',
          supported_options: [
            { value: 'within_5_years', label: '≤5年（默认）', default: true },
            { value: 'unlimited', label: '不限', default: false },
          ],
          default: 'within_5_years',
          current: run ? run.config.experience_filter : 'within_5_years',
          next: state.zhaopin.settings.experience_filter,
          current_detail: run ? { run_id: run.id, state: run.state, experience_filter: run.config.experience_filter } : null,
          locked,
          lock_reason: locked ? rState : '',
          scope_editable: !locked,
          next_editable: true,
          allowed_actions: allowed,
        },
      });
    }

    if (path === 'code' && isPost) {
      state.zhaopin.pair_code = 'DEMO-ZL-' + Math.floor(1000 + Math.random() * 9000);
      saveState();
      return ok({ ok: true, code: state.zhaopin.pair_code, pair_code: state.zhaopin.pair_code });
    }

    if (path === 'repair' && isPost) {
      state.zhaopin.connected = true;
      saveState();
      return ok({ ok: true, connected: true });
    }

    if (path === 'command' && isPost) {
      const cmdType = String(body.type || '');
      if (cmdType === 'config' && body.config) {
        const ef = body.config.experience_filter;
        if (ef !== undefined && !['within_5_years', 'unlimited'].includes(ef)) {
          return fail(409, 'EXPERIENCE_FILTER_INVALID', { message: '智联仅支持 within_5_years 或 unlimited。' });
        }
        if (body.config.companyScales !== undefined) {
          const valid = new Set(['4', '5', '6']);
          if (!Array.isArray(body.config.companyScales) || body.config.companyScales.some((s) => !valid.has(String(s)))) {
            return fail(409, 'ZHAOPIN_SCALE_CONFIG_INVALID');
          }
          state.zhaopin.settings.companyScales = body.config.companyScales;
        }
        if (Array.isArray(body.config.cities)) state.zhaopin.settings.cities = body.config.cities;
        if (Array.isArray(body.config.keywords)) state.zhaopin.settings.keywords = body.config.keywords;
        if (ef) state.zhaopin.settings.experience_filter = ef;
        addAudit(state, '智联岗探（模拟）', `保存下一轮智联配置（经验=${state.zhaopin.settings.experience_filter}）`, 'OK');
        saveState();
        return ok({ ok: true, queued: true, id: `cmd-${Date.now()}`, experience_filter: state.zhaopin.settings.experience_filter });
      }
      if (cmdType === 'start') {
        state.zhaopin.run.state = 'RUNNING';
        state.zhaopin.run.config = clone(state.zhaopin.settings);
        state.zhaopin.run.counts.full += 1;
        addAudit(state, '智联岗探（模拟）', '启动智联模拟采集轮次', 'OK');
      } else if (cmdType === 'pause') {
        state.zhaopin.run.state = 'PAUSED';
      } else if (cmdType === 'resume') {
        state.zhaopin.run.state = 'RUNNING';
      } else if (cmdType === 'finish') {
        state.zhaopin.run.state = 'COMPLETED';
      }
      saveState();
      return ok({ ok: true, queued: true, id: `cmd-${Date.now()}` });
    }

    return fail(404, 'PUBLIC_ROUTE_NOT_REGISTERED');
  }

  /* ===================== DOMAIN: /favorites/api/* ===================== */
  function handleFavoritesApi(rawSubpath, body) {
    const state = loadState();
    const { path, params } = parseQuery(rawSubpath);
    const isPost = body !== undefined && body !== null;
    const fav = state.favorites;
    const exported = new Set(fav.export_batches.flatMap(b => b.jd_ids || []));
    function resolveSelection(input) {
      let requested = input.items;
      if (input.snapshot_id != null) {
        const snap = fav.selection;
        if (!snap || snap.snapshot_id !== input.snapshot_id || snap.snapshot_hash !== input.expected_snapshot_hash) return null;
        const except = new Set((input.exclude_jd_ids || []).map(Number));
        requested = snap.items.filter(x => !except.has(x.jd_id));
      }
      if (!Array.isArray(requested)) requested = (input.jd_ids || []).map(jd_id => ({jd_id}));
      const ids = new Set(), rejected = [], chosen = [];
      for (const ref of requested) {
        const id = Number(ref.jd_id);
        if (ids.has(id)) continue;
        ids.add(id);
        const item = fav.items.find(x => x.jd_id === id);
        if (!item || (ref.version_token != null && ref.version_token !== item.version_token)
          || (ref.job_id != null && ref.job_id !== item.job_id)) rejected.push(id);
        else chosen.push(item);
      }
      return {chosen, rejected};
    }

    if (path === 'status') {
      const unexported = fav.items.filter(i => !exported.has(i.jd_id)).length;
      const anchorItem = fav.items.find((i) => i.is_cutoff_anchor) || fav.items[2] || fav.items[0];
      return ok({
        connected: true,
        tab_bound: true,
        can_start: true,
        simulated: true,
        activity: { stage: 'IDLE', label: '已就绪', version: '2.0-sim' },
        pairing: { paired: true, code: 'DEMO-FAV-2026' },
        binding: { account: '演示收藏账号' },
        cutoff_date: fav.cutoff_date,
        cutoff_anchor: anchorItem ? { company: anchorItem.company, job: anchorItem.title, observed_at: fav.cutoff_date } : null,
        archived_jds: fav.items.length,
        unexported_jds: unexported,
        exclusions: fav.exclusions.length,
        jd_versions: fav.items.length,
        archive_count: fav.items.length,
        exclusion_count: fav.exclusions.length,
        exclusion_keys: fav.exclusions.length,
        pages_saved: 3,
        archive: { total: fav.items.length, current_run: 4, unexported },
        counts: { DONE: fav.items.length, PENDING: 0, SKIPPED: 0, ISSUE: 0 },
        progress: { cards: fav.items.length, new_exclusions: fav.exclusions.length },
        runs: clone(fav.runs),
        export_batches: clone(fav.export_batches.map(({ content, ...rest }) => rest)),
      });
    }

    if (path === 'archive') {
      const q = (params.get('q') || params.get('query') || '').trim().toLowerCase();
      const platform = (params.get('platform') || '').toLowerCase();
      const excluded = params.get('excluded');
      let items = fav.items.map(item => ({...item, exported: exported.has(item.jd_id)}));
      for (const [param,key,yes,no] of [
        ['export_status','exported','exported','unexported'],
        ['exclude_status','excluded','excluded','unexcluded'],
        ['comm_status','communicated','contacted','unknown'],
      ]) {
        const val = params.get(param);
        if (val === yes || val === no) items = items.filter(x => Boolean(x[key]) === (val === yes));
      }
      switch (params.get('sort')) {
        case 'company_asc': items.sort((a,b) => a.company.localeCompare(b.company,'zh')); break;
        case 'observed_desc': items.sort((a,b) => b.observed_at.localeCompare(a.observed_at)); break;
        case 'archived_desc': items.sort((a,b) => b.captured_at.localeCompare(a.captured_at)); break;
        case 'archived_asc': items.sort((a,b) => a.captured_at.localeCompare(b.captured_at)); break;
      }
      if (q) items = items.filter((i) => `${i.company} ${i.title} ${i.city} ${i.jd_text}`.toLowerCase().includes(q));
      if (platform) items = items.filter((i) => i.platform === platform);
      if (excluded === '1' || excluded === 'true') items = items.filter((i) => i.excluded);
      if (excluded === '0' || excluded === 'false') items = items.filter((i) => !i.excluded);
      return ok({
        snapshot_token: fav.snapshot_token,
        snapshot_hash: fakeSha256(JSON.stringify(items.map(i => i.version_token))),
        cutoff_date: fav.cutoff_date,
        total: items.length,
        items: clone(items),
        rows: clone(items),
        runs: clone(fav.runs),
        exclusions: clone(fav.exclusions),
        export_batches: clone(fav.export_batches.map(({ content, ...rest }) => rest)),
        simulated: true,
      });
    }

    if (path === 'targets') {
      return ok({ items: clone(fav.exclusions), total: fav.exclusions.length, simulated: true });
    }

    const jdMatch = path.match(/^jd\/([^/]+)$/);
    if (jdMatch) {
      const ident = decodeURIComponent(jdMatch[1]);
      const item = fav.items.find((i) => String(i.id) === ident || String(i.jd_id) === ident || i.job_id === ident);
      if (!item) return fail(404, 'FAVORITE_JD_NOT_FOUND');
      return ok({ item: clone(item), ...clone(item), simulated: true });
    }

    if (path === 'cutoff' && isPost) {
      fav.cutoff_date = String(body.cutoff_date || body.cutoff || fav.cutoff_date);
      saveState();
      return ok({ ok: true, cutoff_date: fav.cutoff_date });
    }

    if (path === 'archive/selection-snapshot' && isPost) {
      const query = new URLSearchParams(body);
      const {items, snapshot_hash} = handleFavoritesApi('archive?' + query).data;
      if (body.expected_snapshot_hash && body.expected_snapshot_hash !== snapshot_hash) return fail(409, 'FAVORITE_SNAPSHOT_CHANGED');
      fav.selection = {snapshot_id: 'selection-' + snapshot_hash, snapshot_hash,
        items: items.map(({jd_id,job_id,version_token}) => ({jd_id,job_id,version_token}))};
      saveState();
      return ok({ok:true, snapshot_id:fav.selection.snapshot_id, snapshot_hash, count:items.length});
    }

    if (path === 'export/batch' && isPost) {
      const jd_ids = fav.items.filter(item => !exported.has(item.jd_id)).map(item => item.jd_id);
      return handleFavoritesApi('archive/export', {kind:body.kind, jd_ids, scope:'unexported'});
    }

    if (path === 'archive/export' && isPost) {
      const kind = String(body.kind || 'md').toLowerCase();
      if (!['md', 'jsonl'].includes(kind)) return fail(409, 'FAVORITE_EXPORT_FORMAT_INVALID');
      const clientReqId = String(body.client_request_id || `fav-req-${Date.now()}`).trim();
      const signature = JSON.stringify([kind,body.scope,body.items,body.jd_ids,body.snapshot_id,body.expected_snapshot_hash,body.exclude_jd_ids,body.request_hash]);
      const prior = fav.export_batches.find(b => b.client_request_id === clientReqId);
      if (prior) {
        if (prior.signature !== signature) return fail(409,'FAVORITE_REQUEST_ID_CONFLICT');
        return ok({...clone(prior),ok:true,replayed:true,file_generated:true,file_verified:true,registered:true,
          downloaded_guaranteed:false,cutoff_unchanged:true,communication_unchanged:true,exclusion_unchanged:true});
      }
      const selection = resolveSelection(body);
      if (!selection) return fail(409,'FAVORITE_SNAPSHOT_CHANGED');
      const {chosen,rejected} = selection;
      if (!chosen.length) return fail(409, 'FAVORITE_EXPORT_EMPTY');
      const jdIds = chosen.map(x => x.jd_id);
      const batchId = (fav.export_batches[0]?.batch_id || 0) + 1;
      const content = kind === 'jsonl'
        ? chosen.map((c) => JSON.stringify({ jd_id: c.jd_id, company: c.company, title: c.title, city: c.city, salary: c.salary, jd_text: c.jd_text, synthetic: true })).join('\n')
        : `# JobPilot V2.0 收藏合成 JD 导出（第 ${batchId} 批）\n\n` + chosen.map((c) => `## ${c.company} · ${c.title}（${c.city}）\n\n${c.jd_text}\n`).join('\n---\n\n');
      const fileSha = fakeSha256(content);
      const reqHash = String(body.request_hash || fakeSha256(`${clientReqId}:${kind}:${jdIds.join(',')}`)).toLowerCase();
      const filename = `favorites-selected-${fileSha.slice(0, 12)}.${kind}`;
      const byteSize = new TextEncoder().encode(content).length;
      const receiptItems = chosen.map((c) => ({
        batch_id: batchId,
        company: c.company,
        error: '',
        exported: true,
        jd_id: c.jd_id,
        job: c.title,
        job_id: c.job_id,
        ok: true,
        retryable: false,
        status: 'EXPORTED',
        version_token: c.version_token,
      }));
      for (const jd_id of rejected) receiptItems.push({batch_id:batchId,jd_id,ok:false,exported:false,status:'FAILED',retryable:true,error:'VERSION_CHANGED'});
      const batchObj = {
        signature,
        batch_id: batchId,
        id: batchId,
        kind,
        scope: body.scope || 'selected',
        client_request_id: clientReqId,
        request_hash: reqHash,
        filename,
        relative_path: filename,
        file_sha256: fileSha,
        byte_size: byteSize,
        registration_status: 'REGISTERED',
        authoritative_state: 'REGISTERED',
        status: rejected.length ? 'PARTIAL' : 'COMPLETE',
        recovery_id: `rec_${fileSha.slice(0, 16)}`,
        created_at: nowIso(),
        jd_ids: chosen.map((c) => c.jd_id),
        count: chosen.length,
        requested_count: chosen.length + rejected.length,
        exported_count: chosen.length,
        failed_count: rejected.length,
        duplicate_count: 0,
        retryable_jd_ids: rejected,
        items: receiptItems,
        content,
      };
      fav.export_batches.unshift(batchObj);
      for (const item of chosen) item.exported = true;
      addAudit(state, '收藏管理（模拟）', `登记并导出合成收藏档案 ${filename}（${chosen.length} 份，沟通与排除状态不变）`, 'OK');
      saveState();
      return ok({
        ok: true,
        batch_id: batchId,
        kind,
        scope: batchObj.scope,
        filename,
        relative_path: filename,
        file_sha256: fileSha,
        byte_size: byteSize,
        file_generated: true,
        file_verified: true,
        registered: true,
        registration_status: 'REGISTERED',
        authoritative_state: 'REGISTERED',
        downloaded_guaranteed: false,
        cutoff_unchanged: true,
        communication_unchanged: true,
        exclusion_unchanged: true,
        status: rejected.length ? 'PARTIAL' : 'COMPLETE',
        recovery_id: batchObj.recovery_id,
        client_request_id: clientReqId,
        request_hash: reqHash,
        requested_count: chosen.length + rejected.length,
        exported_count: chosen.length,
        failed_count: rejected.length,
        duplicate_count: 0,
        retryable_jd_ids: rejected,
        items: receiptItems,
        content,
      });
    }

    if (path === 'archive/export/recovery') {
      // Strictly implement fav-recovery-error-matrix.json!
      const allowedKeys = new Set(['client_request_id', 'batch_id', 'request_hash', 'kind']);
      const seenKeys = new Map();
      for (const [k, v] of params.entries()) {
        if (!allowedKeys.has(k)) return fail(409, 'FAVORITE_RECOVERY_QUERY_INVALID');
        if (seenKeys.has(k)) return fail(409, 'FAVORITE_RECOVERY_QUERY_INVALID');
        seenKeys.set(k, v);
      }
      const hasReq = seenKeys.has('client_request_id');
      const hasBatch = seenKeys.has('batch_id');
      if (!hasReq && !hasBatch) return fail(409, 'FAVORITE_RECOVERY_IDENTITY_REQUIRED');
      if (hasReq && hasBatch) return fail(409, 'FAVORITE_RECOVERY_IDENTITY_AMBIGUOUS');
      const reqId = seenKeys.get('client_request_id');
      const batchStr = seenKeys.get('batch_id');
      const reqHash = seenKeys.get('request_hash');
      const kind = seenKeys.get('kind');
      if (hasReq && !String(reqId || '').trim()) return fail(409, 'FAVORITE_REQUEST_ID_INVALID');
      if (hasBatch && !isPositiveIntStr(batchStr)) return fail(409, 'FAVORITE_EXPORT_BATCH_INVALID');
      if (hasBatch && seenKeys.has('request_hash')) return fail(409, 'FAVORITE_RECOVERY_IDENTITY_AMBIGUOUS');
      if (seenKeys.has('request_hash') && !/^[0-9a-f]{64}$/i.test(String(reqHash || ''))) return fail(409, 'FAVORITE_REQUEST_HASH_INVALID');
      if (seenKeys.has('kind') && !['md', 'jsonl'].includes(String(kind || ''))) return fail(409, 'FAVORITE_EXPORT_FORMAT_INVALID');

      const found = hasReq
        ? fav.export_batches.find((b) => b.client_request_id === reqId)
        : fav.export_batches.find((b) => b.batch_id === Number(batchStr));
      if (!found) return fail(409, 'FAVORITE_RECOVERY_NOT_FOUND');
      if (reqHash && reqHash.toLowerCase() !== String(found.request_hash).toLowerCase()) return fail(409, 'FAVORITE_REQUEST_ID_CONFLICT');
      if (kind && kind !== found.kind) return fail(409, 'FAVORITE_EXPORT_KIND_MISMATCH');

      return ok({
        ok: true,
        batch_id: found.batch_id,
        kind: found.kind,
        scope: found.scope,
        filename: found.filename,
        relative_path: found.relative_path,
        file_sha256: found.file_sha256,
        byte_size: found.byte_size,
        registration_status: 'REGISTERED',
        authoritative_state: 'REGISTERED',
        recovery_id: found.recovery_id,
        downloaded_guaranteed: false,
        cutoff_unchanged: true,
        communication_unchanged: true,
        exclusion_unchanged: true,
        created_at: found.created_at,
        count: found.count,
        jd_ids: found.jd_ids,
        file_verified: true,
        file_generated: true,
        registered: true,
        authoritative: true,
        source: hasReq ? 'REQUEST_RECEIPT' : 'BATCH_REGISTRATION',
        status: found.status,
        identity: { client_request_id: hasReq ? found.client_request_id : null, batch_id: found.batch_id },
        client_request_id: found.client_request_id,
        request_hash: found.request_hash,
        recovery_required: false,
        replayable: true,
        requested_count: found.requested_count,
        exported_count: found.exported_count,
        failed_count: found.failed_count,
        duplicate_count: 0,
        retryable_jd_ids: found.retryable_jd_ids,
        items: found.items || [],
      });
    }

    if (path === 'archive/export/recover' && isPost) {
      const bid = Number(body.batch_id || fav.export_batches[0]?.batch_id || 1);
      return ok({ ok: true, status: 'ALREADY_RECOVERED', batch_id: bid, exported_count: 1, failed_count: 0 });
    }

    if (['archive/download','export/md','export/jsonl'].includes(path)) {
      const bid = Number(params.get('batch_id') || 0);
      const kind = path.startsWith('export/') ? path.slice(7) : params.get('kind') || 'md';
      const batch = fav.export_batches.find(b => b.batch_id === bid);
      if ((params.has('batch_id') || params.get('scope') === 'batch') && !batch) return fail(404,'FAVORITE_EXPORT_BATCH_INVALID');
      let rows = batch ? fav.items.filter(x => batch.jd_ids.includes(x.jd_id)) : fav.items;
      if (params.get('scope') === 'runs') {
        const runs = (params.get('run_ids') || '').split(',').map(Number);
        rows = rows.filter(x => runs.includes(x.run_id));
      }
      if (params.get('scope') === 'current_run') rows = rows.filter(x => x.run_id === fav.runs[0]?.id);
      const content = batch?.kind === kind ? batch.content : kind === 'jsonl'
        ? rows.map(x => JSON.stringify(x)).join('\n')
        : rows.map(c => `## ${c.company} · ${c.title}\n\n${c.jd_text}`).join('\n\n---\n\n');
      return {ok:true,status:200,rawText:content,filename:`favorites-synthetic.${kind}`,contentType:kind === 'jsonl' ? 'application/x-ndjson' : 'text/markdown; charset=utf-8'};
    }

    if (path === 'exclusions/sync' && isPost) {
      const selected = resolveSelection(body);
      if (!selected || selected.rejected.length || !selected.chosen.length) return fail(409, 'FAVORITE_SNAPSHOT_CHANGED');
      const jdIds = selected.chosen.map(x => x.jd_id);
      const synced = [];
      for (const id of jdIds) {
        const it = fav.items.find((x) => x.jd_id === id);
        if (!it) continue;
        it.excluded = true;
        if (!fav.exclusions.some((e) => e.jd_id === id)) {
          fav.exclusions.unshift({ id: 400 + fav.exclusions.length + 1, jd_id: id, company: it.company, title: it.title, job: it.title, key: `${it.company}::${it.title}`, synced: true, updated_at: nowIso() });
        }
        synced.push({ jd_id: id, status: 'SYNCED', ok: true });
      }
      addAudit(state, '收藏管理（模拟）', `同步 ${synced.length} 条收藏岗位到双岗探排除名单`, 'OK');
      saveState();
      return ok({ ok: true, status: 'COMPLETE', items: synced, cutoff_unchanged: true, communication_unchanged: true });
    }

    if (path === 'exclusions/revoke' && isPost) {
      const selected = resolveSelection(body);
      if (!selected || selected.rejected.length || !selected.chosen.length) return fail(409, 'FAVORITE_SNAPSHOT_CHANGED');
      const jdIds = selected.chosen.map(x => x.jd_id);
      const revoked = [];
      for (const id of jdIds) {
        const it = fav.items.find((x) => x.jd_id === id);
        if (it) it.excluded = false;
        fav.exclusions = fav.exclusions.filter((e) => e.jd_id !== id);
        revoked.push({ jd_id: id, status: 'REVOKED', ok: true });
      }
      addAudit(state, '收藏管理（模拟）', `撤销 ${revoked.length} 条排除名单记录`, 'OK');
      saveState();
      return ok({ ok: true, status: 'COMPLETE', items: revoked, cutoff_unchanged: true, communication_unchanged: true });
    }

    return fail(404, 'PUBLIC_ROUTE_NOT_REGISTERED');
  }

  /* ===================== DOMAIN: /api/kb/* (rag-biz-01-v1) ===================== */
  function handleKbApi(rawSubpath, body) {
    const state = loadState();
    const { path } = parseQuery(rawSubpath);
    const isPost = body !== undefined && body !== null;

    if (path === 'admin/status') {
      return ok({
        contract_version: 'rag-biz-01-v1',
        action: 'kb_status',
        status: 'READY',
        current_state: 'READY_PUBLIC_SYNTHETIC_LEXICAL',
        document_count: fixtures.KB_CORPUS.length,
        total_documents: fixtures.KB_CORPUS.length,
        snapshot_count: fixtures.KB_CORPUS.length,
        index_stats: { document_count: fixtures.KB_CORPUS.length, total_documents: fixtures.KB_CORPUS.length },
        effective_status_version: 'esv1:' + fakeSha256('public-kb-esv1'),
        vector_status: {
          mode: 'browser_lexical_simulated',
          verified_in_sync: false,
          verification_state: 'unverified_client_not_configured',
          pending_vector_consistency_check: false,
          note: '公开静态模式采用纯浏览器确定性词法检索与全量样本统计；未连接真实 Qdrant 向量库或在线模型。',
        },
        simulated: true,
      });
    }

    if (path === 'admin/quality') {
      const activeCount = fixtures.KB_CORPUS.filter((d) => d.effective_status === 'active_historical').length;
      const expiredCount = fixtures.KB_CORPUS.length - activeCount;
      return ok({
        contract_version: 'rag-biz-01-v1',
        action: 'data_quality',
        status: 'ok',
        total_documents: fixtures.KB_CORPUS.length,
        active_historical: activeCount,
        expired_historical: expiredCount,
        duplicate_rate: 0,
        citation_integrity: '100%（确定性原文区间对齐）',
        effective_status_version: 'esv1:' + fakeSha256('public-kb-esv1'),
        simulated: true,
      });
    }

    if (path === 'admin/rebuild' && isPost) {
      return fail(409, 'REBUILD_REQUIRES_SERVER_SNAPSHOT', {
        contract_version: 'rag-biz-01-v1',
        action: 'request_rebuild',
        status: 'approval_required',
        error_code: 'REBUILD_REQUIRES_SERVER_SNAPSHOT',
        message: '公开体验模式禁止索引重建，真实重建需本地服务端快照与主控显式授权。',
      });
    }

    const detailMatch = path.match(/^jobs\/(\d+)$/);
    if (detailMatch) {
      const did = Number(detailMatch[1]);
      const doc = fixtures.KB_CORPUS.find((d) => d.detail_id === did);
      if (!doc) {
        return ok({ contract_version: 'rag-biz-01-v1', action: 'get_detail', status: 'not_found', detail_id: did });
      }
      return ok({
        contract_version: 'rag-biz-01-v1',
        action: 'get_detail',
        status: 'ok',
        detail_id: doc.detail_id,
        jd: doc.jd,
        job: clone(doc),
        versions: clone(doc.versions),
        simulated: true,
      });
    }

    if (path === 'history/query' && isPost) {
      const query = String(body.query || '').trim();
      const method = String(body.method || 'lexical');
      const offset = Math.max(0, Number(body.offset || 0));
      const limit = Math.max(1, Math.min(30, Number(body.limit || 10)));
      if ((method === 'vector' || method === 'hybrid') && offset >= 100) {
        return ok({
          contract_version: 'rag-biz-01-v1',
          action: 'query_history',
          status: 'pagination_window_exceeded',
          error_code: 'PAGINATION_WINDOW_EXCEEDED',
          hits: [],
          total: 0,
          message: '向量/混合检索固定分页窗口上限为 100，请缩小筛选条件或切换精确词法检索。',
        });
      }
      const tokens = query.split(/[\s,，、/]+/).map((t) => t.trim().toLowerCase()).filter(Boolean);
      const base = filterCorpus(body.filters || {});
      const scored = [];
      for (const doc of base) {
        const hay = `${doc.title} ${doc.company} ${doc.city} ${doc.jd} ${doc.capabilities.join(' ')}`.toLowerCase();
        if (!tokens.length) {
          scored.push({ doc, score: 1, matchedTerms: [] });
          continue;
        }
        const matched = tokens.filter((t) => hay.includes(t));
        if (matched.length) {
          const titleBoost = matched.filter((t) => doc.title.toLowerCase().includes(t)).length * 2;
          scored.push({ doc, score: matched.length + titleBoost, matchedTerms: matched });
        }
      }
      scored.sort((a, b) => b.score - a.score || b.doc.observed_at.localeCompare(a.doc.observed_at));
      const paged = scored.slice(offset, offset + limit).map(({ doc, score, matchedTerms }) => {
        const span = matchedTerms.length ? findQuoteSpan(doc.jd, matchedTerms[0]) : null;
        return {
          detail_id: doc.detail_id,
          posting_id: doc.posting_id,
          platform: doc.platform,
          city: doc.city,
          company: doc.company,
          title: doc.title,
          salary: doc.salary,
          scale: doc.scale,
          experience: doc.experience,
          observed_at: doc.observed_at,
          effective_status: doc.effective_status,
          jd_sha256: doc.jd_sha256,
          jd: body.include_full_jd !== false ? doc.jd : undefined,
          snippet: span ? span.quote : doc.jd.slice(0, 120),
          quote: span ? span.quote : doc.jd.slice(0, 120),
          jd_excerpt: span ? span.quote : doc.jd.slice(0, 120),
          match_reason: matchedTerms.length ? `命中关键词：${matchedTerms.join(' / ')}` : '历史岗位快照匹配',
          quote_start: span?.quote_start ?? 0,
          quote_end: span?.quote_end ?? Math.min(120, doc.jd.length),
          score: Number((score / Math.max(1, tokens.length * 2)).toFixed(3)),
          capabilities: doc.capabilities,
          synthetic: true,
        };
      });
      return ok({
        contract_version: 'rag-biz-01-v1',
        action: 'query_history',
        status: paged.length ? 'ok' : 'no_results',
        method: method === 'lexical' ? 'lexical' : 'lexical_simulated_hybrid',
        total: scored.length,
        offset,
        limit,
        hits: paged,
        items: paged,
        notice: '仅检索合成历史岗位样本（18 份），不代表实时在招或全市场数据。',
        simulated: true,
      });
    }

    if (path === 'jobs/similar' && isPost) {
      const anchorId = Number(body.anchor_detail_id);
      const anchor = fixtures.KB_CORPUS.find((d) => d.detail_id === anchorId);
      if (!anchor) {
        return ok({ contract_version: 'rag-biz-01-v1', action: 'similar_jobs', status: 'anchor_not_found', hits: [], items: [] });
      }
      const anchorSet = new Set(anchor.capabilities);
      const candidates = filterCorpus(body.filters || {}).filter((d) => d.detail_id !== anchorId);
      const ranked = candidates.map((d) => {
        const inter = d.capabilities.filter((c) => anchorSet.has(c));
        const union = new Set([...anchor.capabilities, ...d.capabilities]).size || 1;
        const sim = Number((inter.length / union).toFixed(3));
        return { doc: d, sim, shared: inter };
      }).filter((x) => x.sim >= Number(body.min_similarity || 0.15))
        .sort((a, b) => b.sim - a.sim);
      const hits = ranked.slice(0, Number(body.limit || 8)).map(({ doc, sim, shared }) => ({
        detail_id: doc.detail_id,
        company: doc.company,
        title: doc.title,
        city: doc.city,
        salary: doc.salary,
        platform: doc.platform,
        observed_at: doc.observed_at,
        effective_status: doc.effective_status,
        similarity: sim,
        shared_capabilities: shared,
        jd: body.include_full_jd !== false ? doc.jd : undefined,
        synthetic: true,
      }));
      return ok({
        contract_version: 'rag-biz-01-v1',
        action: 'similar_jobs',
        status: hits.length ? 'ok' : 'no_results',
        anchor: { detail_id: anchor.detail_id, company: anchor.company, title: anchor.title },
        method: 'capability_lexical',
        vector_degraded: true,
        degradation_reason: 'public_static_browser_lexical_mode',
        total: ranked.length,
        hits,
        items: hits,
        simulated: true,
      });
    }

    if (path === 'capabilities/analyze' && isPost) {
      const cohort = filterCorpus(body.filters || {}, body.title_keyword || '', body.keywords || [], body.detail_ids || []);
      if (!cohort.length) {
        return ok({
          contract_version: 'rag-biz-01-v1',
          action: 'analyze_capabilities',
          status: 'no_matching_jobs',
          analysis_scope: 'full_filtered_cohort',
          denominator_count: 0,
          total_jobs: 0,
          capabilities: [],
          message: '当前筛选条件下无匹配合成历史岗位。',
        });
      }
      const capMap = new Map();
      const customTerms = Array.isArray(body.custom_terms) ? body.custom_terms.map((t) => String(t).trim()).filter(Boolean) : [];
      for (const doc of cohort) {
        const negSet = new Set(doc.negated || []);
        for (const cap of doc.capabilities) {
          if (negSet.has(cap)) continue;
          if (!capMap.has(cap)) capMap.set(cap, { capability: cap, count: 0, source_kind: 'structured_jd_extraction', modality: 'required', evidence: [] });
          const entry = capMap.get(cap);
          entry.count += 1;
          if (entry.evidence.length < Number(body.evidence_per_capability || 3)) {
            const span = findQuoteSpan(doc.jd, cap);
            if (span) {
              entry.evidence.push({ detail_id: doc.detail_id, company: doc.company, title: doc.title, ...span });
            }
          }
        }
        for (const ct of customTerms) {
          const span = findQuoteSpan(doc.jd, ct);
          if (span) {
            const key = `custom:${ct}`;
            if (!capMap.has(key)) capMap.set(key, { capability: ct, count: 0, source_kind: 'custom_literal_surface_count', modality: 'surface_literal_match', evidence: [] });
            const entry = capMap.get(key);
            entry.count += 1;
            if (entry.evidence.length < 3) entry.evidence.push({ detail_id: doc.detail_id, company: doc.company, title: doc.title, ...span });
          }
        }
      }
      const denom = cohort.length;
      const caps = [...capMap.values()]
        .sort((a, b) => b.count - a.count)
        .slice(0, Number(body.top_n || 15))
        .map((c) => ({
          ...c,
          evidence_samples: c.evidence,
          denominator: denom,
          frequency: Number((c.count / denom).toFixed(3)),
          percentage: Math.round((c.count / denom) * 100),
        }));
      return ok({
        contract_version: 'rag-biz-01-v1',
        action: 'analyze_capabilities',
        status: 'ok',
        analysis_scope: 'full_filtered_cohort',
        denominator_count: denom,
        total_jobs: denom,
        capabilities: caps,
        notice: `基于当前筛选命中的全部 ${denom} 份合成历史岗位统计（可复核样本口径，非全市场统计）。`,
        simulated: true,
      });
    }

    if (path === 'gap/analyze' && isPost) {
      const cohort = body.detail_id
        ? filterCorpus({}, '', [], [Number(body.detail_id)])
        : filterCorpus(body.filters || {}, body.title_keyword || '', body.keywords || [], body.detail_ids || []);
      if (!cohort.length) {
        return ok({
          contract_version: 'rag-biz-01-v1',
          action: 'analyze_gap',
          status: 'no_matching_jobs',
          profile_status: 'SYNTHETIC_DEMO_PROFILE',
          matched: [],
          gaps: [],
          message: '当前筛选条件下无匹配历史岗位，无法计算能力差距。',
        });
      }
      const userSkills = new Set(state.profile.skills || fixtures.SYNTHETIC_PROFILE.skills);
      const freqMap = new Map();
      for (const doc of cohort) {
        for (const cap of doc.capabilities) {
          if (!freqMap.has(cap)) freqMap.set(cap, { capability: cap, count: 0, evidence: [] });
          const e = freqMap.get(cap);
          e.count += 1;
          if (e.evidence.length < 2) {
            const span = findQuoteSpan(doc.jd, cap);
            if (span) e.evidence.push({ detail_id: doc.detail_id, company: doc.company, title: doc.title, ...span });
          }
        }
      }
      const denom = cohort.length;
      const matched = [];
      const gaps = [];
      for (const item of [...freqMap.values()].sort((a, b) => b.count - a.count)) {
        const rec = { ...item, denominator: denom, percentage: Math.round((item.count / denom) * 100) };
        if (userSkills.has(item.capability)) matched.push(rec);
        else gaps.push(rec);
      }
      return ok({
        contract_version: 'rag-biz-01-v1',
        action: 'analyze_gap',
        status: 'ok',
        profile_status: 'SYNTHETIC_DEMO_PROFILE',
        profile_name: state.profile.name,
        denominator_count: denom,
        matched_capabilities: matched,
        gap_capabilities: gaps,
        matched,
        gaps,
        notice: '对照当前浏览器的合成演示资料计算（非作者真实简历），每项能力均可追溯到合成 JD 原文。',
        simulated: true,
      });
    }

    return fail(404, 'PUBLIC_ROUTE_NOT_REGISTERED');
  }

  /* ===================== DOMAIN: /api/rag-eval/* (be01r-rag-eval-v1 + v2) ===================== */
  function summarizeCase(c) {
    const counts = { unlabelled: 0, relevant: 0, ordinary_negative: 0, forbidden: 0, uncertain: 0 };
    for (const q of c.candidate_queue || []) {
      const j = counts[q.judgment] !== undefined ? q.judgment : 'unlabelled';
      counts[j] += 1;
    }
    return counts;
  }

  function buildRagProgress(rag) {
    const cases = rag.cases || [];
    const itemCounts = { unlabelled: 0, relevant: 0, ordinary_negative: 0, forbidden: 0, uncertain: 0 };
    let confirmed = 0, judged = 0, pending = 0, uncertainCases = 0, confirmable = 0;
    for (const c of cases) {
      const s = summarizeCase(c);
      for (const k of Object.keys(itemCounts)) itemCounts[k] += s[k];
      if (c.human_confirmed) confirmed += 1;
      const hasUnlabelled = s.unlabelled > 0;
      const hasUncertain = s.uncertain > 0;
      if (hasUncertain) uncertainCases += 1;
      if (hasUnlabelled || hasUncertain) pending += 1;
      else {
        judged += 1;
        if (!c.human_confirmed) confirmable += 1;
      }
    }
    return {
      total_cases: cases.length,
      confirmed_cases: confirmed,
      judged_cases: judged,
      pending_cases: pending,
      uncertain_cases: uncertainCases,
      confirmable_cases: confirmable,
      item_judgment_counts: itemCounts,
    };
  }

  function enrichCase(c) {
    const sum = summarizeCase(c);
    return {
      ...clone(c),
      judgment_summary: sum,
      candidate_queue: (c.candidate_queue || []).map((item) => {
        const doc = fixtures.KB_CORPUS.find((d) => d.detail_id === item.detail_id);
        return {
          ...item,
          company: doc?.company || '合成企业',
          title: doc?.title || `岗位 #${item.detail_id}`,
          city: doc?.city || '城市 A',
          platform: doc?.platform || 'boss',
          salary: doc?.salary || '',
        };
      }),
    };
  }

  function handleRagEvalApi(rawSubpath, body) {
    const state = loadState();
    const rag = state.rag_eval;
    const { path, params } = parseQuery(rawSubpath);
    const isPost = body !== undefined && body !== null;
    const baseMeta = {
      version: 'be01r-rag-eval-v1',
      service_version: 'rag-eval-annotation-service-v2',
      annotation_service_enabled: true,
      annotation_service_version: 'rag-eval-annotation-service-v2',
      workspace_schema_version: rag.workspace_schema_version,
      dataset_identity: rag.dataset_identity,
      workspace_revision: rag.workspace_revision,
      frozen: rag.frozen,
      simulated: true,
    };

    if (path === 'status') {
      return ok({
        ...baseMeta,
        dataset: 'SYNTHETIC',
        state: 'READY',
        annotation_available: true,
        execution_enabled: false,
        runs: clone(rag.runs),
        progress: buildRagProgress(rag),
        notice: '公开静态模拟标注工作区：支持五种判断、未标注/不确定确认拦截与 409 版本冲突保护；真实模型评测执行与真实冻结在公网严格禁用。',
      });
    }

    if (path === 'corpus-status') {
      return ok({
        ...baseMeta,
        action: 'corpus_status',
        corpus: {
          dataset: 'SYNTHETIC',
          total_documents: fixtures.KB_CORPUS.length,
          platforms: { boss: 10, zhaopin: 8 },
          cities: ['城市 A', '城市 B', '城市 C'],
        },
        progress: buildRagProgress(rag),
      });
    }

    if (path === 'discover') {
      const kw = (params.get('keyword') || params.get('title_keyword') || '').trim().toLowerCase();
      const city = params.get('city') || '';
      const platform = (params.get('platform') || '').toLowerCase();
      const limit = Math.max(1, Math.min(30, Number(params.get('limit') || 15)));
      const offset = Math.max(0, Number(params.get('offset') || 0));
      let list = [...fixtures.KB_CORPUS];
      if (kw) list = list.filter((d) => `${d.title} ${d.company} ${d.jd}`.toLowerCase().includes(kw));
      if (city) list = list.filter((d) => d.city.includes(city));
      if (platform) list = list.filter((d) => d.platform === platform);
      const candidates = list.slice(offset, offset + limit).map((d) => ({
        detail_id: d.detail_id,
        company: d.company,
        title: d.title,
        city: d.city,
        platform: d.platform,
        salary: d.salary,
        observed_at: d.observed_at,
        effective_status: d.effective_status,
        discovery_origin: 'sqlite_substring_filter',
        snippet: d.jd.slice(0, 120),
      }));
      return ok({
        ...baseMeta,
        action: 'discover',
        ranking_scores_exposed: false,
        total: list.length,
        candidates,
      });
    }

    if (path === 'detail') {
      const did = Number(params.get('detail_id'));
      const doc = fixtures.KB_CORPUS.find((d) => d.detail_id === did);
      if (!doc) return fail(404, 'RAG_EVAL_DETAIL_NOT_FOUND');
      return ok({ ...baseMeta, action: 'detail', document: clone(doc) });
    }

    if (path === 'cases') {
      return ok({
        ...baseMeta,
        action: 'list_cases',
        cases: rag.cases.map(enrichCase),
        progress: buildRagProgress(rag),
      });
    }

    if (path === 'draft' && isPost) {
      if (rag.frozen) return fail(409, 'RAG_ANNOTATION_ALREADY_FROZEN');
      const cid = String(body.id || body.case_id || `syn-eval-${String(rag.cases.length + 1).padStart(2, '0')}`).trim();
      let c = rag.cases.find((x) => x.id === cid);
      if (c) {
        if (body.expected_case_revision !== undefined && Number(body.expected_case_revision) !== c.case_revision) {
          return fail(409, 'RAG_ANNOTATION_REVISION_CONFLICT', {
            service_version: 'rag-eval-annotation-service-v2',
            details: {
              conflict_scope: 'case',
              expected_revision: Number(body.expected_case_revision),
              current_case_revision: c.case_revision,
              current_workspace_revision: rag.workspace_revision,
              recovery: { action: 'reload_and_reconfirm' },
            },
            message: '检测到测试题版本冲突（409），已保留本地未保存草稿，请先回读最新服务端版本后再显式重确认。',
          });
        }
        if (body.query) c.query = String(body.query).trim();
        if (body.category) c.category = String(body.category);
        if (body.split) c.split = String(body.split);
        if (body.notes !== undefined) c.notes = String(body.notes);
        c.case_revision += 1;
        c.human_confirmed = false;
        c.updated_at = nowIso();
      } else {
        const initIds = Array.isArray(body.detail_ids)
          ? [...new Set(body.detail_ids.map(Number).filter((n) => Number.isFinite(n)))]
          : [1001];
        c = {
          id: cid,
          query: String(body.query || '新建合成检索测试题').trim(),
          category: String(body.category || 'technical'),
          split: String(body.split || 'dev'),
          case_revision: 1,
          human_confirmed: false,
          candidate_queue: initIds.map((did) => ({
            detail_id: did,
            judgment: 'unlabelled',
            discovery_origin: 'manual_selection',
            note: '',
          })),
          queue_cursor: 0,
          relevant_detail_ids: [],
          forbidden_detail_ids: [],
          notes: String(body.notes || ''),
          updated_at: nowIso(),
        };
        rag.cases.push(c);
      }
      rag.workspace_revision += 1;
      saveState();
      return ok({ ...baseMeta, workspace_revision: rag.workspace_revision, action: 'upsert_draft', case: enrichCase(c), progress: buildRagProgress(rag) });
    }

    const VALID_JUDGMENTS = new Set(['unlabelled', 'relevant', 'ordinary_negative', 'forbidden', 'uncertain']);

    function checkRagRevision(c, reqBody) {
      if (rag.frozen) {
        return fail(409, 'RAG_ANNOTATION_ALREADY_FROZEN', {
          service_version: 'rag-eval-annotation-service-v2',
          message: '当前标注工作区已冻结，拒绝修改。',
        });
      }
      if (reqBody.expected_case_revision !== undefined && Number(reqBody.expected_case_revision) !== c.case_revision) {
        return fail(409, 'RAG_ANNOTATION_REVISION_CONFLICT', {
          service_version: 'rag-eval-annotation-service-v2',
          details: {
            conflict_scope: 'case',
            expected_revision: Number(reqBody.expected_case_revision),
            current_case_revision: c.case_revision,
            current_workspace_revision: rag.workspace_revision,
            recovery: { action: 'reload_and_reconfirm' },
          },
          message: '检测到测试题版本冲突（409），已保留本地未保存草稿，请先回读最新服务端版本后再显式重确认。',
        });
      }
      if (reqBody.expected_workspace_revision !== undefined && Number(reqBody.expected_workspace_revision) !== rag.workspace_revision) {
        return fail(409, 'RAG_ANNOTATION_REVISION_CONFLICT', {
          service_version: 'rag-eval-annotation-service-v2',
          details: {
            conflict_scope: 'workspace',
            expected_workspace_revision: Number(reqBody.expected_workspace_revision),
            current_case_revision: c.case_revision,
            current_workspace_revision: rag.workspace_revision,
            recovery: { action: 'reload_and_reconfirm' },
          },
          message: '检测到工作区版本冲突（409），请先回读最新版本后再显式重确认。',
        });
      }
      return null;
    }

    if (path === 'delete' && isPost) {
      const cid = String(body.case_id || body.id || '');
      const idx = rag.cases.findIndex((x) => x.id === cid);
      if (idx === -1) return fail(404, 'RAG_ANNOTATION_CASE_NOT_FOUND');
      const conflict = checkRagRevision(rag.cases[idx], body);
      if (conflict) return conflict;
      rag.cases.splice(idx, 1);
      rag.workspace_revision += 1;
      saveState();
      return ok({ ...baseMeta, workspace_revision: rag.workspace_revision, action: 'delete_case', deleted_case_id: cid, progress: buildRagProgress(rag) });
    }

    if (path === 'queue-add' && isPost) {
      const cid = String(body.case_id || '');
      const c = rag.cases.find((x) => x.id === cid);
      if (!c) return fail(404, 'RAG_ANNOTATION_CASE_NOT_FOUND');
      const conflict = checkRagRevision(c, body);
      if (conflict) return conflict;
      const requestedIds = (body.detail_ids || []).map(Number);
      const validCorpusIds = new Set(fixtures.KB_CORPUS.map((d) => d.detail_id));
      for (const did of requestedIds) {
        if (!validCorpusIds.has(did)) {
          return fail(404, 'RAG_EVAL_DETAIL_NOT_FOUND', {
            service_version: 'rag-eval-annotation-service-v2',
            detail_id: did,
            message: `候选岗位 #${did} 不存在于当前语料库，已拒绝加入队列。`,
          });
        }
      }
      const existing = new Set(c.candidate_queue.map((q) => q.detail_id));
      const added = [];
      const skipped = [];
      for (const did of requestedIds) {
        if (existing.has(did)) skipped.push(did);
        else {
          c.candidate_queue.push({ detail_id: did, judgment: 'unlabelled', discovery_origin: body.discovery_origin || 'manual_selection', note: '' });
          added.push(did);
          existing.add(did);
        }
      }
      c.case_revision += 1;
      c.human_confirmed = false;
      rag.workspace_revision += 1;
      saveState();
      return ok({ ...baseMeta, workspace_revision: rag.workspace_revision, action: 'queue_add', case: enrichCase(c), added_detail_ids: added, skipped_duplicate_detail_ids: skipped, progress: buildRagProgress(rag) });
    }

    if (path === 'cursor' && isPost) {
      const cid = String(body.case_id || '');
      const c = rag.cases.find((x) => x.id === cid);
      if (!c) return fail(404, 'RAG_ANNOTATION_CASE_NOT_FOUND');
      const conflict = checkRagRevision(c, body);
      if (conflict) return conflict;
      const cursor = Number(body.queue_cursor);
      if (!Number.isInteger(cursor) || cursor < 0 || cursor >= Math.max(1, c.candidate_queue.length)) {
        return fail(409, 'RAG_ANNOTATION_CURSOR_OUT_OF_RANGE');
      }
      c.queue_cursor = cursor;
      saveState();
      return ok({ ...baseMeta, action: 'set_cursor', case: enrichCase(c), progress: buildRagProgress(rag) });
    }

    if (path === 'item-judgment' && isPost) {
      const cid = String(body.case_id || '');
      const c = rag.cases.find((x) => x.id === cid);
      if (!c) return fail(404, 'RAG_ANNOTATION_CASE_NOT_FOUND');
      const conflict = checkRagRevision(c, body);
      if (conflict) return conflict;
      const judgment = String(body.judgment || '').trim();
      if (!VALID_JUDGMENTS.has(judgment)) {
        return fail(422, 'RAG_ANNOTATION_INVALID_JUDGMENT', {
          service_version: 'rag-eval-annotation-service-v2',
          allowed_judgments: Array.from(VALID_JUDGMENTS),
          message: `非法判断类型「${judgment}」，仅允许五种合同判断值。`,
        });
      }
      const did = Number(body.detail_id);
      const item = c.candidate_queue.find((q) => q.detail_id === did);
      if (!item) return fail(409, 'RAG_ANNOTATION_CANDIDATE_NOT_QUEUED');
      item.judgment = judgment;
      c.relevant_detail_ids = c.candidate_queue.filter((q) => q.judgment === 'relevant').map((q) => q.detail_id);
      c.forbidden_detail_ids = c.candidate_queue.filter((q) => q.judgment === 'forbidden').map((q) => q.detail_id);
      c.case_revision += 1;
      c.human_confirmed = false;
      c.updated_at = nowIso();
      rag.workspace_revision += 1;
      addAudit(state, '知识库测评（模拟）', `标注 ${cid} 候选 #${did} 为 ${item.judgment}`, 'OK');
      saveState();
      return ok({ ...baseMeta, workspace_revision: rag.workspace_revision, action: 'set_item_judgment', case: enrichCase(c), progress: buildRagProgress(rag) });
    }

    if (path === 'confirm' && isPost) {
      const cid = String(body.case_id || body.id || '');
      const c = rag.cases.find((x) => x.id === cid);
      if (!c) return fail(404, 'RAG_ANNOTATION_CASE_NOT_FOUND');
      const conflict = checkRagRevision(c, body);
      if (conflict) return conflict;
      const sum = summarizeCase(c);
      if (sum.unlabelled > 0 || sum.uncertain > 0) {
        return fail(409, 'RAG_ANNOTATION_JUDGMENTS_UNRESOLVED', {
          service_version: 'rag-eval-annotation-service-v2',
          message: `存在 ${sum.unlabelled} 条未标注与 ${sum.uncertain} 条不确定候选，必须全部给出明确判断后才能确认测试题。`,
        });
      }
      c.human_confirmed = true;
      c.case_revision += 1;
      rag.workspace_revision += 1;
      addAudit(state, '知识库测评（模拟）', `确认合成测试题 ${cid}（rev ${c.case_revision}）`, 'OK');
      saveState();
      return ok({ ...baseMeta, workspace_revision: rag.workspace_revision, action: 'confirm_case', case: enrichCase(c), progress: buildRagProgress(rag) });
    }

    if (path === 'freeze' || path === 'freeze-candidate') {
      return fail(409, 'RAG_EVAL_FREEZE_DISABLED_IN_PUBLIC_DEMO', {
        service_version: 'rag-eval-annotation-service-v2',
        message: '公开模拟环境不开放真实语料集冻结，真实冻结仅在本地受控评测环境执行。',
      });
    }

    if (path === 'run') {
      return fail(503, 'RAG_EVAL_RUNNER_NOT_READY', {
        service_version: 'rag-eval-annotation-service-v2',
        message: '公开静态模式不调用真实检索模型或评测执行器（execution_enabled=false），仅展示合成演示结果。',
      });
    }

    if (path === 'migrate-workspace') {
      return ok({ ...baseMeta, action: 'migrate_workspace', already_migrated: true, workspace_revision: rag.workspace_revision });
    }

    return fail(404, 'PUBLIC_ROUTE_NOT_REGISTERED');
  }

  /* ===================== UNIFIED DISPATCH ===================== */
  function dispatch(prefix, subpath, body) {
    const cleanSub = String(subpath || '').replace(/^\/+/, '');
    if (prefix === '/control/api/') return handleControlApi(cleanSub, body);
    if (prefix === '/zhaopin/api/') return handleZhaopinApi(cleanSub, body);
    if (prefix === '/favorites/api/') return handleFavoritesApi(cleanSub, body);
    if (prefix === '/api/kb/') return handleKbApi(cleanSub, body);
    if (prefix === '/api/rag-eval/') return handleRagEvalApi(cleanSub, body);
    return fail(403, 'PUBLIC_PREFIX_NOT_ALLOWED', { message: `未授权的路由前缀：${prefix}` });
  }

  globalThis.JobPilotPublicSandbox = Object.freeze({
    dispatch,
    reset: resetState,
    getStateSnapshot: () => clone(loadState()),
    isStorageDegraded: () => storageDegraded,
  });
})();
