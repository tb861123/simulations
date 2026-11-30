/* =====================================================================
   WEATHER, CHAOS AND THE BUTTERFLY EFFECT
   Why can't weather be forecast more than about two weeks ahead, however
   good our instruments? Because the atmosphere is CHAOTIC: two states
   that start almost the same drift apart EXPONENTIALLY, the error
   doubling every day or two. Edward Lorenz found this in 1963 with a
   tiny model of convection (three equations):
        dx/dt = σ(y − x)      dy/dt = x(ρ − z) − y      dz/dt = xy − βz
   and later built a "weather ring" of 40 stations (Lorenz 96).
   Forecasters respond with ENSEMBLES: many forecasts from slightly
   different starts. Their spread shows how much to trust the forecast.
   ===================================================================== */
const whole = f => v => Math.abs(v - Math.round(v)) < 0.01 ? f(v) : "";
// ----- Lorenz 63, stepped with Runge–Kutta (4th order)
const L63 = { s: 10, b: 8 / 3 };
function d63(v, rho) { return [L63.s * (v[1] - v[0]), v[0] * (rho - v[2]) - v[1], v[0] * v[1] - L63.b * v[2]]; }
function rk(v, f, dt) { const a = f(v), b = f(v.map((x, i) => x + dt / 2 * a[i])), c = f(v.map((x, i) => x + dt / 2 * b[i])), d = f(v.map((x, i) => x + dt * c[i])); return v.map((x, i) => x + dt / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i])); }
const dist = (a, b) => Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0));
// a random point on the attractor (spin up from a random start)
function onAttractor(r, rho = 28) { let v = [r.gauss() * 5, r.gauss() * 5, 20 + r.gauss() * 5]; for (let i = 0; i < 1500; i++) v = rk(v, q => d63(q, rho), 0.01); return v; }
// how long until two forecasts δ apart differ by more than the threshold (model time units)
function horizon63(v0, delta, thr, rho = 28, maxT = 60) { let a = v0.slice(), b = [v0[0] + delta, v0[1], v0[2]], t = 0; const dt = 0.01; while (t < maxT) { a = rk(a, q => d63(q, rho), dt); b = rk(b, q => d63(q, rho), dt); t += dt; if (dist(a, b) > thr) return t; } return maxT; }
// largest Lyapunov exponent (growth rate of tiny errors) by repeated renormalisation
function lyap63(r, rho, T = 40) { let a = onAttractor(r, rho), d0 = 1e-8, b = [a[0] + d0, a[1], a[2]], s = 0; const dt = 0.01; for (let t = 0; t < T; t += dt) { a = rk(a, q => d63(q, rho), dt); b = rk(b, q => d63(q, rho), dt); const d = dist(a, b); s += Math.log(d / d0); b = a.map((x, i) => x + (b[i] - x) * d0 / d); } return s / T; }
// ----- Lorenz 96: a ring of N stations; dX_k/dt = (X_k+1 − X_k−2) X_k−1 − X_k + F
function d96(X, F) { const N = X.length, o = new Array(N); for (let k = 0; k < N; k++) o[k] = (X[(k + 1) % N] - X[(k - 2 + N) % N]) * X[(k - 1 + N) % N] - X[k] + F; return o; }
function spin96(r, N, F) { let X = Array.from({ length: N }, () => F + r.gauss()); for (let i = 0; i < 1000; i++) X = rk(X, q => d96(q, F), 0.01); return X; }
const rms = (a, b) => Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0) / a.length);
function horizon96(r, o) { let X = spin96(r, o.N, o.F), Y = X.slice(); Y[0] += o.delta; let t = 0; const dt = 0.01; while (t < 30) { X = rk(X, q => d96(q, o.F), dt); Y = rk(Y, q => d96(q, o.F), dt); t += dt; if (rms(X, Y) > o.thr) return t * 5; } return 150; }   // days (1 time unit = 5 days)
function growth96(r, o) { let X = spin96(r, o.N, o.F), Y = X.slice(); Y[0] += 1e-6; const dt = 0.01, e0 = rms(X, Y); for (let t = 0; t < 2; t += dt) { X = rk(X, q => d96(q, o.F), dt); Y = rk(Y, q => d96(q, o.F), dt); } const e1 = rms(X, Y); return Math.log(e1 / e0) / 2; }   // per time unit

