'use strict';
/* Store screenshots: index.html#demo=<scene> renders a scripted scene from a made-up state (never saved). Scenes: home, trap, chart,
   sim, results, traps, writing, vocab, progress, amir. Random draws are seeded so the same scene looks the same every time. */
window.DEMO = (() => {
  const day = () => A.today();
  const types = (o) => Object.fromEntries(Object.entries(o).map(([k, [lvl, n, ok]]) => [k, { lvl, run: 0, miss: 0, n, ok, secs: n * 48, hist: Array.from({ length: Math.min(40, n) }, (_, i) => (i % Math.round(n / Math.max(1, n - ok)) ? 1 : 0)) }]));
  const base = () => ({
    onboarded: true, examDate: '2027-04-18',
    types: types({ algebra: [2, 160, 118], word: [2, 70, 49], geometry: [2, 95, 61], chart: [3, 48, 41], analogy: [2, 120, 84], sentence: [2, 45, 35], inference: [2, 90, 58], logic: [2, 40, 29], reading: [2, 60, 41], en_sc: [2, 50, 38] }),
    traps: { avgweight: 9, base: 7, logic_conv: 6, direction: 5, outside: 4, must: 3, scale: 2 },
    days: Object.fromEntries([0, 1, 2, 4, 5, 6].map(i => [day() - i, [34, 41, 22, 30, 28, 45][i] || 30])),
    vocabDays: { [day()]: 12 },
    m: { goal: 100, days: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [day() - i, i ? 110 + (i * 23) % 60 : 70])) },   // 12-day streak, 70/100 XP today
    sims: [{ kind: 'sprint', n: 1, dom: 'quant', day: day() - 3, title: 'ספרינט כמותי 1', summary: '14/20 נכונות', res: [], types: {}, review: [] }],
    notebook: Array.from({ length: 6 }, (_, i) => ({ key: 'k' + i, q: {}, box: 0, due: day() - (i % 2), added: day() - 2 })),
  });
  function run(scene) {
    A.setState(base());
    QG.seeded(4242, () => ({ home, trap, chart, sim, results, traps, writing, vocab, progress, amir }[scene] || home)());
  }
  const home = () => A.home();
  function trap() {
    const q = QG.fromGen('word', 'motion', 2);
    A.startPractice({ mode: 'type', type: 'word', first: q }, A.home);
    const i = q.traps.findIndex(t => t && t.tag === 'avgspeed');
    document.querySelectorAll('.opt')[i >= 0 ? i : (q.answer + 1) % 4].click();
    const sc = document.querySelector('#app .scroll'); sc.style.scrollBehavior = 'auto';
    setTimeout(() => { const fb = document.querySelector('#fb'); sc.scrollTop += fb.getBoundingClientRect().bottom - sc.getBoundingClientRect().bottom + 16; }, 60);   // trap card at the bottom edge, question above
  }
  function chart() {
    A.go('tests');
    document.querySelector('#sdom [data-d=quant]').click();
    document.querySelector('[data-k=sprint][data-n="1"]').click();
    document.querySelector('#go').click();
    A.clearTimers();
    for (let i = 0; i < 20 && !document.querySelector('.chart'); i++) document.querySelector('#nxt').click();
    document.querySelectorAll('#qv .opt')[1].click();
  }
  function sim() { chart(); document.querySelector('#sh').click(); }
  function results() {
    A.go('tests');
    document.querySelector('#sdom [data-d=quant]').click();
    document.querySelector('[data-k=sprint][data-n="2"]').click() || document.querySelector('[data-k=sprint][data-n="1"]').click();
    document.querySelector('#go')?.click();
    A.clearTimers();
    for (let i = 0; i < 20; i++) { const o = document.querySelectorAll('#qv .opt'); if (o.length) o[i % 3 === 0 ? 1 : 0].click(); if (i < 17) document.querySelector('#nxt').click(); }
    document.querySelector('#sh').click(); document.querySelector('#endsec').click(); document.querySelector('.ov #y').click();
  }
  const traps = () => MORE.traps(A.home);
  const progress = () => MORE.progress();
  const writing = () => MORE.writingHub(A.practiceHub);
  const vocab = () => MORE.vocab('en', A.practiceHub);
  /* The AMIRNET hub after ~2 weeks: a goal, an exam date, 90 English answers, one placement test and one simulation. */
  function amir() {
    const d0 = day(), types = ['en_sc', 'en_rs', 'en_sc', 'en_rc'];
    const log = Array.from({ length: 90 }, (_, i) => {
      const d = 1.5 + (i % 7) * 0.5, pct = 92 - (d - 1.5) * 17;
      return { d, ok: (i * 37) % 100 < pct ? 1 : 0, day: d0 - Math.floor((89 - i) / 7), t: types[i % 4], s: i < 20 ? 'place' : i > 66 ? 'sim' : 'p' };
    });
    const est = e => ({ score: e.score, lo: e.lo, hi: e.hi, band: e.band, th: e.th, n: e.n });
    const iso = n => new Date((d0 + n) * 864e5).toISOString().slice(0, 10);
    A.S.track = 'amir';
    A.S.amir = { goal: 120, date: iso(40), log, official: [],
      place: [{ day: d0 - 12, est: est(BAND.estimate(log.slice(0, 20))), by: {} }],
      sims: [{ n: 1, day: d0 - 3, est: est(BAND.estimate(log.slice(67))), by: {}, secs: [] }] };
    A.S.lessons = Object.fromEntries(LESSONS.L.slice(0, 3).map((l, i) => [l.id, d0 - 8 + i * 3]));
    A.S.vocabDays = { [d0]: 20 };
    AMIR.hub(A.home);
  }
  return { run };
})();
