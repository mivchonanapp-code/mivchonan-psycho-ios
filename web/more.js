'use strict';
/* Progress (by type, pace, "where the points are"), the trap profile, vocabulary with spaced repetition, the writing-task
   trainer (timer, planner, mechanical checks + self-assessment on NITE's two scales) and the log of official practice tests. */
const MORE = (() => {
  const { esc, shuffle, pick } = U;
  const $ = s => document.querySelector(s);
  const S = () => A.S;
  const SHARE = { verbal: { analogy: 6, sentence: 3, inference: 6, logic: 2, reading: 6 }, quant: { algebra: 8, word: 3, geometry: 5, chart: 4 }, english: { en_sc: 12, en_rc: 5, en_rs: 6 } };
  const SEC_HE = { verbal: 'מילולי', quant: 'כמותי', english: 'אמירנט' };
  /** Wilson 80% interval for k of n, in percent. */
  function wilson(k, n, z = 1.28) {
    if (!n) return [0, 100];
    const p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), r = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
    return [Math.max(0, Math.round(100 * (c - r) / d)), Math.min(100, Math.round(100 * (c + r) / d))];
  }

  /* ---------- progress ---------- */
  function progress() {
    A.tab = 'progress';
    const psy = S().track !== 'amir', amir = S().track !== 'psycho';
    const rows = sec => QG.TYPES.filter(t => t.sec === sec && (!t.exp || S().types[t.id])).map(t => {
      const st = S().types[t.id]; if (!st || !st.n) return `<div class="row small muted" style="padding:6px 0"><span class="grow">${t.he || t.name}</span><span>עוד אין נתונים</span></div>`;
      const h = st.hist, k = h.reduce((a, b) => a + b, 0), [lo, hi] = wilson(k, h.length), avg = Math.round(st.secs / st.n), b = t.budget || QG.BUDGET[t.sec];
      return `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><div class="row"><span class="grow">${t.he || t.name} <span class="pill warn">רמה ${st.lvl}</span></span><b>${Math.round(100 * k / h.length)}%</b></div>
        <div class="bar" style="margin:6px 0"><i style="width:${Math.round(100 * k / h.length)}%"></i></div>
        <div class="small muted">טווח סביר ${lo}–${hi}% (לפי ${h.length} התשובות האחרונות) · ${avg} שנ׳ לשאלה ${avg > b * 1.2 ? `<span style="color:var(--bad)">(בבחינה: כ-${b})</span>` : ''}</div></div>`;
    }).join('');
    // where the points are
    const lost = [];
    for (const [sec, sh] of Object.entries(SHARE)) for (const [type, cnt] of Object.entries(sh)) {
      if ((sec === 'english' && !amir) || (sec !== 'english' && !psy)) continue;
      const st = S().types[type]; if (!st || st.hist.length < 5) continue;
      const acc = st.hist.reduce((a, b) => a + b, 0) / st.hist.length;
      lost.push([type, (1 - acc) * cnt, sec]);
    }
    lost.sort((a, b) => b[1] - a[1]);
    const off = S().official;
    A.screen('התקדמות', `
      ${lost.length ? `<div class="card"><h3>איפה הנקודות</h3><p class="small muted">כמה שאלות אתם מפסידים בכל סוג, לפי הדיוק שלכם וכמה שאלות מהסוג יש בפרק (באמירנט: ב-23 השאלות שנספרות).</p>
        ${lost.slice(0, 5).map(([t, v, sec]) => `<div class="row" style="padding:5px 0"><span class="grow">${QG.T[t].he || QG.T[t].name} <span class="small muted">(${SEC_HE[sec]})</span></span><span class="pill bad">≈ ${v.toFixed(1)} ${sec === 'english' ? 'למבחן' : 'לפרק'}</span></div>`).join('')}
        <button class="btn sec wide" id="smart" style="margin-top:8px">לתרגל את מה שמשתלם</button></div>` : '<div class="card small muted">אחרי כמה עשרות שאלות יופיע כאן ניתוח: איפה אתם מפסידים הכי הרבה נקודות.</div>'}
      <button class="li" id="traps"><div class="ic" style="background:var(--accentSoft);color:var(--accent)">🪤</div><div class="grow"><div class="t">המלכודות שלי</div><div class="s">${Object.values(S().traps).reduce((a, b) => a + b, 0)} נפילות מתועדות</div></div><div class="end">›</div></button>
      ${psy ? `<div class="sec-title">חשיבה כמותית</div><div class="card">${rows('quant')}</div>
      <div class="sec-title">חשיבה מילולית</div><div class="card">${rows('verbal')}</div>` : ''}
      ${amir ? `<div class="sec-title">אמירנט</div>${amirCard()}<div class="card">${rows('english')}</div>` : ''}
      <div class="sec-title">מבחנים</div><div class="card">${S().sims.length ? S().sims.slice(-10).reverse().map(s => `<div class="row small" style="padding:4px 0"><span class="grow">${s.title}</span><span>${s.summary}</span></div>`).join('') : '<span class="small muted">עוד לא עשיתם סימולציה.</span>'}</div>
      ${psy ? `<div class="sec-title">מבחני תרגול רשמיים</div><div class="card">${off.length ? off.map(o => `<div class="row small" style="padding:4px 0"><span class="grow">${esc(o.date)}</span><span>מילולי ${o.v} · כמותי ${o.q}${o.g ? ` · כללי ${o.g}` : ''}</span></div>`).join('') : '<span class="small muted">אפשר לרשום ציונים ממבחני התרגול של המרכז הארצי (קבצי PDF באתר שלו) – לפי טבלת ההמרה שמצורפת אליהם.</span>'}
        <button class="btn sec wide" id="off" style="margin-top:8px">רישום מבחן רשמי</button></div>` : ''}`, { tabs: true });
    $('#smart') && ($('#smart').onclick = () => A.startPractice({ mode: 'smart', sec: psy ? undefined : 'english' }, progress));
    $('#amirHub') && ($('#amirHub').onclick = () => AMIR.hub(progress));
    $('#traps').onclick = () => traps(progress);
    $('#off') && ($('#off').onclick = () => official(progress));
  }
  /** AMIRNET estimate over time: placement tests and simulations as dots, official results as rings, live estimate last. */
  function amirCard() {
    const a = AMIR.st(), est = AMIR.bestEst();
    const pts = [...a.place.map(p => ({ day: p.day, s: p.est.score, k: 'p' })), ...a.sims.map(p => ({ day: p.day, s: p.est.score, k: 's' }))].sort((x, y) => x.day - y.day);
    const w = 300, h = 90, Y = v => h - 8 - (v - 50) / 100 * (h - 16), X = i => (pts.length < 2 ? w / 2 : 12 + i * (w - 24) / (pts.length - 1));
    const svg = pts.length ? `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:100px;color:var(--brand)">${BAND.BANDS.slice(1).map(b => `<line x1="0" x2="${w}" y1="${Y(b[0])}" y2="${Y(b[0])}" stroke="var(--line)" stroke-dasharray="3 3"/><text x="${w - 2}" y="${Y(b[0]) - 2}" font-size="8" text-anchor="end" fill="var(--muted)">${b[0]}</text>`).join('')}
      ${pts.length > 1 ? `<polyline points="${pts.map((p, i) => `${X(i)},${Y(p.s)}`).join(' ')}" fill="none" stroke="currentColor" stroke-width="2"/>` : ''}${pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.s)}" r="${p.k === 's' ? 4 : 3}" fill="${p.k === 's' ? 'currentColor' : 'var(--card)'}" stroke="currentColor" stroke-width="1.5"/>`).join('')}</svg>
      <div class="small muted">● סימולציה · ○ מבחן מיקום</div>` : '';
    return `<button class="card" id="amirHub" style="width:100%;text-align:right"><div class="row"><div class="grow"><div class="small muted">ההערכה עכשיו</div><b style="font-size:1.15em">${est ? `${est.band[1]} · ${est.lo}–${est.hi}` : 'עוד אין הערכה – התחילו במבחן מיקום'}</b></div><span class="pill">›</span></div>${svg}
      ${a.official.length ? `<div class="small" style="margin-top:6px">ציונים רשמיים: ${a.official.map(o => `${o.s} (${esc(o.date)})`).join(' · ')}</div>` : ''}</button>`;
  }

  /* ---------- traps ---------- */
  const LESSON = {
    sign: 'כשמעבירים איבר לאגף השני – הסימן מתהפך. בדקו את התשובה בהצבה.', distribute: 'מספר לפני סוגריים כופל כל איבר בתוכם.',
    base: 'אחוז הוא תמיד ״מתוך״ – שאלו מהו ה-100% בכל שלב. עלייה של 25% והורדה של 20% מחזירות לאותו מספר.', cancel: 'עלייה ואחריה ירידה באותו אחוז תמיד מורידות: 100 → 120 → 96.',
    avgspeed: 'מהירות ממוצעת = כל הדרך / כל הזמן. בנסיעה האיטית עובר יותר זמן.', avgweight: 'כשהקבוצות בגדלים שונים – ממוצע משוקלל, דרך הסכומים.',
    units: 'רשמו יחידות ליד כל מספר; דקות ≠ שעות.', partwhole: 'שאלו: האם נשאלתי על החלק או על השלם?', ratio: 'ביחס a:b יש a + b חלקים.',
    powers: 'כפל באותו בסיס – מחברים מעריכים; חזקה של חזקה – כופלים.', root: 'אל תשכחו את השורש בסוף פיתגורס.', order: 'קודם סוגריים, ושמרו על סדר המשתנים בהגדרה.',
    off1: 'כשסופרים ״מ-א עד ב״ – בדקו את הקצוות.', question: 'לפני שמסמנים: קראו שוב מה בדיוק נשאל (x? הסכום? המחיר המקורי?).',
    area: 'שטח – יחידות ריבועיות; היקף – אורך. בדקו מה נשאל.', scale: 'הגדלה פי k: אורך ×k, שטח ×k², נפח ×k³.', angle: 'משולש 180°, מרובע 360°, זווית חיצונית = סכום שתי הפנימיות הרחוקות.',
    pyth: 'מחברים או מחסרים ריבועים, לא צלעות.', pi: 'היקף 2πr, שטח πr² – בדקו אם נתון רדיוס או קוטר.', count: 'שאלו: האם הסדר חשוב? יו״ר וסגן – כן; ועדה – לא.',
    prob: 'הסתברות נספרת על מקרים שווי סיכוי (36 זוגות בשתי קוביות, לא 11 סכומים).', must: '״חייב״ = בכל מקרה. דוגמה נגדית אחת פוסלת.', remainder: 'שארית תמיד קטנה מהמחלק.',
    chart: 'קראו את הכותרת, הצירים והמקרא לפני השאלה.', change: 'שינוי יחסי (באחוזים) שונה משינוי מוחלט.',
    direction: 'נסחו את הקשר במשפט ושמרו על הסדר: אם הפכתם את הזוג הנתון – הפכו גם את התשובות.', loose: 'אם שתי תשובות מתאימות – הקשר שניסחתם כללי מדי. חדדו אותו.',
    theme: 'מילים מאותו תחום אינן אותו קשר. התעלמו מהנושא.', meaning: 'מילה דומה בצליל או במראה איננה אותה משמעות.', form: 'שורש משותף לא אומר קשר משותף.',
    opposite: 'בדקו את הכיוון: חיזוק מול החלשה, עודף מול חוסר.', connector: '״אף ש״, ״אולם״ – ניגוד; ״לכן״, ״שכן״ – סיבה ותוצאה.', extreme: '״תמיד״, ״כל״, ״אף פעם״ – בדרך כלל חזק ממה שהקטע אומר.',
    outside: 'ענו רק לפי הקטע, גם אם אתם יודעים משהו אחר על העולם.', partial: 'תשובה שנכונה רק בחלקה – שגויה.', logic_conv: '״אם א׳ אז ב׳״ ≠ ״אם ב׳ אז א׳״. השקול היחיד: ״אם לא ב׳ אז לא א׳״.',
    logic_some: '״חלק״ אינו ״כולם״, ו״לא כולם״ אינו ״אף אחד״.', cause: 'מתאם אינו סיבה; בדקו שהכיוון לא הפוך.', scope: 'בדקו שהטענה מדברת על אותה קבוצה, זמן ומקרה כמו בקטע.',
    grammar: 'בדקו התאמה דקדוקית למשפט כולו.', detail: 'השוו פרט אחר פרט: זמן, כמות, שלילה, מי עשה מה.',
  };
  const TRAP_TYPES = tag => (['direction', 'loose', 'theme', 'form'].includes(tag) ? 'analogy' : ['connector', 'meaning', 'opposite'].includes(tag) ? 'sentence' : ['logic_conv', 'logic_some', 'must'].includes(tag) ? (tag === 'must' ? 'algebra' : 'logic')
    : ['extreme', 'outside', 'partial', 'cause', 'scope'].includes(tag) ? 'inference' : ['chart', 'change'].includes(tag) ? 'chart' : ['angle', 'pyth', 'pi', 'area', 'scale', 'root'].includes(tag) ? 'geometry' : ['avgspeed', 'units'].includes(tag) ? 'word' : ['grammar', 'detail'].includes(tag) ? 'en_rs' : 'algebra');
  function traps(back) {
    const list = Object.entries(S().traps).sort((a, b) => b[1] - a[1]);
    A.screen('המלכודות שלי', `<div class="card small">כל תשובה שגויה באפליקציה מייצגת טעות טיפוסית. כאן רואים באילו מהן אתם נופלים הכי הרבה – ומה עושים נגדן.</div>
      ${list.length ? list.map(([k, c]) => `<div class="card"><div class="row"><b class="grow">🪤 ${TRAPS[k] || k}</b><span class="pill bad">${c}</span></div><p class="small" style="margin:6px 0">${LESSON[k] || ''}</p>
        <button class="btn sec" data-t="${TRAP_TYPES(k)}" style="min-height:40px">תרגול: ${QG.T[TRAP_TYPES(k)].he || QG.T[TRAP_TYPES(k)].name}</button></div>`).join('') : '<div class="card muted">עוד לא נפלתם באף מלכודת. נמשיך לתרגל ונראה 🙂</div>'}`, { back });
    $('#app').onclick = e => { const b = e.target.closest('[data-t]'); if (b) A.startPractice({ mode: 'type', type: b.dataset.t }, () => traps(back)); };
  }

  /* ---------- vocabulary (Leitner) ---------- */
  const IVL = [0, 1, 2, 4, 8, 16, 32];
  const FREE_WORDS = 60;
  const list = lang => {
    const L = (lang === 'he' ? BANK.vocabHe : BANK.enVocab) || [];
    const ordered = [...L.filter(x => x.lvl === 1), ...L.filter(x => x.lvl === 2), ...L.filter(x => x.lvl === 3), ...L.filter(x => ![1, 2, 3].includes(x.lvl))];
    return ACCESS.unlocked() ? ordered : ordered.slice(0, FREE_WORDS);
  };
  function vocabHub(back) {
    A.screen('אוצר מילים', `<button class="li" data-l="he"><div class="ic">א</div><div class="grow"><div class="t">עברית</div><div class="s">${stats('he')}</div></div></button>
      <button class="li" data-l="en"><div class="ic">Ab</div><div class="grow"><div class="t">אנגלית (אמירנט)</div><div class="s">${stats('en')}</div></div></button>`, { back });
    $('#app').onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; if (b.dataset.l === 'en') vocabDecks(() => vocabHub(back)); else vocab('he', () => vocabHub(back)); };
  }
  function stats(lang) {
    const L = list(lang), st = S().vocab[lang], d = A.today();
    const learned = L.filter(x => (st[x.w]?.b || 0) >= 3).length, due = L.filter(x => st[x.w] && st[x.w].due <= d).length;
    return `${learned}/${L.length} נלמדו · ${due} לחזרה היום${ACCESS.unlocked() ? '' : ` · ${FREE_WORDS} בגרסה החינמית`}`;
  }
  /** AMIRNET word decks by level, plus the words the user saved from questions; each deck shows its progress. */
  const myList = () => (S().myWords || []).map(x => Object.assign({ lvl: 0, mine: 1 }, x));
  function decks() {
    const W = BANK.enVocab || [], lim = ACCESS.unlocked() ? Infinity : FREE_WORDS;
    const lv = n => W.filter(x => x.lvl === n);
    const out = [
      { id: 'l1', t: 'בסיס', s: 'מילים שחייבים לפני הכול · טרום בסיסי → בסיסי', ic: '1', items: lv(1).slice(0, lim), free: true },
      { id: 'l2', t: 'אקדמי', s: 'לב המבחן · בסיסי → מתקדמים א', ic: '2', items: lv(2) },
      { id: 'l3', t: 'מתקדם', s: 'מילים מדויקות ונדירות · מתקדמים ב → פטור', ic: '3', items: lv(3) },
    ];
    const CONN = new Set('although though even though whereas while however nevertheless nonetheless yet but still despite unlike instead rather granted albeit notwithstanding therefore thus hence consequently accordingly so since because as moreover furthermore additionally besides likewise similarly conversely otherwise unless provided providing given considering whether lest meanwhile subsequently hitherto thereby whereby namely ultimately'.split(' '));
    const conn = W.filter(x => x.tag === 'conn' || CONN.has(x.w.toLowerCase()) || x.pos === 'conj');
    if (conn.length) out.push({ id: 'cn', t: 'מילות קישור', s: 'however, whereas, thus… – המפתח להשלמת משפטים', ic: '⇄', items: conn });
    const conf = W.filter(x => (x.conf || []).length);
    if (conf.length) out.push({ id: 'cf', t: 'מילים מבלבלות', s: 'זוגות שנראים דומים: affect/effect, adopt/adapt…', ic: '≈', items: conf });
    out.push({ id: 'mine', t: 'המילים שלי', s: 'מילים ששמרתם מתוך שאלות (הקישו על מילה באנגלית)', ic: '★', items: myList(), free: true });
    return out;
  }
  function vocabDecks(back) {
    const st = S().vocab.en, d = A.today(), est = typeof AMIR !== 'undefined' ? AMIR.bestEst() : null;
    const rec = !est ? 'l1' : est.score < 85 ? 'l1' : est.score < 120 ? 'l2' : 'l3';
    const D = decks(), all = [...(BANK.enVocab || []), ...myList()];
    const due = all.filter(x => st[x.w] && st[x.w].due <= d).length, learned = all.filter(x => (st[x.w]?.b || 0) >= 3).length;
    const row = k => { const n = k.items.length, l = k.items.filter(x => (st[x.w]?.b || 0) >= 3).length, lock = !ACCESS.unlocked() && !k.free;
      return `<button class="li" data-k="${k.id}"><div class="ic">${lock ? '🔒' : k.ic}</div><div class="grow"><div class="t">${k.t}${k.id === rec ? ' <span class="pill ok">מומלץ לכם</span>' : ''}</div><div class="s">${k.s}</div>
        <div class="bar thin" style="margin-top:6px"><i style="width:${n ? Math.round(100 * l / n) : 0}%"></i></div><div class="small muted" style="margin-top:3px">${l}/${n} נלמדו</div></div><div class="end">${lock ? '<span class="lock">מלאה</span>' : '›'}</div></button>`; };
    A.screen('מילים לאמירנט', `<div class="card hero"><div class="row"><div class="grow"><div class="muted small">נלמדו</div><div class="count">${learned}</div></div><div class="grow"><div class="muted small">לחזרה היום</div><div class="count">${due}</div></div></div>
      <button class="btn wide" id="daily" style="background:#fff;color:var(--brand);margin-top:10px">${due ? `חזרה של היום · ${Math.min(due, 20)} מילים` : 'מילים חדשות מהרשימה המומלצת'}</button></div>
      <div class="card small">מילה ״נלמדה״ אחרי 3 תשובות נכונות בימים שונים. מילים שטעיתם בהן חוזרות מחר; מילים שידעתם – אחרי יומיים, 4 ימים, שבוע…</div>
      <div class="sec-title">רשימות</div>${D.map(row).join('')}`, { back });
    const me = () => vocabDecks(back);
    $('#daily').onclick = () => vocab('en', me, { t: 'חזרה של היום', items: all, fresh: D.find(k => k.id === rec).items });
    $('#app').onclick = e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const k = D.find(x => x.id === b.dataset.k);
      if (!ACCESS.unlocked() && !k.free) { A.locked(`רשימת ״${k.t}״`, me); return; }
      if (!k.items.length) { A.toast(k.id === 'mine' ? 'עוד אין מילים שלכם. בתרגול באנגלית הקישו על מילה ושמרו אותה.' : 'הרשימה עוד לא זמינה'); return; }
      vocab('en', me, k);
    };
  }
  function vocab(lang, back, deck = null) {
    const L = deck ? deck.items : list(lang), st = S().vocab[lang], d = A.today();
    if (!L.length) { A.toast('הרשימה עוד לא זמינה'); return; }
    const due = shuffle(L.filter(x => st[x.w] && st[x.w].due <= d)), fresh = (deck?.fresh || L).filter(x => !st[x.w]);
    const queue = [...due.slice(0, deck?.fresh ? 20 : 15), ...fresh.slice(0, Math.max(0, Math.min(10, 15 - due.length)))];
    if (!queue.length) { A.toast('אין כרטיסיות לחזרה היום – כל הכבוד!'); return; }
    let i = 0, right = 0;
    const again = new Set();
    const card = () => {
      if (i >= queue.length) { done(); return; }
      const it = queue[i], rev = lang === 'en' && Math.random() < .35;
      const gloss = x => (lang === 'he' ? x.m : x.he);
      const bad = new Set([it.w, ...(it.syn || []), ...(it.ant || [])]);
      const pool = (lang === 'he' ? BANK.vocabHe : BANK.enVocab).filter(x => !bad.has(x.w) && !(x.syn || []).includes(it.w) && gloss(x) !== gloss(it));
      const same = pool.filter(x => x.pos === it.pos);
      const ds = shuffle(same.length >= 3 ? same : pool).slice(0, 3);
      const opts = shuffle([it, ...ds]);
      const isNew = !st[it.w];
      A.screen(lang === 'he' ? 'אוצר מילים' : 'Vocabulary', `<div class="qhead"><span>${i + 1} / ${queue.length}</span>${isNew ? '<span class="pill">מילה חדשה</span>' : ''}</div>
        <div class="card flash">${rev ? `<div class="w" style="font-size:1.5em">${esc(it.he)}</div><div class="pos">בחרו את המילה באנגלית</div>` : `<div class="w"${lang === 'en' ? ' dir="ltr"' : ''}>${esc(it.w)}</div><div class="pos">${esc(it.pos || '')}</div>`}</div>
        <div class="opts ${rev ? 'en opt-list' : ''}">${opts.map((o, k) => `<button class="opt" data-k="${k}"><span class="n">${k + 1}</span><span class="o"${rev ? ' dir="ltr"' : ''}>${esc(rev ? o.w : gloss(o))}</span></button>`).join('')}</div><div id="fb"></div>`, { back });
      document.querySelector('.opts').onclick = e => {
        const b = e.target.closest('.opt'); if (!b || document.querySelector('.opt.right')) return;
        const ok = opts[+b.dataset.k] === it, s0 = st[it.w] || { b: 0, due: d };
        document.querySelectorAll('.opt').forEach((o, k) => { o.classList.toggle('right', opts[k] === it); if (o === b && !ok) o.classList.add('wrong'); });
        if (ok && !again.has(it.w)) { s0.b = Math.min(6, s0.b + 1); right++; A.sfx('right'); } else if (!ok) { s0.b = 0; again.add(it.w); queue.push(it); A.sfx('wrong'); }
        s0.due = d + IVL[s0.b];
        st[it.w] = s0;
        S().vocabDays = S().vocabDays || {}; S().vocabDays[d] = (S().vocabDays[d] || 0) + 1;
        MOTIV.add(ok ? 'card' : 'cardWrong', { words: Object.values(st).filter(x => x.b >= 3).length });
        A.save();
        const rel = (h, xs) => (xs || []).length ? `<div class="small" style="margin-top:4px"><span class="muted">${h}:</span> <span dir="ltr">${xs.slice(0, 3).map(esc).join(', ')}</span></div>` : '';
        $('#fb').innerHTML = `<div class="fb ${ok ? 'ok' : 'bad'}"><b${lang === 'en' ? ' dir="ltr"' : ''}>${esc(it.w)}</b> – ${esc(gloss(it))}${it.ex ? `<div class="small" style="margin-top:4px"${lang === 'en' ? ' dir="ltr"' : ''}>${esc(it.ex)}</div>` : ''}
          ${lang === 'en' ? rel('נרדפות', it.syn) + rel('הפכים', it.ant) + rel('מאותה משפחה', it.fam) + rel('לא להתבלבל עם', it.conf) : ''}</div><button class="btn wide" id="nx">הבא</button>`;
        $('#nx').onclick = () => { i++; card(); };
      };
    };
    const done = () => {
      A.sfx('done');
      A.screen('סיום', `<div class="card hero"><div class="count">${right} / ${queue.length - again.size}</div><div class="muted">נכון בפעם הראשונה</div></div>
        <div class="card small">מילים שידעתם יחזרו בעוד יום, יומיים, 4 ימים, שבוע… מילים שטעיתם בהן יחזרו מחר.</div><button class="btn wide" id="ok">סיום</button>`, { back });
      $('#ok').onclick = back;
    };
    card();
  }

  /* ---------- writing ---------- */
  const W = () => BANK.writing || { prompts: [], models: [], connectives: [], rubric: { content: [], language: [] } };
  const FREE_PROMPTS = 3;
  function writingHub(back) {
    const P = W().prompts, full = ACCESS.unlocked();
    A.screen('מטלת כתיבה', `<div class="card small">החיבור הוא 25% מהציון המילולי. שני בודקים נותנים ציון תוכן (1–6) וציון לשון (1–6). דרוש חיבור טיעוני של לפחות 25 שורות; טובים הם לרוב 30–40 שורות.
      <b>האפליקציה לא ״בודקת״ חיבור באופן אוטומטי</b> – היא מלמדת את הקריטריונים ועוזרת לכם להעריך את עצמכם בכנות.</div>
      <button class="li" id="guide"><div class="ic">📐</div><div class="grow"><div class="t">מבנה חיבור טיעוני</div><div class="s">פתיחה, שני טיעונים, טיעון נגד והפרכה, סיכום</div></div></button>
      <button class="li" id="conn"><div class="ic">🔗</div><div class="grow"><div class="t">מילות קישור</div><div class="s">${W().connectives.length} קבוצות</div></div></button>
      <button class="li" id="models"><div class="ic">${full ? '📄' : '🔒'}</div><div class="grow"><div class="t">חיבורי דוגמה עם הערות</div><div class="s">חיבור חזק וחיבור בינוני – ומה היה משפר אותו</div></div></button>
      <div class="sec-title">נושאים לתרגול (${P.length})</div>
      ${P.map((p, i) => `<button class="li" data-p="${i}"><div class="ic">${i < FREE_PROMPTS || full ? i + 1 : '🔒'}</div><div class="grow"><div class="t">${esc(p.topic)}</div><div class="s">${(S().writing.filter(w => w.prompt === p.id).length) ? 'כתבתם על הנושא הזה' : ''}</div></div></button>`).join('')}`, { back });
    const me = () => writingHub(back);
    $('#guide').onclick = () => guide(me);
    $('#conn').onclick = () => connectives(me);
    $('#models').onclick = () => (full ? models(me) : A.locked('חיבורי הדוגמה', me));
    $('#app').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; const i = +b.dataset.p; if (i >= FREE_PROMPTS && !full) A.locked('נושא הכתיבה הזה', me); else write(P[i], me); };
  }
  function guide(back) {
    A.screen('מבנה חיבור טיעוני', `<div class="card"><ol class="steps">
      <li><b>פתיחה (3–5 שורות):</b> הציגו את הסוגיה במילים שלכם ואת העמדה שלכם, בבירור.</li>
      <li><b>טיעון ראשון (6–9 שורות):</b> טענה, הסבר, ודוגמה כללית או השלכה. לא סיפור אישי.</li>
      <li><b>טיעון שני (6–9 שורות):</b> טענה נוספת מזווית אחרת (כלכלית, חברתית, מוסרית, מעשית).</li>
      <li><b>טיעון נגד והפרכה (5–8 שורות):</b> הציגו בהגינות את הצד השני – ואז הסבירו למה עמדתכם עדיין משכנעת יותר, או באילו תנאים.</li>
      <li><b>סיכום (3–5 שורות):</b> חזרה על העמדה ברמה רחבה יותר – בלי טיעון חדש.</li></ol></div>
      <div class="card small"><b>מה כדאי להימנע ממנו:</b> סיפורים אישיים, פנייה רגשית, שאלות רטוריות, סימני קריאה, משלב גבוה ״מנופח״ ומילים שאינכם בטוחים במשמעותן. כתבו בפסקאות, ובחרו מילות קישור מדויקות.</div>
      <div class="card small"><b>תזמון מומלץ ל-30 דקות:</b> 5 דקות תכנון · 22 דקות כתיבה · 3 דקות קריאה ותיקון.</div>`, { back });
  }
  function connectives(back) {
    A.screen('מילות קישור', W().connectives.map(g => `<div class="card"><h3>${esc(g.g)}</h3><div class="small" style="line-height:2">${g.w.map(esc).join(' · ')}</div></div>`).join(''), { back });
  }
  function models(back) {
    A.screen('חיבורי דוגמה', W().models.map(md => {
      const p = W().prompts.find(x => x.id === md.prompt);
      return `<div class="card model"><div class="pill ${md.level === 'high' ? 'ok' : 'warn'}">${md.level === 'high' ? 'חיבור חזק' : 'חיבור בינוני'}</div>${p ? `<p class="small muted" style="margin-top:8px">${esc(p.text)}</p>` : ''}
        ${md.paras.map(x => `<p>${esc(x)}</p>`).join('')}<div class="fb hint small"><b>הערות</b><ul class="steps">${(md.notes || []).map(n => `<li>${esc(n)}</li>`).join('')}</ul></div></div>`;
    }).join(''), { back });
  }
  function write(p, back) {
    let left = 30 * 60, text = (S().draft && S().draft.id === p.id) ? S().draft.text : '', running = false;
    const plan = { pos: '', a1: '', a2: '', ca: '', end: '' };
    A.screen('כתיבה', `<div class="card"><p style="margin:0;line-height:1.75">${esc(p.text)}</p></div>
      <details class="card plan"><summary><b>תכנון (5 דקות)</b></summary>
        ${[['pos', 'העמדה שלי'], ['a1', 'טיעון 1'], ['a2', 'טיעון 2'], ['ca', 'טיעון נגד – והתשובה שלי'], ['end', 'משפט הסיכום']].map(([k, t]) => `<label class="small" style="display:block;margin-top:8px">${t}<textarea data-k="${k}"></textarea></label>`).join('')}</details>
      <div class="row small muted" style="margin-bottom:6px"><span id="wc" class="grow"></span><button class="btn sec" id="tm" style="min-height:38px">הפעלת שעון</button></div>
      <textarea class="essay" id="essay" placeholder="כתבו כאן. בבחינה כותבים ביד, בעיפרון.">${esc(text)}</textarea>
      <button class="btn wide" id="done" style="margin-top:12px">סיימתי – להערכה</button>`, { back, right: `<span class="clock" id="clk">30:00</span>` });
    const ta = $('#essay'), wc = () => { const n = (ta.value.match(/\S+/g) || []).length; $('#wc').textContent = `${n} מילים · כ-${Math.round(n / 10)} שורות בכתב יד${n < 250 ? ' · מתחת למינימום (כ-25 שורות)' : ''}`; };
    wc();
    ta.oninput = () => { wc(); S().draft = { id: p.id, text: ta.value }; A.save(); };
    document.querySelectorAll('.plan textarea').forEach(t => { t.oninput = () => { plan[t.dataset.k] = t.value; }; });
    $('#tm').onclick = () => {
      if (running) return; running = true; $('#tm').textContent = 'השעון רץ';
      A.timers.push(setInterval(() => { left--; const c = $('#clk'); if (c) { c.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; c.classList.toggle('low', left <= 300); } if (left === 0) A.toast('30 הדקות עברו'); }, 1000));
    };
    $('#done').onclick = () => { S().draft = null; selfAssess(ta.value, back, p.id); };
  }
  /** Mechanical checks we can stand behind, then the writer's own check against the content and language criteria. */
  function selfAssess(text, back, pid = null) {
    text = text || '';
    const words = (text.match(/\S+/g) || []).length, paras = text.split(/\n\s*\n|\n/).filter(x => x.trim().length > 20).length;
    const conns = W().connectives.flatMap(g => g.w), used = conns.filter(c => text.includes(c));
    const sentences = text.split(/[.!?]/).map(s => (s.match(/\S+/g) || []).length).filter(Boolean), longS = sentences.filter(n => n > 40).length;
    const q = (text.match(/\?/g) || []).length, ex = (text.match(/!/g) || []).length, me = (text.match(/(^|\s)(אני זוכר|אני זוכרת|פעם אחת|כשהייתי)/g) || []).length;
    const chk = (ok, t) => `<div class="row small" style="padding:4px 0"><span>${ok ? '✅' : '⚠️'}</span><span class="grow">${t}</span></div>`;
    const R = W().rubric || { content: [], language: [] };
    A.screen('הערכה עצמית', `${text.trim() ? `<div class="card"><h3>בדיקות טכניות</h3>
      ${chk(words >= 250, `${words} מילים (כ-${Math.round(words / 10)} שורות). המינימום כ-250 מילים; טוב: 300–450.`)}
      ${chk(paras >= 4, `${paras} פסקאות. מומלץ 4–5.`)}
      ${chk(used.length >= 4, `${used.length} מילות קישור שונות${used.length ? `: ${used.slice(0, 8).map(esc).join(', ')}` : ''}.`)}
      ${chk(!q, q ? `${q} סימני שאלה – הימנעו משאלות רטוריות.` : 'אין שאלות רטוריות.')}
      ${chk(!ex, ex ? `${ex} סימני קריאה – במשלב עיוני אין בהם צורך.` : 'אין סימני קריאה.')}
      ${chk(!me, me ? 'נראה שיש סיפור אישי – עדיף טיעון כללי ודוגמה כללית.' : 'אין סימנים לסיפור אישי.')}
      ${chk(!longS, longS ? `${longS} משפטים ארוכים מאוד (מעל 40 מילים) – שקלו לפצל.` : 'אורך המשפטים סביר.')}</div>` : '<div class="card small muted">כתבתם על דף? עברו על השאלות האלה מול הדף.</div>'}
      <div class="card"><h3>תוכן וארגון</h3>${R.content.map((c, i) => `<label class="chk"><input type="checkbox" data-g="c" data-i="${i}"><span>${esc(c)}</span></label>`).join('')}</div>
      <div class="card"><h3>לשון</h3>${R.language.map((c, i) => `<label class="chk"><input type="checkbox" data-g="l" data-i="${i}"><span>${esc(c)}</span></label>`).join('')}</div>
      <div class="card" id="est"></div><button class="btn wide" id="save">שמירה</button>`, { back });
    const est = () => {
      const c = document.querySelectorAll('[data-g="c"]:checked').length, l = document.querySelectorAll('[data-g="l"]:checked').length;
      const sc = (k, n) => Math.max(1, Math.min(6, 1 + Math.round(5 * k / Math.max(1, n))));
      const cs = sc(c, R.content.length), ls = Math.max(1, sc(l, R.language.length) - (words && words < 230 ? 1 : 0));
      $('#est').innerHTML = `<div class="row"><span class="grow">הערכה עצמית גסה</span><b>תוכן ${cs}/6 · לשון ${ls}/6</b></div><p class="small muted" style="margin:6px 0 0">זו לא בדיקה של בודק אנושי – רק מראה לפי מה שסימנתם. השוו לחיבורי הדוגמה כדי לכייל את עצמכם.</p>`;
      return [cs, ls];
    };
    est();
    document.querySelectorAll('[data-g]').forEach(x => { x.onchange = est; });
    $('#save').onclick = () => { const [c, l] = est(); S().writing.push({ prompt: pid, day: A.today(), words, c, l }); A.save(); if (words >= 150) MOTIV.add('essay'); A.toast('נשמר'); back(); };
  }

  /* ---------- official practice tests ---------- */
  function official(back) {
    A.screen('מבחן תרגול רשמי', `<div class="card small">המרכז הארצי מפרסם באתר שלו מבחני תרגול מלאים (PDF) עם טבלת המרה. עשו מבחן כזה בתנאי זמן, חשבו את הציונים לפי הטבלה שלו, ורשמו אותם כאן – כך תראו את המגמה לצד התרגול באפליקציה.</div>
      <div class="card"><label class="small">תאריך או שם המבחן<input id="d" style="width:100%;padding:10px;border:1px solid var(--line);border-radius:10px;margin:4px 0 10px;background:var(--card)" placeholder="למשל: אביב 2026"></label>
      <div class="grid2"><label class="small">מילולי (50–150)<input id="v" type="number" min="50" max="150" style="width:100%;padding:10px;border:1px solid var(--line);border-radius:10px;margin-top:4px;background:var(--card)"></label>
      <label class="small">כמותי (50–150)<input id="q" type="number" min="50" max="150" style="width:100%;padding:10px;border:1px solid var(--line);border-radius:10px;margin-top:4px;background:var(--card)"></label></div>
      <label class="small" style="display:block;margin-top:10px">כללי (200–800, לא חובה)<input id="g" type="number" min="200" max="800" style="width:100%;padding:10px;border:1px solid var(--line);border-radius:10px;margin-top:4px;background:var(--card)"></label>
      <button class="btn wide" id="add" style="margin-top:14px">הוספה</button></div>
      ${S().official.map((o, i) => `<div class="li"><div class="grow"><div class="t">${esc(o.date)}</div><div class="s">מילולי ${o.v} · כמותי ${o.q}${o.g ? ` · כללי ${o.g}` : ''}</div></div><button class="ibtn" data-del="${i}">🗑</button></div>`).join('')}`, { back });
    $('#add').onclick = () => {
      const v = +$('#v').value, q = +$('#q').value, g = $('#g').value ? +$('#g').value : null, d = $('#d').value.trim() || A.fmtDate(new Date().toISOString().slice(0, 10));
      if (!(v >= 50 && v <= 150 && q >= 50 && q <= 150) || (g != null && !(g >= 200 && g <= 800))) { A.toast('בדקו את הטווחים: תחום 50–150, כללי 200–800'); return; }
      S().official.push({ date: d.slice(0, 40), v, q, g }); A.save(); official(back);
    };
    $('#app').onclick = e => { const b = e.target.closest('[data-del]'); if (b) { S().official.splice(+b.dataset.del, 1); A.save(); official(back); } };
  }

  return { progress, traps, vocabHub, vocab, vocabDecks, writingHub, selfAssess, official, wilson };
})();