// ---------------- The page ----------------
const P = { view: "l63", mode: "two", delta: 1e-4, rho: 28, thr: 5, plane: "xz", N: 40, F: 8, ens: 100, speed: 1 };
let rnd = K.rng(Date.now() % 9973 + 31), A = null, B = null, ens = [], trailA = [], trailB = [], t = 0, sepLog = [], failedAt = null, X = null, Y = null, hov = [], err96 = [];
const ui = K.app({
  title: "Weather Chaos and the Butterfly Effect", subject: "Geography",
  blurb: "Two forecasts a butterfly-flap apart drift into completely different weather: chaos, forecast limits and ensembles",
  reset: () => set({}),
  levels: { std: "Standard (GCSE)", adv: "Advanced (A level)", specs: { std: "GCSE geography and science: weather forecasting and its limits, how small differences grow (the butterfly effect), why forecasts are given as probabilities, models and their limitations.", adv: "A level geography (weather systems, forecasting) and maths/physics (non-linear systems, exponential growth of errors, Lyapunov exponents, ensembles and probabilistic forecasts)." } },
  missions: [
    { title: "The butterfly effect", q: "Two forecasts start 0.0001 apart (too small to see). Watch them go round the butterfly-shaped attractor. When do they split?", hint: "They stay together for a while, then suddenly go different ways: a tiny difference has grown exponentially. After that the two 'forecasts' are as different as two random days.", setup() { set({ mode: "two", delta: 1e-4 }); } },
    { title: "Better data, longer forecast?", q: "Make the starting difference 1000 times smaller. How much longer does the forecast stay good?", hint: "Only a few more time units: each 10× improvement adds the same small amount (ln 10 ÷ 0.906 ≈ 2.5 units). Perfect forecasts would need perfect data everywhere.", setup() { set({ mode: "two", delta: 1e-7 }); } },
    { title: "An ensemble", q: "Start 100 forecasts in a tiny blob. What happens to the blob? Is there anything you can still predict?", hint: "The blob stretches and smears over the whole attractor: individual forecasts become useless, but you can still say which states are likely (the attractor's shape: the climate). Weather services run about 50 forecasts like this every day.", setup() { set({ mode: "ens" }); } },
    { title: "When does chaos start?", q: "Lower the heating ρ below 24. What happens to the two forecasts now?", hint: "Below about 24 the convection settles into a steady pattern and differences shrink: predictable. Above about 24.7, chaos (in between, either can happen, depending on where you start). Weather is in the chaotic regime.", setup() { set({ mode: "two", rho: 20 }); } },
    { title: "The weather ring", q: "Switch to the 40-station weather ring. Disturb one station a tiny amount. How does the error spread?", hint: "The error grows and spreads around the ring (with the 'wind'), until every station is wrong. With 1 time unit = 5 days, the error doubles in about 2 days, like the real atmosphere.", setup() { set({ view: "l96" }); } },
    { lvl: "adv", title: "Measuring the growth rate", q: "Look at the separation on the log graph. Does it follow a straight line? What is its gradient?", hint: "A straight line on a log scale means exponential growth: ln(separation) rises at about 0.906 per unit time (the Lyapunov exponent), so the error doubles every 0.77 time units.", setup() { set({ mode: "two", delta: 1e-8 }); } },
    { lvl: "adv", title: "More forcing, faster chaos", q: "In the weather ring, increase the forcing F from 4 to 16. How does the forecast horizon change?", hint: "Stronger forcing (more heating) makes the 'weather' more turbulent: errors grow faster and forecasts fail sooner. At small F the ring is steady and predictable.", setup() { set({ view: "l96", F: 16 }); } }
  ],
  batch: [
    { title: "Forecast horizon and starting error (Lorenz 63)", question: "How long does a forecast stay within the threshold, for different starting errors?", how: "Random starting points on the attractor; failure when the separation exceeds 5; ρ = 28.", xLabel: "log₁₀(starting difference)", yLabel: "forecast length (time units)", xs: [-1, -2, -3, -4, -5, -6, -7, -8], reps: 15, yMin: 0, theory: lg => Math.log(5 / 10 ** lg) / 0.906, theoryLabel: "ln(threshold ÷ δ) ÷ 0.906", run: (lg, r) => horizon63(onAttractor(r), 10 ** lg, 5), note: "A straight line: each 10× better start adds only about 2.5 time units. Forecasts from some starting points last longer than others (the scatter)." },
    { title: "How long does one forecast last?", question: "From random starting points, what forecast lengths do we get with δ = 10⁻⁶?", how: "Lorenz 63, threshold 5.", yLabel: "forecast length (time units)", reps: 200, bins: 24, theory: Math.log(5 / 1e-6) / 0.906, theoryLabel: "average growth", run: (x, r) => horizon63(onAttractor(r), 1e-6, 5), note: "A wide spread: some weather patterns are more predictable than others. Ensembles tell forecasters which kind of day they face." },
    { title: "When does chaos switch on?", question: "How fast do tiny errors grow, for different heating ρ?", how: "Largest Lyapunov exponent measured over 40 time units.", xLabel: "heating ρ", yLabel: "error growth rate λ (per time unit)", xs: [15, 20, 24, 26, 28, 32, 40], reps: 3, theory: rho => rho < 24.06 ? 0 : NaN, theoryLabel: "λ ≤ 0 below 24.06", run: (rho, r) => lyap63(r, rho), note: "Below ρ ≈ 24.06 errors shrink (λ < 0): steady, predictable convection. Above 24.74 the steady pattern is unstable and λ > 0: chaos. In between (e.g. ρ = 24) both exist side by side: these runs start on the chaotic attractor, so they stay chaotic, while a start near the steady state would settle down. At ρ = 28, λ ≈ 0.9." },
    { title: "Weather ring: forcing and growth rate", question: "How fast do errors grow in the 40-station ring, for different forcing F?", how: "Error growth rate over 2 time units from a 10⁻⁶ disturbance.", xLabel: "forcing F", yLabel: "growth rate (per time unit)", xs: [4, 6, 8, 10, 12, 16], reps: 4, run: (F, r) => growth96(r, { N: 40, F }), note: "More forcing, more turbulence, faster error growth. At F = 8 errors double in about 0.4 time units: about 2 days if 1 unit is 5 days." },
    { title: "Weather ring: forecast length", question: "With 1 time unit = 5 days, how long does a forecast last, for different sizes of starting error?", how: "F = 8, 40 stations; one station disturbed; failure when the RMS error exceeds 1.", xLabel: "log₁₀(starting error)", yLabel: "forecast length (days)", xs: [-1, -2, -3, -4, -5, -6], reps: 8, yMin: 0, note: "Each 10× better start adds only about 6–7 days (ln 10 ÷ λ ≈ 1.4 time units at F = 8). In the real atmosphere small-scale errors grow much faster than large-scale ones, so better observations buy even less, and useful detailed forecasts stop at about two weeks.", run: (lg, r) => horizon96(r, { N: 40, F: 8, delta: 10 ** lg, thr: 1 }) }
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "GCSE", text: "Weather forecasts use computer models of the atmosphere started from observations (weather stations, satellites, balloons)." },
      { lvl: "std", tag: "GCSE", text: "The butterfly effect: tiny differences in the starting state grow until forecasts are completely different. So detailed forecasts are only useful for about a week or two." },
      { lvl: "std", tag: "GCSE", text: "Forecasters run many forecasts from slightly different starts (an ensemble) and give probabilities (e.g. 70% chance of rain)." },
      { lvl: "adv", tag: "A level", text: "Chaotic systems are deterministic but sensitive to initial conditions: errors grow exponentially, δ(t) ≈ δ₀ e^(λt) (λ: the Lyapunov exponent)." },
      { lvl: "adv", tag: "A level", text: "Forecast horizon ≈ (1/λ) ln(tolerance ÷ starting error): improving observations gives only logarithmic gains." },
      { lvl: "adv", tag: "A level", text: "Climate (the statistics of weather, the shape of the attractor) can be predicted even when individual weather cannot." }
    ],
    questions: [
      { lvl: "std", marks: 3, q: "Explain why weather forecasts become less accurate further into the future.", ans: "<ul><li>the starting conditions can never be measured perfectly</li><li>small errors grow over time (the butterfly effect)</li><li>eventually the forecast is no better than a guess, so ensembles and probabilities are used</li></ul>" },
      { lvl: "adv", marks: 3, q: "An error grows as e^(0.906 t). How long does it take to grow from 10⁻⁶ to 5? How much longer if the starting error is 10⁻⁹?", ans: "<ul><li>t = ln(5 ÷ 10⁻⁶) ÷ 0.906 = 17.0 time units</li><li>t = ln(5 ÷ 10⁻⁹) ÷ 0.906 = 24.6</li><li>only 7.6 more units for a 1000× better start</li></ul>" },
      { lvl: "std", marks: 2, q: "A forecast says '70% chance of rain tomorrow'. Explain how forecasters arrive at a figure like this.", ans: "<ul><li>they run an ensemble: many forecasts from slightly different starting conditions</li><li>70% of the forecasts give rain at that place</li></ul>" },
      { lvl: "std", marks: 2, q: "Suggest why a forecast for 3 days ahead is usually more reliable than one for 10 days ahead.", ans: "<ul><li>errors in the starting measurements are still small after 3 days</li><li>by 10 days they have grown (the butterfly effect), so the ensemble forecasts have spread apart</li></ul>" },
      { lvl: "std", marks: 2, q: "Scientists can predict that summers in 2080 will be warmer on average, but not the weather on a particular day next month. Explain why both statements are true.", ans: "<ul><li>individual weather is chaotic: small errors grow, so day-to-day detail cannot be forecast more than about two weeks ahead</li><li>climate is the average / statistics of weather, set by the energy balance (e.g. greenhouse gases), which can be predicted</li></ul>" },
      { lvl: "std", marks: 2, q: "Give two ways of making weather forecasts more accurate.", ans: "<ul><li>more / better observations (satellites, weather stations, balloons, ocean buoys) so the starting error is smaller</li><li>faster computers with finer grids / better models; larger ensembles</li></ul>" },
      { lvl: "adv", marks: 2, q: "The error in a forecast doubles every 2 days. A starting error of 0.1 °C is too big to matter until it reaches 3 °C. Estimate how long the forecast is useful.", ans: "<ul><li>3 ÷ 0.1 = 30, so about log₂ 30 ≈ 4.9 doublings</li><li>4.9 × 2 days ≈ 10 days</li></ul>" },
      { lvl: "adv", marks: 3, q: "Explain what is meant by saying the Lorenz equations are deterministic but unpredictable.", ans: "<ul><li>deterministic: the same starting state always gives exactly the same future (no randomness in the equations)</li><li>but they are sensitive to initial conditions: any tiny difference grows exponentially (positive Lyapunov exponent)</li><li>since the start can never be known exactly, the long-term future cannot be predicted</li></ul>" }
    ]
  },
  notes: `<h3>The model</h3>
<ul><li><b>Lorenz 63:</b> dx/dt = σ(y − x), dy/dt = x(ρ − z) − y, dz/dt = xy − βz, with σ = 10, β = 8/3 and ρ = 28 (chaotic above about 24.74). Stepped with Runge–Kutta (4th order), Δt = 0.01. Error growth rate at ρ = 28: λ ≈ 0.906.</li>
<li><b>Lorenz 96:</b> a ring of N stations, dXₖ/dt = (Xₖ₊₁ − Xₖ₋₂)Xₖ₋₁ − Xₖ + F (advection, friction, forcing). One time unit is taken as 5 days (Lorenz and Emanuel 1998), which makes the error-doubling time at F = 8 about 2 days, as in the real atmosphere.</li>
<li>A forecast "fails" when the separation (or RMS error) exceeds the chosen threshold.</li></ul>
<h3>Left out</h3>
<ul><li>Real weather models have millions of variables, model errors as well as starting errors, and data assimilation; these toy models show only the mathematics of chaos.</li></ul>
<p>The earlier version of this simulation, with its worksheets, is kept in <a href="original/weather-chaos.html">original/weather-chaos.html</a>.</p>`
});

