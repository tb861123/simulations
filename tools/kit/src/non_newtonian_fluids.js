/* =====================================================================
   NON-NEWTONIAN FLUIDS
   A fluid's VISCOSITY (η, "thickness") says how hard it is to make it flow.
   Shear a layer of fluid between two plates: move the top plate and the
   fluid in between is sheared.
       shear rate     γ̇ = plate speed ÷ gap         (s⁻¹: how fast it is being stirred)
       shear stress   τ = force on the plate ÷ area (Pa: how hard you are pushing)
       viscosity      η = τ ÷ γ̇                     (Pa s)
   NEWTONIAN fluids (water, honey, oil) have the same η however fast you
   stir: τ ∝ γ̇, a straight line through the origin.
   NON-NEWTONIAN fluids do not:
     SHEAR-THINNING (paint, ketchup, blood, shampoo): η falls as you stir
       faster. Long molecules or clumps line up with the flow and slide
       past each other. Power law  τ = K γ̇ⁿ  with n < 1.
     YIELD STRESS (ketchup, toothpaste, mayonnaise): a soft solid that
       does not flow at all until τ is bigger than the yield stress τ_y.
       Herschel–Bulkley:  τ = τ_y + K γ̇ⁿ.
     SHEAR-THICKENING (cornflour and water, "oobleck"): η rises as you
       push harder. At rest a thin film of water keeps the grains apart
       and they slide easily; push hard and fast and the grains are forced
       into contact, friction locks them into chains and the whole mass
       JAMS: for a moment it behaves like a solid.
   Oobleck here uses the Wyart–Cates model (2014): the fraction f of grain
   contacts that are frictional grows with stress, f = 1 − e^(−τ/τ*), and
   the packing fraction at which the grains jam falls from φ₀ = 0.64
   (lubricated) to φ_m = 0.575 (frictional):
       η = η_water × (1 − φ/φ_J)⁻²,   φ_J = φ₀(1 − f) + φ_m f.
   If φ > φ_m, a big enough stress jams it completely: it stops flowing.
   ===================================================================== */
const g = 9.81;
// ---------------- The fluids ----------------
// kind "newt": τ = ηγ̇ · kind "hb": τ = τy + Kγ̇ⁿ (Herschel–Bulkley; τy = 0 and n = 1 is Newtonian) · kind "oob": cornflour and water (Wyart–Cates)
const FLUIDS = {
  water: { name: "water", rho: 1000, kind: "newt", eta: 0.001, col: "#3d7fd6", tag: "Newtonian" },
  honey: { name: "honey", rho: 1420, kind: "newt", eta: 8, col: "#d99a1e", tag: "Newtonian, very viscous" },
  oobleck: { name: "oobleck (cornflour + water)", rho: 1250, kind: "oob", col: "#e9e4d4", tag: "shear-thickening" },
  ketchup: { name: "ketchup", rho: 1100, kind: "hb", ty: 15, K: 6, n: 0.3, col: "#b8261c", tag: "shear-thinning, with a yield stress" },
  paint: { name: "emulsion paint", rho: 1300, kind: "hb", ty: 0, K: 3, n: 0.45, col: "#7fb3a0", tag: "shear-thinning" },
  toothpaste: { name: "toothpaste", rho: 1300, kind: "hb", ty: 120, K: 30, n: 0.35, col: "#d8eef6", tag: "yield stress (a soft solid)" },
  custom: { name: "your own fluid", rho: 1200, kind: "hb", ty: 0, K: 1, n: 1, col: "#b48cff", tag: "τ = τy + Kγ̇ⁿ" }
};
const ETA_S = 0.001, PHI0 = 0.64, PHIM = 0.575, TSTAR = 6;   // water's viscosity; jamming fractions without and with friction; onset stress τ* (Pa)
const TCAP = 1e6;   // a jammed solid can push back with up to about 1 MPa before it cracks (impacts on real cornflour reach MPa)
// cornflour % by mass → effective packing fraction φ (starch grains are 1.6 times as dense as water; they swell and are porous, so φ is scaled ×1.386)
const phiOf = p => { const v = (p / 1.6) / (p / 1.6 + (100 - p)); return v * 1.386; };
function oobRate(tau, phi) { const f = 1 - Math.exp(-tau / TSTAR), pj = PHI0 * (1 - f) + PHIM * f; if (phi >= pj) return 0; return tau * Math.pow(1 - phi / pj, 2) / ETA_S; }
// Oobleck's flow curve, worked out once for each cornflour %: shear rate at 500 stresses from 0.001 Pa to 1 MPa
const NT = 500, LT0 = -3, LT1 = 6; let oobCache = { p: -1 };
function oobTable(p) {
  if (oobCache.p === p) return oobCache;
  const phi = phiOf(p), tau = [], rate = []; let gmax = 0, imax = 0;
  for (let i = 0; i < NT; i++) { const t = 10 ** (LT0 + (LT1 - LT0) * i / (NT - 1)); tau.push(t); const r = oobRate(t, phi); rate.push(r); if (r > gmax) { gmax = r; imax = i; } }
  const jams = phi > PHIM;   // only above φ_m can friction jam it solid
  oobCache = { p, phi, tau, rate, gmax: jams ? gmax : Infinity, imax: jams ? imax : NT - 1, jams, paste: phi >= PHI0, tauJam: jams ? -TSTAR * Math.log(1 - Math.min(0.999999, (PHI0 - phi) / (PHI0 - PHIM))) : Infinity };
  return oobCache;
}
// The stress needed to shear the fluid at rate gd (s⁻¹). jam: the grains have locked: it acts as a solid.
function stressAt(F, gd, p) {
  gd = Math.abs(gd);
  if (F.kind === "newt") return { tau: F.eta * gd, jam: false };
  if (F.kind === "hb") return { tau: gd > 0 ? F.ty + F.K * Math.pow(gd, F.n) : F.ty, jam: false };
  const T = oobTable(p);
  if (T.paste) return { tau: TCAP, jam: true };
  if (gd === 0) return { tau: 0, jam: false };
  if (gd > T.gmax) return { tau: TCAP, jam: true };            // faster than it can ever flow: jammed
  const top = T.imax;
  if (gd >= T.rate[top]) { const eta = T.tau[top] / T.rate[top]; return { tau: eta * gd, jam: false }; }
  if (gd <= T.rate[0]) return { tau: T.tau[0] * gd / T.rate[0], jam: false };
  let lo = 0, hi = top;   // the first (lowest) stress that gives this rate: stirring speeds it up from rest
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T.rate[m] >= gd) hi = m; else lo = m; }
  const u = (Math.log(gd) - Math.log(T.rate[lo])) / (Math.log(T.rate[hi]) - Math.log(T.rate[lo]));
  return { tau: Math.exp(Math.log(T.tau[lo]) + u * (Math.log(T.tau[hi]) - Math.log(T.tau[lo]))), jam: false };
}
// The shear rate a given stress produces (0 = it does not flow)
function rateAt(F, tau, p) {
  if (F.kind === "newt") return tau / F.eta;
  if (F.kind === "hb") return tau > F.ty ? Math.pow((tau - F.ty) / F.K, 1 / F.n) : 0;
  return oobRate(tau, oobTable(p).phi);
}
const etaAt = (F, gd, p) => { const s = stressAt(F, gd, p); return s.jam ? Infinity : s.tau / gd; };
/* A body pushed through the fluid (a ball, a foot). Its speed v sets a shear rate v ÷ L (L = its size);
   the fluid pushes back with  G × τ(v/L)  (G: an area; for a ball G = 6πr², which gives Stokes' law F = 6πηrv
   for a Newtonian fluid) plus the inertial drag ½ρC_dAv² of pushing fluid out of the way.
   Newton's second law, stepped every 0.05 ms:  m dv/dt = weight − upthrust − drag.
   A yield stress acts like static friction: the body stays put unless its weight beats G × τy.
   If the fluid jams, it pushes back like a solid (up to G × 1 MPa) and stops the body almost at once. */
