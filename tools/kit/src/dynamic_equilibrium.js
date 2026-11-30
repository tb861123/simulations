/* =====================================================================
   DYNAMIC EQUILIBRIUM
   A box of particles in which   A + B  ⇌  AB.
   Forward step: an A and a B that collide hard enough (energy along the
   line of centres above Ea,forward) stick together.
   Reverse step: each AB has, every instant, a chance of shaking apart
   that follows the Arrhenius factor exp(-Ea,reverse / T).
   Equilibrium is not put in by hand. It appears when the two rates,
   each set by the rules above, happen to balance.
   ===================================================================== */
const BW = 640, BH = 400;          // box size in model units (the piston can shrink the width)
const RA = 5, RB = 5, RAB = 7;     // particle radii

class Box {
  constructor(rand, o = {}) {
    this.r = rand; this.T = o.T || 1; this.EaF = o.EaF != null ? o.EaF : 2.5; this.EaR = o.EaR != null ? o.EaR : 4.5; this.W = o.W || BW;
    this.p = []; this.t = 0; this.fwd = 0; this.rev = 0; this.flash = [];
    this.add(0, o.nA != null ? o.nA : 70); this.add(1, o.nB != null ? o.nB : 70); this.add(2, o.nAB || 0);
  }
  // kind: 0 = A, 1 = B, 2 = AB.  Speeds come from the temperature (Maxwell–Boltzmann): ½mv² ~ T
  make(kind, x, y) { const m = kind === 2 ? 2 : 1, s = Math.sqrt(this.T / m); return { k: kind, m, x, y, vx: this.r.gauss() * s, vy: this.r.gauss() * s, a: this.r() * 6.28, w: (this.r() - .5) * .2 }; }
  add(kind, n) { for (let i = 0; i < n; i++) this.p.push(this.make(kind, 10 + this.r() * (this.W - 20), 10 + this.r() * (BH - 20))); }
  remove(kind, n) { for (let i = this.p.length - 1; i >= 0 && n > 0; i--) if (this.p[i].k === kind) { this.p.splice(i, 1); n--; } }
  count() { const c = [0, 0, 0]; for (const q of this.p) c[q.k]++; return c; }
  step(dt) {
    const P = this.p, W = this.W, T = this.T; this.t += dt;
    // move, bounce off the walls
    for (const q of P) {
      q.x += q.vx * dt * 60; q.y += q.vy * dt * 60; q.a += q.w; const rad = q.k === 2 ? RAB : RA;
      if (q.x < rad) { q.x = rad; q.vx = Math.abs(q.vx); } if (q.x > W - rad) { q.x = W - rad; q.vx = -Math.abs(q.vx); }
      if (q.y < rad) { q.y = rad; q.vy = Math.abs(q.vy); } if (q.y > BH - rad) { q.y = BH - rad; q.vy = -Math.abs(q.vy); }
    }
    // collisions between every pair
    const dead = new Set(), born = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i]; if (dead.has(a)) continue; const ra = a.k === 2 ? RAB : RA;
      for (let j = i + 1; j < P.length; j++) {
        const b = P[j]; if (dead.has(b)) continue; const dx = b.x - a.x, dy = b.y - a.y, R = ra + (b.k === 2 ? RAB : RB), d2 = dx * dx + dy * dy;
        if (d2 > R * R || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (vn >= 0) continue;   // already separating
        // FORWARD REACTION: an A meets a B. Is the collision energy (along the line of centres) above Ea?
        if (a.k + b.k === 1) {
          const mu = 0.5, E = 0.5 * mu * vn * vn;
          if (E > this.EaF) { const ab = this.make(2, (a.x + b.x) / 2, (a.y + b.y) / 2); ab.vx = (a.vx + b.vx) / 2; ab.vy = (a.vy + b.vy) / 2; dead.add(a); dead.add(b); born.push(ab); this.fwd++; this.flash.push({ x: ab.x, y: ab.y, t: 1, c: 0 }); break; }
        }
        // otherwise an ordinary elastic bounce (momentum and kinetic energy conserved)
        const imp = 2 * vn / (1 / a.m + 1 / b.m); a.vx += imp / a.m * nx; a.vy += imp / a.m * ny; b.vx -= imp / b.m * nx; b.vy -= imp / b.m * ny;
        const ov = (R - d) / 2; a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
      }
    }
    // REVERSE REACTION: each AB breaks up with probability  rate × dt,  rate = 3 exp(-Ea,reverse / T)
    const pr = 3 * Math.exp(-this.EaR / T) * dt;
    for (const q of P) if (q.k === 2 && !dead.has(q) && this.r() < pr) {
      const th = this.r() * 6.28, cx = Math.cos(th), cy = Math.sin(th), s = Math.sqrt(T) * .8;
      const a = this.make(0, q.x + cx * RA, q.y + cy * RA), b = this.make(1, q.x - cx * RA, q.y - cy * RA);
      a.vx = q.vx + cx * s; a.vy = q.vy + cy * s; b.vx = q.vx - cx * s; b.vy = q.vy - cy * s; dead.add(q); born.push(a, b); this.rev++; this.flash.push({ x: q.x, y: q.y, t: 1, c: 1 });
    }
    if (dead.size) this.p = P.filter(q => !dead.has(q)).concat(born);
    // thermostat: the box sits in a water bath that holds the temperature steady
    let ke = 0; for (const q of this.p) ke += 0.5 * q.m * (q.vx * q.vx + q.vy * q.vy);
    const Tnow = ke / (this.p.length || 1), f = Math.sqrt(1 + 0.1 * (T / (Tnow || T) - 1)); for (const q of this.p) { q.vx *= f; q.vy *= f; }
  }
  // Concentrations (particles per 10 000 square units) and the reaction quotient Q = [AB] / ([A][B])
  conc() { const c = this.count(), A = this.W * BH / 1e4; return c.map(n => n / A); }
  Q() { const c = this.conc(); return c[0] * c[1] > 0 ? c[2] / (c[0] * c[1]) : NaN; }
}
// Headless run for batch experiments: run to equilibrium, then average Q over the second half
function equilibrium(rand, o, tEnd = 100) { const b = new Box(rand, o); let q = 0, n = 0, ab = 0; for (let t = 0; t < tEnd; t += 1 / 30) { b.step(1 / 30); if (t > tEnd * .5) { const v = b.Q(); if (isFinite(v)) { q += v; n++; } ab += b.count()[2]; } } return { K: q / n, ab: ab / (tEnd * 15), box: b }; }

