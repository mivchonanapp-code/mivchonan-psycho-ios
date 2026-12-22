'use strict';
/* AMIRNET band estimate. Every English item has a difficulty d (1–5, written to target one score band); answers are scored
   with a 3-parameter logistic model (guessing floor 0.2) and the ability is the posterior mean over a grid (EAP), mapped to the
   50–150 scale so that d3 items sit in the middle of "advanced A". The item difficulties are our authors' targets, not
   calibrated on real examinees, so the app shows a range and a band and says it is an estimate. */
const BAND = (() => {
  const BANDS = [[50, 'טרום בסיסי א'], [70, 'טרום בסיסי ב'], [85, 'בסיסי'], [100, 'מתקדמים א'], [120, 'מתקדמים ב'], [134, 'פטור']];
  const C = 0.2, MID = 110, K = 17.8, STEP = 0.9;
  const bOf = d => (d - 3) * STEP;
  const P = (th, d) => C + (1 - C) / (1 + Math.exp(-(th - bOf(d))));
  const GRID = [...Array(161)].map((_, i) => -4 + i * 0.05);
  const toScore = th => Math.max(50, Math.min(150, Math.round(MID + K * th)));
  const band = s => { let b = BANDS[0]; for (const x of BANDS) if (s >= x[0]) b = x; return b; };
  const bandIdx = s => BANDS.indexOf(band(s));

  /** answers: [{d, ok}] → { score, lo, hi, n, band } (lo/hi = ±1 posterior SD), or null with no answers. */
  /* Prior = the 2025 AMIRNET population (mean 101.9, SD 24.4, NITE statistical report) on this scale. */
  function estimate(answers, prior = { m: (101.9 - MID) / K, sd: 24.4 / K }) {
    if (!answers.length) return null;
    const lp = GRID.map(th => {
      let l = -((th - prior.m) ** 2) / (2 * prior.sd ** 2);
      for (const a of answers) { const p = P(th, a.d); l += Math.log(a.ok ? p : 1 - p); }
      return l;
    });
    const mx = Math.max(...lp), w = lp.map(x => Math.exp(x - mx)), sw = w.reduce((a, b) => a + b, 0);
    const m = GRID.reduce((a, th, i) => a + th * w[i], 0) / sw;
    const sd = Math.sqrt(GRID.reduce((a, th, i) => a + (th - m) ** 2 * w[i], 0) / sw);
    const score = toScore(m);
    return { th: m, sd, score, lo: toScore(m - sd), hi: toScore(m + sd), n: answers.length, band: band(score) };
  }
  /** Difficulty whose items this ability answers right about 60% of the time — the next adaptive item aims here. */
  const target = th => Math.max(1, Math.min(5, th / STEP + 3));

  /** Horizontal gauge 50–150 with the band segments, the estimate's range and the user's goal. */
  function gauge(est, goal) {
    const x = s => ((s - 50) / 100) * 100;
    const segs = BANDS.map((b, i) => { const a = b[0], z = (BANDS[i + 1] || [150])[0]; return `<i style="right:${x(a)}%;width:${x(z) - x(a)}%" class="g${i}"></i>`; }).join('');
    return `<div class="gauge"><div class="gtrack">${segs}
      ${est ? `<span class="grange" style="right:${x(est.lo)}%;width:${Math.max(1.5, x(est.hi) - x(est.lo))}%"></span><span class="gmark" style="right:${x(est.score)}%"></span>` : ''}
      ${goal ? `<span class="ggoal" style="right:${x(goal)}%" title="היעד"></span>` : ''}</div>
      <div class="glabels">${BANDS.map(b => `<span style="right:${x(b[0])}%">${b[0]}</span>`).join('')}<span style="right:100%">150</span></div></div>`;
  }
  return { BANDS, estimate, target, toScore, band, bandIdx, gauge, P };
})();