function sink(o) {
  let v = o.v0 || 0, y = o.y0 || 0, t = 0, jamT = 0, maxA = 0, jamAt = null, jamT0 = null; const dt = o.dt || 5e-5, rec = o.rec || 0.005, hist = [[0, y, v]]; let next = rec;
  while (t < o.T && y < o.depth) {
    const fr = o.R ? K.clamp((y + o.R) / (2 * o.R), 0, 1) : 1;   // how much of a ball is under the surface
    const W = o.m * g - (o.vol ? o.F.rho * o.vol * fr * g : 0);
    if (fr <= 0) { v += g * dt; }                                    // still falling through the air
    else if (v <= 0) { const hold = o.F.kind === "hb" ? o.G * fr * o.F.ty : 0; v = W > hold ? (W - hold) / o.m * dt : 0; }
    else {
      const s = stressAt(o.F, v / o.L, o.p), Fd = fr * (o.G * s.tau + 0.5 * o.F.rho * 0.47 * o.A * v * v), a = (W - Fd) / o.m;
      if (s.jam) { jamT += dt; if (jamAt == null) { jamAt = y; jamT0 = t; } }
      if (-a > maxA) maxA = -a; v = Math.max(0, v + a * dt);        // a resisting force can stop the body, never push it back up
    }
    y += v * dt; t += dt;
    if (t >= next) { hist.push([t, y, v]); next += rec; }
  }
  hist.push([t, y, v]);
  return { y, v, t, jamT, maxA, jamAt, jamT0, hist };
}
// ---------------- The ball and the jar ----------------
const BALLS = { steel: { name: "steel ball bearing", rho: 7800, col: "#c9ced8" }, glass: { name: "glass marble", rho: 2500, col: "#7fd0e8" }, plastic: { name: "plastic bead", rho: 1300, col: "#ffb347" } };
const JAR = 0.40;   // depth of fluid in the jar (m)
function ballRun(F, p, ball, dmm, H, T = 4, dt) { const R = dmm / 2000, vol = 4 / 3 * Math.PI * R ** 3; return sink({ F, p, m: BALLS[ball].rho * vol, vol, R, L: R, G: 6 * Math.PI * R * R, A: Math.PI * R * R, v0: 0, y0: -R - H, T, depth: JAR - R, dt }); }
// Stokes' law terminal speed (Newtonian, slow flow): v = 2r²(ρs − ρf)g ÷ 9η
const vStokes = (F, ball, dmm) => { const R = dmm / 2000; return 2 * R * R * (BALLS[ball].rho - F.rho) * g / (9 * F.eta); };
// ---------------- The runner ----------------
// Each footstep: the foot lands at speed u (faster running = harder foot strike) and carries the runner's weight for the contact time tc (shorter when running fast).
const gait = s => ({ u: 0.15 + 0.4 * s, tc: s <= 0 ? 8 : Math.min(0.8, 0.75 / Math.pow(s, 0.8)), stride: 0.8 + 0.18 * s });
const STUCK = 0.05;    // sink more than 5 cm in one step and you cannot pull the foot out before the next one: you are stuck
const POOL = 0.8;      // pool depth (m)
function stepRun(F, p, s, mass, footcm2, dt) { const A = footcm2 / 1e4, G = gait(s); return sink({ F, p, m: mass, L: 0.05, G: A, A, v0: G.u, T: G.tc, depth: POOL, dt }); }

