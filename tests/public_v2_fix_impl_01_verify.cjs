/* JobPilot PUBLIC-01 FIX-IMPL-01 Offline Regression & Contract Verification */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const REPO = path.resolve(__dirname, '..');
const ADAPTER = path.join(REPO, 'public_v2', 'adapter');
const LAYER = path.join(REPO, 'public_v2', 'layer');
const DIST = path.join(REPO, 'dist');

const checks = [];
function check(name, fn) {
  const detail = fn();
  checks.push({ name, status: 'PASS', detail });
}

// 1. R4: Shell div tag balance & zero residual dead buttons
check('r4_shell_div_balance_and_clean_handlers', () => {
  const shell = fs.readFileSync(path.join(LAYER, 'v66_shell.fragment.html'), 'utf8');
  const opens = (shell.match(/<div\b/g) || []).length;
  const closes = (shell.match(/<\/div>/g) || []).length;
  assert.equal(opens, closes);
  assert.equal(opens, 69);

  const app = fs.readFileSync(path.join(LAYER, 'v66_app.js'), 'utf8');
  assert.equal(app.includes('commBatchCopyBtn'), false);
  assert.equal(app.includes('commExportMdBtn'), false);
  return { div_opens: opens, div_closes: closes, clean_dead_handlers: true };
});

// 2. R5: Deterministic LF line endings & manifest in dist/
check('r5_dist_lf_and_manifest', () => {
  const man = JSON.parse(fs.readFileSync(path.join(DIST, 'BUILD_MANIFEST.json'), 'utf8'));
  assert.equal(man.zero_leak_audit_passed, true);
  assert.equal(man.file_count, 27);
  const bmRaw = fs.readFileSync(path.join(DIST, 'BUILD_MANIFEST.json'));
  assert.equal(bmRaw.includes(Buffer.from('\r\n')), false);
  const htmlFiles = man.files.filter(f => f.path.endsWith('.html'));
  assert.equal(htmlFiles.length, 12);
  for (const hf of htmlFiles) {
    const raw = fs.readFileSync(path.join(DIST, hf.path));
    assert.equal(raw.includes(Buffer.from('\r\n')), false, `CRLF in ${hf.path}`);
  }
  return { html_count: htmlFiles.length, lf_only: true };
});

// 3. R1 & R2: Bridge contract (404/409 honest intercept + syncScout/syncRagEval real routing)
check('r1_r2_bridge_and_ui_wiring', () => {
  const storage = new Map();
  const ctx = vm.createContext({
    console,
    TextEncoder,
    TextDecoder,
    URLSearchParams,
    Blob,
    window: {},
    CustomEvent: class CustomEvent { constructor(t, o) { this.type = t; this.detail = o && o.detail; } },
    document: { body: { dataset: { publicRoot: './', publicRoute: 'workbench' } }, dispatchEvent: () => true },
    sessionStorage: {
      getItem: k => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: k => storage.delete(k),
    },
    localStorage: {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    },
  });
  ctx.window = ctx;
  for (const f of ['public_docx.js', 'public_fixtures.js', 'public_sandbox_adapter.js']) {
    vm.runInContext(fs.readFileSync(path.join(ADAPTER, f), 'utf8'), ctx);
  }
  vm.runInContext(fs.readFileSync(path.join(LAYER, 'v66_bridge.js'), 'utf8'), ctx);

  const br = ctx.window.JobPilotV66Bridge;
  const sb = ctx.window.JobPilotPublicSandbox;
  sb.reset();

  // Approve without metadata -> 404 (not fake 200)
  const missingApr = br.approveAgent();
  assert.equal(missingApr.ok, false);
  assert.equal(missingApr.status, 404);

  // Plan -> reset sandbox -> approve stale metadata -> 404
  const pl = br.planAgent('测试计划');
  assert.equal(pl.ok, true);
  sb.reset();
  const staleApr = br.approveAgent();
  assert.equal(staleApr.ok, false);
  assert.equal(staleApr.status, 404);

  // Cancel 404 clears metadata; cancel 409 preserves metadata
  const staleCancel = br.cancelAgent();
  assert.equal(staleCancel.ok, false);
  assert.equal(staleCancel.status, 404);
  assert.equal(br.getAgentPlanMeta(), null);

  // Plan -> approve -> duplicate approve 409
  br.planAgent('重复审批校验');
  const m = br.getAgentPlanMeta();
  const okApr = br.approveAgent(m);
  assert.equal(okApr.ok, true);
  const dupApr = br.approveAgent(m);
  assert.equal(dupApr.ok, false);
  assert.equal(dupApr.status, 409);

  // syncScout & syncRagEval real calls
  const bossStart = br.syncScout('boss', 'start', {});
  assert.equal(bossStart.ok, true);
  assert.equal(bossStart.data.run.state, 'RUNNING');
  const zlStart = br.syncScout('zhilian', 'command', { type: 'start' });
  assert.equal(zlStart.ok, true);
  const ragCases = br.syncRagEval('cases');
  assert.equal(ragCases.ok, true);
  assert.ok(ragCases.data.cases.length >= 3);

  const appSrc = fs.readFileSync(path.join(LAYER, 'v66_app.js'), 'utf8');
  assert.ok((appSrc.match(/syncScout\(/g) || []).length >= 3);
  assert.ok((appSrc.match(/syncRagEval\(/g) || []).length >= 4);
  assert.ok(appSrc.includes("JobPilotV66Bridge.navigateTo('kb')"));
  return { missing_404: missingApr.status, stale_404: staleApr.status, dup_409: dupApr.status, scout_ok: true, rag_ok: true };
});

// 4. R0: Tour desiredNav & agent_flow cross-page guard
check('r0_tour_guards_present', () => {
  const tour = fs.readFileSync(path.join(LAYER, 'v66_tour.js'), 'utf8');
  assert.ok(tour.includes("const desiredNav = (t.id === 'manual_flow' && manualJoined) ? 'comm' : step?.nav;"));
  assert.ok(tour.includes("const desiredNav = (t.id === 'manual_flow' && manualJoined) ? 'comm' : step.nav;"));
  assert.ok(tour.includes("tour.activeTourId==='agent_flow'&&tour.stepIdx===2&&e.target.closest('.agent-band [data-nav=\"eval\"]"));
  assert.ok(tour.includes("document.querySelector('.agent-band [data-nav=\"eval\"], .f10-hero [data-nav=\"eval\"]')"));
  return { r0_guards: true };
});

console.log(JSON.stringify({ all_passed: true, count: checks.length, checks }, null, 2));
