/* Runs before the page in the iOS app (WebAppView.swift). Gives the shared web code the same window.Android / window.Billing API as
   the Android app (kit MainActivity + AppPlugin.java), so it needs no iOS branch. Also keeps a native copy of localStorage and
   forwards page errors to the device log. */
(function () {
  'use strict';
  var native = function (m) { try { window.webkit.messageHandlers.native.postMessage(m); } catch (e) { /* not inside the app */ } };

  window.Android = { vibrate: function (ms) { native({ op: 'vibrate', ms: +ms || 30 }); } };

  /* Billing: state() must answer synchronously, so the page reads this copy; StoreBridge.swift pushes every change. */
  var state = '{"ready":false,"known":false}';
  window.Billing = {
    state: function () { return state; },
    buy: function () {
      try { var s = JSON.parse(state); s.busy = true; s.error = ''; state = JSON.stringify(s); } catch (e) { /* keep the old copy */ }
      native({ op: 'buy' });
    },
    refresh: function () { native({ op: 'restore' }); }
  };
  window.__nativeBilling = function (s) {
    state = JSON.stringify(s);
    if (typeof window.onBillingState === 'function') window.onBillingState(s);
  };

  /* localStorage backup: debounced after every change, and when the app goes to the background. */
  var timer = 0;
  function backup() {
    timer = 0;
    try {
      var o = {};
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); o[k] = localStorage.getItem(k); }
      native({ op: 'storage', data: JSON.stringify(o) });
    } catch (e) { /* storage blocked */ }
  }
  ['setItem', 'removeItem', 'clear'].forEach(function (name) {
    var f = Storage.prototype[name];
    Storage.prototype[name] = function () {
      var r = f.apply(this, arguments);
      try { if (this === window.localStorage && !timer) timer = setTimeout(backup, 500); } catch (e) { /* ignore */ }
      return r;
    };
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) backup(); });

  /* Errors → device log (read in the CI smoke test). */
  var log = function (m) { native({ op: 'log', msg: String(m).slice(0, 500) }); };
  window.addEventListener('error', function (e) { log('error: ' + e.message + ' @' + String(e.filename || '').split('/').pop() + ':' + e.lineno); });
  window.addEventListener('unhandledrejection', function (e) { log('rejection: ' + ((e.reason && e.reason.message) || e.reason)); });
  var consoleError = console.error;
  console.error = function () { log('console.error: ' + Array.prototype.slice.call(arguments).join(' ')); return consoleError.apply(console, arguments); };

  /* No long-press callouts (link previews, "copy" bubbles on answer buttons); the essay boxes keep the normal text menu (copy, paste). */
  document.addEventListener('DOMContentLoaded', function () {
    var st = document.createElement('style');
    st.textContent = '*{-webkit-touch-callout:none}textarea,input{-webkit-touch-callout:default}';
    document.head.appendChild(st);
  });
})();