// remember results already worked out (the batch window redraws its theory curve often)
const memo = f => { const m = new Map(); return x => { const k = (+x).toFixed(6); if (!m.has(k)) m.set(k, f(x)); return m.get(k); }; };
// ---------------- The page ----------------
const DEF = { view: "stir", fluid: "oobleck", corn: 55, ctrl: "rate", lrate: -0.5, ltau: 0.5, ball: "steel", d: 20, H: 0.5, run: 4, mass: 70, foot: 250, cty: 0, cK: 1, cn: 1, slow: 1 };
const P = Object.assign({}, DEF);
const FL = () => { const F = FLUIDS[P.fluid]; if (P.fluid === "custom") { F.ty = P.cty; F.K = P.cK; F.n = P.cn; F.tag = P.cn > 1 ? "shear-thickening power law" : P.cn < 1 ? "shear-thinning power law" : "Newtonian"; if (P.cty > 0) F.tag += ", yield stress"; } return F; };
const pw = v => { const x = 10 ** v; return Math.abs(v - Math.round(v)) < 0.01 ? (Math.abs(v) >= 3 ? "10" + String(Math.round(v)).replace(/-/g, "⁻").replace(/\d/g, d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]) : String(+x.toPrecision(2))) : String(+x.toPrecision(2)); };
const ui = K.app({
  title: "Non-Newtonian Fluids", subject: "Physics",
  blurb: "Oobleck, ketchup, paint and toothpaste: fluids whose viscosity changes when you push them. Stir them, drop a ball in, run across a pool",
  reset: () => set({}),
  levels: { std: "Standard (GCSE)", adv: "Advanced (A level)", specs: { std: "Links to Pearson Edexcel International GCSE Physics (4PH1) 1 Forces and motion (resultant force, terminal velocity, F = ma) and 5 Solids, liquids and gases (density, p = F/A). Non-Newtonian fluids themselves are beyond the spec: a stretch topic.", adv: "Pearson Edexcel A level Physics (9PH0) Topic 4 Materials: viscosity, Stokes' law F = 6πηrv, terminal velocity, upthrust, laminar flow. Beyond the spec: shear stress and shear rate, flow curves, power-law and yield-stress fluids, shear thickening and jamming." } },
  missions: [
    { title: "Stir slowly, stir fast", q: "Shear oobleck (55% cornflour) slowly, then speed up past 3 s⁻¹. What happens to its viscosity? What do the grains do?", hint: "Slowly it is runny (about 0.26 Pa s, like thick cream). Above about 2.5 s⁻¹ it cannot flow at all: the grains are forced into contact, friction locks them into chains (red lines) and it jams and cracks like a solid.", setup() { set({ view: "stir", fluid: "oobleck", ctrl: "rate", lrate: -1 }); } },
    { title: "Water and honey for comparison", q: "Do the same with water and with honey. Does their viscosity change when you stir faster?", hint: "No: Newtonian fluids have one viscosity at every shear rate (water 0.001 Pa s, honey about 8 Pa s). Their flow curve is a straight line of slope 1 on log–log axes.", setup() { set({ view: "stir", fluid: "honey", ctrl: "rate", lrate: 0 }); } },
    { title: "Why ketchup won't come out", q: "Choose ketchup and set the push (stress) instead of the speed. Push gently, then harder. At what stress does it start to flow?", hint: "Nothing happens below the yield stress of 15 Pa: it is a soft solid. Just above it, it suddenly flows, and the harder you push the runnier it gets (shear-thinning). That is why you shake or tap the bottle.", setup() { set({ view: "stir", fluid: "ketchup", ctrl: "stress", ltau: 0.7 }); } },
    { title: "Non-drip paint", q: "Compare paint's viscosity at 0.1 s⁻¹ (paint sitting on a wall) and at 1000 s⁻¹ (under a brush). Why is this useful?", hint: "About 10 Pa s on the wall but about 0.07 Pa s under the brush: over 100 times runnier when brushed, so it spreads easily but does not drip or run down the wall.", setup() { set({ view: "stir", fluid: "paint", ctrl: "rate", lrate: -1 }); } },
    { title: "Drop a ball on oobleck", q: "Drop the steel ball from 50 cm into water, then into oobleck. Compare the peak deceleration and how far it goes in the first 0.1 s.", hint: "In water it hardly slows. In oobleck the surface jams solid the instant it is hit: the ball stops in well under a millimetre (thousands of g), then sinks slowly in jerks as the grains jam and unjam.", setup() { set({ view: "drop", fluid: "oobleck", ball: "steel", H: 0.5 }); drop(); } },
    { title: "A bead that floats on ketchup", q: "Put a plastic bead (density 1300 kg/m³) on ketchup (1100 kg/m³). It is denser than ketchup: does it sink? Now try the steel ball.", hint: "The bead stays on top: its weight minus upthrust is too small to beat the yield stress. The steel ball is heavy enough to break through and sinks. In water the bead would sink.", setup() { set({ view: "drop", fluid: "ketchup", ball: "plastic", H: 0 }); drop(); } },
    { title: "Run across the pool", q: "Run across a pool of oobleck at 4 m/s. Then walk at 1.5 m/s. Find the slowest speed at which you stay on top.", hint: "Running: each foot sinks about 3 cm and you stay on top. Walking: about 6 cm a step and you get stuck. The threshold is just under 2 m/s: running hits the surface harder and lifts each foot before the grains unjam.", setup() { set({ view: "run", fluid: "oobleck", run: 4 }); } },
    { title: "Stand still", q: "Stand still on the oobleck (speed 0). What happens? How should you pull your foot out?", hint: "You sink slowly, jerkily. Pull your foot out SLOWLY: pull fast and the grains jam around it and hold it like concrete.", setup() { set({ view: "run", fluid: "oobleck", run: 0 }); } },
    { title: "How much cornflour?", q: "Change the cornflour from 50% to 56%. At what concentration does the pool first hold a runner at 4 m/s?", hint: "At 52% it cannot jam completely (φ is below φ_m), so you sink at any speed. About 54.5% holds a runner at 4 m/s; at 56% even a slow walk is fine. Above about 57.5% it is a crumbly paste that will not flow at all.", setup() { set({ view: "run", fluid: "oobleck", run: 4, corn: 52 }); } },
    { lvl: "adv", title: "Stokes' law in honey", q: "Drop 10 mm, 20 mm and 30 mm steel balls into honey. Compare the terminal speed with Stokes' law v = 2r²(ρs − ρf)g ÷ 9η.", hint: "They agree closely (about 0.04, 0.17 and 0.39 m/s): in honey the flow round the ball is slow and smooth (laminar), so drag = 6πηrv. Doubling r quadruples v.", setup() { set({ view: "drop", fluid: "honey", ball: "steel", d: 20, H: 0 }); drop(); } },
    { lvl: "adv", title: "Find n for your own fluid", q: "Make your own fluid with K = 2 Pa sⁿ and n = 0.5. Read τ at γ̇ = 1 and γ̇ = 100 s⁻¹. Show that the gradient of log τ against log γ̇ is n.", hint: "τ = 2 Pa at 1 s⁻¹ and 20 Pa at 100 s⁻¹: Δlog τ ÷ Δlog γ̇ = 1 ÷ 2 = 0.5 = n. The viscosity graph has gradient n − 1 = −0.5.", setup() { set({ view: "stir", fluid: "custom", cK: 2, cn: 0.5, ctrl: "rate", lrate: 0 }); } }
  ],
  batch: [
    { title: "Ketchup: viscosity against shear rate", question: "How does the viscosity of ketchup change as it is sheared faster?", how: "A rheometer measures the stress at nine shear rates; each reading ±5%.", xLabel: "log₁₀(shear rate / s⁻¹)", yLabel: "log₁₀(viscosity / Pa s)", xs: [-1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3], reps: 5, theory: x => Math.log10(etaAt(FLUIDS.ketchup, 10 ** x, 0)), theoryLabel: "τy + Kγ̇ⁿ", run: (x, r) => Math.log10(etaAt(FLUIDS.ketchup, 10 ** x, 0) * (1 + 0.05 * r.gauss())), note: "Viscosity falls by nearly 3000 times from 0.1 to 1000 s⁻¹: shear-thinning. At low rates the yield stress dominates (η ≈ τy ÷ γ̇, gradient −1); at high rates the gradient tends to n − 1 = −0.7." },
    { title: "Oobleck: viscosity against shear rate", question: "How does the viscosity of 52.5% cornflour change as it is sheared faster?", how: "52.5% cornflour by mass, each mix ±0.1% (so the batches differ a little); readings ±5%.", xLabel: "log₁₀(shear rate / s⁻¹)", yLabel: "log₁₀(viscosity / Pa s)", xs: [-1, -0.5, 0, 0.25, 0.5, 0.75, 1, 1.5, 2], reps: 5, theory: x => Math.log10(etaAt(FLUIDS.oobleck, 10 ** x, 52.5)), theoryLabel: "Wyart–Cates", run: (x, r) => { const e = etaAt(FLUIDS.oobleck, 10 ** x, 52.5 + 0.1 * r.gauss()); return isFinite(e) ? Math.log10(e * (1 + 0.05 * r.gauss())) : null; }, note: "Flat (about 0.08 Pa s) until a few s⁻¹, then a sudden jump of about 50 times: discontinuous shear thickening, as friction between the grains switches on. Where the jump happens depends on the exact mix, so the points scatter most there. A mix just 1% stronger jams completely." },
    { title: "Running speed on oobleck", question: "How far does each foot sink in one step at different running speeds?", how: "55% cornflour; runners 70 ± 10 kg with shoes of 250 ± 30 cm².", xLabel: "running speed (m/s)", yLabel: "sink per step (cm)", xs: [1, 1.5, 2, 3, 4, 5, 6, 8], reps: 5, yMin: 0, theory: memo(s => 100 * stepRun(FLUIDS.oobleck, 55, s, 70, 250, 2e-4).y), theoryLabel: "70 kg, 250 cm²", run: (s, r) => 100 * stepRun(FLUIDS.oobleck, 55, s, 70 + 10 * r.gauss(), 250 + 30 * r.gauss(), 2e-4).y, note: "The faster you run, the less you sink: about 8 cm a step at 1 m/s, 6 cm at 1.5 m/s, 3 cm at 4 m/s. More than about 5 cm and you cannot get your foot out in time. Heavier runners with small shoes sink more (higher pressure)." },
    { title: "How much cornflour do you need?", question: "What is the slowest running speed that keeps you on top, for different amounts of cornflour?", how: "70 ± 10 kg runner, 250 cm² shoes; 'on top' means each foot sinks less than 5 cm. Runs where no speed up to 10 m/s works are left out.", xLabel: "cornflour (% by mass)", yLabel: "slowest safe speed (m/s)", xs: [54, 54.25, 54.5, 54.75, 55, 55.25, 55.5], reps: 3, yMin: 0, theory: p => safeSpeed(p, 70, 250), theoryLabel: "70 kg runner", run: (p, r) => safeSpeed(p, 70 + 10 * r.gauss(), 250), note: "At 54% you sink whatever your speed. At 54.25% you need about 5 m/s, at 55% a brisk walk (1.5 m/s), and above about 55.25% even a slow walk will do. The jamming point is a very sharp threshold." },
    { title: "Does it float on ketchup?", question: "Which balls stay on top of ketchup, and how fast do the others sink?", how: "20 mm balls of different densities placed on the surface; depth after 2 s. Each bottle's yield stress ±15%.", xLabel: "ball density (kg/m³)", yLabel: "depth of the ball's bottom after 2 s (cm)", xs: [1000, 1200, 1500, 2000, 2500, 3000, 4000, 6000, 8000], reps: 4, yMin: 0, theory: memo(rho => ketchupDepth(rho, 15)), theoryLabel: "τy = 15 Pa", run: (rho, r) => ketchupDepth(rho, 15 * (1 + 0.15 * r.gauss())), note: "Balls less dense than about 2000 kg/m³ stay on top (resting part-way in), even though most are denser than ketchup (1100 kg/m³): the yield stress holds them. Heavier balls break through and sink." },
    { lvl: "adv", title: "Terminal speed: honey and paint", question: "How does the terminal speed of a steel ball in emulsion paint depend on its size? Compare a gradient of 2 (Stokes' law).", how: "Steel balls 0.5 to 3 mm, timed between two marks (±3%); log–log axes.", xLabel: "log₁₀(diameter / mm)", yLabel: "log₁₀(terminal speed / m s⁻¹)", xs: [-0.3, -0.15, 0, 0.15, 0.3, 0.48], reps: 4, fit: true, theory: x => Math.log10(termSpeed(FLUIDS.paint, 10 ** x)), theoryLabel: "model", run: (x, r) => Math.log10(termSpeed(FLUIDS.paint, 10 ** x) * (1 + 0.03 * r.gauss())), note: "Gradient about 3.2, not 2: for a power-law fluid v ∝ r^((n+1)/n) = r^3.2 when n = 0.45. A bigger, faster ball shears the paint faster, making it runnier, so its speed rises much faster with size than Stokes' law predicts. In honey the gradient is 2. With balls bigger than about 3 mm the inertial drag ½ρC_dAv² takes over and the gradient falls." },
    { title: "How repeatable is an oobleck drop?", question: "Drop a 20 mm steel ball from 50 cm into 55% oobleck 200 times. How much does the depth of its bottom after 1 s vary?", how: "Each mix ±0.5% cornflour; depth read to ±2 mm.", yLabel: "depth after 1 s (cm)", reps: 200, bins: 20, theory: 100 * (ballRun(FLUIDS.oobleck, 55, "steel", 20, 0.5, 1, 1e-4).y + 0.01), theoryLabel: "55% exactly", run: (x, r) => 100 * (ballRun(FLUIDS.oobleck, 55 + 0.5 * r.gauss(), "steel", 20, 0.5, 1, 1e-4).y + 0.01) + 0.2 * r.gauss(), note: "A wide spread: half a per cent more or less cornflour changes the result a lot, because the jamming point is so sharp. Weigh the cornflour carefully and stir well." }
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "Beyond the spec", text: "Viscosity is how 'thick' a fluid is: how much it resists flowing. Newtonian fluids (water, honey, oil) have the same viscosity however fast they are stirred." },
      { lvl: "std", tag: "Beyond the spec", text: "Shear-thinning fluids (paint, ketchup, blood) get runnier when stirred or shaken. Shear-thickening fluids (cornflour and water) get thicker, and can jam solid when hit hard." },
      { lvl: "std", tag: "4PH1 1", text: "A falling object speeds up until drag + upthrust = weight; then the resultant force is zero and it falls at terminal velocity. F = ma: a large drag gives a large deceleration." },
      { lvl: "std", tag: "4PH1 5", text: "Pressure p = F ÷ A. Bigger shoes spread your weight over a bigger area, giving a lower pressure on the surface." },
      { lvl: "adv", tag: "9PH0 Topic 4", text: "Stokes' law: viscous drag F = 6πηrv for a small sphere in laminar flow. At terminal velocity mg = upthrust + 6πηrv, so v = 2r²(ρs − ρf)g ÷ 9η." },
      { lvl: "adv", tag: "9PH0 Topic 4", text: "Upthrust = weight of fluid displaced (Archimedes). Viscosity of liquids falls steeply as temperature rises." },
      { lvl: "adv", tag: "Beyond the spec", text: "Shear stress τ = F/A, shear rate γ̇ = velocity gradient, η = τ/γ̇. Power-law fluid τ = Kγ̇ⁿ: n < 1 shear-thinning, n > 1 shear-thickening. A yield-stress fluid needs τ > τy before it flows." }
    ],
    questions: [
      { lvl: "std", marks: 2, q: "Explain why you should shake a bottle of ketchup before pouring it.", ans: "<ul><li>Ketchup is shear-thinning (and needs a push to start flowing)</li><li>shaking shears it, so its viscosity falls and it flows out more easily</li></ul>" },
      { lvl: "std", marks: 3, q: "A person can run across a pool of cornflour and water but sinks if they stand still. Explain why.", ans: "<ul><li>When the foot hits fast, the grains are forced into contact and jam</li><li>the mixture acts like a solid and supports the foot</li><li>standing still the force is applied slowly, the grains slide apart in the water and the foot sinks</li></ul>" },
      { lvl: "std", marks: 2, q: "Non-drip paint is runny when brushed but thick on the wall. Name this behaviour and say why it is useful.", ans: "<ul><li>shear-thinning</li><li>easy to spread with a brush, but does not drip or run once on the wall</li></ul>" },
      { lvl: "std", marks: 3, q: "A 70 kg runner's shoe has an area of 250 cm². Calculate the pressure under one foot when it carries the runner's whole weight (g = 9.8 N/kg).", ans: "<ul><li>F = mg = 70 × 9.8 = 686 N</li><li>A = 250 cm² = 0.025 m²</li><li>p = F ÷ A = 686 ÷ 0.025 ≈ 27 000 Pa</li></ul>" },
      { lvl: "std", marks: 3, q: "A ball falls into honey and reaches a steady speed. Explain, in terms of forces, why it stops speeding up.", ans: "<ul><li>As it speeds up the drag force increases</li><li>until drag + upthrust equals its weight</li><li>the resultant force is then zero, so it no longer accelerates (terminal velocity)</li></ul>" },
      { lvl: "std", marks: 2, q: "A steel ball dropped onto oobleck stops in less than 1 mm, from 3 m/s. Explain why the force on it is very large.", ans: "<ul><li>it loses all its speed in a very short time (and distance)</li><li>so the deceleration is huge, and F = ma is huge</li></ul>" },
      { lvl: "adv", marks: 3, q: "A steel ball (ρ = 7800 kg m⁻³) of radius 5.0 mm falls through honey (ρ = 1420 kg m⁻³, η = 8.0 Pa s). Calculate its terminal velocity.", ans: "<ul><li>v = 2r²(ρs − ρf)g ÷ 9η</li><li>= 2 × (5.0 × 10⁻³)² × 6380 × 9.81 ÷ (9 × 8.0)</li><li>= 0.043 m s⁻¹</li></ul>" },
      { lvl: "adv", marks: 2, q: "State two conditions for Stokes' law to apply to a falling ball.", ans: "<ul><li>the flow round the ball is laminar (low speed, small ball, viscous fluid)</li><li>the ball is small and far from the walls of the container (and is a smooth sphere)</li></ul>" },
      { lvl: "adv", marks: 3, q: () => { const F = FL(); return `A fluid obeys τ = Kγ̇ⁿ with K = 3.0 Pa sⁿ and n = 0.45. Calculate its viscosity at shear rates of 1.0 s⁻¹ and 100 s⁻¹, and say whether it is shear-thinning or shear-thickening.`; }, ans: "<ul><li>η = τ/γ̇ = Kγ̇ⁿ⁻¹</li><li>at 1 s⁻¹: η = 3.0 Pa s; at 100 s⁻¹: η = 3.0 × 100^(−0.55) = 0.24 Pa s</li><li>viscosity falls as shear rate rises: shear-thinning (n < 1)</li></ul>" },
      { lvl: "adv", marks: 2, q: "Explain why a 2 cm plastic bead (ρ = 1300 kg m⁻³) rests on top of ketchup (ρ = 1100 kg m⁻³) although it is denser.", ans: "<ul><li>its weight is greater than the upthrust, but the difference is small</li><li>ketchup has a yield stress: the small net force cannot make the stress round the bead exceed τy, so the ketchup does not flow and holds the bead up</li></ul>" },
      { lvl: "beyond", marks: 2, q: "In the Wyart–Cates model, explain why adding more cornflour lowers the speed at which the mixture jams.", ans: "<ul><li>the grains are packed closer to the jamming fraction φ_m</li><li>so a smaller stress (and a smaller fraction of frictional contacts) is enough to lock them, at a lower shear rate</li></ul>" }
    ]
  },
  notes: `<h3>The models</h3>
<ul><li><b>Shear cell:</b> fluid in a 1 cm gap between two plates. Shear rate γ̇ = plate speed ÷ gap, shear stress τ = force ÷ area, viscosity η = τ ÷ γ̇. "Set the speed" fixes γ̇ (like a stirring motor); "set the push" fixes τ (like a weight pulling the plate).</li>
<li><b>Newtonian:</b> τ = ηγ̇. Water 0.001 Pa s, honey 8 Pa s (20 °C).</li>
<li><b>Herschel–Bulkley:</b> τ = τy + Kγ̇ⁿ, no flow below τy. Ketchup τy = 15 Pa, K = 6 Pa sⁿ, n = 0.3; emulsion paint K = 3, n = 0.45; toothpaste τy = 120 Pa, K = 30, n = 0.35. Typical published values; real products vary.</li>
<li><b>Oobleck</b> (Wyart–Cates): η = η_water(1 − φ/φ_J)⁻², φ_J = 0.64(1 − f) + 0.575f, f = 1 − e^(−τ/6 Pa). Cornflour % by mass is turned into an effective volume fraction φ (starch density 1.6, scaled ×1.386 for swollen, porous grains), so jamming starts at about 53.5%. Real mixtures jam at somewhat different percentages depending on the cornflour and the water temperature. When the shear rate is faster than the mixture can ever flow, it is jammed: it pushes back as a solid, up to 1 MPa.</li>
<li><b>Ball and foot:</b> m dv/dt = mg − upthrust − G τ(v/L) − ½ρC_dAv², stepped every 0.05 ms. Ball: L = r, G = 6πr² (which gives Stokes' law for a Newtonian fluid), C_d = 0.47. Foot: L = 5 cm, G = shoe area; the foot lands at 0.15 + 0.4 × running speed and bears the runner's weight for 0.75 ÷ speed^0.8 s (at most 0.8 s). More than 5 cm in one step counts as stuck.</li></ul>
<h3>Left out</h3><ul><li>The fluid's elasticity and memory (thixotropy: ketchup gets runnier the longer it is shaken), the shape of the flow round the ball, walls of the jar, splashes, the leg pushing off, temperature. The shear cell assumes the whole gap shears evenly (real oobleck and yield-stress fluids often shear in bands). The microscope view is a cartoon of the explanation, not a simulation of the grains.</li></ul>`
});

