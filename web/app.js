'use strict';
/* מבחונן – פסיכומטרי: core (state, screens, tabs), home with the plan to the test date, and practice
   (adaptive level per question type; retry → hint → worked solution; every wrong option names its trap). */
const A = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const { esc, shuffle, pick } = U;
  const KEY = 'mivchonan_psycho_v1';
  const VERSION = '0.2.0';
  const DATES = [['2027-04-18', `אפריל 2027 · ${U.m('18–19.4')}`], ['2027-07-01', `יולי 2027 · ${U.m('1.7')}`], ['2027-09-06', `ספטמבר 2027 · ${U.m('6–7.9')}`], ['', 'עוד לא החלטתי']];
  const today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); };
  const dayOf = iso => Math.floor(new Date(iso + 'T00:00:00Z').getTime() / 86400000);

  /* ---------- state ---------- */
  const fresh = () => ({
    v: 1, created: Date.now(), onboarded: false, examDate: '2027-04-18', track: 'both',
    settings: { sound: true, pace: true, theme: 'auto', fs: 17 },
    types: {}, traps: {}, seen: {}, notebook: [], days: {}, sims: [], run: null,
    vocab: { he: {}, en: {} }, writing: [], official: [], passages: {}, notes: {},
  });
  let S;
  try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = fresh(); }
  S.settings = Object.assign(fresh().settings, S.settings);
  S.vocab = Object.assign({ he: {}, en: {} }, S.vocab);
  const DEMO_MODE = /demo=/.test(location.hash);   // store screenshots: a scripted state that is never saved
  const save = () => { if (DEMO_MODE) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage blocked or full: keep going */ } };
  const tstat = id => (S.types[id] = S.types[id] || { lvl: 1, run: 0, miss: 0, n: 0, ok: 0, secs: 0, hist: [] });
  const bump = (k = 1) => { const d = today(); S.days[d] = (S.days[d] || 0) + k; };

  /* ---------- look ---------- */
  function applyTheme() {
    const t = S.settings.theme, dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.style.setProperty('--fs', `${S.settings.fs}px`);
  }
  let AC;
  function sfx(kind) {
    if (!S.settings.sound) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const seq = { right: [[660, .07], [880, .1]], wrong: [[300, .12]], tap: [[900, .03]], done: [[523, .08], [659, .08], [784, .16]] }[kind];
      let t = AC.currentTime;
      for (const [f, d] of seq) {
        const o = AC.createOscillator(), g = AC.createGain();
        o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
        o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d); t += d * .9;
      }
    } catch (e) { /* audio unavailable */ }
  }
  const buzz = ms => { try { window.Android && Android.vibrate(ms); } catch (e) { /* browser */ } };
  function toast(msg) { document.querySelector('.toast')?.remove(); const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2500); }

  /* ---------- screens ---------- */
  let backFn = null, tab = 'home', timers = [];
  const clearTimers = () => { timers.forEach(clearInterval); timers = []; };
  /** A full screen; `back` (function) shows a back arrow and handles the Android back button. */
  function screen(title, body, { back = null, tabs = false, right = '' } = {}) {
    clearTimers(); closeOv();
    backFn = back;
    $('#app').onclick = null;
    $('#app').innerHTML = `<div class="screen">${title !== null ? `<div class="top">${back ? '<button class="ibtn" data-act="back" aria-label="חזרה">→</button>' : ''}<h2>${title}</h2>${right}</div>` : ''}
      <div class="scroll"><div class="wrap">${body}</div></div>${tabs ? tabBar() : ''}</div>`;
    const sc = $('#app .scroll'); sc.scrollTop = 0;
    return $('#app .screen');
  }
  const TABS = [['home', '⌂', 'בית'], ['practice', '✎', 'תרגול'], ['tests', '⏱', 'מבחנים'], ['progress', '📈', 'התקדמות'], ['more', '☰', 'עוד']];
  const tabBar = () => `<nav class="tabs">${TABS.map(([id, i, t]) => `<button data-tab="${id}" class="${tab === id ? 'on' : ''}"><i>${i}</i>${t}</button>`).join('')}</nav>`;
  function go(t) { tab = t; ({ home, practice: practiceHub, tests: () => SIM.hub(), progress: () => MORE.progress(), more: moreHub })[t](); }
  function ov(html, cls = '') { closeOv(); const d = document.createElement('div'); d.className = `ov ${cls}`; d.innerHTML = `<div class="box">${html}</div>`; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d && !cls.includes('sticky')) closeOv(); }); return d; }
  function closeOv() { document.querySelectorAll('.ov, .drawer').forEach(x => x.remove()); }
  window.appBack = () => {
    if (document.querySelector('.ov, .drawer')) { if (!document.querySelector('.ov.sticky')) closeOv(); return true; }
    if (backFn) { backFn(); return true; }
    if (tab !== 'home') { go('home'); return true; }
    return false;
  };
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-tab]'); if (t) { sfx('tap'); go(t.dataset.tab); return; }
    const b = e.target.closest('[data-act="back"]'); if (b && backFn) backFn();
    const x = e.target.closest('[data-close]'); if (x) closeOv();
  });

  /* ---------- onboarding ---------- */
  function onboarding() {
    screen(null, `<div style="padding:28px 4px 0">
      <h1 style="font-size:1.6em">ברוכים הבאים למבחונן – פסיכומטרי</h1>
      <p class="muted">הכנה לבחינה הפסיכומטרית במתכונת החדשה (מדצמבר 2026: חשיבה מילולית, חשיבה כמותית ומטלת כתיבה) ולמבחן האנגלית אמירנט.
      הכול עובד בלי חשבון ובלי צורך באינטרנט. ההתקדמות נשמרת רק במכשיר הזה.</p>
      <div class="card"><h3>למה אתם מתכוננים?</h3><div class="seg" id="track">${TRACKS.map(([k, t]) => `<button data-k="${k}" class="${S.track === k ? 'on' : ''}">${t}</button>`).join('')}</div></div>
      <div class="card" id="dcard"><h3>מתי הבחינה הפסיכומטרית?</h3><div class="opts" id="dates">${DATES.map(([d, t]) => `<button class="opt${S.examDate === d ? ' sel' : ''}" data-d="${d}"><span class="o">${t}</span></button>`).join('')}</div>
      <p class="small muted">אפשר לשנות בכל רגע בהגדרות. התאריכים לפי לוח המועדים של המרכז הארצי לבחינות ולהערכה; כדאי לוודא באתר שלו.</p></div>
      <div class="card small muted">האפליקציה אינה קשורה למרכז הארצי לבחינות ולהערכה ואינה מבטיחה ציון. כל השאלות מקוריות.</div>
      <button class="btn wide" id="go">מתחילים</button></div>`);
    $('#dates').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; S.examDate = b.dataset.d; document.querySelectorAll('#dates .opt').forEach(o => o.classList.toggle('sel', o === b)); });
    const trk = () => { document.querySelectorAll('#track button').forEach(x => x.classList.toggle('on', x.dataset.k === S.track)); $('#dcard').classList.toggle('hide', S.track === 'amir'); };
    $('#track').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; S.track = b.dataset.k; trk(); };
    trk();
    $('#go').onclick = () => { S.onboarded = true; if (S.track === 'amir') S.examDate = ''; save(); if (S.track === 'amir') AMIR.hub(home); else home(); };
  }

  /* ---------- plan to the test date ---------- */
  function plan() {
    const d = today(), left = S.examDate ? dayOf(S.examDate) - d : null, weeks = left == null ? 99 : Math.ceil(left / 7);
    const phase = left == null ? { n: 'בונים בסיס', q: 30, w: 15, sims: 'סימולציה מלאה כל שבועיים' } : left < 0 ? { n: 'אחרי הבחינה', q: 0, w: 0, sims: '' }
      : weeks <= 4 ? { n: 'שיוף לקראת הבחינה', q: 25, w: 15, sims: 'שתי סימולציות מלאות בשבוע, וחזרה על הטעויות' }
        : weeks <= 8 ? { n: 'חיזוק', q: 40, w: 20, sims: 'סימולציה מלאה בכל שבוע + ספרינט' } : { n: 'בונים בסיס', q: 30, w: 15, sims: 'ספרינט בשבוע, סימולציה מלאה כל שבועיים' };
    const doneQ = S.days[d] || 0, doneW = (S.vocabDays || {})[d] || 0;
    const weekSims = S.sims.filter(s => s.day > d - 7 && s.kind === 'full').length;
    return { left, weeks, phase, doneQ, doneW, weekSims };
  }
  const fmtDate = iso => { const [y, m, dd] = iso.split('-'); return `${+dd}.${+m}.${y}`; };
  const TRACKS = [['psycho', 'פסיכומטרי'], ['amir', 'אמירנט'], ['both', 'שניהם']];
  const hasPsy = () => S.track !== 'amir', hasAmir = () => S.track !== 'psycho';

  /* ---------- home ---------- */
  function home() {
    tab = 'home';
    const P = plan(), wk = [...Array(7)].map((_, i) => S.days[today() - i] || 0);
    const due = S.notebook.filter(x => x.due <= today()).length;
    const run = S.run && SIM.valid(S.run), arun = AMIR.st().run;
    const psy = hasPsy(), amir = hasAmir();
    const hero = !psy ? `<div class="muted small">מבחונן · אמירנט</div><h2 style="font-size:1.25em;margin:2px 0 12px">${greet()}</h2>`
      : P.left == null ? `<div class="muted small">${greet()}</div><div class="small muted" style="margin:4px 0 12px">בחרו מועד בחינה בהגדרות כדי לקבל תוכנית.</div>`
        : P.left < 0 ? `<div class="count">בהצלחה!</div><div class="muted" style="margin-bottom:12px">מועד הבחינה שבחרתם עבר. אפשר לבחור מועד חדש בהגדרות.</div>`
          : `<div class="row" style="margin-bottom:12px"><div class="grow"><div class="muted small">${greet()} · עד הבחינה (${fmtDate(S.examDate)})</div><div class="count">${P.left} ימים</div></div><div class="pill" style="background:rgba(255,255,255,.18);color:#fff">${P.phase.n}</div></div>`;
    const task = (ok, t, s2, act) => `<button class="li" data-go="${act}"><div class="ic" style="${ok ? 'background:var(--okSoft);color:var(--ok)' : ''}">${ok ? '✓' : '○'}</div><div class="grow"><div class="t">${t}</div><div class="s">${s2}</div></div></button>`;
    const enLog = AMIR.st().log.filter(x => x.day === today()), enToday = enLog.filter(x => x.s !== 'sim').length, psyDone = Math.max(0, P.doneQ - enLog.length);
    const q = psy ? P.phase.q : 0, enQ = amir ? (psy ? 10 : 25) : 0, w = P.phase.w || 15;
    const tile = (go, ic, t, s2) => `<button class="tile" data-go="${go}"><span>${ic}</span><b style="font-size:1em">${t}</b><span class="small muted">${s2}</span></button>`;
    screen(null, `
      <div class="card hero" style="margin-top:4px">${hero}${MOTIV.strip()}</div>
      ${run ? `<button class="li" data-go="resume" style="border:2px solid var(--accent)"><div class="ic" style="background:var(--accentSoft);color:var(--accent)">⏸</div><div class="grow"><div class="t">להמשיך את ${S.run.kind === 'full' ? `סימולציה ${S.run.n}` : 'הפרק'} מהמקום שעצרתם</div><div class="s">הזמן שנשאר נשמר</div></div></button>` : ''}
      ${arun ? `<button class="li" data-go="aresume" style="border:2px solid var(--accent)"><div class="ic" style="background:var(--accentSoft);color:var(--accent)">⏸</div><div class="grow"><div class="t">להמשיך את סימולציית אמירנט ${arun.n}</div><div class="s">פרק ${arun.si + 1} · הזמן שנשאר נשמר</div></div></button>` : ''}
      ${amir ? AMIR.homeCard() : ''}
      <div class="sec-title">התוכנית להיום</div>
      ${q ? task(psyDone >= q, `${q} שאלות פסיכומטרי`, `${Math.min(psyDone, q)} / ${q} היום · תרגול חכם בוחר את מה שהכי חסר`, 'smart') : ''}
      ${enQ ? task(enToday >= enQ, `${enQ} שאלות אנגלית`, `${Math.min(enToday, enQ)} / ${enQ} היום · ברמה שמתאימה לכם`, 'ensmart') : ''}
      ${w ? task(P.doneW >= w, `${w} כרטיסיות אוצר מילים`, `${Math.min(P.doneW, w)} / ${w} היום · חזרה מרווחת`, amir && !psy ? 'envocab' : 'vocab') : ''}
      ${due ? task(false, `${due} שאלות לחזרה במחברת הטעויות`, 'שאלות שטעיתם בהן חוזרות אחרי יום, 3 ימים ושבוע', 'notebook') : ''}
      ${psy && P.phase.sims ? `<div class="card small"><b>השבוע:</b> ${P.phase.sims}. <span class="muted">סימולציות מלאות השבוע: ${P.weekSims}.</span></div>` : ''}
      <div class="sec-title">התחלה מהירה</div>
      <div class="grid2">
        ${psy ? tile('smart', '🎯', 'תרגול חכם', '10 שאלות מהנושאים החלשים') : ''}
        ${amir ? tile('amir', '🇬🇧', 'אמירנט', 'הרמה שלכם, שיעורים וסימולציות') : ''}
        ${psy ? tile('full', '📝', 'סימולציה מלאה', 'כתיבה + 5 פרקים') : tile('asims', '⏱', 'סימולציית אמירנט', 'מבחן מלא ומסתגל')}
        ${amir && !psy ? tile('lessons', '🧠', 'שיעורי שיטה', 'איך פותרים כל סוג') : ''}
        ${tile('traps', '🪤', 'המלכודות שלי', 'איפה נופלים הכי הרבה')}
        ${psy && !amir ? tile('sprint', '⏱', 'ספרינט 20 דקות', 'פרק אחד בתנאי בחינה') : ''}
      </div>
      <div class="sec-title">השבוע</div>
      <div class="grid2 t3">
        <div class="tile"><span class="small muted">ימי תרגול</span><b>${wk.filter(Boolean).length}/7</b></div>
        <div class="tile"><span class="small muted">שאלות השבוע</span><b>${wk.reduce((x, y) => x + y, 0)}</b></div>
        <button class="tile" data-go="motiv"><span class="small muted">הישגים</span><b>${Object.keys(MOTIV.st().badges).length}/${MOTIV.BADGES.length}</b></button>
      </div>`, { tabs: true });
    $('#app').onclick = e => {
      if (e.target.closest('#mgoal')) { MOTIV.screen(home); return; }
      if (e.target.closest('#amirHome')) { AMIR.hub(home); return; }
      const b = e.target.closest('[data-go]'); if (!b) return;
      const g = b.dataset.go;
      if (g === 'smart') startPractice({ mode: 'smart' }, home);
      else if (g === 'ensmart') startPractice({ mode: 'smart', sec: 'english' }, home);
      else if (g === 'vocab') MORE.vocabHub(home);
      else if (g === 'envocab') MORE.vocabDecks(home);
      else if (g === 'notebook') startPractice({ mode: 'notebook' }, home);
      else if (g === 'sprint') SIM.pickSprint(home);
      else if (g === 'full') SIM.hub();
      else if (g === 'traps') MORE.traps(home);
      else if (g === 'resume') SIM.resume();
      else if (g === 'aresume' || g === 'asims') AMIR.simHub(home);
      else if (g === 'amir') AMIR.hub(home);
      else if (g === 'lessons') AMIR.lessons(home);
      else if (g === 'motiv') MOTIV.screen(home);
    };
    setTimeout(MOTIV.flush, 400);
  }
  /** A short, varied greeting that reacts to the streak and the hour, so the home screen does not feel static. */
  function greet() {
    const h = new Date().getHours(), s = MOTIV.streak().n;
    const base = h < 5 ? 'לילה טוב' : h < 12 ? 'בוקר טוב' : h < 17 ? 'צהריים טובים' : 'ערב טוב';
    return s >= 3 ? `${base} · ${s} ימים ברצף 🔥` : base;
  }

  /* ---------- practice hub ---------- */
  function typeRow(t) {
    const st = S.types[t.id], acc = st && st.n ? Math.round(100 * st.ok / st.n) : null, ok = QG.available(t);
    return `<button class="li" data-type="${t.id}" ${ok ? '' : 'disabled style="opacity:.5"'}><div class="ic">${t.icon}</div><div class="grow"><div class="t">${t.he ? `${t.he} <span class="small muted" dir="ltr">${t.name}</span>` : t.name}</div>
      <div class="s">${st ? `רמה ${st.lvl} · ${st.n} שאלות${acc != null ? ` · ${acc}% נכון` : ''}` : 'עוד לא תרגלתם'}${ok ? '' : ' · בקרוב'}</div></div><div class="end">›</div></button>`;
  }
  function practiceHub() {
    tab = 'practice';
    const sec = s => QG.TYPES.filter(t => t.sec === s && !t.exp).map(typeRow).join('');
    const est = AMIR.bestEst();
    const english = `<div class="sec-title">אנגלית – אמירנט${hasPsy() ? ' (מבחן נפרד)' : ''}</div>
      <button class="li" data-x="amir"><div class="ic" style="background:var(--accentSoft);color:var(--accent)">🇬🇧</div><div class="grow"><div class="t">מסלול אמירנט</div><div class="s">${est ? `${est.band[1]} · בערך ${est.lo}–${est.hi}` : 'מבחן מיקום, יעד, שיעורים וסימולציות'}</div></div><div class="end">›</div></button>
      <button class="li" data-x="lessons"><div class="ic">🧠</div><div class="grow"><div class="t">שיעורי שיטה</div><div class="s">${LESSONS.L.filter(l => LESSONS.done(l.id)).length}/${LESSONS.L.length} הושלמו</div></div><div class="end">›</div></button>
      ${sec('english')}
      <button class="li" data-x="vocabEn"><div class="ic">Ab</div><div class="grow"><div class="t">אוצר מילים באנגלית</div><div class="s">רשימות לפי רמה + המילים שלי, בחזרה מרווחת</div></div></button>`;
    screen('תרגול', `
      <button class="li" data-x="smart"><div class="ic" style="background:var(--accentSoft);color:var(--accent)">🎯</div><div class="grow"><div class="t">תרגול חכם</div><div class="s">שאלות מהסוגים שבהם אתם מאבדים הכי הרבה נקודות</div></div></button>
      <button class="li" data-x="notebook"><div class="ic">↺</div><div class="grow"><div class="t">מחברת הטעויות</div><div class="s">${S.notebook.length} שאלות · ${S.notebook.filter(x => x.due <= today()).length} לחזרה היום</div></div></button>
      ${hasPsy() ? '' : english}
      ${hasPsy() ? '' : '<div class="small muted" style="margin:16px 4px 6px">מתכוננים גם לפסיכומטרי? אפשר לשנות בהגדרות.</div>'}
      <div class="${hasPsy() ? '' : 'hide'}"><div class="sec-title">חשיבה כמותית</div>${sec('quant')}
      <button class="li" data-x="formula"><div class="ic">ƒ</div><div class="grow"><div class="t">דף נוסחאות</div><div class="s">בניסוח שלנו – כמו הדף שמודפס בבחינה בתחילת כל פרק כמותי</div></div></button>
      <div class="sec-title">חשיבה מילולית</div>${sec('verbal')}
      <button class="li" data-x="writing"><div class="ic">✍</div><div class="grow"><div class="t">מטלת כתיבה</div><div class="s">25% מהציון המילולי · טיימר, תכנון, הערכה עצמית ודוגמאות</div></div></button>
      <button class="li" data-x="vocabHe"><div class="ic">א</div><div class="grow"><div class="t">אוצר מילים בעברית</div><div class="s">חזרה מרווחת על מילים שמופיעות באנלוגיות ובקטעים</div></div></button>
      </div>${hasPsy() ? english : ''}`, { tabs: true });
    $('#app').onclick = e => {
      const t = e.target.closest('[data-type]'); if (t && !t.disabled) { startPractice({ mode: 'type', type: t.dataset.type }, practiceHub); return; }
      const x = e.target.closest('[data-x]'); if (!x) return;
      const k = x.dataset.x;
      if (k === 'smart' || k === 'notebook') startPractice({ mode: k, sec: k === 'smart' && !hasPsy() ? 'english' : undefined }, practiceHub);
      else if (k === 'amir') AMIR.hub(practiceHub);
      else if (k === 'lessons') AMIR.lessons(practiceHub);
      else if (k === 'formula') formula(practiceHub);
      else if (k === 'writing') MORE.writingHub(practiceHub);
      else if (k === 'vocabHe') MORE.vocab('he', practiceHub);
      else if (k === 'vocabEn') MORE.vocabDecks(practiceHub);
    };
  }

  /* ---------- practice session ---------- */
  const SESSION = 10;
  /** Type with the most points to gain: low accuracy, few attempts, never tried — within the sections asked for. */
  function smartType(sec) {
    const ts = QG.TYPES.filter(t => QG.available(t) && !t.exp && (!sec || t.sec === sec) && (sec || t.sec !== 'english'));
    const w = ts.map(t => { const st = S.types[t.id]; const acc = st && st.n >= 5 ? st.ok / st.n : .5; return Math.max(.05, (1 - acc) + (st && st.n > 20 ? 0 : .35)); });
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < ts.length; i++) { r -= w[i]; if (r <= 0) return ts[i].id; }
    return ts[0].id;
  }
  function startPractice(cfg, back) {
    const ses = { cfg, i: 0, n: cfg.mode === 'notebook' ? Math.min(SESSION, S.notebook.filter(x => x.due <= today()).length) : (QG.T[cfg.type]?.passages ? 6 : SESSION), right: 0, back, avoid: new Set(), log: [] };
    if (cfg.mode === 'notebook' && !ses.n) { toast(S.notebook.length ? 'אין שאלות לחזרה היום. כל הכבוד!' : 'המחברת ריקה – שאלות שתטעו בהן יופיעו כאן.'); return; }
    nextQ(ses);
  }
  function drawQ(ses) {
    const { cfg } = ses;
    if (cfg.first && !ses.usedFirst) { ses.usedFirst = 1; return cfg.first; }   // demo scenes start from a chosen question
    if (cfg.mode === 'notebook') {
      const due = S.notebook.filter(x => x.due <= today() && !ses.avoid.has(x.key));
      const it = due[0]; if (!it) return null;
      ses.avoid.add(it.key);
      return Object.assign(JSON.parse(JSON.stringify(it.q)), { nb: it.key });
    }
    const type = cfg.mode === 'smart' ? smartType(cfg.sec) : cfg.type, st = tstat(type);
    const L = Math.min(st.lvl, ACCESS.maxLevel());
    const est = QG.T[type].sec === 'english' ? AMIR.live() || AMIR.bestEst() : null;   // aim a little below the estimate: ~70% right
    const ctx = { avoid: ses.avoid, seen: S.seen, passage: S.passages[type], d: est ? Math.max(1, BAND.target(est.th) - 0.4) : null, maxL: ACCESS.maxLevel() };
    const q = QG.make(type, L, ctx);
    if (ctx.passage) S.passages[type] = ctx.passage;
    ses.avoid.add(q.id || q.stem);
    return q;
  }
  function nextQ(ses) {
    if (ses.i >= ses.n) { summary(ses); return; }
    const q = drawQ(ses);
    if (!q) { summary(ses); return; }
    ses.q = q; ses.tries = 0; ses.t0 = Date.now(); ses.done = false;
    renderPractice(ses);
  }
  const NUMS = ['1', '2', '3', '4'];
  const dName = d => (d < 1.75 ? 'טרום בסיסי' : d < 2.5 ? 'בסיסי' : d < 3.5 ? 'מתקדמים א' : d < 4.5 ? 'מתקדמים ב' : 'פטור');
  function qHtml(q, { sim = false } = {}) {
    const en = q.sec === 'english', gl = en && !sim ? ' gl-on' : '';
    return `${q.passageHtml ? `<details class="pwrap" open><summary class="small muted" style="margin-bottom:6px">הקטע${q.pIndex ? ` · שאלה ${q.pIndex} מתוך ${q.pCount}` : ''}</summary><div class="${gl}">${q.passageHtml}</div></details>` : ''}
      <div class="qcard"><div class="stem${gl}">${q.stem}</div>${q.fig || ''}</div>${gl && !(S.glossUsed > 2) ? '<div class="gltip">טיפ: הקישו על מילה באנגלית כדי לראות את הפירוש.</div>' : ''}
      <div class="opts${en ? ' en opt-list' : ''}">${q.opts.map((o, i) => `<button class="opt" data-i="${i}"><span class="n">${NUMS[i]}</span><span class="o">${o}</span></button>`).join('')}</div>`;
  }
  function renderPractice(ses) {
    const { q } = ses, t = QG.T[q.type], st = tstat(q.type);
    const title = ses.cfg.mode === 'notebook' ? 'מחברת הטעויות' : ses.cfg.mode === 'smart' ? 'תרגול חכם' : t.he || t.name;
    screen(title, `<div class="qhead"><span>${ses.i + 1} / ${ses.n}</span><span class="pill">${t.he || t.name}${q.famName ? ` · ${q.famName}` : ''}</span><span class="pill warn">${q.sec === 'english' && q.d ? `ברמת ${dName(q.d)}` : `רמה ${q.lvl}`}</span><span class="grow"></span><span id="secs" class="small"></span></div>
      ${S.settings.pace ? '<div class="pace"><i id="pace"></i></div>' : ''}
      ${qHtml(q)}<div id="fb"></div><div style="height:70px"></div>`, { back: () => confirmQuit(ses), right: MOTIV.xpPill() });
    const sc = $('#app .scroll'), act = document.createElement('div');
    act.className = 'actions'; act.innerHTML = `<button class="btn sec" id="skip">דילוג</button>`;
    $('#app .screen').appendChild(act);
    $('#skip').onclick = () => answer(ses, -1);
    const budget = QG.T[q.type].budget || QG.BUDGET[q.sec];
    if (S.settings.pace) {
      const bar = $('#pace');
      requestAnimationFrame(() => { bar.style.width = '100%'; bar.style.transition = `width ${budget}s linear`; });
      timers.push(setInterval(() => { const s = (Date.now() - ses.t0) / 1000; if (!ses.done) { bar.style.background = s > budget * 1.5 ? 'var(--bad)' : s > budget ? 'var(--accent)' : 'var(--ok)'; $('#secs').textContent = `${Math.round(s)} שנ׳`; } }, 1000));
    }
    sc.querySelector('.opts').addEventListener('click', e => { const b = e.target.closest('.opt'); if (b && !ses.done && !b.classList.contains('wrong')) answer(ses, +b.dataset.i); });
    GLOSS.attach(sc);
  }
  function confirmQuit(ses) {
    if (!ses.i && !ses.tries) { ses.back(); return; }
    const d = ov(`<h2>לסיים את התרגול?</h2><p class="muted">מה שעניתם כבר נשמר.</p><div class="btns"><button class="btn" id="y">סיום</button><button class="btn sec" data-close>להמשיך</button></div>`);
    d.querySelector('#y').onclick = () => { closeOv(); summary(ses); };
  }
  function record(q, ok, secs) {
    const st = tstat(q.type);
    st.n++; st.secs += Math.min(secs, 600); if (ok) st.ok++;
    st.hist.push(ok ? 1 : 0); if (st.hist.length > 40) st.hist.shift();
    if (q.id) S.seen[q.id] = (S.seen[q.id] || 0) + 1;
    const cap = ACCESS.maxLevel();
    if (ok) { st.run++; st.miss = 0; if (st.run >= 3 && st.lvl < 3) { if (st.lvl < cap) { st.lvl++; st.run = 0; if (q.sec !== 'english') toast(`עליתם לרמה ${st.lvl} ב${QG.T[q.type].he || QG.T[q.type].name}`); } else if (!S.notes.capShown) { S.notes.capShown = 1; setTimeout(() => toast('רמות 2–3 פתוחות בגרסה המלאה'), 600); } } }
    else { st.miss++; st.run = 0; if (st.miss >= 2 && st.lvl > 1) { st.lvl--; st.miss = 0; } }
    bump();
    if (q.sec === 'english' && !QG.T[q.type].exp) AMIR.log(q, ok);
    MOTIV.add(ok ? 'right' : 'wrong');
  }
  function addMistake(q) {
    const key = q.id || q.stem.slice(0, 120);
    if (S.notebook.some(x => x.key === key)) return;
    const keep = { sec: q.sec, type: q.type, fam: q.fam, lvl: q.lvl, d: q.d, id: q.id, stem: q.stem, fig: q.fig || '', opts: q.opts, answer: q.answer, traps: q.traps, explain: q.explain, hint: q.hint, famName: q.famName, passageHtml: q.passageHtml || '' };
    S.notebook.push({ key, q: keep, box: 0, due: today() + 1, added: today() });
    if (S.notebook.length > 300) S.notebook.shift();
  }
  function notebookResult(q, ok) {
    const it = S.notebook.find(x => x.key === q.nb); if (!it) return;
    if (ok) { it.box++; if (it.box >= 3) { S.notebook = S.notebook.filter(x => x !== it); MOTIV.add('fixed'); } else it.due = today() + [1, 3, 7][it.box]; }
    else { it.box = 0; it.due = today() + 1; }
  }
  /** Feedback HTML for the trap behind a wrong option. */
  const trapHtml = t => (t && (t.tag || t.why) ? `${t.tag && TRAPS[t.tag] ? `<b class="tag">🪤 ${TRAPS[t.tag]}</b><br>` : ''}${t.why || ''}` : '');
  function solution(q) {
    const why = q.opts.map((o, i) => (i === q.answer || !q.traps[i] ? '' : `<li><b>${NUMS[i]}.</b> ${trapHtml(q.traps[i]) || 'לא מתאימה.'}</li>`)).filter(Boolean).join('');
    return `<div class="fb ok"><b>הפתרון</b><ol class="steps">${q.explain.filter(Boolean).map(s => `<li>${s}</li>`).join('')}</ol>${q.tip ? `<div class="small" style="margin-top:6px">💡 ${q.tip}</div>` : ''}</div>
      ${why ? `<details class="card small"><summary>למה התשובות האחרות לא נכונות</summary><ul class="steps">${why}</ul></details>` : ''}`;
  }
  function answer(ses, i) {
    const { q } = ses, secs = Math.round((Date.now() - ses.t0) / 1000), opts = document.querySelectorAll('.opt');
    const ok = i === q.answer, first = ses.tries === 0;
    ses.tries++;
    if (first) {
      record(q, ok, secs);
      ses.log.push({ type: q.type, ok, secs, trap: !ok && i >= 0 ? q.traps[i]?.tag : null });
      if (ok) ses.right++;
      if (!ok && i >= 0 && q.traps[i]?.tag) S.traps[q.traps[i].tag] = (S.traps[q.traps[i].tag] || 0) + 1;
      if (q.nb) notebookResult(q, ok); else if (!ok) addMistake(q);
      save();
    }
    const fb = $('#fb');
    setTimeout(() => fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 30);
    const finish = () => {
      ses.done = true;
      opts.forEach((o, k) => { o.classList.toggle('right', k === q.answer); if (k !== q.answer && !o.classList.contains('wrong')) o.classList.add('dim'); });
      const bl = document.querySelector('.qcard .en .blank'), ro = opts[q.answer]?.querySelector('.o');   // read the completed sentence
      if (bl && ro && document.querySelectorAll('.qcard .blank').length === 1) { bl.textContent = ro.textContent; bl.classList.add('filled'); }
      const act = $('.actions'); act.innerHTML = `<button class="btn" id="next">${ses.i + 1 >= ses.n ? 'סיכום' : 'השאלה הבאה'}</button>`;
      $('#next').onclick = () => { ses.i++; nextQ(ses); };
    };
    if (ok) {
      sfx('right'); buzz(20);
      const budget = QG.T[q.type].budget || QG.BUDGET[q.sec];
      fb.innerHTML = `<div class="fb ok"><b>${first ? 'נכון!' : 'נכון, הפעם.'}</b> ${first ? `<span class="small muted">${secs} שניות${secs > budget * 1.5 ? ' – נכון, אבל ארוך מהזמן שיש בבחינה (' + budget + ' שנ׳ בממוצע)' : ''}</span>` : ''}</div>${solution(q)}`;
      finish();
      return;
    }
    if (i >= 0) { sfx('wrong'); buzz(60); opts[i].classList.add('wrong'); }
    if (i < 0 || ses.tries >= 3) {
      fb.innerHTML = `${i >= 0 ? `<div class="fb bad">${trapHtml(q.traps[i]) || 'לא נכון.'}</div>` : ''}${solution(q)}`;
      finish();
      return;
    }
    fb.innerHTML = ses.tries === 1
      ? `<div class="fb bad">${trapHtml(q.traps[i]) || 'לא נכון.'}<div class="small" style="margin-top:4px">נסו שוב.</div></div>`
      : `<div class="fb bad">${trapHtml(q.traps[i]) || 'לא נכון.'}</div><div class="fb hint"><b>רמז:</b> ${q.hint || ''}</div>`;
    $('.actions').innerHTML = `<button class="btn sec" id="show">הראו לי את הפתרון</button>`;
    $('#show').onclick = () => answer(ses, -1);
  }
  function summary(ses) {
    const n = ses.log.length;
    if (!n) { ses.back(); return; }
    sfx('done');
    const secs = ses.log.reduce((a, x) => a + x.secs, 0), traps = {};
    ses.log.forEach(x => { if (x.trap) traps[x.trap] = (traps[x.trap] || 0) + 1; });
    const tl = Object.entries(traps).sort((a, b) => b[1] - a[1]);
    screen('סיכום', `<div class="card hero"><div class="count">${ses.right} / ${n}</div><div class="muted">נכונות בניסיון הראשון · ${Math.round(secs / n)} שניות לשאלה בממוצע</div></div>
      ${tl.length ? `<div class="card"><h3>המלכודות שתפסו אתכם הפעם</h3>${tl.map(([k, c]) => `<div class="row" style="padding:4px 0"><span class="grow">🪤 ${TRAPS[k] || k}</span><span class="pill bad">${c}</span></div>`).join('')}</div>` : ''}
      <div class="card small muted">שאלות שטעיתם בהן נשמרו במחברת הטעויות ויחזרו אליכם מחר.</div>
      <div class="btns"><button class="btn" id="again">עוד סבב</button><button class="btn sec" id="done">סיום</button></div>`, { back: ses.back });
    $('#again').onclick = () => startPractice(ses.cfg, ses.back);
    $('#done').onclick = ses.back;
    setTimeout(MOTIV.flush, 500);
  }

  /* ---------- formula sheet (our wording) ---------- */
  function formula(back) {
    screen('דף נוסחאות', formulaHtml(), { back });
  }
  const formulaHtml = () => `<div class="card formula small">
    <p class="muted">ריכוז שלנו של העובדות והנוסחאות שכדאי להכיר. בבחינה עצמה מודפס דף דומה בתחילת כל פרק כמותי.</p>
    <h4>הערות כלליות</h4><ul><li>שרטוט אינו בהכרח לפי קנה מידה; אל תמדדו בעין.</li><li>${U.m('√a')} הוא תמיד השורש החיובי (a ≥ 0).</li><li>0 הוא מספר זוגי, ואינו חיובי ואינו שלילי. 1 אינו מספר ראשוני.</li><li>קו שנראה ישר – ישר.</li></ul>
    <h4>אחוזים וחזקות</h4><ul><li>${U.m('p% מתוך x = x · p/100')}</li><li>${U.m('aⁿ · aᵐ = aⁿ⁺ᵐ')} · ${U.m('aⁿ : aᵐ = aⁿ⁻ᵐ')} · ${U.m('(aⁿ)ᵐ = aⁿᵐ')} · ${U.m('a⁰ = 1')} · ${U.m('a⁻ⁿ = 1/aⁿ')}</li><li>${U.m('ⁿ√a = a^(1/n)')}</li></ul>
    <h4>כפל מקוצר</h4><ul><li>${U.m('(a ± b)² = a² ± 2ab + b²')}</li><li>${U.m('(a + b)(a − b) = a² − b²')}</li></ul>
    <h4>תנועה, הספק, צירופים</h4><ul><li>דרך = מהירות × זמן · עבודה = הספק × זמן</li><li>${U.m('n! = 1 · 2 · … · n')}; סידורים של n עצמים: ${U.m('n!')}</li><li>הסתברות = מקרים רצויים / כל המקרים (שווי סיכוי)</li></ul>
    <h4>משולשים</h4><ul><li>שטח = בסיס × גובה : 2 · סכום הזוויות 180°</li><li>פיתגורס: ${U.m('a² + b² = c²')}</li><li>30°-60°-90°: ${U.m('1 : √3 : 2')} · 45°-45°-90°: ${U.m('1 : 1 : √2')}</li><li>ישר המקביל לצלע יוצר משולש דומה: היחסים בין הצלעות נשמרים</li></ul>
    <h4>מרובעים ומצולעים</h4><ul><li>מלבן: אורך × רוחב · טרפז: ${U.m('(a + b) · h / 2')} · ריבוע לפי אלכסון: ${U.m('d² / 2')}</li><li>סכום הזוויות במצולע: ${U.m('(n − 2) · 180°')}</li></ul>
    <h4>מעגל</h4><ul><li>היקף ${U.m('2πr')} · שטח ${U.m('πr²')}</li><li>גזרה/קשת בזווית α: ${U.m('α/360')} מהשטח/מההיקף</li></ul>
    <h4>גופים</h4><ul><li>תיבה: ${U.m('a · b · c')}; שטח פנים ${U.m('2(ab + bc + ac)')}; אלכסון ${U.m('√(a² + b² + c²)')}</li><li>גליל: ${U.m('πr²h')}; מעטפת ${U.m('2πrh')}</li><li>חרוט ופירמידה: שטח הבסיס × גובה : 3</li></ul>
    <h4>מערכת צירים</h4><ul><li>מרחק: ${U.m('√((x₁ − x₂)² + (y₁ − y₂)²)')} · אמצע: ממוצע השיעורים · שיפוע: ${U.m('(y₂ − y₁)/(x₂ − x₁)')}</li></ul></div>`;

  /* ---------- more ---------- */
  function moreHub() {
    tab = 'more';
    const full = ACCESS.unlocked();
    screen('עוד', `
      <button class="li" data-m="full"><div class="ic" style="background:var(--accentSoft);color:var(--accent)">★</div><div class="grow"><div class="t">${full ? 'הגרסה המלאה פתוחה' : 'הגרסה המלאה'}</div><div class="s">${full ? 'תודה! הכול פתוח, כולל כל מה שיתווסף' : 'רכישה חד-פעמית, בלי מנוי'}</div></div></button>
      <button class="li" data-m="motiv"><div class="ic">🏅</div><div class="grow"><div class="t">הישגים ויעד יומי</div><div class="s">${Object.keys(MOTIV.st().badges).length}/${MOTIV.BADGES.length} תגים · רמה ${MOTIV.level().n}</div></div></button>
      ${hasPsy() ? `<button class="li" data-m="official"><div class="ic">📄</div><div class="grow"><div class="t">רישום מבחן תרגול רשמי</div><div class="s">ציון שקיבלתם במבחן תרגול של המרכז הארצי (PDF) – לפי הטבלה שלו</div></div></button>` : ''}
      ${hasAmir() ? `<button class="li" data-m="amirOff"><div class="ic">📄</div><div class="grow"><div class="t">ציון אמירנט רשמי</div><div class="s">רשמו ציון אמיתי כדי לראות אותו ליד ההערכה</div></div></button>` : ''}
      <button class="li" data-m="formula"><div class="ic">ƒ</div><div class="grow"><div class="t">דף נוסחאות</div></div></button>
      <button class="li" data-m="about"><div class="ic">ℹ</div><div class="grow"><div class="t">על הבחינה החדשה</div><div class="s">מה השתנה בדצמבר 2026, ואיך נראה יום הבחינה</div></div></button>
      <button class="li" data-m="settings"><div class="ic">⚙</div><div class="grow"><div class="t">הגדרות</div></div></button>
      <button class="li" data-m="privacy"><div class="ic">🔒</div><div class="grow"><div class="t">פרטיות</div><div class="s">לא נאסף שום מידע</div></div></button>
      <p class="small muted" style="text-align:center">גרסה ${VERSION} · mivchonan.app@gmail.com<br>אינה קשורה למרכז הארצי לבחינות ולהערכה. כל השאלות מקוריות.</p>`, { tabs: true });
    $('#app').onclick = e => {
      const b = e.target.closest('[data-m]'); if (!b) return;
      ({ full: () => fullVersion(moreHub), official: () => MORE.official(moreHub), motiv: () => MOTIV.screen(moreHub), amirOff: () => AMIR.official(moreHub), formula: () => formula(moreHub), about: () => about(moreHub), settings: () => settings(moreHub), privacy: () => { location.href = 'privacy.html'; } })[b.dataset.m]();
    };
  }
  function about(back) {
    screen('על הבחינה החדשה', `<div class="card"><h3>מה השתנה</h3><p>מהמועד של דצמבר 2026 הבחינה הפסיכומטרית <b>דו-תחומית</b>: חשיבה מילולית וחשיבה כמותית. האנגלית נבחנת רק במבחן <b>אמירנט</b> הנפרד (ממוחשב, ונרשמים אליו בנפרד).</p></div>
      <div class="card"><h3>מבנה הבחינה</h3><ul class="steps"><li>מטלת כתיבה – 30 דקות, תמיד ראשונה (25% מהציון המילולי).</li><li>2 פרקי חשיבה מילולית – 23 שאלות, 20 דקות כל אחד.</li><li>2 פרקי חשיבה כמותית – 20 שאלות, 20 דקות כל אחד; בתחילת כל פרק דף נוסחאות.</li><li>פרק ניסיוני אחד (מילולי או כמותי) שאינו נחשב לציון – ואי אפשר לדעת איזה.</li><li>כשעתיים וחצי ללא הפסקה. הבחינה בכתב, על טופס תשובות; אסור לחזור לפרק שהסתיים.</li></ul></div>
      <div class="card"><h3>ציונים</h3><p>כל תחום מקבל ציון 50–150, והציון הכללי 200–800 (מילולי וכמותי במשקל שווה). אין הורדה על תשובה שגויה – תמיד כדאי לסמן תשובה.</p>
      <p class="small muted">האפליקציה לא מציגה ״ציון משוער״ 200–800: ההמרה של המרכז הארצי מכוילת לכל מבחן בנפרד, והשאלות שלנו לא כוילו כך. במקום זה תקבלו את התוצאות ביחידות של הבחינה (כמה נכונות מתוך 23 או 20), ואפשר לרשום ציונים ממבחני התרגול הרשמיים.</p></div>
      <div class="card"><h3>אמירנט (אנגלית)</h3><ul class="steps"><li>מבחן ממוחשב ומסתגל: 6 פרקים שנספרים בציון – 23 שאלות ב-39 דקות (השלמת משפטים, קטע קריאה אחד עם 5 שאלות, ניסוח מחדש), ועוד פרק או שניים ניסיוניים ששווים עד 2 נקודות.</li><li>הפרק הראשון בקושי בינוני, והקושי של כל פרק אחריו נקבע לפי התשובות עד אז. שאלה בלי תשובה נחשבת טעות; אין הורדה על ניחוש.</li><li>ציון 50–150. המוסדות מחלקים לרמות: 50 טרום בסיסי א, 70 טרום בסיסי ב, 85 בסיסי, 100 מתקדמים א, 120 מתקדמים ב, 134 פטור.</li><li>השמיעה והכתיבה ייכנסו לציון בהדרגה החל מ-2027; עדיין לא פורסמו מועד ומבנה.</li></ul>
      <p class="small muted">באמירנט האפליקציה כן מציגה טווח משוער: כל שאלה באנגלית נכתבה לרמת קושי מסוימת, והחישוב (מודל IRT) מעריך את הרמה מהתשובות. השאלות לא כוילו מול נבחנים אמיתיים, ולכן מוצגים טווח ורמה ולא ציון מדויק. גם במבחן האמיתי, 23 שאלות הן מדגם קטן.</p></div>
      <div class="card small muted">מקור: אתר המרכז הארצי לבחינות ולהערכה (nite.org.il), דצמבר 2026. כדאי לבדוק שם עדכונים לפני הבחינה.</div>`, { back });
  }
  function settings(back) {
    const s = S.settings;
    screen('הגדרות', `<div class="card"><h3>המסלול שלי</h3><div class="seg" id="track">${TRACKS.map(([k, t]) => `<button data-k="${k}" class="${S.track === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      <p class="small muted" style="margin:8px 0 0">קובע מה מופיע במסך הבית ובתוכנית היומית. ההתקדמות נשמרת בכל מקרה.</p></div>
      <div class="card ${hasPsy() ? '' : 'hide'}"><h3>מועד הבחינה הפסיכומטרית</h3><div class="opts" id="dates">${DATES.map(([d, t]) => `<button class="opt${S.examDate === d ? ' sel' : ''}" data-d="${d}"><span class="o">${t}</span></button>`).join('')}</div></div>
      <div class="card"><h3>תצוגה</h3><div class="seg" id="theme">${[['auto', 'לפי המכשיר'], ['light', 'בהיר'], ['dark', 'כהה']].map(([k, t]) => `<button data-k="${k}" class="${s.theme === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      <div class="row" style="margin-top:12px"><span class="grow">גודל טקסט</span><div class="seg" id="fs" style="width:180px">${[[15, 'א'], [17, 'א'], [19, 'א']].map(([k, t], i) => `<button data-k="${k}" class="${s.fs === k ? 'on' : ''}" style="font-size:${13 + i * 3}px">${t}</button>`).join('')}</div></div></div>
      <div class="card"><label class="chk"><input type="checkbox" id="pace" ${s.pace ? 'checked' : ''}><span>מד קצב בתרגול (הזמן הממוצע לשאלה בבחינה)</span></label>
      <label class="chk" style="border:0"><input type="checkbox" id="sound" ${s.sound ? 'checked' : ''}><span>צלילים</span></label></div>
      <div class="card"><button class="btn sec wide" id="reset">איפוס ההתקדמות</button></div>`, { back });
    $('#dates').onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; S.examDate = b.dataset.d; save(); settings(back); };
    $('#track').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; S.track = b.dataset.k; save(); settings(back); };
    $('#theme').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; s.theme = b.dataset.k; save(); applyTheme(); settings(back); };
    $('#fs').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; s.fs = +b.dataset.k; save(); applyTheme(); settings(back); };
    $('#pace').onchange = e => { s.pace = e.target.checked; save(); };
    $('#sound').onchange = e => { s.sound = e.target.checked; save(); };
    $('#reset').onclick = () => {
      const d = ov(`<h2>לאפס את כל ההתקדמות?</h2><p class="muted">כל הנתונים במכשיר יימחקו (הרכישה נשמרת ב-App Store ותחזור). אי אפשר לבטל.</p><div class="btns"><button class="btn" style="background:var(--bad)" id="y">איפוס</button><button class="btn sec" data-close>ביטול</button></div>`);
      d.querySelector('#y').onclick = () => { S = fresh(); S.onboarded = true; save(); closeOv(); toast('ההתקדמות אופסה'); home(); };
    };
  }
  let fullBack = null;   // where the full-version screen goes back to, so a purchase that completes while it is open can redraw it
  function fullVersion(back) {
    fullBack = back;
    const full = ACCESS.unlocked(), price = ACCESS.price;
    screen('הגרסה המלאה', `<div class="card hero"><h2 style="font-size:1.3em">${full ? 'הכול פתוח ✓' : 'רכישה אחת. בלי מנוי.'}</h2><p class="muted">${full ? 'תודה שתמכתם. כל מה שיתווסף בעתיד כלול.' : 'משלמים פעם אחת ומקבלים הכול – לכל המועדים של 2027 ואחריהם, גם לפסיכומטרי וגם לאמירנט.'}</p></div>
      <div class="card"><h3>בחינם (בלי הגבלה יומית)</h3><ul class="steps"><li>כל סוגי השאלות ברמה 1</li><li>סימולציה מלאה מס׳ 1 וספרינט אחד בכל תחום</li><li>דף נוסחאות, תוכנית לימוד, מחברת טעויות, ״המלכודות שלי״</li><li>אמירנט: מבחן מיקום, הערכת רמה, סימולציית אמירנט 1, 4 שיעורי שיטה</li><li>60 המילים הראשונות בכל רשימת אוצר מילים · 3 נושאי כתיבה</li></ul></div>
      <div class="card"><h3>בגרסה המלאה</h3><ul class="steps"><li>רמות 2–3 בכל סוגי השאלות – שאלות כמותיות בלי סוף, בכל הרמות</li><li>כל הסימולציות המלאות והספרינטים</li><li>אמירנט: כל 10 הסימולציות המסתגלות, כל שיעורי השיטה, כל רשימות המילים, דקדוק בהקשר וכתיבה קצרה באנגלית</li><li>כל אוצר המילים (עברית ואנגלית), כל נושאי הכתיבה וחיבורי הדוגמה</li><li>כל מה שיתווסף בהמשך</li></ul></div>
      ${full ? '' : `<button class="btn wide" id="buy">לרכישה${price ? ` · ${esc(price)}` : ''}</button><p class="small muted" id="msg" style="text-align:center">${ACCESS.message()}</p>`}
      <button class="btn ghost wide" id="restore">שחזור רכישה</button>
      <p class="small muted" style="text-align:center">הרכישה מתבצעת דרך App Store. האפליקציה לא אוספת מידע ולא מציגה פרסומות.</p>`, { back });
    const upd = () => fullVersion(back);
    $('#buy') && ($('#buy').onclick = () => { ACCESS.buy(upd); $('#msg').textContent = 'פותחים את App Store…'; });
    $('#restore').onclick = () => { ACCESS.restore(); toast('בודקים רכישות קודמות…'); };
  }
  /** Shown when a locked item is tapped: what it is, where to get it — no pressure. */
  function locked(what, back) {
    const d = ov(`<h2>${what} – בגרסה המלאה</h2><p class="muted">בחינם יש לכם את רמה 1 בכל הסוגים, סימולציה מלאה אחת וספרינט בכל תחום. הגרסה המלאה היא רכישה אחת, בלי מנוי.</p><div class="btns"><button class="btn" id="y">פרטים</button><button class="btn sec" data-close>לא עכשיו</button></div>`);
    d.querySelector('#y').onclick = () => { closeOv(); fullVersion(back); };
  }
  ACCESS.onChange(now => { if (now) toast('הגרסה המלאה נפתחה – תודה!'); if (document.getElementById('restore') && fullBack) fullVersion(fullBack); });

  function start() {
    applyTheme();
    if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
    const demo = (location.hash.match(/demo=(\w+)/) || [])[1];
    if (demo && window.DEMO) { DEMO.run(demo); return; }
    if (!S.onboarded) onboarding(); else { MOTIV.settle(); home(); }
  }
  return {
    $, get S() { return S; }, setState: x => { S = Object.assign(fresh(), x); }, save, screen, ov, closeOv, toast, sfx, buzz, go, home, practiceHub, startPractice, qHtml, solution, trapHtml, record, addMistake, today, dayOf,
    formula, formulaHtml, fullVersion, locked, timers: { push: t => timers.push(t) }, clearTimers, NUMS, VERSION, fmtDate, tstat, bump, start,
    get tab() { return tab; }, set tab(v) { tab = v; },
  };
})();
