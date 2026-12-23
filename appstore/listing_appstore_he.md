# מבחונן – פסיכומטרי: טקסטים ל־App Store (עברית, השפה הראשית)

App Store Connect primary language: **Hebrew**. Every field is in its own code block; `appstore/asc.py apply` writes them (Codemagic
workflow "App Store page apply"), and they can also be pasted by hand. Check the lengths after any edit:
`python3 apps/psycho/store/check_lengths.py` (it checks every `listing_*.md`).

Written 21.12.2026 from the Play listing (`listing_he.md`), with these changes:
- **No emoji anywhere**: App Store Connect and TestFlight fields reject them (found with מבחונן ב׳).
- No other store or platform is named (guideline 2.3.10); the purchase is described as "in the app".
- The description says what is free and what the purchase opens, with the real counts (6 simulations, 10 sprints per domain, 60 words,
  3 writing prompts; `web/sim.js`, `web/more.js`, `web/access.js`) — guideline 2.3.2.
- Keywords leave out the words already in the name and subtitle (Apple indexes those anyway).
- No claim of being official or linked to NITE, and no promise of a score (same rule as on Play).

---

### Name (max 30)
<!-- field:as_name max:30 -->
```text
מבחונן – פסיכומטרי ואמירנט
```

### Subtitle (max 30)
<!-- field:as_subtitle max:30 -->
```text
תרגול, סימולציות ומטלת כתיבה
```

### Promotional text (max 170, can be changed any time without review)
<!-- field:as_promo max:170 -->
```text
הבחינה הפסיכומטרית השתנתה בדצמבר 2026. כאן מתרגלים במתכונת החדשה: שאלות כמותיות בלי סוף, סימולציות של 20 דקות לפרק ומטלת כתיבה. רכישה אחת, בלי מנוי.
```

### Keywords (max 100, comma separated, no spaces after commas; words already in the name or subtitle are left out)
<!-- field:as_keywords max:100 -->
```text
פסיכו,פסיכומטרית,בחינה,הכנה,כמותית,מילולית,אנלוגיות,אנגלית,אוצר מילים,נוסחאות,מכינה,ציון,מתמטיקה
```