// ---------------- Controls ----------------
const ctl = {}, grp = {};
let gq = ui.group("View");
ctl.view = K.seg(gq, { value: "stir", options: [["stir", "🥄 shear it"], ["drop", "⚽ drop a ball"], ["run", "🏃 run across it"]], on: v => { P.view = v; showGroups(); resetView(); } });
ctl.slow = K.slider(gq, { label: "Slow motion", min: 0.02, max: 1, step: 0.01, value: 1, fmt: v => v >= 0.995 ? "real time" : v.toFixed(2) + "×", on: v => P.slow = v });
ui.headerSpeed(ctl.slow, { label: "Speed" });
gq = ui.group("Fluid");
ctl.fluid = K.seg(gq, { value: "oobleck", options: Object.entries(FLUIDS).map(([k, v]) => [k, k === "custom" ? "your own" : k === "oobleck" ? "oobleck" : v.name]), on: v => { P.fluid = v; showGroups(); resetView(); } });
grp.corn = K.slider(gq, { label: "Cornflour", min: 0, max: 58, step: 0.5, value: 55, fmt: v => v + "% by mass", on: v => { P.corn = v; resetView(); } });
grp.custom = ui.group("Your own fluid: τ = τy + Kγ̇ⁿ");
ctl.cty = K.slider(grp.custom, { label: "Yield stress τy", min: 0, max: 50, step: 1, value: 0, unit: "Pa", on: v => { P.cty = v; resetView(); } });
ctl.cK = K.slider(grp.custom, { label: "Consistency K", min: -2, max: 1.7, step: 0.05, value: 0, fmt: v => +(10 ** v).toPrecision(2) + " Pa sⁿ", on: v => { P.cK = 10 ** v; resetView(); } });
ctl.cn = K.slider(grp.custom, { label: "Flow index n", min: 0.2, max: 2, step: 0.05, value: 1, fmt: v => v.toFixed(2) + (v < 0.99 ? " (thinning)" : v > 1.01 ? " (thickening)" : " (Newtonian)"), on: v => { P.cn = v; resetView(); } });
grp.stir = ui.group("Shear it");
ctl.ctrl = K.seg(grp.stir, { value: "rate", options: [["rate", "set the speed"], ["stress", "set the push"]], on: v => { P.ctrl = v; showGroups(); } });
grp.lrate = K.slider(grp.stir, { label: "Shear rate γ̇ (plate speed ÷ 1 cm gap)", min: -2, max: 3, step: 0.05, value: -0.5, fmt: v => pw(v) + " s⁻¹", on: v => P.lrate = v });
grp.ltau = K.slider(grp.stir, { label: "Shear stress τ (push ÷ plate area)", min: -2, max: 4, step: 0.05, value: 0.5, fmt: v => pw(v) + " Pa", on: v => P.ltau = v });
grp.drop = ui.group("Drop a ball");
ctl.ball = K.seg(grp.drop, { value: "steel", options: Object.entries(BALLS).map(([k, v]) => [k, v.name]), on: v => { P.ball = v; resetView(); } });
ctl.d = K.slider(grp.drop, { label: "Ball diameter", min: 5, max: 40, step: 1, value: 20, unit: "mm", on: v => { P.d = v; resetView(); } });
ctl.H = K.slider(grp.drop, { label: "Drop height (above the surface)", min: 0, max: 2, step: 0.05, value: 0.5, unit: "m", on: v => { P.H = v; resetView(); } });
let rr = K.row(grp.drop); K.btn(rr, "⬇ Drop it", () => drop(), "primary");
grp.run = ui.group("Run across it");
ctl.run = K.slider(grp.run, { label: "Running speed", min: 0, max: 8, step: 0.1, value: 4, fmt: v => v === 0 ? "standing still" : v.toFixed(1) + " m/s" + (v < 2 ? " (walking)" : v < 5 ? " (jogging)" : " (sprinting)"), on: v => { P.run = v; resetView(); } });
ctl.mass = K.slider(grp.run, { label: "Your mass", min: 30, max: 120, step: 1, value: 70, unit: "kg", on: v => { P.mass = v; resetView(); } });
ctl.foot = K.slider(grp.run, { label: "Shoe area (one foot)", min: 100, max: 600, step: 10, value: 250, unit: "cm²", tip: "Snowshoes are about 1500 cm².", on: v => { P.foot = v; resetView(); } });
rr = K.row(grp.run); K.btn(rr, "↺ Run again", () => resetView(), "primary");
const read = K.readout(ui.group("Readings"), [["a", ""], ["b", ""], ["c", ""], ["d", ""], ["e", ""]]);
const relabel = names => names.forEach((n, i) => read.el.children[i].firstElementChild.textContent = n);
function showGroups() {
  for (const k of ["stir", "drop", "run"]) grp[k].style.display = k === P.view ? "" : "none";
  grp.corn.el.style.display = P.fluid === "oobleck" ? "" : "none";
  grp.custom.style.display = P.fluid === "custom" ? "" : "none";
  grp.lrate.el.style.display = P.ctrl === "rate" ? "" : "none"; grp.ltau.el.style.display = P.ctrl === "stress" ? "" : "none";
}
function set(o) {
  Object.assign(P, DEF, o);
  ctl.view.set(P.view); ctl.fluid.set(P.fluid); grp.corn.set(P.corn); ctl.ctrl.set(P.ctrl); grp.lrate.set(P.lrate); grp.ltau.set(P.ltau);
  ctl.ball.set(P.ball); ctl.d.set(P.d); ctl.H.set(P.H); ctl.run.set(P.run); ctl.mass.set(P.mass); ctl.foot.set(P.foot); ctl.slow.set(P.slow);
  ctl.cty.set(P.cty); ctl.cK.set(Math.log10(P.cK)); ctl.cn.set(P.cn);
  showGroups(); resetView();
}
// the custom fluid is only offered at A level
ui.onLevel = v => { const b = ctl.fluid.el.querySelectorAll("button"); b[b.length - 1].style.display = v === "adv" ? "" : "none"; if (v !== "adv" && P.fluid === "custom") { P.fluid = "oobleck"; ctl.fluid.set("oobleck"); showGroups(); resetView(); } };

