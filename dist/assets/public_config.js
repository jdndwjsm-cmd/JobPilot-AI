/* JobPilot V2.0 Public Parameterized Link Configuration
 * Single source of truth for cross-site links (Experience <-> Portfolio).
 * - Public hosts use the parameterized production URL (no loopback links).
 * - Loopback overrides (?portfolio=http://127.0.0.1:...) are ONLY honored when running on localhost/127.0.0.1.
 */
(() => {
  'use strict';

  const DEFAULT_PORTFOLIO_URL = 'https://www.modelscope.cn/studios/Liming1216/JobPilot-AI-Portfolio';
  const LOOPBACK_HOST_RE = /^(127\.0\.0\.1|localhost)$/i;
  const LOOPBACK_URL_RE = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/|$)/i;
  const OVERRIDE_KEY = 'jp_public_portfolio_override_v2';

  function isLocalPreviewHost() {
    try {
      return LOOPBACK_HOST_RE.test(String(location.hostname || ''));
    } catch {
      return false;
    }
  }

  function resolvePortfolioUrl() {
    if (isLocalPreviewHost()) {
      try {
        const sp = new URLSearchParams(location.search);
        const override = sp.get('portfolio');
        if (override && LOOPBACK_URL_RE.test(override)) {
          sessionStorage.setItem(OVERRIDE_KEY, override);
          return override;
        }
        const saved = sessionStorage.getItem(OVERRIDE_KEY);
        if (saved && LOOPBACK_URL_RE.test(saved)) return saved;
        // Default sibling local preview port when previewing locally on 19086
        if (String(location.port || '') === '19086') {
          return `${location.protocol}//${location.hostname}:19087/`;
        }
      } catch {}
    }
    const configured = typeof globalThis.__JP_PORTFOLIO_URL__ === 'string'
      ? globalThis.__JP_PORTFOLIO_URL__.trim()
      : '';
    return configured || DEFAULT_PORTFOLIO_URL;
  }

  globalThis.JobPilotPublicConfig = Object.freeze({
    defaultPortfolioUrl: DEFAULT_PORTFOLIO_URL,
    isLocalPreviewHost,
    resolvePortfolioUrl,
  });
})();