### Description (max 4000)
<!-- field:as_description max:4000 -->
```text
מבחונן פסיכומטרי מכין לבחינה הפסיכומטרית במתכונת החדשה. מדצמבר 2026 היא כוללת חשיבה מילולית, חשיבה כמותית ומטלת כתיבה, והאנגלית עברה למבחן האמירנט הנפרד. האפליקציה עובדת בלי חשבון ובלי צורך באינטרנט. משלמים פעם אחת ומקבלים הכול, בלי מנוי.

מה מיוחד כאן
• המלכודות שלי: כל תשובה שגויה באפליקציה מייצגת טעות טיפוסית, למשל ממוצע מהירויות פשוט, אחוזים מהבסיס הלא נכון, קשר הפוך באנלוגיה או "יכול להיות" במקום "חייב להיות". אחרי כל טעות מוצג שם המלכודת שנפלתם בה. דף ההתקדמות מראה אילו מלכודות תופסות אתכם הכי הרבה, ומאפשר לתרגל בדיוק אותן.
• שאלות כמותיות בלי סוף: כל שאלה נבנית מחדש, והתשובה שלה מחושבת. בבדיקת האיכות כל שאלה נפתרת שוב באופן בלתי תלוי, כדי לוודא שיש לה תשובה נכונה אחת בלבד.
• סימולציות כמו ביום הבחינה: מטלת כתיבה, ואחריה חמישה פרקים של 20 דקות בסדר משתנה. בפרק מילולי 23 שאלות, בפרק כמותי 20 שאלות עם גוש שאלות על תרשים. בתוך פרק אפשר לסמן שאלות ולחזור אליהן, ולפרק שהסתיים אי אפשר לחזור. יש גם טופס תשובות ודף נוסחאות. אפשר לעצור ולהמשיך אחר כך.
• ניתוח קצב: אחרי כל סימולציה תראו כמה זמן לקחה כל שאלה, אילו שאלות "בלעו" זמן, אילו נקודות קלות הפסדתם, וכמה שאלות נשארו בלי תשובה.

חשיבה כמותית
אלגברה ומספרים, בעיות מילוליות (תנועה, הספק, קנייה), גאומטריה עם שרטוטים והסקה מתרשים. שלוש רמות קושי מותאמות לכל אחד, ופתרון מלא צעד אחר צעד. אחרי כל פתרון יש טיפ לקיצור דרך, כמו הצבת מספרים או בדיקת התשובות.

חשיבה מילולית
אנלוגיות, השלמת משפטים, הבנה והסקה, היגיון (״אם... אז...״, ״כל״ ו״חלק״, סידור) והבנת הנקרא עם קטעים מקוריים. בכל שאלה: ניסיון נוסף, אחר כך רמז, ואחר כך הסבר מלא.

מטלת כתיבה
25% מהציון המילולי. בחלק הזה תמצאו נושאים לתרגול, טיימר של 30 דקות, מונה מילים מול המינימום הנדרש, תבנית לתכנון החיבור ומילות קישור. יש גם חיבורי דוגמה עם הערות. בסוף כל חיבור יש בדיקות טכניות והערכה עצמית לפי שני הקריטריונים של הבחינה, תוכן ולשון. אנחנו לא מעמידים פנים שאנחנו "בודקים" את החיבור, אלא מלמדים את הקריטריונים.

אנגלית לאמירנט
מבחן מיקום קצר מעריך את הרמה שלכם בסולם האמירנט (50–150) ומראה באיזו רמה אתם צפויים להיות, מטרום בסיסי ועד פטור. 10 סימולציות בנויות כמו המבחן: 6 פרקים, 23 שאלות ו־39 דקות, והקושי מתאים את עצמו אליכם מפרק לפרק. בתרגול יש יותר מ־1,700 שאלות בהשלמת משפטים, ניסוח מחדש ו־76 קטעי קריאה, ברמה שמתאימה לכם. יש גם שיעורי שיטה קצרים, כ־2,000 מילים בכרטיסיות עם חזרה מרווחת ותרגום לעברית בהקשה על כל מילה באנגלית. לחלקים החדשים יש תרגול בדקדוק בהקשר ובכתיבה קצרה באנגלית.

תוכנית עד הבחינה
בוחרים מועד (אפריל, יולי או ספטמבר 2027) ומקבלים משימה יומית ולוח סימולציות שבועי. שאלות שטעיתם בהן חוזרות במחברת הטעויות אחרי יום, 3 ימים ושבוע.

תוצאות כנות
אנחנו לא מציגים "ציון משוער" בין 200 ל־800. ההמרה הרשמית מכוילת לכל מבחן בנפרד, והשאלות שלנו לא כוילו כך. במקום זה תקבלו תוצאות ביחידות של הבחינה, למשל 17 נכונות מתוך 23, יחד עם טווח הדיוק שלכם בכל סוג שאלה. אפשר גם לרשום ציונים ממבחני התרגול הרשמיים. באמירנט הסולם פשוט יותר, ולכן שם כן מוצג טווח משוער ולא מספר אחד. זו הערכה בלבד, לא ציון רשמי.

בחינם, בלי הגבלה יומית
כל סוגי השאלות ברמה 1, סימולציה מלאה אחת, ספרינט אחד בכל תחום, 60 המילים הראשונות בכל רשימת אוצר מילים, 3 נושאי כתיבה, דף נוסחאות, תוכנית לימוד, מחברת טעויות ו״המלכודות שלי״. באמירנט: מבחן מיקום, סימולציה אחת ו־4 שיעורי שיטה.

הגרסה המלאה (רכישה חד־פעמית בתוך האפליקציה, בלי מנוי)
רמות 2–3 בכל סוגי השאלות, 6 סימולציות מלאות ו־10 ספרינטים בכל תחום, כל 10 סימולציות האמירנט ושיעורי השיטה, כל אוצר המילים, כל נושאי הכתיבה וחיבורי הדוגמה, וכל מה שיתווסף בעתיד.

פרטיות
אין חשבון, אין פרסומות ואין איסוף מידע. ההתקדמות נשמרת רק במכשיר.

מבחונן פסיכומטרי הוא מוצר עצמאי. הוא אינו קשור למרכז הארצי לבחינות ולהערכה ואינו מאושר על ידו, ואינו מבטיח ציון. כל השאלות מקוריות.
```

### Other fields (all in `appstore.json`)

| Field | Value |
|---|---|
| Support URL | `https://mivchonanapp-code.github.io/privacy/psycho-ios/` (the iOS policy page; it has the contact email) |
| Marketing URL | empty |
| Privacy Policy URL | `https://mivchonanapp-code.github.io/privacy/psycho-ios/`. Upload `privacy_upload/psycho-ios/` first (IOS.md). |
| Copyright | `2026 Ben Shoham` |
| Category | Primary **Education**. Not "Made for Kids" (ages 16+). |
| Age rating | **None / No** to every question → **4+** (`appstore_compliance.md` §2) |
| App Privacy | **Data Not Collected** (by hand: Apple has no API for it) |
| Content rights | **No** third-party content: every question, passage and word list was written for this app |
| Sign-in required | No |
| Price | Free (the unlock is an in-app purchase) |
| Availability | **Israel** only, like the other מבחונן apps (EU storefronts need a public trader address) |
| Version release | **Manually release this version** |

---