// ---------------- Simulation state ----------------
let rnd = K.rng(Date.now() % 9973 + 11);
// shear cell: tracer dots, the dye line's strain, and microscope particles
const tracers = Array.from({ length: 90 }, () => ({ x: rnd(), y: rnd() })), grains = Array.from({ length: 34 }, () => ({ x: rnd(), y: rnd() })), chains = Array.from({ length: 11 }, () => ({ x: rnd(), y: rnd(), a: rnd() * Math.PI, ph: rnd() * 6 }));
const pairU = []; for (let i = 0; i < 34; i++) { pairU.push([]); for (let j = 0; j < 34; j++) pairU[i].push(rnd()); }
let strain = 0, stirT = 0, crackT = 0;
// ball
let ball = null;    // { res: sink() result, t: time since released }
// runner
let runner = null;  // { x, t, step: result of one step, stand: sinking history when stuck or standing, stuck, steps: [] }
function curStir() {
  const F = FL(); let gd, tau, jam = false, hold = false;
  if (P.ctrl === "rate") { gd = 10 ** P.lrate; const s = stressAt(F, gd, P.corn); tau = s.tau; jam = s.jam; }
  else { tau = 10 ** P.ltau; gd = rateAt(F, tau, P.corn); if (gd === 0) { hold = true; if (F.kind === "oob") jam = true; } }
  return { F, gd, tau, jam, hold, eta: gd > 0 && !jam ? tau / gd : Infinity };
}
function drop() { const F = FL(); ball = { res: ballRun(F, P.corn, P.ball, P.d, P.H, 6), t: 0 }; }
function resetView() {
  strain = 0; crackT = 0;
  if (P.view === "drop") ball = null;
  if (P.view === "run") {
    const F = FL(), s = P.run, st = stepRun(F, P.corn, s, P.mass, P.foot, 1e-4);
    const stuck = s <= 0 || st.y > STUCK, stand = stuck ? stepRun(F, P.corn, 0, P.mass, P.foot, 1e-4) : null;   // stuck: the foot keeps sinking as if you were standing on it
    runner = { x: 0.6, t: 0, step: st, stuck, stand, steps: [], tStuck: null, sinkNow: 0 };
    curveCache = null;
  }
}
function tick(dt) {
  const s = dt * P.slow;
  if (P.view === "stir") {
    const c = curStir(); stirT += s;
    const vis = c.jam || c.hold ? 0 : Math.min(3, 0.35 * Math.log10(1 + c.gd * 30));   // the picture's speed grows with the shear rate but is slowed down for fast flows
    strain += vis * s; if (strain > 1.6) strain = 0;
    for (const p of tracers) { p.x += (p.y * vis * 0.5) * s; if (p.x > 1) p.x -= 1; }
    for (const p of grains) { p.x += ((p.y - 0.5) * vis * 0.25) * s + (c.jam ? 0 : 0.004 * (rnd() - 0.5)); p.y += c.jam ? 0 : 0.003 * (rnd() - 0.5); p.x = (p.x + 1) % 1; p.y = K.clamp(p.y, 0.03, 0.97); }
    for (const p of chains) { p.x += ((p.y - 0.5) * vis * 0.25) * s; p.x = (p.x + 1) % 1; p.ph += s * 2; }
    crackT = c.jam && P.ctrl === "rate" ? crackT + s : 0;
  }
  if (P.view === "drop" && ball) ball.t = Math.min(ball.res.t, ball.t + s);
  if (P.view === "run" && runner) {
    const R = runner, G = gait(P.run); R.t += s;
    if (!R.stuck) { R.x += P.run * s; if (R.x - (R.steps.length ? R.steps[R.steps.length - 1].x : -9) >= G.stride && R.x < 7.6) R.steps.push({ x: R.x, t: R.t }); if (R.x > 8.6) { R.x = 0.6; R.steps = []; } }
    else { if (R.tStuck == null) { R.tStuck = R.t; R.steps.push({ x: R.x, t: R.t }); } R.sinkNow = sampleY(R.stand.hist, R.t - R.tStuck); }
  }
}
const sampleY = (hist, t) => { if (t <= 0) return hist[0][1]; for (let i = 1; i < hist.length; i++) if (hist[i][0] >= t) { const a = hist[i - 1], b = hist[i], u = (t - a[0]) / Math.max(1e-9, b[0] - a[0]); return a[1] + u * (b[1] - a[1]); } return hist[hist.length - 1][1]; };
const sampleV = (hist, t) => { for (let i = 1; i < hist.length; i++) if (hist[i][0] >= t) return hist[i][2]; return hist[hist.length - 1][2]; };

// batch helpers
const _safe = new Map();
function safeSpeed(p, mass, foot) {   // slowest running speed (m/s) at which each step sinks less than 5 cm; null if none up to 10 m/s
  const key = [p, mass, foot].map(v => v.toFixed(3)).join(); if (_safe.has(key)) return _safe.get(key);
  const sk = s => stepRun(FLUIDS.oobleck, p, s, mass, foot, 2e-4).y;
  let out = null;
  if (sk(10) < STUCK) { let lo = 0.1, hi = 10; if (sk(lo) < STUCK) out = lo; else { for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (sk(m) < STUCK) hi = m; else lo = m; } out = hi; } }
  _safe.set(key, out); return out;
}
function ketchupDepth(rho, ty) { const F = Object.assign({}, FLUIDS.ketchup, { ty }), R = 0.01, vol = 4 / 3 * Math.PI * R ** 3; return 100 * Math.max(0, sink({ F, p: 0, m: rho * vol, vol, R, L: R, G: 6 * Math.PI * R * R, A: Math.PI * R * R, v0: 0, y0: -R, T: 2, depth: JAR - R, dt: 1e-4 }).y + R); }
// terminal speed of a steel ball: the speed at which drag = weight − upthrust (found by halving the interval)
function termSpeed(F, dmm) { const R = dmm / 2000, vol = 4 / 3 * Math.PI * R ** 3, W = (7800 - F.rho) * vol * g, D = v => 6 * Math.PI * R * R * stressAt(F, v / R, 0).tau + 0.5 * F.rho * 0.47 * Math.PI * R * R * v * v; if (D(1e-9) >= W) return 0; let lo = 0, hi = 100; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (D(m) < W) lo = m; else hi = m; } return lo; }

