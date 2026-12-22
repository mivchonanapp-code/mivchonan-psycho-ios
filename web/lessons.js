'use strict';
/* "השיטה" — short strategy lessons for the AMIRNET question types: a few cards, then 2–3 guided questions with feedback.
   Original examples. A lesson is done when its questions are answered; progress lives in A.S.lessons. */
const LESSONS = (() => {
  const { esc } = U;
  const E = s => `<span class="en" dir="ltr">${s}</span>`;
  const L = [
    /* ---------- sentence completion ---------- */
    { id: 'sc1', type: 'en_sc', icon: '🔮', title: 'קודם מנחשים, אחר כך מסתכלים', sub: 'השלמת משפטים · הצעד הראשון',
      cards: [
        ['למה לא להתחיל מהתשובות?', 'ארבע התשובות נבחרו כדי להתאים ״בערך״. מי שקורא אותן קודם מתחיל להתלבט בין מילים, במקום לחשוב על המשפט. מי שמנחש קודם מילה משלו בודק אחר כך רק איזו תשובה הכי קרובה אליה.'],
        ['איך מנחשים', `קוראים את כל המשפט, מכסים את התשובות ושואלים: <b>מה המשפט אומר על החסר?</b> מספיק ניחוש כללי, גם בעברית: ״משהו חיובי״, ״ההפך מ…״, ״סיבה ל…״.<br>${E('The new bridge was so ___ that it took the workers six years to finish it.')}<br>״so ___ that it took six years״ – משהו גדול או מסובך. עכשיו מחפשים בתשובות מילה כמו ${E('complex')} או ${E('massive')}.`],
        ['הרמזים במשפט', 'כמעט תמיד יש במשפט <b>רמז</b> שמגדיר את החסר: הסבר אחרי נקודתיים או פסיק, ״so… that״, דוגמה, או מילה שחוזרת בהפך. סמנו לעצמכם את הרמז – הוא ההצדקה לתשובה.'],
      ],
      tries: [
        { s: 'After weeks without rain, the soil in the fields was completely ___ and cracked.', opts: ['dry', 'fertile', 'flooded', 'expensive'], ans: 0, why: '״weeks without rain״ ו-״cracked״ הם הרמז: אדמה יבשה. ״fertile״ (פורייה) ו-״flooded״ (מוצפת) סותרות את הרמז, ו-״expensive״ לא קשורה.' },
        { s: 'The speaker was so ___ that half of the audience fell asleep before the end of his talk.', opts: ['boring', 'famous', 'confident', 'brief'], ans: 0, why: 'מה גורם לחצי מהקהל להירדם? הרצאה משעממת. ״brief״ (קצרה) הייתה דווקא מקטינה את הסיכוי להירדם.' },
      ] },
    { id: 'sc2', type: 'en_sc', icon: '🔀', title: 'מילות קישור קובעות את הכיוון', sub: 'השלמת משפטים · הכלי החשוב ביותר',
      cards: [
        ['שלוש משפחות', `<b>ניגוד</b> – ${E('although, though, despite, in spite of, however, yet, but, whereas, while, nevertheless, unlike')}<br><b>סיבה ותוצאה</b> – ${E('because, since, as, due to, therefore, thus, consequently, as a result, so')}<br><b>המשך באותו כיוון</b> – ${E('and, moreover, furthermore, in addition, similarly, likewise, also, for example')}`],
        ['איך משתמשים', `מזהים את מילת הקישור ושואלים: <b>האם החסר הולך עם החלק השני או נגדו?</b><br>${E('Although the test was ___, most students finished it early.')}<br>״Although״ = ניגוד. ״finished early״ אומר שהיה קל, אז החסר הפוך: מבחן <b>ארוך</b> או <b>קשה</b>.`],
        ['המלכודת', 'המסיח הנפוץ ביותר הוא מילה שהייתה נכונה <b>בלי</b> מילת הקישור, או עם מילת הקישור ההפוכה. אחרי שבחרתם, קראו את המשפט שוב עם התשובה ובדקו שהוא הגיוני.'],
      ],
      tries: [
        { s: 'Although the restaurant was ___, the food was excellent and the service was quick.', opts: ['shabby', 'popular', 'elegant', 'clean'], ans: 0, why: '״Although״ מחייב ניגוד לאוכל המצוין ולשירות המהיר. רק ״shabby״ (מוזנח) שלילית. ״popular״, ״elegant״ ו-״clean״ הולכות באותו כיוון – אין ניגוד.' },
        { s: 'The roads were covered with ice; ___, many drivers decided to stay at home.', opts: ['consequently', 'nevertheless', 'similarly', 'otherwise'], ans: 0, why: 'קרח על הכביש הוא סיבה, ונהגים שנשארים בבית הם התוצאה: ״consequently״ (כתוצאה מכך). ״nevertheless״ (למרות זאת) היה מתאים רק אם הנהגים יצאו בכל זאת.' },
        { s: 'Unlike his brother, who loves crowds, Daniel is quite ___ and prefers to spend evenings alone.', opts: ['reserved', 'sociable', 'cheerful', 'generous'], ans: 0, why: '״Unlike״ = ניגוד לאח שאוהב המונים, ו-״prefers to spend evenings alone״ מאשר: ״reserved״ (מופנם). ״sociable״ (חברותי) היא בדיוק ההפך.' },
      ] },
    { id: 'sc3', type: 'en_sc', icon: '🧩', title: 'כשלא מכירים את המילה', sub: 'השלמת משפטים · חלקי מילה ופסילה',
      cards: [
        ['מפרקים מילה', `תחיליות: ${E('un-, in-, im-, dis-')} = לא · ${E('mis-')} = לא נכון · ${E('re-')} = שוב · ${E('pre-')} = לפני · ${E('over-/under-')} = יותר מדי/מעט מדי.<br>סיומות: ${E('-less')} = בלי · ${E('-ful')} = מלא · ${E('-able')} = אפשר ל… · ${E('-ous')}, ${E('-ive')} = תואר · ${E('-ize')} = פועל · ${E('-ness')}, ${E('-tion')}, ${E('-ment')} = שם עצם.`],
        ['״טעם״ חיובי או שלילי', 'גם בלי לדעת את המשמעות המדויקת, לרוב מרגישים אם מילה חיובית או שלילית. אם המשפט צריך מילה שלילית – פסלו את החיוביות, וההפך.'],
        ['פסילה', 'פסלו קודם מילים שאתם מכירים ושלא מתאימות. אם נשארה מילה אחת שאתם לא מכירים – לעתים קרובות היא התשובה. ובכל מקרה: אין קנס על טעות, אז לעולם לא משאירים שאלה ריקה.'],
      ],
      tries: [
        { s: 'The instructions were so ___ that nobody could understand how to assemble the shelf.', opts: ['unclear', 'printed', 'simple', 'useful'], ans: 0, why: '״un-״ + ״clear״ = לא ברור. אם אף אחד לא הבין, ההוראות לא היו ברורות. ״simple״ (פשוטות) ו-״useful״ (מועילות) חיוביות – סותרות את התוצאה.' },
        { s: 'Leaving a campfire burning in a dry forest is a ___ act that can destroy thousands of trees.', opts: ['reckless', 'harmless', 'patient', 'thoughtful'], ans: 0, why: 'המעשה הורס אלפי עצים, אז צריך מילה שלילית. ״harmless״ (לא מזיק) ו-״thoughtful״ (שקול) חיוביות. נשארת ״reckless״ (פזיז, חסר אחריות) – גם בלי להכיר אותה, היא היחידה שמתאימה.' },
      ] },
    /* ---------- restatements ---------- */
    { id: 'rs1', type: 'en_rs', icon: '🦴', title: 'השלד: מי עשה מה למי', sub: 'ניסוח מחדש · הצעד הראשון',
      cards: [
        ['מה נשאל', 'בשאלת ניסוח מחדש צריך למצוא את המשפט שאומר <b>בדיוק</b> את מה שאומר המקור – לא יותר, לא פחות ולא משהו קרוב. התשובה הנכונה כמעט תמיד משתמשת במילים אחרות ובמבנה אחר.'],
        ['מוצאים את השלד', `לפני התשובות, נסחו לעצמכם את המקור בקצרה, בעברית: מי? עשה מה? למי? למה? מתי?<br>${E('The committee rejected the proposal because it was too expensive.')}<br>השלד: הוועדה דחתה את ההצעה · סיבה: יקרה מדי.`],
        ['בודקים כל תשובה מול השלד', 'עוברים על כל תשובה ושואלים: האם השלד נשמר? מספיק פרט אחד ששונה – והתשובה נפסלת. אל תבחרו תשובה רק כי יש בה הרבה מילים מהמקור: זו בדיוק המלכודת.'],
      ],
      tries: [
        { s: 'The museum was closed for a month because its roof needed repairs.', opts: ['The museum did not open for a month, since its roof had to be fixed.', 'The museum roof was repaired after the museum was closed for a month.', 'Because the museum was closed for a month, its roof needed repairs.', 'The museum needed a new roof, so it was closed for a year.'], ans: 0, why: 'בתשובה 1 נשמרו כל הפרטים (חודש, סיבה: תיקון הגג) במילים אחרות. ב-3 הסיבה והתוצאה התהפכו, ב-4 ״year״ במקום חודש, וב-2 נאמר רק מה קרה אחרי – לא למה הוא היה סגור.' },
        { s: 'Few of the volunteers had any previous experience with animals.', opts: ['Only a small number of the volunteers had worked with animals before.', 'None of the volunteers had worked with animals before.', 'Many of the volunteers had worked with animals before.', 'The volunteers had a few previous experiences with animals.'], ans: 0, why: '״Few״ = מעטים (מספר קטן של מתנדבים). ״None״ = אף אחד – חזק מדי. ״Many״ = רבים – ההפך מ״few״. ״a few experiences״ משנה את מה שנספר: מספר החוויות במקום מספר המתנדבים.' },
      ] },
    { id: 'rs2', type: 'en_rs', icon: '🔎', title: 'חמשת הגלאים', sub: 'ניסוח מחדש · איפה מסתתר השינוי',
      cards: [
        ['מה בודקים', '<b>1. שלילה</b> – not, never, hardly, no longer<br><b>2. כמות</b> – all, most, some, few, a few, only<br><b>3. זמן</b> – עבר/הווה/עתיד, still, already, before/after<br><b>4. סיבה ותנאי</b> – because, if, unless, so that, despite<br><b>5. השוואה ודרגה</b> – more/less, as… as, the most, rather'],
        ['מילים קטנות, הבדל גדול', `${E('few')} (מעט, כמעט אין) ≠ ${E('a few')} (כמה) · ${E('hardly')} (כמעט לא) ≠ ${E('hard')} · ${E('no longer')} (כבר לא) · ${E('unless')} = אם לא · ${E('rather than')} = במקום.`],
        ['דרגת הוודאות', `גם ודאות היא פרט: ${E('may / might / is likely to')} אינם ${E('will')}, ו-${E('some researchers believe')} אינו ${E('it has been proven')}. תשובה שמחזקת או מחלישה את הטענה – שגויה.`],
      ],
      tries: [
        { s: 'Unless the weather improves, the outdoor concert will be cancelled.', opts: ['The outdoor concert will take place only if the weather gets better.', 'If the weather improves, the outdoor concert will be cancelled.', 'The outdoor concert will be cancelled although the weather is improving.', 'Because the weather improved, the outdoor concert was not cancelled.'], ans: 0, why: '״Unless״ = אם לא. כלומר: אם מזג האוויר לא ישתפר – יבטלו; ההופעה תתקיים רק אם הוא ישתפר. ב-2 התנאי התהפך, ב-3 הפך לניגוד, וב-4 הפך לעובדה בעבר.' },
        { s: 'The new treatment may reduce the symptoms in some patients.', opts: ['It is possible that the new treatment will ease the symptoms of certain patients.', 'The new treatment reduces the symptoms in all patients.', 'The new treatment has been proven to reduce symptoms in some patients.', 'Some patients may develop new symptoms because of the treatment.'], ans: 0, why: 'שני הגלאים: ודאות (״may״ = ייתכן) וכמות (״some״ = חלק). ב-2 ״all״ – כמות חזקה מדי. ב-3 ״proven״ – ודאות חזקה מדי. ב-4 המשמעות התהפכה.' },
      ] },
    { id: 'rs3', type: 'en_rs', icon: '🏗️', title: 'מבנים מתחכמים', sub: 'ניסוח מחדש · שאלות ברמה גבוהה',
      cards: [
        ['סביל ופעיל', `${E('The bridge was designed by a young engineer.')} = ${E('A young engineer designed the bridge.')}<br>מי עשה – לא השתנה, רק הסדר. בדקו שהעושה והמושא לא התחלפו.`],
        ['שם עצם במקום פועל', `${E('The rapid growth of the city caused traffic problems.')} = ${E('Because the city grew rapidly, there were traffic problems.')}<br>התשובה הנכונה הופכת לעתים קרובות פועל לשם עצם (או להפך) – זה בסדר, כל עוד התוכן זהה.`],
        ['ניגוד שמתהפך', `${E('Despite the rain, the match continued.')} = ${E('Although it was raining, the match went on.')} = ${E('It rained; nevertheless, the match continued.')}<br>שלוש צורות לאותו ניגוד. אם בתשובה הניגוד הפך לסיבה (״because of the rain״) – היא שגויה.`],
      ],
      tries: [
        { s: 'Not only did the new policy reduce costs, but it also improved customer satisfaction.', opts: ['The new policy both lowered costs and made customers more satisfied.', 'The new policy reduced costs but did not improve customer satisfaction.', 'Customer satisfaction improved, so the new policy reduced costs.', 'The new policy reduced costs only by improving customer satisfaction.'], ans: 0, why: '״Not only… but also״ = גם וגם. רק תשובה 1 שומרת על שתי התוצאות, בלי להוסיף קשר סיבתי ביניהן (כמו ב-3 וב-4).' },
        { s: 'The rapid spread of smartphones has changed the way people read the news.', opts: ['Because smartphones spread quickly, people now read the news differently.', 'People who read the news on smartphones spread it more rapidly.', 'The way people read the news has caused smartphones to spread rapidly.', 'Smartphones have spread rapidly, although people read the news as before.'], ans: 0, why: 'הסיבה: ההתפשטות המהירה של הסמארטפונים. התוצאה: שינוי בדרך קריאת החדשות. ב-1 שם העצם הפך לפועל (״spread quickly״) והתוכן זהה. ב-3 הסיבה והתוצאה התהפכו.' },
      ] },
    /* ---------- reading ---------- */
    { id: 'rc1', type: 'en_rc', icon: '🗺️', title: 'מפה לפני פרטים', sub: 'הבנת הנקרא · איך קוראים קטע',
      cards: [
        ['קריאה ראשונה – מהירה', 'אין צורך להבין כל מילה. בקריאה הראשונה מחפשים את <b>המבנה</b>: מה הנושא, ומה התפקיד של כל פסקה (רקע, טענה, דוגמה, ממצא, ביקורת, מסקנה).'],
        ['משפט פתיחה של פסקה', 'המשפט הראשון בפסקה הוא לרוב המשפט החשוב בה. אם אתם בלחץ זמן, קראו את הכותרת ואת המשפט הראשון בכל פסקה, ואז עברו לשאלות.'],
        ['מילים שמסמנות מבנה', `${E('However, but, yet')} – כאן מגיעה הטענה האמיתית. ${E('For example')} – דוגמה, פחות חשוב. ${E('Therefore, thus, in conclusion')} – מסקנה. ${E('Some argue… others…')} – שתי עמדות.`],
      ],
      tries: [] },
    { id: 'rc2', type: 'en_rc', icon: '🎯', title: 'שאלה ← שורה ← תשובה', sub: 'הבנת הנקרא · שאלות פרט והסקה',
      cards: [
        ['השאלות בסדר הקטע', 'בדרך כלל השאלות הולכות לפי סדר הקטע. שאלה על ״paragraph 2״ – קוראים שוב את הפסקה, וגם את המשפט שלפני ושאחרי המקום הרלוונטי.'],
        ['התשובה כתובה במילים אחרות', 'התשובה הנכונה כמעט אף פעם לא מעתיקה את הקטע מילה במילה. תשובה שחוזרת בדיוק על מילים מהקטע אבל מחברת אותן אחרת – חשודה.'],
        ['הסקה – צעד אחד בלבד', 'בשאלת ״It can be inferred…״ התשובה רחוקה צעד אחד מהכתוב, לא שלושה. פסלו תשובות קיצוניות (always, never, all), ותשובות שנכונות בעולם אבל לא נאמרו בקטע.'],
      ],
      tries: [] },
    { id: 'rc3', type: 'en_rc', icon: '💡', title: 'רעיון מרכזי, מטרה ומילה בהקשר', sub: 'הבנת הנקרא · שאלות על הקטע כולו',
      cards: [
        ['רעיון מרכזי', 'התשובה הנכונה מכסה את <b>כל</b> הקטע. פסלו תשובה צרה מדי (פרט מפסקה אחת) ותשובה רחבה מדי (נושא כללי שהקטע לא באמת עוסק בו).'],
        ['מטרת הכותב', `שאלות ${E('The author mentions X in order to…')} שואלות <b>למה</b> משהו נכתב: כדוגמה? כביקורת? כדי להציג עמדה נגדית? חפשו את המשפט שלפני ה-X – הוא אומר מה ה-X מדגים.`],
        ['מילה בהקשר', 'הציבו כל תשובה במקום המילה בקטע וקראו את המשפט. מילה מוכרת יכולה לשמש בקטע במשמעות פחות מוכרת – המשמעות הנפוצה היא לעתים קרובות המלכודת.'],
      ],
      tries: [] },
    /* ---------- the test itself ---------- */
    { id: 'ts1', type: 'test', icon: '⏱️', title: 'איך עובד מבחן מסתגל', sub: 'אסטרטגיה ליום המבחן',
      cards: [
        ['המבנה', '6 פרקים שנספרים בציון – 23 שאלות ב-39 דקות: השלמת משפטים (4 שאלות ב-4 דקות), שוב השלמת משפטים, קטע קריאה אחד עם 5 שאלות (15 דקות), שני פרקים של ניסוח מחדש (3 שאלות ב-6 דקות כל אחד), ולסיום עוד השלמת משפטים. אחריהם פרק או שניים ״ניסיוניים״ (שמיעה, דקדוק או כתיבה) ששווים עד 2 נקודות ולא יכולים להוריד.'],
        ['מבחן שמתאים את עצמו אליכם', 'הפרק הראשון בקושי בינוני. אחרי כל פרק המחשב מעריך את הרמה שלכם ובוחר את קושי הפרק הבא. כולם מקבלים את אותם סוגי פרקים, והציון לוקח בחשבון את רמת הקושי. לכן פרק שמרגיש קשה הוא בדרך כלל סימן טוב.'],
        ['תמיד עונים', 'שאלה בלי תשובה נחשבת טעות, ואין הורדה על ניחוש. המעבר לפרק הבא נפתח רק אחרי שעניתם על כל השאלות (או כשהזמן נגמר). לא יודעים? פוסלים מה שאפשר ומנחשים.'],
        ['זמן', 'דקה לכל השלמת משפטים, שתי דקות לכל ניסוח מחדש, 15 דקות לקטע. זמן שנשאר לא עובר לפרק הבא. נתקעתם? סמנו ⚑, ענו ניחוש, המשיכו – וחזרו אם נשאר זמן. אפשר להסתיר את השעון אם הוא מלחיץ.'],
      ],
      tries: [] },
  ];
  const T = Object.fromEntries(L.map(x => [x.id, x]));
  const st = () => (A.S.lessons = A.S.lessons || {});
  const done = id => !!st()[id];
  const free = l => ACCESS.unlocked() || ['sc1', 'rs1', 'rc1', 'ts1'].includes(l.id);

  /** Plays lesson `id`: cards one by one, then the guided questions. */
  function play(id, back) {
    const l = T[id]; if (!l) return;
    if (!free(l)) { A.locked(`השיעור ״${l.title}״`, back); return; }
    let i = 0;
    const n = l.cards.length + l.tries.length;
    const dots = () => `<div class="ldots">${[...Array(n)].map((_, k) => `<i class="${k < i ? 'd' : k === i ? 'c' : ''}"></i>`).join('')}</div>`;
    const card = () => {
      if (i >= n) { finish(); return; }
      if (i < l.cards.length) {
        const [h, p] = l.cards[i];
        A.screen(l.title, `${dots()}<div class="card lcard"><div class="lic">${l.icon}</div><h3>${h}</h3><div class="lp">${p}</div></div>
          <div class="btns"><button class="btn" id="nx">${i + 1 < l.cards.length ? 'הבא' : l.tries.length ? 'בואו ננסה' : 'סיום'}</button></div>`, { back });
        document.getElementById('nx').onclick = () => { i++; card(); };
        return;
      }
      const t = l.tries[i - l.cards.length];
      A.screen(l.title, `${dots()}<div class="qhead"><span class="pill">נסו בעצמכם</span></div>
        <div class="qcard"><div class="stem">${l.type === 'en_rs' ? `<div class="qq">איזו תשובה מנסחת מחדש את המשפט בצורה המדויקת ביותר?</div>` : ''}<div class="en sent" dir="ltr">${esc(t.s).replace(/_{2,}/g, '<span class="blank"></span>')}</div></div></div>
        <div class="opts en opt-list">${t.opts.map((o, k) => `<button class="opt" data-k="${k}"><span class="n">${k + 1}</span><span class="o" dir="ltr">${esc(o)}</span></button>`).join('')}</div><div id="fb"></div>`, { back });
      document.querySelector('.opts').onclick = e => {
        const b = e.target.closest('.opt'); if (!b || document.querySelector('.opt.right')) return;
        const k = +b.dataset.k, ok = k === t.ans;
        document.querySelectorAll('.opt').forEach((o, j) => { o.classList.toggle('right', j === t.ans); if (j === k && !ok) o.classList.add('wrong'); });
        A.sfx(ok ? 'right' : 'wrong');
        document.getElementById('fb').innerHTML = `<div class="fb ${ok ? 'ok' : 'bad'}"><b>${ok ? 'נכון!' : 'לא בדיוק.'}</b> ${t.why}</div><button class="btn wide" id="nx">${i + 1 < n ? 'הבא' : 'סיום'}</button>`;
        document.getElementById('nx').onclick = () => { i++; card(); };
      };
    };
    const finish = () => {
      const first = !done(id);
      st()[id] = A.today(); A.save();
      if (first) { MOTIV.add('lesson'); if (L.every(x => done(x.id))) MOTIV.award('lessons'); }
      A.screen(l.title, `<div class="card hero" style="text-align:center"><div style="font-size:44px">${l.icon}</div><h2>סיימתם את השיעור</h2><p class="muted">${first ? `+${MOTIV.XP.lesson} XP. ` : ''}עכשיו הכי חשוב: לתרגל את זה על שאלות אמיתיות.</p></div>
        <div class="btns">${l.type !== 'test' ? `<button class="btn" id="pr">תרגול ${esc(QG.T[l.type].he)}</button>` : ''}<button class="btn sec" id="bk">חזרה</button></div>`, { back });
      document.getElementById('bk').onclick = back;
      const pr = document.getElementById('pr'); if (pr) pr.onclick = () => A.startPractice({ mode: 'type', type: l.type }, back);
      setTimeout(MOTIV.flush, 500);
    };
    card();
  }
  return { L, T, play, done, free };
})();