// ---------------- Controls ----------------
const ctl = {};
let g = ui.group("Model");
ctl.view = K.seg(g, { value: "l63", options: [["l63", "🦋 Lorenz 63: convection"], ["l96", "🌐 Lorenz 96: weather ring"]], on: v => { P.view = v; restart(); } });
ctl.mode = K.seg(g, { value: "two", options: [["two", "two forecasts"], ["ens", "ensemble"]], on: v => { P.mode = v; restart(); } });
ctl.delta = K.slider(g, { label: "Starting difference δ (log₁₀)", min: -10, max: -1, step: 0.5, value: -4, fmt: v => "10^" + v, on: v => { P.delta = 10 ** v; restart(); } });
ctl.thr = K.slider(g, { label: "Forecast fails when they differ by", min: 0.5, max: 20, step: 0.5, value: 5, on: v => P.thr = v });
ctl.speed = K.slider(g, { label: "Speed", min: 0.2, max: 5, step: 0.1, value: 1, fmt: v => v + "×", on: v => P.speed = v });
ui.headerSpeed(ctl.speed);   // playback speed lives in the header, beside Pause and Reset
g = ui.group("Lorenz 63");
ctl.rho = K.slider(g, { label: "Heating ρ", min: 10, max: 40, step: 0.5, value: 28, on: v => { P.rho = v; restart(); } });
ctl.plane = K.seg(g, { label: "View", value: "xz", options: [["xz", "x–z"], ["xy", "x–y"], ["yz", "y–z"]], on: v => P.plane = v });
ctl.ens = K.slider(g, { label: "Ensemble size", min: 10, max: 300, step: 10, value: 100, on: v => { P.ens = v; restart(); } });
g = ui.group("Lorenz 96");
ctl.N = K.slider(g, { label: "Stations", min: 20, max: 60, step: 2, value: 40, on: v => { P.N = v; restart(); } });
ctl.F = K.slider(g, { label: "Forcing F", min: 2, max: 16, step: 0.5, value: 8, on: v => { P.F = v; restart(); } });
K.btn(K.row(g), "↺ Start again", () => restart(), "primary");
const read = K.readout(ui.group("Readings"), [["t", "time"], ["sep", "separation"], ["fail", "forecast failed at"], ["pred", "expected (e^λt)"]]);
function set(o) { Object.assign(P, { view: "l63", mode: "two", delta: 1e-4, rho: 28, thr: 5, plane: "xz", N: 40, F: 8, ens: 100 }, o); ctl.view.set(P.view); ctl.mode.set(P.mode); ctl.delta.set(Math.log10(P.delta)); for (const k of ["rho", "thr", "ens", "N", "F"]) ctl[k].set(P[k]); ctl.plane.set(P.plane); restart(); }
function restart() {
  t = 0; sepLog = []; failedAt = null; trailA = []; trailB = []; hov = []; err96 = [];
  if (P.view === "l63") { A = onAttractor(rnd, P.rho); B = [A[0] + P.delta, A[1], A[2]]; ens = P.mode === "ens" ? Array.from({ length: P.ens }, () => [A[0] + P.delta * 1e3 * rnd.gauss(), A[1] + P.delta * 1e3 * rnd.gauss(), A[2] + P.delta * 1e3 * rnd.gauss()]) : []; }
  else { X = spin96(rnd, P.N, P.F); Y = X.slice(); Y[0] += P.delta; ens = P.mode === "ens" ? Array.from({ length: Math.min(30, P.ens) }, () => X.map(v => v + P.delta * rnd.gauss())) : []; }
}
function step(dt) {
  const n = Math.max(1, Math.round(dt * P.speed / 0.01 * 0.6)), h = 0.01;
  for (let i = 0; i < n; i++) {
    t += h;
    if (P.view === "l63") { A = rk(A, q => d63(q, P.rho), h); B = rk(B, q => d63(q, P.rho), h); for (let k = 0; k < ens.length; k++) ens[k] = rk(ens[k], q => d63(q, P.rho), h); const s = dist(A, B); if (i % 3 === 0) sepLog.push([t, Math.log10(Math.max(1e-12, s))]); if (failedAt == null && s > P.thr) failedAt = t; trailA.push(A.slice()); trailB.push(B.slice()); if (trailA.length > 1500) { trailA.shift(); trailB.shift(); } }
    else { X = rk(X, q => d96(q, P.F), h); Y = rk(Y, q => d96(q, P.F), h); for (let k = 0; k < ens.length; k++) ens[k] = rk(ens[k], q => d96(q, P.F), h); const e = rms(X, Y); if (i % 3 === 0) err96.push([t * 5, Math.log10(Math.max(1e-12, e))]); if (failedAt == null && e > 1) failedAt = t; if (i % 5 === 0) { hov.push(X.map((v, k) => Y[k] - v)); if (hov.length > 400) hov.shift(); } }
  }
}