// ---------------- Drawing ----------------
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
const cv = ui.canvas(() => { });
sharp.add(cv);   // stage text becomes sharp web-text labels (see "Sharp text" above)
const chA = K.chart(ui.dock, {}), chB = K.chart(ui.dock, {});
const TX = (c, s, x, y, col = "#aab6cc", al = "left", f = "12px") => { c.fillStyle = col; c.font = f + " Segoe UI,sans-serif"; c.textAlign = al; sharp.text(c, s, x, y); };
function fluidFill(c, F, x, y, w, h, alpha = 1) { c.globalAlpha = alpha; c.fillStyle = F.col; c.fillRect(x, y, w, h); c.globalAlpha = 1; }
// a metal plate shaded top-to-bottom (look only)
function plateGrad(c, y, hh, hi, lo) { const g = c.createLinearGradient(0, y, 0, y + hh); g.addColorStop(0, hi); g.addColorStop(1, lo); return g; }
function drawStir(c, w, h) {
  const st = curStir(), F = st.F, top = Math.max(70, ui.bannerH() + 40);
  const x0 = 30, cw = w * 0.56, y0 = top + 30, ch = Math.min(h - y0 - 70, 260);
  // plates
  c.fillStyle = plateGrad(c, y0 + ch, 14, "#9aa2b2", "#3c4352"); c.fillRect(x0 - 10, y0 + ch, cw + 20, 14); c.strokeStyle = "#8a93a3"; for (let x = x0 - 10; x < x0 + cw + 10; x += 10) { c.beginPath(); c.moveTo(x, y0 + ch + 14); c.lineTo(x + 8, y0 + ch + 22); c.stroke(); }
  TX(c, "fixed plate", x0 + cw / 2, y0 + ch + 38, "#8fa0bf", "center", "11.5px");
  fluidFill(c, F, x0, y0, cw, ch, 0.55);
  // tracer dots: each moves at a speed proportional to its height (a linear velocity profile)
  c.fillStyle = "rgba(255,255,255,.55)"; for (const p of tracers) { c.beginPath(); c.arc(x0 + p.x * cw, y0 + ch - p.y * ch, 1.8, 0, 6.3); c.fill(); }
  // dye line, painted vertical at the start: it tilts as the fluid is sheared (strain)
  c.strokeStyle = "#1a1a2e"; c.lineWidth = 3; c.beginPath(); c.moveTo(x0 + cw * 0.15, y0 + ch); c.lineTo(x0 + cw * 0.15 + strain * ch * 0.5, y0); c.stroke(); c.lineWidth = 1;
  TX(c, "dye line", x0 + cw * 0.15 + 6, y0 + ch - 8, "#1a1a2e", "left", "600 11px");
  // velocity profile arrows
  const vis = st.jam || st.hold ? 0 : Math.min(1, 0.3 * Math.log10(1 + st.gd * 30));
  c.strokeStyle = "#ffd166"; c.fillStyle = "#ffd166";
  for (let k = 1; k <= 5; k++) { const yy = y0 + ch - k / 5.5 * ch, L = vis * k / 5 * cw * 0.3, xx = x0 + cw * 0.62; if (L > 3) { c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + L, yy); c.stroke(); c.beginPath(); c.moveTo(xx + L, yy); c.lineTo(xx + L - 6, yy - 4); c.lineTo(xx + L - 6, yy + 4); c.fill(); } }
  // top plate and the force on it
  const sh = ((stirT * vis * 120) % 40);
  c.fillStyle = plateGrad(c, y0 - 14, 14, "#c9d0dc", "#5d6576"); c.fillRect(x0 - 10, y0 - 14, cw + 20, 14); c.fillStyle = "#6a7383"; for (let x = x0 - 10 + sh; x < x0 + cw + 10; x += 40) c.fillRect(x, y0 - 14, 3, 14);
  TX(c, `top plate: ${st.jam ? (P.ctrl === "rate" ? "the motor tries to drive it, but it has cracked" : "not moving") : st.hold ? "not moving" : (st.gd).toPrecision(2) + " cm/s"} →`, x0 + cw, y0 - 22, "#eef2f8", "right", "600 12.5px");
  TX(c, `push: τ ${st.jam && P.ctrl === "rate" ? "> 1 MPa" : "= " + st.tau.toPrecision(3) + " Pa"}`, x0, y0 - 22, "#ff8a70", "left", "600 12.5px");
  TX(c, "1 cm gap (drawn much larger)", x0, y0 + ch + 38, "#8fa0bf", "left", "11px");
  // jammed: cracks
  if (st.jam) {
    c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 1.6; const cr = K.rng(7);
    const n = P.ctrl === "rate" ? Math.min(9, 2 + Math.floor(crackT * 6)) : 0;
    for (let i = 0; i < n; i++) { let x = x0 + cr() * cw, y = y0 + 4; c.beginPath(); c.moveTo(x, y); while (y < y0 + ch - 4) { x += (cr() - 0.5) * 30; y += 10 + cr() * 18; c.lineTo(x, Math.min(y, y0 + ch - 4)); } c.stroke(); }
    c.lineWidth = 1;
    c.fillStyle = "rgba(10,14,26,.75)"; c.fillRect(x0 + cw / 2 - 250, y0 + ch / 2 - 20, 500, 30);
    TX(c, P.ctrl === "rate" ? "JAMMED: too fast to flow, so it cracks like a solid" : "JAMMED: the grains have locked and it holds the push like a solid", x0 + cw / 2, y0 + ch / 2, "#fff", "center", "700 15px");
  } else if (st.hold) c.fillStyle = "rgba(10,14,26,.6)", c.fillRect(x0 + cw / 2 - 250, y0 + ch / 2 - 20, 500, 30), TX(c, `Below the yield stress (${F.ty} Pa): a soft solid, it does not flow`, x0 + cw / 2, y0 + ch / 2, "#fff", "center", "700 14px");
  // the microscope view
  const mx = x0 + cw + 70 + (w - x0 - cw - 70) / 2, my = y0 + ch / 2, mr = Math.min((w - x0 - cw - 100) / 2, ch / 2 + 10);
  if (mr > 40) drawMicro(c, st, mx, my, mr);
  TX(c, `${FLUIDS[P.fluid].name}: ${F.tag}${P.fluid === "oobleck" ? ` · ${P.corn}% cornflour (φ = ${phiOf(P.corn).toFixed(3)})` : ""}`, 20, top - 18, "#eef2f8", "left", "600 14px");
}
function drawMicro(c, st, mx, my, mr) {
  const F = st.F; c.save(); c.beginPath(); c.arc(mx, my, mr, 0, 6.3); c.fillStyle = "#0e1526"; c.fill(); c.clip();
  const X = u => mx - mr + u * 2 * mr, Y = u => my + mr - u * 2 * mr;
  let caption = "";
  if (F.kind === "oob" || (F.kind === "hb" && F.n > 1.01)) {
    // grains: contacts are lubricated by water (blue) or frictional, touching (red); the frictional fraction f grows with stress
    const f = st.jam ? 1 : F.kind === "oob" ? 1 - Math.exp(-st.tau / TSTAR) : K.clamp((F.n - 1) * (1 - Math.exp(-st.gd)), 0, 1);
    const rr = 0.07;
    for (let i = 0; i < grains.length; i++) for (let j = i + 1; j < grains.length; j++) { const a = grains[i], b = grains[j]; let dx = b.x - a.x; if (dx > 0.5) dx -= 1; if (dx < -0.5) dx += 1; const d = Math.hypot(dx, b.y - a.y); if (d < 2.6 * rr) { const fr = pairU[i][j] < f; c.strokeStyle = fr ? "#ff4d4d" : "rgba(110,170,255,.55)"; c.lineWidth = fr ? 3 : 1.2; c.beginPath(); c.moveTo(X(a.x), Y(a.y)); c.lineTo(X(a.x + dx), Y(b.y)); c.stroke(); } }
    c.lineWidth = 1; const gS = K.fx.ball("#e9e1c8", mr * 0.085, { shadow: 0.3 }); for (const p of grains) K.fx.stamp(c, gS, X(p.x), Y(p.y));   // cornflour grains: shaded balls
    caption = st.jam ? "grains locked by friction: jammed" : f > 0.4 ? "grains pushed into contact: friction" : "water film keeps grains apart";
  } else if (F.kind === "hb") {
    // long molecules / clumps: random at rest, lined up with the flow when sheared fast; a yield-stress network links them at rest
    const al = st.hold ? 0 : 1 - Math.exp(-st.gd / 3);
    if (F.ty > 0 && st.hold) { c.strokeStyle = "rgba(255,209,102,.6)"; for (let i = 0; i < chains.length; i++) for (let j = i + 1; j < chains.length; j++) { const a = chains[i], b = chains[j]; if (Math.hypot(a.x - b.x, a.y - b.y) < 0.42) { c.beginPath(); c.moveTo(X(a.x), Y(a.y)); c.lineTo(X(b.x), Y(b.y)); c.stroke(); } } }
    c.strokeStyle = F.col === "#d8eef6" ? "#9fd3ea" : F.col; c.lineWidth = 3;
    for (const p of chains) { const ang = p.a * (1 - al) + (Math.PI) * al * 0 + 0.08 * Math.sin(p.ph) * (1 - al); c.beginPath(); for (let k = 0; k <= 8; k++) { const s = (k / 8 - 0.5) * 0.32, wig = 0.025 * Math.sin(k * 1.9 + p.ph) * (1 - 0.8 * al); const u = p.x + s * Math.cos(ang) - wig * Math.sin(ang), v = p.y + s * Math.sin(ang) + wig * Math.cos(ang); k ? c.lineTo(X(u), Y(v)) : c.moveTo(X(u), Y(v)); } c.stroke(); }
    c.lineWidth = 1; caption = st.hold && F.ty > 0 ? "linked network: holds its shape" : al > 0.7 ? "lined up with the flow: slides easily" : "tangled: resists flow";
  } else {
    const t = performance.now() / 1000; c.fillStyle = F.kind === "newt" && F.eta > 1 ? "#f0c060" : "#9cc8ff";
    const mS = K.fx.ball(c.fillStyle, 4, { shadow: 0 }); for (let i = 0; i < 70; i++) { const u = (i * 0.618 + 0.02 * Math.sin(t * 7 + i)) % 1, v = ((i * 0.377) % 1) + 0.015 * Math.cos(t * 9 + i * 2); K.fx.stamp(c, mS, X(u), Y(v)); }
    caption = "small molecules: viscosity the same at any speed";
  }
  c.restore(); c.strokeStyle = "#5a6a8c"; c.lineWidth = 2; c.beginPath(); c.arc(mx, my, mr, 0, 6.3); c.stroke(); c.lineWidth = 1;
  TX(c, "zoomed in", mx, my - mr - 8, "#8fa0bf", "center", "11.5px"); TX(c, caption, mx, my + mr + 18, "#cfd8ea", "center", "600 12px");
}
function drawDrop(c, w, h) {
  const F = FL(), top = Math.max(60, ui.bannerH() + 30), R = P.d / 2000;
  const jx = w * 0.42, jw = Math.max(90, Math.min(160, w * 0.16)), sy = top + Math.max(110, (h - top) * 0.32), jh = h - sy - 30, ppm = jh / JAR;   // pixels per metre in the jar
  // the jar
  fluidFill(c, F, jx - jw / 2, sy, jw, jh, 0.8);
  c.strokeStyle = "#cfd8ea"; c.lineWidth = 2; c.beginPath(); c.moveTo(jx - jw / 2 - 3, sy - 30); c.lineTo(jx - jw / 2 - 3, sy + jh + 3); c.lineTo(jx + jw / 2 + 3, sy + jh + 3); c.lineTo(jx + jw / 2 + 3, sy - 30); c.stroke(); c.lineWidth = 1;
  for (let cm = 0; cm <= 40; cm += 5) { const y = sy + cm / 100 * ppm; c.strokeStyle = "#8fa0bf"; c.beginPath(); c.moveTo(jx + jw / 2 + 3, y); c.lineTo(jx + jw / 2 + (cm % 10 ? 9 : 14), y); c.stroke(); if (cm % 10 === 0) TX(c, cm + " cm", jx + jw / 2 + 18, y + 4, "#8fa0bf", "left", "11px"); }
  // where the ball is: in the jar at the jar's scale, in the air on a squashed scale
  let yb = -R - P.H, t = 0, v = 0, jam = false;
  if (ball) { t = ball.t; yb = sampleY(ball.res.hist, t); v = sampleV(ball.res.hist, t); jam = ball.res.jamT0 != null && t >= ball.res.jamT0 && t < ball.res.jamT0 + 0.15; }
  const airPx = sy - top - 20, bY = yb >= -R ? sy + yb * ppm : sy - R * ppm - (-(yb + R)) / Math.max(P.H, 0.01) * airPx * (P.H > 0 ? 1 : 0);
  if (ball && ball.res.jamAt != null && yb > ball.res.jamAt - 0.01 && t > 0) { const cr = K.rng(3); c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 1.4; for (let i = 0; i < 7; i++) { const a = cr() * Math.PI, L = 12 + cr() * 22; c.beginPath(); c.moveTo(jx, sy + ball.res.jamAt * ppm + R * ppm); c.lineTo(jx + Math.cos(a) * L, sy + ball.res.jamAt * ppm + R * ppm + Math.sin(a) * L * 0.6); c.stroke(); } c.lineWidth = 1; }
  K.fx.stamp(c, K.fx.ball(BALLS[P.ball].col, Math.max(3, R * ppm), { shadow: 0 }), jx, bY);   // the dropped ball, shaded
  if (P.H > 0 && (!ball || yb < -R)) { c.setLineDash([3, 4]); c.strokeStyle = "#5a6a8c"; c.beginPath(); c.moveTo(jx - jw / 2 - 40, top + 8); c.lineTo(jx - jw / 2 - 40, sy); c.stroke(); c.setLineDash([]); TX(c, `dropped from ${P.H.toFixed(2)} m (height not to scale)`, jx - jw / 2 - 48, top + 20, "#8fa0bf", "right", "11.5px"); }
  TX(c, `${BALLS[P.ball].name}, ${P.d} mm, into ${FLUIDS[P.fluid].name}${P.fluid === "oobleck" ? ` (${P.corn}%)` : ""}`, 20, top - 22, "#eef2f8", "left", "600 14px");
  if (!ball) TX(c, "Press ⬇ Drop it", jx, sy - 50, "#ffd166", "center", "600 14px");
  else {
    const r = ball.res, tx = jx + jw / 2 + 70;
    const st = t >= r.t ? (r.y >= JAR - R - 1e-4 ? "reached the bottom" : r.v === 0 && F.kind === "hb" ? "stopped: held by the yield stress" : "still sinking") : yb < -R ? "falling through the air" : jam ? "surface jammed: acting like a solid!" : r.jamT0 != null && t > r.jamT0 ? "sinking slowly in jerks (jamming and unjamming)" : "sinking";
    TX(c, `t = ${t.toFixed(3)} s · ${st}`, tx, sy + 10, jam ? "#ff8a70" : "#eef2f8", "left", "600 13px");
    TX(c, `depth ${Math.max(0, (yb + R) * 100).toFixed(1)} cm · speed ${v.toFixed(3)} m/s`, tx, sy + 30, "#cfd8ea", "left", "12.5px");
    if (r.jamAt != null) TX(c, `jammed for ${(r.jamT * 1000).toFixed(1)} ms in total; peak deceleration ${(r.maxA / g).toFixed(0)} g`, tx, sy + 50, "#ff8a70", "left", "12.5px");
    else TX(c, `peak deceleration ${(r.maxA / g).toFixed(1)} g`, tx, sy + 50, "#cfd8ea", "left", "12.5px");
  }
}
function drawRun(c, w, h) {
  const F = FL(), top = Math.max(60, ui.bannerH() + 30), R = runner;
  const ppm = Math.min((w - 60) / 9.2, (h - top - 40) / 3.2), x0 = 30, sy = h - 30 - POOL * ppm;   // ground level
  const X = m => x0 + m * ppm;
  const pool = () => {   // banks and pool, drawn over the runner so that sunk legs are hidden
    c.fillStyle = "#3a4a3a"; c.fillRect(0, sy, X(0.4), h - sy); c.fillRect(X(8.4), sy, w - X(8.4), h - sy);
    fluidFill(c, F, X(0.4), sy, (8 * ppm), POOL * ppm, 1);
    c.strokeStyle = "#5a6a5a"; c.strokeRect(X(0.4), sy, 8 * ppm, POOL * ppm);
    TX(c, `${FLUIDS[P.fluid].name}${P.fluid === "oobleck" ? ` (${P.corn}%)` : ""}, ${(POOL * 100).toFixed(0)} cm deep`, X(4.4), sy + POOL * ppm / 2 + 4, "rgba(20,20,40,.55)", "center", "600 12px");
  };
  if (!R) { pool(); return; }
  const dep = R.step.y;
  // the runner (stick figure, 1.75 m tall), sinking if stuck
  const sinkY = R.stuck ? Math.min(POOL, R.sinkNow) * ppm : 0, onPool = R.x > 0.4 && R.x < 8.4;
  const hx = X(R.x), feetY = sy + (onPool ? sinkY + (R.stuck ? 0 : dep * ppm * 0.6) : 0), ph = R.stuck ? 0 : (R.x / gait(P.run).stride) * Math.PI, sw = R.stuck || P.run === 0 ? 0 : Math.min(0.7, 0.25 + P.run * 0.06);
  const hipY = feetY - 0.9 * ppm, shY = feetY - 1.45 * ppm;
  c.strokeStyle = "#f2f4f8"; c.lineWidth = 3.2; c.lineCap = "round";
  const leg = s => { const a = s * sw * Math.sin(ph); const kx = hx + Math.sin(a) * 0.45 * ppm, ky = hipY + Math.cos(a) * 0.45 * ppm, fx = kx + Math.sin(a - Math.abs(a) * 0.6) * 0.45 * ppm, fy = Math.min(feetY, ky + 0.45 * ppm); c.beginPath(); c.moveTo(hx, hipY); c.lineTo(kx, ky); c.lineTo(fx, fy); c.stroke(); };
  leg(1); leg(-1);
  c.beginPath(); c.moveTo(hx, hipY); c.lineTo(hx + sw * 0.15 * ppm, shY); c.stroke();
  const arm = s => { const a = -s * sw * Math.sin(ph); c.beginPath(); c.moveTo(hx + sw * 0.15 * ppm, shY); c.lineTo(hx + sw * 0.15 * ppm + Math.sin(a) * 0.35 * ppm, shY + Math.cos(a) * 0.35 * ppm); c.lineTo(hx + sw * 0.15 * ppm + Math.sin(a) * 0.35 * ppm + 0.2 * ppm * Math.sin(a + 1), shY + Math.cos(a) * 0.35 * ppm - 0.15 * ppm); c.stroke(); };
  arm(1); arm(-1);
  c.beginPath(); c.arc(hx + sw * 0.18 * ppm, shY - 0.17 * ppm, 0.12 * ppm, 0, 6.3); c.stroke(); c.lineWidth = 1; c.lineCap = "butt";
  pool();
  // footprints: dents as deep as each step sank
  for (const s of R.steps) { const age = R.t - s.t, d = R.stuck && s === R.steps[R.steps.length - 1] ? R.sinkNow : Math.min(dep, dep * age / gait(P.run).tc), fade = R.stuck ? 1 : Math.max(0, 1 - age / 1.5); if (s.x < 0.4 || s.x > 8.4) continue; c.fillStyle = `rgba(20,20,40,${0.6 * fade})`; c.fillRect(X(s.x) - 0.14 * ppm, sy, 0.28 * ppm, Math.max(2, d * ppm)); }
  const verdict = P.run === 0 ? `Standing still: sinking (${(R.sinkNow * 100).toFixed(0)} cm)` : R.stuck ? `Stuck! First step sank ${(dep * 100).toFixed(1)} cm; now ${(R.sinkNow * 100).toFixed(0)} cm deep` : `Staying on top: each foot sinks ${(dep * 100).toFixed(1)} cm`;
  TX(c, verdict, 20, top - 22 + 4, R.stuck ? "#ff8a70" : "#7ee787", "left", "600 15px");
  TX(c, `${P.run > 0 ? P.run.toFixed(1) + " m/s" : "standing"} · ${P.mass} kg · shoe ${P.foot} cm² · pressure under a foot ${(P.mass * g / (P.foot / 1e4) / 1000).toFixed(0)} kPa`, 20, top - 2 + 4, "#cfd8ea", "left", "12.5px");
}
function draw() { const c = cv.ctx, w = cv.w, h = cv.h; c.fillStyle = "#0b1020"; c.fillRect(0, 0, w, h); ({ stir: drawStir, drop: drawDrop, run: drawRun })[P.view](c, w, h); }

