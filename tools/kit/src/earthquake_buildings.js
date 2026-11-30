/* =====================================================================
   EARTHQUAKE ENGINEERING: a shake table for buildings
   Each building is a stack of heavy floors joined by springy columns
   (engineers call this a "shear building"). Newton's second law is
   solved for every floor, 500 times a second:
        m a = (spring forces from the columns above and below)
              + (damping forces)  -  m × (ground acceleration)
   Resonance, base isolation and tuned mass dampers are not scripted:
   they come out of F = ma.
   ===================================================================== */
const M_FLOOR = 5e4;      // mass of one floor, kg
const K_STOREY = 4e7;     // sideways stiffness of one storey's columns, N/m
const H_STOREY = 3;       // storey height, m
const DRIFT_FAIL = 0.10;  // a storey collapses if it is sheared by more than 10 cm (about 3% of its height)
const G = 9.81;

class Building {
  constructor(o) { this.o = Object.assign({ n: 5, brace: false, iso: false, tmd: false, zeta: 0.03 }, o); this.init(); }
  init() {
    const o = this.o, n = o.n; this.x = new Float64Array(n); this.v = new Float64Array(n); this.maxDrift = new Float64Array(n); this.xb = 0; this.vb = 0; this.xd = 0; this.vd = 0;
    this.k = K_STOREY * (o.brace ? 3 : 1);                               // cross-bracing makes each storey about 3x stiffer
    this.w1 = 2 * Math.sqrt(this.k / M_FLOOR) * Math.sin(Math.PI / (2 * (2 * n + 1)));   // theory: lowest natural (angular) frequency
    this.c = 2 * o.zeta / this.w1 * this.k;                              // damping in the columns, giving the chosen damping ratio
    const Mtot = n * M_FLOOR;
    this.mb = M_FLOOR; this.kb = (Mtot + this.mb) * (2 * Math.PI / 2.5) ** 2; this.cb = 2 * 0.15 * Math.sqrt(this.kb * (Mtot + this.mb));   // rubber bearings: 2.5 s period, 15% damping
    const mu = 0.04; this.md = mu * Mtot; const wd = this.w1 / (1 + mu); this.kd = this.md * wd * wd; this.cd = 2 * Math.sqrt(3 * mu / (8 * (1 + mu) ** 3)) * this.md * wd;   // damper: 4% of the building's mass, tuned to its natural frequency
    this.collapsed = -1; this.peakRoof = 0; this.fall = 0;
  }
  get f1() { return this.w1 / (2 * Math.PI); }
  roof() { return this.x[this.o.n - 1]; }
  // advance by dt seconds while the ground accelerates at ag (m/s²). All displacements are measured relative to the ground.
  step(dt, ag) {
    if (this.collapsed >= 0) { this.fall = Math.min(1, this.fall + dt * 2.5); return; }
    const { x, v, k, c } = this, o = this.o, n = o.n, a = this.a || (this.a = new Float64Array(n)); let fbase = 0;
    for (let j = 0; j < n; j++) {
      const xl = j ? x[j - 1] : (o.iso ? this.xb : 0), vl = j ? v[j - 1] : (o.iso ? this.vb : 0);
      let F = -k * (x[j] - xl) - c * (v[j] - vl);                                   // columns below pull the floor back
      if (j < n - 1) F += k * (x[j + 1] - x[j]) + c * (v[j + 1] - v[j]);           // columns above drag it along
      if (j === 0) fbase = -F;
      if (j === n - 1 && o.tmd) F += this.kd * (this.xd - x[j]) + this.cd * (this.vd - v[j]);   // the damper pushes on the roof
      a[j] = F / M_FLOOR - ag;
    }
    if (o.iso) { const ab = (-this.kb * this.xb - this.cb * this.vb + k * (x[0] - this.xb) + c * (v[0] - this.vb)) / this.mb - ag; this.vb += ab * dt; this.xb += this.vb * dt; }
    if (o.tmd) { const ad = (-this.kd * (this.xd - x[n - 1]) - this.cd * (this.vd - v[n - 1])) / this.md - ag; this.vd += ad * dt; this.xd += this.vd * dt; }
    for (let j = 0; j < n; j++) v[j] += a[j] * dt;
    for (let j = 0; j < n; j++) x[j] += v[j] * dt;
    for (let j = 0; j < n; j++) { const d = Math.abs(x[j] - (j ? x[j - 1] : (o.iso ? this.xb : 0))); if (d > this.maxDrift[j]) this.maxDrift[j] = d; if (d > DRIFT_FAIL && this.collapsed < 0) this.collapsed = j; }
    const r = Math.abs(x[n - 1]); if (r > this.peakRoof) this.peakRoof = r;
  }
  peakDrift() { return Math.max(...this.maxDrift); }
}
// A synthetic earthquake: a dozen sine waves with random frequencies near f0, inside a build-up-and-die-away envelope
function quake(rand, f0, pga, dur = 20) {
  const parts = []; for (let i = 0; i < 14; i++) parts.push([f0 * Math.exp(rand.gauss() * 0.35), rand() * 6.283, 0.5 + rand()]);
  const norm = pga * G / 3.2;
  return t => { if (t > dur) return 0; const env = Math.min(1, t / 2) * Math.min(1, (dur - t) / 6); let s = 0; for (const [f, p, a] of parts) s += a * Math.sin(6.283 * f * t + p); return s * env * norm; };
}
function runQuake(b, ag, dur = 22) { const dt = 0.002; for (let t = 0; t < dur; t += dt) b.step(dt, ag(t)); return b; }
// Steady-state roof amplitude under sine shaking (used for the resonance curves)
function sineResponse(o, f, pga) { const b = new Building(o), dt = Math.min(0.002, 0.02 / f), T = Math.max(14, 28 / f); let pk = 0; for (let t = 0; t < T; t += dt) { b.step(dt, pga * G * Math.sin(6.283 * f * t)); if (t > T * .7) pk = Math.max(pk, Math.abs(b.roof())); } return b.collapsed >= 0 ? NaN : pk; }

