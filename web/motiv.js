'use strict';
/* Motivation layer for the whole app: XP for every answer and card, a daily goal ring, a streak that one missed day does not
   break (earned "freeze" days), levels, achievements, and short celebrations. Everything lives in A.S.m and is computed
   from per-day XP, so nothing here can drift out of sync with what the user actually did. */
const MOTIV = (() => {
  const { esc } = U;
  const S = () => A.S;
  const GOALS = [[50, 'קליל', 'כ-10 דקות'], [100, 'רגיל', 'כ-20 דקות'], [200, 'רציני', 'כ-40 דקות']];
  const ACTIVE = 20;   // XP that makes a day count for the streak, even below the goal
  const XP = { right: 10, wrong: 3, card: 2, cardWrong: 1, sim: 150, amirSim: 120, section: 40, lesson: 25, essay: 50, place: 50, fixed: 5 };

  const st = () => {
    const m = S().m = S().m || {};
    m.days = m.days || {}; m.badges = m.badges || {}; m.goal = m.goal || 100; m.freezeUsed = m.freezeUsed || {}; m.cnt = m.cnt || {};
    return m;
  };
  const total = () => Object.values(st().days).reduce((a, b) => a + b, 0);
  const todayXp = () => st().days[A.today()] || 0;

  /* ---------- levels ---------- */
  const need = n => 50 * n * (n + 1);   // XP to reach level n+1: 100, 300, 600, 1000…
  function level(xp = total()) {
    let n = 1; while (xp >= need(n)) n++;
    const lo = need(n - 1), hi = need(n);
    return { n, cur: xp - lo, span: hi - lo, title: n < 3 ? 'צעדים ראשונים' : n < 6 ? 'בונים בסיס' : n < 10 ? 'מתמידים' : n < 15 ? 'מקצוענים' : n < 21 ? 'מומחים' : 'אלופים' };
  }

  /* ---------- streak (a missed day is covered by a freeze, earned every 7 active days, at most 2 in stock) ---------- */
  function streak() {
    const m = st(), d0 = A.today(), active = d => (m.days[d] || 0) >= ACTIVE || m.freezeUsed[d];
    let n = 0, d = active(d0) ? d0 : d0 - 1;
    while (active(d)) { n++; d--; }
    return { n, today: active(d0), freezes: m.freezes || 0, best: Math.max(m.best || 0, n) };
  }
  /** On app start: cover yesterday with a freeze if the streak would break, and grant freezes for every full week. */
  function settle() {
    const m = st(), d0 = A.today(), y = d0 - 1;
    if ((m.days[y] || 0) < ACTIVE && !m.freezeUsed[y] && (m.freezes || 0) > 0) {
      let d = y - 1, before = 0; while ((m.days[d] || 0) >= ACTIVE || m.freezeUsed[d]) { before++; d--; }
      if (before >= 2) { m.freezes--; m.freezeUsed[y] = 1; m.note = { day: d0, txt: `יום אחד בלי תרגול כוסה ב״יום חופש״ – הרצף שלכם (${before} ימים) נשמר.` }; }
    }
    const gap = Object.keys(m.days).map(Number).filter(d => d < d0).sort((a, b) => b - a)[0];
    if (gap != null && d0 - gap >= 3 && !(m.note && m.note.day === d0)) m.note = { day: d0, txt: 'טוב שחזרתם! מתחילים בקטן: כמה שאלות היום, והקצב חוזר מעצמו.', back: true };
    A.save();
  }

  /* ---------- achievements ---------- */
  const BADGES = [
    ['first', '🌱', 'יוצאים לדרך', 'עניתם על השאלה הראשונה'],
    ['goal1', '🎯', 'יעד יומי', 'עמדתם ביעד היומי בפעם הראשונה'],
    ['s3', '🔥', '3 ימים ברצף', 'תרגלתם 3 ימים ברצף'],
    ['s7', '🔥', 'שבוע שלם', 'תרגלתם 7 ימים ברצף'],
    ['s21', '🔥', '21 ימים', 'שלושה שבועות ברצף – זה כבר הרגל'],
    ['s50', '🏆', '50 ימים', '50 ימים ברצף'],
    ['q100', '✏️', '100 שאלות', 'עניתם על 100 שאלות'],
    ['q500', '✏️', '500 שאלות', 'עניתם על 500 שאלות'],
    ['q2000', '🏅', '2,000 שאלות', 'עניתם על 2,000 שאלות'],
    ['w100', '📚', '100 מילים', 'למדתם 100 מילים (3 חזרות נכונות)'],
    ['w500', '📚', '500 מילים', 'למדתם 500 מילים'],
    ['w1500', '🎓', '1,500 מילים', 'למדתם 1,500 מילים'],
    ['sim', '📝', 'סימולציה ראשונה', 'סיימתם סימולציה מלאה'],
    ['amir', '🇬🇧', 'אמירנט ראשון', 'סיימתם סימולציית אמירנט מלאה'],
    ['place', '🧭', 'יודעים איפה עומדים', 'סיימתם מבחן מיקום באנגלית'],
    ['lessons', '🧠', 'כל השיטות', 'סיימתם את כל שיעורי השיטה באנגלית'],
    ['band', '📈', 'עלייה ברמה', 'ההערכה שלכם באמירנט עלתה לרמה גבוהה יותר'],
    ['fix20', '🪤', 'מתקנים טעויות', '20 שאלות יצאו ממחברת הטעויות אחרי 3 חזרות נכונות'],
    ['run10', '⚡', '10 ברצף', '10 תשובות נכונות ברצף בניסיון ראשון'],
    ['essay', '✍️', 'חיבור ראשון', 'כתבתם חיבור מלא בטיימר'],
  ];
  const B = Object.fromEntries(BADGES.map(b => [b[0], b]));
  let queue = [];   // celebrations waiting for a calm moment (not in the middle of a question)
  function award(id) {
    const m = st(); if (m.badges[id] || !B[id]) return;
    m.badges[id] = A.today(); A.save();
    queue.push({ kind: 'badge', id });
  }
  function count(k, by = 1) { const m = st(); m.cnt[k] = (m.cnt[k] || 0) + by; return m.cnt[k]; }

  /* ---------- XP ---------- */
  /** Adds XP for an event; checks the goal, level-ups and the badges that depend on totals. */
  function add(kind, extra = {}) {
    const m = st(), d = A.today(), before = todayXp(), lvBefore = level().n, x = XP[kind] || 0;
    if (!x) return;
    m.days[d] = before + x;
    if (kind === 'right' || kind === 'wrong') {
      const q = count('q'); if (q === 1) award('first'); if (q === 100) award('q100'); if (q === 500) award('q500'); if (q === 2000) award('q2000');
      const run = kind === 'right' ? count('run') : (m.cnt.run = 0); if (run === 10) award('run10');
    }
    if (kind === 'fixed' && count('fixed') === 20) award('fix20');
    if (kind === 'sim') award('sim');
    if (kind === 'amirSim') award('amir');
    if (kind === 'place') award('place');
    if (kind === 'essay') award('essay');
    if (before < m.goal && m.days[d] >= m.goal) {
      award('goal1');
      const s = streak().n;
      if (s % 7 === 0) m.freezes = Math.min(2, (m.freezes || 0) + 1);
      queue.push({ kind: 'goal', s });
    }
    const s = streak().n; m.best = Math.max(m.best || 0, s);
    if (s >= 3) award('s3'); if (s >= 7) award('s7'); if (s >= 21) award('s21'); if (s >= 50) award('s50');
    if (level().n > lvBefore) queue.push({ kind: 'level', n: level().n });
    if (extra.words != null) { if (extra.words >= 100) award('w100'); if (extra.words >= 500) award('w500'); if (extra.words >= 1500) award('w1500'); }
    A.save();
    pill();
  }
  /** Shows waiting celebrations, one at a time; call between questions or on summary screens. */
  function flush() {
    const e = queue.shift(); if (!e) return;
    let html;
    if (e.kind === 'goal') html = `<div class="cele">🎯</div><h2>עמדתם ביעד היומי!</h2><p class="muted">${e.s > 1 ? `${e.s} ימים ברצף. ` : ''}כל יום כזה הוא עוד צעד לציון שאתם רוצים.</p>`;
    else if (e.kind === 'level') { const L = level(); html = `<div class="cele">⭐</div><h2>עליתם לרמה ${e.n}</h2><p class="muted">${L.title}. המשיכו כך.</p>`; }
    else { const b = B[e.id]; html = `<div class="cele">${b[1]}</div><h2>${esc(b[2])}</h2><p class="muted">${esc(b[3])}</p>`; }
    A.sfx('done'); confetti();
    const d = A.ov(`${html}<button class="btn wide" data-close>מעולה</button>`, 'celebrate');
    d.addEventListener('click', () => { if (!document.querySelector('.ov')) setTimeout(flush, 250); });
  }
  function confetti() {
    const c = document.createElement('div'); c.className = 'confetti';
    const col = ['#3446C8', '#E8890C', '#17915A', '#FFB300', '#8C9BFF'];
    c.innerHTML = [...Array(36)].map((_, i) => `<i style="left:${Math.random() * 100}%;background:${col[i % col.length]};animation-delay:${Math.random() * .4}s;animation-duration:${1.4 + Math.random()}s;transform:rotate(${Math.random() * 360}deg)"></i>`).join('');
    document.body.appendChild(c); setTimeout(() => c.remove(), 2800);
  }

  /* ---------- widgets ---------- */
  /** SVG ring of today's XP against the goal. */
  function ring(size = 64) {
    const g = st().goal, x = todayXp(), p = Math.min(1, x / g), r = size / 2 - 6, C = 2 * Math.PI * r;
    return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-width="7"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${p >= 1 ? '#3FC383' : '#FFB300'}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${C * p} ${C}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
      <text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" fill="currentColor" font-size="${size / 4.2}" font-weight="800">${p >= 1 ? '✓' : Math.round(p * 100) + '%'}</text></svg>`;
  }
  /** The hero strip on the home screen: ring, streak, level. */
  function strip() {
    const s = streak(), L = level(), m = st();
    return `<div class="mstrip"><button class="mring" id="mgoal" aria-label="היעד היומי">${ring(62)}</button>
      <div class="grow"><div class="row" style="gap:14px"><span class="mstat"><b>🔥 ${s.n}</b><small>${s.n === 1 ? 'יום' : 'ימים'} ברצף</small></span><span class="mstat"><b>⭐ ${L.n}</b><small>${L.title}</small></span><span class="mstat"><b>${todayXp()}</b><small>מתוך ${m.goal} XP היום</small></span></div>
      <div class="bar thin" style="margin-top:8px"><i style="width:${Math.round(100 * L.cur / L.span)}%;background:#FFB300"></i></div></div></div>
      ${m.note && m.note.day === A.today() ? `<div class="mnote">🦉 ${esc(m.note.txt)}</div>` : ''}`;
  }
  /** A small XP counter in the top bar of practice screens. */
  function pill() { const p = document.getElementById('xpPill'); if (p) { p.textContent = `+${todayXp()} XP`; p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); } }
  const xpPill = () => `<span class="xp" id="xpPill">+${todayXp()} XP</span>`;

  /** Achievements and goal settings. */
  function screen(back) {
    const m = st(), s = streak(), L = level(), have = BADGES.filter(b => m.badges[b[0]]).length;
    const days = [...Array(28)].map((_, i) => A.today() - 27 + i);
    A.screen('הישגים', `<div class="card hero"><div class="row"><div>${ring(78)}</div><div class="grow"><div class="count">⭐ ${L.n}</div><div class="muted">${L.title} · ${total().toLocaleString('he-IL')} XP · עוד ${L.span - L.cur} לרמה הבאה</div></div></div></div>
      <div class="card"><h3>הרצף שלכם</h3><div class="row" style="gap:18px"><span class="mstat"><b>🔥 ${s.n}</b><small>עכשיו</small></span><span class="mstat"><b>${s.best}</b><small>השיא</small></span><span class="mstat"><b>🧊 ${s.freezes}</b><small>ימי חופש</small></span></div>
        <div class="cal">${days.map(d => `<i class="${(m.days[d] || 0) >= m.goal ? 'g' : (m.days[d] || 0) >= ACTIVE ? 'a' : m.freezeUsed[d] ? 'f' : ''}${d === A.today() ? ' t' : ''}"></i>`).join('')}</div>
        <p class="small muted">יום נחשב לרצף מ-${ACTIVE} XP. על כל שבוע של עמידה ביעד מקבלים ״יום חופש״ (עד 2) שמגן על הרצף ביום שפספסתם.</p></div>
      <div class="card"><h3>היעד היומי</h3><div class="seg" id="goal">${GOALS.map(([g, t, s2]) => `<button data-g="${g}" class="${m.goal === g ? 'on' : ''}">${t}<br><small>${g} XP · ${s2}</small></button>`).join('')}</div>
        <p class="small muted">תשובה נכונה ${XP.right} XP, תשובה שגויה ${XP.wrong} (גם טעות היא למידה), כרטיסיית מילים ${XP.card}, שיעור ${XP.lesson}, סימולציה ${XP.sim}.</p></div>
      <div class="sec-title">הישגים (${have}/${BADGES.length})</div>
      <div class="badges">${BADGES.map(b => `<div class="badge${m.badges[b[0]] ? ' on' : ''}"><span>${b[1]}</span><b>${esc(b[2])}</b><small>${esc(b[3])}</small></div>`).join('')}</div>`, { back });
    document.getElementById('goal').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; m.goal = +b.dataset.g; A.save(); screen(back); };
  }

  return { add, flush, ring, strip, screen, settle, award, streak, level, xpPill, todayXp, total, st, XP, BADGES };
})();
