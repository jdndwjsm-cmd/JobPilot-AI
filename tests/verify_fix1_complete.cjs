/* Comprehensive Fix1 Verification Probe (all 5 defects + positive/negative/no-side-effect assertions) */
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const targetDir = path.resolve(process.argv[2] || 'public_v2/adapter') + path.sep;
const ctx = vm.createContext({ console, TextEncoder, TextDecoder, URLSearchParams, Blob });
for (const f of ['public_fixtures.js', 'public_sandbox_adapter.js']) {
  vm.runInContext(fs.readFileSync(targetDir + f, 'utf8'), ctx);
}

const sb = ctx.JobPilotPublicSandbox;
const d = (p, s, b) => sb.dispatch(p, s, b);
const r = (s, b) => d('/api/rag-eval/', s, b);
const a = (s, b) => d('/control/api/', s, b);

const results = [];
function check(name, fn) {
  try {
    const detail = fn();
    results.push({ name, status: 'PASS', detail });
  } catch (err) {
    results.push({ name, status: 'FAIL', error: err.message });
    throw err;
  }
}

sb.reset();

// 1. RAG stale cursor rejected 409 with zero state mutation
check('fix1_rag_stale_cursor_409_zero_side_effect', () => {
  const before = r('cases').data.cases[0];
  const res = r('cursor', {
    case_id: before.id,
    expected_case_revision: before.case_revision - 1,
    queue_cursor: 1,
  });
  const after = r('cases').data.cases[0];
  assert.equal(res.status, 409);
  assert.equal(res.data.error_code, 'RAG_ANNOTATION_REVISION_CONFLICT');
  assert.equal(after.queue_cursor, before.queue_cursor);
  assert.equal(after.case_revision, before.case_revision);
  return { status: res.status, error_code: res.data.error_code, cursor_unchanged: after.queue_cursor === before.queue_cursor };
});

// 2. RAG stale delete rejected 409 with zero state mutation
check('fix1_rag_stale_delete_409_zero_side_effect', () => {
  const beforeCases = r('cases').data.cases;
  const target = beforeCases[0];
  const res = r('delete', {
    case_id: target.id,
    expected_case_revision: target.case_revision - 1,
  });
  const afterCases = r('cases').data.cases;
  assert.equal(res.status, 409);
  assert.equal(res.data.error_code, 'RAG_ANNOTATION_REVISION_CONFLICT');
  assert.equal(afterCases.length, beforeCases.length);
  return { status: res.status, error_code: res.data.error_code, count_unchanged: afterCases.length === beforeCases.length };
});

// 3. RAG 5 judgments allowlist + unresolved blocks confirm + valid confirm + freeze/run blocked
check('fix1_rag_judgments_confirm_freeze_run', () => {
  const cases = r('cases').data.cases;
  const c0 = cases.find((c) => c.judgment_summary.unlabelled > 0 || c.judgment_summary.uncertain > 0) || cases[0];
  const badJ = r('item-judgment', {
    case_id: c0.id,
    detail_id: c0.candidate_queue[0].detail_id,
    judgment: 'invalid_verdict',
    expected_case_revision: c0.case_revision,
  });
  assert.equal(badJ.status, 422);
  const afterBadJ = r('cases').data.cases.find((c) => c.id === c0.id);
  assert.equal(afterBadJ.case_revision, c0.case_revision);

  // Confirm with unresolved (unlabelled/uncertain) must fail 409
  const badConf = r('confirm', { case_id: c0.id, expected_case_revision: c0.case_revision });
  assert.equal(badConf.status, 409);
  assert.equal(badConf.data.error_code, 'RAG_ANNOTATION_JUDGMENTS_UNRESOLVED');

  // Judge all candidates cleanly then confirm
  let cur = c0;
  for (const item of cur.candidate_queue) {
    if (item.judgment === 'unlabelled' || item.judgment === 'uncertain') {
      const jr = r('item-judgment', {
        case_id: cur.id,
        detail_id: item.detail_id,
        judgment: 'relevant',
        expected_case_revision: cur.case_revision,
      });
      assert.equal(jr.status, 200);
      cur = jr.data.case;
    }
  }
  const okConf = r('confirm', { case_id: cur.id, expected_case_revision: cur.case_revision });
  assert.equal(okConf.status, 200);
  assert.equal(okConf.data.case.human_confirmed, true);

  // Valid cursor with current revision succeeds
  const okCur = r('cursor', { case_id: okConf.data.case.id, expected_case_revision: okConf.data.case.case_revision, queue_cursor: 1 });
  assert.equal(okCur.status, 200);
  assert.equal(okCur.data.case.queue_cursor, 1);

  // Freeze & Run strictly disabled in public demo
  assert.equal(r('freeze', {}).status, 409);
  assert.equal(r('run', {}).status, 503);
  return { bad_judgment: badJ.status, unresolved_confirm: badConf.status, valid_confirm: okConf.status, freeze: 409, run: 503 };
});

// 4. Agent same request_id + different goal rejected 409, same goal idempotent 200
check('fix1_agent_same_req_id_diff_goal_409_and_idempotent_200', () => {
  sb.reset();
  const c1 = a('v2/agent/tasks/from-goal', { goal_text: '合成岗位测试', request_id: 'p1' });
  assert.equal(c1.status, 200);
  const t = c1.data.task_status;
  const tasksBefore = a('v2/agent/tasks').data.rows.length;

  // Same request_id, different goal -> 409, zero mutation
  const diff = a('v2/agent/tasks/from-goal', { goal_text: '不同目标', request_id: 'p1' });
  assert.equal(diff.status, 409);
  assert.equal(diff.data.error_code, 'AGENT_REQUEST_ID_CONFLICT');
  assert.equal(a('v2/agent/tasks').data.rows.length, tasksBefore);

  // Same request_id, same goal -> 200 idempotent replay
  const same = a('v2/agent/tasks/from-goal', { goal_text: '合成岗位测试', request_id: 'p1' });
  assert.equal(same.status, 200);
  assert.equal(same.data.replayed, true);
  assert.equal(same.data.task_status.task_id, t.task_id);
  return { diff_status: diff.status, diff_code: diff.data.error_code, same_replayed: same.data.replayed };
});