// ---------------- Charts and readings ----------------
let curveCache = null;
function flowCurve(F, p) {   // [log γ̇, log τ] and [log γ̇, log η] along the fluid's flow curve
  const fc = [], ec = [];
  if (F.kind === "oob") { const T = oobTable(p); for (let i = 0; i < NT; i += 2) if (T.rate[i] > 0) { const lg = Math.log10(T.rate[i]); if (lg >= -2.5 && lg <= 3.5) { fc.push([lg, Math.log10(T.tau[i])]); ec.push([lg, Math.log10(T.tau[i] / T.rate[i])]); } } }
  else for (let lg = -2.5; lg <= 3.5; lg += 0.05) { const s = stressAt(F, 10 ** lg, p); fc.push([lg, Math.log10(s.tau)]); ec.push([lg, Math.log10(s.tau / 10 ** lg)]); }
  return { fc, ec };
}
function charts() {
  const F = FL();
  if (P.view === "stir") {
    const st = curStir(), cur = flowCurve(F, P.corn), wat = flowCurve(FLUIDS.water, 0), T = F.kind === "oob" ? oobTable(P.corn) : null;
    const now = st.gd > 0 && !st.jam ? [[Math.log10(st.gd), Math.log10(st.tau)]] : [];
    const vl = T && T.jams && isFinite(T.gmax) && T.gmax > 0 ? [{ x: Math.log10(T.gmax), color: "#ff8a70", label: "jams" }] : [];
    chA.opts.title = "Flow curve: push against speed"; chA.opts.xLabel = "shear rate γ̇ (s⁻¹)"; chA.opts.yLabel = "shear stress τ (Pa)"; chA.opts.xFmt = pw; chA.opts.yFmt = pw;
    chA.draw([{ pts: wat.fc, color: "#3d7fd6", dash: [4, 3], label: "water" }, { pts: cur.fc, color: "#ffd166", label: FLUIDS[P.fluid].name.split(" (")[0] }, { pts: now, type: "dots", r: 6, color: "#fff", label: "now" }], { xMin: -2.5, xMax: 3.5, yMin: -3, yMax: 5, vlines: vl, hlines: F.kind === "hb" && F.ty > 0 ? [{ y: Math.log10(F.ty), color: "#ff8a70", label: "yield stress", at: "left" }] : [] });
    chB.opts.title = "Viscosity against speed"; chB.opts.xLabel = "shear rate γ̇ (s⁻¹)"; chB.opts.yLabel = "viscosity η (Pa s)"; chB.opts.xFmt = pw; chB.opts.yFmt = pw;
    chB.draw([{ pts: wat.ec, color: "#3d7fd6", dash: [4, 3], label: "water" }, { pts: cur.ec, color: "#7ee787", label: FLUIDS[P.fluid].name.split(" (")[0] }, { pts: now.length ? [[now[0][0], Math.log10(st.eta)]] : [], type: "dots", r: 6, color: "#fff", label: "now" }], { xMin: -2.5, xMax: 3.5, yMin: -3.5, yMax: 4, vlines: vl });
    relabel(["shear rate γ̇", "shear stress τ", "viscosity η = τ ÷ γ̇", "compared with water", "behaves like"]);
    read.set("a", st.jam ? (P.ctrl === "rate" ? K.sig(st.gd) + " s⁻¹ (cannot flow)" : "0 (jammed)") : K.sig(st.gd) + " s⁻¹");
    read.set("b", st.jam && P.ctrl === "rate" ? "> 1 MPa" : K.sig(st.tau) + " Pa");
    read.set("c", isFinite(st.eta) ? K.sig(st.eta) + " Pa s" : "∞ (solid)");
    read.set("d", isFinite(st.eta) ? K.sig(st.eta / 0.001) + "× as viscous" : "–");
    read.set("e", st.jam ? "a solid (jammed)" : st.hold ? "a soft solid" : "a liquid");
    ui.hud(F.kind === "oob" ? "Push hard and fast: the grains jam" : F.kind === "newt" ? "Newtonian: one viscosity at every speed" : F.n > 1 ? "Shear-thickening: thicker when pushed harder" : F.ty > 0 ? "Yield stress: flows only when pushed hard enough" : "Shear-thinning: runnier the faster it is sheared");
  } else if (P.view === "drop") {
    const hist = ball ? ball.res.hist.filter(q => q[0] <= ball.t + 1e-9) : [], R = P.d / 2000, tmax = ball ? Math.max(0.5, Math.min(ball.res.t, 6)) : 1;
    chA.opts.title = "Depth below the surface"; chA.opts.xLabel = "time (s)"; chA.opts.yLabel = "depth (cm)"; chA.opts.xFmt = null; chA.opts.yFmt = null;
    chA.draw([{ pts: hist.map(q => [q[0], Math.max(0, (q[1] + R) * 100)]), color: "#ffd166", label: "ball" }], { xMin: 0, xMax: tmax, yMin: 0, yMax: 40 });
    chB.opts.title = "Speed"; chB.opts.xLabel = "time (s)"; chB.opts.yLabel = "speed (m/s)"; chB.opts.xFmt = null; chB.opts.yFmt = null;
    const vs = F.kind === "newt" ? vStokes(F, P.ball, P.d) : null;
    chB.draw([{ pts: hist.map(q => [q[0], q[2]]), color: "#7ee787", label: "ball" }], { xMin: 0, xMax: tmax, yMin: 0, hlines: vs != null && ui.level === "adv" && vs < 3 && vs > 0 ? [{ y: vs, color: "#c9a0ff", label: "Stokes' law", at: "mid" }] : [] });
    const r = ball && ball.res, vi = Math.sqrt(2 * g * P.H), imm = r ? r.hist.find(q => q[1] >= -R) : null;
    relabel(["speed hitting the surface", "depth now", "peak deceleration", "time to reach the bottom", ui.level === "adv" ? "Stokes' law terminal speed" : "weight − upthrust"]);
    read.set("a", vi.toFixed(2) + " m/s"); read.set("b", ball ? (Math.max(0, sampleY(r.hist, ball.t) + R) * 100).toFixed(1) + " cm" : "–");
    read.set("c", r ? (r.maxA / g).toFixed(r.maxA / g > 100 ? 0 : 1) + " g" : "–");
    read.set("d", r && r.y >= JAR - R - 1e-4 ? (r.t - (imm ? imm[0] : 0)).toFixed(2) + " s" : r ? "not in 6 s" : "–");
    const vol = 4 / 3 * Math.PI * R ** 3;
    read.set("e", ui.level === "adv" ? (F.kind === "newt" ? K.sig(vs) + " m/s" : "not Newtonian") : ((BALLS[P.ball].rho - F.rho) * vol * g * 1000).toFixed(1) + " mN");
    ui.hud(F.kind === "oob" ? "Hit it fast: it jams solid. Then it sinks slowly" : F.kind === "hb" && F.ty > 0 ? "Light balls are held up by the yield stress" : "Drag + upthrust = weight at terminal velocity");
  } else {
    if (!curveCache) { const pts = []; for (let s = 0.5; s <= 8.01; s += 0.5) pts.push([s, Math.min(POOL, stepRun(F, P.corn, s, P.mass, P.foot, 2e-4).y) * 100]); curveCache = pts; }
    chA.opts.title = "How far each foot sinks"; chA.opts.xLabel = "running speed (m/s)"; chA.opts.yLabel = "sink per step (cm)"; chA.opts.xFmt = null; chA.opts.yFmt = null;
    chA.draw([{ pts: curveCache, color: "#ffd166", label: "this pool and runner" }, { pts: P.run > 0 ? [[P.run, Math.min(POOL, runner.step.y) * 100]] : [], type: "dots", r: 6, color: "#fff", label: "you" }], { xMin: 0, xMax: 8, yMin: 0, yMax: Math.min(80, Math.max(12, ...curveCache.map(q => q[1])) * 1.1), hlines: [{ y: STUCK * 100, color: "#ff8a70", label: "stuck above 5 cm", at: "right" }] });
    const H = runner.stuck ? runner.stand.hist : runner.step.hist, tm = runner.stuck ? Math.min(8, runner.t - (runner.tStuck || 0)) : null;
    chB.opts.title = runner.stuck ? "Your foot sinking" : "One footstep"; chB.opts.xLabel = "time since the foot landed (s)"; chB.opts.yLabel = "depth (cm)"; chB.opts.xFmt = null; chB.opts.yFmt = null;
    chB.draw([{ pts: H.filter(q => tm == null || q[0] <= tm).map(q => [q[0], q[1] * 100]), color: "#7ee787", label: "foot" }], { xMin: 0, xMax: runner.stuck ? 8 : gait(P.run).tc, yMin: 0 });
    const G = gait(P.run);
    relabel(["foot hits the surface at", "foot on the surface for", "sink per step", "pressure under one foot", "verdict"]);
    read.set("a", G.u.toFixed(2) + " m/s"); read.set("b", P.run > 0 ? G.tc.toFixed(2) + " s" : "–"); read.set("c", P.run > 0 ? (Math.min(POOL, runner.step.y) * 100).toFixed(1) + " cm" : "–");
    read.set("d", (P.mass * g / (P.foot / 1e4) / 1000).toFixed(1) + " kPa"); read.set("e", runner.stuck ? "you sink" : "you stay on top");
    ui.hud(F.kind === "oob" ? "Run fast: each foot strike jams the surface" : "Only a shear-thickening fluid can hold a runner up");
  }
}
let frame = 0;
ui.run(dt => { if (dt > 0) tick(dt); }, () => { draw(); if (frame++ % 6 === 0) charts(); });
set({}); ui.onLevel(ui.level);
ui.tip("Three views at the top of the controls: shear it, drop a ball, run across it. Speed up the stirring and watch the oobleck jam.", 7000);