/* Theory for the resonance curve: the steady swing of a bolted-down building under sine shaking, worked out exactly.
   For shaking at angular frequency w every floor swings at w too, so each equation  m a = (column forces) − m ag  becomes
   a complex linear equation (−w²m + iwc + k terms) X = −m A: one per floor, solved down the stack (the Thomas algorithm).
   Returns the roof's swing in metres for a peak ground acceleration of pga (in g). */
function sineTheory(n, f, pga, zeta = 0.03) {
  const k = K_STOREY, w = 6.283 * f, w1 = 2 * Math.sqrt(k / M_FLOOR) * Math.sin(Math.PI / (2 * (2 * n + 1))), c = 2 * zeta / w1 * k;
  const off = [-k, -w * c];                                                  // coupling between neighbouring floors, as [real, imaginary]
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const cp = [], dp = [];
  for (let j = 0; j < n; j++) {
    const s = j < n - 1 ? 2 : 1, diag = [s * k - w * w * M_FLOOR, s * w * c], rhs = [-M_FLOOR * pga * G, 0];
    const den = j ? sub(diag, mul(off, cp[j - 1])) : diag;
    cp.push(div(off, den)); dp.push(div(j ? sub(rhs, mul(off, dp[j - 1])) : rhs, den));
  }
  let x = dp[n - 1]; return Math.hypot(x[0], x[1]);                          // back-substitution is only needed for the lower floors: the roof is the last unknown
}
// ---------------------------------------------------------------- page
let blds = [], sel = 1, mode = "sine", t = 0, phase = 0, fNow = 1, xg = 0, vg = 0, agNow = 0, eq = null, hand = 0, handOn = false, rate = 1, hist, curves = [], dust = []; const S = {};
const BCOL = ["#5ad1ff", "#ffb454", "#c4a1ff"];
const ui = K.app({
  title: "Earthquake Engineering", subject: "Engineering", blurb: "A shake table for buildings: find resonance, then design your way out of it.",
  reset: () => resetAll(),
  missions: [
    { title: "Which one falls?", q: "Three buildings: 2, 5 and 10 storeys. The ground shakes at 1.3 Hz. <b>Predict</b> which is in most danger before you watch. Then try 0.7 Hz and 2.8 Hz.", hint: "Each building has its own natural frequency (taller = lower). The one whose natural frequency matches the shaking resonates: each push arrives in step with the sway, and the motion builds until the columns fail. Height alone does not decide it.", setup: () => { preset([2, 5, 10]); S.mode.set("sine", true); S.f.set(1.3, true); S.pga.set(0.15, true); } },
    { title: "Find the resonance by hand", q: "<b>You</b> are the earthquake: drag the ground left and right. Can you bring down the tall building without toppling the short one? Then the other way round.", hint: "Slow, rhythmic pushes (about one every 1.5 s) pump energy into the 10-storey tower. The short building needs fast shaking, about 3 pushes per second.", setup: () => { preset([2, 5, 10]); S.mode.set("hand", true); } },
    { title: "Mexico City, 1985", q: "The city stands on a soft, dried-out lake bed that shook at about 0.5 Hz for a long time. Mid-rise buildings of 6 to 15 storeys suffered far worse than low houses or skyscrapers. Run this earthquake several times. Does the model agree?", hint: "Soft soil filters the earthquake down to slow, long-lasting waves that match the natural period of mid-rise buildings. Low buildings are too 'fast' and very tall ones too 'slow' to resonate.", setup: () => { preset([2, 9, 12]); S.mode.set("quake", true); S.soil.set(0.7, true); S.pga.set(0.25, true); resetAll(); } },
    { title: "Stiffen it", q: "Add <b>cross-bracing</b> to the 5-storey building and sweep the frequency. What happens to its resonance peak? Is bracing always safer?", hint: "Bracing makes the building stiffer, which raises its natural frequency (f ∝ √k). That moves it away from slow shaking but towards fast shaking. Stiffer is different, not automatically safer.", setup: () => { preset([5, 5, 10]); blds[1].o.brace = true; blds[1].init(); sync(); S.mode.set("sweep", true); S.pga.set(0.1, true); resetAll(); } },
    { title: "Float the building", q: "Building 2 sits on rubber <b>base isolation</b> bearings; building 1 is identical but bolted to the ground. Shake them at their natural frequency. Where does the movement go?", hint: "The soft bearings do the moving, so the building rides almost rigidly above them and its storeys hardly shear. The isolated building has a new, very low natural frequency (about 0.4 Hz): keep clear of that.", setup: () => { preset([5, 5, 10]); blds[1].o.iso = true; blds[1].init(); sync(); S.mode.set("sine", true); S.f.set(1.3, true); S.pga.set(0.15, true); resetAll(); } },
    { title: "The tuned mass damper", q: "Taipei 101 has a 660-tonne steel ball hanging near the top. Building 2 has a damper like it; building 1 does not. Shake at their natural frequency and watch the block on the roof. How does it help?", hint: "The damper is tuned to the building's own frequency, so it swings out of step with the building and pushes back against the sway, soaking up the energy. On the resonance chart, one tall peak becomes two small ones.", setup: () => { preset([10, 10, 5]); blds[1].o.tmd = true; blds[1].init(); sync(); S.mode.set("sine", true); S.f.set(blds[0].f1, true); S.pga.set(0.06, true); resetAll(); } },
    { title: "Design brief", q: "A hospital of 8 storeys must survive a strong (0.4 g) earthquake on either soft soil or hard rock. Using bracing, isolation and a damper, find a design that survives both, five times in a row.", hint: "Base isolation deals best with fast, hard-rock shaking; on soft soil its slow sway can be a problem, where a damper helps. Real engineers combine methods and run thousands of simulated earthquakes, as the Batch run does.", setup: () => { preset([8, 8, 8]); S.mode.set("quake", true); S.soil.set(1, true); S.pga.set(0.4, true); resetAll(); } },
  ],
  batch: [
    { title: "Natural frequency and height", question: "How does a building's natural frequency depend on its number of storeys?", how: "Each building is shaken by a small random tremor, then the sways of its roof are counted.", xLabel: "storeys", yLabel: "natural frequency (Hz)", xs: [1, 2, 3, 4, 6, 8, 10, 12], reps: 5, yMin: 0,
      theory: n => 2 * Math.sqrt(K_STOREY / M_FLOOR) * Math.sin(Math.PI / (2 * (2 * n + 1))) / 6.283, theoryLabel: "shear-building theory",
      run: (n, r) => { const b = new Building({ n, zeta: 0.005 }), ag = quake(r, b.f1 * (0.6 + r()), 0.02, 6), dt = 0.002; let z = 0, t0 = null, t1 = 0, last = 0; for (let t = 0; t < 26; t += dt) { b.step(dt, ag(t)); const x = b.roof(); if (t > 8 && last < 0 && x >= 0) { z++; if (t0 == null) t0 = t; t1 = t; } last = x; } return z > 1 ? (z - 1) / (t1 - t0) : null; },
      note: "The tremor is random, so higher modes of vibration are excited by different amounts each time and add extra wiggles to the count. For tall buildings f ≈ constant ÷ number of storeys." },
    { title: "Resonance curve", question: "At what shaking frequency does a 5-storey building respond most?", how: "Steady sine shaking at 0.05 g. The roof's steady swing is recorded. Damping ratio is varied a little between runs (2–4%).", xLabel: "shaking frequency (Hz)", yLabel: "roof swing (cm)", xs: [0.4, 0.7, 0.9, 1.1, 1.2, 1.28, 1.36, 1.5, 1.8, 2.2, 2.8, 3.74, 4.5], reps: 4, yMin: 0,
      theory: f => sineTheory(5, f, 0.05) * 100, theoryLabel: "steady-state theory (3% damping)", run: (f, r) => sineResponse({ n: 5, zeta: 0.02 + r() * 0.02 }, f, 0.05) * 100, note: "Near resonance the height of the peak is set almost entirely by damping, so small differences in damping give large differences in swing. Away from resonance damping hardly matters. (The small bump near 3.7 Hz is the second mode.) The dashed line is the exact steady swing at 3% damping. Far above resonance the runs sit a little above it: the start-up wobble at the building\'s own frequency has not quite died away when the swing is measured." },
    { title: "Soft soil: who is at risk?", question: "On soft ground (slow 0.7 Hz shaking), which heights collapse?", how: "Random 0.3 g earthquakes. Result = 1 if the building collapses, so the mean is the probability of collapse.", xLabel: "storeys", yLabel: "probability of collapse", xs: [1, 2, 3, 4, 6, 8, 10, 12], reps: 25, yMin: 0, yMax: 1.05,
      run: (n, r) => runQuake(new Building({ n }), quake(r, 0.7, 0.3)).collapsed >= 0 ? 1 : 0, note: "Every earthquake is different: its mix of frequencies sometimes lands on a building's natural frequency and sometimes misses it." },
    { title: "Hard rock: who is at risk?", question: "On rock (fast 3 Hz shaking), which heights collapse?", how: "Random, stronger (0.6 g) earthquakes with fast shaking. Result = 1 if the building collapses.", xLabel: "storeys", yLabel: "probability of collapse", xs: [1, 2, 3, 4, 6, 8, 10, 12], reps: 25, yMin: 0, yMax: 1.05,
      run: (n, r) => runQuake(new Building({ n }), quake(r, 3, 0.6)).collapsed >= 0 ? 1 : 0, note: "Compare with the soft-soil experiment: the dangerous height has changed. Building codes depend on what is under the foundations." },
    { title: "Does base isolation work?", question: "How much does isolation reduce the worst storey shear?", how: "A 5-storey building in random 0.3 g hard-rock earthquakes. x = 0 is bolted down, x = 1 is isolated.", xLabel: "base isolation (0 = no, 1 = yes)", yLabel: "worst storey drift (cm)", xs: [0, 1], reps: 30, yMin: 0,
      run: (iso, r) => { const b = new Building({ n: 5, iso: !!iso }); runQuake(b, quake(r, 3, 0.3)); return Math.min(b.peakDrift(), 0.3) * 100; }, note: "The dashed collapse limit is 10 cm. Bolted-down buildings that collapsed are recorded at the drift they reached when they failed." },
  ],
  notes: `<h3>The model</h3><ul><li>Each floor is a 50-tonne mass that can only move sideways. Each storey's columns act as a spring of stiffness 4 × 10⁷ N/m, with a little damping (3% of critical).</li><li>Newton's second law is integrated for every floor in steps of 2 ms.</li><li>Natural frequency in theory: <code>f₁ = (1/π)·√(k/m)·sin(π / (2(2N+1)))</code> for N storeys.</li></ul>
  <h3>The engineering options</h3><ul><li><b>Cross-bracing</b>: storey stiffness × 3.</li><li><b>Base isolation</b>: the building rests on rubber bearings with a 2.5 s natural period and 15% damping.</li><li><b>Tuned mass damper</b>: a block of 4% of the building's mass on the roof, on a spring tuned to the building's natural frequency.</li></ul>
  <h3>Assumptions and simplifications</h3><ul><li>Sideways motion in one direction only: no twisting, rocking or vertical shaking.</li><li>Columns are perfectly elastic until a storey is sheared by 10 cm, then that storey fails completely. Real buildings yield, crack and absorb energy before collapse.</li><li>All floors and storeys are identical.</li><li>The synthetic earthquake is a random mix of sine waves near one main frequency, lasting 20 s. Real records are more complicated.</li><li>Displacements are drawn about 8 times larger than the building's scale so that you can see them.</li><li>The ground is rigid: the building does not affect the soil.</li></ul>`,
});
let g = ui.group("Ground motion");
S.mode = K.seg(g, { value: "sine", options: [["sine", "Steady shake"], ["sweep", "Frequency sweep"], ["quake", "Earthquake"], ["hand", "Drag the ground"]], on: v => { mode = v; resetAll(); ui.tip({ sine: "Steady sine-wave shaking at the chosen frequency", sweep: "The frequency rises slowly from 0.3 Hz to 6 Hz", quake: "A random 20-second earthquake. Reset for a new one.", hand: "Drag anywhere on the picture, left and right, to shake the ground" }[v], 5000); } });
S.f = K.slider(g, { label: "Shaking frequency", min: 0.2, max: 6, step: 0.02, value: 1.3, fmt: v => v.toFixed(2) + " Hz" });
S.pga = K.slider(g, { label: "Peak ground acceleration", min: 0.02, max: 1, step: 0.01, value: 0.15, fmt: v => v.toFixed(2) + " g" });
S.soil = K.slider(g, { label: "Earthquake main frequency (soil type)", min: 0.4, max: 5, step: 0.1, value: 2, fmt: v => v.toFixed(1) + " Hz" + (v < 1 ? " · soft soil" : v > 3 ? " · hard rock" : "") });
g = ui.group("Selected building");
S.sel = K.seg(g, { value: 1, options: [[0, "Building 1"], [1, "Building 2"], [2, "Building 3"]], on: v => { sel = v; sync(); }, tip: "Or click a building in the picture." });
S.n = K.slider(g, { label: "Storeys", min: 1, max: 12, step: 1, value: 5, on: v => { blds[sel].o.n = v; blds[sel].init(); changed(); } });
S.brace = K.toggle(g, { label: "Cross-bracing (3× stiffer)", on: v => { blds[sel].o.brace = v; blds[sel].init(); changed(); } });
S.iso = K.toggle(g, { label: "Base isolation (rubber bearings)", on: v => { blds[sel].o.iso = v; blds[sel].init(); changed(); } });
S.tmd = K.toggle(g, { label: "Tuned mass damper on the roof", on: v => { blds[sel].o.tmd = v; blds[sel].init(); changed(); } });
S.zeta = K.slider(g, { label: "Damping", min: 0.5, max: 10, step: 0.5, value: 3, unit: "% of critical", on: v => { blds[sel].o.zeta = v / 100; blds[sel].init(); changed(); } });
const read = K.readout(g, [["f1", "Natural frequency"], ["T", "Natural period"], ["roof", "Peak roof sway"], ["drift", "Worst storey drift"]]);
g = ui.group("View");
S.rate = K.slider(g, { label: "Time", min: 0.1, max: 2, step: 0.1, value: 1, fmt: v => v === 1 ? "real time" : v.toFixed(1) + "×", on: v => rate = v });
ui.headerSpeed(S.rate, { label: "Speed" });   // playback speed lives in the header, beside Pause and Reset

