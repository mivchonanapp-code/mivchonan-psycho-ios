'use strict';
/* Tap any English word in a question stem or passage → a sheet with its Hebrew meaning (from the vocabulary bank or the
   glossary built from every English text in the app) and a button that adds it to "my words" for spaced repetition.
   Finds the tapped word with caretRangeFromPoint, so the texts need no per-word markup. */
const GLOSS = (() => {
  const { esc } = U;
  let dict = null;
  function build() {
    if (dict) return dict;
    dict = new Map();
    for (const x of (window.BANK?.enGloss || [])) dict.set(x.w.toLowerCase(), { w: x.w, he: x.he, pos: x.pos || '' });
    for (const x of (window.BANK?.enVocab || [])) dict.set(x.w.toLowerCase(), { w: x.w, he: x.he, pos: x.pos || '', ex: x.ex, vocab: true });
    for (const x of (window.BANK?.enGloss || [])) for (const f of (x.f || [])) if (!dict.has(f.toLowerCase())) dict.set(f.toLowerCase(), Object.assign({ form: f }, dict.get(x.w.toLowerCase())));
    return dict;
  }
  /** Inflected form → dictionary entry (plural, past, -ing, -ly, comparatives, doubled consonants). */
  function lookup(raw) {
    const D = build(), w = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, '').replace(/['’]s$/, '');
    if (!w) return null;
    const c = [w];
    const add = (re, r) => { if (re.test(w)) c.push(w.replace(re, r)); };
    add(/ies$/, 'y'); add(/es$/, ''); add(/s$/, ''); add(/ied$/, 'y'); add(/ed$/, ''); add(/ed$/, 'e'); add(/d$/, '');
    add(/ing$/, ''); add(/ing$/, 'e'); add(/([bcdfgklmnprstvz])\1(ed|ing)$/, '$1'); add(/ily$/, 'y'); add(/ly$/, ''); add(/ally$/, 'al');
    add(/ier$/, 'y'); add(/iest$/, 'y'); add(/er$/, ''); add(/est$/, ''); add(/er$/, 'e'); add(/est$/, 'e'); add(/([bdgmnpt])\1(er|est)$/, '$1');
    add(/ves$/, 'f'); add(/ves$/, 'fe'); add(/ies$/, 'ie');
    for (const k of c) if (D.has(k)) return Object.assign({ tapped: w }, D.get(k));
    return { tapped: w, w: raw.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, ''), he: '' };
  }
  function wordAt(x, y) {
    const r = document.caretRangeFromPoint ? document.caretRangeFromPoint(x, y) : null;
    if (!r || r.startContainer.nodeType !== 3) return null;
    const t = r.startContainer.textContent, i = r.startOffset;
    let a = i, b = i;
    while (a > 0 && /[A-Za-zÀ-ÿ'’-]/.test(t[a - 1])) a--;
    while (b < t.length && /[A-Za-zÀ-ÿ'’-]/.test(t[b])) b++;
    const w = t.slice(a, b).replace(/^[-'’]+|[-'’]+$/g, '');
    return w.length > 1 ? w : null;
  }
  const mine = () => (A.S.myWords = A.S.myWords || []);
  function sheet(e) {
    const w = wordAt(e.clientX, e.clientY); if (!w) return;
    const g = lookup(w), has = mine().some(x => x.w === g.w) || (g.vocab && A.S.vocab.en[g.w]);
    document.querySelector('.drawer')?.remove();
    const d = document.createElement('div'); d.className = 'drawer';
    d.innerHTML = `<div class="panel gl"><div class="row"><b class="glw" dir="ltr">${esc(g.w)}</b>${g.pos ? `<span class="pill">${esc(g.pos)}</span>` : ''}<span class="grow"></span><button class="ibtn" data-close aria-label="סגירה">✕</button></div>
      ${g.tapped !== g.w.toLowerCase() ? `<div class="small muted" dir="ltr" style="text-align:right">${esc(g.tapped)} → ${esc(g.w)}</div>` : ''}
      <div class="glhe">${g.he ? esc(g.he) : '<span class="muted">המילה לא נמצאת במילון של האפליקציה.</span>'}</div>
      ${g.ex ? `<div class="small muted" dir="ltr" style="text-align:left;margin-bottom:10px">${esc(g.ex)}</div>` : ''}
      ${g.he ? `<button class="btn ${has ? 'sec' : ''} wide" id="glAdd" ${has ? 'disabled' : ''}>${has ? 'כבר ברשימת המילים שלכם ✓' : '+ הוספה למילים שלי'}</button>` : ''}
      <p class="small muted" style="margin:8px 0 0">${A.S.glossUsed ? '' : 'טיפ: בבחינה אין מילון, אז נסו קודם לנחש מההקשר. '}מילים שתוסיפו יחזרו אליכם בכרטיסיות.</p></div>`;
    document.body.appendChild(d);
    A.S.glossUsed = (A.S.glossUsed || 0) + 1; A.save();
    d.onclick = ev => { if (ev.target === d || ev.target.closest('[data-close]')) d.remove(); };
    const add = d.querySelector('#glAdd');
    if (add && !has) add.onclick = () => {
      mine().push({ w: g.w, he: g.he, pos: g.pos || '', ex: g.ex || '', day: A.today() });
      A.save(); add.textContent = 'נוסף ✓'; add.disabled = true; add.classList.add('sec');
    };
  }
  /** Turns on tap-to-gloss inside `root` for elements marked .gl-on (stems, passages); off during simulations. */
  function attach(root) {
    root.querySelectorAll('.gl-on').forEach(el => el.addEventListener('click', e => { if (!e.target.closest('button, a')) sheet(e); }));
  }
  return { attach, lookup, mine };
})();