// 5. Agent wrong plan_hash approve rejected 409 + second approval rejected 409 + cancelled cannot resurrect
check('fix1_agent_wrong_plan_hash_and_duplicate_approval_409', () => {
  sb.reset();
  const t = a('v2/agent/tasks/from-goal', { goal_text: '合成岗位测试', request_id: 'p1' }).data.task_status;

  // Wrong plan_hash -> 409, zero state change
  const wrongHash = a(`v2/agent/tasks/${t.task_id}/approve`, { plan_hash: 'wrong', request_id: 'p2' });
  assert.equal(wrongHash.status, 409);
  assert.equal(wrongHash.data.error_code, 'AGENT_PLAN_HASH_MISMATCH');
  const afterWrong = a(`v2/agent/tasks/${t.task_id}`).data.task_status;
  assert.equal(afterWrong.state, 'WAITING_APPROVAL');
  assert.equal(afterWrong.generation, 1);

  // First valid approval -> 200, generation 1 -> 2
  const okApr = a(`v2/agent/tasks/${t.task_id}/approve`, { plan_hash: t.plan_hash, request_id: 'p3' });
  assert.equal(okApr.status, 200);
  assert.equal(okApr.data.task_status.state, 'RUNNING');
  assert.equal(okApr.data.task_status.generation, 2);

  // Replay with SAME request_id -> 200 replayed, generation stays 2 (no re-execution)
  const replayApr = a(`v2/agent/tasks/${t.task_id}/approve`, { plan_hash: t.plan_hash, request_id: 'p3' });
  assert.equal(replayApr.status, 200);
  assert.equal(replayApr.data.replayed, true);
  assert.equal(replayApr.data.task_status.generation, 2);

  // Second approval with DIFFERENT request_id -> 409, generation stays 2
  const secondApr = a(`v2/agent/tasks/${t.task_id}/approve`, { plan_hash: t.plan_hash, request_id: 'p4' });
  assert.equal(secondApr.status, 409);
  assert.equal(secondApr.data.error_code, 'AGENT_TASK_ALREADY_APPROVED');
  assert.equal(a(`v2/agent/tasks/${t.task_id}`).data.task_status.generation, 2);

  // Pause & Resume -> valid
  const paused = a(`v2/agent/tasks/${t.task_id}/pause`, { expected_generation: 2, request_id: 'p5' });
  assert.equal(paused.status, 200);
  assert.equal(paused.data.task_status.state, 'PAUSED');
  const resumed = a(`v2/agent/tasks/${t.task_id}/resume`, { expected_generation: 3, request_id: 'p6' });
  assert.equal(resumed.status, 200);
  assert.equal(resumed.data.task_status.state, 'RUNNING');

  // Cancel -> cannot resurrect with approve or resume
  const cancelled = a(`v2/agent/tasks/${t.task_id}/cancel`, { expected_plan_hash: t.plan_hash, expected_generation: 4, request_id: 'p7' });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.data.task_status.state, 'CANCELLED');
  const resurrect = a(`v2/agent/tasks/${t.task_id}/approve`, { plan_hash: t.plan_hash, request_id: 'p8' });
  assert.equal(resurrect.status, 409);
  assert.equal(resurrect.data.error_code, 'AGENT_TASK_CANCELLED');
  const resurrectResume = a(`v2/agent/tasks/${t.task_id}/resume`, { expected_generation: 5, request_id: 'p9' });
  assert.equal(resurrectResume.status, 409);

  return {
    wrong_hash: wrongHash.status,
    first_approve: okApr.status,
    same_req_replay: replayApr.data.replayed,
    second_approve: secondApr.status,
    resurrect_after_cancel: resurrect.status,
  };
});

// 6. Real Agent -> EV -> COMM causality (shortlist updates Stage 4 -> DONE, Stage 5 -> WAITING_HUMAN; cancelled task unaffected)
check('fix1_agent_ev_comm_real_causality', () => {
  sb.reset();
  const t = a('v2/agent/tasks/from-goal', { goal_text: '因果联动验证', request_id: 'c1' }).data.task_status;
  const apr = a(`v2/agent/tasks/${t.task_id}/approve`, { plan_hash: t.plan_hash, request_id: 'c2' });
  assert.equal(apr.status, 200);
  assert.equal(apr.data.task_status.steps[3].status, 'WAITING_HUMAN');

  const evRow = a('evaluation?bucket=直接沟通').data.rows[0];
  const handoff = a('greetings/batches', {
    source: 'EV',
    source_round_id: 'round-causal-1',
    request_id: 'comm-batch-c1',
    items: [{ posting_id: evRow.id, detail_id: evRow.detail_id, jd_hash: evRow.jd_hash, evaluation_id: evRow.evaluation_id }],
  });
  assert.equal(handoff.status, 200);
  const afterHandoff = a(`v2/agent/tasks/${t.task_id}`).data.task_status;
  assert.equal(afterHandoff.steps[3].status, 'DONE');
  assert.equal(afterHandoff.steps[4].status, 'WAITING_HUMAN');
  return { stage4: afterHandoff.steps[3].status, stage5: afterHandoff.steps[4].status };
});

console.log(JSON.stringify({ all_passed: true, count: results.length, results }, null, 2));
