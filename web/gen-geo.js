'use strict';
/* Quantitative reasoning, geometry and chart inference. Every number needed is also stated in the text (the drawing illustrates,
   "not necessarily to scale", as in the exam). Chart questions come as single items or as a set of 4 on one chart (simulations). */
const GG = (() => {
  const { R, pick, shuffle, m, num, N, F, Pi, T, opts, near, trap, gcd, fracH, svg, line, txt, poly } = U;
  const I = x => (Number.isInteger(x) ? N(x) : null);
  const q = (stem, o, explain, fig = '', more = {}) => (o ? { stem, ...o, explain, fig, ...more } : null);
  const deg = d => d * Math.PI / 180;
  const NOTE = '<div class="note">השרטוט אינו בהכרח לפי קנה מידה.</div>';
  const A = 'stroke="currentColor" stroke-width="2.5" fill="none" stroke-linejoin="round"';
  const LBL = 'font-size="15" font-weight="700" fill="currentColor" text-anchor="middle" dominant-baseline="middle"';
  const HL = 'font-size="15" font-weight="800" fill="var(--accent)" text-anchor="middle" dominant-baseline="middle"';

  /** Triangle with base angles a (left) and b (right); labels at the vertices: [left, right, apex] (null = none). */
  function triFig(a, b, labels, { ext = false, marks = '' } = {}) {
    const base = 220, s = base * Math.sin(deg(b)) / Math.sin(deg(a + b));
    const h = s * Math.sin(deg(a)), W = 280, H = Math.max(80, h + 40);
    const Lx = 30, y0 = H - 18, Rx = Lx + base, Ax = Lx + s * Math.cos(deg(a)), Ay = y0 - h;
    const pts = [[Lx, y0], [Rx, y0], [Ax, Ay]];
    const at = (P, Q1, Q2, r = 30) => {   // a point inside the angle at P, along its bisector
      const u = [Q1[0] - P[0], Q1[1] - P[1]], v = [Q2[0] - P[0], Q2[1] - P[1]], nu = Math.hypot(...u), nv = Math.hypot(...v);
      const d = [u[0] / nu + v[0] / nv, u[1] / nu + v[1] / nv], nd = Math.hypot(...d) || 1;
      return [P[0] + r * d[0] / nd, P[1] + r * d[1] / nd];
    };
    let b2 = poly(pts, A);
    if (ext) b2 += line(Rx, y0, Rx + 50, y0, A);
    const spots = [at(pts[0], pts[1], pts[2], 32), ext ? [Rx + 26, y0 - 14] : at(pts[1], pts[0], pts[2], 32), at(pts[2], pts[0], pts[1], 26)];
    labels.forEach((l, i) => { if (l) b2 += txt(spots[i][0], spots[i][1], l[0], l[1] ? HL : LBL); });
    return svg(W + (ext ? 40 : 0), H, b2 + marks);
  }

  /* ---------- angles ---------- */
  const angles = {
    name: 'זוויות', hint: 'סכום הזוויות במשולש 180°. זווית חיצונית שווה לסכום שתי הזוויות הפנימיות שאינן צמודות לה.',
    tip: 'ישרים מקבילים: זוויות מתאימות ומתחלפות שוות; זוויות חד-צדדיות משלימות ל-180°.',
    make(L) {
      if (L === 1) {
        if (Math.random() < .5) {
          const a = R(25, 85), b = R(25, 85), c = 180 - a - b; if (c < 20) return null;
          return q(`במשולש שבשרטוט שתי זוויות הן ${m(`${a}°`)} ו-${m(`${b}°`)}. מהי הזווית x?`, opts(N(c), [trap(N(180 - a), 'angle', 'חיסרתם רק זווית אחת.'), trap(N(360 - a - b), 'angle', 'סכום הזוויות במשולש הוא 180°, לא 360°.'), trap(N(Math.abs(a - b) || c + 10), null)], near(c)),
            [`${m(`x = 180° − ${a}° − ${b}° = ${c}°`)}`], triFig(a, b, [[`${a}°`], [`${b}°`], ['x', 1]]) + NOTE, { unit: '°' });
        }
        const top = 2 * R(10, 60), base = (180 - top) / 2;
        return q(`במשולש שבשרטוט ${m('AB = AC')}, והזווית שבקודקוד A היא ${m(`${top}°`)}. מהי הזווית x שליד הבסיס?`,
          opts(N(base), [trap(N(180 - top), 'angle', 'זה סכום שתי זוויות הבסיס, לא אחת מהן.'), trap(N(top), 'angle', 'במשולש שווה-שוקיים זוויות הבסיס שוות זו לזו, לא לזווית הראש.'), trap(N(90 - top), null)], near(base)),
          ['זוויות הבסיס שוות זו לזו.', `${m(`x = (180° − ${top}°) : 2 = ${base}°`)}`], triFig(base, base, [['x', 1], null, [`${top}°`]]) + NOTE, { unit: '°' });
      }
      if (L === 2) {
        if (Math.random() < .5) {
          const a = R(30, 75), c = R(30, 80), E = a + c; if (E >= 170) return null;
          return q(`בשרטוט, הזווית החיצונית ליד הקודקוד הימני היא ${m(`${E}°`)}, והזווית בקודקוד השמאלי היא ${m(`${a}°`)}. מהי הזווית x בקודקוד העליון?`,
            opts(N(c), [trap(N(180 - E), 'angle', 'זו הזווית הפנימית הצמודה לזווית החיצונית, לא x.'), trap(N(E + a > 180 ? 360 - E - a : 180 - E + a), null), trap(N(180 - a - (180 - E) / 2), null)], near(c)),
            ['זווית חיצונית = סכום שתי הזוויות הפנימיות הרחוקות.', `${m(`x = ${E}° − ${a}° = ${c}°`)}`], triFig(a, 180 - E, [[`${a}°`], [`${E}°`], ['x', 1]], { ext: true }) + NOTE, { unit: '°' });
        }
        const th = R(35, 75), POS = ['UR', 'UL', 'DL', 'DR'], acute = p => p === 'UR' || p === 'DL';
        const p1 = pick(POS), p2 = pick(POS), given = acute(p1) ? th : 180 - th, ans = acute(p2) === acute(p1) ? given : 180 - given;
        const W = 300, H = 190, y1 = 60, y2 = 140, cx = 150, dx = (y2 - y1) / Math.tan(deg(th));
        const P1 = [cx + dx / 2, y1], P2 = [cx - dx / 2, y2];
        const off = (P, p) => { const r = 24, a1 = p === 'UR' ? th / 2 : p === 'UL' ? 90 + th / 2 : p === 'DL' ? 180 + th / 2 : 270 + th / 2; return [P[0] + r * Math.cos(deg(a1)), P[1] - r * Math.sin(deg(a1))]; };
        const g = off(P1, p1), x = off(P2, p2);
        const ext = 45 / Math.tan(deg(th));   // the transversal passes exactly through both intersections
        const fig = svg(W, H, line(20, y1, 280, y1, A) + line(20, y2, 280, y2, A) + line(P1[0] + ext, y1 - 45, P2[0] - ext, y2 + 45, A)
          + txt(268, y1 - 12, '›', LBL) + txt(268, y2 - 12, '›', LBL) + txt(g[0], g[1], `${given}°`, LBL) + txt(x[0], x[1], 'x', HL));
        return q(`בשרטוט שני ישרים מקבילים (מסומנים ב-›) נחתכים על ידי ישר שלישי. אחת הזוויות היא ${m(`${given}°`)}. מהי הזווית x?`,
          opts(N(ans), [trap(N(180 - ans), 'angle', ans === given ? 'הזוויות האלה שוות (מתאימות או מתחלפות), לא משלימות.' : 'הזוויות האלה משלימות זו את זו ל-180°.'), trap(N(90 - Math.min(ans, 180 - ans) / 2 | 0), null), trap(N(Math.abs(2 * given - 180) || 45), null)], near(ans)),
          [ans === given ? 'הזוויות באותו ״כיוון״ (שתיהן חדות או שתיהן קהות) – הן שוות.' : 'אחת חדה ואחת קהה – הן משלימות ל-180°.', `${m(`x = ${ans}°`)}`], fig + NOTE, { unit: '°', pos: [p1, p2] });
      }
      const n = pick([5, 6, 8, 9, 10, 12, 15, 18, 20]), inner = (n - 2) * 180 / n;
      if (!Number.isInteger(inner)) return null;
      if (Math.random() < .5) {
        return q(`מהו הגודל של כל אחת מהזוויות הפנימיות במצולע משוכלל בן ${m(n)} צלעות?`,
          opts(N(inner), [trap(N(360 / n), 'angle', 'זו הזווית החיצונית של המצולע.'), trap(N(180 - 180 / n), null), trap(N(180 * n / (n + 2) | 0), null)], near(inner)),
          [`סכום הזוויות הפנימיות: ${m(`(${n} − 2) × 180° = ${(n - 2) * 180}°`)}`, `כל זווית: ${m(`${(n - 2) * 180}° : ${n} = ${inner}°`)}`], '', { unit: '°' });
      }
      return q(`כל אחת מהזוויות הפנימיות של מצולע משוכלל היא ${m(`${inner}°`)}. כמה צלעות יש למצולע?`,
        opts(N(n), [trap(I(360 / inner) || N(n + 2), 'angle'), trap(N(n - 2), 'off1', 'זה מספר המשולשים שאפשר לחלק אליהם את המצולע.'), trap(I(180 / (180 - inner)) || N(n + 1), 'angle', 'הזווית החיצונית היא ' + m(`${180 - inner}°`) + ', וסכום החיצוניות 360°.')], near(n)),
        [`הזווית החיצונית: ${m(`180° − ${inner}° = ${180 - inner}°`)}`, `סכום החיצוניות 360°: ${m(`360 : ${180 - inner} = ${n}`)}`]);
    },
  };

  /* ---------- triangles ---------- */
  const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15], [12, 16, 20], [20, 21, 29], [9, 40, 41], [15, 20, 25]];
  const rightFig = (a, b, la, lb, lc) => {
    const s = 180 / Math.max(a, b), W = a * s + 70, H = b * s + 40, x0 = 40, y0 = H - 20;
    return svg(W, H, poly([[x0, y0], [x0 + a * s, y0], [x0, y0 - b * s]], A) + `<rect x="${x0}" y="${y0 - 14}" width="14" height="14" ${A} stroke-width="1.5"/>`
      + (la ? txt(x0 + a * s / 2, y0 + 12, la[0], la[1] ? HL : LBL) : '') + (lb ? txt(x0 - 16, y0 - b * s / 2, lb[0], lb[1] ? HL : LBL) : '')
      + (lc ? txt(x0 + a * s / 2 + 18, y0 - b * s / 2 - 8, lc[0], lc[1] ? HL : LBL) : ''));
  };
  const triangles = {
    name: 'משולשים', hint: 'במשולש ישר-זווית: a² + b² = c², כש-c היתר (מול הזווית הישרה).',
    tip: 'זכרו שלשות פיתגוריות: 3-4-5, 5-12-13, 8-15-17 – וכל כפולה שלהן.',
    make(L) {
      if (L === 1) {
        const [a, b, c] = pick(TRIPLES);
        if (Math.random() < .5) {
          return q(`במשולש ישר-זווית אורכי הניצבים הם ${m(a)} ו-${m(b)}. מהו אורך היתר?`,
            opts(N(c), [trap(N(a + b), 'pyth', 'צלעות לא מתחברות: מחברים את הריבועים שלהן.'), trap(N(a * a + b * b), 'root', 'שכחתם להוציא שורש.'), trap(N(c + 1), null)], near(c)),
            [`${m(`c² = ${a}² + ${b}² = ${a * a + b * b}`)}`, `${m(`c = ${c}`)}`], rightFig(a, b, [`${a}`], [`${b}`], ['?', 1]) + NOTE);
        }
        return q(`במשולש ישר-זווית אורך היתר ${m(c)} ואורך אחד הניצבים ${m(a)}. מהו אורך הניצב השני?`,
          opts(N(b), [trap(N(c - a), 'pyth', 'מחסרים ריבועים, לא צלעות.'), trap(N(c * c - a * a), 'root', 'שכחתם להוציא שורש.'), trap(N(b + 1), null)], near(b)),
          [`${m(`b² = ${c}² − ${a}² = ${c * c - a * a}`)}`, `${m(`b = ${b}`)}`], rightFig(a, b, [`${a}`], ['?', 1], [`${c}`]) + NOTE);
      }
      if (L === 2) {
        if (Math.random() < .5) {
          const [a, b, c] = pick(TRIPLES);
          return q(`במשולש ישר-זווית אורך היתר ${m(c)} ואורך אחד הניצבים ${m(a)}. מהו שטח המשולש?`,
            opts(N(a * b / 2), [trap(N(a * b), 'area', 'שטח משולש הוא חצי ממכפלת הניצבים.'), trap(I(a * c / 2), 'question', 'היתר אינו גובה לניצב.'), trap(N(a + b + c), 'area', 'זה ההיקף.')], near(a * b / 2)),
            [`הניצב השני: ${m(`√(${c}² − ${a}²) = ${b}`)}`, `שטח: ${m(`${a} × ${b} : 2 = ${a * b / 2}`)}`], rightFig(a, b, [`${a}`], null, [`${c}`]) + NOTE);
        }
        const k = R(2, 9);
        return q(`במשולש ישר-זווית אחת הזוויות היא ${m('30°')} ואורך היתר ${m(2 * k)}. מהו אורך הניצב הארוך?`,
          opts(U.sqSimp(k, 3), [trap(N(k), 'question', 'זה הניצב הקצר (מול 30°).'), trap(U.sqSimp(2 * k, 3), 'angle', 'הניצב הארוך הוא חצי יתר כפול √3.'), trap(U.sqSimp(k, 2), 'angle', '√2 שייך למשולש 45-45-90.')]),
          ['במשולש 30-60-90 היחס בין הצלעות הוא ' + m('1 : √3 : 2') + '.', `הניצב הקצר ${m(k)}, והארוך ${U.sqSimp(k, 3).h}`]);
      }
      const p = R(2, 8), r = R(1, 8), s = R(2, 9) * p / gcd(p, R(2, 9)), BC = s * (p + r) / p; if (!Number.isInteger(BC) || !Number.isInteger(s) || s > 40) return null;
      const W = 280, H = 180, fig = svg(W, H, poly([[140, 20], [30, 160], [250, 160]], A) + line(140 - 110 * p / (p + r), 20 + 140 * p / (p + r), 140 + 110 * p / (p + r), 20 + 140 * p / (p + r), A)
        + txt(140, 10, 'A', LBL) + txt(18, 166, 'B', LBL) + txt(262, 166, 'C', LBL) + txt(128 - 110 * p / (p + r), 18 + 140 * p / (p + r), 'D', LBL) + txt(152 + 110 * p / (p + r), 18 + 140 * p / (p + r), 'E', LBL));
      return q(`בשרטוט ${m('DE ∥ BC')}. נתון: ${m(`AD = ${p}`)}, ${m(`DB = ${r}`)}, ${m(`DE = ${s}`)}. מהו אורך BC?`,
        opts(N(BC), [trap(I(s * r / p), 'ratio', 'היחס הוא AD : AB, לא AD : DB.'), trap(N(s + r), null), trap(I(s * (p + r) / r), 'ratio')], near(BC)),
        [`המשולשים ADE ו-ABC דומים: ${m(`DE : BC = AD : AB = ${p} : ${p + r}`)}`, `${m(`BC = ${s} × ${p + r} : ${p} = ${BC}`)}`], fig + NOTE);
    },
  };

  /* ---------- area and perimeter ---------- */
  const pcT = v => T(m(`${num(v)}%`), Math.round(v * 100));
  const area = {
    name: 'שטח והיקף', hint: 'היקף = סכום הצלעות; שטח מלבן = אורך × רוחב. הגדלה פי k של כל הצלעות מגדילה את השטח פי k².',
    tip: 'בשאלות ״בכמה אחוזים״ הציבו צלע של 10 או 100.',
    make(L) {
      if (L === 1) {
        const a = R(3, 20), w = R(2, 15); if (a === w) return null;
        const P = 2 * (a + w);
        return q(`היקף מלבן הוא ${m(P)} ס״מ, ואורך אחת מצלעותיו ${m(a)} ס״מ. מהו שטח המלבן (בסמ״ר)?`,
          opts(N(a * w), [trap(N(a * (P - a)), 'partwhole', 'ההיקף כולל כל צלע פעמיים: הצלע השנייה היא חצי ההיקף פחות ' + m(a) + '.'), trap(N(P), 'area', 'זה ההיקף.'), trap(N(a * (P / 2)), 'partwhole')], near(a * w)),
          [`${m(`${a} + w = ${P} : 2 = ${P / 2}`)} → ${m(`w = ${w}`)}`, `שטח: ${m(`${a} × ${w} = ${a * w}`)}`]);
      }
      if (L === 2) {
        if (Math.random() < .5) {
          const p = pick([10, 20, 30, 40, 50, 100]), v = ((1 + p / 100) ** 2 - 1) * 100;
          return q(`כל צלע של ריבוע הוגדלה ב-${m(`${p}%`)}. בכמה אחוזים גדל שטח הריבוע?`,
            opts(pcT(v), [trap(pcT(2 * p), 'scale', 'השטח הוא מכפלה של שתי צלעות: ' + m(`(1 + ${p / 100})²`) + '.'), trap(pcT(p), 'scale', 'השטח לא גדל כמו הצלע.'), trap(pcT(p * p / 100 || p + 1), null)], [pcT(v + 10), pcT(v - 10)]),
            [`צלע 10 → ${m(num(10 + p / 10))}`, `שטח 100 → ${m(num((10 + p / 10) ** 2))}: גידול של ${m(`${num(v)}%`)}`]);
        }
        const a = R(2, 12), b = R(a + 2, 20), h = R(2, 12), S = (a + b) * h / 2; if (!Number.isInteger(S)) return null;
        return q(`בטרפז אורכי הבסיסים ${m(a)} ו-${m(b)}, והגובה ${m(h)}. מהו שטח הטרפז?`,
          opts(N(S), [trap(N((a + b) * h), 'area', 'שכחתם לחלק ב-2.'), trap(N(b * h), 'question', 'זה שטח מלבן על הבסיס הגדול.'), trap(I(a * h), 'question', 'זה שטח מלבן על הבסיס הקטן.')], near(S)),
          [`${m(`(${a} + ${b}) × ${h} : 2 = ${S}`)}`]);
      }
      if (Math.random() < .5) {
        const d = 2 * R(2, 12);
        return q(`אורך האלכסון של ריבוע הוא ${m(d)}. מהו שטח הריבוע?`,
          opts(N(d * d / 2), [trap(N(d * d), 'area', 'האלכסון אינו צלע הריבוע.'), trap(N(d * d / 4), 'partwhole'), trap(N(2 * d), null)], near(d * d / 2)),
          ['ריבוע הוא מעוין: שטח = מכפלת האלכסונים חלקי 2.', `${m(`${d} × ${d} : 2 = ${d * d / 2}`)}`]);
      }
      const [a, b, c] = pick(TRIPLES);
      return q(`אורך האלכסון של מלבן הוא ${m(c)}, ואורך אחת מצלעותיו ${m(a)}. מהו שטח המלבן?`,
        opts(N(a * b), [trap(N(a * b / 2), 'area', 'זה שטח המשולש שהאלכסון חותך.'), trap(N(a * c), 'question', 'האלכסון אינו צלע.'), trap(N(2 * (a + b)), 'area', 'זה ההיקף.')], near(a * b)),
        [`הצלע השנייה: ${m(`√(${c}² − ${a}²) = ${b}`)}`, `שטח: ${m(`${a} × ${b} = ${a * b}`)}`]);
    },
  };

  /* ---------- circles ---------- */
  const circle = {
    name: 'מעגל', hint: 'היקף = 2πr, שטח = πr². בודקים תמיד: נתון רדיוס או קוטר?',
    tip: 'גזרה של α מעלות היא α/360 מהמעגל – גם בשטח וגם בקשת.',
    make(L) {
      if (L === 1) {
        const r = R(2, 12);
        if (Math.random() < .5) {
          return q(`היקף מעגל הוא ${Pi(2 * r).h}. מהו שטח המעגל?`, opts(Pi(r * r), [trap(Pi(4 * r * r), 'pi', 'הקוטר הוא ' + m(2 * r) + '; הרדיוס ' + m(r) + '.'), trap(Pi(2 * r), 'area', 'זה ההיקף.'), trap(Pi(r), null)], [Pi(r * r + 1), Pi(r * r * 2)]),
            [`${m(`2πr = ${2 * r}π`)} → ${m(`r = ${r}`)}`, `שטח: ${m(`π · ${r}² = ${r * r}π`)}`]);
        }
        return q(`קוטר של מעגל הוא ${m(2 * r)}. מהו היקף המעגל?`, opts(Pi(2 * r), [trap(Pi(4 * r), 'pi', 'הצבתם את הקוטר במקום הרדיוס.'), trap(Pi(r * r), 'area', 'זה השטח.'), trap(Pi(r), 'pi')], [Pi(2 * r + 2), Pi(3 * r)]),
          [`היקף = ${m('π · קוטר')} = ${m(`${2 * r}π`)}`]);
      }
      if (L === 2) {
        const r = R(2, 12), a = pick([30, 40, 45, 60, 72, 90, 120, 135, 150, 240, 270]);
        const n = a * r * r, d = 360;
        return q(`רדיוס מעגל הוא ${m(r)}. מהו שטח הגזרה שהזווית המרכזית שלה ${m(`${a}°`)}?`,
          opts(Pi(n, d), [trap(Pi(r * r), 'question', 'זה שטח המעגל כולו.'), trap(Pi(2 * r * a, 360), 'area', 'זה אורך הקשת.'), trap(Pi(n, 180), 'angle', 'במעגל 360°, לא 180°.')], [Pi(n * 2, d), Pi(r * r * a, 90)]),
          [`הגזרה היא ${m(fracH(a, 360))} מהמעגל.`, `${m(`${fracH(a, 360)} × ${r * r}π`)} = ${Pi(n, d).h}`]);
      }
      const r = R(2, 12);
      return q(`ריבוע חסום במעגל שרדיוסו ${m(r)} (כל קודקודי הריבוע על המעגל). מהו שטח הריבוע?`,
        opts(N(2 * r * r), [trap(N(4 * r * r), 'pi', 'זה ריבוע שהמעגל חסום בתוכו (צלע = קוטר).'), trap(N(r * r), null), trap(N(3 * r * r), null)], near(2 * r * r)),
        [`אלכסון הריבוע הוא קוטר המעגל: ${m(2 * r)}`, `שטח = אלכסון² : 2 = ${m(`${4 * r * r} : 2 = ${2 * r * r}`)}`]);
    },
  };

  /* ---------- solids ---------- */
  const BOXD = [[1, 2, 2, 3], [2, 3, 6, 7], [1, 4, 8, 9], [2, 6, 9, 11], [4, 4, 7, 9], [6, 6, 7, 11], [2, 10, 11, 15], [3, 4, 12, 13], [2, 5, 14, 15], [4, 8, 8, 12], [2, 4, 4, 6]];
  const times = v => T(v === 1 ? 'לא משתנה' : `גדל פי ${m(num(v))}`, Math.round(v * 1000));
  const solids = {
    name: 'גופים', hint: 'נפח תיבה = אורך × רוחב × גובה; נפח גליל = שטח הבסיס × גובה.',
    tip: 'הגדלה פי k של כל המידות מגדילה את הנפח פי k³.',
    make(L) {
      if (L === 1) {
        const s = R(2, 9);
        return q(`נפח של קובייה הוא ${m(s ** 3)} סמ״ק. מהו שטח הפנים של הקובייה (כל 6 הפאות, בסמ״ר)?`,
          opts(N(6 * s * s), [trap(N(s * s), 'question', 'זה שטח של פאה אחת.'), trap(N(12 * s), 'question', 'זה סכום אורכי המקצועות.'), trap(N(4 * s * s), 'partwhole', 'לקובייה 6 פאות.')], near(6 * s * s)),
          [`צלע: ${m(`∛${s ** 3} = ${s}`)}`, `${m(`6 × ${s}² = ${6 * s * s}`)}`]);
      }
      if (L === 2) {
        const [a, b, c, d] = pick(BOXD);
        return q(`מידות תיבה הן ${m(a)}, ${m(b)} ו-${m(c)}. מהו אורך האלכסון של התיבה (המחבר שני קודקודים רחוקים)?`,
          opts(N(d), [trap(N(a + b + c), 'pyth', 'מחברים ריבועים, לא אורכים.'), trap(N(d * d), 'root', 'שכחתם להוציא שורש.'), trap(N(d + 1), null)], near(d)),
          [`${m(`d² = ${a}² + ${b}² + ${c}² = ${d * d}`)}`, `${m(`d = ${d}`)}`]);
      }
      const k = pick([2, 3, .5]), j = pick([2, 3, .5, 4]), v = k * k * j; if (k === j && v === 1) return null;
      const kk = k === .5 ? 'הוקטן פי 2' : `הוגדל פי ${m(k)}`, jj = j === .5 ? 'הוקטן פי 2' : `הוגדל פי ${m(j)}`;
      return q(`רדיוס הבסיס של גליל ${kk}, וגובהו ${jj}. כיצד השתנה נפח הגליל?`,
        opts(times(v), [trap(times(k * j), 'scale', 'הרדיוס מופיע בריבוע בנוסחה ' + m('πr²h') + '.'), trap(times(k * k), 'question', 'שכחתם את הגובה.'), trap(times(k * j * j), null)], [times(v * 2), times(v / 2)]),
        [`${m('V = πr²h')}`, `${m(`${num(k)}² × ${num(j)} = ${num(v)}`)}`]);
    },
  };

  /* ---------- coordinates ---------- */
  const pt = (x, y) => T(m(`(${num(x)}, ${num(y)})`), `${x},${y}`);
  const coords = {
    name: 'מערכת צירים', hint: 'מרחק בין נקודות = פיתגורס על ההפרשים: √(Δx² + Δy²).',
    tip: 'אמצע קטע = ממוצע השיעורים: ((x₁ + x₂)/2, (y₁ + y₂)/2).',
    make(L) {
      if (L === 1) {
        const [a, b, c] = pick(TRIPLES.filter(t => t[2] <= 25)), x1 = R(-5, 5), y1 = R(-5, 5), sx = pick([1, -1]), sy = pick([1, -1]);
        const x2 = x1 + sx * a, y2 = y1 + sy * b;
        return q(`מהו המרחק בין הנקודות ${m(`(${num(x1)}, ${num(y1)})`)} ו-${m(`(${num(x2)}, ${num(y2)})`)}?`,
          opts(N(c), [trap(N(a + b), 'pyth', 'זה מרחק ״במדרגות״; המרחק הישר הוא לפי פיתגורס.'), trap(N(c * c), 'root'), trap(N(Math.abs(x1 + x2) + Math.abs(y1 + y2) || c + 2), 'sign')], near(c)),
          [`${m(`Δx = ${a}, Δy = ${b}`)}`, `${m(`√(${a}² + ${b}²) = ${c}`)}`]);
      }
      if (L === 2) {
        const ax = R(-6, 8), ay = R(-6, 8), bx = R(-6, 8), by = R(-6, 8); if ((ax + bx) % 2 || (ay + by) % 2 || (ax === bx && ay === by)) return null;
        const mx = (ax + bx) / 2, my = (ay + by) / 2;
        return q(`הנקודה ${m(`M(${num(mx)}, ${num(my)})`)} היא אמצע הקטע AB, והנקודה A היא ${m(`(${num(ax)}, ${num(ay)})`)}. מהם השיעורים של B?`,
          opts(pt(bx, by), [trap(pt((ax + mx) / 2, (ay + my) / 2), 'question', 'זה אמצע הקטע AM.'), trap(pt(mx - ax, my - ay), 'question', 'זה ההפרש בלבד; צריך להוסיף אותו ל-M.'), trap(pt(2 * ax - mx, 2 * ay - my), 'sign')], [pt(bx + 1, by), pt(bx, by - 1)]),
          [`מ-A ל-M: ${m(`(${num(mx - ax)}, ${num(my - ay)})`)}`, `ממשיכים אותו צעד מ-M: ${m(`B = (${num(bx)}, ${num(by)})`)}`]);
      }
      const a = R(1, 6), b = R(1, 6), c = a * b * R(1, 4), S = c * c / (2 * a * b); if (!Number.isInteger(S)) return null;
      return q(`הישר ${m(`${a === 1 ? '' : a}x + ${b === 1 ? '' : b}y = ${c}`)} יוצר משולש עם הצירים. מהו שטח המשולש?`,
        opts(N(S), [trap(N(2 * S), 'area', 'שכחתם לחלק ב-2.'), trap(I(c / a + c / b), 'question', 'זה סכום נקודות החיתוך.'), trap(I(c / a * c / b / 4) || N(S + 2), null)], near(S)),
        [`חיתוך עם ציר x: ${m(`${num(c / a)}`)}; עם ציר y: ${m(`${num(c / b)}`)}`, `${m(`${num(c / a)} × ${num(c / b)} : 2 = ${S}`)}`]);
    },
  };

  /* ---------- chart inference ---------- */
  const SERIES = [
    { t: 'מכירות (באלפי יחידות)', cats: ['2020', '2021', '2022', '2023', '2024'], which: 'באיזו שנה', how: 'בכמה שנים', all: 'בחמש השנים', two: ['מוצר א׳', 'מוצר ב׳'] },
    { t: 'מספר מבקרים (במאות)', cats: ['ינו׳', 'פבר׳', 'מרץ', 'אפר׳', 'מאי'], which: 'באיזה חודש', how: 'בכמה חודשים', all: 'בחמשת החודשים', two: ['סניף א׳', 'סניף ב׳'] },
    { t: 'תפוקה (בטונות)', cats: ['2019', '2020', '2021', '2022', '2023'], which: 'באיזו שנה', how: 'בכמה שנים', all: 'בחמש השנים', two: ['מפעל א׳', 'מפעל ב׳'] },
  ];
  function barFig(vals, cats, title, two, names) {
    const W = 330, H = 220, x0 = 40, y0 = 185, top = Math.ceil(Math.max(...vals.flat()) / 20) * 20, sc = 150 / top;
    let b = '';
    for (let v = 0; v <= top; v += top / 5) b += line(x0, y0 - v * sc, W - 8, y0 - v * sc, 'stroke="currentColor" stroke-opacity=".15"') + txt(x0 - 6, y0 - v * sc, num(v), 'font-size="11" fill="currentColor" text-anchor="end" dominant-baseline="middle"');
    const gw = (W - x0 - 10) / cats.length;
    cats.forEach((c, i) => {
      const series = two ? [vals[0][i], vals[1][i]] : [vals[i]];
      series.forEach((v, j) => {
        const bw = two ? gw * .32 : gw * .55, x = x0 + gw * i + (two ? gw * .16 + j * bw : gw * .22);
        b += `<rect x="${x.toFixed(1)}" y="${(y0 - v * sc).toFixed(1)}" width="${bw.toFixed(1)}" height="${(v * sc).toFixed(1)}" fill="${j ? 'var(--accent)' : 'var(--brand)'}" rx="2"/>`;
        b += txt(x + bw / 2, y0 - v * sc - 7, num(v), 'font-size="10.5" font-weight="700" fill="currentColor" text-anchor="middle"');
      });
      b += txt(x0 + gw * i + gw / 2, y0 + 14, c, 'font-size="12" fill="currentColor" text-anchor="middle"');
    });
    b += line(x0, y0, W - 8, y0, 'stroke="currentColor"');
    const legend = two ? `<div class="legend"><i style="background:var(--brand)"></i>${names[0]} <i style="background:var(--accent)"></i>${names[1]}</div>` : '';
    return `<div class="chart"><div class="ctitle">${title}</div>${svg(W, H, b, 'fig chartsvg')}${legend}</div>`;
  }
  /** One chart and up to 6 kinds of question on it; each kind returns a question or null (not uniquely answerable for this data). */
  function chartData() {
    const S = pick(SERIES), { cats } = S, two = Math.random() < .5;
    const s1 = cats.map(() => 10 * R(4, 20)), s2 = cats.map(() => 10 * R(4, 20));
    return { S, cats, two, s1, s2, fig: barFig(two ? [s1, s2] : s1, cats, S.t, two, S.two) };
  }
  const catT = c => T(c);
  function chartQ(D, kind) {
    const { cats, two, s1, s2, S } = D, n = cats.length, [n1, n2] = S.two, who = two ? `של ${n1}` : '';
    const others = (i, list) => list.filter(j => j !== i).map(j => trap(catT(cats[j]), 'chart'));
    if (kind === 'max') {
      const v = two ? s1.map((x, i) => x + s2[i]) : s1, mx = Math.max(...v), at = v.indexOf(mx); if (v.filter(x => x === mx).length > 1) return null;
      const rank = v.map((x, i) => i).sort((a, b) => v[b] - v[a]);
      return q(two ? `${S.which} היה הסכום של ${n1} ו${n2} הגדול ביותר?` : `${S.which} היה הערך הגדול ביותר?`, opts(catT(cats[at]), others(at, rank.slice(1, 4))),
        [two ? `מחברים לכל תקופה את שני העמודים: ${v.map((x, i) => `${cats[i]}: ${m(x)}`).join(', ')}` : `הערכים: ${v.map((x, i) => `${cats[i]}: ${m(x)}`).join(', ')}`, `הגדול ביותר: ${cats[at]}`], D.fig, { k: kind });
    }
    if (kind === 'jump') {
      const d = s1.slice(1).map((x, i) => x - s1[i]), mx = Math.max(...d), at = d.indexOf(mx); if (mx <= 0 || d.filter(x => x === mx).length > 1) return null;
      const order = d.map((x, i) => i).sort((a, b) => d[b] - d[a]);
      return q(`בין אילו שתי נקודות זמן סמוכות הייתה העלייה הגדולה ביותר ${who}?`,
        opts(T(`${cats[at]} → ${cats[at + 1]}`), order.slice(1, 4).map(j => trap(T(`${cats[j]} → ${cats[j + 1]}`), j === s1.indexOf(Math.max(...s1)) - 1 ? 'change' : 'chart'))),
        [`ההפרשים: ${d.map((x, i) => `${cats[i]}→${cats[i + 1]}: ${m(U.neg(x))}`).join(', ')}`, 'העלייה הגדולה ביותר היא ההפרש החיובי הגדול ביותר.'], D.fig, { k: kind });
    }
    if (kind === 'pct') {
      const i = R(0, n - 2), j = R(i + 1, n - 1), a = s1[i], b = s1[j], v = (b - a) / a * 100; if (a === b || Math.abs(v * 10 - Math.round(v * 10)) > 1e-9) return null;
      const pct = x => T(`${x > 0 ? 'עלייה' : 'ירידה'} של ${m(`${num(Math.abs(x))}%`)}`, Math.round(x * 100));
      return q(`בכמה אחוזים השתנה הערך ${who} מ-${cats[i]} ל-${cats[j]}?`, opts(pct(v), [trap(pct((b - a) / b * 100), 'base', 'אחוז השינוי מחושב ביחס לערך ההתחלתי.'), trap(pct(b - a), 'change', 'זה השינוי המוחלט, לא באחוזים.'), trap(pct(-v), 'sign')], [pct(v + 10), pct(v - 10)]),
        [`${m(`(${b} − ${a}) : ${a} = ${num((b - a) / a)}`)}`, `כלומר ${v > 0 ? 'עלייה' : 'ירידה'} של ${m(`${num(Math.abs(v))}%`)}`], D.fig, { k: kind });
    }
    if (kind === 'avg') {
      const sum = s1.reduce((a, b) => a + b, 0), v = sum / n; if (!Number.isInteger(v)) return null;
      return q(`מהו הערך הממוצע ${who} ${S.all}?`, opts(N(v), [trap(N((Math.max(...s1) + Math.min(...s1)) / 2), 'avgweight', 'זה ממוצע של הקיצוניים בלבד.'), trap(N(sum), 'question', 'זה הסכום.'), trap(N(s1[2]), 'question', 'זה הערך האמצעי בגרף.')], near(v)),
        [`סכום: ${m(s1.join(' + ') + ` = ${sum}`)}`, `${m(`${sum} : ${n} = ${v}`)}`], D.fig, { k: kind });
    }
    if (kind === 'gap' && two) {
      const d = s1.map((x, i) => Math.abs(x - s2[i])), mx = Math.max(...d), at = d.indexOf(mx); if (d.filter(x => x === mx).length > 1) return null;
      const order = d.map((x, i) => i).sort((a, b) => d[b] - d[a]);
      return q(`${S.which} היה ההפרש בין ${n1} ל${n2} הגדול ביותר?`, opts(catT(cats[at]), order.slice(1, 4).map(j => trap(catT(cats[j]), 'chart'))),
        [`ההפרשים: ${d.map((x, i) => `${cats[i]}: ${m(x)}`).join(', ')}`], D.fig, { k: kind });
    }
    if (kind === 'ratio' && two) {
      const r = s1.map((x, i) => x / s2[i]), mx = Math.max(...r), at = r.indexOf(mx); if (r.filter(x => Math.abs(x - mx) < 1e-9).length > 1) return null;
      const order = r.map((x, i) => i).sort((a, b) => r[b] - r[a]);
      const dmax = s1.map((x, i) => x - s2[i]).indexOf(Math.max(...s1.map((x, i) => x - s2[i])));
      return q(`${S.which} היה היחס בין הערך של ${n1} לערך של ${n2} הגדול ביותר?`, opts(catT(cats[at]), order.slice(1, 4).map(j => trap(catT(cats[j]), j === dmax ? 'change' : 'chart', j === dmax ? 'כאן ההפרש הגדול ביותר, אבל השאלה על היחס.' : ''))),
        [`היחסים: ${r.map((x, i) => `${cats[i]}: ${m(num(Math.round(x * 100) / 100))}`).join(', ')}`], D.fig, { k: kind });
    }
    if (kind === 'count') {
      const t = 10 * R(8, 16), c = s1.filter(x => x > t).length;
      return q(`${S.how} היה הערך ${who} גדול מ-${m(t)}?`, opts(N(c), [trap(N(s1.filter(x => x >= t).length), 'chart', 'השאלה על ״גדול מ״, לא ״גדול או שווה״.'), trap(N(n - c), 'question'), trap(N(c + 1), null)], [0, 1, 2, 3, 4, 5].map(N)),
        [`הערכים הגדולים מ-${m(t)}: ${s1.filter(x => x > t).map(x => m(x)).join(', ') || 'אין'}`], D.fig, { k: kind });
    }
    return null;
  }
  const KINDS = ['max', 'jump', 'pct', 'avg', 'gap', 'ratio', 'count'];
  const LVL_KINDS = { 1: ['max', 'count', 'avg'], 2: ['jump', 'avg', 'gap', 'count'], 3: ['pct', 'ratio', 'jump', 'gap'] };
  const chart = {
    name: 'הסקה מתרשים', hint: 'קראו קודם את הכותרת, הצירים והמקרא. רק אז את השאלה.',
    tip: 'שאלות על ״יחס״ ועל ״אחוז שינוי״ שונות משאלות על ״הפרש״. סמנו לעצמכם מה נשאל.',
    make(L) { const D = chartData(); return chartQ(D, pick(LVL_KINDS[L])); },
  };
  /** A set of 4 questions on one chart (simulation): easiest first. */
  function chartSet() {
    for (let t = 0; t < 200; t++) {
      const D = chartData(), out = [];
      for (const k of shuffle(KINDS)) { const x = chartQ(D, k); if (x) out.push(x); if (out.length === 4) break; }
      if (out.length === 4) return out.sort((a, b) => KINDS.indexOf(a.k) - KINDS.indexOf(b.k));
    }
    throw new Error('chartSet gave up');
  }

  return {
    geometry: { name: 'גאומטריה', fams: { angles, triangles, area, circle, solids, coords } },
    chart: { name: 'הסקה מתרשים', fams: { chart } },
    chartSet,
  };
})();
