'use strict';
/* Free vs. full version. Free: level 1 of every question type, simulation 1 and sprint 1 per domain, 60 words per vocabulary
   list, 3 writing prompts. The one-time "full_unlock" purchase (App Store, AppPlugin.java → window.Billing) opens the rest and
   everything added later. Play is the source of truth; the last answer is cached so the app works offline. */
const ACCESS = (() => {
  const KEY = 'mivchonan_psycho_unlock';
  const FREE_LEVEL = 1, TOP_LEVEL = 3;
  const listeners = [];
  const parse = s => { try { return typeof s === 'string' ? JSON.parse(s) : s; } catch (e) { return null; } };
  let st = window.Billing ? parse(Billing.state()) : null;
  let cached = (() => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } })();
  let waiting = null;   // timer while the Play purchase sheet should be opening

  const known = () => !!(st && st.ready && st.known);
  const unlocked = () => (known() ? !!st.owned : cached);
  window.onBillingState = s => {
    const before = unlocked();
    st = parse(s) || st;
    if (known()) { cached = !!st.owned; try { localStorage.setItem(KEY, cached ? '1' : '0'); } catch (e) { /* storage blocked */ } }
    const now = unlocked();
    listeners.forEach(f => { try { if (now !== before) f(now, before); } catch (e) { /* one listener failing must not stop the others */ } });
  };
  /** Text under the buy button: pending payment, store errors, browser preview. */
  function message() {
    if (!window.Billing) return 'הרכישה זמינה באפליקציה שהותקנה מ-App Store.';
    if (st && st.pending) return '⏳ התשלום ממתין לאישור. הכול ייפתח אוטומטית כשהוא יאושר.';
    if (st && st.error && st.error !== 'canceled') {
      return /^noproduct/.test(st.error) ? 'הרכישה עוד לא זמינה. נסו שוב בעוד כמה דקות.' : 'אין חיבור לחנות כרגע. בדקו את החיבור לאינטרנט ונסו שוב.';
    }
    return '';
  }
  function buy(onUpdate) {
    if (!window.Billing) { onUpdate(); return; }
    if (st) st.error = '';
    clearTimeout(waiting);
    waiting = setTimeout(() => {   // nothing came back: let the user try again, with a connection message
      if (unlocked()) return;
      st = parse(Billing.state()) || st;
      if (st && !st.error && !st.pending && !st.busy) st.error = 'timeout';   // busy: the iOS purchase sheet is still open
      onUpdate();
    }, 8000);
    Billing.buy();
  }
  const restore = () => { if (window.Billing) Billing.refresh(); };
  return {
    FREE_LEVEL, TOP_LEVEL, unlocked, buy, restore, message,
    maxLevel: () => (unlocked() ? TOP_LEVEL : FREE_LEVEL),
    onChange: f => listeners.push(f),
    get price() { return (st && st.price) || ''; },
  };
})();
