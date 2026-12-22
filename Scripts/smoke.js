/* CI smoke test only (the app is launched with -smoke by tools/smoke.sh): checks storage and billing, then walks the first-run screen →
   home → a practice question with its trap → a simulation with a chart → the full-version screen (with the App Store price) → the
   privacy page, one screen every 14 s while smoke.sh takes screenshots. The middle screens are the store's #demo= scenes (demo.js), which
   use a made-up state in this CI simulator only. Runs at document start of every page, so it finds its step from the URL. */
(function () {
  'use strict';
  var log = function (m) { try { window.webkit.messageHandlers.native.postMessage({ op: 'log', msg: 'smoke ' + m }); } catch (e) { /* no app */ } };
  var step = /privacy\.html$/.test(location.pathname) ? 5 : +((location.search.match(/[?&]smoke=(\d)/) || [])[1] || 0);
  var names = ['first screen', 'home', 'practice', 'simulation', 'full version', 'privacy'];
  var next = ['app://local/index.html?smoke=1#demo=home', 'app://local/index.html?smoke=2#demo=trap', 'app://local/index.html?smoke=3#demo=chart',
              'app://local/index.html?smoke=4#demo=home', 'app://local/privacy.html'];
  window.addEventListener('load', function () {
    if (step === 4) {
      try { A.fullVersion(A.home); } catch (e) { log('full version screen failed: ' + e); }
    }
    setTimeout(function () { log('loaded ' + names[step]); }, step === 4 ? 300 : 0);
    setTimeout(function () {
      log('storage keys: ' + Object.keys(localStorage).join(','));
      log('billing: ' + (window.Billing ? window.Billing.state() : 'none'));
      log('theme: ' + (document.documentElement.dataset.theme || '-') + ', safe area top: ' +
          getComputedStyle(document.getElementById('app') || document.body).paddingTop);
      log('screen text: ' + document.body.innerText.replace(/\s+/g, ' ').slice(0, 200));
    }, 1500);
    if (step >= next.length) { log('done'); return; }
    setTimeout(function () { location.href = next[step]; }, 14000);
  });
})();
