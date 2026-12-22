'use strict';
/* One interface over generators and banks: question types, practice draws by level, and seeded exam sections in the real
   block order (verbal: 6 analogies → 11 comprehension & inference incl. 3 sentence completions → one passage; quantitative:
   16 problems easy→hard with a 4-question chart block at the start, middle or end). */
const QG = (() => {
  const { pick, shuffle, esc } = U;
  const B = () => window.BANK || {};
  const TYPES = [
    { id: 'algebra', sec: 'quant', name: 'אלגברה ומספרים', icon: '∑', gen: GQ.algebra },
    { id: 'word', sec: 'quant', name: 'בעיות מילוליות', icon: '🚆', gen: GQ.word },
    { id: 'geometry', sec: 'quant', name: 'גאומטריה', icon: '△', gen: GG.geometry },
    { id: 'chart', sec: 'quant', name: 'הסקה מתרשים', icon: '📊', gen: GG.chart },
    { id: 'analogy', sec: 'verbal', name: 'אנלוגיות', icon: '⇄', bank: 'analogies' },
    { id: 'sentence', sec: 'verbal', name: 'השלמת משפטים', icon: '✎', bank: 'sentences' },
    { id: 'inference', sec: 'verbal', name: 'הבנה והסקה', icon: '❝', bank: 'inference' },
    { id: 'logic', sec: 'verbal', name: 'היגיון', icon: '⊢', gen: GL.logic },
    { id: 'reading', sec: 'verbal', name: 'הבנת הנקרא', icon: '📖', bank: 'reading', passages: true },
    { id: 'en_sc', sec: 'english', name: 'Sentence Completion', he: 'השלמת משפטים', icon: 'Aa', bank: 'enSentences', budget: 60 },
    { id: 'en_rs', sec: 'english', name: 'Restatements', he: 'ניסוח מחדש', icon: '↻', bank: 'enRestate', budget: 120 },
    { id: 'en_rc', sec: 'english', name: 'Reading Comprehension', he: 'הבנת הנקרא', icon: '📰', bank: 'enReading', passages: true, budget: 180 },
    { id: 'en_gr', sec: 'english', name: 'Grammar in Context', he: 'דקדוק בהקשר', icon: 'G', bank: 'enGrammar', budget: 60, exp: true },   // experimental AMIRNET part
  ];
  const T = Object.fromEntries(TYPES.map(t => [t.id, t]));
  const SECS = { quant: 'חשיבה כמותית', verbal: 'חשיבה מילולית', english: 'אנגלית (אמירנט)' };
  const BUDGET = { quant: 60, verbal: 52, english: 45 };   // seconds per question at exam pace (20 min / 20 or 23 questions)
  const available = t => (t.gen ? true : t.passages ? (B()[t.bank] || []).length > 0 : (B()[t.bank] || []).length > 0);

  const KIND_HINT = {
    conclusion: 'בחרו רק מה שנובע מהקטע עצמו – לא ממה שאתם יודעים על העולם.', not_implied: 'שלוש תשובות נובעות מהקטע. חפשו את זו שהקטע לא מחייב.',
    weaken: 'חפשו עובדה שמציעה הסבר אחר לממצא, או מראה שהמסקנה לא בהכרח נכונה.', strengthen: 'חפשו עובדה ששוללת הסבר חלופי או תומכת בקשר שהטיעון מניח.',
    assumption: 'מה חייב להיות נכון כדי שהמסקנה תתקיים? נסו לשלול כל תשובה ולבדוק אם הטיעון קורס.', parallel: 'התעלמו מהנושא. רשמו את מבנה הטיעון (אם… אז…) וחפשו אותו מבנה.',
    quote: 'נסחו לעצמכם במילים פשוטות מה הדובר טוען, לפני שאתם קוראים את התשובות.', rule: 'קראו את הכלל מילה במילה, ובדקו כל מקרה מול כל תנאי.',
    purpose: 'שאלו: מה היה חסר בקטע בלי המשפט הזה?', flaw: 'חפשו את הקפיצה: מה המסקנה מניחה שלא הוכח?',
  };
  const blank = s => esc(s).replace(/_{2,}/g, '<span class="blank"></span>');
  const pair = p => `${esc(p[0])} : ${esc(p[1])}`;
  const enWrap = s => `<span class="en" dir="ltr">${esc(s)}</span>`;

  /** Bank item → question, options shuffled; traps/why follow their options. */
  function fromBank(type, it, passage = null) {
    const t = T[type], ord = shuffle([0, 1, 2, 3]), en = t.sec === 'english';
    const fmt = o => (type === 'analogy' ? pair(o) : en ? enWrap(o) : esc(o));
    let stem, hint, explain;
    if (type === 'analogy') { stem = `<div class="apair">${pair(it.a)}</div>`; hint = `נסחו את הקשר במשפט: ${esc(it.rel)}.`; explain = [`הקשר בזוג הנתון: ${esc(it.rel)}.`, 'רק בתשובה הנכונה אותו קשר, ובאותו סדר.']; }
    else if (type === 'sentence') { stem = `<div class="sent">${blank(it.s)}</div>`; hint = 'חפשו את מילות הקישור במשפט (אף ש, לכן, שכן, ואילו) – הן קובעות את הכיוון.'; explain = [esc(it.explain || '')]; }
    else if (type === 'inference') { stem = `<div class="ptext">${esc(it.text)}</div><div class="qq">${esc(it.q)}</div>`; hint = KIND_HINT[it.kind] || 'ענו רק לפי הקטע.'; explain = [esc(it.explain || '')]; }
    else if (type === 'en_sc' || type === 'en_gr') { stem = `<div class="en sent" dir="ltr">${esc(it.s).replace(/_{2,}/g, '<span class="blank"></span>')}</div>`; hint = type === 'en_gr' ? 'הסתכלו על מה שבא ממש לפני הרווח ואחריו: מילת יחס? פועל עזר? נושא ביחיד או ברבים?' : 'חפשו מילת קישור או צירוף קבוע במשפט.'; explain = [esc(it.explain || '')]; }
    else if (type === 'en_rs') { stem = `<div class="qq">איזו מהאפשרויות מנסחת מחדש את המשפט בצורה המדויקת ביותר?</div><div class="en sent" dir="ltr">${esc(it.s)}</div>`; hint = 'השוו פרט אחר פרט: זמן, כמות, שלילה, מי עשה מה, סיבה ותנאי.'; explain = [esc(it.explain || '')]; }
    else { stem = `<div class="qq${en ? ' en' : ''}"${en ? ' dir="ltr"' : ''}>${esc(it.q)}</div>`; hint = it.ref ? `חזרו לפסקה ${it.ref} וקראו גם את המשפט שלפני ושאחרי.` : 'חשבו על הקטע כולו: מה הוא מנסה לטעון?'; explain = [esc(it.explain || '')]; }
    return {
      sec: t.sec, type, fam: type, lvl: it.lvl || 2, d: it.d || ({ 1: 1.5, 2: 3, 3: 4.5 })[it.lvl || 2], id: it.id, stem, hint, explain, passage,
      opts: ord.map(i => fmt(it.opts[i])), answer: ord.indexOf(it.ans),
      traps: ord.map(i => (i === it.ans ? null : { tag: it.traps[i] || null, why: esc(it.why[i] || '') })),
    };
  }
  function passageHtml(p, en) {
    return `<div class="passage${en ? ' en' : ''}"${en ? ' dir="ltr"' : ''}>${p.title && !en ? `<h3>${esc(p.title)}</h3>` : ''}${p.paras.map((x, i) => `<p><span class="pn">(${i + 1})</span> ${esc(x)}</p>`).join('')}</div>`;
  }
  /** A generated question with its type's metadata. */
  function fromGen(type, fam, L) {
    const t = T[type], F = t.gen.fams[fam], q = U.until(() => F.make(L));
    return Object.assign(q, { sec: t.sec, type, fam, lvl: L, hint: q.hint || F.hint, tip: F.tip, famName: F.name });
  }

  /** Practice draw. ctx: { avoid: Set of ids/stems, seen: {id: n}, passage: {id, next} for reading types }. */
  function make(type, L, ctx = {}) {
    const t = T[type];
    if (t.gen) {
      const fams = Object.keys(t.gen.fams);
      let q, n = 0;
      do q = fromGen(type, ctx.fam || pick(fams), L); while (ctx.avoid && ctx.avoid.has(q.stem) && ++n < 30);
      return q;
    }
    if (t.passages) {
      const P = B()[t.bank] || [];
      let p = ctx.passage && P.find(x => x.id === ctx.passage.id);
      if (!p || ctx.passage.next >= p.qs.length) {
        if (ctx.d != null) {   // English: the unseen passage nearest the learner's level
          const ok = P.filter(x => (x.lvl || 2) <= ctx.maxL), sn = ctx.seen || {};
          const dd = x => x.d || ({ 1: 1.5, 2: 3, 3: 4.5 })[x.lvl || 2];
          p = (ok.length ? ok : P).map(x => [Math.abs(dd(x) - ctx.d) + (x.qs.some((_, i) => sn[`${x.id}.${i + 1}`]) ? 1.5 : 0) + Math.random() * 0.5, x]).sort((a, b) => a[0] - b[0])[0][1];
          ctx.passage = { id: p.id, next: 0 };
        }
      }
      if (!p || ctx.passage.next >= p.qs.length) {
        const byLvl = P.filter(x => (x.lvl || 2) <= Math.max(L, 1));
        const pool = byLvl.length ? byLvl : P;
        const fresh = pool.filter(x => !(ctx.seen || {})[x.id]);
        p = pick(fresh.length ? fresh : pool);
        ctx.passage = { id: p.id, next: 0 };
      }
      const qq = p.qs[ctx.passage.next++];
      const q = fromBank(type, qq, p.id);
      q.passageHtml = passageHtml(p, t.sec === 'english');
      q.pIndex = ctx.passage.next; q.pCount = p.qs.length;
      return q;
    }
    const all = B()[t.bank] || [];
    if (ctx.d != null && all.length) {   // English: items nearest the learner's estimated level, least-seen first
      const ok = all.filter(x => (x.lvl || 2) <= ctx.maxL && !(ctx.avoid && ctx.avoid.has(x.id))), sn = ctx.seen || {};
      const dd = x => x.d || ({ 1: 1.5, 2: 3, 3: 4.5 })[x.lvl || 2];
      const best = (ok.length ? ok : all).map(x => [Math.abs(dd(x) - ctx.d) + 0.8 * (sn[x.id] || 0) + Math.random() * 0.6, x]).sort((a, b) => a[0] - b[0]);
      return fromBank(type, best[0][1]);
    }
    let pool = all.filter(x => x.lvl === L);
    if (pool.length < 5) pool = all.filter(x => x.lvl <= L);
    if (!pool.length) pool = all;
    const seen = ctx.seen || {};
    const minSeen = Math.min(...pool.map(x => seen[x.id] || 0));
    const fresh = pool.filter(x => (seen[x.id] || 0) === minSeen && !(ctx.avoid && ctx.avoid.has(x.id)));
    return fromBank(type, pick(fresh.length ? fresh : pool));
  }

  /* ---------- seeded sections ---------- */
  function mulberry32(a) {
    return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function seeded(seed, fn) {
    const orig = Math.random;
    Math.random = mulberry32(seed);
    try { return fn(); } finally { Math.random = orig; }
  }
  const signature = () => ['analogies', 'sentences', 'inference', 'reading', 'enSentences', 'enRestate', 'enReading'].map(k => (B()[k] || []).length).join('.') + '-q3';
  /** k items of level L from bank `key`, slot n (disjoint slices of a fixed shuffled pool, wrapping when the pool runs out). */
  function slice(key, L, k, n) {
    const all = B()[key] || [];
    let pool = seeded(7000 + L * 31 + key.length, () => shuffle(all.filter(x => (x.lvl || 2) === L)));
    if (pool.length < k) pool = seeded(7100 + key.length, () => shuffle(all));
    if (!pool.length) return [];
    const out = [];
    for (let i = 0; i < k; i++) out.push(pool[(n * k + i) % pool.length]);
    return out;
  }
  /** One verbal section (23 questions). slot = a running index so tests never share items until the banks run out. */
  function verbalSection(seed, slot) {
    return seeded(seed, () => {
      const an = [...slice('analogies', 1, 2, slot), ...slice('analogies', 2, 2, slot), ...slice('analogies', 3, 2, slot)].map(it => fromBank('analogy', it));
      const sc = [...slice('sentences', 1, 1, slot), ...slice('sentences', 2, 1, slot), ...slice('sentences', 3, 1, slot)].map(it => fromBank('sentence', it));
      const inf = [...slice('inference', 1, 2, slot), ...slice('inference', 2, 3, slot), ...slice('inference', 3, 2, slot)].map(it => fromBank('inference', it));
      const lg = fromGen('logic', 'logic', 2);
      const block = [...inf.slice(0, 2), lg, ...inf.slice(2)];   // 8 items, easier first
      const at = pick([1, 4]);
      block.splice(at, 0, ...sc);                                // the 3 sentence completions stay together
      const P = B().reading || [];
      const p = P.length ? seeded(9100, () => shuffle(P))[slot % P.length] : null;
      const rd = p ? p.qs.slice(0, 6).map(x => Object.assign(fromBank('reading', x, p.id), { passageHtml: passageHtml(p, false) })) : [];
      const extra = 23 - an.length - block.length - rd.length;
      for (let i = 0; i < extra; i++) block.push(fromGen('logic', 'logic', 3));
      return [...an, ...block, ...rd];
    });
  }
  const QMIX = [['algebra', 1], ['geometry', 1], ['algebra', 1], ['word', 1], ['geometry', 1], ['algebra', 2], ['word', 2], ['geometry', 2], ['algebra', 2], ['algebra', 2],
    ['geometry', 2], ['word', 3], ['algebra', 3], ['geometry', 3], ['algebra', 3], ['geometry', 3]];
  function quantSection(seed) {
    return seeded(seed, () => {
      const used = new Set(), probs = [];
      for (const [type, L] of QMIX) {
        const fams = Object.keys(T[type].gen.fams).filter(f => !used.has(f) || used.size >= 16);
        const fam = pick(fams.length ? fams : Object.keys(T[type].gen.fams));
        used.add(fam);
        probs.push(fromGen(type, fam, L));
      }
      const ch = GG.chartSet().map((q, i) => Object.assign(q, { sec: 'quant', type: 'chart', fam: 'chart', lvl: [1, 2, 2, 3][i], hint: GG.chart.fams.chart.hint }));
      const at = pick([0, 8, 16]);
      probs.splice(at, 0, ...ch);
      return probs;
    });
  }
  /** Full test n (1-based): writing prompt index + five sections in a seeded order; the experimental one is quantitative in 4 of 6 tests. */
  function fullTest(n) {
    const expVerbal = n % 3 === 0;
    const vSlots = [0, 1, 2].map(i => (n - 1) * 3 + i);
    const secs = [
      { dom: 'verbal', qs: verbalSection(1000 + n * 17, vSlots[0]) },
      { dom: 'quant', qs: quantSection(2000 + n * 17) },
      { dom: 'verbal', qs: verbalSection(1001 + n * 17, vSlots[1]) },
      { dom: 'quant', qs: quantSection(2001 + n * 17) },
      expVerbal ? { dom: 'verbal', qs: verbalSection(1002 + n * 17, vSlots[2]), exp: true } : { dom: 'quant', qs: quantSection(2002 + n * 17), exp: true },
    ];
    const order = seeded(3000 + n, () => shuffle([0, 1, 2, 3, 4]));
    return { n, secs: order.map(i => secs[i]), prompt: (n - 1) % Math.max(1, ((B().writing || {}).prompts || []).length) };
  }
  /** A single timed section ("sprint"), numbered separately from the full tests. */
  const sprint = (dom, n) => ({ n, secs: [{ dom, qs: dom === 'verbal' ? verbalSection(5000 + n * 13, 100 + n) : quantSection(6000 + n * 13) }] });

  return { TYPES, T, SECS, BUDGET, available, make, fromBank, fromGen, passageHtml, fullTest, sprint, signature, seeded, KIND_HINT };
})();
