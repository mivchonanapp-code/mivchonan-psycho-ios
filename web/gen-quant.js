'use strict';
/* Quantitative reasoning, algebra and word problems. Each family's make(L) draws one question at level L (1–3) or returns null
   for a draw that doesn't work (the caller retries). Wrong options are the values the typical mistakes produce (TRAPS tags);
   fillers only when a trap coincides with the answer. Original text; numbers chosen so every value is exact. */
const GQ = (() => {
  const { R, pick, m, num, neg, N, F, T, opts, near, trap, gcd, lcm, fracH } = U;
  const I = x => (Number.isInteger(x) ? N(x) : null);          // integer option only (a fraction among integers would be a tell)
  const sg = b => (b < 0 ? ` − ${-b}` : ` + ${b}`);              // " + 5" / " − 5"
  /** a·x + b as text: 1x → x, −1x → −x, b = 0 dropped. */
  const lin = (a, b, v = 'x') => `${a === 1 ? '' : a === -1 ? '−' : neg(a)}${v}${b ? sg(b) : ''}`;
  const sup = (b, e) => `${b}<sup>${e}</sup>`;
  const q = (stem, o, explain, more = {}) => (o ? { stem, ...o, explain, ...more } : null);

  /* ---------- equations ---------- */
  const lineq = {
    name: 'משוואות', hint: 'מעבירים אגפים: כל מה שמכיל x לצד אחד, המספרים לצד השני.',
    tip: 'אפשר גם להציב את התשובות במשוואה: התשובה הנכונה היא היחידה שמקיימת אותה.',
    make(L) {
      if (L === 1) {
        const a = R(2, 9), x = R(-6, 12), b = R(-20, 20); if (!b) return null;
        const c = a * x + b;
        return q(`נתון: ${m(`${lin(a, b)} = ${neg(c)}`)}. מהו x?`,
          opts(N(x), [trap(I((c + b) / a), 'sign', `העברתם את ${m(neg(b))} לאגף השני בלי להפוך סימן.`), trap(I(c - b), 'question', 'שכחתם לחלק במקדם של x.'), trap(N(-x), 'sign')], near(x, false)),
          [`מעבירים את ${m(neg(b))}: ${m(`${a}x = ${neg(c)}${sg(-b)} = ${neg(c - b)}`)}`, `מחלקים ב-${m(a)}: ${m(`x = ${neg(x)}`)}`]);
      }
      if (L === 2) {
        const x = R(-8, 10), a = R(2, 7), c = R(1, 9), b = R(-9, 9); if (c === a || !b) return null;
        const d = a * (x + b) - c * x; if (!d) return null;
        return q(`נתון: ${m(`${a}(x${sg(b)}) = ${lin(c, d)}`)}. מהו x?`,
          opts(N(x), [trap(I((d - b) / (a - c)), 'distribute', `הכפלתם רק את x ב-${m(a)}, ולא את ${m(neg(b))}.`), trap(I((d + a * b) / (a - c)), 'sign'), trap(N(-x), 'sign')], near(x, false)),
          [`פותחים סוגריים: ${m(`${lin(a, a * b)} = ${lin(c, d)}`)}`, `${m(`${a}x − ${c === 1 ? '' : c}x = ${neg(d)}${sg(-a * b)}`)}, כלומר ${m(`${lin(a - c, 0)} = ${neg(d - a * b)}`)}`, `${m(`x = ${neg(x)}`)}`]);
      }
      const b = R(2, 6), d = R(2, 7), k = R(-5, 6), x = R(-6, 12); if (b === d || !k) return null;
      const a = b * k - x, c = x - d * k; if (!a || !c) return null;
      return q(`נתון: ${m(`${fracH(lin(1, a), b)} = ${fracH(lin(1, -c), d)}`)}. מהו x?`,
        opts(N(x), [trap(I((b * c - d * a) / (d - b)), 'sign', 'טעות בסימן אחרי הכפל בהצלבה.'), trap(N(k), 'question', `${m(neg(k))} הוא הערך של כל אחד מהשברים, לא x.`), trap(N(-x), 'sign')], near(x, false)),
        [`כופלים בהצלבה: ${m(`${d}(${lin(1, a)}) = ${b}(${lin(1, -c)})`)}`, `${m(`${lin(d, d * a)} = ${lin(b, -b * c)}`)}`, `${m(`x = ${neg(x)}`)}`]);
    },
  };

  /* ---------- defined operation ---------- */
  const OPS = [
    { s: 'a² − b', f: (a, b) => a * a - b, mono: true }, { s: '2a + b', f: (a, b) => 2 * a + b, mono: true },
    { s: 'ab − a', f: (a, b) => a * b - a, mono: false }, { s: 'a − 2b', f: (a, b) => a - 2 * b, mono: true },
    { s: '3a − b²', f: (a, b) => 3 * a - b * b, mono: true }, { s: '(a + b)·a', f: (a, b) => (a + b) * a, mono: true },
  ];
  const SYM = ['◆', '★', '▲', '⊗'];
  const oper = {
    name: 'פעולה מוגדרת', hint: 'מציבים לפי הסדר: המספר שמשמאל לסימן במקום a, זה שמימינו במקום b.',
    tip: 'בפעולה כפולה מחשבים קודם את הסוגריים, ואת התוצאה מציבים שוב בהגדרה.',
    make(L) {
      const op = pick(OPS), s = pick(SYM), def = `לכל שני מספרים מוגדרת הפעולה ${m(`a ${s} b = ${op.s}`)}.`;
      if (L === 1) {
        const p = R(-4, 7), r = R(-4, 7); if (p === r || !p || !r) return null;
        const v = op.f(p, r);
        return q(`${def} מהו ${m(`${neg(p)} ${s} ${neg(r)}`)}?`, opts(N(v), [trap(N(op.f(r, p)), 'order', 'הצבתם את המספרים בסדר ההפוך.')], near(v, false)),
          [`a = ${m(neg(p))}, b = ${m(neg(r))}`, `${m(op.s.replace(/a/g, `(${neg(p)})`).replace(/b/g, `(${neg(r)})`))} = ${m(neg(v))}`]);
      }
      if (L === 2) {
        const p = R(1, 5), r = R(1, 4), t = R(1, 4);
        const in1 = op.f(p, r), v = op.f(in1, t), alt = op.f(p, op.f(r, t)); if (Math.abs(v) > 400) return null;
        return q(`${def} מהו ${m(`(${p} ${s} ${r}) ${s} ${t}`)}?`,
          opts(N(v), [trap(N(alt), 'order', 'חישבתם קודם את הפעולה השנייה. מתחילים בסוגריים.'), trap(N(in1), 'question', 'זו רק התוצאה של הסוגריים.'), trap(N(op.f(t, in1)), 'order')], near(v, false)),
          [`בסוגריים: ${m(`${p} ${s} ${r} = ${neg(in1)}`)}`, `ואז: ${m(`${neg(in1)} ${s} ${t} = ${neg(v)}`)}`]);
      }
      if (!op.mono) return null;
      const x = R(1, 9), r = R(1, 6), t = op.f(x, r);
      const o = opts(N(x), [trap(t > 0 ? N(t) : null, 'question', 'זו התוצאה הנתונה, לא x.'), trap(I(x + r), null), trap(N(r), 'order')], near(x));
      if (!o || o.opts.some((h, i) => i !== o.answer && op.f(+h.replace(/<[^>]+>/g, '').replace('−', '-'), r) === t)) return null;
      return q(`${def} נתון ש-${m(`x ${s} ${r} = ${neg(t)}`)}, ו-x חיובי. מהו x?`, o,
        [`לפי ההגדרה: ${m(op.s.replace(/a/g, 'x').replace(/b/g, `(${r})`) + ` = ${neg(t)}`)}`, `פותרים (או מציבים את התשובות): ${m(`x = ${x}`)}`]);
    },
  };

  /* ---------- percent ---------- */
  const pc = x => `${num(x)}%`;
  const chg = v => T(v === 0 ? 'לא השתנה' : `${v > 0 ? 'עלה' : 'ירד'} ב-${m(pc(Math.abs(v)))}`, Math.round(v * 100));
  const percent = {
    name: 'אחוזים', hint: 'אחוז הוא תמיד ״מתוך״ משהו. שאלו: מהו הבסיס – ה-100% – בכל שלב?',
    tip: 'הציבו 100 כמחיר ההתחלתי: עלייה של 20% → 120, ירידה של 20% → 96.',
    make(L) {
      if (L === 1) {
        const B = pick([20, 25, 40, 50, 80, 120, 150, 200, 250, 400]), p = pick([5, 10, 15, 20, 25, 30, 40, 60, 75, 80]);
        const A = B * p / 100; if (!Number.isInteger(A)) return null;
        if (Math.random() < .5) {
          return q(`כמה הם ${m(pc(p))} מתוך ${m(B)}?`, opts(N(A), [trap(I(B * 100 / p), 'base', 'חילקתם במקום לכפול.'), trap(I(B - A), 'partwhole', 'זה מה שנשאר, לא האחוזים שנשאלו.'), trap(I(B + A), 'partwhole')], near(A)),
            [`${m(`${B} × ${p}/100 = ${A}`)}`]);
        }
        const inv = B * 100 / A;
        return q(`${m(A)} הם כמה אחוזים מתוך ${m(B)}?`, opts(T(m(pc(p)), p), [trap(Number.isInteger(inv) && inv !== p ? T(m(pc(inv)), inv) : null, 'base', 'חילקתם את השלם בחלק – הפוך.'), trap(T(m(pc(100 - p)), 100 - p), 'partwhole'), trap(T(m(pc(B - A)), B - A), 'question')],
          [5, 10, 20, -5, 15].map(d => p + d).filter(v => v > 0 && v < 100).map(v => T(m(pc(v)), v))),
          [`${m(`${A} : ${B} = ${num(A / B)}`)}`, `${m(`${num(A / B)} × 100 = ${pc(p)}`)}`]);
      }
      if (L === 2) {
        const up = pick([10, 20, 25, 30, 40, 50]), dn = pick([10, 20, 25, 30, 40, 50]);
        const v = Math.round(((1 + up / 100) * (1 - dn / 100) - 1) * 10000) / 100;
        if (Math.abs(v * 10 - Math.round(v * 10)) > 1e-9 || v === 0) return null;   // at most one decimal
        const first = Math.random() < .5;
        const story = first ? `מחיר של מוצר עלה ב-${m(pc(up))}, ולאחר מכן ירד ב-${m(pc(dn))}.` : `מחיר של מוצר ירד ב-${m(pc(dn))}, ולאחר מכן עלה ב-${m(pc(up))}.`;
        return q(`${story} כיצד השתנה המחיר הסופי לעומת המחיר המקורי?`,
          opts(chg(v), [trap(chg(up - dn), 'cancel', 'האחוז השני מחושב מהמחיר החדש, לא מהמקורי.'), trap(chg(-v), 'sign'), trap(chg(up + dn === 0 ? 1 : (up - dn) || (v > 0 ? -1 : 1) * Math.abs(v) * 2), null)],
            [chg(v + 1), chg(v - 1), chg(v * 2)]),
          [`נניח שהמחיר המקורי הוא ${m(100)}.`, first ? `אחרי העלייה: ${m(num(100 + up))}; אחרי הירידה: ${m(`${num(100 + up)} × ${num(1 - dn / 100)} = ${num(100 + v)}`)}` : `אחרי הירידה: ${m(num(100 - dn))}; אחרי העלייה: ${m(`${num(100 - dn)} × ${num(1 + up / 100)} = ${num(100 + v)}`)}`,
            `השינוי: ${v > 0 ? 'עלייה' : 'ירידה'} של ${m(pc(Math.abs(v)))}.`]);
      }
      if (Math.random() < .5) {
        const p = pick([10, 20, 25, 40, 50, 60, 75]), O = 20 * R(1, 30), P = O * (100 - p) / 100;
        const wrong = P * (100 + p) / 100; if (!Number.isInteger(P)) return null;
        return q(`לאחר הנחה של ${m(pc(p))} שילמה גלית ${m(P)} ₪ על מעיל. מה היה מחיר המעיל לפני ההנחה (ב-₪)?`,
          opts(N(O), [trap(I(wrong), 'base', `הוספתם ${m(pc(p))} מהמחיר אחרי ההנחה, אבל ההנחה חושבה מהמחיר המקורי.`), trap(I(P + p), 'units', 'הוספתם את האחוז כאילו היה סכום בשקלים.'), trap(I(P + P * p / 100 + 10), null)], [O + 10, O - 10, O + 20, O + 5, O - 5].map(N)),
          [`אחרי ההנחה נשאר ${m(pc(100 - p))} מהמחיר: ${m(`${num((100 - p) / 100)} × מחיר = ${P}`)}`, `מחיר = ${m(`${P} : ${num((100 - p) / 100)} = ${O}`)} ₪`]);
      }
      const pairs = [[25, 20], [50, 100 / 3], [100, 50], [20, 100 / 6], [60, 37.5], [150, 60], [300, 75], [400, 80], [10, 100 / 11]].filter(([, b]) => Math.abs(b * 10 - Math.round(b * 10)) < 1e-9);
      const [a, b] = pick(pairs);
      return q(`המספר A גדול ב-${m(pc(a))} מהמספר B (שניהם חיוביים). בכמה אחוזים B קטן מ-A?`,
        opts(T(m(pc(b)), b), [trap(T(m(pc(a)), a), 'base', 'הבסיס התחלף: עכשיו משווים ל-A, לא ל-B.'), trap(T(m(pc(100 - b)), 100 - b), 'partwhole'), trap(T(m(pc(a / 2)), a / 2), null)], [T(m(pc(b + 5)), b + 5), T(m(pc(b - 5)), b - 5)]),
        [`נניח ${m('B = 100')}, ולכן ${m(`A = ${100 + a}`)}.`, `B קטן מ-A ב-${m(a)}, ביחס ל-${m(100 + a)}: ${m(`${a} : ${100 + a} = ${pc(b)}`)}`]);
    },
  };

  /* ---------- ratio ---------- */
  const rt = (a, b) => T(m(`${a}:${b}`), Math.round(a / b * 1e6));
  const ratio = {
    name: 'יחס', hint: 'יחס a:b אומר שיש ״חלקים״: מחלקים את השלם ב-a + b כדי לדעת כמה שווה חלק אחד.',
    tip: 'כשמוסיפים לאחד הצדדים, הצד השני לא משתנה – בנו משוואה סביבו.',
    make(L) {
      if (L === 1) {
        const a = R(1, 7), b = R(2, 9), k = R(2, 9); if (a === b || gcd(a, b) !== 1) return null;
        const n = (a + b) * k;
        return q(`בכיתה יש ${m(n)} תלמידים. היחס בין מספר הבנים למספר הבנות הוא ${m(`${a}:${b}`)}. כמה בנות בכיתה?`,
          opts(N(b * k), [trap(N(a * k), 'ratio', 'זה מספר הבנים.'), trap(N(k), 'question', 'זה גודל של ״חלק״ אחד.'), trap(I(n * b / a), 'ratio', 'כפלתם בשבר הפוך.')], near(b * k)),
          [`${m(`${a} + ${b} = ${a + b}`)} חלקים; חלק אחד = ${m(`${n} : ${a + b} = ${k}`)}`, `בנות: ${m(`${b} × ${k} = ${b * k}`)}`]);
      }
      if (L === 2) {
        const a = R(1, 5), b = R(2, 7), k = R(2, 8), c = R(2, 12); if (gcd(a, b) !== 1 || a === b) return null;
        const red = a * k + c, blue = b * k, g = gcd(red, blue), e = red / g, f = blue / g; if (e > 12 || f > 12 || (e === a && f === b)) return null;
        return q(`בקופסה כדורים אדומים וכחולים ביחס ${m(`${a}:${b}`)}. הוסיפו לקופסה ${m(c)} כדורים אדומים, ועכשיו היחס הוא ${m(`${e}:${f}`)}. כמה כדורים היו בקופסה לפני ההוספה?`,
          opts(N((a + b) * k), [trap(N((a + b) * k + c), 'question', 'זה מספר הכדורים אחרי ההוספה.'), trap(N(a * k), 'partwhole', 'אלה רק האדומים.'), trap(N(b * k), 'partwhole', 'אלה רק הכחולים.')], near((a + b) * k)),
          [`אדומים ${m(`${a}k`)}, כחולים ${m(`${b}k`)}. מספר הכחולים לא השתנה.`, `${m(`(${a}k + ${c}) : ${b}k = ${e} : ${f}`)} → ${m(`k = ${k}`)}`, `בהתחלה: ${m(`${a + b}k = ${(a + b) * k}`)}`]);
      }
      const p = R(1, 6), qq = R(2, 7), r = R(1, 6), s = R(2, 7); if (gcd(p, qq) !== 1 || gcd(r, s) !== 1 || p === qq || r === s) return null;
      const A = p * r, C = qq * s, g = gcd(A, C);
      return q(`נתון: ${m(`a:b = ${p}:${qq}`)} וגם ${m(`b:c = ${r}:${s}`)}. מהו היחס ${m('a:c')}?`,
        opts(rt(A / g, C / g), [trap(rt(p, s), 'ratio', 'לקחתם את הקצוות בלי להשוות את b.'), trap(rt(p * s / gcd(p * s, qq * r), qq * r / gcd(p * s, qq * r)), 'ratio', 'הכפלתם בהצלבה במקום להשוות את b.'), trap(rt((p + r) / gcd(p + r, qq + s), (qq + s) / gcd(p + r, qq + s)), null)],
          [rt(A / g + 1, C / g), rt(A / g, C / g + 1)]),
        [`משווים את b: ${m(`a:b = ${p * r}:${qq * r}`)}, ${m(`b:c = ${qq * r}:${qq * s}`)}`, `${m(`a:c = ${A}:${C} = ${A / g}:${C / g}`)}`]);
    },
  };

  /* ---------- powers ---------- */
  const pw = (b, e) => T(m(sup(b, e)), Math.round(e * Math.log(b) * 1e6));
  const powers = {
    name: 'חזקות', hint: 'מביאים לאותו בסיס: 4 = 2², 8 = 2³, 9 = 3², 27 = 3³.',
    tip: 'כפל חזקות באותו בסיס → מחברים מעריכים; חזקה של חזקה → כופלים.',
    make(L) {
      if (L === 1) {
        const b = pick([2, 3, 5, 7]), x = R(2, 9), y = R(2, 9);
        if (Math.random() < .5) {
          return q(`${m(`${sup(b, x)} · ${sup(b, y)} = ?`)}`, opts(pw(b, x + y), [trap(pw(b, x * y), 'powers', 'בכפל מחברים את המעריכים, לא כופלים.'), trap(pw(b * b, x + y), 'powers', 'הבסיס לא מוכפל.'), trap(pw(b, Math.abs(x - y) || x + y + 1), null)], [pw(b, x + y + 1), pw(b, x + y - 1)]),
            [`אותו בסיס בכפל: מחברים מעריכים, ${m(`${x} + ${y} = ${x + y}`)}`]);
        }
        return q(`${m(`(${sup(b, x)})<sup>${y}</sup> = ?`)}`, opts(pw(b, x * y), [trap(pw(b, x + y), 'powers', 'בחזקה של חזקה כופלים את המעריכים.'), trap(pw(b, x ** y > 99 ? x * y + 1 : x ** y), null), trap(pw(b * y, x), 'powers')], [pw(b, x * y + 1), pw(b, x * y - 1)]),
          [`חזקה של חזקה: כופלים, ${m(`${x} × ${y} = ${x * y}`)}`]);
      }
      if (L === 2) {
        const a = R(1, 6), b = R(1, 5), c = R(1, 9), e = 2 * a + 3 * b - c;
        return q(`נתון: ${m(`${sup(4, a)} · ${sup(8, b)} : ${sup(2, c)} = ${sup(2, 'n')}`)}. מהו n?`,
          opts(N(e), [trap(N(a + b - c), 'powers', 'שכחתם להמיר את 4 ו-8 לחזקות של 2.'), trap(N(2 * a + 3 * b + c), 'sign', 'בחילוק מחסירים מעריכים.'), trap(N(6 * a * b - c), 'powers')], near(e, false)),
          [`${m(`${sup(4, a)} = ${sup(2, 2 * a)}`)}, ${m(`${sup(8, b)} = ${sup(2, 3 * b)}`)}`, `${m(`n = ${2 * a} + ${3 * b} − ${c} = ${e}`)}`]);
      }
      const p = pick([2, 3]), mm = R(1, 3), nn = R(mm + 1, 4), d = R(1, 6), x = nn * d / (nn - mm); if (!Number.isInteger(x)) return null;
      const B1 = p ** mm, B2 = p ** nn;
      return q(`נתון: ${m(`${sup(B1, 'x')} = ${sup(B2, `x − ${d}`)}`)}. מהו x?`,
        opts(N(x), [trap(N(d), 'question'), trap(I(nn * d / (nn + mm)), 'sign'), trap(I(mm * d / (nn - mm)), 'powers', 'השוויתם עם המעריך הלא נכון.')], near(x)),
        [`בסיס משותף ${m(p)}: ${m(`${sup(p, `${mm === 1 ? '' : mm}x`)} = ${sup(p, `${nn}(x − ${d})`)}`)}`, `${m(`${mm === 1 ? '' : mm}x = ${nn}x − ${nn * d}`)} → ${m(`x = ${x}`)}`]);
    },
  };

  /* ---------- must be (parity, sign, size) — brute-forced over the domain ---------- */
  const PAR_C = [
    { s: 'x אי-זוגי ו-y זוגי', ok: (x, y) => x % 2 !== 0 && y % 2 === 0 }, { s: 'x + y אי-זוגי', ok: (x, y) => (x + y) % 2 !== 0 },
    { s: 'x · y זוגי ו-x אי-זוגי', ok: (x, y) => (x * y) % 2 === 0 && x % 2 !== 0 }, { s: 'x − y זוגי', ok: (x, y) => (x - y) % 2 === 0 },
  ];
  const PAR_E = [['x + y', (x, y) => x + y], ['x · y', (x, y) => x * y], ['2x + y', (x, y) => 2 * x + y], ['x + 2y', (x, y) => x + 2 * y], ['x² + y', (x, y) => x * x + y],
    ['x · y + 1', (x, y) => x * y + 1], ['3x + y', (x, y) => 3 * x + y], ['x² + y²', (x, y) => x * x + y * y], ['x + y + 1', (x, y) => x + y + 1], ['(x + 1) · y', (x, y) => (x + 1) * y],
    ['x² − y', (x, y) => x * x - y], ['x · (y + 1)', (x, y) => x * (y + 1)]];
  // sign conditions as predicates, checked on a dense set of values (fractions near 0 and 1 included: coarse grids miss counterexamples)
  const SGN_C = [
    { s: 'x &lt; 0 &lt; y', ok: (x, y) => x < 0 && y > 0 }, { s: 'x &lt; y &lt; 0', ok: (x, y) => x < y && y < 0 },
    { s: '0 &lt; x &lt; y', ok: (x, y) => 0 < x && x < y }, { s: 'x &lt; −1 ו-0 &lt; y &lt; 1', ok: (x, y) => x < -1 && y > 0 && y < 1 },
  ];
  const VALS = (() => { const v = [.02, .05, .1, .2, .3, .4, .5, .6, .7, .8, .9, .95, .99, 1, 1.01, 1.1, 1.5, 2, 3, 5, 8, 20]; return [...v, ...v.map(x => -x)]; })();
  const SGN_E = [['x + y', (x, y) => x + y], ['y − x', (x, y) => y - x], ['x − y', (x, y) => x - y], ['x · y', (x, y) => x * y], ['x² · y', (x, y) => x * x * y],
    ['x · y²', (x, y) => x * y * y], [fracH('x', 'y'), (x, y) => x / y], ['x² − y²', (x, y) => x * x - y * y], ['x + y²', (x, y) => x + y * y], ['−x · y', (x, y) => -x * y], ['x³ · y', (x, y) => x ** 3 * y], ['y² − x', (x, y) => y * y - x]];
  const SIZE_C = [{ s: '0 &lt; x &lt; 1', d: [.01, .99] }, { s: '−1 &lt; x &lt; 0', d: [-.99, -.01] }, { s: 'x &gt; 1', d: [1.01, 50] }];
  const SIZE_E = [['x', x => x], ['x²', x => x * x], ['x³', x => x ** 3], [fracH(1, 'x'), x => 1 / x], ['2x', x => 2 * x], [fracH('x', 2), x => x / 2], ['−x', x => -x], ['√x', x => (x >= 0 ? Math.sqrt(x) : NaN)], ['x − 1', x => x - 1]];
  const grid = ([a, b], n = 9) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
  const must = {
    name: 'חייב להיות', hint: 'שאלו ״האם זה נכון תמיד?״. מספיקה דוגמה נגדית אחת כדי לפסול תשובה.',
    tip: 'הציבו כמה זוגות מספרים שמקיימים את הנתון – גם שליליים, גם שברים, גם 1.',
    make(L) {
      const kind = L === 1 ? 'par' : L === 2 ? pick(['par', 'sgn']) : pick(['sgn', 'size']);
      let cond, cls, ask, pool;
      if (kind === 'par') {
        cond = pick(PAR_C);
        const pts = []; for (let x = -7; x <= 7; x++) for (let y = -7; y <= 7; y++) if (cond.ok(x, y)) pts.push([x, y]);
        const want = pick([1, 0]);
        ask = want ? 'חייב להיות אי-זוגי' : 'חייב להיות זוגי';
        cls = f => { const r = pts.map(([x, y]) => Math.abs(f(x, y)) % 2); return r.every(v => v === want) ? 'yes' : r.every(v => v !== want) ? 'no' : 'maybe'; };
        pool = PAR_E;
      } else if (kind === 'sgn') {
        cond = pick(SGN_C);
        const pts = []; for (const x of VALS) for (const y of VALS) if (cond.ok(x, y)) pts.push([x, y]);
        const want = pick([1, -1]);
        ask = want > 0 ? 'חייב להיות חיובי' : 'חייב להיות שלילי';
        cls = f => { const r = pts.map(([x, y]) => Math.sign(f(x, y))); return r.every(v => v === want) ? 'yes' : r.every(v => v !== want) ? 'no' : 'maybe'; };
        pool = SGN_E;
      } else {
        cond = pick(SIZE_C);
        const xs = grid(cond.d, 200), big = pick([1, 0]);
        ask = big ? 'הוא תמיד הגדול ביותר' : 'הוא תמיד הקטן ביותר';
        const cands = SIZE_E.filter(([, f]) => xs.every(x => isFinite(f(x))));
        const four = U.shuffle(cands).slice(0, 4);
        const best = four.filter(([, f]) => xs.every(x => four.every(([, g]) => g === f || (big ? f(x) > g(x) + 1e-9 : f(x) < g(x) - 1e-9))));
        if (best.length !== 1) return null;
        const o = opts(T(m(best[0][0])), four.filter(e => e !== best[0]).map(([s]) => trap(T(m(s)), 'must', 'נכון רק לחלק מהערכים, או לא בכלל.')));
        return q(`נתון: ${m(cond.s)}. איזה מהביטויים הבאים ${ask}?`, o,
          [`בודקים בשני ערכים רחוקים זה מזה בתחום, למשל ${m(`x = ${cond.d[0] < 0 ? '−0.9' : cond.d[1] < 1 ? '0.1' : '2'}`)} ו-${m(`x = ${cond.d[0] < 0 ? '−0.1' : cond.d[1] < 1 ? '0.9' : '10'}`)}.`, `רק ${m(best[0][0])} ${big ? 'גדול' : 'קטן'} מכל השאר בכל התחום.`],
          { kind: 'size', domain: cond.d });
      }
      const yes = pool.filter(([, f]) => cls(f) === 'yes'), rest = pool.filter(([, f]) => cls(f) !== 'yes');
      if (!yes.length || rest.length < 3) return null;
      const ans = pick(yes), wrong = U.shuffle(rest).slice(0, 3);
      if (L === 3 && !wrong.some(([, f]) => cls(f) === 'maybe')) return null;
      return q(`נתון: ${m(cond.s)}${kind === 'par' ? ' (x ו-y שלמים)' : ''}. איזה מהביטויים הבאים ${ask}?`,
        opts(T(m(ans[0])), wrong.map(([s, f]) => trap(T(m(s)), cls(f) === 'maybe' ? 'must' : null, cls(f) === 'maybe' ? 'יכול להתקיים, אבל לא תמיד.' : 'אף פעם לא מתקיים.'))),
        [kind === 'par' ? 'מציבים מספרים שמקיימים את הנתון, למשל ' + m(cond.s.startsWith('x אי') ? 'x = 3, y = 2' : 'כמה זוגות') + '.' : 'מציבים ערכים מהתחום, גם קרובים לגבולות.', `${m(ans[0])} מתקיים בכל המקרים; כל אחת מהאחרות נכשלת לפחות פעם אחת.`]);
    },
  };

  /* ---------- remainders and multiples ---------- */
  const divis = {
    name: 'שארית וכפולות', hint: 'מספר שנותן שארית r בחלוקה ב-d אפשר לכתוב כ-d·k + r. הציבו את המספר הקטן ביותר כזה.',
    tip: 'הציבו מספר אמיתי: אם השארית בחלוקה ב-7 היא 3, נסו n = 10.',
    make(L) {
      if (L === 1) {
        const d = R(4, 9), r = R(1, d - 1), a = R(2, 9), ans = (r + a) % d; if (r + a < d) return null;
        return q(`כשמחלקים את המספר השלם n ב-${m(d)}, השארית היא ${m(r)}. מה השארית כשמחלקים את ${m(`n + ${a}`)} ב-${m(d)}?`,
          opts(N(ans), [trap(I(r + a), 'remainder', `${m(r + a)} גדול מ-${m(d)}, ולכן הוא לא יכול להיות שארית.`), trap(I(a % d), 'question'), trap(I(r), null)], [0, 1, 2, 3, 4, 5, 6, 7, 8].map(N)),
          [`נציב ${m(`n = ${d + r}`)}: ${m(`${d + r + a} = ${d} × ${Math.floor((d + r + a) / d)} + ${ans}`)}`]);
      }
      if (L === 2) {
        const d = R(5, 11), r = R(2, d - 1), a = R(2, 6), ans = (a * r) % d; if (a * r < d) return null;
        return q(`כשמחלקים את המספר השלם n ב-${m(d)}, השארית היא ${m(r)}. מה השארית כשמחלקים את ${m(`${a}n`)} ב-${m(d)}?`,
          opts(N(ans), [trap(I(a * r), 'remainder', 'הכפלתם את השארית, אבל לא חילקתם שוב.'), trap(I(r), null), trap(I((a + r) % d), null)], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(N)),
          [`${m(`${a}n = ${a}(${d}k + ${r}) = ${a * d}k + ${a * r}`)}`, `${m(`${a * r} = ${d} × ${Math.floor(a * r / d)} + ${ans}`)}`]);
      }
      const a = R(4, 15), b = R(4, 15); if (a === b || gcd(a, b) === 1 || a % b === 0 || b % a === 0) return null;
      const L1 = lcm(a, b);
      if (Math.random() < .5) {
        return q(`נורה אדומה מהבהבת כל ${m(a)} שניות, ונורה ירוקה כל ${m(b)} שניות. כרגע שתיהן הבהבו יחד. בעוד כמה שניות יהבהבו שוב יחד לראשונה?`,
          opts(N(L1), [trap(I(a * b), 'question', 'זה זמן משותף, אבל לא הראשון.'), trap(I(gcd(a, b)), 'question', 'זה המחלק המשותף, לא הכפולה.'), trap(I(a + b), null)], [L1 * 2, L1 + a, L1 - b].map(N)),
          [`מחפשים את הכפולה המשותפת הקטנה ביותר של ${m(a)} ו-${m(b)}: ${m(L1)}`]);
      }
      const Nn = R(60, 240), ans = Math.floor(Nn / L1);
      return q(`כמה מהמספרים השלמים מ-${m(1)} עד ${m(Nn)} מתחלקים גם ב-${m(a)} וגם ב-${m(b)}?`,
        opts(N(ans), [trap(I(Math.floor(Nn / (a * b))), 'question', `מתחלק ב-${m(a)} וב-${m(b)} ⇔ מתחלק בכפולה המשותפת הקטנה ${m(L1)}, לא במכפלה.`), trap(I(Math.floor(Nn / a) + Math.floor(Nn / b)), null), trap(I(ans + 1), 'off1')], near(ans)),
        [`מתחלק בשניהם ⇔ מתחלק ב-${m(`lcm = ${L1}`)}`, `${m(`${Nn} : ${L1}`)} → ${m(ans)} כפולות`]);
    },
  };

  /* ---------- average ---------- */
  const average = {
    name: 'ממוצע', hint: 'ממוצע × מספר האיברים = הסכום. עובדים עם סכומים, לא עם ממוצעים.',
    tip: 'כשמוסיפים או מורידים איבר – השוו את הסכום לפני ואחרי.',
    make(L) {
      if (L === 1) {
        const n = R(3, 8), a = R(8, 40), b = a + pick([-3, -2, -1, 1, 2, 3, 4]), x = (n + 1) * b - n * a; if (x <= 0) return null;
        return q(`הממוצע של ${m(n)} מספרים הוא ${m(a)}. הוסיפו מספר נוסף, והממוצע של כל ${m(n + 1)} המספרים הוא ${m(b)}. מהו המספר שהוסיפו?`,
          opts(N(x), [trap(I(b), 'question', 'זה הממוצע החדש, לא המספר שנוסף.'), trap(I(b + (b - a)), null), trap(I(Math.abs(n * (b - a))), 'question')], near(x)),
          [`סכום לפני: ${m(`${n} × ${a} = ${n * a}`)}`, `סכום אחרי: ${m(`${n + 1} × ${b} = ${(n + 1) * b}`)}`, `המספר: ${m(`${(n + 1) * b} − ${n * a} = ${x}`)}`]);
      }
      if (L === 2) {
        const n1 = R(2, 6) * 5, n2 = R(2, 6) * 5, a1 = R(60, 95), a2 = R(60, 95); if (a1 === a2 || n1 === n2) return null;
        const t = (n1 * a1 + n2 * a2) / (n1 + n2); if (Math.abs(t * 10 - Math.round(t * 10)) > 1e-9) return null;
        const simple = (a1 + a2) / 2;
        return q(`בכיתה א׳ ${m(n1)} תלמידים, והציון הממוצע שלהם ${m(a1)}. בכיתה ב׳ ${m(n2)} תלמידים, והציון הממוצע שלהם ${m(a2)}. מה הציון הממוצע של כל התלמידים בשתי הכיתות?`,
          opts(N(t), [trap(N(simple), 'avgweight', 'בכיתות יש מספר שונה של תלמידים, ולכן הממוצע משוקלל.'), trap(N(Math.round((n1 * a2 + n2 * a1) / (n1 + n2) * 10) / 10), 'avgweight', 'הצמדתם כל ממוצע לכיתה הלא נכונה.'), trap(N(t + (t > simple ? 1 : -1)), null)], [N(t + .5), N(t - .5), N(t + 2)]),
          [`סכום הציונים: ${m(`${n1} × ${a1} + ${n2} × ${a2} = ${n1 * a1 + n2 * a2}`)}`, `לחלק ב-${m(n1 + n2)}: ${m(num(t))}`]);
      }
      const k = pick([3, 5, 7]), mid = 2 * R(5, 30) + 1, top = mid + (k - 1);
      return q(`הממוצע של ${m(k)} מספרים אי-זוגיים עוקבים הוא ${m(mid)}. מהו הגדול מביניהם?`,
        opts(N(top), [trap(N(mid + (k - 1) / 2 + ((k - 1) / 2) % 2), 'question', 'אלה מספרים אי-זוגיים: ההפרש בין שכנים הוא 2.'), trap(N(top + 2), 'off1', `מעל האמצעי יש רק ${(k - 1) / 2} מספרים.`), trap(N(mid + 2 * k - 2 + (k % 2 ? 0 : 1)), null)], [N(top - 2), N(top + 4)]),
        [`במספרים עוקבים במרווח קבוע, הממוצע הוא האמצעי: ${m(mid)}`, `יש ${m((k - 1) / 2)} מספרים מעליו, כל אחד גדול ב-2: ${m(`${mid} + ${k - 1} = ${top}`)}`]);
    },
  };

  /* ---------- counting and probability ---------- */
  const fact = n => (n <= 1 ? 1 : n * fact(n - 1));
  const combi = {
    name: 'קומבינטוריקה והסתברות', hint: 'שאלו קודם: האם הסדר חשוב? האם מחזירים?',
    tip: 'הסתברות = מקרים רצויים חלקי כל המקרים, כשכל המקרים שווי סיכוי.',
    make(L) {
      if (L === 1) {
        if (Math.random() < .5) {
          const a = R(2, 6), b = R(2, 6), c = R(2, 4);
          return q(`לנועם יש ${m(a)} חולצות, ${m(b)} מכנסיים ו-${m(c)} זוגות נעליים. בכמה דרכים שונות אפשר להתלבש בחולצה, מכנסיים ונעליים?`,
            opts(N(a * b * c), [trap(N(a + b + c), 'count', 'בבחירה של כמה דברים יחד – כופלים, לא מחברים.'), trap(N(a * b), 'question', 'שכחתם את הנעליים.'), trap(N(a * b + c), null)], near(a * b * c)),
            [`${m(`${a} × ${b} × ${c} = ${a * b * c}`)}`]);
        }
        const n = R(3, 6);
        return q(`בכמה דרכים שונות אפשר לסדר ${m(n)} ספרים שונים בשורה על מדף?`, opts(N(fact(n)), [trap(N(n * n), 'count'), trap(N(n * (n - 1)), 'count', 'זה רק סידור של שני המקומות הראשונים.'), trap(N(2 ** n), null)], near(fact(n))),
          [`למקום הראשון ${m(n)} אפשרויות, לשני ${m(n - 1)}, וכן הלאה: ${m(`${n}! = ${fact(n)}`)}`]);
      }
      if (L === 2) {
        const n = R(5, 10), ord = Math.random() < .5, pairs = n * (n - 1) / 2;
        return ord
          ? q(`מתוך ${m(n)} מועמדים בוחרים יו״ר וסגן (אדם אחד לכל תפקיד). כמה אפשרויות בחירה יש?`, opts(N(n * (n - 1)), [trap(N(pairs), 'count', 'כאן הסדר חשוב: יו״ר וסגן הם תפקידים שונים.'), trap(N(n * n), 'count', 'אותו אדם לא יכול למלא שני תפקידים.'), trap(N(2 * n), null)], near(n * (n - 1))),
            [`${m(`${n} × ${n - 1} = ${n * (n - 1)}`)}`])
          : q(`מתוך ${m(n)} מועמדים בוחרים ועדה של ${m(2)} חברים (בלי תפקידים). כמה ועדות שונות אפשר להרכיב?`, opts(N(pairs), [trap(N(n * (n - 1)), 'count', 'בוועדה הסדר לא חשוב: כל זוג נספר פעמיים.'), trap(N(2 * n), null), trap(N(n * n), null)], near(pairs)),
            [`${m(`${n} × ${n - 1} = ${n * (n - 1)}`)} סידורים, וכל זוג נספר פעמיים: ${m(`${n * (n - 1)} : 2 = ${pairs}`)}`]);
      }
      if (Math.random() < .5) {
        const r = R(2, 6), b = R(2, 7), n = r + b;
        return q(`בכד ${m(r)} כדורים אדומים ו-${m(b)} כחולים. מוציאים באקראי שני כדורים, בזה אחר זה, בלי להחזיר. מה ההסתברות ששניהם אדומים?`,
          opts(F(r * (r - 1), n * (n - 1)), [trap(F(r * r, n * n), 'prob', 'הכדור הראשון לא הוחזר, אז בשלב השני יש פחות כדורים.'), trap(F(r, n), 'question', 'זו ההסתברות לאדום אחד.'), trap(F(r - 1, n - 1), 'question')], [F(2 * r, n * (n - 1)), F(r * (r - 1), n * n)]),
          [`ראשון אדום: ${m(fracH(r, n))}; שני אדום (נשארו ${m(r - 1)} מתוך ${m(n - 1)}): ${m(fracH(r - 1, n - 1))}`, `${m(`${fracH(r, n)} × ${fracH(r - 1, n - 1)}`)} = ${F(r * (r - 1), n * (n - 1)).h}`]);
      }
      const s = R(3, 11), ways = 6 - Math.abs(7 - s);
      return q(`מטילים שתי קוביות משחק רגילות (הוגנות). מה ההסתברות שסכום המספרים יהיה ${m(s)}?`,
        opts(F(ways, 36), [trap(F(1, 11), 'prob', 'יש 11 סכומים אפשריים, אבל הם לא שווי סיכוי.'), trap(F(ways, 21), 'prob', 'ספרתם זוגות בלי סדר; כל קובייה נפרדת.'), trap(F(ways + 1, 36), 'off1')], [F(ways, 18), F(ways - 1, 36), F(1, 6)]),
        [`יש ${m('6 × 6 = 36')} תוצאות שוות סיכוי.`, `זוגות עם סכום ${m(s)}: ${m(ways)}`, `ההסתברות: ${F(ways, 36).h}`]);
    },
  };

  /* ---------- two equations ---------- */
  const system = {
    name: 'שתי משוואות', hint: 'לפני שפותרים – בדקו מה נשאל. לפעמים חיבור או חיסור של המשוואות נותן את התשובה מיד.',
    tip: '(x + y)² = x² + 2xy + y²: נוסחת הכפל המקוצר חוסכת פתרון מלא.',
    make(L) {
      if (L === 1) {
        const x = R(2, 15), y = R(1, 12); if (x === y) return null;
        return q(`נתון: ${m(`x + y = ${x + y}`)} וגם ${m(`x − y = ${neg(x - y)}`)}. מהו ${m('x · y')}?`,
          opts(N(x * y), [trap(N(x + y), 'question'), trap(N(x), 'question', 'זה x, לא המכפלה.'), trap(N((x + y) * (x - y)), null)], near(x * y)),
          [`מחברים: ${m(`2x = ${2 * x}`)} → ${m(`x = ${x}`)}, ולכן ${m(`y = ${y}`)}`, `${m(`x · y = ${x * y}`)}`]);
      }
      if (L === 2) {
        const a = R(2, 5), b = R(2, 5), k = R(2, 4), c = R(3, 30);
        return q(`נתון: ${m(`${a}x + ${b}y = ${c}`)}. מהו ${m(`${a * k}x + ${b * k}y`)}?`,
          opts(N(c * k), [trap(N(c + k), 'question'), trap(N(c * k * k), null), trap(I(c * (a * k + b * k) / (a + b)) || N(c * k + 1), null)], near(c * k)),
          [`${m(`${a * k}x + ${b * k}y = ${k}(${a}x + ${b}y) = ${k} × ${c} = ${c * k}`)}`, 'אין צורך לדעת את x ואת y.']);
      }
      const x = R(-6, 9), y = R(-6, 9); if (x === y || !x || !y) return null;
      const s = x + y, p = x * y, ans = s * s - 2 * p;
      return q(`נתון: ${m(`x + y = ${neg(s)}`)} וגם ${m(`x · y = ${neg(p)}`)}. מהו ${m('x² + y²')}?`,
        opts(N(ans), [trap(N(s * s), 'powers', 'ריבוע של סכום הוא לא סכום של ריבועים.'), trap(N(s * s - p), 'powers'), trap(N(s * s + 2 * p), 'sign')], near(ans)),
        [`${m('(x + y)² = x² + 2xy + y²')}`, `${m(`x² + y² = ${s < 0 ? `(${neg(s)})` : s}² − 2 · ${p < 0 ? `(${neg(p)})` : p} = ${ans}`)}`]);
    },
  };

  /* ---------- word problems: motion, work, purchase ---------- */
  const motion = {
    name: 'תנועה', hint: 'דרך = מהירות × זמן. שימו לב ליחידות: דקות או שעות?',
    tip: 'מהירות ממוצעת = כל הדרך חלקי כל הזמן – לא ממוצע המהירויות.',
    make(L) {
      if (L === 1) {
        const v = pick([30, 40, 45, 50, 60, 72, 80, 90]), mins = pick([10, 15, 20, 30, 40, 45, 50, 75, 90]), d = v * mins / 60; if (!Number.isInteger(d)) return null;
        return q(`רכב נוסע במהירות קבועה של ${m(v)} קמ״ש. כמה דקות ייקח לו לעבור ${m(d)} ק״מ?`,
          opts(N(mins), [trap(I(d / v), 'units', 'זה הזמן בשעות. השאלה בדקות.'), trap(I(v / d * 60), null), trap(I(d * 60 / v + 10), null)], near(mins)),
          [`זמן = דרך : מהירות = ${m(`${d} : ${v}`)} שעות`, `${m(`${num(d / v)} × 60 = ${mins}`)} דקות`]);
      }
      if (L === 2) {
        const [v1, v2] = pick([[30, 60], [40, 60], [20, 30], [60, 90], [12, 24], [40, 120], [30, 70], [45, 90], [60, 40], [50, 75]]), avg = 2 * v1 * v2 / (v1 + v2);
        return q(`דנה נסעה מעיר א׳ לעיר ב׳ במהירות של ${m(v1)} קמ״ש, וחזרה באותה דרך במהירות של ${m(v2)} קמ״ש. מה הייתה המהירות הממוצעת שלה בכל הנסיעה (בקמ״ש)?`,
          opts(N(avg), [trap(N((v1 + v2) / 2), 'avgspeed', 'בנסיעה האיטית עבר יותר זמן, ולכן היא שוקלת יותר.'), trap(N(Math.abs(v2 - v1)), null), trap(N(Math.round((v1 + v2) / 2 + Math.abs(v1 - v2) / 4)), null)], [N(avg + 2), N(avg - 2), N(avg + 5)]),
          [`נניח שהמרחק ${m(v1 * v2 / gcd(v1, v2))} ק״מ (מתחלק בשתי המהירויות).`, `זמנים: ${m(num(v2 / gcd(v1, v2)))} ו-${m(num(v1 / gcd(v1, v2)))} שעות`, `${m(`${2 * v1 * v2 / gcd(v1, v2)} : ${(v1 + v2) / gcd(v1, v2)} = ${num(avg)}`)} קמ״ש`]);
      }
      const v1 = R(4, 12) * 5, v2 = R(4, 12) * 5, t = pick([.5, 1, 1.5, 2, 2.5, 3]), D = (v1 + v2) * t; if (!Number.isInteger(D)) return null;
      return q(`שני רכבים יוצאים באותו רגע זה לקראת זה משתי ערים שהמרחק ביניהן ${m(D)} ק״מ. האחד נוסע במהירות ${m(v1)} קמ״ש, והשני במהירות ${m(v2)} קמ״ש. כעבור כמה דקות ייפגשו?`,
        opts(N(t * 60), [trap(I(D / Math.abs(v1 - v2) * 60), 'sign', 'הם נוסעים זה לקראת זה, אז המהירויות מתחברות.'), trap(I(t), 'units', 'זה הזמן בשעות.'), trap(I(D / Math.max(v1, v2) * 60), null)], [N(t * 60 + 15), N(t * 60 - 15), N(t * 60 + 30)]),
        [`בכל שעה המרחק ביניהם קטן ב-${m(`${v1} + ${v2} = ${v1 + v2}`)} ק״מ`, `${m(`${D} : ${v1 + v2} = ${num(t)}`)} ${t === 1 ? 'שעה' : 'שעות'} = ${m(t * 60)} דקות`]);
    },
  };
  const WORK = [[3, 6], [4, 12], [6, 12], [10, 15], [12, 24], [20, 30], [6, 3], [12, 4], [15, 10], [8, 24], [5, 20], [9, 18], [12, 6], [30, 20], [6, 30]];
  const work = {
    name: 'הספק', hint: 'עבודה בשעה = 1 חלקי הזמן. כשעובדים יחד – מחברים הספקים, לא זמנים.',
    tip: 'בחרו גודל עבודה נוח (כפולה משותפת של הזמנים) ועבדו עם מספרים שלמים.',
    make(L) {
      const [a, b] = pick(WORK), t = a * b / (a + b); if (!Number.isInteger(t)) return null;
      if (L <= 2) {
        return q(`ברז א׳ ממלא בריכה ב-${m(a)} שעות, וברז ב׳ ממלא אותה ב-${m(b)} שעות. בכמה שעות ימלאו אותה שני הברזים יחד?`,
          opts(N(t), [trap(N((a + b) / 2), 'avgweight', 'יחד ממלאים מהר יותר מכל ברז לבד – לכן התשובה קטנה מ-' + m(Math.min(a, b)) + '.'), trap(N(a + b), 'question'), trap(N(Math.abs(a - b)) , null)], [N(t + 1), N(t + 2), N(t - 1)].filter(v => v.v > 0)),
          [`בשעה: ${m(`${fracH(1, a)} + ${fracH(1, b)} = ${fracH(1, t)}`)} מהבריכה`, `לכן ${m(t)} שעות`]);
      }
      return q(`צבע ודני צובעים יחד גדר ב-${m(t)} שעות. צבע לבדו צובע אותה ב-${m(a)} שעות. בכמה שעות יצבע דני את הגדר לבדו?`,
        opts(N(b), [trap(N(Math.abs(a - t)), 'question', 'הפרש זמנים אינו זמן עבודה.'), trap(N(a + t), null), trap(I(2 * t), null)], near(b)),
        [`דני בשעה: ${m(`${fracH(1, t)} − ${fracH(1, a)} = ${fracH(1, b)}`)}`, `לכן ${m(b)} שעות`]);
    },
  };
  const cnt = (n, sg, pl, f) => (n === 1 ? `${sg} ${f ? 'אחת' : 'אחד'}` : `${m(n)} ${pl}`);
  const buy = {
    name: 'קנייה ומחירים', hint: 'תרגמו את הסיפור לשתי משוואות, ואז חברו או חסרו אותן.',
    tip: 'הציבו את התשובות: לפעמים זה מהיר יותר מפתרון.',
    make(L) {
      const p = R(2, 12), n = R(2, 15); if (p === n) return null;
      const a1 = R(1, 4), b1 = R(1, 4), a2 = R(1, 4), b2 = R(1, 4); if (a1 * b2 === a2 * b1) return null;
      if (L === 1) {
        const tot = 3 * p + 3 * n;
        return q(`${m(3)} עטים ו-${m(3)} מחברות עולים יחד ${m(tot)} ₪. כמה עולים עט אחד ומחברת אחת יחד (ב-₪)?`,
          opts(N(p + n), [trap(N(tot), 'question'), trap(I(tot / 6), 'question', 'זה מחיר ממוצע של פריט, לא של זוג.'), trap(N(p + n + 3), null)], near(p + n)),
          [`${m(`3 × (עט + מחברת) = ${tot}`)} → ${m(`עט + מחברת = ${p + n}`)}`]);
      }
      return q(`${cnt(a1, 'עט', 'עטים')} ו${b1 === 1 ? '' : '-'}${cnt(b1, 'מחברת', 'מחברות', 1)} עולים יחד ${m(a1 * p + b1 * n)} ₪. ${cnt(a2, 'עט', 'עטים')} ו${b2 === 1 ? '' : '-'}${cnt(b2, 'מחברת', 'מחברות', 1)} עולים יחד ${m(a2 * p + b2 * n)} ₪. כמה עולה עט אחד (ב-₪)?`,
        opts(N(p), [trap(N(n), 'question', 'זה מחיר המחברת.'), trap(I(Math.abs((a1 * p + b1 * n) - (a2 * p + b2 * n))), null), trap(N(p + n), 'question')], near(p)),
        [`נסמן עט = x, מחברת = y: ${m(`${lin(a1, 0)} + ${lin(b1, 0, 'y')} = ${a1 * p + b1 * n}`)}, ${m(`${lin(a2, 0)} + ${lin(b2, 0, 'y')} = ${a2 * p + b2 * n}`)}`, `פותרים (או מציבים את התשובות): ${m(`x = ${p}`)}, ${m(`y = ${n}`)}`]);
    },
  };

  return {
    algebra: { name: 'אלגברה ומספרים', fams: { lineq, oper, percent, ratio, powers, must, divis, average, combi, system } },
    word: { name: 'בעיות מילוליות', fams: { motion, work, buy } },
  };
})();