## In-app purchase `psycho_full_unlock`

| Field | Value |
|---|---|
| Type | **Non-Consumable** |
| Reference name | `Full unlock` |
| Product ID | `psycho_full_unlock` (the app asks for exactly this ID; Google Play keeps `full_unlock`, but App Store product IDs are unique across the whole developer account and grade 2 already uses `full_unlock`) |
| Price | **₪69.90** launch price, **₪99.90 from 1.2.2027**, as on Google Play. `appstore.json` holds both; `asc.py apply` sets the change as a scheduled price. |
| Family Sharing | **Off** until Ben decides (turning it on later is possible; turning it off never is) |
| Review screenshot | `screenshots/iap-review.png` (1206×2622, the full-version screen with the price) |

### Display name (max 30)
<!-- field:as_iap_name max:30 -->
```text
הגרסה המלאה
```

### Description (max 45)
<!-- field:as_iap_desc max:45 -->
```text
כל הרמות, כל הסימולציות וכל אוצר המילים
```

### Review notes for the purchase
<!-- field:as_iap_notes max:4000 -->
```text
Unlocks levels 2–3 of every question type, full simulations 2–6, all section sprints, AMIRNET-style simulations 2–10 and all method lessons, all vocabulary and all writing prompts. Bought in the app: bottom tab "עוד" (More) → "הגרסה המלאה" (Full version) → "לרכישה" (Buy). "שחזור רכישה" (Restore purchase) on the same screen restores it. Tapping any locked item (level 2 or 3, simulation 2–6) offers "פרטים", which opens the same screen. The app is for ages 16+, so there is no parental gate.
```

---

### App Review Information → Notes (English)
<!-- field:as_review_notes max:4000 -->
```text
Mivchonan Psychometric is an offline study app in Hebrew for Israelis aged 16 and over preparing for the psychometric university entrance exam (PET, run by NITE, in its new two-domain format from December 2026) and for the AMIRNET English test. It is an independent product, not affiliated with NITE, and all questions are original.

- No account, no login. All content is bundled: generated quantitative questions with step-by-step solutions, original verbal and English item banks, 6 full exam simulations, a writing-task trainer and vocabulary flashcards. Progress is stored only on the device.
- No ads, no analytics, no third-party SDKs. App Privacy: Data Not Collected. The only network use is StoreKit for the one in-app purchase.

HOW TO TRY THE APP
1. First launch: optionally pick an exam date, then tap "מתחילים" (Start).
2. Bottom tabs: "בית" (home with today's plan), "תרגול" (practice by question type), "מבחנים" (tests: simulation 1 and sprint 1 are free), "התקדמות" (progress), "עוד" (more: full version, formula sheet, settings, privacy).

HOW TO REACH THE PURCHASE
Tab "עוד" → "הגרסה המלאה" → "לרכישה" buys the Non-Consumable "psycho_full_unlock". "שחזור רכישה" on the same screen restores it.
Free version: level 1 of every question type, simulation 1, one sprint per domain, the first 60 words of each vocabulary list and 3 writing prompts. The purchase opens the rest.

Contact: mivchonan.app@gmail.com
```

---

## TestFlight → Test Information

| Field | Value |
|---|---|
| Feedback Email | `mivchonan.app@gmail.com` |
| Marketing URL | empty |
| Privacy Policy URL | `https://mivchonanapp-code.github.io/privacy/psycho-ios/` |
| Beta App Review contact | copied by `asc.py` from the grade-6 app's review contact (`review.contact_from_bundle_id`) |
| Sign-in required | No |
| Beta App Review notes | the same text as "App Review Information → Notes" above |

### Beta App Description (max 4000)
<!-- field:tf_description max:4000 -->
```text
מבחונן פסיכומטרי – הכנה לבחינה הפסיכומטרית במתכונת החדשה ולמבחן האמירנט: תרגול כמותי ומילולי, סימולציות, מטלת כתיבה ואוצר מילים. זו גרסת בדיקה לפני ההשקה ב־App Store.
```

### What to Test (per build, max 4000)
<!-- field:tf_what_to_test max:4000 -->
```text
לבדוק: פתיחה ראשונה ובחירת מועד, תרגול בכמה סוגי שאלות (כולל רמז ופתרון), סימולציה 1 עם עצירה והמשך, מטלת כתיבה (מקלדת עברית, העתקה והדבקה), מצב כהה (עוד → הגדרות → תצוגה), סיבוב המסך, מסלול האמירנט (מבחן מיקום, סימולציה 1 והקשה על מילה באנגלית), קנייה מ״עוד ← הגרסה המלאה״ (חינם ב־TestFlight) שפותחת את רמה 2 ואת סימולציה 2, מחיקה והתקנה מחדש ואז ״שחזור רכישה״, ומצב טיסה.
```
