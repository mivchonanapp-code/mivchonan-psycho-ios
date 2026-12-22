'use strict';
/* Verbal reasoning, logic items in the spirit of "הבנה והסקה": rules with "if…then" (selection), "all / some / none" (three groups)
   and ordering (books on a shelf). Every item is brute-forced over all models: the keyed option is the only one that is
   entailed (must) / impossible (cannot) / possible (could), so exactly one answer is defensible. */
const GL = (() => {
  const { R, pick, shuffle, T, opts, trap } = U;
  const q = (stem, o, explain, more = {}) => (o ? { stem, ...o, explain, ...more } : null);
  const ASK = { must: 'איזו מהטענות הבאות נכונה בהכרח?', cannot: 'איזו מהטענות הבאות אינה יכולה להיות נכונה?', could: 'איזו מהטענות הבאות יכולה להיות נכונה?' };

  /* ---------- 1. if-then rules about who is chosen ---------- */
  const PEOPLE = [['רון', 'm'], ['מיכל', 'f'], ['עומר', 'm'], ['נועה', 'f'], ['אורי', 'm'], ['שירה', 'f'], ['איתי', 'm'], ['יעל', 'f'], ['דניאל', 'm'], ['גלית', 'f']];
  const chosen = (p, v) => `${p[0]} ${v ? '' : 'לא '}${p[1] === 'f' ? 'נבחרה' : 'נבחר'}`;
  function cond(L) {
    const ppl = shuffle(PEOPLE).slice(0, 4), n = 4;
    const lits = []; for (let i = 0; i < n; i++) lits.push([i, true], [i, false]);
    const nRules = L === 1 ? 2 : 3, rules = [];
    for (let k = 0; k < nRules; k++) {
      const a = pick(lits), b = pick(lits); if (a[0] === b[0]) return null;
      rules.push([a, b]);
    }
    const fact = pick(lits);
    const holds = (m, [i, v]) => m[i] === v;
    const models = [];
    for (let mask = 0; mask < 16; mask++) {
      const m = [0, 1, 2, 3].map(i => !!(mask >> i & 1));
      if (holds(m, fact) && rules.every(([a, b]) => !holds(m, a) || holds(m, b))) models.push(m);
    }
    if (models.length < 2 || models.length > 6) return null;
    const cls = s => { const r = models.map(s.f); return r.every(Boolean) ? 'must' : r.some(Boolean) ? 'could' : 'cannot'; };
    const litS = ([i, v]) => ({ text: chosen(ppl[i], v), f: m => m[i] === v, lit: [i, v] });
    const pool = lits.filter(([i]) => i !== fact[0]).map(litS);
    const ruleTexts = rules.map(([a, b]) => `אם ${chosen(ppl[a[0]], a[1])}, ${chosen(ppl[b[0]], b[1])}`);
    rules.forEach(([a, b]) => {   // the classic wrong readings of each rule: converse and inverse
      pool.push({ text: `אם ${chosen(ppl[b[0]], b[1])}, ${chosen(ppl[a[0]], a[1])}`, f: m => !holds(m, b) || holds(m, a), conv: true, ante: { f: m => holds(m, b) } });
      pool.push({ text: `אם ${chosen(ppl[a[0]], !a[1])}, ${chosen(ppl[b[0]], !b[1])}`, f: m => !holds(m, [a[0], !a[1]]) || holds(m, [b[0], !b[1]]), conv: true, ante: { f: m => holds(m, [a[0], !a[1]]) } });
    });
    const ask = L === 1 ? 'must' : pick(['must', 'must', 'cannot', 'could']);
    const fits = s => (ask === 'could' ? cls(s) !== 'cannot' : cls(s) === ask);   // a necessary statement can also be true
    // conditionals only as "must" distractors, and only when their "if" part can go either way (no vacuous truths)
    const live = s => !s.conv || (ask === 'must' && s.ante && cls(s.ante) === 'could');
    const right = pool.filter(s => s.lit && fits(s)), wrong = pool.filter(s => !fits(s) && !ruleTexts.includes(s.text) && live(s));
    if (!right.length || wrong.length < 3) return null;
    const ans = pick(right);
    const w = shuffle(wrong).sort((x, y) => (y.conv ? 1 : 0) - (x.conv ? 1 : 0)).slice(0, 3);
    // derivation by propagation (modus ponens / tollens) for the explanation
    const known = new Map([[fact[0], fact[1]]]), steps = [`ידוע ש${chosen(ppl[fact[0]], fact[1])}.`];
    for (let changed = true; changed;) {
      changed = false;
      rules.forEach(([a, b], k) => {
        const rs = `כלל ${k + 1}`;
        if (known.get(a[0]) === a[1] && !known.has(b[0])) { known.set(b[0], b[1]); steps.push(`לפי ${rs}: ${chosen(ppl[b[0]], b[1])}.`); changed = true; }
        if (known.has(b[0]) && known.get(b[0]) !== b[1] && !known.has(a[0])) { known.set(a[0], !a[1]); steps.push(`לפי ${rs} (מהסוף להתחלה): אילו ${chosen(ppl[a[0]], a[1])}, היה צריך להתקיים ש${chosen(ppl[b[0]], b[1])} – לכן ${chosen(ppl[a[0]], !a[1])}.`); changed = true; }
      });
    }
    const stem = `לצוות נבחרים חברים לפי הכללים הבאים:<ol class="rules">${rules.map(([a, b]) => `<li>אם ${chosen(ppl[a[0]], a[1])}, ${chosen(ppl[b[0]], b[1])}.</li>`).join('')}</ol>ידוע ש${chosen(ppl[fact[0]], fact[1])}. ${ASK[ask]}`;
    const convTrap = s => s.conv && ask === 'must';
    return q(stem, opts(T(ans.text), w.map(s => trap(T(s.text), convTrap(s) ? 'logic_conv' : null, convTrap(s) ? '״אם א׳ אז ב׳״ אינו אומר ״אם ב׳ אז א׳״ ואינו אומר ״אם לא א׳ אז לא ב׳״.' : cls(s) === 'must' ? 'זה נכון בהכרח – לכן זו לא התשובה לשאלה הזו.' : cls(s) === 'could' ? 'זה ייתכן, אבל לא בהכרח.' : 'זה סותר את הנתונים.'))),
      [...steps, ask === 'must' ? 'רק התשובה הנבחרת נובעת מהנתונים בכל מקרה.' : ask === 'cannot' ? 'התשובה הנבחרת סותרת את מה שהוסק.' : 'רק התשובה הנבחרת אינה סותרת את מה שהוסק.']);
  }

  /* ---------- 2. all / some / none over three groups (Venn models) ---------- */
  const GROUPS = [
    [{ s: 'חברי חוג התיאטרון', from: 'מחברי חוג התיאטרון', p: 'חברים בחוג התיאטרון', sg: 'חבר בחוג התיאטרון' }, { s: 'תלמידי מגמת הביולוגיה', from: 'מתלמידי מגמת הביולוגיה', p: 'לומדים במגמת הביולוגיה', sg: 'לומד במגמת הביולוגיה' }, { s: 'המתנדבים בספרייה', from: 'מהמתנדבים בספרייה', p: 'מתנדבים בספרייה', sg: 'מתנדב בספרייה' }],
    [{ s: 'עובדי החברה', from: 'מעובדי החברה', p: 'עובדים בחברה', sg: 'עובד בחברה' }, { s: 'דוברי הספרדית', from: 'מדוברי הספרדית', p: 'דוברים ספרדית', sg: 'דובר ספרדית' }, { s: 'בעלי רישיון הנהיגה', from: 'מבעלי רישיון הנהיגה', p: 'בעלי רישיון נהיגה', sg: 'בעל רישיון נהיגה' }],
    [{ s: 'משתתפי הכנס', from: 'ממשתתפי הכנס', p: 'משתתפים בכנס', sg: 'משתתף בכנס' }, { s: 'חברי האגודה', from: 'מחברי האגודה', p: 'חברים באגודה', sg: 'חבר באגודה' }, { s: 'המרצים באוניברסיטה', from: 'מהמרצים באוניברסיטה', p: 'מרצים באוניברסיטה', sg: 'מרצה באוניברסיטה' }],
    [{ s: 'הרצים במרתון', from: 'מהרצים במרתון', p: 'רצים במרתון', sg: 'רץ במרתון' }, { s: 'תושבי העיר', from: 'מתושבי העיר', p: 'גרים בעיר', sg: 'גר בעיר' }, { s: 'חברי מועדון השחייה', from: 'מחברי מועדון השחייה', p: 'חברים במועדון השחייה', sg: 'חבר במועדון השחייה' }],
  ];
  const FORMS = {
    all: (X, Y) => `כל ${X.s} ${Y.p}`, some: (X, Y) => `חלק ${X.from} ${Y.p}`,
    none: (X, Y) => `אף אחד ${X.from} אינו ${Y.sg}`, somenot: (X, Y) => `חלק ${X.from} אינם ${Y.p}`,
  };
  // model = set of non-empty regions; region r has bits (A,B,C); every group non-empty
  const inG = (r, g) => !!(r >> g & 1);
  const TEST = {
    all: (M, x, y) => M.every(r => !inG(r, x) || inG(r, y)), some: (M, x, y) => M.some(r => inG(r, x) && inG(r, y)),
    none: (M, x, y) => M.every(r => !(inG(r, x) && inG(r, y))), somenot: (M, x, y) => M.some(r => inG(r, x) && !inG(r, y)),
  };
  const ALLMODELS = (() => {
    const out = [];
    for (let mask = 1; mask < 256; mask++) {
      const M = []; for (let r = 1; r < 8; r++) if (mask >> r & 1) M.push(r);
      if ([0, 1, 2].every(g => M.some(r => inG(r, g)))) out.push(M);
    }
    return out;
  })();
  function sets(L) {
    const G = pick(GROUPS), kinds = Object.keys(FORMS);
    const prem = [];
    for (let k = 0; k < 2; k++) { const x = R(0, 2), y = R(0, 2); if (x === y) return null; prem.push([pick(L === 1 ? ['all', 'none'] : kinds), x, y]); }
    const symm = k => k === 'none' || k === 'some';   // "no X is Y" = "no Y is X"; same for "some"
    if (prem[0][1] === prem[1][1] && prem[0][2] === prem[1][2]) return null;
    if (prem[0][0] === prem[1][0] && symm(prem[0][0]) && prem[0][1] === prem[1][2] && prem[0][2] === prem[1][1]) return null;
    const Ms = ALLMODELS.filter(M => prem.every(([k, x, y]) => TEST[k](M, x, y)));
    if (!Ms.length) return null;
    const cands = [];
    for (const k of kinds) for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) if (x !== y && !prem.some(p => p[0] === k && p[1] === x && p[2] === y)) {
      const r = Ms.map(M => TEST[k](M, x, y));
      cands.push({ k, x, y, text: FORMS[k](G[x], G[y]), c: r.every(Boolean) ? 'must' : r.some(Boolean) ? 'could' : 'cannot' });
    }
    const ask = L === 3 ? pick(['must', 'cannot', 'could']) : pick(['must', 'must', 'cannot']);
    const fits = c => (ask === 'could' ? c.c !== 'cannot' : c.c === ask);
    const right = cands.filter(fits), wrong = cands.filter(c => !fits(c));
    if (!right.length || wrong.length < 3) return null;
    const ans = pick(right);
    const isConv = c => prem.some(([k, x, y]) => (k === 'all' && c.k === 'all' && c.x === y && c.y === x));
    const isUp = c => prem.some(([k, x, y]) => (k === 'some' && c.k === 'all' && c.x === x && c.y === y) || (k === 'somenot' && c.k === 'none' && c.x === x && c.y === y));
    const w = shuffle(wrong).sort((a, b) => (isConv(b) || isUp(b) ? 1 : 0) - (isConv(a) || isUp(a) ? 1 : 0)).slice(0, 3);
    const why = c => (isConv(c) ? '״כל א׳ הם ב׳״ אינו אומר ש״כל ב׳ הם א׳״.' : isUp(c) ? '״חלק״ אינו ״כולם״.' : c.c === 'must' ? 'זה נכון בהכרח – לכן זו לא התשובה לשאלה הזו.' : c.c === 'could' ? 'ייתכן, אבל אפשר לצייר מצב שמקיים את הנתונים שבו זה לא נכון.' : 'זה סותר את הנתונים.');
    const stem = `נתון:<ol class="rules">${prem.map(([k, x, y]) => `<li>${FORMS[k](G[x], G[y])}.</li>`).join('')}</ol>${ASK[ask]}`;
    return q(stem, opts(T(ans.text), w.map(c => trap(T(c.text), isConv(c) ? 'logic_conv' : isUp(c) ? 'logic_some' : null, why(c)))),
      ['ציירו שלושה עיגולים (תרשים ון) וסמנו מה הנתונים מחייבים: אזור ריק, או אזור שבוודאות יש בו מישהו.',
        ask === 'must' ? 'הטענה הנבחרת מתקיימת בכל ציור שמקיים את שני הנתונים; לכל אחת מהאחרות יש ציור שבו היא לא מתקיימת.' : ask === 'cannot' ? 'הטענה הנבחרת סותרת את הנתונים בכל ציור אפשרי; האחרות מתקיימות לפחות בציור אחד.' : 'רק הטענה הנבחרת מתקיימת לפחות בציור אחד; האחרות סותרות את הנתונים.']);
  }

  /* ---------- 3. ordering: five books on a shelf ---------- */
  const COLORS = ['הכחול', 'האדום', 'הירוק', 'הצהוב', 'הלבן', 'השחור', 'הסגול'];
  const ORD = ['הראשון', 'השני', 'השלישי', 'הרביעי', 'החמישי'];
  const PERMS = (() => { const out = []; const rec = (a, rest) => { if (!rest.length) { out.push(a); return; } rest.forEach((x, i) => rec([...a, x], rest.filter((_, j) => j !== i))); }; rec([], [0, 1, 2, 3, 4]); return out; })();
  function order(L) {
    const C = shuffle(COLORS).slice(0, 5), b = i => `הספר ${C[i]}`, lb = i => `לספר ${C[i]}`;
    const CLUES = [
      () => { const x = R(0, 4), y = R(0, 4); return x === y ? null : { t: `${b(x)} נמצא משמאל ${lb(y)} (לאו דווקא צמוד אליו).`, f: p => p.indexOf(x) < p.indexOf(y) }; },
      () => { const x = R(0, 4), y = R(0, 4); return x === y ? null : { t: `${b(x)} צמוד ${lb(y)} מימינו.`, f: p => p.indexOf(x) === p.indexOf(y) + 1 }; },
      () => { const x = R(0, 4); return { t: `${b(x)} אינו באחד הקצוות.`, f: p => p.indexOf(x) > 0 && p.indexOf(x) < 4 }; },
      () => { const x = R(0, 4), k = R(0, 4); return { t: `${b(x)} נמצא במקום ${ORD[k]} משמאל.`, f: p => p.indexOf(x) === k }; },
      () => { const x = R(0, 4), y = R(0, 4); return x === y ? null : { t: `בין ${b(x)} ${lb(y)} יש בדיוק ספר אחד.`, f: p => Math.abs(p.indexOf(x) - p.indexOf(y)) === 2 }; },
      () => { const x = R(0, 4), y = R(0, 4); return x === y ? null : { t: `${b(x)} ו${b(y)} אינם צמודים זה לזה.`, f: p => Math.abs(p.indexOf(x) - p.indexOf(y)) > 1 }; },
    ];
    const clues = [];
    for (let k = 0, tries = 0; k < (L === 1 ? 3 : L === 2 ? 4 : 4) && tries < 40; tries++) { const c = pick(CLUES)(); if (c && !clues.some(d => d.t === c.t)) { clues.push(c); k++; } }
    const sols = PERMS.filter(p => clues.every(c => c.f(p)));
    if (!sols.length || sols.length > (L === 3 ? 6 : 3)) return null;
    // question: which book is at place k (determined), or which statement must be true
    const given = new Set(clues.map(c => (c.t.match(/במקום (\S+) משמאל/) || [])[1]).filter(Boolean).map(w => ORD.indexOf(w)));
    const fixed = [0, 1, 2, 3, 4].filter(k => !given.has(k) && sols.every(s => s[k] === sols[0][k]));   // never ask what a clue states outright
    const intro = `חמישה ספרים – ${C.slice(0, 4).join(', ')} ו${C[4]} – עומדים בשורה על מדף, ממוקמים 1 עד 5 משמאל לימין. ידוע:<ol class="rules">${clues.map(c => `<li>${c.t}</li>`).join('')}</ol>`;
    if (fixed.length && (L === 1 || Math.random() < .5)) {
      const k = pick(fixed), ans = sols[0][k];
      const others = shuffle([0, 1, 2, 3, 4].filter(i => i !== ans)).slice(0, 3);
      return q(`${intro}איזה ספר נמצא במקום ${ORD[k]} משמאל?`, opts(T(b(ans)), others.map(i => trap(T(b(i)), sols.some(s => s.indexOf(i) === k) ? 'must' : null, 'ספר זה אינו יכול לעמוד שם בכל סידור שמקיים את כל הנתונים.'))),
        [`בונים את הסידור מהנתון החזק ביותר (מקום קבוע או צמידות) ובודקים את השאר.`, sols.length === 1 ? `הסידור היחיד: ${sols[0].map(i => C[i].slice(1)).join(' – ')}.` : `בכל הסידורים האפשריים (${sols.length}) במקום ${ORD[k]} עומד ${b(ans)}.`]);
    }
    const stmts = [];
    for (let x = 0; x < 5; x++) for (let k = 0; k < 5; k++) stmts.push({ t: `${b(x)} במקום ${ORD[k]} משמאל`, f: p => p.indexOf(x) === k });
    for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) if (x !== y) stmts.push({ t: `${b(x)} משמאל ${lb(y)}`, f: p => p.indexOf(x) < p.indexOf(y) });
    const c = s => { const r = sols.map(s.f); return r.every(Boolean) ? 'must' : r.some(Boolean) ? 'could' : 'cannot'; };
    const ask = pick(['must', 'cannot']);
    const right = stmts.filter(s => c(s) === ask && !clues.some(cl => cl.t.startsWith(s.t))), wrong = stmts.filter(s => c(s) !== ask);
    if (!right.length || wrong.length < 3) return null;
    const ans = pick(right), w = shuffle(wrong.filter(s => c(s) === 'could')).concat(shuffle(wrong.filter(s => c(s) !== 'could'))).slice(0, 3);
    return q(`${intro}${ASK[ask]}`, opts(T(ans.t), w.map(s => trap(T(s.t), c(s) === 'could' ? 'must' : null, c(s) === 'could' ? 'זה ייתכן בחלק מהסידורים, לא בכולם.' : c(s) === 'must' ? 'זה נכון בכל סידור – לכן זו לא התשובה לשאלה.' : 'זה לא מתקיים באף סידור.'))),
      [`מספר הסידורים שמקיימים את כל הנתונים: ${sols.length}.`, ask === 'must' ? 'הטענה הנבחרת נכונה בכולם.' : 'הטענה הנבחרת אינה נכונה באף אחד מהם.']);
  }

  const logic = {
    name: 'היגיון', hint: 'הפרידו בין ״נכון בהכרח״, ״ייתכן״ ו״לא ייתכן״. דוגמה נגדית אחת מספיקה כדי לפסול ״בהכרח״.',
    tip: '״אם א׳ אז ב׳״ שקול ל״אם לא ב׳ אז לא א׳״ – ולא לשום דבר אחר.',
    make(L) { return pick([cond, sets, order])(L); },
  };
  return { logic: { name: 'היגיון', fams: { logic } }, cond, sets, order };
})();
