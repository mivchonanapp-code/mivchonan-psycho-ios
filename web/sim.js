'use strict';
/* Simulations of the paper test: writing task (optional) + five 20-minute sections in a seeded order, free movement and flags
   inside a section, a bubble-sheet overview, a 5-minute warning, no return to a closed section, pause/resume from the saved
   state. Sprints = one section. AMIRNET placement and simulations live in amir.js. */
const SIM = (() => {
  const { esc, pick } = U;
  const $ = s => document.querySelector(s);
  const FULL = 6, SPRINTS = 10, SEC = 20 * 60, WRITE = 30 * 60;
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`;
  const S = () => A.S;
  let cache = null;   // built questions of the running test (regenerated from the seed after a restart)
  const free = (kind, n) => ACCESS.unlocked() || n === 1;

  function build(run) {
    if (cache && cache.key === `${run.kind}${run.dom || ''}${run.n}`) return cache.t;
    const t = run.kind === 'full' ? QG.fullTest(run.n) : QG.sprint(run.dom, run.n);
    cache = { key: `${run.kind}${run.dom || ''}${run.n}`, t };
    return t;
  }
  const valid = run => !!run && run.sig === QG.signature() && run.kind !== 'amir';

  /* ---------- hub ---------- */
  function hub() {
    A.tab = 'tests';
    const done = (kind, n, dom) => S().sims.filter(s => s.kind === kind && s.n === n && (s.dom || '') === (dom || '')).slice(-1)[0];
    const row = (kind, n, dom, title, sub) => {
      const d = done(kind, n, dom), lock = !free(kind, n), cur = S().run && S().run.kind === kind && S().run.n === n && (S().run.dom || '') === (dom || '');
      return `<button class="li" data-k="${kind}" data-n="${n}" data-dom="${dom || ''}"><div class="ic">${lock ? '🔒' : cur ? '⏸' : d ? '✓' : n}</div><div class="grow"><div class="t">${title}</div>
        <div class="s">${cur ? 'בתהליך – להמשך' : d ? d.summary : sub}</div></div><div class="end">${lock ? '<span class="lock">מלאה</span>' : '›'}</div></button>`;
    };
    const psy = S().track !== 'amir';
    A.screen('מבחנים', `${psy ? '' : `<div class="sec-title">אנגלית – אמירנט</div>
      <button class="li" data-k="aplace" data-n="1"><div class="ic">🧭</div><div class="grow"><div class="t">מבחן מיקום</div><div class="s">15 דקות, מסתגל · הערכת רמת אמירנט</div></div><div class="end">›</div></button>
      <button class="li" data-k="asims" data-n="1"><div class="ic">⏱</div><div class="grow"><div class="t">סימולציות אמירנט</div><div class="s">${AMIR.SIM.count} מבחנים מלאים ומסתגלים${AMIR.st().run ? ' · אחת בתהליך' : ''}</div></div><div class="end">›</div></button>`}
      <div class="${psy ? '' : 'hide'}">
      <div class="card small"><b>איך זה בנוי:</b> כמו הבחינה בכתב – מטלת כתיבה (אפשר לדלג), ואז חמישה פרקים של 20 דקות בסדר משתנה: 2 מילוליים (23 שאלות), 2 כמותיים (20 שאלות) ופרק ״ניסיוני״ נוסף. בתוך פרק אפשר לנוע ולסמן שאלות לחזרה; לפרק שהסתיים אי אפשר לחזור.</div>
      <div class="sec-title">סימולציות מלאות (כשעתיים וחצי)</div>
      ${[...Array(FULL)].map((_, i) => row('full', i + 1, '', `סימולציה ${i + 1}`, 'כתיבה + 5 פרקים')).join('')}
      <div class="sec-title">ספרינט – פרק אחד, 20 דקות</div>
      <div class="seg" id="sdom" style="margin-bottom:10px"><button data-d="verbal" class="on">חשיבה מילולית</button><button data-d="quant">חשיבה כמותית</button></div>
      <div id="sprints"></div>
      </div>${psy ? `<div class="sec-title">אנגלית – אמירנט</div>
      <button class="li" data-k="aplace" data-n="1"><div class="ic">🧭</div><div class="grow"><div class="t">מבחן מיקום</div><div class="s">15 דקות, מסתגל · הערכת רמת אמירנט</div></div><div class="end">›</div></button>
      <button class="li" data-k="asims" data-n="1"><div class="ic">⏱</div><div class="grow"><div class="t">סימולציות אמירנט</div><div class="s">${AMIR.SIM.count} מבחנים מלאים ומסתגלים${AMIR.st().run ? ' · אחת בתהליך' : ''}</div></div><div class="end">›</div></button>` : ''}
      ${S().sims.length ? `<div class="sec-title">היסטוריה</div>${S().sims.slice(-8).reverse().map(s => `<div class="li"><div class="ic">${s.kind === 'full' ? '📝' : s.kind === 'amir' ? 'En' : '⏱'}</div><div class="grow"><div class="t">${s.title}</div><div class="s">${s.summary} · ${dateStr(s.day)}</div></div></div>`).join('')}` : ''}`, { tabs: true });
    let dom = 'verbal';
    const fill = () => { $('#sprints').innerHTML = [...Array(SPRINTS)].map((_, i) => row('sprint', i + 1, dom, `ספרינט ${dom === 'verbal' ? 'מילולי' : 'כמותי'} ${i + 1}`, dom === 'verbal' ? '23 שאלות · 20 דקות' : '20 שאלות · 20 דקות')).join(''); };
    fill();
    $('#sdom').onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; dom = b.dataset.d; document.querySelectorAll('#sdom button').forEach(x => x.classList.toggle('on', x === b)); fill(); };
    $('#app').onclick = e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const kind = b.dataset.k, n = +b.dataset.n, d = b.dataset.dom || null;
      if (kind === 'aplace') { AMIR.placeIntro(hub); return; }
      if (kind === 'asims') { AMIR.simHub(hub); return; }
      if (!free(kind, n)) { A.locked(kind === 'full' ? `סימולציה ${n}` : `ספרינט ${n}`, hub); return; }
      const r = S().run;
      if (r && r.kind === kind && r.n === n && (r.dom || null) === d && valid(r)) { resume(); return; }
      intro(kind, n, d);
    };
  }
  const dateStr = d => { const x = new Date(d * 86400000); return `${x.getUTCDate()}.${x.getUTCMonth() + 1}`; };
  function pickSprint(back) {
    const d = A.ov(`<h2>ספרינט – פרק אחד</h2><p class="muted">20 דקות בתנאי בחינה. איזה תחום?</p><div class="btns"><button class="btn" data-d="verbal">מילולי</button><button class="btn" data-d="quant">כמותי</button></div>`);
    d.onclick = e => {
      const b = e.target.closest('[data-d]'); if (!b) return;
      A.closeOv();
      const dom = b.dataset.d, doneN = S().sims.filter(s => s.kind === 'sprint' && s.dom === dom).map(s => s.n);
      let n = 1; while (doneN.includes(n) && n < SPRINTS) n++;
      if (!free('sprint', n)) n = 1;
      intro('sprint', n, dom);
    };
  }

  /* ---------- start ---------- */
  function intro(kind, n, dom) {
    const full = kind === 'full';
    A.screen(full ? `סימולציה ${n}` : `ספרינט ${dom === 'verbal' ? 'מילולי' : 'כמותי'} ${n}`, `
      <div class="card"><h3>לפני שמתחילים</h3><ul class="steps">
        ${full ? '<li>מטלת כתיבה – 30 דקות (אפשר לכתוב באפליקציה, על דף, או לדלג).</li><li>חמישה פרקים של 20 דקות, ברצף. אחד מהם ״ניסיוני״ – כמו בבחינה, לא תדעו איזה עד הסוף.</li>' : `<li>${dom === 'verbal' ? '23 שאלות: אנלוגיות, הבנה והסקה (כולל 3 השלמות משפטים) וקטע קריאה' : '20 שאלות: שאלות ובעיות, וגוש של 4 שאלות על תרשים'} – 20 דקות.</li>`}
        <li>בתוך פרק אפשר לעבור בין שאלות ולסמן ⚑ לחזרה. כשהזמן נגמר, הפרק נסגר.</li>
        <li>אין הורדה על טעות – אל תשאירו שאלה בלי תשובה.</li>
        <li>בלי מחשבון. טיוטה – על דף.</li></ul></div>
      ${full ? `<div class="card"><label class="chk" style="border:0"><input type="checkbox" id="wr" checked><span>להתחיל במטלת הכתיבה</span></label>
      <label class="chk" style="border:0"><input type="checkbox" id="strict"><span>מצב קפדני: השעון ממשיך גם כשיוצאים מהאפליקציה, כמו ביום הבחינה</span></label></div>` : ''}
      <button class="btn wide" id="go">התחלה</button>`, { back: hub });
    $('#go').onclick = () => {
      const run = { kind, n, dom, sig: QG.signature(), strict: full && $('#strict').checked, phase: full && $('#wr').checked ? 'writing' : 'sec', si: 0, wtext: '', wleft: WRITE, wpaper: false, started: Date.now(), last: Date.now() };
      const t = build(run);
      run.secs = t.secs.map(s => ({ dom: s.dom, exp: !!s.exp, ans: s.qs.map(() => -1), flag: s.qs.map(() => 0), t: s.qs.map(() => 0), left: SEC, cur: 0 }));
      S().run = run; A.save();
      next();
    };
  }
  function resume() {
    const run = S().run;
    if (!valid(run)) { S().run = null; A.save(); A.toast('המבחן השמור היה מגרסה קודמת של השאלות, ולכן נמחק.'); hub(); return; }
    if (run.strict) {   // the clock kept running while away
      const away = Math.floor((Date.now() - run.last) / 1000);
      if (run.phase === 'writing') run.wleft -= away; else if (run.phase === 'sec') run.secs[run.si].left -= away;
    }
    next();
  }
  function next() {
    const run = S().run;
    if (run.phase === 'writing') { if (run.wleft <= 0) { run.phase = 'sec'; next(); return; } writing(); return; }
    if (run.si >= run.secs.length) { finish(); return; }
    if (run.secs[run.si].left <= 0) { run.si++; run.phase = 'gap'; }
    if (run.si >= run.secs.length) { finish(); return; }
    if (run.phase === 'gap') { gap(); return; }
    section();
  }
  const quit = () => {
    const d = A.ov(`<h2>לצאת מהמבחן?</h2><p class="muted">המצב נשמר${S().run.strict ? ', והשעון ממשיך לרוץ (מצב קפדני)' : ' והשעון נעצר'}. אפשר להמשיך מאותה נקודה ממסך הבית.</p>
      <div class="btns"><button class="btn" id="y">יציאה</button><button class="btn sec" data-close>להמשיך</button></div><button class="btn ghost wide" id="drop" style="margin-top:8px;color:var(--bad)">לבטל את המבחן לגמרי</button>`);
    d.querySelector('#y').onclick = () => { S().run.last = Date.now(); A.save(); A.closeOv(); hub(); };
    d.querySelector('#drop').onclick = () => { S().run = null; A.save(); A.closeOv(); hub(); };
  };

  /* ---------- writing task ---------- */
  function writing() {
    const run = S().run, W = BANK.writing || { prompts: [] }, t = build(run), p = W.prompts[t.prompt] || W.prompts[0];
    A.screen('מטלת כתיבה', `<div class="card"><div class="small muted">נושא החיבור</div><p style="margin:6px 0 0;line-height:1.75">${esc(p ? p.text : '')}</p></div>
      <div class="row small muted" style="margin-bottom:6px"><span id="wc" class="grow"></span><label><input type="checkbox" id="paper" ${run.wpaper ? 'checked' : ''}> כותבים על דף</label></div>
      <textarea class="essay ${run.wpaper ? 'hide' : ''}" id="essay" placeholder="כתבו כאן את החיבור. בבחינה: לפחות 25 שורות; חיבורים טובים הם בדרך כלל 30–40 שורות (בערך 300–450 מילים).">${esc(run.wtext)}</textarea>
      <button class="btn wide" id="done" style="margin-top:12px">סיום הכתיבה</button>`, { back: quit, right: `<span class="clock" id="clk">${mmss(run.wleft)}</span>` });
    const ta = $('#essay'), wc = () => { const n = (ta.value.match(/\S+/g) || []).length; $('#wc').textContent = `${n} מילים · כ-${Math.round(n / 10)} שורות בכתב יד`; };
    wc();
    ta.oninput = () => { run.wtext = ta.value; wc(); };
    $('#paper').onchange = e => { run.wpaper = e.target.checked; ta.classList.toggle('hide', run.wpaper); };
    const endW = () => { run.phase = 'sec'; run.last = Date.now(); A.save(); next(); };
    $('#done').onclick = () => {
      const d = A.ov(`<h2>לסיים את הכתיבה?</h2><p class="muted">נשארו ${mmss(run.wleft)} דקות.</p><div class="btns"><button class="btn" id="y">סיום</button><button class="btn sec" data-close>להמשיך לכתוב</button></div>`);
      d.querySelector('#y').onclick = () => { A.closeOv(); endW(); };
    };
    let k = 0;
    A.timers.push(setInterval(() => {
      run.wleft--; run.last = Date.now();
      const c = $('#clk'); if (c) { c.textContent = mmss(run.wleft); c.classList.toggle('low', run.wleft <= 300); }
      if (run.wleft === 300) A.toast('נשארו 5 דקות');
      if (++k % 5 === 0) A.save();
      if (run.wleft <= 0) { A.toast('הזמן לכתיבה נגמר'); endW(); }
    }, 1000));
  }

  /* ---------- a section ---------- */
  function section() {
    const run = S().run, t = build(run), sec = run.secs[run.si], qs = t.secs[run.si].qs, dom = sec.dom;
    let cur = sec.cur, t0 = Date.now();
    const total = run.secs.length;
    const title = `${total > 1 ? `פרק ${run.si + 1}/${total} · ` : ''}${dom === 'verbal' ? 'מילולי' : 'כמותי'}`;
    A.screen(title, `<div id="qv"></div><div style="height:76px"></div>`, { back: quit, right: `${dom === 'quant' ? '<button class="ibtn" id="fx" aria-label="דף נוסחאות">ƒ</button>' : ''}<button class="ibtn" id="sh" aria-label="טופס התשובות">▦</button><span class="clock" id="clk">${mmss(sec.left)}</span>` });
    const act = document.createElement('div');
    act.className = 'actions';
    act.innerHTML = `<button class="btn sec" id="prev">הקודמת</button><button class="btn sec flagbtn" id="flag" style="flex:.6">⚑</button><button class="btn" id="nxt">הבאה</button>`;
    $('#app .screen').appendChild(act);
    const spend = () => { sec.t[cur] += Math.round((Date.now() - t0) / 1000); t0 = Date.now(); };
    const show = i => {
      spend(); cur = sec.cur = i;
      const q = qs[i];
      $('#qv').innerHTML = `<div class="qhead"><span>שאלה ${i + 1} מתוך ${qs.length}</span><span class="pill">${QG.T[q.type].name}</span></div>${A.qHtml(q, { sim: true })}`;
      document.querySelectorAll('#qv .opt').forEach((o, k) => o.classList.toggle('sel', sec.ans[i] === k));
      $('#flag').classList.toggle('on', !!sec.flag[i]);
      $('#prev').disabled = i === 0;
      $('#nxt').textContent = i === qs.length - 1 ? 'סיום הפרק' : 'הבאה';
      $('#app .scroll').scrollTop = 0;
    };
    $('#qv').onclick = e => {
      const o = e.target.closest('.opt'); if (!o) return;
      const k = +o.dataset.i; sec.ans[cur] = sec.ans[cur] === k ? -1 : k; A.sfx('tap');
      document.querySelectorAll('#qv .opt').forEach((x, j) => x.classList.toggle('sel', sec.ans[cur] === j));
      A.save();
    };
    $('#prev').onclick = () => cur > 0 && show(cur - 1);
    $('#nxt').onclick = () => (cur < qs.length - 1 ? show(cur + 1) : endAsk());
    $('#flag').onclick = () => { sec.flag[cur] = sec.flag[cur] ? 0 : 1; $('#flag').classList.toggle('on', !!sec.flag[cur]); A.save(); };
    $('#fx') && ($('#fx').onclick = () => drawer(A.formulaHtml()));
    $('#sh').onclick = () => sheet();
    function sheet() {
      const d = drawer(`<div class="row" style="margin-bottom:10px"><b class="grow">טופס התשובות</b><span class="small muted">${sec.ans.filter(a => a >= 0).length}/${qs.length} סומנו</span></div>
        <div class="sheet">${qs.map((_, i) => `<button data-q="${i}" class="${sec.ans[i] >= 0 ? 'ans' : ''} ${sec.flag[i] ? 'flag' : ''} ${i === cur ? 'cur' : ''}">${i + 1}</button>`).join('')}</div>
        <button class="btn wide" id="endsec" style="margin-top:14px">סיום הפרק</button>`);
      d.onclick = e => { const b = e.target.closest('[data-q]'); if (b) { d.remove(); show(+b.dataset.q); } if (e.target.id === 'endsec') { d.remove(); endAsk(); } if (e.target === d) d.remove(); };
    }
    function endAsk() {
      const blank = sec.ans.filter(a => a < 0).length, fl = sec.flag.filter(Boolean).length;
      const d = A.ov(`<h2>לסיים את הפרק?</h2><p class="muted">${blank ? `<b>${blank} שאלות בלי תשובה.</b> אין הורדה על טעות – כדאי לסמן תשובה בכל שאלה. ` : ''}${fl ? `${fl} שאלות מסומנות לחזרה. ` : ''}אחרי הסיום אי אפשר לחזור לפרק הזה.</p>
        <div class="btns"><button class="btn" id="y">סיום הפרק</button><button class="btn sec" data-close>חזרה לפרק</button></div>`);
      d.querySelector('#y').onclick = () => { A.closeOv(); close(); };
    }
    function close() { spend(); sec.left = Math.min(sec.left, 0) || 0; sec.closed = 1; run.si++; run.phase = 'gap'; run.last = Date.now(); A.save(); next(); }
    let k = 0;
    A.timers.push(setInterval(() => {
      sec.left--; run.last = Date.now();
      const c = $('#clk'); if (c) { c.textContent = mmss(sec.left); c.classList.toggle('low', sec.left <= 300); }
      if (sec.left === 300) { A.toast('נשארו 5 דקות לסיום הפרק'); A.buzz(80); }
      if (++k % 5 === 0) { spend(); A.save(); }
      if (sec.left <= 0) { A.closeOv(); document.querySelectorAll('.drawer').forEach(x => x.remove()); A.toast('הזמן נגמר – הפרק נסגר'); close(); }
    }, 1000));
    show(cur);
  }
  function drawer(html) {
    document.querySelectorAll('.drawer').forEach(x => x.remove());
    const d = document.createElement('div'); d.className = 'drawer'; d.innerHTML = `<div class="panel">${html}</div>`;
    d.addEventListener('click', e => { if (e.target === d) d.remove(); });
    document.body.appendChild(d); return d;
  }
  function gap() {
    const run = S().run, nxt = run.secs[run.si];
    A.screen('בין הפרקים', `<div class="card hero"><div class="muted">הפרק הסתיים.</div><h2 style="margin-top:6px">הבא: פרק ${run.si + 1} מתוך ${run.secs.length}</h2></div>
      <div class="card">${nxt.dom === 'verbal' ? 'חשיבה מילולית · 23 שאלות · 20 דקות' : 'חשיבה כמותית · 20 שאלות · 20 דקות'}${run.si >= 3 && run.kind === 'full' ? '<p class="small muted">בבחינה עצמה אסור לצאת מהחדר בשני הפרקים האחרונים – גם לא לשירותים.</p>' : ''}</div>
      <button class="btn wide" id="go">התחלת הפרק</button>`, { back: quit });
    $('#go').onclick = () => { run.phase = 'sec'; A.save(); next(); };
  }

  /* ---------- results ---------- */
  function finish() {
    const run = S().run, t = build(run);
    const res = run.secs.map((sec, i) => {
      const qs = t.secs[i].qs, right = qs.filter((q, k) => sec.ans[k] === q.answer).length;
      return { dom: sec.dom, exp: sec.exp, right, n: qs.length, blank: sec.ans.filter(a => a < 0).length, time: sec.t.reduce((a, b) => a + b, 0) };
    });
    // stats feed practice levels? No — simulations never change levels; they feed type accuracy and traps.
    const types = {};
    run.secs.forEach((sec, i) => t.secs[i].qs.forEach((q, k) => {
      const ok = sec.ans[k] === q.answer;
      (types[q.type] = types[q.type] || [0, 0])[1]++; if (ok) types[q.type][0]++;
      if (!ok && sec.ans[k] >= 0 && q.traps[sec.ans[k]]?.tag) S().traps[q.traps[sec.ans[k]].tag] = (S().traps[q.traps[sec.ans[k]].tag] || 0) + 1;
      if (!ok) A.addMistake(q);
    }));
    const scored = res.filter(r => !r.exp), sum = d => scored.filter(r => r.dom === d).reduce((a, r) => [a[0] + r.right, a[1] + r.n], [0, 0]);
    const v = sum('verbal'), qd = sum('quant');
    const summary = run.kind === 'full' ? `מילולי ${v[0]}/${v[1]} · כמותי ${qd[0]}/${qd[1]}` : `${res[0].right}/${res[0].n} נכונות`;
    const title = run.kind === 'full' ? `סימולציה ${run.n}` : `ספרינט ${run.dom === 'verbal' ? 'מילולי' : 'כמותי'} ${run.n}`;
    const rec = { kind: run.kind, n: run.n, dom: run.dom, day: A.today(), title, summary, res, types, review: run.secs.map(s => ({ ans: s.ans, t: s.t })), wtext: run.wtext, wrote: run.phase !== 'sec' || !!run.wtext };
    S().sims.push(rec); if (S().sims.length > 60) S().sims.shift();
    A.bump(res.reduce((a, r) => a + r.n - r.blank, 0));
    S().run = null; cache = { key: `${run.kind}${run.dom || ''}${run.n}`, t }; A.save(); A.sfx('done');
    MOTIV.add(run.kind === 'full' ? 'sim' : 'section');
    results(rec, t);
    setTimeout(MOTIV.flush, 600);
  }
  /** Pace analysis: time sinks (> 2× budget), cheap points lost (first third of a section wrong), blanks. */
  function results(rec, t = null) {
    t = t || (rec.kind === 'full' ? QG.fullTest(rec.n) : QG.sprint(rec.dom, rec.n));
    const rows = rec.res.map((r, i) => {
      const qs = t.secs[i].qs, rv = rec.review[i], budget = QG.BUDGET[r.dom];
      const sinks = qs.filter((q, k) => rv.t[k] > 2 * budget).length, easyMiss = qs.filter((q, k) => k < qs.length / 3 && rv.ans[k] !== q.answer).length;
      return `<div class="card"><div class="row"><b class="grow">פרק ${i + 1} · ${r.dom === 'verbal' ? 'מילולי' : 'כמותי'}${r.exp ? ' <span class="pill warn">״ניסיוני״</span>' : ''}</b><span class="count" style="font-size:1.4em">${r.right}/${r.n}</span></div>
        <div class="bar" style="margin:8px 0"><i style="width:${Math.round(100 * r.right / r.n)}%"></i></div>
        <div class="small muted">${Math.round(r.time / 60)} דק׳ בשימוש${r.blank ? ` · <b style="color:var(--bad)">${r.blank} בלי תשובה</b>` : ''}${sinks ? ` · ${sinks} שאלות ״בולעות זמן״ (מעל ${2 * budget} שנ׳)` : ''}${easyMiss ? ` · ${easyMiss} טעויות בשליש הראשון (השאלות הקלות)` : ''}</div>
        <button class="btn sec wide" data-rev="${i}" style="margin-top:10px">מעבר על השאלות</button></div>`;
    }).join('');
    const tips = [];
    const blanks = rec.res.reduce((a, r) => a + r.blank, 0);
    if (blanks) tips.push(`השארתם ${blanks} שאלות בלי תשובה. בניחוש בין 4 אפשרויות צפויה תשובה נכונה אחת לכל 4 – אין סיבה לוותר עליהן.`);
    const typeLine = Object.entries(rec.types).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).map(([k, [ok, n]]) => `<div class="row" style="padding:3px 0"><span class="grow">${QG.T[k].name}</span><span class="small">${ok}/${n}</span></div>`).join('');
    A.screen(rec.title, `<div class="card hero"><div class="muted small">תוצאה גולמית (לא ציון משוער)</div><div class="count" style="font-size:1.6em;margin-top:4px">${rec.summary}</div>
      ${rec.kind === 'full' ? '<div class="small muted" style="margin-top:6px">הפרק ה״ניסיוני״ לא נכלל בסיכום.</div>' : ''}</div>
      ${tips.map(x => `<div class="card small">💡 ${x}</div>`).join('')}
      ${rows}
      <div class="card"><h3>לפי סוג שאלה</h3>${typeLine}</div>
      ${rec.wrote && rec.kind === 'full' ? `<button class="btn sec wide" id="selfw">הערכה עצמית של החיבור</button>` : ''}
      <p class="small muted">כל השאלות שטעיתם בהן נכנסו למחברת הטעויות.</p>`, { back: hub });
    $('#app').onclick = e => { const b = e.target.closest('[data-rev]'); if (b) review(rec, t, +b.dataset.rev, 0); };
    $('#selfw') && ($('#selfw').onclick = () => MORE.selfAssess(rec.wtext, () => results(rec, t)));
  }
  function review(rec, t, si, i) {
    const qs = t.secs[si].qs, rv = rec.review[si], q = qs[i], a = rv.ans[i];
    A.screen(`פרק ${si + 1} · שאלה ${i + 1}/${qs.length}`, `<div class="qhead"><span class="pill">${QG.T[q.type].name}</span><span class="small muted">${rv.t[i]} שנ׳</span>
      ${a < 0 ? '<span class="pill bad">בלי תשובה</span>' : a === q.answer ? '<span class="pill ok">נכון</span>' : '<span class="pill bad">לא נכון</span>'}</div>
      ${A.qHtml(q)}${a >= 0 && a !== q.answer ? `<div class="fb bad">${A.trapHtml(q.traps[a]) || 'לא נכון.'}</div>` : ''}${A.solution(q)}
      <div class="sheet" style="margin-top:12px">${qs.map((x, k) => `<button data-q="${k}" class="${rv.ans[k] === x.answer ? 'r' : 'w'} ${k === i ? 'cur' : ''}">${k + 1}</button>`).join('')}</div><div style="height:70px"></div>`, { back: () => results(rec, t) });
    document.querySelectorAll('.opt').forEach((o, k) => { o.classList.toggle('right', k === q.answer); o.classList.toggle('wrong', k === a && a !== q.answer); });
    const act = document.createElement('div'); act.className = 'actions';
    act.innerHTML = `<button class="btn sec" id="p" ${i ? '' : 'disabled'}>הקודמת</button><button class="btn" id="n" ${i < qs.length - 1 ? '' : 'disabled'}>הבאה</button>`;
    $('#app .screen').appendChild(act);
    $('#p').onclick = () => review(rec, t, si, i - 1); $('#n').onclick = () => review(rec, t, si, i + 1);
    document.querySelector('.sheet').onclick = e => { const b = e.target.closest('[data-q]'); if (b) review(rec, t, si, +b.dataset.q); };
  }

  return { hub, pickSprint, resume, valid, results };
})();