function preset(ns) { blds = ns.map(n => new Building({ n })); sel = 1; S.sel.set(1); resetAll(); sync(); }
function sync() { const b = blds[sel]; S.n.set(b.o.n); S.brace.set(b.o.brace); S.iso.set(b.o.iso); S.tmd.set(b.o.tmd); S.zeta.set(b.o.zeta * 100); changed(); }
let curveT = 0; function changed() { clearTimeout(curveT); curveT = setTimeout(calcCurves, 120); }
function calcCurves() { // resonance curve of each building, found by shaking a copy at 46 frequencies
  curves = blds.map(b => { const pts = []; for (let i = 0; i <= 45; i++) { const f = 0.25 * Math.pow(6 / 0.25, i / 45); pts.push([f, sineResponse(b.o, f, 0.02) * 100 / 0.02 / 100]); } return pts; });
}
function resetAll() { blds.forEach(b => b.init()); t = 0; phase = 0; xg = vg = 0; hand = 0; eq = quake(K.rng(Date.now()), S.soil.value, 1); hist = { g: [], r: [[], [], []] }; dust = []; changed(); }

/* ---- Artwork (look only: nothing here changes the physics) ----
   The sky, hills, far-off city and soil never change shape, so each is painted ONCE onto a hidden canvas
   (a "sprite") and copied to the screen with drawImage every frame. That keeps the page smooth on a tablet. */