// ---------------------------------------------------------------- page
let box, hist, rateF = 0, rateR = 0, lastF = 0, lastR = 0, speed = 1; const S = {};
const COL = ["#5ad1ff", "#ffb454", "#c4a1ff"];
const ui = K.app({
  title: "Dynamic Equilibrium", subject: "Chemistry", blurb: "A + B ⇌ AB, particle by particle. Disturb it and watch Le Chatelier's principle emerge.",
  reset: () => restart(),
  levels: { std: "Standard (iGCSE)", adv: "Advanced (A level)", specs: { std: "Pearson Edexcel International GCSE Chemistry (4CH1) 3(c) Reversible reactions and equilibria: dynamic equilibrium in a closed system, and (Chemistry only) the effect of changing temperature, pressure and concentration on the position of equilibrium; catalysts do not move it.", adv: "Pearson Edexcel A level Chemistry (9CH0) Topic 10 Equilibrium I (dynamic equilibrium, Kc expressions, Le Chatelier) and Topic 11 Equilibrium II: Kc and Kp with units, partial pressures and mole fractions, the effect of temperature on K (only temperature changes K), and the link ΔS(total) = R ln K." } },
  missions: [
    { title: "What does 'dynamic' mean?", q: "Wait until the concentration lines go flat. Has the reaction stopped? Watch the flashes in the box and the <b>rates</b> chart.", hint: "The flashes never stop. At equilibrium the forward and reverse rates are equal (and not zero), so the amounts stay constant even though particles keep reacting.", setup: () => restart() },
    { title: "Start from the other side", q: "This box starts with only AB. Predict: will it end up with the same mixture as a box that starts with A and B?", hint: "Yes, with the same total atoms it reaches the same equilibrium from either direction. Compare the Q tile with the first investigation: Q settles at the same K.", setup: () => { restart({ nA: 0, nB: 0, nAB: 70 }); } },
    { title: "Add more A", q: "At equilibrium, press <b>+20 A</b>. Before you do: what will happen to the amounts of B and AB?", hint: "Extra A means more A–B collisions, so the forward rate jumps above the reverse rate. B falls and AB rises until the rates match again. Q dips below K, then climbs back to it.", setup: () => restart() },
    { title: "Squeeze it", q: "Drag the <b>Volume</b> slider down to compress the gas. Which side has fewer particles? Which way does the equilibrium move?", hint: "A + B (2 particles) ⇌ AB (1 particle). Compressing raises every concentration, which speeds up the forward (two-particle) step more than the reverse (one-particle) step, so more AB forms: the side with fewer particles.", setup: () => restart() },
    { title: "Heat an exothermic reaction", q: "Here the forward reaction is exothermic (look at the energy profile). Raise the temperature. Does the yield of AB go up or down? Does equilibrium arrive sooner or later?", hint: "Both rates rise, so equilibrium is reached sooner. The reverse step has the bigger activation energy, so it gains more from heating: the yield of AB falls. This is the Haber-process compromise.", setup: () => { restart(); } },
    { title: "Make it endothermic", q: "Swap the activation energies so that Ea(forward) is larger than Ea(reverse). Now what does heating do to the yield?", hint: "Now the forward step is endothermic and gains more from heating, so the yield of AB rises with temperature.", setup: () => { S.eaf.set(4.2, true); S.ear.set(2.6, true); S.T.set(1.2, true); restart(); } },
    { lvl: "adv", title: "Kc and its units", q: "At equilibrium, read [A], [B] and [AB]. Write the Kc expression and work out its value and units. Does it match the Q tile?", hint: "Kc = [AB] ÷ ([A][B]). Units: concentration ÷ (concentration × concentration) = concentration⁻¹ (here 'per particle per 10 000 square units'; for a real reaction, dm³ mol⁻¹). Q fluctuates around Kc because the box is small.", setup: () => restart() },
    { lvl: "adv", title: "Kp: squeeze and see", q: "Read the Kp tile and the mole fraction of AB. Now compress to 40%. What happens to each?", hint: "The mole fraction of AB rises (equilibrium moves to fewer particles), but Kp = p(AB) ÷ (p(A) × p(B)) stays the same (within the noise): changing pressure moves the position, not the constant. Only temperature changes K.", setup: () => restart() },
    { lvl: "adv", title: "Only temperature changes K", q: "Note Kc. Add 20 AB, then compress, then add a 'catalyst' (lower both Ea by 1). Finally raise the temperature. Which change alters Kc?", hint: "Concentration, pressure and catalyst changes all leave Kc unchanged once equilibrium returns. Raising the temperature lowers Kc for this exothermic reaction: ln K = −ΔH/RT + ΔS/R.", setup: () => restart() },
    { title: "A catalyst", q: "This reaction is slow. Lower <b>both</b> activation energies by the same amount, say 1.5 (that is what a catalyst does). What changes: the equilibrium position, or the time to reach it?", hint: "Only the time. K depends on the difference Ea(f) − Ea(r) = ΔH, which a catalyst does not change.", setup: () => { S.eaf.set(3.5, true); S.ear.set(5.5, true); S.T.set(1, true); restart(); } },
  ],
  batch: [
    { title: "Is K really constant?", question: "Do different starting mixtures give the same K?", how: "T = 1.0. The box starts with 140 atoms split differently between A + B and AB each time.", xLabel: "AB particles at the start (out of 70 possible)", yLabel: "K = [AB] / [A][B]", xs: [0, 14, 28, 42, 56, 70], reps: 5, yMin: 0,
      run: (x, r) => equilibrium(r, { nA: 70 - x, nB: 70 - x, nAB: x }).K, fit: true, note: "Only a hundred or so particles are in the box, so the numbers of A, B and AB fluctuate all the time. Real samples contain ~10²³ particles and the fluctuations are far too small to see. A flat best-fit line means K does not depend on the starting mixture." },
    { title: "K and temperature (exothermic)", question: "How does K change with temperature when ΔH is negative?", how: "Ea(forward) = 2.5, Ea(reverse) = 4.5, so ΔH = −2.0. Plotted as ln K against 1/T (a van 't Hoff plot).", xLabel: "1 / T", yLabel: "ln K", xs: [0.5, 0.6, 0.7, 0.8, 0.9, 1.0], reps: 5,
      run: (x, r) => Math.log(equilibrium(r, { T: 1 / x }, 120).K), fit: true, note: "The gradient of the best-fit line estimates −ΔH (in the model's units, with k = 1): expect about +1.2 to +1.5. It falls short of 2 because hot particles also collide more often (collision rate ∝ √T), which helps the forward step. A positive gradient here means K falls as T rises: the signature of an exothermic reaction." },
    { title: "Yield and pressure", question: "Does squeezing the box give more AB?", how: "T = 1.0, 70 A + 70 B. The box width is changed; yield = percentage of A that ends up as AB.", xLabel: "volume (% of full box)", yLabel: "yield of AB (%)", xs: [30, 45, 60, 75, 90, 100], reps: 5,
      run: (x, r) => equilibrium(r, { W: BW * x / 100 }).ab / 70 * 100, theory: v => { const k = 0.37 / (BW * BH / 1e4 * v / 100), y = (-1 + Math.sqrt(1 + 280 * k)) / (2 * k); return (70 - y) / 70 * 100; }, theoryLabel: "K stays at 0.37",
      note: "The theory line keeps K = [AB]/([A][B]) fixed at 0.37 (the value 'Is K really constant?' finds) and solves for the yield at each volume: x/V ÷ ((70 − x)/V)² = K. Squeezing raises all three concentrations, the bottom of the fraction more than the top, so the mixture must make more AB to keep K the same: Le Chatelier's principle, worked out. The count of AB wanders up and down around its equilibrium value, so each run's time-average is slightly different." },
    { lvl: "adv", title: "Kp when the box is squeezed", question: "Does Kp change when the total pressure changes?", how: "T = 1.0, 70 A + 70 B; Kp = p(AB)/(p(A)p(B)) averaged over the second half of each run, at each volume.", xLabel: "volume (% of full box)", yLabel: "Kp (model units)", xs: [40, 55, 70, 85, 100], reps: 5, yMin: 0, fit: true,
      run: (x, r) => equilibrium(r, { W: BW * x / 100 }).K / 1, note: "Flat within the scatter: squeezing raises the mole fraction of AB but leaves Kp alone. (At T = 1, Kp = Kc in these units.)" },
    { title: "Fluctuations at equilibrium", question: "How much does the amount of AB wobble?", how: "One box, default settings, sampled once at the end of each of many runs.", xLabel: "", yLabel: "number of AB particles at t = 60", reps: 150, bins: 18,
      run: (x, r) => { const b = new Box(r); for (let t = 0; t < 60; t += 1 / 30) b.step(1 / 30); return b.count()[2]; }, note: "Equilibrium is a balance of random events, so the count is a distribution, not one number. The relative size of the wobble shrinks like 1/√N as the number of particles grows." },
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "4CH1 3(c)", text: "Reversible reactions in a closed system reach dynamic equilibrium: the forward and reverse reactions keep going at the same rate, so the amounts stay constant." },
      { lvl: "std", tag: "4CH1 3(c)", text: "Le Chatelier: increasing concentration, pressure or temperature shifts the equilibrium in the direction that opposes the change (fewer gas molecules; the endothermic direction). A catalyst speeds both reactions equally: equilibrium is reached sooner but not moved." },
      { lvl: "adv", tag: "9CH0 10", text: "Kc = [products]^coefficients ÷ [reactants]^coefficients, at equilibrium. For A + B ⇌ AB, Kc = [AB] ÷ [A][B], units dm³ mol⁻¹. Solids and pure liquids are left out of K for heterogeneous equilibria." },
      { lvl: "adv", tag: "9CH0 11", text: "Kp uses partial pressures: p(X) = mole fraction of X × total pressure. For A + B ⇌ AB, Kp = p(AB) ÷ (p(A) p(B)), units atm⁻¹ or kPa⁻¹." },
      { lvl: "adv", tag: "9CH0 11", text: "Only temperature changes K. For an exothermic forward reaction K falls as T rises. Concentration, pressure and catalysts change the position or the rate, not K." },
      { lvl: "adv", tag: "9CH0 13", text: "ΔS(total) = R ln K: a large K means a large positive total entropy change. ln K against 1/T is a straight line of gradient −ΔH/R." }
    ],
    questions: [
      { lvl: "std", marks: 2, q: "What is meant by a <b>dynamic</b> equilibrium?", ans: "<ul><li>the forward and reverse reactions are both still happening</li><li>at the same rate, so the amounts (concentrations) of reactants and products stay constant (in a closed system)</li></ul>" },
      { lvl: "std", marks: 2, q: "A catalyst is added to the equilibrium mixture. State its effect on the position of equilibrium and on the time taken to reach equilibrium.", ans: "<ul><li>no effect on the position (the yield is unchanged): it speeds up the forward and reverse reactions equally</li><li>equilibrium is reached more quickly</li></ul>" },
      { lvl: "std", marks: 3, q: "The forward reaction A + B ⇌ AB is exothermic. Predict and explain the effect on the yield of AB of increasing the temperature.", ans: "<ul><li>the yield decreases</li><li>equilibrium shifts in the endothermic direction to oppose the rise in temperature</li><li>the endothermic direction is the reverse reaction</li></ul>" },
      { lvl: "std", marks: 2, q: "Explain why increasing the pressure increases the yield of AB.", ans: "<ul><li>there are fewer gas particles on the right (1 against 2)</li><li>equilibrium shifts to the side with fewer particles to reduce the pressure</li></ul>" },
      { lvl: "adv", marks: 3, q: () => { const c = box ? box.conc() : [1, 1, 1]; return `At equilibrium the concentrations are [A] = ${c[0].toFixed(2)}, [B] = ${c[1].toFixed(2)} and [AB] = ${c[2].toFixed(2)} (units per area). Calculate Kc and give its units.`; }, ans: () => { const c = box ? box.conc() : [1, 1, 1]; return `<ul><li>Kc = [AB] ÷ ([A][B]) = ${c[2].toFixed(2)} ÷ (${c[0].toFixed(2)} × ${c[1].toFixed(2)})</li><li>= ${K.sig(c[2] / (c[0] * c[1]), 2)}</li><li>units: concentration⁻¹ (dm³ mol⁻¹ for a real solution)</li></ul>`; } },
      { lvl: "adv", marks: 3, q: "0.50 mol of A and 0.50 mol of B are mixed in a 1.0 dm³ flask. At equilibrium there are 0.20 mol of AB. Calculate Kc for A + B ⇌ AB and give its units.", ans: "<ul><li>at equilibrium: A = B = 0.50 − 0.20 = 0.30 mol (in 1.0 dm³, so 0.30 mol dm⁻³); AB = 0.20 mol dm⁻³</li><li>Kc = 0.20 ÷ (0.30 × 0.30) = 2.2</li><li>units: dm³ mol⁻¹</li></ul>" },
      { lvl: "adv", marks: 3, q: "The forward reaction is exothermic. Explain what happens to Kc, and to the equilibrium yield of AB, when the temperature is raised.", ans: "<ul><li>Kc decreases (only temperature changes K)</li><li>the reverse (endothermic) reaction is favoured, so the equilibrium concentrations change until the ratio [AB]/([A][B]) equals the new, smaller Kc</li><li>so the yield of AB falls</li></ul>" },
      { lvl: "adv", marks: 3, q: "For N₂ + 3H₂ ⇌ 2NH₃ at equilibrium, the partial pressures are p(N₂) = 50, p(H₂) = 150 and p(NH₃) = 20 atm. Calculate Kp with units.", ans: "<ul><li>Kp = p(NH₃)² ÷ (p(N₂) × p(H₂)³)</li><li>= 400 ÷ (50 × 3.375 × 10⁶) = 2.37 × 10⁻⁶</li><li>atm⁻²</li></ul>" }
    ]
  },
  notes: `<h3>The rules</h3><ul><li>Particles are hard discs moving in 2-D. Their speeds follow the Maxwell–Boltzmann distribution for the set temperature.</li><li><b>Forward:</b> when A hits B, they join if the collision energy along the line of centres exceeds <code>Ea(forward)</code>.</li><li><b>Reverse:</b> each AB breaks up at a rate <code>3·exp(−Ea(reverse)/T)</code>.</li><li>ΔH = Ea(forward) − Ea(reverse).</li></ul>
  <h3>What you can measure</h3><p>Concentration = particles per 10 000 square units. <code>Q = [AB] / ([A][B])</code>; at equilibrium Q = Kc.</p><p>Pressure (A level): the particles behave as an ideal 2-D gas, so the pressure is p = (total concentration) × T in model units, and each partial pressure is p(X) = c(X) × T = mole fraction × total pressure. Then Kp = p(AB) ÷ (p(A) p(B)) = Kc ÷ T.</p>
  <h3>Assumptions and simplifications</h3><ul><li>Two dimensions, a few hundred particles at most: so you see fluctuations that a real mole-sized sample hides.</li><li>A thermostat (a "water bath") holds the temperature, so the heat released or absorbed by the reaction does not warm or cool the box.</li><li>Energy units are arbitrary, with Boltzmann's constant set to 1.</li><li>Particles are structureless: no orientation requirement for a successful collision.</li><li>The reverse step is a simple probability per second, not a collision-activated break-up.</li><li>Ideal behaviour: no attractions between particles.</li></ul>`,
});
let g = ui.group("Conditions");
S.T = K.slider(g, { label: "Temperature", min: 0.5, max: 2, step: 0.05, value: 1, fmt: v => v.toFixed(2), on: v => box.T = v });
S.V = K.slider(g, { label: "Volume", min: 30, max: 100, step: 1, value: 100, unit: "%", on: v => { box.W = BW * v / 100; for (const q of box.p) if (q.x > box.W - 8) q.x = box.W - 8 - Math.random() * 20; } });
g = ui.group("Add or remove");
for (const [k, name] of [[0, "A"], [1, "B"], [2, "AB"]]) { const r = K.row(g); const cvar = `color-mix(in srgb, var(--s${[0, 1, 4][k]}) 65%, var(--text))`; /* the species colour, nudged towards the text colour so it stays readable in both themes */ K.btn(r, `+20 ${name}`, () => box.add(k, 20)).style.color = cvar; K.btn(r, `−20 ${name}`, () => box.remove(k, 20)).style.color = cvar; }
g = ui.group("Energy profile");
// ---- Sharp stage text (K.labels) ----
// Words drawn on the stage go into a layer of real web text over the canvas (K.labels), so they stay crisp when the
// page is zoomed or projected, and fade out from under the heads-up box. The text helper still sets the canvas font,
// so measureText keeps working for layouts. Words painted into offscreen pictures, or turned on their side, stay as
// canvas text. Labels are only a picture: nothing the model calculates reads them.
const LABS = new Map();                                                                  // stage drawing context -> its label layer
function stageLabels(cv) { const lab = K.labels(cv); LABS.set(cv.ctx, { lab, cv }); return lab; }
function labFrame(cv) { const S = LABS.get(cv.ctx); if (S) { S.lab.begin(); queueMicrotask(() => S.lab.end()); } }   // at the start of each stage drawing
const LAB_AL = { left: "left", start: "left", center: "center", right: "right", end: "right" }, LAB_BL = { alphabetic: "alphabetic", middle: "middle", top: "top", hanging: "top", bottom: "bottom", ideographic: "bottom" };
function labRGB(col) { let m = /^#([0-9a-f]{6})$/i.exec(col); if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255, 1]; } m = /^rgba?\(([^)]+)\)$/.exec(col); if (m) { const p = m[1].split(",").map(Number); return [p[0], p[1], p[2], p[3] ?? 1]; } return null; }
function putText(c, s, x, y) {
  const S = LABS.get(c), m = c.getTransform();
  if (!S || m.a <= 0 || m.d <= 0 || Math.abs(m.b) > 1e-6 || Math.abs(m.c) > 1e-6) { c.fillText(s, x, y); return; }   // not the stage, or turned: canvas text
  if (c.globalAlpha < 0.02) return;
  const d = S.cv.dpr, k = m.a / d, rgb = labRGB(typeof c.fillStyle === "string" ? c.fillStyle : "#e9eef8") || [233, 238, 248, 1], a = rgb[3] * c.globalAlpha;
  const col = a < 0.999 ? `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a.toFixed(3)})` : `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
  const el = S.lab.put((m.a * x + m.e) / d, (m.d * y + m.f) / d, String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"),
    { font: Math.abs(k - 1) < 0.01 ? c.font : c.font.replace(/([\d.]+)px/, (_, v) => (v * k).toFixed(1) + "px"), color: col, align: LAB_AL[c.textAlign], base: LAB_BL[c.textBaseline] });
  // dark words (on a pale part of the picture) get a pale halo instead of the default dark one
  const sh = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255 < 0.4 ? "0 0 3px rgba(255,255,255,.85)" : ""; if (el._sh !== sh) { el._sh = sh; el.style.textShadow = sh; }
}
const prof = K.$("div"); prof.style.cssText = "height:120px;position:relative;margin-bottom:8px;border:1px solid var(--line);border-radius:10px;overflow:hidden"; g.append(prof); const pc = K.canvas(prof); stageLabels(pc);   // the energy profile's words are sharp labels too
S.eaf = K.slider(g, { label: "Ea (forward)", min: 0.5, max: 6, step: 0.1, value: 2.5, fmt: v => v.toFixed(1), on: v => box.EaF = v });
S.ear = K.slider(g, { label: "Ea (reverse)", min: 0.5, max: 6, step: 0.1, value: 4.5, fmt: v => v.toFixed(1), on: v => box.EaR = v });
g = ui.group("Live numbers");
const read = K.readout(g, [["a", "[A]"], ["b", "[B]"], ["ab", "[AB]"], ["q", "Q = [AB]/[A][B]"], ["kp", "Kp = p(AB)/p(A)p(B)"], ["x", "mole fraction of AB"], ["dh", "ΔH"], ["t", "time"]]);
S.speed = K.slider(g, { label: "Speed", min: 1, max: 8, step: 1, value: 1, fmt: v => v + "×", on: v => speed = v });
ui.headerSpeed(S.speed);   // playback speed lives in the header, beside Pause and Reset

function restart(o) {
  box = new Box(K.rng(Date.now()), Object.assign({ T: S.T.value, EaF: S.eaf.value, EaR: S.ear.value, W: BW * S.V.value / 100 }, o || {}));
  hist = { a: [], b: [], ab: [], f: [], r: [], q: [] }; lastF = lastR = rateF = rateR = 0; nextSample = 0;
}
let nextSample = 0;
const chC = K.chart(ui.dock, { title: "Concentrations", xLabel: "time", yLabel: "particles per unit area", yMin: 0 });
const chR = K.chart(ui.dock, { title: "Reaction rates", xLabel: "time", yLabel: "rate", yMin: 0 });
const cv = ui.canvas();
stageLabels(cv);   // sharp text labels over the stage (K.labels)
/* ---- Artwork helpers (look only: nothing here changes the model) ----
   Shading with gradients is slow if it is redone every frame, so each picture is painted ONCE into a small
   hidden canvas (a "sprite", cached by the kit's K.fx.sprite) and then stamped with drawImage wherever it is
   needed. Light comes from the top left: balls are bright there and dark at the far edge, and things cast a
   soft shadow down and to the right, which makes them look solid without any 3D. */
const ART = {
  // a sprite w × h CSS pixels, painted by paint(ctx, w, h) with (0, 0) at its centre (cached by key and size)
  get(key, w, paint, h = w) { return K.fx.sprite(key + "|" + w.toFixed(1) + "x" + h.toFixed(1), w, h, (x) => { x.translate(w / 2, h / 2); paint(x, w, h); }); },
  // stamp sprite s centred at (x, y), turned through angle a (its size is the size it was made at, times k)
  put(c, s, x, y, a = 0, k = 1) { const w = s.cw * k, h = s.ch * k; if (a) { c.save(); c.translate(x, y); c.rotate(a); c.drawImage(s, -w / 2, -h / 2, w, h); c.restore(); } else c.drawImage(s, x - w / 2, y - h / 2, w, h); }
};
// mix two "#rrggbb" colours: t = 0 gives a, t = 1 gives b
function mixCol(a, b, t) { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return "rgb(" + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",") + ")"; }
// a shaded ball (an atom, an ion, a small molecule) drawn into another picture, centred on (0, 0)
function paintBall(x, r, col) { const s = K.fx.ball(col, r, { shadow: 0 }); x.drawImage(s, -s.half, -s.halfY, s.cw, s.ch); }
// a soft round shadow, to draw under a thing, a little down and to the right of it
function paintShadow(x, w, h = w) { const g = x.createRadialGradient(0, 0, 0, 0, 0, w / 2); g.addColorStop(0, "rgba(0,0,0,0.45)"); g.addColorStop(0.6, "rgba(0,0,0,0.18)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.scale(1, h / w); x.fillStyle = g; x.fillRect(-w / 2, -w / 2, w, w); }
// soft out-of-focus blobs (far-away particles or cells) scattered over a rectangle: gives a liquid or tissue depth
function paintBokeh(x, bx, by, bw, bh, n, rgb, seed = 7) { const rr = K.rng(seed); for (let k = 0; k < n; k++) { const px = bx + rr() * bw, py = by + rr() * bh, r = 6 + rr() * 22, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${rgb},${0.04 + rr() * 0.06})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); } }

function drawProfile() { labFrame(pc);   // energy against reaction coordinate: reactants, the hump (activation energy), products
  const c = pc.ctx, w = pc.w, h = pc.h; c.clearRect(0, 0, w, h); const ef = S.eaf.value, er = S.ear.value, dH = ef - er;
  const top = Math.max(ef, ef - dH) , y0 = Math.max(0, -dH), sc = (h - 34) / (Math.max(ef, er) + .2), Y = e => h - 14 - (e + y0) * sc;
  c.strokeStyle = K.cssVar("--text"); c.lineWidth = 2; c.beginPath(); c.moveTo(8, Y(0)); c.lineTo(w * .28, Y(0)); c.bezierCurveTo(w * .42, Y(0), w * .42, Y(ef), w * .5, Y(ef)); c.bezierCurveTo(w * .58, Y(ef), w * .58, Y(dH), w * .72, Y(dH)); c.lineTo(w - 8, Y(dH)); c.stroke();
  c.font = "11px Segoe UI,sans-serif"; c.fillStyle = COL[0]; c.textAlign = "left"; putText(c, "A + B", 10, Y(0) - 5); c.fillStyle = COL[2]; c.textAlign = "right"; putText(c, "AB", w - 10, Y(dH) - 5);
  c.fillStyle = K.cssVar("--muted"); c.textAlign = "center"; putText(c, dH < 0 ? "exothermic →" : dH > 0 ? "endothermic →" : "ΔH = 0", w / 2, h - 3);
  // the dashed line shows the typical thermal energy at this temperature
  c.setLineDash([3, 3]); c.strokeStyle = K.cssVar("--warn"); c.beginPath(); c.moveTo(8, Y(box.T)); c.lineTo(w * .3, Y(box.T)); c.stroke(); c.setLineDash([]); c.fillStyle = K.cssVar("--warn"); c.textAlign = "left"; putText(c, "typical energy", 10, Y(box.T) - 3);
}
function draw() { labFrame(cv);   // a new frame of stage labels
  const c = cv.ctx, s = Math.min((cv.w - 40) / BW, (cv.h - 40) / BH), ox = (cv.w - BW * s) / 2, oy = (cv.h - BH * s) / 2;
  // background and the empty box (with a faint back wall, so it looks like a 3D container): painted once per size
  const bw = BW * s, bh = BH * s;
  c.drawImage(K.fx.sprite("debg|" + cv.w + "x" + cv.h, cv.w, cv.h, (x) => {
    const bg = x.createRadialGradient(cv.w / 2, cv.h / 2, 50, cv.w / 2, cv.h / 2, cv.w * .7); bg.addColorStop(0, "#0e1830"); bg.addColorStop(1, "#050810"); x.fillStyle = bg; x.fillRect(0, 0, cv.w, cv.h);
    const ins = x.createRadialGradient(ox + bw * 0.45, oy + bh * 0.4, 10, ox + bw / 2, oy + bh / 2, Math.hypot(bw, bh) * 0.6); ins.addColorStop(0, "rgba(40,70,130,0.35)"); ins.addColorStop(1, "rgba(5,10,25,0.5)"); x.fillStyle = ins; x.fillRect(ox, oy, bw, bh);
    x.save(); x.beginPath(); x.rect(ox, oy, bw, bh); x.clip(); paintBokeh(x, ox, oy, bw, bh, 25, "140,180,255", 6);
    const d = 0.1 * Math.min(bw, bh); x.strokeStyle = "rgba(120,150,210,0.12)"; x.lineWidth = 1; x.strokeRect(ox + d, oy + d, bw - 2 * d, bh - 2 * d); for (const [a, b, e, f] of [[ox, oy, ox + d, oy + d], [ox + bw, oy, ox + bw - d, oy + d], [ox, oy + bh, ox + d, oy + bh - d], [ox + bw, oy + bh, ox + bw - d, oy + bh - d]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(e, f); x.stroke(); }
    x.restore(); x.strokeStyle = "rgba(90,120,180,0.45)"; x.lineWidth = 5; x.strokeRect(ox, oy, bw, bh); x.strokeStyle = "#5a73a8"; x.lineWidth = 1.5; x.strokeRect(ox, oy, bw, bh);
  }), 0, 0, cv.w, cv.h);
  if (box.W < BW - 1) { const px = ox + box.W * s;
    c.fillStyle = "rgba(0,0,0,0.5)"; c.fillRect(px, oy, (BW - box.W) * s, bh);                                     // behind the piston: no gas
    const gp = c.createLinearGradient(px, 0, px + 14, 0); gp.addColorStop(0, "#c5d3ee"); gp.addColorStop(0.35, "#8ea3c9"); gp.addColorStop(1, "#3a4868"); c.fillStyle = gp; c.fillRect(px, oy, 14, bh);   // a shiny metal piston
    const rg = c.createLinearGradient(0, oy + bh / 2 - 8, 0, oy + bh / 2 + 8); rg.addColorStop(0, "#5d6f96"); rg.addColorStop(0.4, "#9aaed4"); rg.addColorStop(1, "#27324d"); c.fillStyle = rg; c.fillRect(px + 14, oy + bh / 2 - 8, (BW - box.W) * s - 14, 16); }
  // reaction flashes: cyan-white = bond made, pink = bond broken
  box.flash = box.flash.filter(f => f.t > 0);
  c.globalCompositeOperation = "lighter";     // flashes are ready-made glow sprites (K.fx.glow), added like light and faded out
  for (const f of box.flash) { const x = ox + f.x * s, y = oy + f.y * s, r = (1.3 - f.t) * 22 * s, g = K.fx.glow(f.c ? "#ff78a0" : "#d2ffff", 6, { halo: 3 }); K.fx.stamp(c, g, x, y, K.clamp(f.t * (f.c ? .8 : .9), 0, 1), Math.max(0.2, r / (g.cw / 2))); f.t -= 0.07; }
  c.globalCompositeOperation = "source-over";
  // particles (shaded spheres); AB is drawn as an A and a B stuck together
  // (each is a ready-made shaded sphere from K.fx.ball, so nothing is shaded afresh each frame)
  const ball = (x, y, r, col) => K.fx.stamp(c, K.fx.ball(col, r, { shadow: 0.3 }), x, y);
  c.save(); c.beginPath(); c.rect(ox, oy, box.W * s, bh); c.clip();
  for (const q of box.p) { const x = ox + q.x * s, y = oy + q.y * s; if (q.k === 2) { c.strokeStyle = COL[2]; c.lineWidth = 2; c.beginPath(); c.arc(x, y, RAB * 1.35 * s, 0, 6.3); c.stroke(); const dx = Math.cos(q.a) * RA * .75 * s, dy = Math.sin(q.a) * RA * .75 * s;
      c.strokeStyle = "#dfe6f3"; c.lineWidth = Math.max(1.5, RA * s * 0.5); c.beginPath(); c.moveTo(x - dx, y - dy); c.lineTo(x + dx, y + dy); c.stroke();      // the bond between A and B
      ball(x - dx, y - dy, RA * s, COL[0]); ball(x + dx, y + dy, RA * s, COL[1]); } else ball(x, y, RA * s, COL[q.k]); }
  c.restore(); K.fx.vignette(c, cv.w, cv.h, 0.35);
  const n = box.count(); ui.hud(`<span style="color:${COL[0]}">● A ${n[0]}</span> &nbsp; <span style="color:${COL[1]}">● B ${n[1]}</span> &nbsp; <span style="color:${COL[2]}">●● AB ${n[2]}</span>`);
}
let frame = 0;
ui.run(dt => {
  for (let k = 0; k < speed; k++) box.step(1 / 30);
  if (box.t >= nextSample) { // sample twice per time unit
    nextSample = box.t + 0.5; const c = box.conc();
    rateF += ((box.fwd - lastF) / 0.5 - rateF) * .25; rateR += ((box.rev - lastR) / 0.5 - rateR) * .25; lastF = box.fwd; lastR = box.rev;
    hist.a.push([box.t, c[0]]); hist.b.push([box.t, c[1]]); hist.ab.push([box.t, c[2]]); hist.f.push([box.t, rateF]); hist.r.push([box.t, rateR]);
    for (const k in hist) if (hist[k].length > 600) hist[k].shift();
  }
}, () => {
  draw(); if (frame++ % 4) return; drawProfile();
  chC.draw([{ pts: hist.a, color: COL[0], label: "A", dash: [7, 5], width: 2.4 }, { pts: hist.b, color: COL[1], label: "B" }, { pts: hist.ab, color: COL[2], label: "AB" }]);
  chR.draw([{ pts: hist.f, color: "#7ee787", label: "forward (A + B → AB)" }, { pts: hist.r, color: "#ff7b9c", label: "reverse (AB → A + B)" }]);
  const c = box.conc(), q = box.Q(); read.set("a", c[0].toFixed(2)); read.set("b", c[1].toFixed(2)); read.set("ab", c[2].toFixed(2)); read.set("q", isFinite(q) ? q.toFixed(2) : "–"); read.set("dh", (S.eaf.value - S.ear.value).toFixed(1)); const adv = ui.level === "adv", ntot = c[0] + c[1] + c[2]; read.set("kp", adv && isFinite(q) ? (q / box.T).toFixed(2) : adv ? "–" : "A level"); read.set("x", adv && ntot > 0 ? (c[2] / ntot).toFixed(2) : adv ? "–" : "A level"); read.set("t", box.t.toFixed(0));
});
restart();
ui.tip("Bright flash = bond made · pink flash = bond broken · open Investigate for things to try");
