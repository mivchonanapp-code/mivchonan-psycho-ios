'use strict';
/* The AMIRNET track: a hub with the goal and a band estimate, an adaptive placement test, full adaptive simulations
   (section by section, the next section's difficulty follows the answers so far, free movement inside a section),
   lessons, vocabulary decks and a log of official results. Every English answer anywhere in the app feeds the live estimate. */
const AMIR = (() => {
  const { esc, shuffle, pick } = U;
  const $ = s => document.querySelector(s);
  const S = () => A.S;
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`;
  const GOALS = [[85, 'בסיסי', 'סף הקבלה לרוב התוכניות'], [100, 'מתקדמים א', ''], [120, 'מתקדמים ב', 'נדרש בחלק מהתוכניות'], [134, 'פטור', 'בלי קורסי אנגלית בתואר']];

  /* The six scored sections of AMIRNET in NITE's order (23 questions, 39 minutes; research/04_amirnet.md §1.1). The 1–2
     experimental sections (worth at most 2 points) are not reproduced. */
  const SC4 = ['en_sc', 'en_sc', 'en_sc', 'en_sc'], RS3 = ['en_rs', 'en_rs', 'en_rs'];
  const SIM = {
    sections: [{ slots: SC4, secs: 240 }, { slots: SC4, secs: 240 }, { slots: ['en_rc'], secs: 900 }, { slots: RS3, secs: 360 }, { slots: RS3, secs: 360 }, { slots: SC4, secs: 240 }],
    count: 10,
  };
  const st = () => {
    const a = S().amir = S().amir || {};
    a.log = a.log || []; a.place = a.place || []; a.sims = a.sims || []; a.official = a.official || [];
    return a;
  };
  const rng = e => (e.lo === e.hi ? `${e.lo}` : `${e.lo}–${e.hi}`);
  const dOf = it => it.d || ({ 1: 1.5, 2: 3, 3: 4.5 })[it.lvl || 2];
  const B = () => window.BANK || {};

  /* ---------- the live estimate ---------- */
  /** Called for every first answer to an English question (practice, notebook, placement, simulation). */
  function log(q, ok, src = 'p') {
    const a = st(); a.log.push({ d: +(q.d || 3).toFixed(2), ok: ok ? 1 : 0, day: A.today(), t: q.type, s: src });
    if (a.log.length > 500) a.log.shift();
  }
  /** Estimate from the latest 120 answers; null below 12 answers (too few to say anything). */
  function live() {
    const L = st().log.slice(-120);
    if (L.length < 12) return null;
    return BAND.estimate(L);
  }
  function bestEst() { return live() || (st().place.length ? st().place[st().place.length - 1].est : null); }

  /* ---------- hub ---------- */
  function hub(back = () => A.go('practice')) {
    const a = st(), est = bestEst(), goal = a.goal;
    const typeStats = ['en_sc', 'en_rs', 'en_rc'].map(t => {
      const L = a.log.filter(x => x.t === t).slice(-60), e = L.length >= 8 ? BAND.estimate(L) : null;
      return { t, n: L.length, e, acc: L.length ? Math.round(100 * L.filter(x => x.ok).length / L.length) : null };
    });
    const lessonsDone = LESSONS.L.filter(l => LESSONS.done(l.id)).length;
    const vocab = (() => { const W = B().enVocab || [], v = S().vocab.en; return { learned: W.filter(x => (v[x.w]?.b || 0) >= 3).length, n: W.length, due: Object.values(v).filter(x => x.due <= A.today()).length }; })();
    const head = !goal ? `<h2 style="font-size:1.2em">מה היעד שלכם באמירנט?</h2><p class="muted small">היעד קובע איזה אוצר מילים ואיזו רמת שאלות נתרגל.</p><button class="btn sec" id="goal" style="margin-top:6px;background:#fff">בחירת יעד</button>`
      : est ? `<div class="muted small">ההערכה שלכם כרגע</div><div class="bandname">${est.band[1]}</div>
          <div class="row" style="gap:8px;flex-wrap:wrap"><span class="small muted grow">בערך ${rng(est)} · לפי ${est.n} תשובות</span><button class="pill" id="goal" style="background:rgba(255,255,255,.18);color:#fff">🎯 יעד: ${GOALS.find(g => g[0] === goal)?.[1] || goal}</button></div>
          ${BAND.gauge(est, goal)}<div class="small muted">${est.score >= goal ? 'אתם ברמת היעד. עכשיו מייצבים: סימולציות ושאלות ברמה 3.' : `חסרות בערך ${goal - est.score} נקודות ליעד.`}</div>`
        : `<div class="row"><div class="grow"><div class="muted small">היעד: ${GOALS.find(g => g[0] === goal)?.[1] || ''} (${goal}+)</div><h2 style="font-size:1.2em;margin-top:4px">איפה אתם עומדים?</h2></div><button class="pill" id="goal" style="background:rgba(255,255,255,.18);color:#fff">שינוי</button></div>
          ${BAND.gauge(null, goal)}<button class="btn" id="place" style="background:#fff;color:var(--brand);margin-top:4px">מבחן מיקום · 15 דקות</button>`;
    const skillRow = s => `<div class="skill"><div class="ic" style="width:36px;height:36px;border-radius:10px;background:var(--brandSoft);color:var(--brand);display:grid;place-items:center;font-weight:800">${QG.T[s.t].icon}</div>
      <div class="grow"><div><b>${QG.T[s.t].he}</b> <span class="small muted" dir="ltr">${QG.T[s.t].name}</span></div>
      <div class="small muted">${s.n ? `${s.acc}% נכון ב-${s.n} האחרונות${s.e ? ` · ברמת ${s.e.band[1]}` : ''}` : 'עוד לא תרגלתם'}</div></div><button class="btn sec" data-pr="${s.t}" style="min-height:40px;padding:0 14px">תרגול</button></div>`;
    const left = a.date ? A.dayOf(a.date) - A.today() : null;
    const M = mission();
    A.screen('אמירנט', `<div class="card hero">${head}</div>
      <button class="li" id="date"><div class="ic">📅</div><div class="grow"><div class="t">${left == null ? 'מתי המבחן שלכם?' : left < 0 ? 'מועד המבחן עבר – לבחור חדש?' : left === 0 ? 'המבחן היום. בהצלחה!' : `עוד ${left} ימים לאמירנט`}</div><div class="s">${left == null ? 'עם תאריך – התוכנית מתחלקת לפי הזמן שנשאר' : `${A.fmtDate(a.date)} · ${phase(left)}`}</div></div><div class="end">›</div></button>
      <div class="sec-title">המשימה של היום <span class="small muted">${M.filter(m => m.ok).length}/${M.length}</span></div>
      <div class="mission">${M.map(m => `<button class="li" data-ms="${m.go}"><div class="ic" style="${m.ok ? 'background:var(--okSoft);color:var(--ok)' : ''}">${m.ok ? '✓' : '○'}</div><div class="grow"><div class="t">${m.t}</div><div class="s">${m.s}</div></div></button>`).join('')}</div>
      ${est ? `<button class="li" id="place"><div class="ic">🧭</div><div class="grow"><div class="t">מבחן מיקום חוזר</div><div class="s">15 דקות, מסתגל · ${a.place.length ? `האחרון: ${a.place[a.place.length - 1].est.band[1]}` : ''}</div></div><div class="end">›</div></button>` : ''}
      <div class="sec-title">המיומנויות</div><div class="card">${typeStats.map(skillRow).join('')}</div>
      <div class="sec-title">השיטה – שיעורים קצרים</div>
      <button class="li" id="lessons"><div class="ic">🧠</div><div class="grow"><div class="t">שיעורי שיטה</div><div class="s">${lessonsDone}/${LESSONS.L.length} הושלמו · איך פותרים כל סוג שאלה</div></div><div class="end">›</div></button>
      <div class="sec-title">אוצר מילים</div>
      <button class="li" id="vocab"><div class="ic">Ab</div><div class="grow"><div class="t">מילים לאמירנט</div><div class="s">${vocab.learned}/${vocab.n} נלמדו · ${vocab.due} לחזרה היום · ${(S().myWords || []).length} מילים שלי</div></div><div class="end">›</div></button>
      ${(B().enGrammar || []).length || (B().enWriting || []).length ? `<div class="sec-title">החלקים החדשים (2027)</div>
      <button class="li" id="exp"><div class="ic">🆕</div><div class="grow"><div class="t">דקדוק בהקשר וכתיבה קצרה</div><div class="s">חלקים ״ניסיוניים״ שייכנסו לציון בהדרגה מ-2027</div></div><div class="end">›</div></button>` : ''}
      <div class="sec-title">מבחנים</div>
      <button class="li" id="sims"><div class="ic">⏱</div><div class="grow"><div class="t">סימולציות אמירנט</div><div class="s">${SIM.count} מבחנים מלאים ומסתגלים · ${a.sims.length ? `האחרון: ${a.sims[a.sims.length - 1].est.band[1]}` : 'עוד לא עשיתם'}</div></div><div class="end">›</div></button>
      <button class="li" id="off"><div class="ic">📄</div><div class="grow"><div class="t">ציון אמירנט רשמי</div><div class="s">רשמו ציון אמיתי כדי לראות אותו ליד ההערכה</div></div><div class="end">›</div></button>
      <div class="card small muted">ההערכה מבוססת על רמת הקושי של השאלות באפליקציה, שנכתבו לפי טווחי הציונים של אמירנט אך לא כוילו מול נבחנים אמיתיים. היא כלי למעקב אחרי התקדמות – לא תחזית רשמית.</div>`, { back });
    const me = () => hub(back);
    $('#goal') && ($('#goal').onclick = () => pickGoal(me));
    $('#place') && ($('#place').onclick = () => placeIntro(me));
    $('#lessons').onclick = () => lessons(me);
    $('#vocab').onclick = () => MORE.vocabDecks(me);
    $('#sims').onclick = () => simHub(me);
    $('#off').onclick = () => official(me);
    $('#exp') && ($('#exp').onclick = () => expHub(me));
    $('#date').onclick = () => pickDate(me);
    $('#app').addEventListener('click', e => {
      const b = e.target.closest('[data-pr]'); if (b) { A.startPractice({ mode: 'type', type: b.dataset.pr }, me); return; }
      const m = e.target.closest('[data-ms]'); if (!m) return;
      const g = m.dataset.ms;
      if (g === 'place') placeIntro(me);
      else if (g === 'q') A.startPractice({ mode: 'smart', sec: 'english' }, me);
      else if (g === 'w') MORE.vocabDecks(me);
      else if (g.startsWith('l:')) LESSONS.play(g.slice(2), me);
      else if (g === 'sim') simHub(me);
      else if (g === 'nb') A.startPractice({ mode: 'notebook' }, me);
    });
  }
  /** What the days left mean for the plan (retakes are 35 days apart, so a short runway is common). */
  const phase = left => left > 42 ? 'בונים בסיס: מילים ושיעורי שיטה, סימולציה כל שבועיים' : left > 14 ? 'שלב האימון: סימולציה כל שבוע ותרגול הסוג החלש' : left > 3 ? 'ישורת אחרונה: שתי סימולציות בשבוע וחזרה על הטעויות' : 'לפני המבחן: חזרה קלה, שינה טובה, בלי חומר חדש';
  /** Today's checklist for the AMIRNET track: placement first, then questions, words, a lesson, and a weekly simulation. */
  function mission() {
    const a = st(), d = A.today(), out = [];
    const left = a.date ? A.dayOf(a.date) - A.today() : 99;
    if (!a.place.length) out.push({ t: 'מבחן מיקום', s: '15 דקות – כדי שהתרגול יתאים לרמה שלכם', ok: false, go: 'place' });
    const enToday = a.log.filter(x => x.day === d && x.s !== 'sim').length, qn = S().track === 'both' ? 10 : 25;
    out.push({ t: `${qn} שאלות אנגלית`, s: `${Math.min(enToday, qn)}/${qn} היום · בלי לחץ זמן: לומדים טוב יותר כשלא ממהרים`, ok: enToday >= qn, go: 'q' });
    const cards = (S().vocabDays || {})[d] || 0;
    out.push({ t: '20 כרטיסיות מילים', s: `${Math.min(cards, 20)}/20 היום · המילים הן יותר ממחצית המבחן`, ok: cards >= 20, go: 'w' });
    const nextL = LESSONS.L.find(l => !LESSONS.done(l.id) && LESSONS.free(l)), lessonToday = Object.values(S().lessons || {}).includes(d);
    if (nextL || lessonToday) out.push({ t: lessonToday ? 'שיעור שיטה' : `שיעור: ${nextL.title}`, s: lessonToday ? 'הושלם היום' : '3–4 דקות', ok: lessonToday, go: nextL ? `l:${nextL.id}` : 'q' });
    const lastSim = a.sims.length ? a.sims[a.sims.length - 1].day : -99, every = left <= 14 ? 3 : left <= 42 ? 7 : 14;
    if (a.place.length && left > 2 && d - lastSim >= every) out.push({ t: 'סימולציה מלאה', s: `39 דקות בתנאי מבחן · ${left <= 14 ? 'שתיים בשבוע עד המבחן' : left <= 42 ? 'אחת בשבוע' : 'אחת לשבועיים'}`, ok: false, go: 'sim' });
    else if (a.sims.length && lastSim === d) out.push({ t: 'סימולציה מלאה', s: 'הושלמה היום', ok: true, go: 'sim' });
    const due = S().notebook.filter(x => x.due <= d && x.q.sec === 'english').length;
    if (due) out.push({ t: `${due} שאלות לחזרה`, s: 'שאלות באנגלית שטעיתם בהן – חוזרות אחרי יום, 3 ימים ושבוע', ok: false, go: 'nb' });
    return out;
  }
  function pickDate(back) {
    const a = st(), iso = n => new Date((A.today() + n) * 864e5).toISOString().slice(0, 10);
    const d = A.ov(`<h2>מתי המבחן?</h2><p class="small muted">אפשר לגשת שוב לאמירנט אחרי 35 ימים.</p>
      <input type="date" id="dt" class="inp" value="${a.date || ''}" min="${iso(0)}">
      <div class="btns"><button class="btn" id="ok">שמירה</button><button class="btn sec" id="r35">מועד חוזר – עוד 35 יום</button></div>
      ${a.date ? '<button class="btn ghost wide" id="clr" style="margin-top:8px">בלי תאריך</button>' : ''}`);
    d.querySelector('#ok').onclick = () => { const v = d.querySelector('#dt').value; if (!v) { A.toast('בחרו תאריך'); return; } a.date = v; A.save(); A.closeOv(); back(); };
    d.querySelector('#r35').onclick = () => { a.date = iso(35); A.save(); A.closeOv(); back(); };
    d.querySelector('#clr') && (d.querySelector('#clr').onclick = () => { a.date = null; A.save(); A.closeOv(); back(); });
  }
  function pickGoal(back) {
    const a = st();
    const d = A.ov(`<h2>היעד באמירנט</h2><p class="small muted">בדקו באתר של המוסד שלכם איזו רמה נדרשת בתוכנית שלכם.</p><div class="opts" id="gl">${GOALS.map(([g, n, s]) => `<button class="opt${a.goal === g ? ' sel' : ''}" data-g="${g}"><span class="o"><b>${n}</b> · ${g} ומעלה${s ? `<span class="why">${s}</span>` : ''}</span></button>`).join('')}</div>`);
    d.querySelector('#gl').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; a.goal = +b.dataset.g; A.save(); A.closeOv(); back(); };
  }
  function lessons(back) {
    const by = t => LESSONS.L.filter(l => l.type === t);
    const row = l => `<button class="li" data-l="${l.id}"><div class="ic">${LESSONS.done(l.id) ? '✓' : l.icon}</div><div class="grow"><div class="t">${l.title}</div><div class="s">${l.sub}</div></div><div class="end">${LESSONS.free(l) ? '›' : '<span class="lock">מלאה</span>'}</div></button>`;
    A.screen('שיעורי שיטה', `<div class="card small">כל שיעור לוקח 3–4 דקות: הכלל, דוגמה, ושתיים-שלוש שאלות לתרגול. אחר כך – תרגול רגיל על אותו סוג.</div>
      <div class="sec-title">השלמת משפטים</div>${by('en_sc').map(row).join('')}
      <div class="sec-title">ניסוח מחדש</div>${by('en_rs').map(row).join('')}
      <div class="sec-title">הבנת הנקרא</div>${by('en_rc').map(row).join('')}
      <div class="sec-title">יום המבחן</div>${by('test').map(row).join('')}`, { back });
    $('#app').onclick = e => { const b = e.target.closest('[data-l]'); if (b) LESSONS.play(b.dataset.l, () => lessons(back)); };
  }

  /* ---------- item pools ---------- */
  const bank = t => (t === 'en_sc' ? B().enSentences : t === 'en_rs' ? B().enRestate : B().enReading) || [];
  /** An unused bank item of type t whose difficulty is closest to target d (random among the closest few). */
  function nearest(t, d, used) {
    const pool = bank(t).filter(x => !used.has(x.id));
    if (!pool.length) return null;
    const seen = S().seen;
    const scored = pool.map(x => [Math.abs(dOf(x) - d) + (seen[x.id] ? 0.6 : 0) + Math.random() * 0.3, x]).sort((a, b) => a[0] - b[0]);
    return scored[0][1];
  }
  /** A passage of the wanted length near difficulty d. */
  function nearestPassage(len, d, used) {
    const P = bank('en_rc').filter(p => !used.has(p.id));
    const fit = P.filter(p => (p.len || (p.qs.length <= 3 ? 'short' : 'long')) === len);
    const pool = fit.length ? fit : P;
    if (!pool.length) return null;
    const seen = S().seen, five = len === 'long' ? p => (p.qs.length === 5 ? 0 : 1) : () => 0;
    return pool.map(p => [Math.abs(dOf(p) - d) + five(p) + (p.qs.some(q => seen[q.id]) ? 0.8 : 0) + Math.random() * 0.3, p]).sort((a, b) => a[0] - b[0])[0][1];
  }
  const qFromPassage = p => p.qs.map(x => Object.assign(QG.fromBank('en_rc', Object.assign({ d: x.d || p.d || dOf(p) }, x), p.id), { passageHtml: QG.passageHtml(p, true), d: x.d || dOf(p) }));

  /* ---------- placement test (adaptive, question by question) ---------- */
  const PLACE = ['en_sc', 'en_rs', 'en_sc', 'en_rs', 'en_sc', 'en_sc', 'en_rs', 'rc', 'en_sc', 'en_rs', 'en_sc', 'en_rs', 'en_sc', 'en_rs'];
  function placeIntro(back) {
    A.screen('מבחן מיקום', `<div class="card hero"><div style="font-size:40px">🧭</div><h2>איפה אתם עומדים באנגלית?</h2><p class="muted">כ-15 דקות, כ-17 שאלות. הקושי משתנה אחרי כל תשובה – כמו במבחן מסתגל – ובסוף תקבלו הערכה של רמת אמירנט, ומה הכי כדאי לתרגל.</p></div>
      <div class="card"><ul class="steps"><li>אין משוב באמצע: ענו כמו במבחן.</li><li>לא יודעים? מנחשים – אין הורדה על טעות.</li><li>שאלות קשות הן סימן טוב.</li><li>אין שעון, אבל שימו לב לקצב: בערך דקה לשאלה.</li></ul></div>
      <button class="btn wide" id="go">התחלה</button>`, { back });
    $('#go').onclick = () => place({ i: 0, ans: [], used: new Set(), queue: [], t0: Date.now() }, back);
  }
  function place(ps, back) {
    if (!ps.queue.length) {
      if (ps.i >= PLACE.length) { placeDone(ps, back); return; }
      const e = BAND.estimate(ps.ans) || { th: 0 }, d = BAND.target(e.th), slot = PLACE[ps.i++];
      if (slot === 'rc') { const p = nearestPassage('short', d, ps.used) || nearestPassage('long', d, ps.used); if (p) { ps.used.add(p.id); ps.queue = qFromPassage(p).slice(0, 3); } }
      else { const it = nearest(slot, d, ps.used); if (it) { ps.used.add(it.id); ps.queue = [Object.assign(QG.fromBank(slot, it), { d: dOf(it) })]; } }
      if (!ps.queue.length) { place(ps, back); return; }
    }
    const q = ps.queue[0], n = ps.ans.length + 1, t0 = Date.now();
    A.screen(`מבחן מיקום · ${n}`, `<div class="qhead"><span class="pill">${QG.T[q.type].he}</span><span class="grow"></span></div>${A.qHtml(q)}`, { back: () => { const d = A.ov(`<h2>לצאת ממבחן המיקום?</h2><p class="muted">התשובות עד עכשיו לא יישמרו.</p><div class="btns"><button class="btn" id="y">יציאה</button><button class="btn sec" data-close>להמשיך</button></div>`); d.querySelector('#y').onclick = () => { A.closeOv(); back(); }; } });
    document.querySelector('.opts').onclick = e => {
      const o = e.target.closest('.opt'); if (!o) return;
      const ok = +o.dataset.i === q.answer;
      o.classList.add('sel'); A.sfx('tap');
      ps.ans.push({ d: q.d, ok, t: q.type, secs: Math.round((Date.now() - t0) / 1000), q });
      log(q, ok, 'place'); if (q.id) S().seen[q.id] = (S().seen[q.id] || 0) + 1; A.bump(); MOTIV.add(ok ? 'right' : 'wrong');
      ps.queue.shift();
      setTimeout(() => place(ps, back), 180);
    };
  }
  function placeDone(ps, back) {
    const est = BAND.estimate(ps.ans), a = st(), prev = a.place.length ? a.place[a.place.length - 1].est : null;
    const by = {}; ps.ans.forEach(x => { (by[x.t] = by[x.t] || [0, 0])[1]++; if (x.ok) by[x.t][0]++; });
    a.place.push({ day: A.today(), est: { score: est.score, lo: est.lo, hi: est.hi, band: est.band, th: est.th, n: est.n }, by });
    if (!a.goal) a.goal = est.score >= 120 ? 134 : est.score >= 100 ? 120 : 100;
    ps.ans.filter(x => !x.ok).forEach(x => A.addMistake(x.q));
    A.save(); MOTIV.add('place');
    if (prev && BAND.bandIdx(est.score) > BAND.bandIdx(prev.score)) MOTIV.award('band');
    const mins = Math.round((Date.now() - ps.t0) / 60000);
    resultScreen({ title: 'תוצאות מבחן המיקום', est, by, mins, back, kind: 'place' });
  }

  /** Shared result screen: the band, the range, what it means, and the next steps for this band. */
  function resultScreen({ title, est, by, mins, back, kind, extra = '' }) {
    const goal = st().goal, weakest = Object.entries(by).filter(([, [, n]]) => n >= 2).sort((x, y) => x[1][0] / x[1][1] - y[1][0] / y[1][1])[0];
    const deck = est.score < 100 ? 1 : est.score < 120 ? 2 : 3;
    const steps = [];
    if (weakest) { const l = LESSONS.L.find(x => x.type === weakest[0] && !LESSONS.done(x.id)); steps.push(`<b>${QG.T[weakest[0]].he}</b> הוא המקום שבו אתם מפסידים הכי הרבה (${weakest[1][0]}/${weakest[1][1]}).${l ? ` התחילו בשיעור ״${l.title}״.` : ''}`); }
    steps.push(`אוצר מילים: ${deck === 1 ? 'התחילו ברשימת המילים הבסיסיות – רוב הטעויות בטווח הזה הן מילים שלא מכירים.' : deck === 2 ? 'התמקדו במילים האקדמיות – הן לב המבחן בטווח הזה.' : 'עברו למילים המתקדמות: בטווח הזה ההבדל הוא מילים מדויקות ונדירות.'}`);
    steps.push(est.score >= goal ? 'אתם כבר ברמת היעד – עכשיו סימולציה מלאה כדי לוודא שזה מחזיק לאורך כל המבחן.' : 'סימולציה מלאה פעם בשבוע, ובשאר הימים תרגול של 15–20 דקות.');
    A.screen(title, `<div class="card hero"><div class="muted small">רמה משוערת</div><div class="bandname">${est.band[1]}</div>
      <div class="muted">בערך ${rng(est)} בסולם 50–150${mins >= 1 ? ` · ${mins} דקות` : ''}</div>${BAND.gauge(est, goal)}</div>
      ${extra}
      <div class="card"><h3>לפי סוג שאלה</h3>${Object.entries(by).map(([t, [ok, n]]) => `<div class="row" style="padding:4px 0"><span class="grow">${QG.T[t].he}</span><b>${ok}/${n}</b></div>`).join('')}</div>
      <div class="card"><h3>מה עכשיו</h3><ol class="steps">${steps.map(s => `<li>${s}</li>`).join('')}</ol></div>
      <div class="card small muted">${kind === 'place' ? 'במבחן קצר הטווח רחב. כל תשובה בתרגול מעדכנת את ההערכה במסך האמירנט.' : 'ההערכה מבוססת על רמות הקושי של השאלות באפליקציה – כלי מעקב, לא ציון רשמי.'} שאלות שטעיתם בהן נכנסו למחברת הטעויות.</div>
      <button class="btn wide" id="ok">${kind === 'place' ? 'לתוכנית שלי' : 'סיום'}</button>`, { back });
    $('#ok').onclick = back;
    A.sfx('done');
    setTimeout(MOTIV.flush, 700);
  }

  /* ---------- full adaptive simulation ---------- */
  function simHub(back) {
    const a = st(), run = a.run;
    const row = n => { const d = a.sims.filter(s => s.n === n).slice(-1)[0], lock = !ACCESS.unlocked() && n > 1, cur = run && run.n === n;
      return `<button class="li" data-n="${n}"><div class="ic">${lock ? '🔒' : cur ? '⏸' : d ? '✓' : n}</div><div class="grow"><div class="t">סימולציית אמירנט ${n}</div><div class="s">${cur ? 'בתהליך – להמשך' : d ? `${d.est.band[1]} · בערך ${rng(d.est)}` : `${SIM.sections.length} פרקים · כ-${Math.round(SIM.sections.reduce((x, s) => x + s.secs, 0) / 60)} דקות`}</div></div><div class="end">${lock ? '<span class="lock">מלאה</span>' : '›'}</div></button>`; };
    A.screen('סימולציות אמירנט', `<div class="card small"><b>איך זה בנוי:</b> ${SIM.sections.length} פרקים, לכל פרק שעון משלו. בתוך פרק אפשר לעבור בין שאלות, לסמן ⚑ ולחזור; לפרק שנסגר אי אפשר לחזור. הקושי של כל פרק נקבע לפי התשובות בפרקים הקודמים – כמו במבחן מסתגל. אין משוב עד הסוף.</div>
      ${[...Array(SIM.count)].map((_, i) => row(i + 1)).join('')}
      ${a.sims.length > 1 ? `<div class="card"><h3>המגמה</h3>${trend(a.sims.map(s => s.est.score))}</div>` : ''}`, { back });
    $('#app').onclick = e => {
      const b = e.target.closest('[data-n]'); if (!b) return;
      const n = +b.dataset.n;
      if (!ACCESS.unlocked() && n > 1) { A.locked(`סימולציית אמירנט ${n}`, () => simHub(back)); return; }
      if (run && run.n === n) { simNext(back); return; }
      if (run) { const d = A.ov(`<h2>יש סימולציה פתוחה</h2><p class="muted">סימולציה ${run.n} עוד לא הסתיימה. להתחיל חדשה במקומה?</p><div class="btns"><button class="btn" id="y">כן, חדשה</button><button class="btn sec" data-close>ביטול</button></div>`); d.querySelector('#y').onclick = () => { A.closeOv(); simStart(n, back); }; return; }
      simStart(n, back);
    };
  }
  function trend(xs) {
    const w = 300, h = 80, mn = 50, mx = 150, X = i => xs.length < 2 ? w / 2 : 10 + i * (w - 20) / (xs.length - 1), Y = v => h - 8 - (v - mn) / (mx - mn) * (h - 16);
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:90px;color:var(--brand)">${BAND.BANDS.slice(1).map(b => `<line x1="0" x2="${w}" y1="${Y(b[0])}" y2="${Y(b[0])}" stroke="var(--line)" stroke-dasharray="3 3"/>`).join('')}
      <polyline points="${xs.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}" fill="none" stroke="currentColor" stroke-width="2.5"/>${xs.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="3.5" fill="currentColor"/>`).join('')}</svg>`;
  }
  function simStart(n, back) {
    A.screen(`סימולציית אמירנט ${n}`, `<div class="card"><h3>כמו במבחן האמיתי</h3><ul class="steps">
      <li>6 פרקים, 23 שאלות, 39 דקות: השלמת משפטים (4 שאלות, 4 דק׳) ×2 · קטע קריאה (5 שאלות, 15 דק׳) · ניסוח מחדש (3 שאלות, 6 דק׳) ×2 · השלמת משפטים (4, 4 דק׳).</li>
      <li>הפרק הראשון בקושי בינוני; הקושי של כל פרק אחריו נקבע לפי התשובות עד אז.</li>
      <li>בתוך פרק אפשר לנוע בין השאלות ולסמן ⚑. ״לפרק הבא״ נפתח רק כשענו על כל השאלות – או כשהזמן נגמר. לפרק שנסגר אי אפשר לחזור.</li>
      <li>שאלה בלי תשובה נחשבת טעות, ואין הורדה על ניחוש – לכן תמיד עונים.</li>
      <li>בבחינה יש גם פרק או שניים ״ניסיוניים״ (שמיעה, דקדוק, כתיבה) ששווים עד 2 נקודות ולא יכולים להוריד. בסימולציה הם לא נכללים.</li>
      <li>אין מילון במהלך הסימולציה (גם לא הקשה על מילה).</li></ul></div>
      <button class="btn wide" id="go">התחלה</button>`, { back });
    $('#go').onclick = () => {
      const a = st();
      a.run = { n, si: 0, secs: [], used: [], started: Date.now() };
      A.save(); buildSection(a.run); simNext(back);
    };
  }
  /** Picks the next section's items at the difficulty the answers so far point to (seeded by test number and section). */
  function buildSection(run) {
    const plan = SIM.sections[run.si], used = new Set(run.used);
    const ans = run.secs.flatMap(s => s.items.map((it, k) => ({ d: it.d, ok: s.ans[k] === it.answer })));
    const e = BAND.estimate(ans), d = run.si === 0 ? 3 : BAND.target(e ? e.th : 0);   // section 1 is medium, like the real test
    let items = [];
    QG.seeded(90000 + run.n * 101 + run.si * 7, () => {
      for (const slot of plan.slots) {
        if (slot === 'en_rc') {
          const p = nearestPassage('long', d, used); if (!p) continue;
          used.add(p.id); qFromPassage(p).forEach(q => items.push({ type: 'en_rc', pid: p.id, id: q.id, d: q.d, answer: -1 }));
        } else {
          const it = nearest(slot, d + (Math.random() - 0.5), used); if (!it) continue;
          used.add(it.id); items.push({ type: slot, id: it.id, d: dOf(it), answer: -1 });
        }
      }
    });
    if (plan.slots[0] !== 'en_rc') items = items.sort((x, y) => x.d - y.d);   // easier first within a section
    run.used = [...used];
    run.secs.push({ items, ans: items.map(() => -1), flag: items.map(() => 0), t: items.map(() => 0), left: plan.secs, cur: 0, d: +d.toFixed(2) });
  }
  /** Rebuilds the question objects of a section from the saved ids (options are shuffled once, by a seed per item). */
  const cacheQ = {};
  function sectionQs(run, si) {
    const key = `${run.n}.${run.started}.${si}`;
    if (cacheQ[key]) return cacheQ[key];
    const sec = run.secs[si], out = [];
    QG.seeded(77000 + run.n * 13 + si, () => {
      const byP = {};
      for (const it of sec.items) {
        if (it.type === 'en_rc') {
          const p = bank('en_rc').find(x => x.id === it.pid);
          byP[it.pid] = byP[it.pid] || qFromPassage(p);
          out.push(byP[it.pid].find(q => q.id === it.id));
        } else {
          const x = bank(it.type).find(y => y.id === it.id);
          out.push(Object.assign(QG.fromBank(it.type, x), { d: dOf(x) }));
        }
      }
    });
    sec.items.forEach((it, k) => { it.answer = out[k].answer; });
    return (cacheQ[key] = out);
  }
  /** A saved run or record still matches the current banks (an app update may drop or change items). */
  const exists = secs => secs.every(sec => sec.items.every(it => (it.type === 'en_rc' ? bank('en_rc').some(p => p.id === it.pid && p.qs.some(q => q.id === it.id)) : bank(it.type).some(x => x.id === it.id))));
  function simNext(back) {
    const a = st(), run = a.run;
    if (!run) { simHub(back); return; }
    if (!exists(run.secs)) { a.run = null; A.save(); A.toast('הסימולציה השמורה הייתה מגרסה קודמת של השאלות, ולכן נמחקה.'); simHub(back); return; }
    if (run.secs[run.si] && run.secs[run.si].closed) {
      run.si++;
      if (run.si >= SIM.sections.length) { simDone(back); return; }
      buildSection(run); A.save();
      A.screen('בין הפרקים', `<div class="card hero"><div class="muted">הפרק הסתיים.</div><h2 style="margin-top:6px">הבא: פרק ${run.si + 1} מתוך ${SIM.sections.length}</h2></div>
        <div class="card">${secLabel(SIM.sections[run.si])}</div><button class="btn wide" id="go">התחלת הפרק</button>`, { back: () => simQuit(back) });
      $('#go').onclick = () => simSection(back);
      return;
    }
    simSection(back);
  }
  const secLabel = p => {
    const c = t => p.slots.filter(x => x === t).length;
    const parts = [c('en_sc') && `${c('en_sc')} השלמת משפטים`, c('en_rs') && `${c('en_rs')} ניסוח מחדש`, c('en_rc') && 'קטע קריאה + 5 שאלות'].filter(Boolean);
    return `${parts.join(' · ')} · ${Math.round(p.secs / 60)} דקות`;
  };
  function simQuit(back) {
    const d = A.ov(`<h2>לצאת מהסימולציה?</h2><p class="muted">המצב נשמר והשעון נעצר. אפשר להמשיך ממסך הסימולציות.</p><div class="btns"><button class="btn" id="y">יציאה</button><button class="btn sec" data-close>להמשיך</button></div><button class="btn ghost wide" id="drop" style="margin-top:8px;color:var(--bad)">לבטל את הסימולציה</button>`);
    d.querySelector('#y').onclick = () => { A.save(); A.closeOv(); simHub(back); };
    d.querySelector('#drop').onclick = () => { st().run = null; A.save(); A.closeOv(); simHub(back); };
  }
  function simSection(back) {
    const run = st().run, sec = run.secs[run.si], qs = sectionQs(run, run.si);
    let cur = sec.cur, t0 = Date.now();
    A.screen(`פרק ${run.si + 1}/${SIM.sections.length}`, `<div id="qv"></div><div style="height:76px"></div>`, { back: () => simQuit(back), right: `<button class="ibtn" id="sh" aria-label="סקירה">▦</button><button class="clock${run.hideClock ? ' hid' : ''}" id="clk" aria-label="הסתרת השעון">${mmss(sec.left)}</button>` });
    $('#clk').onclick = () => { run.hideClock = !run.hideClock; $('#clk').classList.toggle('hid', !!run.hideClock); A.save(); };
    const fill = () => {   // the chosen option appears inside the sentence, as on the real test screen
      const b = $('#qv .blank'); if (!b) return;
      const o = sec.ans[cur] >= 0 ? document.querySelector(`#qv .opt[data-i="${sec.ans[cur]}"] .o`) : null;
      b.textContent = o ? o.textContent : ''; b.classList.toggle('filled', !!o);
    };
    const act = document.createElement('div'); act.className = 'actions';
    act.innerHTML = `<button class="btn sec" id="prev">הקודמת</button><button class="btn sec flagbtn" id="flag" style="flex:.6">⚑</button><button class="btn" id="nxt">הבאה</button>`;
    $('#app .screen').appendChild(act);
    const spend = () => { sec.t[cur] += Math.round((Date.now() - t0) / 1000); t0 = Date.now(); };
    const show = i => {
      spend(); cur = sec.cur = i;
      const q = qs[i];
      $('#qv').innerHTML = `<div class="qhead"><span>שאלה ${i + 1} מתוך ${qs.length}</span><span class="pill">${QG.T[q.type].name}</span></div>${A.qHtml(q, { sim: true })}`;
      document.querySelectorAll('#qv .opt').forEach((o, k) => o.classList.toggle('sel', sec.ans[i] === k));
      fill();
      $('#flag').classList.toggle('on', !!sec.flag[i]);
      $('#prev').disabled = i === 0;
      $('#nxt').textContent = i === qs.length - 1 ? 'סקירה' : 'הבאה';
      $('#app .scroll').scrollTop = 0;
    };
    $('#qv').onclick = e => { const o = e.target.closest('.opt'); if (!o) return; const k = +o.dataset.i; sec.ans[cur] = k; A.sfx('tap'); document.querySelectorAll('#qv .opt').forEach((x, j) => x.classList.toggle('sel', sec.ans[cur] === j)); fill(); A.save(); };
    $('#prev').onclick = () => cur > 0 && show(cur - 1);
    $('#nxt').onclick = () => (cur < qs.length - 1 ? show(cur + 1) : overview());
    $('#flag').onclick = () => { sec.flag[cur] = sec.flag[cur] ? 0 : 1; $('#flag').classList.toggle('on', !!sec.flag[cur]); A.save(); };
    $('#sh').onclick = () => overview();
    function overview() {
      document.querySelectorAll('.drawer').forEach(x => x.remove());
      const d = document.createElement('div'); d.className = 'drawer';
      d.innerHTML = `<div class="panel"><div class="row" style="margin-bottom:10px"><b class="grow">סקירת הפרק</b><span class="small muted">${sec.ans.filter(x => x >= 0).length}/${qs.length} נענו · ${sec.flag.filter(Boolean).length} ⚑</span></div>
        <div class="sheet">${qs.map((_, i) => `<button data-q="${i}" class="${sec.ans[i] >= 0 ? 'ans' : ''} ${sec.flag[i] ? 'flag' : ''} ${i === cur ? 'cur' : ''}">${i + 1}</button>`).join('')}</div>
        ${sec.ans.some(x => x < 0) ? '<p class="small muted" style="margin:12px 0 0">כמו במבחן: ״לפרק הבא״ נפתח רק אחרי שעניתם על כל השאלות. לא יודעים? נחשו – אין הורדה על טעות.</p>' : ''}
        <button class="btn wide" id="endsec" style="margin-top:12px" ${sec.ans.some(x => x < 0) ? 'disabled' : ''}>${run.si === SIM.sections.length - 1 ? 'סיום המבחן' : 'לפרק הבא'}</button></div>`;
      d.onclick = e => { const b = e.target.closest('[data-q]'); if (b) { d.remove(); show(+b.dataset.q); } if (e.target.id === 'endsec') { d.remove(); endAsk(); } if (e.target === d) d.remove(); };
      document.body.appendChild(d);
    }
    function endAsk() {
      if (sec.ans.some(x => x < 0)) { overview(); return; }
      const fl = sec.flag.filter(Boolean).length;
      const d = A.ov(`<h2>לעבור לפרק הבא?</h2><p class="muted">${fl ? `${fl} שאלות מסומנות ⚑. ` : ''}אחרי המעבר אי אפשר לחזור לפרק הזה.</p><div class="btns"><button class="btn" id="y">כן, ממשיכים</button><button class="btn sec" data-close>חזרה לפרק</button></div>`);
      d.querySelector('#y').onclick = () => { A.closeOv(); close(); };
    }
    function close() { spend(); sec.closed = 1; A.save(); simNext(back); }
    let k = 0;
    A.timers.push(setInterval(() => {
      sec.left--;
      const c = $('#clk'); if (c) { c.textContent = mmss(sec.left); c.classList.toggle('low', sec.left <= 60); }
      if (sec.left === 60) { A.toast('נשארה דקה – ענו על כל השאלות'); A.buzz(80); }
      if (++k % 5 === 0) { spend(); A.save(); }
      if (sec.left <= 0) { A.closeOv(); document.querySelectorAll('.drawer').forEach(x => x.remove()); A.toast('הזמן נגמר – הפרק נסגר'); close(); }
    }, 1000));
    show(cur);
  }
  function simDone(back) {
    const a = st(), run = a.run, all = [], by = {};
    run.secs.forEach((sec, si) => { const qs = sectionQs(run, si); qs.forEach((q, k) => {
      const ok = sec.ans[k] === q.answer; all.push({ d: q.d, ok });
      (by[q.type] = by[q.type] || [0, 0])[1]++; if (ok) by[q.type][0]++;
      log(q, ok, 'sim'); if (q.id) S().seen[q.id] = (S().seen[q.id] || 0) + 1;
      if (!ok) { A.addMistake(q); if (sec.ans[k] >= 0 && q.traps[sec.ans[k]]?.tag) S().traps[q.traps[sec.ans[k]].tag] = (S().traps[q.traps[sec.ans[k]].tag] || 0) + 1; }
    }); });
    const est = BAND.estimate(all), prev = a.sims.length ? a.sims[a.sims.length - 1].est : null;
    const rec = { n: run.n, day: A.today(), est: { score: est.score, lo: est.lo, hi: est.hi, band: est.band, th: est.th, n: est.n }, by, secs: run.secs.map(s => ({ items: s.items, ans: s.ans, t: s.t, d: s.d })), started: run.started };
    a.sims.push(rec); if (a.sims.length > 30) a.sims.shift();
    a.run = null; A.bump(all.length);
    S().sims.push({ kind: 'amir', n: run.n, day: A.today(), title: `סימולציית אמירנט ${run.n}`, summary: `${est.band[1]} · ${rng(est)}`, res: [], types: {}, review: [] });
    A.save(); MOTIV.add('amirSim');
    if (prev && BAND.bandIdx(est.score) > BAND.bandIdx(prev.score)) MOTIV.award('band');
    const right = all.filter(x => x.ok).length, secsUsed = run.secs.map((s, i) => `<div class="row small" style="padding:3px 0"><span class="grow">פרק ${i + 1} · ${secLabel(SIM.sections[i])}</span><span>${s.ans.filter((x, k) => x === s.items[k].answer).length}/${s.items.length} · ${Math.round(s.t.reduce((x, y) => x + y, 0) / 60)} דק׳</span></div>`).join('');
    resultScreen({ title: `סימולציית אמירנט ${run.n}`, est, by, mins: Math.round(run.secs.reduce((x, s) => x + s.t.reduce((p, q) => p + q, 0), 0) / 60), back: () => simHub(back), kind: 'sim',
      extra: `<div class="card"><h3>${right}/${all.length} נכונות</h3>${secsUsed}<p class="small muted">הקושי של כל פרק נקבע לפי הפרקים שלפניו, ולכן מספר הנכונות לבדו לא משקף את הרמה: נכונות בשאלות קשות שוות יותר.</p>
        <button class="btn sec wide" id="rev">מעבר על השאלות</button></div>` });
    $('#rev').onclick = () => (exists(rec.secs) ? simReview(rec, 0, 0, () => simHub(back)) : A.toast('השאלות של המבחן הזה השתנו בעדכון, ולכן אי אפשר לעבור עליהן.'));
  }
  function simReview(rec, si, i, back) {
    const run = { n: rec.n, started: rec.started, secs: rec.secs }, qs = sectionQs(run, si), sec = rec.secs[si], q = qs[i], a = sec.ans[i];
    A.screen(`פרק ${si + 1} · שאלה ${i + 1}/${qs.length}`, `<div class="qhead"><span class="pill">${QG.T[q.type].he}</span><span class="small muted">${sec.t[i]} שנ׳</span>${a < 0 ? '<span class="pill bad">בלי תשובה</span>' : a === q.answer ? '<span class="pill ok">נכון</span>' : '<span class="pill bad">לא נכון</span>'}</div>
      ${A.qHtml(q)}${a >= 0 && a !== q.answer ? `<div class="fb bad">${A.trapHtml(q.traps[a]) || 'לא נכון.'}</div>` : ''}${A.solution(q)}
      <div class="seg" style="margin:12px 0 8px">${rec.secs.map((_, k) => `<button data-s="${k}" class="${k === si ? 'on' : ''}">פרק ${k + 1}</button>`).join('')}</div>
      <div class="sheet">${qs.map((x, k) => `<button data-q="${k}" class="${sec.ans[k] === x.answer ? 'r' : 'w'} ${k === i ? 'cur' : ''}">${k + 1}</button>`).join('')}</div><div style="height:30px"></div>`, { back });
    document.querySelectorAll('.opt').forEach((o, k) => { o.classList.toggle('right', k === q.answer); o.classList.toggle('wrong', k === a && a !== q.answer); });
    GLOSS.attach(document.getElementById('app'));
    $('#app').onclick = e => { const b = e.target.closest('[data-q]'); if (b) simReview(rec, si, +b.dataset.q, back); const s = e.target.closest('[data-s]'); if (s) simReview(rec, +s.dataset.s, 0, back); };
  }

  /* ---------- the parts that start counting from 2027: grammar in context and the short writing task ---------- */
  function expHub(back) {
    const G = B().enGrammar || [], W = B().enWriting || [], me = () => expHub(back), wr = st().wr || {};
    const gs = S().types.en_gr;
    A.screen('החלקים החדשים (2027)', `<div class="card small">באמירנט יש כבר פרקים ״ניסיוניים״: שמיעה, דקדוק בהקשר, יצירת מילים וכתיבה קצרה. היום הם שווים עד 2 נקודות ולא יכולים להוריד. המרכז הארצי הודיע שהשמיעה והכתיבה ייכנסו לציון בהדרגה החל מ-2027, ועוד לא פרסם מועד ומבנה סופיים.</div>
      ${G.length ? `<button class="li" id="gr"><div class="ic">G</div><div class="grow"><div class="t">דקדוק בהקשר <span class="small muted" dir="ltr">Grammar in Context</span></div><div class="s">${G.length} שאלות · במבחן: 4 שאלות ב-4 דקות${gs ? ` · ${Math.round(100 * gs.ok / Math.max(1, gs.n))}% נכון` : ''}</div></div><div class="end">›</div></button>` : ''}
      ${W.length ? `<button class="li" id="wr"><div class="ic">✍</div><div class="grow"><div class="t">כתיבה קצרה באנגלית</div><div class="s">במבחן: 90–120 מילים ב-12 דקות · ${Object.keys(wr).length}/${W.length} נושאים נכתבו</div></div><div class="end">›</div></button>` : ''}
      <div class="card small muted">שמיעה: באפליקציה אין הקראה. באתר המרכז הארצי יש דוגמאות שמיעה רשמיות לשני סוגי השאלות (הרצאה או שיחה, והמשך של משפט מוקלט).</div>`, { back });
    $('#gr') && ($('#gr').onclick = () => A.startPractice({ mode: 'type', type: 'en_gr' }, me));
    $('#wr') && ($('#wr').onclick = () => writingList(me));
  }
  const WR_FREE = 2;
  const LINKERS = ['however', 'therefore', 'moreover', 'furthermore', 'in addition', 'although', 'even though', 'while', 'whereas', 'because', 'since', 'as a result', 'for example', 'for instance', 'on the other hand', 'in conclusion', 'to sum up', 'first', 'firstly', 'second', 'secondly', 'finally', 'besides', 'nevertheless', 'thus', 'consequently', 'unlike', 'despite', 'in my opinion', 'i believe'];
  const wcount = t => (t.match(/[A-Za-z][A-Za-z'’-]*/g) || []).length;
  function writingList(back) {
    const W = B().enWriting || [], wr = st().wr = st().wr || {}, me = () => writingList(back);
    A.screen('כתיבה קצרה באנגלית', `<div class="card small"><b>במבחן:</b> 12 דקות, 90–120 מילים (מונה המילים אדום מחוץ לטווח, ירוק בתוכו). בודקים תוכן וארגון – עמדה ברורה, נימוקים, סיכום – ועושר ודיוק בשפה. הציון ניתן אוטומטית.</div>
      ${W.map((w, i) => { const lock = !ACCESS.unlocked() && i >= WR_FREE, d = wr[w.id];
        return `<button class="li" data-w="${i}"><div class="ic">${lock ? '🔒' : d ? '✓' : i + 1}</div><div class="grow"><div class="t" dir="ltr" style="text-align:right">${esc(w.prompt.length > 70 ? w.prompt.slice(0, 68) + '…' : w.prompt)}</div><div class="s">${d ? `${wcount(d.text)} מילים · ${A.fmtDate(new Date(d.day * 864e5).toISOString().slice(0, 10))}` : esc(w.he.length > 60 ? w.he.slice(0, 58) + '…' : w.he)}</div></div><div class="end">${lock ? '<span class="lock">מלאה</span>' : '›'}</div></button>`; }).join('')}`, { back });
    $('#app').onclick = e => { const b = e.target.closest('[data-w]'); if (!b) return; const i = +b.dataset.w; if (!ACCESS.unlocked() && i >= WR_FREE) { A.locked('נושאי כתיבה באנגלית', me); return; } writeTask(W[i], me); };
  }
  function writeTask(w, back) {
    const wr = st().wr = st().wr || {}, rec = wr[w.id] || { text: '' };
    let left = 720, run = false;
    A.screen('כתיבה קצרה', `<div class="card"><div dir="ltr" style="font-weight:600;line-height:1.6;text-align:left">${esc(w.prompt)}</div><details class="small muted" style="margin-top:6px"><summary>בעברית</summary>${esc(w.he)}</details></div>
      <details class="card"><summary><b>איך לבנות תשובה</b></summary><ol class="steps">${(w.plan || []).map(x => `<li>${esc(x)}</li>`).join('')}</ol>
        <div class="small" dir="ltr" style="text-align:left;line-height:1.8">${(w.words || []).map(esc).join(' · ')}</div></details>
      <div class="row small" style="margin-bottom:6px"><span id="wc" class="grow"></span><button class="btn sec" id="tm" style="min-height:36px;padding:0 12px">⏱ 12:00</button></div>
      <textarea class="essay" id="tx" dir="ltr" spellcheck="false" placeholder="Write 90–120 words here…">${esc(rec.text)}</textarea>
      <button class="btn wide" id="chk" style="margin-top:10px">סיימתי – בדיקה עצמית</button>`, { back });
    const tx = $('#tx'), wc = () => { const n = wcount(tx.value), ok = n >= 90 && n <= 120; $('#wc').innerHTML = `<b style="color:var(--${ok ? 'ok' : n ? 'bad' : 'muted'})">${n} מילים</b> · הטווח 90–120`; };
    wc(); tx.oninput = () => { wc(); rec.text = tx.value; wr[w.id] = Object.assign(rec, { day: A.today() }); };
    $('#tm').onclick = () => {
      if (run) return; run = true;
      A.timers.push(setInterval(() => { left--; const b = $('#tm'); if (b) { b.textContent = `⏱ ${mmss(left)}`; b.classList.toggle('low', left <= 60); } if (left === 0) { A.toast('12 הדקות נגמרו'); A.buzz(120); } }, 1000));
    };
    $('#chk').onclick = () => {
      const n = wcount(tx.value); if (n < 20) { A.toast('כתבו קודם תשובה – לפחות כמה משפטים'); return; }
      wr[w.id] = { text: tx.value, day: A.today() }; A.save();
      if (n >= 90 && rec.scored !== A.today()) { wr[w.id].scored = A.today(); MOTIV.add('essay'); }
      selfCheck(w, tx.value, () => writeTask(w, back), back);
    };
  }
  function selfCheck(w, text, edit, back) {
    const low = ` ${text.toLowerCase().replace(/\s+/g, ' ')} `, n = wcount(text);
    const used = LINKERS.filter(l => new RegExp(`[^a-z]${l}[^a-z]`).test(low));
    const words = text.toLowerCase().match(/[a-z']+/g) || [], freq = {};
    words.filter(x => x.length > 4).forEach(x => { freq[x] = (freq[x] || 0) + 1; });
    const rep = Object.entries(freq).filter(([, c]) => c >= 3).map(([x]) => x);
    const items = [['c1', 'כתבתי עמדה ברורה כבר במשפט הראשון'], ['c2', 'נתתי שתי סיבות, ולפחות לאחת מהן דוגמה'], ['c3', 'יש משפט סיכום שחוזר לעמדה'], ['c4', 'עניתי בדיוק על מה שנשאל, בלי לסטות'],
      ['l1', 'בדקתי זמנים והתאמה (he/she/it + s, was/were)'], ['l2', 'כל משפט מתחיל באות גדולה ונגמר בנקודה']];
    A.screen('בדיקה עצמית', `<div class="card"><h3>מה המחשב מצא</h3>
      <div class="row" style="padding:4px 0"><span class="grow">מספר מילים</span><b style="color:var(--${n >= 90 && n <= 120 ? 'ok' : 'bad'})">${n}</b></div>
      <div class="row" style="padding:4px 0"><span class="grow">מילות קישור שונות</span><b style="color:var(--${used.length >= 3 ? 'ok' : 'bad'})">${used.length}</b></div>
      ${used.length ? `<div class="small muted" dir="ltr" style="text-align:left">${used.join(' · ')}</div>` : ''}
      ${used.length < 3 ? '<p class="small">נסו להוסיף: <span dir="ltr">First, … In addition, … For example, … However, … In conclusion, …</span></p>' : ''}
      ${rep.length ? `<p class="small">מילים שחוזרות 3 פעמים ויותר: <span dir="ltr">${rep.map(esc).join(', ')}</span> – נסו מילה נרדפת.</p>` : ''}
      ${n > 120 ? '<p class="small">מעל 120 מילים – במבחן המונה יהיה אדום. קצרו משפט או דוגמה.</p>' : n < 90 ? '<p class="small">מתחת ל-90 מילים – הוסיפו נימוק או דוגמה.</p>' : ''}</div>
      <div class="card"><h3>בדקו בעצמכם</h3>${items.map(([k, t]) => `<label class="chk"><input type="checkbox" data-c="${k}"><span>${t}</span></label>`).join('')}</div>
      <details class="card"><summary><b>תשובה לדוגמה</b> <span class="small muted">(${wcount(w.model || '')} מילים)</span></summary><p dir="ltr" style="text-align:left;line-height:1.7;margin:8px 0 0">${esc(w.model || '')}</p></details>
      <div class="btns"><button class="btn sec" id="ed">חזרה לכתיבה</button><button class="btn" id="ok">סיום</button></div>`, { back });
    $('#ed').onclick = edit; $('#ok').onclick = () => { back(); setTimeout(MOTIV.flush, 300); };
  }

  /* ---------- official results ---------- */
  function official(back) {
    const a = st();
    A.screen('ציון אמירנט רשמי', `<div class="card small">קיבלתם ציון באמירנט (או במבחן התרגול הרשמי של המרכז הארצי)? רשמו אותו כאן כדי לראות אותו לצד ההערכה של האפליקציה.</div>
      <div class="card"><label class="small">מתי / איזה מבחן<input id="d" class="inp" placeholder="למשל: אמירנט ינואר 2027"></label>
      <label class="small">ציון (50–150)<input id="s" class="inp" type="number" min="50" max="150"></label>
      <button class="btn wide" id="add" style="margin-top:10px">הוספה</button></div>
      ${a.official.map((o, i) => `<div class="li"><div class="grow"><div class="t">${esc(o.date)}</div><div class="s">${o.s} · ${BAND.band(o.s)[1]}</div></div><button class="ibtn" data-del="${i}">🗑</button></div>`).join('')}`, { back });
    $('#add').onclick = () => { const s = +$('#s').value; if (!(s >= 50 && s <= 150)) { A.toast('ציון אמירנט הוא בין 50 ל-150'); return; } a.official.push({ date: ($('#d').value.trim() || A.fmtDate(new Date().toISOString().slice(0, 10))).slice(0, 40), s }); A.save(); official(back); };
    $('#app').onclick = e => { const b = e.target.closest('[data-del]'); if (b) { a.official.splice(+b.dataset.del, 1); A.save(); official(back); } };
  }

  /** Home card for users whose track includes AMIRNET. */
  function homeCard() {
    const est = bestEst(), goal = st().goal;
    return `<button class="card amircard" id="amirHome" style="width:100%;text-align:right"><div class="row"><div class="grow"><div class="small muted">אמירנט</div>
      <div style="font-weight:800;font-size:1.15em">${est ? `${est.band[1]} · ${rng(est)}` : 'עוד לא יודעים איפה אתם עומדים'}</div></div><span class="pill">${est ? '›' : 'מבחן מיקום'}</span></div>
      ${BAND.gauge(est, goal)}</button>`;
  }
  return { hub, log, live, bestEst, homeCard, placeIntro, simHub, official, st, SIM, lessons, expHub };
})();
