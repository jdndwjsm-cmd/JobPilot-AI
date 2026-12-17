/* JobPilot PUBLIC-01 V6.6-F1 pre-paint initialization guard (CSP-safe external script) */
(function () {
  'use strict';
  document.documentElement.setAttribute('data-jp-initializing', '1');
  if (window.self !== window.top) {
    document.documentElement.classList.add('jp-in-iframe');
  }
  window.addEventListener('load', function () {
    document.documentElement.removeAttribute('data-jp-initializing');
  });
  setTimeout(function () {
    document.documentElement.removeAttribute('data-jp-initializing');
  }, 2000);
})();