// ---------------- Drawing ----------------
const cv = ui.canvas(() => { });
const chA = K.chart(ui.dock, {}), chB = K.chart(ui.dock, {});
// Sharp text labels (K.labels): words written on the stage canvas become real web text in a layer over it, so they stay
// crisp when the page is zoomed or projected. TX() hands them to that layer at the same place (allowing for any
// translate or scale the canvas has at that moment), with the same colour, font, alignment and baseline. Words painted
// into hidden "baked" pictures (and any rotated words) are still painted with fillText. Each label is keyed by its words
// with the numbers taken out, so a label keeps its place (and fades in and out properly) while its numbers change.
// Headings along the top edge stay put under the heads-up box (as before); other labels fade out under it.
const lab = K.labels(cv), escH = t => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
let labSeen = {}; { const b0 = lab.begin; lab.begin = () => { labSeen = {}; return b0(); }; }
const labKey = t => { const k = String(t).replace(/[-−+]?[0-9][0-9.,]*/g, "#"); labSeen[k] = (labSeen[k] || 0) + 1; return k + "|" + labSeen[k]; };
const TX = (c, s, x, y, col = "#aab6cc", al = "left", f = "12px") => {
  if (c === cv.ctx) { const m = c.getTransform(), d = cv.dpr; if (!m.b && !m.c) { const sy = (m.d * y + m.f) / d; lab.put((m.a * x + m.e) / d, sy, escH(s), { key: labKey(s), color: col, align: al, base: c.textBaseline, avoid: sy < 44 ? false : "fade", font: f + " Segoe UI,sans-serif" }); return; } }
  c.fillStyle = col; c.font = f + " Segoe UI,sans-serif"; c.textAlign = al; c.fillText(s, x, y);
};
// ---------------- Artwork (look only: none of this changes the model) ----------------
// A stormy evening sky and a globe seen from above the North Pole are painted ONCE per size
// with K.fx.sprite, then copied each frame. Trails and glowing dots use the shared K.fx helpers.
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
let skyT = 0;
function skyArt(w, h) {
  return K.fx.sprite("wc-sky|" + w + "|" + h, w, h, g => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#060a16"); gr.addColorStop(0.6, "#0b1428"); gr.addColorStop(1, "#141c2e"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // a faint lightning-lit glow low on the horizon
    const hz = g.createRadialGradient(w * 0.3, h * 1.05, 10, w * 0.3, h * 1.05, h * 0.7); hz.addColorStop(0, "rgba(120,110,200,0.18)"); hz.addColorStop(1, "rgba(120,110,200,0)"); g.fillStyle = hz; g.fillRect(0, 0, w, h);
  });
}
// one wide band of soft storm clouds; two copies drift at different speeds for a sense of depth
function cloudBand(w, h, L) {
  return K.fx.sprite("wc-cloud|" + w + "|" + h + "|" + L, w, h * 0.45, (g, W, H) => {
    for (let k = 0; k < 18; k++) { const x = hash(k * 3 + L) * W, y = H * (0.35 + 0.4 * hash(k * 7 + L)), r = H * (0.3 + 0.3 * hash(k * 5 + L)), a = L ? 0.06 : 0.045;
      for (const dx of [0, -W, W]) { const cg = g.createRadialGradient(x + dx, y - r * 0.3, 1, x + dx, y, r); cg.addColorStop(0, `rgba(150,165,200,${a})`); cg.addColorStop(1, "rgba(150,165,200,0)"); g.fillStyle = cg; g.beginPath(); g.arc(x + dx, y, r, 0, 6.3); g.fill(); } }
  });
}
function globeArt(R) {
  return K.fx.sprite("wc-globe|" + Math.round(R), 2 * R + 40, 2 * R + 40, g => {
    const c0 = R + 20, at = g.createRadialGradient(c0, c0, R * 0.95, c0, c0, R + 18); at.addColorStop(0, "rgba(110,170,255,0.35)"); at.addColorStop(1, "rgba(110,170,255,0)"); g.fillStyle = at; g.beginPath(); g.arc(c0, c0, R + 20, 0, 6.3); g.fill();
    const oc = g.createRadialGradient(c0 - R * 0.3, c0 - R * 0.3, R * 0.1, c0, c0, R); oc.addColorStop(0, "#2a5f96"); oc.addColorStop(1, "#0b2240"); g.fillStyle = oc; g.beginPath(); g.arc(c0, c0, R, 0, 6.3); g.fill();
    g.save(); g.beginPath(); g.arc(c0, c0, R, 0, 6.3); g.clip();
    // made-up land blobs and the polar ice cap: this is the view from above the North Pole
    for (let k = 0; k < 14; k++) { const a = hash(k) * 6.28, d = R * (0.45 + 0.45 * hash(k + 4)), r = R * (0.08 + 0.12 * hash(k + 8)); g.fillStyle = "rgba(70,110,60,0.75)"; g.beginPath(); g.ellipse(c0 + d * Math.cos(a), c0 + d * Math.sin(a), r * 1.6, r, a, 0, 6.3); g.fill(); }
    const ice = g.createRadialGradient(c0, c0, 0, c0, c0, R * 0.32); ice.addColorStop(0, "rgba(240,248,255,0.9)"); ice.addColorStop(1, "rgba(240,248,255,0)"); g.fillStyle = ice; g.fillRect(0, 0, 2 * c0, 2 * c0);
    g.strokeStyle = "rgba(255,255,255,0.08)"; for (const f of [0.33, 0.66]) { g.beginPath(); g.arc(c0, c0, R * f, 0, 6.3); g.stroke(); }
    const sh = g.createRadialGradient(c0 - R * 0.35, c0 - R * 0.35, R * 0.2, c0, c0, R * 1.05); sh.addColorStop(0, "rgba(255,255,255,0.08)"); sh.addColorStop(1, "rgba(0,0,0,0.55)"); g.fillStyle = sh; g.fillRect(0, 0, 2 * c0, 2 * c0);
    g.restore();
  });
}
function panel(c, x, y, w, h) { c.fillStyle = "rgba(6,10,22,0.62)"; c.beginPath(); c.roundRect(x, y, w, h, 10); c.fill(); c.strokeStyle = "rgba(255,255,255,0.08)"; c.stroke(); }
function draw() {
  const c = cv.ctx, w = cv.w, h = cv.h; if (ui.playing) skyT += 1 / 60; lab.begin();
  c.drawImage(skyArt(w, h), 0, 0, w, h);
  for (const [L, sp, y] of [[0, 4, h * 0.02], [1, 10, h * 0.5]]) { const b = cloudBand(w, h, L), off = (skyT * sp) % w; c.drawImage(b, off, y, w, h * 0.45); c.drawImage(b, off - w, y, w, h * 0.45); }
  if (P.view === "l63") {
    const pi = { xz: [0, 2], xy: [0, 1], yz: [1, 2] }[P.plane], rng = { 0: [-25, 25], 1: [-30, 30], 2: [0, 55] }, X0 = v => 30 + (v[pi[0]] - rng[pi[0]][0]) / (rng[pi[0]][1] - rng[pi[0]][0]) * (w * 0.62), Y0 = v => h - 30 - (v[pi[1]] - rng[pi[1]][0]) / (rng[pi[1]][1] - rng[pi[1]][0]) * (h - 60);
    // each forecast leaves a glowing trail that fades towards its older end
    for (const [tr, col] of [[trailA, "#5ad1ff"], [trailB, "#ff8a70"]]) K.fx.fadePath(c, tr.map(v => [X0(v), Y0(v)]), col, { width: 2, from: 0.04, to: 0.85, parts: 16, glow: true });
    const eg = K.fx.glow("#ffd166", 2); for (const v of ens) K.fx.stamp(c, eg, X0(v), Y0(v), 0.85);
    for (const [v, col] of [[A, "#5ad1ff"], [B, "#ff8a70"]]) K.fx.stamp(c, K.fx.glow(col, 5.5), X0(v), Y0(v));
    panel(c, w * 0.68 - 14, 84, Math.min(300, w * 0.31), ens.length ? 160 : 136);
    let y = 110; const tx = w * 0.68, L = (s, col = "#cfd8ea", f = "13px") => { TX(c, s, tx, y, col, "left", f); y += 24; };
    L(`ρ = ${P.rho}${P.rho < 24.74 ? " (steady, not chaotic)" : " (chaotic)"}`, "#eef2f8", "600 14px"); L("blue: forecast 1 · orange: forecast 2", "#aab6cc", "12px"); L(`(started ${P.delta.toExponential(0)} apart)`, "#aab6cc", "12px");
    L(`separation now ${dist(A, B).toExponential(2)}`, "#ffd166"); L(failedAt != null ? `forecast failed at t = ${failedAt.toFixed(2)}` : "forecasts still agree", failedAt != null ? "#ff6b81" : "#7ee787", "600 13px");
    if (ens.length) { const sp = Math.sqrt(ens.reduce((s, v) => s + dist(v, A) ** 2, 0) / ens.length); L(`ensemble spread ${sp.toFixed(2)}`, "#ffd166"); }
  } else {
    const cx = w * 0.25, cy = h * 0.5, R = Math.min(w * 0.18, h * 0.3), N = X.length;
    c.drawImage(globeArt(R), cx - R - 20, cy - R - 20);
    c.strokeStyle = "rgba(255,255,255,.2)"; c.beginPath(); c.arc(cx, cy, R, 0, 6.3); c.stroke();
    const ring = (V, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let k = 0; k <= N; k++) { const a = k / N * 6.283 - Math.PI / 2, rr = R + V[k % N] * 6; k ? c.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)) : c.moveTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); } c.stroke(); c.lineWidth = 1; };
    for (const e of ens) ring(e, "rgba(255,209,102,.25)", 1); ring(X, "#5ad1ff", 2); ring(Y, "#ff8a70", 1.5);
    TX(c, `${N} stations · F = ${P.F} · day ${(t * 5).toFixed(1)}`, cx, cy + 4, "#eef2f8", "center", "600 12.5px");
    // Hovmöller diagram of the error: station across, time down
    const hx = w * 0.52, hw = w * 0.44, hh = h - 80, rows = hov.slice(-200); panel(c, hx - 8, 88, hw + 16, hh - 72 + 32); TX(c, "error at each station (across) over time (down): red +, blue −", hx, 104, "#cfd8ea", "left", "11.5px");
    rows.forEach((rw, j) => { for (let k = 0; k < N; k++) { const e = Math.max(-1, Math.min(1, rw[k] / 2)); c.fillStyle = e > 0 ? `rgba(255,107,129,${Math.min(1, Math.abs(e) + (Math.abs(rw[k]) > 1e-4 ? 0.1 : 0))})` : `rgba(90,140,255,${Math.min(1, Math.abs(e) + (Math.abs(rw[k]) > 1e-4 ? 0.1 : 0))})`; c.fillRect(hx + k * hw / N, 112 + j * (hh - 72) / 200, hw / N + 0.5, (hh - 72) / 200 + 0.5); } });
  }
  K.fx.vignette(c, w, h, 0.4); lab.end();
}

