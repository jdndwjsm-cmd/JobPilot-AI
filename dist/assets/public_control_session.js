/* JobPilot V2.0 Public Control Session & Fail-Closed Network Guard
 * Replaces local FastAPI session transport with deterministic browser-local sandbox dispatch.
 * Exposes ScoutControlSession.{request, requestWithMeta, requestKbWithMeta, requestRagEvalWithMeta}
 * and intercepts window.fetch to guarantee ZERO external recruiting/model/local-control network calls.
 */
(() => {
  'use strict';

  globalThis.__JP_PUBLIC_SIM__ = true;
  globalThis.__JP_PUBLIC_STATIC_MPA__ = true;

  const ALLOWED_PREFIXES = ['/control/api/', '/zhaopin/api/', '/favorites/api/', '/api/kb/', '/api/rag-eval/'];
  const STATIC_EXT_RE = /\.(?:html|css|js|mjs|json|svg|png|jpg|jpeg|webp|ico|woff2?)$/i;

  function makeErr(code, { status = 0, uncertain = false, definitive = false, payload = null, details = null, serviceVersion = '' } = {}) {
    const err = new Error(payload?.message || code);
    err.code = code;
    err.status = status;
    err.uncertain = Boolean(uncertain);
    err.definitive = Boolean(definitive);
    err.mediaType = 'application/json';
    err.contentType = 'application/json; charset=utf-8';
    err.redirected = false;
    if (payload) err.payload = payload;
    if (details) err.details = details;
    if (serviceVersion) err.serviceVersion = serviceVersion;
    return err;
  }

  async function dispatchMeta(prefix, subpath, body) {
    const sandbox = globalThis.JobPilotPublicSandbox;
    if (!sandbox) {
      throw makeErr('PUBLIC_SANDBOX_NOT_LOADED', { status: 503, uncertain: true });
    }
    const res = sandbox.dispatch(prefix, subpath, body);
    if (!res.ok) {
      const status = Number(res.status || 409);
      const code = String(res.data?.error_code || res.data?.error || `HTTP_${status}`);
      const isUncertain = status >= 500 && status !== 503;
      throw makeErr(code, {
        status,
        uncertain: isUncertain,
        definitive: !isUncertain,
        payload: res.data,
        details: res.data?.details || null,
        serviceVersion: res.data?.service_version || '',
      });
    }
    return {
      ok: true,
      status: res.status || 200,
      mediaType: 'application/json',
      contentType: 'application/json; charset=utf-8',
      redirected: false,
      finalUrl: `${location.origin}${prefix}${String(subpath || '').replace(/^\/+/, '')}`,
      data: res.data,
    };
  }

  async function request(subpath, body) {
    const env = await dispatchMeta('/control/api/', subpath, body);
    return env.data;
  }

  async function requestWithMeta(subpath, body) {
    return dispatchMeta('/control/api/', subpath, body);
  }

  async function requestKbWithMeta(subpath, body) {
    return dispatchMeta('/api/kb/', subpath, body);
  }

  async function requestRagEvalWithMeta(subpath, body) {
    return dispatchMeta('/api/rag-eval/', subpath, body);
  }

  globalThis.ScoutControlSession = Object.freeze({
    request,
    requestWithMeta,
    requestKbWithMeta,
    requestRagEvalWithMeta,
  });

  // Minimal bridge-state helpers expected by scout_control.js (replaces server bridge-state.js)
  globalThis.ScoutBridgeState = globalThis.ScoutBridgeState || {
    describe: () => ({ mode: 'PUBLIC_SIMULATION', connected: true }),
  };
  globalThis.BossRisk = globalThis.BossRisk || {
    presentation: (bridge) => {
      if (bridge && bridge.blocked) {
        return { mode: 'ACTION_REQUIRED', title: '模拟通道已暂停', note: '公开纯静态模拟模式，未连接真实招聘平台。' };
      }
      return { mode: 'OK', title: '公开模拟通道已连接', note: '使用合成岗位演示采集范围、经验不限与去重封存，绝不访问真实招聘网站。' };
    },
  };

  // Fail-closed fetch wrapper: intercepts allowed API prefixes and blocks any unregistered/external fetch
  const nativeFetch = globalThis.fetch ? globalThis.fetch.bind(globalThis) : null;
  globalThis.__JP_PUBLIC_NET_LOG__ = [];

  function matchPrefix(pathname) {
    for (const p of ALLOWED_PREFIXES) {
      if (pathname.startsWith(p)) return { prefix: p, sub: pathname.slice(p.length) };
    }
    return null;
  }

  globalThis.fetch = async function guardedPublicFetch(input, init = {}) {
    const rawUrl = typeof input === 'string' ? input : (input?.url || '');
    let url;
    try {
      url = new URL(rawUrl, location.href);
    } catch {
      globalThis.__JP_PUBLIC_NET_LOG__.push({ url: rawUrl, verdict: 'BLOCKED_INVALID_URL' });
      throw makeErr('PUBLIC_FETCH_BLOCKED', { status: 403, definitive: true });
    }

    // 1. Intercept simulated API routes (same-origin)
    if (url.origin === location.origin) {
      if (url.pathname === '/control/session') {
        return new Response(JSON.stringify({
          mode: 'SCOUT_CONTROL',
          project_id: document.body?.dataset?.controlProject || 'jobpilot-public-v2',
          token: document.body?.dataset?.token || 'public_static_demo_token_zero_credentials_000000000',
          simulated: true,
        }), { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      }
      const matched = matchPrefix(url.pathname);
      if (matched) {
        let parsedBody;
        if (init && init.body !== undefined && init.body !== null) {
          try { parsedBody = typeof init.body === 'string' ? JSON.parse(init.body) : init.body; }
          catch { parsedBody = {}; }
        } else if ((init?.method || 'GET').toUpperCase() === 'POST') {
          parsedBody = {};
        }
        const subWithQuery = matched.sub + (url.search || '');
        const res = globalThis.JobPilotPublicSandbox.dispatch(matched.prefix, subWithQuery, parsedBody);
        globalThis.__JP_PUBLIC_NET_LOG__.push({ url: url.pathname + url.search, verdict: 'SIMULATED_LOCAL', status: res.status });
        if (res.rawText !== undefined) {
          return new Response(res.rawText, {
            status: res.status || 200,
            headers: {
              'Content-Type': res.contentType || 'text/plain; charset=utf-8',
              'Content-Disposition': `attachment; filename="${res.filename || 'export.md'}"`,
            },
          });
        }
        return new Response(JSON.stringify(res.data), {
          status: res.status || (res.ok ? 200 : 409),
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        });
      }
      // Allow same-origin static assets & HTML pages only
      if (STATIC_EXT_RE.test(url.pathname) || url.pathname.endsWith('/')) {
        globalThis.__JP_PUBLIC_NET_LOG__.push({ url: url.pathname, verdict: 'STATIC_ASSET' });
        if (nativeFetch) return nativeFetch(input, init);
      }
    }

    // Fail-closed: reject any unregistered route or external origin request
    globalThis.__JP_PUBLIC_NET_LOG__.push({ url: url.href, verdict: 'BLOCKED_UNREGISTERED_OR_EXTERNAL' });
    return new Response(JSON.stringify({
      ok: false,
      error: 'PUBLIC_ROUTE_BLOCKED',
      message: '公开纯静态模式已拦截未登记路由或外部网络请求。',
    }), { status: 403, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
  };

  // Static MPA route resolver: rewrites internal root-relative links (/evaluation, /knowledge, /zhaopin/, etc.)
  // to subpath-safe relative HTML URLs so deep links and nested deployments work seamlessly.
  function resolvePublicHref(rawHref) {
    if (!rawHref || typeof rawHref !== 'string') return null;
    if (!rawHref.startsWith('/') || rawHref.startsWith('//')) return null;
    const root = document.body?.dataset?.publicRoot || './';
    const qIdx = rawHref.indexOf('?');
    const hIdx = rawHref.indexOf('#');
    let cut = rawHref.length;
    if (qIdx !== -1 && qIdx < cut) cut = qIdx;
    if (hIdx !== -1 && hIdx < cut) cut = hIdx;
    const pathOnly = rawHref.slice(0, cut).replace(/\/+$/, '') || '/';
    const tail = rawHref.slice(cut);
    const routeMap = {
      '/': 'boss/index.html',
      '/overview': 'index.html',
      '/boss': 'boss/index.html',
      '/zhaopin': 'zhaopin/index.html',
      '/evaluation': 'evaluation/index.html',
      '/favorites': 'favorites/index.html',
      '/greetings': 'greetings/index.html',
      '/knowledge': 'knowledge/index.html',
      '/settings': 'settings/index.html',
      '/results': 'results/index.html',
      '/history': 'history/index.html',
      '/research': 'research/index.html',
    };
    const mapped = routeMap[pathOnly];
    if (!mapped) return null;
    return `${root}${mapped}${tail}`;
  }

  globalThis.__JP_RESOLVE_PUBLIC_HREF__ = resolvePublicHref;

  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const raw = a.getAttribute('href');
      const mapped = resolvePublicHref(raw);
      if (mapped) {
        e.preventDefault();
        location.assign(mapped);
      }
    }, true);
  }

  // Subtle card pointer highlight preserved from original control_session.js
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch' || !(event.target instanceof Element)) return;
      const card = event.target.closest('.overview-card, .stat, .greeting-panel, .favorites-page .card');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--light-x', `${event.clientX - rect.left}px`);
      card.style.setProperty('--light-y', `${event.clientY - rect.top}px`);
    }, { passive: true });
  }
})();
