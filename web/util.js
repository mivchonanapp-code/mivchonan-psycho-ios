'use strict';
/* Helpers shared by the generators and the app. A question is
   { sec, type, fam, lvl, stem: html, fig?: html, opts: [html×4], answer: index, traps: [{tag, why}|null ×4], explain: [html], hint, tip? }.
   Option values are V objects {v: number to compare, h: html}; two options never share a value. */
const U = (() => {
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const lcm = (a, b) => a / gcd(a, b) * b;
  /** Math shown left-to-right inside Hebrew text. */
  const m = s => `<span class="m" dir="ltr">${s}</span>`;
  const neg = x => (x < 0 ? `−${-x}` : `${x}`);
  /** A number for display: integers as is, otherwise up to 2 decimals (trailing zeros dropped), minus sign as −. */
  function num(x) {
    if (Math.abs(x - Math.round(x)) < 1e-9) return neg(Math.round(x));
    return neg(+x.toFixed(2));
  }
  const fracH = (n, d) => `<span class="fr"><b>${n}</b><i>${d}</i></span>`;

  /* ---------- values ---------- */
  const N = x => ({ v: x, h: m(num(x)) });
  /** n/d reduced; whole numbers print as integers. */
  function F(n, d) {
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d) || 1; n /= g; d /= g;
    if (d === 1) return N(n);
    return { v: n / d, h: m(`${n < 0 ? '−' : ''}${fracH(Math.abs(n), d)}`) };
  }
  /** k·π (k may be a fraction n/d). */
  function Pi(n, d = 1) {
    const g = gcd(n, d) || 1; n /= g; d /= g;
    const k = n === 1 ? '' : n === -1 ? '−' : neg(n);
    return { v: n / d * Math.PI, h: m(d === 1 ? `${k}π` : `${fracH(`${k}π`, d)}`) };
  }
  /** k·√r with r square-free (the caller simplifies); r = 1 prints k. */
  function Sq(k, r) {
    if (r === 1) return N(k);
    return { v: k * Math.sqrt(r), h: m(`${k === 1 ? '' : neg(k)}√${r}`) };
  }
  /** Simplest form of k·√r. */
  function sqSimp(k, r) {
    for (let f = Math.floor(Math.sqrt(r)); f > 1; f--) if (r % (f * f) === 0) return Sq(k * f, r / (f * f));
    return Sq(k, r);
  }
  /** Text options (words, expressions): compared by their text; `v` is only an id. */
  const T = (h, key = h) => ({ v: key, h });
  const same = (a, b) => (typeof a.v === 'number' && typeof b.v === 'number' ? Math.abs(a.v - b.v) < 1e-9 : a.v === b.v);

  /** Retries a generator until it returns a question (generators return null for a draw that doesn't work). */
  function until(make, tries = 500) {
    for (let i = 0; i < tries; i++) { const q = make(); if (q) return q; }
    throw new Error('generator gave up');
  }
  /**
   * Four options: the answer plus the first 3 usable traps ({val, tag, why}), then fillers from `fill` (values without a story).
   * Returns null when fewer than 4 distinct values exist, so the generator draws again.
   */
  function opts(ans, traps, fill = []) {
    const w = [];
    const ok = val => val && !(typeof val.v === 'number' && !isFinite(val.v)) && !same(val, ans) && !w.some(t => same(t.val, val));
    for (const t of traps) if (w.length < 3 && ok(t.val)) w.push(t);
    for (const val of fill) if (w.length < 3 && ok(val)) w.push({ val, tag: null, why: '' });
    if (w.length < 3) return null;
    const all = shuffle([{ val: ans, tag: null, why: '' }, ...w]);
    const hs = all.map(o => o.val.h);
    if (new Set(hs).size !== 4) return null;   // two values that print the same (rounding) would be a duplicate option
    return { opts: hs, answer: all.findIndex(o => o.val === ans), traps: all.map(o => (o.val === ans ? null : { tag: o.tag, why: o.why })) };
  }
  /** Integer fillers near an integer answer (positive unless the answer itself is ≤ 0). */
  const near = (a, pos = a > 0) => [a + 1, a - 1, a + 2, a - 2, 2 * a, a + 3, a - 3, a + 5, a + 10].filter(x => !pos || x > 0).map(N);
  const trap = (val, tag, why = '') => ({ val, tag, why });

  /* ---------- tiny SVG helpers (figures are drawn LTR, Hebrew labels avoided) ---------- */
  const svg = (w, h, body, cls = 'fig') => `<svg class="${cls}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  const line = (x1, y1, x2, y2, extra = '') => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" ${extra}/>`;
  const txt = (x, y, s, extra = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" ${extra}>${s}</text>`;
  const poly = (pts, extra = '') => `<polygon points="${pts.map(p => p.map(c => c.toFixed(1)).join(',')).join(' ')}" ${extra}/>`;

  return { R, pick, shuffle, esc, gcd, lcm, m, num, neg, fracH, N, F, Pi, Sq, sqSimp, T, same, until, opts, near, trap, svg, line, txt, poly };
})();

/* Names of the traps a wrong option stands for: progress shows which ones catch the learner most. */
const TRAPS = {
  sign: 'טעות בסימן (פלוס/מינוס)',
  distribute: 'פתיחת סוגריים חלקית',
  base: 'אחוזים מהבסיס הלא נכון',
  cancel: '״העלייה והירידה מבטלות זו את זו״',
  avgspeed: 'ממוצע מהירויות פשוט',
  avgweight: 'ממוצע בלי משקל',
  units: 'יחידות מידה',
  partwhole: 'חלק במקום שלם (או להפך)',
  ratio: 'יחס – החלק הלא נכון',
  powers: 'חוקי חזקות',
  root: 'שורש של סכום',
  order: 'סדר פעולות',
  off1: 'טעות של אחד (גדרות ועמודים)',
  question: 'ענו על שאלה אחרת מזו שנשאלה',
  area: 'היקף במקום שטח (או להפך)',
  scale: 'הגדלה פי k – שטח פי k²',
  angle: 'כלל זוויות שגוי',
  pyth: 'משפט פיתגורס הפוך',
  pi: 'רדיוס במקום קוטר (או להפך)',
  count: 'סדר חשוב / לא חשוב',
  prob: 'הסתברות – מקרים לא שווי סיכוי',
  must: '״יכול להיות״ במקום ״חייב להיות״',
  remainder: 'שארית',
  chart: 'קריאת ציר / עמודה לא נכונה',
  change: 'שינוי מוחלט במקום יחסי',
  // verbal
  direction: 'כיוון הקשר הפוך',
  loose: 'קשר כללי מדי',
  theme: 'מילים מאותו נושא, קשר אחר',
  connector: 'מילת קישור (ניגוד/סיבה)',
  meaning: 'מילה דומה, משמעות אחרת',
  extreme: 'טענה חזקה מדי',
  outside: 'נכון בעולם, לא כתוב בקטע',
  partial: 'נכון רק בחלקו',
  logic_conv: 'היפוך ״אם... אז...״',
  logic_some: '״חלק״ מול ״כל״',
  opposite: 'כיוון הפוך',
  form: 'דמיון בצורה או בשורש, לא במשמעות',
  cause: 'סיבה ותוצאה הפוכות או מומצאות',
  scope: 'קבוצה, זמן או מקרה אחרים מאלה שבקטע',
  grammar: 'לא מתאים דקדוקית',
  detail: 'פרט אחד השתנה (זמן, כמות, מי עשה מה)',
};