const ART = new Map();
function sprite(key, w, h, paint) {
  let s = ART.get(key); if (s) return s;
  const d = Math.min(window.devicePixelRatio || 1, 2); s = document.createElement("canvas");
  s.width = Math.max(1, Math.ceil(w * d)); s.height = Math.max(1, Math.ceil(h * d));
  const g = s.getContext("2d"); g.scale(d, d); paint(g, w, h);
  ART.set(key, s); if (ART.size > 60) ART.delete(ART.keys().next().value);   // forget old sizes after a window resize
  return s;
}
// sky, stars and distant hills: these are far away, so they do not shake
const skyArt = (w, gy) => sprite(`sky${w}x${gy}`, w, gy, (c) => {
  const sky = c.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, "#0b1230"); sky.addColorStop(.7, "#3b3f78"); sky.addColorStop(1, "#c9797a"); c.fillStyle = sky; c.fillRect(0, 0, w, gy);
  const sr = K.rng(5); for (let i = 0; i < 80; i++) { c.fillStyle = `rgba(255,255,255,${.3 + sr() * .6})`; c.fillRect(sr() * w, sr() * gy * .55, 1.3, 1.3); }
  const moon = c.createRadialGradient(w * .1, gy * .16, 0, w * .1, gy * .16, 60); moon.addColorStop(0, "rgba(255,246,220,.95)"); moon.addColorStop(.25, "rgba(255,246,220,.9)"); moon.addColorStop(.3, "rgba(255,240,210,.18)"); moon.addColorStop(1, "rgba(255,240,210,0)"); c.fillStyle = moon; c.fillRect(w * .1 - 60, gy * .16 - 60, 120, 120);
  c.fillStyle = "#1c2147"; c.beginPath(); c.moveTo(0, gy); for (let x = 0; x <= w; x += 20) c.lineTo(x, gy - 30 - 22 * Math.sin(x * .008) - 12 * Math.sin(x * .021 + 1)); c.lineTo(w, gy); c.fill();
});
// a far-off city skyline with a few lit windows (drawn wider than the screen so it can slide with the ground)
const cityArt = (w, gy) => sprite(`city${w}x${gy}`, w + 80, 90, (c, W, H) => {
  const r = K.rng(11); let x = 0;
  while (x < W) { const bw = 14 + r() * 30, bh = 18 + r() * 62; c.fillStyle = r() < .5 ? "#262a55" : "#2c3060"; c.fillRect(x, H - bh, bw, bh);
    for (let yy = H - bh + 5; yy < H - 4; yy += 7) for (let xx = x + 3; xx < x + bw - 3; xx += 6) if (r() < .18) { c.fillStyle = "rgba(255,214,140,.55)"; c.fillRect(xx, yy, 2, 3); }
    x += bw + r() * 6; }
  const haze = c.createLinearGradient(0, 0, 0, H); haze.addColorStop(0, "rgba(201,121,122,0)"); haze.addColorStop(1, "rgba(201,121,122,.28)"); c.fillStyle = haze; c.fillRect(0, 0, W, H);   // evening haze makes it look far away
});
// layered soil with strata lines and pebbles, drawn wider than the screen so it can slide with the earthquake
const soilArt = (w, hh) => sprite(`soil${w}x${hh}`, w + 120, hh, (c, W, H) => {
  const soil = c.createLinearGradient(0, 0, 0, H); soil.addColorStop(0, "#4a3a2c"); soil.addColorStop(.25, "#3b2d22"); soil.addColorStop(1, "#1e1712"); c.fillStyle = soil; c.fillRect(0, 0, W, H);
  c.strokeStyle = "rgba(255,255,255,.07)"; c.lineWidth = 2; for (let k = 0; k < 5; k++) { c.beginPath(); for (let x = 0; x <= W; x += 16) { const y = 16 + k * 13 + 3 * Math.sin(x * .03 + k); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  const pr = K.rng(9); for (let i = 0; i < 110; i++) { c.fillStyle = `rgba(255,255,255,${.06 + pr() * .12})`; c.beginPath(); c.ellipse(pr() * W, 8 + pr() * (H - 10), 1.5 + pr() * 2.5, 1 + pr() * 1.5, 0, 0, 6.3); c.fill(); }
  const grass = c.createLinearGradient(0, 0, 0, 7); grass.addColorStop(0, "#7fb35f"); grass.addColorStop(1, "#3f6b33"); c.fillStyle = grass; c.fillRect(0, 0, W, 7);
});
// a soft shadow pool under each building, and a vignette that darkens the corners
const shadowArt = () => sprite("shadow", 128, 32, (g, w, h) => { g.translate(w / 2, h / 2); g.scale(1, h / w); const r = g.createRadialGradient(0, 0, 0, 0, 0, w / 2); r.addColorStop(0, "rgba(0,0,0,.6)"); r.addColorStop(.6, "rgba(0,0,0,.28)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(-w / 2, -w / 2, w, w); });
const vignetteArt = (w, h) => sprite(`vig${w}x${h}`, w, h, (g) => { const v = g.createRadialGradient(w / 2, h * .55, h * .35, w / 2, h * .55, w * .72); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.45)"); g.fillStyle = v; g.fillRect(0, 0, w, h); });
const DEP = 16, DEPY = 9;   // how far the side wall of each building recedes (pixels right and up): a cheap way to suggest depth

// ---- Drawing ----
// ---- Sharp text (K.labels) ----
// Words written on the stage canvas (object names, callouts, value tags) go into a K.labels layer: real web text
// over the picture, so they stay crisp when the page is zoomed or shown on a projector, and they fade out of the
// way of the heads-up box and the question. sharp.text(c, s, x, y) is used just like c.fillText(s, x, y): it reads
// the context's font, colour, alignment, baseline and position. Text on graphs (K.chart), on offscreen pictures,
// rotated text and text with a gradient fill are still drawn with fillText. Labels are only a picture: the model never reads them.
const sharp = (() => {
  const sets = new Map();   // canvas element → its label layer
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const BASE = { top: "top", hanging: "top", middle: "middle", bottom: "bottom", ideographic: "bottom" };
  const ALIGN = { start: "left", end: "right", center: "center", right: "right" };
  // One frame of labels: a tick at the start of every animation frame (it runs just before the simulation's own
  // drawing) begins the frame; the labels are placed straight after the drawing code finishes. Labels that were
  // not drawn this frame fade out.
  // is a CSS colour dark? (its brightness, 0 to 1, below 0.4)
  const probe = document.createElement("canvas").getContext("2d"), darkSeen = new Map();
  const dark = col => { if (darkSeen.has(col)) return darkSeen.get(col); probe.fillStyle = "#000"; probe.fillStyle = col; const h = probe.fillStyle, v = h[0] === "#" ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : (h.match(/[\d.]+/g) || [255, 255, 255]).map(Number); const r = (0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2]) / 255 < 0.4; darkSeen.set(col, r); return r; };
  const finish = S => { if (!S.ended) { S.ended = true; S.lab.end(); } };
  return {
    add(cv) {
      const S = { cv, lab: K.labels(cv), ended: true, queued: false };
      const tick = () => { finish(S); S.lab.begin(); S.ended = false; requestAnimationFrame(tick); };
      requestAnimationFrame(tick); sets.set(cv.el, S); return S.lab;
    },
    text(c, s, x, y) {
      const S = sets.get(c.canvas), m = S && c.getTransform();
      if (!S || m.b || m.c || !(m.a > 0) || Math.abs(m.a - m.d) > 1e-6 || typeof c.fillStyle !== "string" || c.globalCompositeOperation !== "source-over") { c.fillText(s, x, y); return; }
      if (S.ended) { S.lab.begin(); S.ended = false; }   // drawn outside the animation loop (after a click, say)
      if (!S.queued) { S.queued = true; queueMicrotask(() => { S.queued = false; finish(S); }); }
      const d = S.cv.dpr || 1, k = m.a / d;   // k: any extra scaling the drawing code has applied
      const font = Math.abs(k - 1) < 1e-6 ? c.font : c.font.replace(/([\d.]+)px/, (_, p) => (+p * k).toFixed(1) + "px");
      // dark words (on a light box) get no dark outline; see-through text keeps its see-through look
      const a = c.globalAlpha, st = (dark(c.fillStyle) ? "text-shadow:none;" : "") + (a < 0.995 ? `opacity:${a.toFixed(2)};` : "");
      const html = st ? `<span style="${st}">${esc(s)}</span>` : esc(s);
      // a short label fades out from under the heads-up box; a long line (a heading or status line) stays put, as it was drawn before
      const avoid = c.measureText(s).width * k > 300 ? false : "fade";
      S.lab.put((m.a * x + m.e) / d, (m.d * y + m.f) / d, html, { font, color: c.fillStyle, align: ALIGN[c.textAlign] || "left", base: BASE[c.textBaseline] || "alphabetic", avoid });
    }
  };
})();
const cv = ui.canvas(), PXM = 9, EXAG = 8;    // 9 px per metre for the buildings; sideways movement drawn 8x larger
sharp.add(cv);   // stage text becomes sharp web-text labels (see "Sharp text" above)
let geo = [];
function draw() {
  const c = cv.ctx, w = cv.w, h = cv.h, gy = h - 78, sx = d => d * PXM * EXAG;
  c.drawImage(skyArt(w, gy), 0, 0, w, gy);
  const gx = sx(xg);
  c.drawImage(cityArt(w, gy), -40 + gx * .25, gy - 88, w + 80, 90);   // the far city moves a little with the ground: a hint of depth (parallax)
  // the ground, in layers, sliding with the earthquake
  c.drawImage(soilArt(w, h - gy + 3), -60 + gx, gy - 3, w + 120, h - gy + 3);
  geo = [];
  blds.forEach((b, bi) => {
    const n = b.o.n, cx = w * (0.2 + 0.3 * bi) , bw = 108, sh = H_STOREY * PXM * 1.15, base = gy - 3 - (b.o.iso ? 12 : 0), col = BCOL[bi];
    geo.push({ x0: cx - bw / 2 - 20, x1: cx + bw / 2 + 20 });
    const bx = gx + (b.o.iso ? sx(b.xb) : 0);
    c.drawImage(shadowArt(), cx - bw / 2 - 20 + gx, gy - 10, bw + 70, 22);
    // foundation / isolators
    const fd = c.createLinearGradient(0, gy - 4, 0, gy + 3); fd.addColorStop(0, "#9aa2b5"); fd.addColorStop(1, "#4f566a"); c.fillStyle = fd; c.fillRect(cx - bw / 2 - 8 + gx, gy - 4, bw + 16 + DEP * .6, 7);
    if (b.o.iso) { for (const dx of [-bw / 2 + 12, 0, bw / 2 - 12]) { c.fillStyle = "#15171d"; c.beginPath(); c.moveTo(cx + dx - 9 + gx, gy - 4); c.lineTo(cx + dx + 9 + gx, gy - 4); c.lineTo(cx + dx + 9 + bx, base); c.lineTo(cx + dx - 9 + bx, base); c.fill(); c.strokeStyle = "#8b93a8"; c.lineWidth = 1; for (let q = 1; q < 4; q++) { const f = q / 4; c.beginPath(); c.moveTo(cx + dx - 9 + gx + (bx - gx) * f, gy - 4 - 12 * f); c.lineTo(cx + dx + 9 + gx + (bx - gx) * f, gy - 4 - 12 * f); c.stroke(); } } c.fillStyle = "#8b93a8"; c.fillRect(cx - bw / 2 - 4 + bx, base - 4, bw + 8, 5); }
    // floors: positions from the bottom up. A collapsed storey is squashed flat.
    let y = base, xl = bx; const ys = [], xs = [];
    for (let j = 0; j < n; j++) { const hh = b.collapsed === j ? sh * (1 - 0.86 * b.fall) : sh; y -= hh; const xf = gx + sx(b.x[j]) + (b.collapsed >= 0 && j >= b.collapsed ? b.fall * 14 * Math.sign(b.x[b.collapsed] || 1) : 0); ys.push(y); xs.push(xf); }
    for (let j = 0; j < n; j++) {
      const yb = j ? ys[j - 1] : base, xb2 = j ? xs[j - 1] : bx, yt = ys[j], xt = xs[j], dmg = K.clamp(b.maxDrift[j] / DRIFT_FAIL, 0, 1), dead = b.collapsed === j;
      // wall panel (a sheared quadrilateral), tinted by how close the storey has come to failing
      const R = dead ? 58 : 40 + dmg * 190 | 0, Gc = dead ? 26 : 52 + (1 - dmg) * 70 | 0, B = dead ? 31 : 88 - dmg * 40 | 0;
      // the side wall, set back and in shade, drawn first so the front covers its edge
      c.fillStyle = `rgb(${R * .55 | 0},${Gc * .55 | 0},${B * .62 | 0})`; c.beginPath(); c.moveTo(cx + bw / 2 + xb2, yb); c.lineTo(cx + bw / 2 + xb2 + DEP, yb - DEPY); c.lineTo(cx + bw / 2 + xt + DEP, yt - DEPY); c.lineTo(cx + bw / 2 + xt, yt); c.fill();
      c.fillStyle = `rgb(${R},${Gc},${B})`; c.beginPath(); c.moveTo(cx - bw / 2 + xb2, yb); c.lineTo(cx + bw / 2 + xb2, yb); c.lineTo(cx + bw / 2 + xt, yt); c.lineTo(cx - bw / 2 + xt, yt); c.fill();
      c.fillStyle = "rgba(255,255,255,.07)"; c.beginPath(); c.moveTo(cx - bw / 2 + xb2, yb); c.lineTo(cx - bw / 2 + 10 + xb2, yb); c.lineTo(cx - bw / 2 + 10 + xt, yt); c.lineTo(cx - bw / 2 + xt, yt); c.fill();   // light catching the left corner
      if (!dead) { // lit windows, each with a pale frame
        for (let q = 0; q < 4; q++) { const fx = -bw / 2 + 12 + q * (bw - 24) / 3 - 8, lit = ((bi * 7 + j * 3 + q * 5) % 5) > 1; const y0 = yb - sh * .25, y1 = yb - sh * .75, s0 = xb2 + (xt - xb2) * .25, s1 = xb2 + (xt - xb2) * .75;
          c.fillStyle = "rgba(210,220,240,.35)"; c.beginPath(); c.moveTo(cx + fx - 1.5 + s0, y0 + 2); c.lineTo(cx + fx + 17.5 + s0, y0 + 2); c.lineTo(cx + fx + 17.5 + s1, y1 - 1.5); c.lineTo(cx + fx - 1.5 + s1, y1 - 1.5); c.fill();
          c.fillStyle = lit ? "rgba(255,221,150,.95)" : "rgba(20,28,50,.95)"; c.beginPath(); c.moveTo(cx + fx + s0, y0); c.lineTo(cx + fx + 16 + s0, y0); c.lineTo(cx + fx + 16 + s1, y1); c.lineTo(cx + fx + s1, y1); c.fill(); }
        // little windows on the shaded side wall
        c.fillStyle = "rgba(255,221,150,.35)"; const sm = (xb2 + xt) / 2; c.beginPath(); c.moveTo(cx + bw / 2 + sm + 5, (yb + yt) / 2 - 2); c.lineTo(cx + bw / 2 + sm + 11, (yb + yt) / 2 - 5.5); c.lineTo(cx + bw / 2 + sm + 11, (yb + yt) / 2 - 12.5); c.lineTo(cx + bw / 2 + sm + 5, (yb + yt) / 2 - 9); c.fill();
        if (b.o.brace) { c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx - bw / 2 + xb2, yb); c.lineTo(cx + bw / 2 + xt, yt); c.moveTo(cx + bw / 2 + xb2, yb); c.lineTo(cx - bw / 2 + xt, yt); c.stroke(); }
      }
      // floor slab, with its edge on the side wall too
      c.fillStyle = "#8b93a8"; c.beginPath(); c.moveTo(cx + bw / 2 + 4 + xt, yt - 2); c.lineTo(cx + bw / 2 + 4 + xt + DEP, yt - 2 - DEPY); c.lineTo(cx + bw / 2 + 4 + xt + DEP, yt + 2 - DEPY); c.lineTo(cx + bw / 2 + 4 + xt, yt + 2); c.fill();
      c.fillStyle = "#c9d2e6"; c.fillRect(cx - bw / 2 - 4 + xt, yt - 2, bw + 8, 4);
    }
    const top = ys[n - 1], xtop = xs[n - 1];
    // the flat roof, seen slightly from above
    c.fillStyle = "#aab3c8"; c.beginPath(); c.moveTo(cx - bw / 2 - 4 + xtop, top - 2); c.lineTo(cx + bw / 2 + 4 + xtop, top - 2); c.lineTo(cx + bw / 2 + 4 + xtop + DEP, top - 2 - DEPY); c.lineTo(cx - bw / 2 - 4 + xtop + DEP, top - 2 - DEPY); c.fill();
    if (b.o.tmd && b.collapsed < 0) { const dx = xtop + sx(b.xd - b.x[n - 1]) * 0.6; c.strokeStyle = "#c9d2e6"; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - 34 + xtop, top - 2); c.lineTo(cx - 34 + xtop, top - 22); c.lineTo(cx + 34 + xtop, top - 22); c.lineTo(cx + 34 + xtop, top - 2); c.stroke(); c.strokeStyle = "#8b93a8"; c.lineWidth = 1; c.beginPath(); c.moveTo(cx - 34 + xtop, top - 11); c.lineTo(cx - 9 + dx, top - 11); c.moveTo(cx + 34 + xtop, top - 11); c.lineTo(cx + 9 + dx, top - 11); c.stroke(); const mg = c.createLinearGradient(0, top - 19, 0, top - 3); mg.addColorStop(0, "#fff3a8"); mg.addColorStop(1, "#c9a92a"); c.fillStyle = mg; c.beginPath(); c.roundRect(cx - 10 + dx, top - 19, 20, 16, 3); c.fill(); }
    if (b.collapsed >= 0 && b.fall < 1) for (let k = 0; k < 6; k++) dust.push({ x: cx + (Math.random() - .5) * bw, y: ys[b.collapsed] + 10, vx: (Math.random() - .5) * 4, vy: -Math.random() * 1.5, t: 1 });
    // label
    c.textAlign = "center"; c.font = "600 12px Segoe UI,sans-serif"; c.fillStyle = col; sharp.text(c, `Building ${bi + 1}`, cx + gx * 0, h - 48);
    c.font = "11px Segoe UI,sans-serif"; c.fillStyle = b.collapsed >= 0 ? "#ff6b81" : "#c9d2e6"; sharp.text(c, b.collapsed >= 0 ? "COLLAPSED" : `${n} storeys · natural frequency ${b.f1.toFixed(2)} Hz`, cx, h - 32);
    if (bi === sel) { c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([5, 4]); c.beginPath(); c.roundRect(cx - bw / 2 - 24, h - 64, bw + 48, 42, 8); c.stroke(); c.setLineDash([]); }
  });
  dust = dust.filter(d => d.t > 0); for (const d of dust) { d.x += d.vx; d.y += d.vy; d.t -= 0.012; c.fillStyle = `rgba(190,175,160,${d.t * .35})`; c.beginPath(); c.arc(d.x, d.y, 16 * (1.4 - d.t), 0, 6.3); c.fill(); }
  c.drawImage(vignetteArt(w, h), 0, 0, w, h);
  ui.hud(mode === "hand" ? "↔ drag to shake the ground" : `t = ${t.toFixed(1)} s${mode !== "quake" ? ` · shaking at <b>${fNow.toFixed(2)} Hz</b>` : t > 20 ? " · earthquake over" : ""}<br>ground acceleration ${(agNow / G).toFixed(2)} g`);
}
K.pointer(cv.el, {
  down(p) { if (mode === "hand") { handOn = true; hand0 = p.x; handBase = hand; return; } const i = geo.findIndex(q => p.x > q.x0 && p.x < q.x1); if (i >= 0) { sel = i; S.sel.set(i); sync(); } },
  drag(p) { if (handOn) hand = handBase + (p.x - hand0) / (PXM * EXAG); }, up() { handOn = false; hand = 0; },
});
let hand0 = 0, handBase = 0;
const chT = K.chart(ui.dock, { title: "Roof sway (relative to the ground)", xLabel: "time (s)", yLabel: "displacement (cm)" });
const chR = K.chart(ui.dock, { title: "Resonance curves", xLabel: "shaking frequency (Hz)", yLabel: "roof swing per g (m)", yMin: 0, xMin: 0, xMax: 6 });
let frame = 0;
ui.run(dtf => {
  const dt = 0.002, steps = Math.round(dtf * rate / dt);
  for (let s = 0; s < steps; s++) {
    t += dt; let ag = 0; const A = S.pga.value * G;
    if (mode === "sine") { fNow = S.f.value; phase += 6.283 * fNow * dt; ag = A * Math.sin(phase) * Math.min(1, t / 1.5); }
    else if (mode === "sweep") { fNow = 0.3 * Math.pow(20, (t % 100) / 100); phase += 6.283 * fNow * dt; ag = A * Math.sin(phase); }
    else if (mode === "quake") ag = eq(t) * S.pga.value;
    if (mode === "hand") { ag = 600 * (hand - xg) - 2 * 24.5 * vg; vg += ag * dt; xg += vg * dt; }      // the ground follows your hand through a stiff spring
    else { vg += ag * dt; xg += vg * dt; vg -= vg * 1.2 * dt; xg -= xg * 1.2 * dt; }                      // integrate acceleration to get where the ground is
    agNow = ag; for (const b of blds) b.step(dt, ag);
    if (Math.round(t / dt) % 10 === 0) { hist.g.push([t, xg * 100]); blds.forEach((b, i) => { hist.r[i].push([t, b.collapsed >= 0 ? NaN : b.roof() * 100]); if (hist.r[i].length > 700) hist.r[i].shift(); }); if (hist.g.length > 700) hist.g.shift(); }
  }
}, () => {
  draw(); if (frame++ % 3) return;
  chT.draw(blds.map((b, i) => ({ pts: hist.r[i], color: BCOL[i], label: "Building " + (i + 1) })));
  chR.draw(curves.map((p, i) => ({ pts: p, color: BCOL[i], label: "Building " + (i + 1) })), mode === "hand" || mode === "quake" ? {} : { vlines: [{ x: fNow, color: K.cssVar("--text"), label: "shaking now" }] });
  const b = blds[sel]; read.set("f1", b.f1.toFixed(2) + " Hz"); read.set("T", (1 / b.f1).toFixed(2) + " s"); read.set("roof", (b.peakRoof * 100).toFixed(1) + " cm"); read.set("drift", `<span style="color:${b.collapsed >= 0 ? "var(--bad)" : "inherit"}">${(b.peakDrift() * 100).toFixed(1)} cm</span>`);
});
preset([2, 5, 10]);
ui.tip("The ground is shaking at 1.3 Hz. Which building is in trouble, and why that one?");