// ---------------- Charts and readings ----------------
function charts() {
  if (P.view === "l63") {
    chA.opts.title = "Separation (log scale)"; chA.opts.xLabel = "time"; chA.opts.yLabel = "log₁₀(separation)";
    chA.draw([{ pts: sepLog, color: "#ffd166", label: "measured" }, { pts: [[0, Math.log10(P.delta)], [Math.max(10, t), Math.log10(P.delta) + 0.906 * Math.max(10, t) / Math.LN10]], color: "#56607a", dash: [5, 4], label: "e^(0.906t)" }], { yMin: Math.log10(P.delta) - 1, yMax: 2, hlines: [{ y: Math.log10(P.thr), label: "fails", color: "#ff6b81" }] });
    const xs = trailA.slice(-600).map((v, i) => [t - (Math.min(600, trailA.length) - i) * 0.01, v[0]]), xs2 = trailB.slice(-600).map((v, i) => [t - (Math.min(600, trailB.length) - i) * 0.01, v[0]]);
    chB.opts.title = "x against time"; chB.opts.xLabel = "time"; chB.opts.yLabel = "x"; chB.draw([{ pts: xs, color: "#5ad1ff", label: "forecast 1" }, { pts: xs2, color: "#ff8a70", label: "forecast 2" }], {});
    read.set("t", t.toFixed(2)); read.set("sep", dist(A, B).toExponential(2)); read.set("fail", failedAt != null ? failedAt.toFixed(2) : "–"); read.set("pred", `fails at about ${(Math.log(P.thr / P.delta) / 0.906).toFixed(1)}`);
  } else {
    chA.opts.title = "RMS error over the ring (log scale)"; chA.opts.xLabel = "days (1 unit = 5 days)"; chA.opts.yLabel = "log₁₀(error)"; chA.draw([{ pts: err96, color: "#ffd166", label: "error" }], { hlines: [{ y: 0, label: "forecast useless", color: "#ff6b81" }] });
    chB.opts.title = "Every station now"; chB.opts.xLabel = "station"; chB.opts.yLabel = "value"; chB.draw([{ pts: X.map((v, k) => [k + 1, v]), color: "#5ad1ff", label: "truth" }, { pts: Y.map((v, k) => [k + 1, v]), color: "#ff8a70", label: "forecast" }], {});
    read.set("t", (t * 5).toFixed(1) + " days"); read.set("sep", rms(X, Y).toExponential(2)); read.set("fail", failedAt != null ? (failedAt * 5).toFixed(1) + " days" : "–"); read.set("pred", "error doubles about every 2 days");
  }
  ui.hud(P.view === "l63" ? "Tiny differences grow exponentially: the butterfly effect" : "One disturbed station: the error spreads round the ring");
}
let frame = 0;
ui.run(dt => { if (dt > 0) step(dt); }, () => { draw(); if (frame++ % 6 === 0) charts(); });
set({});
ui.tip("Two forecasts start a butterfly-flap apart. Watch when they split.", 6000);
