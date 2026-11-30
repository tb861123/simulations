/* =====================================================================
   ELECTROCHEMICAL CELLS
   A more reactive metal gives its electrons to the ions of a less
   reactive metal: DISPLACEMENT (Zn + Cu²⁺ → Zn²⁺ + Cu). The metal is
   OXIDISED (loses electrons), the ions are REDUCED (gain electrons):
   OIL RIG. Done in one beaker the energy comes out as heat.
   Separate the two halves and join them with a wire and a salt bridge,
   and the electrons must go round the circuit: a CELL. The bigger the
   difference in reactivity, the bigger the voltage.
   At A level each half-cell has a STANDARD ELECTRODE POTENTIAL E°
   (measured against the standard hydrogen electrode, 298 K, 1 mol dm⁻³,
   100 kPa):    E°cell = E°(positive electrode) − E°(negative electrode)
   A positive E°cell means the reaction is feasible (though it may be
   too slow to see). Concentration changes E (the Nernst equation).
   ===================================================================== */
const whole = f => v => Math.abs(v - Math.round(v)) < 0.01 ? f(v) : "";
const F = 96485, Rg = 8.314;
// standard electrode potentials (V, 298 K): [symbol, label, E°, electrons, oxidised form, reduced form, type]
const COUPLES = {
  Li: ["Li⁺/Li", -3.04, 1, "Li⁺", "Li", "metal"], K: ["K⁺/K", -2.93, 1, "K⁺", "K", "metal"], Mg: ["Mg²⁺/Mg", -2.37, 2, "Mg²⁺", "Mg", "metal"], Al: ["Al³⁺/Al", -1.66, 3, "Al³⁺", "Al", "metal"],
  Zn: ["Zn²⁺/Zn", -0.76, 2, "Zn²⁺", "Zn", "metal"], Fe: ["Fe²⁺/Fe", -0.44, 2, "Fe²⁺", "Fe", "metal"], Ni: ["Ni²⁺/Ni", -0.25, 2, "Ni²⁺", "Ni", "metal"], Pb: ["Pb²⁺/Pb", -0.13, 2, "Pb²⁺", "Pb", "metal"],
  H: ["H⁺/H₂ (SHE)", 0.00, 2, "2H⁺", "H₂", "gas"], Cu: ["Cu²⁺/Cu", 0.34, 2, "Cu²⁺", "Cu", "metal"], I: ["I₂/I⁻", 0.54, 2, "I₂", "2I⁻", "pt"], Fe3: ["Fe³⁺/Fe²⁺", 0.77, 1, "Fe³⁺", "Fe²⁺", "pt"],
  Ag: ["Ag⁺/Ag", 0.80, 1, "Ag⁺", "Ag", "metal"], Br: ["Br₂/Br⁻", 1.09, 2, "Br₂", "2Br⁻", "pt"], O2: ["O₂/H₂O", 1.23, 4, "O₂ + 4H⁺", "2H₂O", "gas"], Cr: ["Cr₂O₇²⁻/Cr³⁺", 1.33, 6, "Cr₂O₇²⁻", "2Cr³⁺", "pt"],
  Cl: ["Cl₂/Cl⁻", 1.36, 2, "Cl₂", "2Cl⁻", "gas"], Mn: ["MnO₄⁻/Mn²⁺", 1.51, 5, "MnO₄⁻", "Mn²⁺", "pt"]
};
// electrode potential at concentration c (mol dm⁻³) of the oxidised form, temperature T (K): the Nernst equation (beyond 9CH0)
const Eof = (k, c = 1, T = 298) => COUPLES[k][1] + (Rg * T / (COUPLES[k][2] * F)) * Math.log(Math.max(1e-9, c));
// ---- displacement ----
const DHF = { Mg: -466.9, Zn: -153.9, Fe: -89.1, Cu: 64.8, Ag: 105.6 };   // enthalpy of formation of the aqueous ion, kJ mol⁻¹
const SALT = { Mg: "MgSO₄", Zn: "ZnSO₄", Fe: "FeSO₄", Cu: "CuSO₄", Ag: "AgNO₃" }, METALS = ["Mg", "Zn", "Fe", "Cu", "Ag"];
// ΔH for metal X with the ions of Y (per mole of Y ions for 2+, per 2 mol for Ag⁺): positive means no reaction
function dispDH(X, Y) { const nY = Y === "Ag" ? 2 : 1; return DHF[X] - nY * DHF[Y]; }   // X + Y²⁺ → X²⁺ + Y (or X + 2Ag⁺ → X²⁺ + 2Ag)
const reacts = (X, Y) => COUPLES[X][1] < COUPLES[Y][1] - 0.05;
// the "no heat lost" rise: 25 cm³ of 0.50 mol dm⁻³ (0.0125 mol of ions; metal in excess); heat capacity 110 J K⁻¹
function riseNoLoss(X, Y) { if (!reacts(X, Y)) return 0; const n = Y === "Ag" ? 0.0125 / 2 : 0.0125; return -dispDH(X, Y) * 1000 * n / 110; }
// ---- simple cells in salt water (galvanic series, V against a calomel reference) ----
const GAL = { Mg: -1.60, Zn: -1.03, Al: -0.79, Fe: -0.61, Pb: -0.50, Cu: -0.34, Ag: -0.13, C: 0.25 }, GNAME = { Mg: "magnesium", Zn: "zinc", Al: "aluminium", Fe: "iron", Pb: "lead", Cu: "copper", Ag: "silver", C: "graphite" };
// ---- fuel cell (10 cm²): voltage against current density j (A cm⁻²) ----
const fuelV = j => Math.max(0, 1.229 - 0.05 * Math.log((j + 0.003) / 0.0001) - 0.15 * j + 0.05 * Math.log(Math.max(1e-6, 1 - j / 1.4)));
const liV = soc => 3.7 + 0.5 * (soc - 0.5) - 0.6 * Math.exp(-soc / 0.05) + 0.25 * Math.exp(-(1 - soc) / 0.08);
// ---- CP10: a student's reading of a cell (realistic errors) ----
function reading(kNeg, kPos, o, r) {
  let emf = Eof(kPos, o.cPos * (1 + 0.05 * r.gauss()), o.T) - Eof(kNeg, o.cNeg * (1 + 0.05 * r.gauss()), o.T) + 0.006 * r.gauss();
  if (!o.clean) for (const k of [kNeg, kPos]) if (COUPLES[k][5] === "metal") emf += (k === kNeg ? -1 : 1) * 0.04 * r();   // oxide films make metals look less reactive
  if (kNeg === "Mg") emf -= 0.7; if (kNeg === "Al") emf -= 1.0;   // magnesium and aluminium never reach E° (oxide layer)
  if (!o.bridge) emf = 0; if (o.meter === "coil") emf *= 1000 / (1000 + 2000);
  return Math.round((emf + 0.005 * r.gauss()) * 100) / 100;
}
// ---- redox titrations ----
const TIT = { mn: { name: "iron(II) with manganate(VII)", titrant: "0.0200 mol dm⁻³ KMnO₄", ratio: 5, cT: 0.02, analyte: "Fe²⁺" }, thio: { name: "iodine with thiosulfate", titrant: "0.100 mol dm⁻³ Na₂S₂O₃", ratio: 0.5, cT: 0.1, analyte: "I₂" } };
// concentration of the flask's analyte from a titre: moles titrant × ratio ÷ 25.0 cm³
const concFrom = (kind, titre) => TIT[kind].cT * titre / 1000 * TIT[kind].ratio / 0.025;
function studentTitre(kind, c, r, careful = true) { const pip = 25.0 + 0.06 * r.gauss(), true_ = c * pip / 1000 / TIT[kind].ratio / TIT[kind].cT * 1000; const drop = 0.05, over = careful ? r() * drop : r() * 0.4; return Math.round((true_ + over) / 0.05) * 0.05; }

// ---------------- The page ----------------
const DEF = { view: "disp", X: "Zn", Y: "Cu", form: "powder", e1: "Zn", e2: "Cu", ncell: 1, load: "meter", neg: "Zn", pos: "Cu", cNeg: 1, cPos: 1, T: 298, meter: "hi", clean: true, bridge: true, fuel: "acid", j: 0.3, li: "dis", kind: "mn", speed: 1 };
const P = Object.assign({}, DEF);
let rnd = K.rng(Date.now() % 9973 + 15), run = true, D = null, grid = {}, recorded = [], reads = [], soc = 1, tit = null, titres = [], tAnim = 0;
const ui = K.app({
  title: "Electrochemical Cells", subject: "Chemistry",
  blurb: "Displacement and the reactivity series, simple cells, half-cells and E°, fuel and storage cells, and redox titrations",
  reset: () => set({}),
  levels: { std: "Standard (iGCSE)", adv: "Advanced (A level)", specs: { std: "Pearson Edexcel International GCSE Chemistry (4CH1) 2(d) Reactivity series: displacement reactions, deducing the order of reactivity, oxidation and reduction (and 3(a): displacement is exothermic). Simple cells and the hydrogen fuel cell may go beyond 4CH1: check.", adv: "Pearson Edexcel A level Chemistry (9CH0) Topic 14 Redox II: half-cells, salt bridge, standard hydrogen electrode and standard conditions, E°cell = E°(+) − E°(−), feasibility and its limits, fuel and storage cells, redox titrations (manganate(VII), iodine–thiosulfate), Core Practical 10. Nernst and ΔG = −nFE are extensions." } },
  missions: [
    { title: "Displacement", q: "Put zinc powder in copper(II) sulfate. What do you see? Write the ionic equation and say what is oxidised.", hint: "The blue fades, a brown coating forms and the temperature rises. Zn + Cu²⁺ → Zn²⁺ + Cu. Zinc loses electrons (oxidised); copper ions gain them (reduced).", setup() { set({ view: "disp", X: "Zn", Y: "Cu" }); } },
    { title: "Order of reactivity", q: "Do every metal with every solution (▦ Do them all). Use the results grid to put the five metals in order.", hint: "A metal displaces any metal below it: Mg > Zn > Fe > Cu > Ag. The more reactions a metal gives, the more reactive it is; the bigger the temperature rise, the bigger the difference.", setup() { set({ view: "disp" }); doAll(); } },
    { title: "A simple cell", q: "Put zinc and copper in salt water joined through a voltmeter. Which way do electrons flow? Which metal is the negative terminal?", hint: "Electrons flow from the more reactive metal (zinc, the negative terminal, which dissolves) through the wire to copper. About 0.7 V in salt water.", setup() { set({ view: "simple", e1: "Zn", e2: "Cu" }); } },
    { title: "Bigger difference, bigger voltage", q: "Keep copper and try each other metal. Plot the voltage against reactivity. Which metal is odd?", hint: "Voltage rises the further apart the metals are, but aluminium gives less than expected: its oxide layer protects it.", setup() { set({ view: "simple", e1: "Mg", e2: "Cu" }); } },
    { title: "Light an LED", q: "An LED needs about 1.8 V. How many zinc–copper cells in series do you need?", hint: "About three (3 × 0.7 V). Cells in series add their voltages: that is what a battery is.", setup() { set({ view: "simple", e1: "Zn", e2: "Cu", ncell: 1, load: "led" }); } },
    { title: "Hydrogen fuel cell", q: "Increase the current drawn from the fuel cell. What happens to the voltage, and to the efficiency?", hint: "The voltage falls from about 1 V (energy lost driving the reactions and pushing current through the cell), so the efficiency falls too. The only product is water.", setup() { set({ view: "fuel", j: 0.1 }); } },
    { lvl: "adv", title: "CP10: E°cell", q: "Set up Zn|Zn²⁺||Cu²⁺|Cu with a high-resistance voltmeter. Take readings. How close are you to 1.10 V?", hint: "E°cell = E°(+) − E°(−) = 0.34 − (−0.76) = 1.10 V. Readings scatter by about 0.01 V (concentrations, junction potential, cleaning).", setup() { set({ view: "half", neg: "Zn", pos: "Cu" }); } },
    { lvl: "adv", title: "Feasibility and its limits", q: "Pair Cr₂O₇²⁻/Cr³⁺ with Cl₂/Cl⁻. Is the reaction feasible? Now dilute the copper in a Zn/Cu cell to 0.001 mol dm⁻³. What happens to E?", hint: "E°cell is only 0.03 V: feasible but marginal, and a change of conditions can reverse it. Diluting Cu²⁺ lowers its E by 0.089 V (0.0296 V per tenfold dilution).", setup() { set({ view: "half", neg: "Cr", pos: "Cl" }); } },
    { lvl: "adv", title: "Why a high-resistance voltmeter?", q: "Switch to the moving-coil meter (1 kΩ). Why does the reading drop so much?", hint: "The cell has about 2 kΩ of internal resistance; drawing current wastes most of the voltage inside it. A high-resistance voltmeter draws almost no current, so it reads the EMF.", setup() { set({ view: "half", meter: "coil" }); } },
    { lvl: "adv", title: "Redox titration", q: "Titrate the iron(II) solution with 0.0200 mol dm⁻³ KMnO₄. Get two concordant titres and find [Fe²⁺].", hint: "MnO₄⁻ + 5Fe²⁺ + 8H⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O. The end point is the first permanent pink. [Fe²⁺] = 5 × moles of MnO₄⁻ ÷ 0.0250 dm³.", setup() { set({ view: "tit", kind: "mn" }); } }
  ],
  batch: [
    { title: "Simple cells: reactivity and voltage", question: "How does the voltage of a simple cell against copper depend on how far apart the metals are in E°?", how: "Each metal against copper in salt water; high-resistance voltmeter; galvanic series in sea water with ±0.02 V.", xLabel: "E°(Cu) − E°(metal) (V)", yLabel: "voltage measured (V)", xs: [0.47, 0.78, 1.10, 2.00, 2.71], reps: 5, yMin: 0, theory: x => x, theoryLabel: "E° difference", run: (x, r) => { const m = { 0.47: "Pb", 0.78: "Fe", 1.1: "Zn", 2: "Al", 2.71: "Mg" }[Math.round(x * 100) / 100]; return GAL.Cu - GAL[m] + 0.02 * r.gauss(); }, note: "Voltage rises with the difference, but always below E° in salt water (non-standard conditions, oxide films), and aluminium (x = 2.00) falls well below the trend: its oxide layer." },
    { title: "CP10: EMF of the zinc–copper cell", question: "What do 200 students measure for Zn|Zn²⁺||Cu²⁺|Cu?", how: "1.00 mol dm⁻³ solutions (±5%), cleaned electrodes, high-resistance voltmeter read to 0.01 V, junction potential ±0.006 V.", yLabel: "EMF measured (V)", reps: 200, bins: 12, theory: 1.10, theoryLabel: "E°cell", run: (x, r) => reading("Zn", "Cu", { cNeg: 1, cPos: 1, T: 298, clean: true, bridge: true, meter: "hi" }, r), note: "Mean about 1.10 V, SD about 0.01 V: good agreement under standard conditions." },
    { title: "Concentration and EMF", question: "How does the EMF of a Zn/Cu cell change when the copper(II) solution is diluted?", how: "[Zn²⁺] = 1.00; [Cu²⁺] from 1 to 10⁻⁴ mol dm⁻³; 5 readings each.", xLabel: "log₁₀[Cu²⁺]", yLabel: "EMF (V)", xs: [0, -1, -2, -3, -4], reps: 5, fit: true, theory: x => Eof("Cu", 10 ** x) - Eof("Zn", 1), theoryLabel: "Nernst", run: (x, r) => reading("Zn", "Cu", { cNeg: 1, cPos: 10 ** x, T: 298, clean: true, bridge: true, meter: "hi" }, r), note: "A straight line of gradient 0.030 V per tenfold dilution (RT ln10 / 2F): small, which is why E° tables assume 1 mol dm⁻³." },
    { title: "Electrode potentials via a copper reference", question: "Measuring each metal against copper, what electrode potentials do students find?", how: "E(metal) = E°(Cu) − EMF; uncleaned electrodes not allowed; magnesium's oxide layer included.", xLabel: "data-book E° (V)", yLabel: "E found (V)", xs: [-2.37, -0.76, -0.44, -0.25, -0.13, 0.80], reps: 5, theory: x => x, theoryLabel: "data book", run: (x, r) => { const k = { "-2.37": "Mg", "-0.76": "Zn", "-0.44": "Fe", "-0.25": "Ni", "-0.13": "Pb", "0.8": "Ag" }[String(Math.round(x * 100) / 100)]; return k === "Ag" ? 0.34 + reading("Cu", "Ag", { cNeg: 1, cPos: 1, T: 298, clean: true, bridge: true, meter: "hi" }, r) : 0.34 - reading(k, "Cu", { cNeg: 1, cPos: 1, T: 298, clean: true, bridge: true, meter: "hi" }, r); }, note: "On the line except magnesium, which reads about 0.7 V less negative than −2.37 V: its oxide layer and reaction with water stop it reaching its standard potential." },
    { title: "Why a high-resistance voltmeter?", question: "What does a meter of resistance R read on a Zn/Cu cell with 2 kΩ internal resistance?", how: "Reading = EMF × R ÷ (R + 2000 Ω).", xLabel: "log₁₀(meter resistance / Ω)", yLabel: "reading (V)", xs: [2, 2.5, 3, 3.5, 4, 5, 6, 7], reps: 1, yMin: 0, theory: x => 1.10 * 10 ** x / (10 ** x + 2000), theoryLabel: "EMF × R/(R + r)", run: x => 1.10 * 10 ** x / (10 ** x + 2000), note: "A 1 kΩ meter reads only a third of the EMF; above about 1 MΩ the reading is the EMF. Digital voltmeters are 10 MΩ." },
    { title: "Fuel cell: voltage falls as current rises", question: "How does a hydrogen fuel cell's voltage depend on the current density?", how: "10 cm² cell; voltage from activation, resistance and mass-transport losses; ±0.01 V.", xLabel: "current density (A cm⁻²)", yLabel: "cell voltage (V)", xs: [0.01, 0.05, 0.1, 0.2, 0.4, 0.6, 0.8, 1.0, 1.2], reps: 3, yMin: 0, theory: fuelV, theoryLabel: "model", run: (j, r) => fuelV(j) + 0.01 * r.gauss(), note: "Never the 1.23 V of E°: a quick drop at low current (activation), a steady fall (resistance), then a collapse as gases cannot reach the catalyst fast enough." },
    { title: "Redox titration: 200 students", question: "What concentration of iron(II) do 200 careful students find?", how: "True [Fe²⁺] = 0.1000 mol dm⁻³; pipette ±0.06 cm³; burette read to 0.05 cm³; end point to within one drop.", yLabel: "[Fe²⁺] found (mol dm⁻³)", reps: 200, bins: 16, theory: 0.1, theoryLabel: "true", run: (x, r) => { const a = studentTitre("mn", 0.1, r), b = studentTitre("mn", 0.1, r); return concFrom("mn", (a + b) / 2); }, note: "Within about ±0.3%: careful volumetric work is very precise. A rough (fast) titre would be about 0.2 cm³ high." },
    { title: "Displacement: how hot does it get?", question: "How big is the temperature rise for each metal in copper(II) sulfate?", how: "Powdered metal in excess, 25 cm³ of 0.50 mol dm⁻³ CuSO₄ in a polystyrene cup; heat loss 0.5% of the excess temperature each second; the highest temperature recorded.", xLabel: "metal (0 Mg · 1 Zn · 2 Fe)", yLabel: "temperature rise (°C)", xs: [0, 1, 2], reps: 5, yMin: 0, theory: x => riseNoLoss(["Mg", "Zn", "Fe"][Math.round(x)], "Cu"), theoryLabel: "no heat lost", run: (x, r) => { const d = newDisp(["Mg", "Zn", "Fe"][x], "Cu", "powder", r); for (let t = 0; t < 900; t++) dispStep(d, 1); return d.max - 20; }, note: "Mg > Zn > Fe, all below the 'no heat lost' rise (heat escapes while the reaction runs; iron reacts so slowly that much of its heat is lost)." }
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "4CH1 2(d)", text: "A more reactive metal displaces a less reactive metal from a solution of its salt. Reactivity: K > Na > Li > Ca > Mg > Al > Zn > Fe > Cu > Ag > Au." },
      { lvl: "std", tag: "4CH1 2(d)", text: "Oxidation is loss of electrons, reduction is gain (OIL RIG). In Zn + Cu²⁺ → Zn²⁺ + Cu, zinc is oxidised and copper ions are reduced; it is a redox reaction." },
      { lvl: "std", tag: "GCSE (beyond 4CH1)", text: "In a simple cell the more reactive metal is the negative electrode; electrons flow through the wire to the less reactive metal. Further apart in reactivity = bigger voltage." },
      { lvl: "adv", tag: "9CH0 14", text: "E° is measured against the standard hydrogen electrode at 298 K, 1 mol dm⁻³ ions and 100 kPa gases. E°cell = E°(+) − E°(−). If E°cell > 0 the reaction is feasible, but it may be too slow (kinetics) or conditions may not be standard." },
      { lvl: "adv", tag: "9CH0 14", text: "Redox titrations: MnO₄⁻ + 8H⁺ + 5e⁻ → Mn²⁺ + 4H₂O (self-indicating); I₂ + 2S₂O₃²⁻ → 2I⁻ + S₄O₆²⁻ (starch near the end point)." }
    ],
    questions: [
      { lvl: "std", marks: 3, q: "A simple cell is made from a strip of magnesium and a strip of copper in salt water, joined through a voltmeter. Which metal is the negative electrode? Explain why changing the copper for zinc would give a smaller voltage.", ans: "<ul><li>magnesium is the negative electrode: it is more reactive, so it loses electrons (is oxidised) more readily</li><li>electrons flow through the wire from magnesium to the other metal</li><li>magnesium and zinc are closer together in the reactivity series than magnesium and copper, so the voltage is smaller</li></ul>" },
      { lvl: "std", marks: 3, q: "In a hydrogen–oxygen fuel cell, write the overall equation and give one advantage and one disadvantage compared with a rechargeable battery.", ans: "<ul><li>2H₂ + O₂ → 2H₂O</li><li>advantage: the only product is water / it keeps working as long as fuel is supplied / refuels quickly</li><li>disadvantage: hydrogen is hard to store (a flammable gas, needs high pressure) / it is usually made from fossil fuels or using electricity</li></ul>" },
      { lvl: "std", marks: 3, q: "Zinc is added to copper(II) sulfate solution. Describe two observations and write the ionic equation.", ans: "<ul><li>brown/pink solid forms (copper); blue colour fades; temperature rises</li><li>Zn + Cu²⁺ → Zn²⁺ + Cu</li></ul>" },
      { lvl: "adv", marks: 2, q: () => `Calculate E°cell for a cell made from ${COUPLES[P.neg][0]} and ${COUPLES[P.pos][0]}.`, ans: () => { const a = COUPLES[P.neg][1], b = COUPLES[P.pos][1], hi = Math.max(a, b), lo = Math.min(a, b); return `<ul><li>E°cell = E°(+) − E°(−) = ${hi.toFixed(2).replace("-", "−")} − (${lo.toFixed(2).replace("-", "−")})</li><li>= ${(hi - lo).toFixed(2)} V</li></ul>`; } },
      { lvl: "adv", marks: 3, q: "E°(Cl₂/Cl⁻) = +1.36 V and E°(Cr₂O₇²⁻/Cr³⁺) = +1.33 V. Is the reaction of chlorine with Cr³⁺ ions to make dichromate(VI) feasible under standard conditions? Give two reasons why the prediction might not match what happens in a test tube.", ans: "<ul><li>E°cell = 1.36 − 1.33 = +0.03 V, which is positive, so it is (only just) feasible</li><li>the activation energy may be high, so the rate is too slow to see (kinetics)</li><li>conditions are not standard (concentrations, temperature), so the actual E values differ and can easily reverse a difference this small</li></ul>" },
      { lvl: "adv", marks: 3, q: "Iodine released in a reaction needed 22.40 cm³ of 0.100 mol dm⁻³ sodium thiosulfate. Calculate the moles of iodine. (I₂ + 2S₂O₃²⁻ → 2I⁻ + S₄O₆²⁻)", ans: "<ul><li>moles S₂O₃²⁻ = 0.100 × 0.02240 = 2.24 × 10⁻³</li><li>I₂ : S₂O₃²⁻ = 1 : 2</li><li>moles I₂ = 1.12 × 10⁻³</li></ul>" },
      { lvl: "adv", marks: 3, q: "25.0 cm³ of iron(II) solution needs 24.60 cm³ of 0.0200 mol dm⁻³ KMnO₄. Calculate [Fe²⁺].", ans: "<ul><li>moles MnO₄⁻ = 0.0200 × 0.02460 = 4.92 × 10⁻⁴</li><li>moles Fe²⁺ = 5 × 4.92 × 10⁻⁴ = 2.46 × 10⁻³</li><li>[Fe²⁺] = 2.46 × 10⁻³ ÷ 0.0250 = 0.0984 mol dm⁻³</li></ul>" }
    ]
  },
  notes: `<h3>The models and data</h3>
<ul><li>E° (V, 298 K): Li −3.04, K −2.93, Mg −2.37, Al −1.66, Zn −0.76, Fe −0.44, Ni −0.25, Pb −0.13, H⁺/H₂ 0.00, Cu +0.34, I₂/I⁻ +0.54, Fe³⁺/Fe²⁺ +0.77, Ag +0.80, Br₂/Br⁻ +1.09, O₂/H₂O +1.23, Cr₂O₇²⁻/Cr³⁺ +1.33, Cl₂/Cl⁻ +1.36, MnO₄⁻/Mn²⁺ +1.51 (standard tables; data booklets). Concentration effects by the Nernst equation (only the oxidised form's concentration is varied).</li>
<li>Displacement: ΔH from enthalpies of formation of the aqueous ions (Mg²⁺ −466.9, Zn²⁺ −153.9, Fe²⁺ −89.1, Cu²⁺ +64.8, Ag⁺ +105.6 kJ mol⁻¹); 25 cm³ of 0.50 mol dm⁻³; heat capacity 110 J K⁻¹; heat loss 0.5% of the excess a second; powders react faster than strips; iron is slow.</li>
<li>Simple cells: approximate galvanic series in sea water (V vs SCE: Mg −1.60, Zn −1.03, Al −0.79, Fe −0.61, Pb −0.50, Cu −0.34, Ag −0.13, graphite +0.25); internal resistance 400 Ω per cell; LED needs 1.8 V.</li>
<li>CP10 errors: voltmeter read to 0.01 V (±0.005), junction ±0.006 V, concentrations ±5%, oxide films on uncleaned metals, magnesium (+0.7 V) and aluminium (+1.0 V) never reach E°; a 1 kΩ meter on a 2 kΩ cell.</li>
<li>Fuel cell: V = 1.229 − 0.05 ln((j + 0.003)/0.0001) − 0.15j + 0.05 ln(1 − j/1.4); efficiency V ÷ 1.48 V. Lithium-ion: an illustrative 3.0–4.2 V discharge curve.</li>
<li>Titrations: 0.0200 mol dm⁻³ KMnO₄ or 0.100 mol dm⁻³ Na₂S₂O₃; pipette ±0.06 cm³; burette read to 0.05 cm³; drops of 0.05 cm³.</li></ul>
<h3>Left out</h3><ul><li>Activities (we use concentrations), liquid-junction potentials in detail, overpotentials in electrolysis, battery ageing.</li></ul>
<p>The earlier version of this simulation and its worksheets are kept in <a href="original/electrochemical-cells.html">original/electrochemical-cells.html</a>.</p>`
});

// ---------------- Displacement model ----------------
function newDisp(X, Y, form, r) { return { X, Y, form, T: 20, max: 20, x: 0, t: 0, k: reacts(X, Y) ? (form === "powder" ? 0.02 : 0.004) * (X === "Fe" ? 0.25 : 1) * (1 + 0.1 * r.gauss()) : 0, hist: [[0, 20]] }; }
function dispStep(d, dt) { const dx = d.k * (1 - d.x) * dt; d.x += dx; d.T += riseNoLoss(d.X, d.Y) * dx - 0.005 * (d.T - 20) * dt; d.max = Math.max(d.max, d.T); d.t += dt; if (d.t - d.hist[d.hist.length - 1][0] >= 5) d.hist.push([d.t, d.T]); }
function doAll() { grid = {}; for (const X of METALS) for (const Y of METALS) if (X !== Y) { const d = newDisp(X, Y, "powder", rnd); for (let t = 0; t < 600; t++) dispStep(d, 1); grid[X + Y] = d.max - 20; } }

// ---------------- Controls ----------------
const ctl = {}, grp = {};
let g = ui.group("View");
ctl.view = K.seg(g, { value: "disp", options: [["disp", "🔩 displacement"], ["simple", "🍋 simple cells"], ["half", "⚡ half-cells and E° (A level)"], ["fuel", "🔋 fuel and storage"], ["tit", "🧪 redox titrations (A level)"]], on: v => { P.view = v; showGroups(); } });
ctl.speed = K.slider(g, { label: "Speed", min: 0.25, max: 10, step: 0.25, value: 1, fmt: v => v + "×", on: v => P.speed = v });
ui.headerSpeed(ctl.speed);   // playback speed lives in the header, beside Pause and Reset
grp.disp = g = ui.group("Displacement");
ctl.X = K.seg(g, { value: "Zn", options: METALS.map(m => [m, m]), on: v => { P.X = v; startDisp(); } });
ctl.Y = K.seg(g, { value: "Cu", options: METALS.map(m => [m, SALT[m]]), on: v => { P.Y = v; startDisp(); } });
ctl.form = K.seg(g, { value: "powder", options: [["powder", "powder"], ["strip", "strip"]], on: v => { P.form = v; startDisp(); } });
let rr = K.row(g); K.btn(rr, "↺ Fresh cup", () => startDisp()); K.btn(rr, "▦ Do them all", () => doAll());
grp.simple = g = ui.group("Simple cell");
ctl.e1 = K.seg(g, { value: "Zn", options: Object.keys(GAL).map(k => [k, GNAME[k]]), on: v => P.e1 = v });
ctl.e2 = K.seg(g, { value: "Cu", options: Object.keys(GAL).map(k => [k, GNAME[k]]), on: v => P.e2 = v });
ctl.ncell = K.slider(g, { label: "Cells in series", min: 1, max: 4, step: 1, value: 1, on: v => P.ncell = v });
ctl.load = K.seg(g, { value: "meter", options: [["meter", "voltmeter"], ["led", "red LED"], ["bulb", "torch bulb"]], on: v => P.load = v });
rr = K.row(g); K.btn(rr, "📏 Record this pair", () => { const v = simpleV(); recorded.push({ a: P.e1, b: P.e2, v }); });
grp.half = g = ui.group("Half-cells (A level)");
const CK = Object.keys(COUPLES);
ctl.neg = K.seg(g, { value: "Zn", options: CK.map(k => [k, COUPLES[k][0]]), on: v => P.neg = v });
ctl.pos = K.seg(g, { value: "Cu", options: CK.map(k => [k, COUPLES[k][0]]), on: v => P.pos = v });
ctl.cNeg = K.slider(g, { label: "Concentration, first half-cell (log₁₀)", min: -4, max: 0, step: 0.5, value: 0, fmt: v => (10 ** v).toPrecision(2) + " mol dm⁻³", on: v => P.cNeg = 10 ** v });
ctl.cPos = K.slider(g, { label: "Concentration, second half-cell (log₁₀)", min: -4, max: 0, step: 0.5, value: 0, fmt: v => (10 ** v).toPrecision(2) + " mol dm⁻³", on: v => P.cPos = 10 ** v });
ctl.T = K.slider(g, { label: "Temperature", min: 273, max: 353, step: 1, value: 298, unit: "K", on: v => P.T = v });
ctl.meter = K.seg(g, { value: "hi", options: [["hi", "high-resistance voltmeter"], ["coil", "moving-coil (1 kΩ)"]], on: v => P.meter = v });
ctl.clean = K.toggle(g, { label: "Electrodes cleaned with emery paper", value: true, on: v => P.clean = v });
ctl.bridge = K.toggle(g, { label: "Salt bridge in place", value: true, on: v => P.bridge = v });
rr = K.row(g); K.btn(rr, "📏 Take a reading", () => reads.push({ neg: P.neg, pos: P.pos, v: reading(P.neg, P.pos, P, rnd), th: emfNow() })); K.btn(rr, "Clear", () => reads = []);
grp.fuel = g = ui.group("Fuel and storage");
ctl.fuel = K.seg(g, { value: "acid", options: [["acid", "H₂–O₂ fuel cell (acid)"], ["alk", "alkaline (A level)"], ["li", "lithium-ion (A level)"]], on: v => P.fuel = v });
ctl.j = K.slider(g, { label: "Current density drawn", min: 0.01, max: 1.35, step: 0.01, value: 0.3, unit: "A cm⁻²", on: v => P.j = v });
ctl.li = K.seg(g, { value: "dis", options: [["dis", "discharging"], ["chg", "charging"]], on: v => P.li = v });
grp.tit = g = ui.group("Redox titration (A level)");
ctl.kind = K.seg(g, { value: "mn", options: Object.entries(TIT).map(([k, v]) => [k, v.name]), on: v => { P.kind = v; newFlask(); titres = []; } });
rr = K.row(g); K.btn(rr, "+1 cm³", () => addT(1)); K.btn(rr, "+0.1 cm³", () => addT(0.1)); K.btn(rr, "+1 drop", () => addT(0.05));
rr = K.row(g); K.btn(rr, "✔ Record titre", () => recordT(), "primary"); K.btn(rr, "New flask", () => newFlask()); K.btn(rr, "New unknown", () => { tit = null; newFlask(); titres = []; });
const read = K.readout(ui.group("Readings"), [["a", ""], ["b", ""], ["c", ""], ["d", ""], ["e", ""]]);
const relabel = names => names.forEach((n, i) => read.el.children[i].firstElementChild.textContent = n);
function showGroups() { for (const k in grp) grp[k].style.display = k === P.view ? "" : "none"; }
function startDisp() { D = newDisp(P.X, P.Y, P.form, rnd); }
function simpleV() { const e = Math.abs(GAL[P.e1] - GAL[P.e2]) * P.ncell, R = 400 * P.ncell, Rl = P.load === "meter" ? 1e6 : P.load === "led" ? 300 : 10; let I = e / (R + Rl); if (P.load === "led" && e < 1.8) I = 0; return P.load === "meter" ? e * Rl / (R + Rl) : P.load === "led" ? (I ? 1.8 + I * 300 * 0.01 : e) : I * Rl; }
const emfNow = () => Eof(P.pos, P.cPos, P.T) - Eof(P.neg, P.cNeg, P.T);
function newFlask() { if (!tit) tit = { c: (0.090 + 0.02 * rnd()) * (P.kind === "mn" ? 1 : 0.5) }; tit.v = 0; tit.pip = 25.0 + 0.06 * rnd.gauss(); tit.end = tit.c * tit.pip / 1000 / TIT[P.kind].ratio / TIT[P.kind].cT * 1000; tit.start = Math.round(rnd() * 4 * 20) / 20; }
function addT(v) { if (!tit) newFlask(); tit.v += v; }
function recordT() { if (!tit) return; titres.push(Math.round(tit.v / 0.05) * 0.05); newFlask(); }
function set(o) { Object.assign(P, DEF, o); for (const k of ["X", "Y", "form", "e1", "e2", "ncell", "load", "neg", "pos", "T", "meter", "clean", "bridge", "fuel", "j", "li", "kind", "speed"]) ctl[k].set(P[k]); ctl.cNeg.set(Math.log10(P.cNeg)); ctl.cPos.set(Math.log10(P.cPos)); ctl.view.set(P.view); startDisp(); grid = {}; recorded = []; reads = []; soc = 1; tit = null; newFlask(); titres = []; showGroups(); }

// ---------------- Simulation ----------------
function tick(dt) { const s = dt * P.speed; tAnim += s; if (P.view === "disp" && D) for (let i = 0; i < 4; i++) dispStep(D, s * 2.5); if (P.view === "fuel" && P.fuel === "li") soc = K.clamp(soc + (P.li === "dis" ? -1 : 1) * s * 0.01, 0, 1); }

// ---------------- Drawing ----------------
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
const cv = ui.canvas(() => { }); stageLabels(cv);   // sharp text labels over the stage (K.labels)
const chA = K.chart(ui.dock, {}), chB = K.chart(ui.dock, {});
const TX = (c, s, x, y, col = "#aab6cc", al = "left", f = "12px") => { c.fillStyle = col; c.font = f + " Segoe UI,sans-serif"; c.textAlign = al; putText(c, s, x, y); };   // words on the stage become sharp labels (see putText)
const MCOL = { Mg: "#d8d8e0", Zn: "#a9b4c2", Fe: "#6e6e78", Cu: "#c8743a", Ag: "#e8e8f0", Al: "#c0c8d0", Pb: "#7a8090", C: "#333", Ni: "#9aa", Li: "#ccc", K: "#ddd" };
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

// a strip of metal seen edge-on: shaded across its width so it looks like a shiny bar (its colour still shows which metal)
function metalRect(c, x, y, w, h, col) { const hx = /^#[0-9a-f]{6}$/i.test(col) ? col : col === "#333" ? "#333333" : col === "#9aa" ? "#99aaaa" : col === "#ccc" ? "#cccccc" : col === "#ddd" ? "#dddddd" : "#aaaaaa";
  const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, mixCol(hx, "#000000", 0.45)); g.addColorStop(0.35, mixCol(hx, "#ffffff", 0.35)); g.addColorStop(0.5, hx); g.addColorStop(1, mixCol(hx, "#000000", 0.5)); c.fillStyle = g; c.fillRect(x, y, w, h); }
// glass: a pale highlight down each side, as light reflects off the curved glass
function glassShine(c, x, y, w, h) { const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.05, "rgba(255,255,255,0.13)"); g.addColorStop(0.1, "rgba(255,255,255,0)"); g.addColorStop(0.93, "rgba(255,255,255,0)"); g.addColorStop(0.97, "rgba(255,255,255,0.06)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(x, y, w, h); }
// a round meter face: dark glass with a rim
function meterFace(c, x, y, r) { const g = c.createRadialGradient(x - r * 0.3, y - r * 0.4, 2, x, y, r); g.addColorStop(0, "#2a3550"); g.addColorStop(1, "#0b1020"); c.fillStyle = "rgba(0,0,0,0.4)"; c.beginPath(); c.arc(x + 2, y + 3, r + 1, 0, 6.3); c.fill(); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill(); c.strokeStyle = "#cfd8ea"; c.lineWidth = 2; c.stroke(); c.lineWidth = 1; }
// a wire: dark insulation with a bright core
function wire(c, pts, col) { c.lineJoin = "round"; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = "rgba(0,0,0,0.55)"; c.lineWidth = 4.5; c.stroke(); c.strokeStyle = col; c.lineWidth = 2; c.stroke(); c.lineWidth = 1; }
function beaker(c, x, y, w, h, fill, label) {
  c.fillStyle = "rgba(0,0,0,0.35)"; c.beginPath(); c.ellipse(x + w / 2 + 6, y + h + 4, w * 0.6, 7, 0, 0, 6.3); c.fill();          // soft shadow on the bench
  c.fillStyle = fill; c.fillRect(x, y + h * 0.25, w, h * 0.75);
  const d = c.createLinearGradient(0, y + h * 0.25, 0, y + h); d.addColorStop(0, "rgba(255,255,255,0.12)"); d.addColorStop(0.25, "rgba(255,255,255,0)"); d.addColorStop(1, "rgba(0,0,0,0.25)"); c.fillStyle = d; c.fillRect(x, y + h * 0.25, w, h * 0.75);   // depth in the liquid
  c.fillStyle = "rgba(255,255,255,0.35)"; c.fillRect(x + 1, y + h * 0.25, w - 2, 1.5);                                                  // the surface (meniscus)
  glassShine(c, x, y, w, h);
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + h); c.lineTo(x + w, y + h); c.lineTo(x + w, y); c.strokeStyle = "rgba(150,170,200,0.35)"; c.lineWidth = 5; c.stroke(); c.strokeStyle = "#cfd8ea"; c.lineWidth = 1.5; c.stroke(); c.lineWidth = 1; if (label) TX(c, label, x + w / 2, y + h + 18, "#cfd8ea", "center", "12px"); }
function drawDisp(c, w, h) {
  const d = D, cuLeft = d.Y === "Cu" ? 1 - d.x : 1, blue = d.Y === "Cu" ? `rgba(60,130,230,${0.15 + 0.55 * cuLeft})` : d.Y === "Fe" ? "rgba(140,200,150,.35)" : "rgba(180,200,230,.18)";
  const bx = 80, by = 80, bw = 220, bh = 260; beaker(c, bx, by, bw, bh, blue, `polystyrene cup: 25 cm³ of 0.50 mol dm⁻³ ${SALT[d.Y]}`);
  // metal at the bottom, coated as it reacts
  for (let i = 0; i < (d.form === "powder" ? 60 : 1); i++) { const px = d.form === "powder" ? bx + 15 + (i * 37 % (bw - 30)) : bx + bw / 2 - 40, py = d.form === "powder" ? by + bh - 10 - (i * 13 % 18) : by + bh - 120, s = d.form === "powder" ? 5 : 0; if (d.form === "powder") { K.fx.stamp(c, K.fx.ball(MCOL[d.X], s, { shadow: 0.3 }), px, py); if (d.x > 0.05) K.fx.stamp(c, K.fx.ball(MCOL[d.Y], s, { shadow: 0 }), px, py, Math.min(1, d.x * 1.5)); } else { metalRect(c, px, py, 80, 110, MCOL[d.X]); if (d.x > 0.02) { c.globalAlpha = Math.min(1, d.x * 2); metalRect(c, px - 3, py + 30, 86, 80, MCOL[d.Y]); c.globalAlpha = 1; } } }
  // thermometer
  const tx = bx + bw - 30; c.fillStyle = "rgba(235,240,250,0.85)"; c.beginPath(); c.roundRect(tx, by - 40, 8, bh, 4); c.fill(); K.fx.stamp(c, K.fx.ball("#ff4d4d", 7, { shadow: 0 }), tx + 4, by - 40 + bh); /* a glass thermometer with a red bulb */ c.fillStyle = "#ff4d4d"; const th = Math.min(bh - 10, (d.T - 10) * 3); c.fillRect(tx + 1, by - 40 + bh - th, 6, th); TX(c, d.T.toFixed(1) + " °C", tx + 14, by - 40 + bh - th + 4, "#ff8a70", "left", "600 13px");
  // zoomed-in particles
  const zx = w * 0.45, zy = 70, zw = w - zx - 30, zh = 260; const zg = c.createLinearGradient(0, zy, 0, zy + zh); zg.addColorStop(0, "rgba(60,130,230,0.10)"); zg.addColorStop(1, "rgba(20,40,90,0.25)"); c.fillStyle = zg; c.fillRect(zx, zy, zw, zh); c.strokeStyle = "#2a3550"; c.strokeRect(zx, zy, zw, zh); TX(c, "Zoomed in: the metal surface", zx, zy - 10, "#eef2f8", "left", "600 13px");
  const atom = K.fx.ball(MCOL[d.X], 9, { shadow: 0.3 }); for (let j = 2; j >= 0; j--) for (let i = 0; i < 10; i++) K.fx.stamp(c, atom, zx + 20 + i * (zw - 40) / 9, zy + zh - 20 - j * 22);     // metal atoms in a lattice, each a shaded sphere
  const t = tAnim, react = reacts(d.X, d.Y) && d.x < 0.98;
  for (let i = 0; i < 8; i++) { const ph = (t * 0.6 + i / 8) % 1, ix = zx + 30 + i * (zw - 60) / 7, iy = zy + 30 + (react ? ph : 0.3 + 0.2 * Math.sin(t + i)) * (zh - 110); K.fx.stamp(c, K.fx.ball("#7cc0ff", 8, { shadow: 0.3 }), ix, iy); TX(c, d.Y === "Ag" ? "Ag⁺" : d.Y + "²⁺", ix, iy + 4, "#001", "center", "600 9px"); if (react && ph > 0.85) K.fx.stamp(c, K.fx.glow("#ffd166", 2.6), ix, iy + 14); }     // electrons passing from metal atom to ion
  const eq = reacts(d.X, d.Y) ? `${d.X} + ${d.Y === "Ag" ? "2Ag⁺" : d.Y + "²⁺"} → ${d.X}²⁺ + ${d.Y === "Ag" ? "2Ag" : d.Y}` : `no reaction: ${d.X} is less reactive than ${d.Y}`;
  TX(c, eq, zx, zy + zh + 26, reacts(d.X, d.Y) ? "#7ee787" : "#ff8a70", "left", "600 14px");
  if (reacts(d.X, d.Y)) TX(c, `${d.X} atoms lose electrons (oxidised); ${d.Y} ions gain them (reduced)`, zx, zy + zh + 48, "#cfd8ea", "left", "12px");
}
function drawSimple(c, w, h) {
  const V = simpleV(), e = Math.abs(GAL[P.e1] - GAL[P.e2]), neg = GAL[P.e1] < GAL[P.e2] ? P.e1 : P.e2, pos = neg === P.e1 ? P.e2 : P.e1, n = P.ncell;
  const cw = Math.min(160, (w - 120) / n - 20), y0 = 160;
  for (let k = 0; k < n; k++) { const x = 60 + k * (cw + 30); beaker(c, x, y0, cw, 170, "rgba(150,190,230,.2)", "salt water"); metalRect(c, x + 20, y0 - 30, 18, 170, MCOL[neg]); metalRect(c, x + cw - 38, y0 - 30, 18, 170, MCOL[pos]); TX(c, "−", x + 29, y0 - 36, "#ff8a70", "center", "600 16px"); TX(c, "+", x + cw - 29, y0 - 36, "#5ad1ff", "center", "600 16px"); if (k < n - 1) wire(c, [[x + cw - 29, y0 - 30], [x + cw + 59, y0 - 30]], "#ffd166"); }
  const xl = 89, xr = 60 + (n - 1) * (cw + 30) + cw - 29, wy = 70; wire(c, [[xl, y0 - 30], [xl, wy], [xr, wy], [xr, y0 - 30]], "#ffd166");
  const mx = (xl + xr) / 2; meterFace(c, mx, wy, 26);
  if (P.load === "meter") TX(c, V.toFixed(2) + " V", mx, wy + 5, "#7ee787", "center", "600 13px"); else if (P.load === "led") { const lit = V > 1.8 && e * n >= 1.8; if (lit) { c.globalCompositeOperation = "lighter"; K.fx.stamp(c, K.fx.glow("#ff3030", 12), mx, wy); c.globalCompositeOperation = "source-over"; } K.fx.stamp(c, K.fx.ball(lit ? "#ff3030" : "#401010", 14, { shadow: 0 }), mx, wy); TX(c, e * n >= 1.8 ? "LED on" : "LED off (needs 1.8 V)", mx, wy - 34, "#ff8a70", "center", "12px"); } else { const I = V / 10; c.globalCompositeOperation = "lighter"; K.fx.stamp(c, K.fx.glow("#ffe678", 12), mx, wy, Math.min(1, I * 300)); c.globalCompositeOperation = "source-over"; TX(c, I * 1000 < 20 ? "bulb too dim to see" : "bulb glows", mx, wy - 34, "#ffd166", "center", "12px"); }
  // electrons moving from − to + through the wire
  const t = tAnim; for (let i = 0; i < 10; i++) { const u = (t * 0.25 + i / 10) % 1, L = (wy - (y0 - 30)) * -1, tot = 2 * Math.abs(L) + (xr - xl); let d = u * tot, ex, ey; if (d < Math.abs(L)) { ex = xl; ey = y0 - 30 - d; } else if (d < Math.abs(L) + xr - xl) { ex = xl + d - Math.abs(L); ey = wy; } else { ex = xr; ey = wy + d - Math.abs(L) - (xr - xl); } K.fx.stamp(c, K.fx.glow("#5ad1ff", 3), ex, ey); }
  TX(c, `${GNAME[neg]} (negative, dissolves: oxidised) → electrons → ${GNAME[pos]} (positive)`, 60, h - 40, "#eef2f8", "left", "600 13px");
  TX(c, `each cell ${e.toFixed(2)} V; ${n} in series: ${(e * n).toFixed(2)} V`, 60, h - 18, "#cfd8ea", "left", "12px");
}
function drawHalf(c, w, h) {
  const [nl, nE] = COUPLES[P.neg], [pl, pE] = COUPLES[P.pos], emf = emfNow(), lw = (w - 200) / 2, y0 = 140, bh = 200, xL = 60, xR = w - 60 - lw;
  const posIsRight = emf >= 0;
  for (const [x, k, lab, cc] of [[xL, P.neg, nl, P.cNeg], [xR, P.pos, pl, P.cPos]]) { const type = COUPLES[k][5]; beaker(c, x, y0, lw, bh, k === "Cu" ? "rgba(60,130,230,.45)" : k === "Mn" ? "rgba(160,60,200,.45)" : k === "Cr" ? "rgba(230,140,40,.4)" : k === "I" || k === "Br" ? "rgba(200,120,40,.35)" : k === "Fe3" ? "rgba(220,170,60,.3)" : "rgba(170,190,220,.18)", `${lab}, ${cc.toPrecision(2)} mol dm⁻³`);
    metalRect(c, x + lw / 2 - 9, y0 - 40, 18, bh - 20, type === "metal" ? MCOL[k] || "#aaaaaa" : "#d8d8e0"); if (type !== "metal") TX(c, "Pt", x + lw / 2, y0 - 46, "#cfd8ea", "center", "11px"); if (type === "gas") { c.strokeStyle = "#cfd8ea"; c.strokeRect(x + lw / 2 - 22, y0 - 10, 44, bh - 40); TX(c, "gas in at 100 kPa", x + lw / 2, y0 + bh - 40, "#cfd8ea", "center", "10.5px"); } }
  // salt bridge
  if (P.bridge) { c.beginPath(); c.moveTo(xL + lw - 30, y0 + 70); c.lineTo(xL + lw - 30, y0 - 10); c.lineTo(xR + 30, y0 - 10); c.lineTo(xR + 30, y0 + 70); c.lineJoin = "round"; c.strokeStyle = "#9a8f7e"; c.lineWidth = 18; c.stroke(); c.strokeStyle = "#e8dccb"; c.lineWidth = 14; c.stroke(); c.strokeStyle = "rgba(255,255,255,0.45)"; c.lineWidth = 3; c.save(); c.translate(-3, -3); c.stroke(); c.restore(); /* the salt bridge: a glass tube of salt solution */ c.lineWidth = 1; TX(c, "salt bridge (KNO₃): K⁺ and NO₃⁻ carry the charge", w / 2, y0 - 24, "#e8dccb", "center", "11px"); }
  // wire and meter
  const wy = 60, xl = xL + lw / 2, xr = xR + lw / 2; wire(c, [[xl, y0 - 40], [xl, wy], [xr, wy], [xr, y0 - 40]], "#ffd166");
  const shown = P.bridge ? emf * (P.meter === "coil" ? 1 / 3 : 1) : 0; meterFace(c, w / 2, wy, 30); TX(c, (shown >= 0 ? "+" : "") + shown.toFixed(2) + " V", w / 2, wy + 5, "#7ee787", "center", "600 13px");
  if (P.bridge && P.meter === "hi") { const t = tAnim; for (let i = 0; i < 8; i++) { const u = (t * 0.2 + i / 8) % 1, ex = posIsRight ? xl + (xr - xl) * u : xr - (xr - xl) * u; K.fx.stamp(c, K.fx.glow("#5ad1ff", 3), ex, wy); } }
  const negK = posIsRight ? P.neg : P.pos, posK = posIsRight ? P.pos : P.neg;
  TX(c, `cell diagram: ${cellDiagram(negK)} ‖ ${cellDiagram(posK, true)}`, 60, h - 58, "#eef2f8", "left", "600 13px");
  TX(c, `E°cell = E°(+) − E°(−) = ${COUPLES[posK][1].toFixed(2).replace("-", "−")} − (${COUPLES[negK][1].toFixed(2).replace("-", "−")}) = ${Math.abs(COUPLES[P.pos][1] - COUPLES[P.neg][1]).toFixed(2)} V · now ${Math.abs(emf).toFixed(3)} V`, 60, h - 36, "#cfd8ea", "left", "12.5px");
  TX(c, `${COUPLES[negK][4]} is oxidised (negative electrode); ${COUPLES[posK][3]} is reduced (positive electrode)`, 60, h - 14, "#ffd166", "left", "12.5px");
}
function cellDiagram(k, right) { const [, , , ox, red, type] = COUPLES[k]; const pt = type === "metal" ? "" : "Pt"; if (type === "metal") return right ? `${ox}(aq) | ${red}(s)` : `${red}(s) | ${ox}(aq)`; return right ? `${ox}, ${red} | Pt` : `Pt | ${red}, ${ox}`; }
function drawFuel(c, w, h) {
  if (P.fuel === "li") {
    const V = liV(soc); TX(c, `Lithium-ion cell: ${(soc * 100).toFixed(0)}% charged, ${V.toFixed(2)} V, ${P.li === "dis" ? "discharging" : "charging"}`, 40, 40, "#eef2f8", "left", "600 14px");
    const x0 = 80, x1 = w - 80, y0 = 90, y1 = h - 90; metalRect(c, x0, y0, 160, y1 - y0, "#2a2a2a"); metalRect(c, x1 - 160, y0, 160, y1 - y0, "#3a5070"); TX(c, "graphite (−)", x0 + 80, y1 + 20, "#cfd8ea", "center", "12px"); TX(c, "LiCoO₂ (+)", x1 - 80, y1 + 20, "#cfd8ea", "center", "12px");
    const n = 40; for (let i = 0; i < n; i++) { const inG = i / n < soc, t = tAnim, mv = ((t * 0.3 + i * 0.07) % 1); const x = inG ? x0 + 20 + (i * 37 % 120) : x1 - 140 + (i * 37 % 120), y = y0 + 20 + (i * 53 % (y1 - y0 - 40)); K.fx.stamp(c, K.fx.ball("#ffd166", 5, { shadow: 0.3 }), x, y); }
    TX(c, P.li === "dis" ? "Li⁺ ions move to the positive electrode; electrons go round the circuit" : "charging pushes Li⁺ back into the graphite", w / 2, y0 - 12, "#ffd166", "center", "12px");
    return;
  }
  const j = P.j, V = fuelV(j), x0 = 80, x1 = w - 80, y0 = 90, y1 = h - 110, mid = (x0 + x1) / 2;
  TX(c, `Hydrogen–oxygen fuel cell (${P.fuel === "acid" ? "acid membrane: H⁺ crosses" : "alkaline: OH⁻ crosses"}): ${V.toFixed(3)} V at ${j.toFixed(2)} A cm⁻²`, 40, 40, "#eef2f8", "left", "600 14px");
  metalRect(c, x0, y0, mid - x0 - 30, y1 - y0, "#24304a"); metalRect(c, mid + 30, y0, x1 - mid - 30, y1 - y0, "#2a3a4a"); metalRect(c, mid - 30, y0, 60, y1 - y0, "#e8dccb");
  TX(c, "H₂ in (anode, −)", (x0 + mid) / 2, y0 - 10, "#5ad1ff", "center", "12px"); TX(c, "O₂ in (cathode, +)", (mid + x1) / 2, y0 - 10, "#ff8a70", "center", "12px"); TX(c, P.fuel === "acid" ? "membrane: H⁺ →" : "electrolyte: ← OH⁻", mid, y1 + 18, "#e8dccb", "center", "12px");
  const t = tAnim * (0.3 + j); for (let i = 0; i < 10; i++) { const u = (t + i / 10) % 1; K.fx.stamp(c, K.fx.ball("#ffd166", 4, { shadow: 0.3 }), P.fuel === "acid" ? mid - 30 + 60 * u : mid + 30 - 60 * u, y0 + 20 + i * (y1 - y0 - 40) / 9); }
  TX(c, P.fuel === "acid" ? "anode: H₂ → 2H⁺ + 2e⁻" : "anode: H₂ + 2OH⁻ → 2H₂O + 2e⁻", (x0 + mid) / 2, y1 + 40, "#cfd8ea", "center", "12px"); TX(c, P.fuel === "acid" ? "cathode: O₂ + 4H⁺ + 4e⁻ → 2H₂O" : "cathode: O₂ + 2H₂O + 4e⁻ → 4OH⁻", (mid + x1) / 2, y1 + 40, "#cfd8ea", "center", "12px");
  TX(c, "overall: 2H₂ + O₂ → 2H₂O (the only product is water)", mid, y1 + 64, "#7ee787", "center", "600 12.5px");
}
function drawTit(c, w, h) {
  if (!tit) newFlask(); const k = P.kind, past = tit.v - tit.end, x = w * 0.35;
  // burette
  const bx = x - 12, by = 40, bh = h * 0.45; c.fillStyle = "rgba(225,232,250,0.25)"; c.fillRect(bx, by, 24, bh); const lvl = (tit.start + tit.v) / 50; c.fillStyle = k === "mn" ? "#8a2be2" : "#ddeeff"; c.fillRect(bx + 2, by + bh * lvl, 20, bh * (1 - lvl)); glassShine(c, bx, by, 24, bh); c.strokeStyle = "rgba(220,230,250,0.7)"; c.strokeRect(bx, by, 24, bh); for (let m = 0; m <= 50; m += 5) { c.fillStyle = "#cfd8ea"; c.fillRect(bx, by + bh * m / 50, 8, 1); TX(c, String(m), bx - 4, by + bh * m / 50 + 4, "#8fa0bf", "right", "10px"); }
  TX(c, `burette: ${TIT[k].titrant}`, bx + 34, by + 14, "#cfd8ea", "left", "12px"); TX(c, `reading ${(tit.start + tit.v).toFixed(2)} cm³ (started at ${tit.start.toFixed(2)})`, bx + 34, by + 34, "#ffd166", "left", "600 12.5px");
  // flask colour
  let col; if (k === "mn") col = past > 0 ? `rgba(200,60,180,${Math.min(0.8, 0.25 + past * 2)})` : "rgba(200,220,170,.35)"; else { const left = Math.max(0, -past) / tit.end; col = past > 0 ? "rgba(230,240,255,.15)" : left < 0.08 ? (tit.starch !== false ? `rgba(30,30,120,${0.3 + left * 6})` : "rgba(240,220,120,.4)") : `rgba(170,90,30,${0.2 + 0.6 * left})`; }
  const fy = by + bh + 30; c.fillStyle = col; c.beginPath(); c.moveTo(x - 20, fy); c.lineTo(x - 80, fy + 120); c.lineTo(x + 80, fy + 120); c.lineTo(x + 20, fy); c.closePath(); c.fill(); const fs = c.createLinearGradient(x - 80, 0, x + 80, 0); fs.addColorStop(0, "rgba(255,255,255,0)"); fs.addColorStop(0.2, "rgba(255,255,255,0.18)"); fs.addColorStop(0.35, "rgba(255,255,255,0)"); fs.addColorStop(1, "rgba(0,0,0,0.15)"); c.fillStyle = fs; c.fill(); c.strokeStyle = "#cfd8ea"; c.lineWidth = 2; c.stroke(); c.lineWidth = 1;
  TX(c, `conical flask: 25.0 cm³ of ${TIT[k].analyte} solution (unknown)`, x + 100, fy + 60, "#cfd8ea", "left", "12px");
  TX(c, k === "mn" ? (past > 0 ? "permanent pink: end point passed" : "pink colour disappears as it reacts") : (past > 0 ? "colourless: end point passed" : "add starch near the end: blue-black until all the I₂ has gone"), x + 100, fy + 84, past > 0 ? "#ff8a70" : "#7ee787", "left", "600 12.5px");
  TX(c, k === "mn" ? "MnO₄⁻ + 5Fe²⁺ + 8H⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O" : "I₂ + 2S₂O₃²⁻ → 2I⁻ + S₄O₆²⁻", x + 100, fy + 112, "#eef2f8", "left", "600 13px");
}
function draw() { labFrame(cv);   // a new frame of stage labels
  const c = cv.ctx, w = cv.w, h = cv.h;
  c.drawImage(K.fx.sprite("ecbg|" + w + "x" + h, w, h, (x) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#0d1426"); g.addColorStop(1, "#070b15"); x.fillStyle = g; x.fillRect(0, 0, w, h); paintBokeh(x, 0, 0, w, h, 25, "150,180,255", 2); }), 0, 0, w, h);   // background with a little depth
  ui.belowQuestion(c, w, h, ({ disp: drawDisp, simple: drawSimple, half: drawHalf, fuel: drawFuel, tit: drawTit })[P.view]); K.fx.vignette(c, w, h, 0.35); }   // shrunk below an investigation question, if one is showing

// ---------------- Charts and readings ----------------
function charts() {
  if (P.view === "disp") {
    chA.opts.title = "Temperature against time"; chA.opts.xLabel = "time (s)"; chA.opts.yLabel = "°C"; chA.draw([{ pts: D.hist, color: "#ff8a70", label: `${D.X} + ${SALT[D.Y]}` }, { pts: [[0, 20 + riseNoLoss(D.X, D.Y)], [Math.max(60, D.t), 20 + riseNoLoss(D.X, D.Y)]], color: "#ffd166", dash: [5, 4], label: "no heat lost" }], { xMin: 0, yMin: 15 });
    const pts = []; METALS.forEach((X, i) => METALS.forEach((Y, j) => { if (grid[X + Y] != null) pts.push([j + (i - 2) * 0.13, grid[X + Y]]); }));
    chB.opts.title = "Results grid: temperature rise"; chB.opts.xLabel = "solution: 0 Mg · 1 Zn · 2 Fe · 3 Cu · 4 Ag"; chB.opts.yLabel = "rise (°C)"; chB.draw([{ pts, type: "bars", w: 0.12, color: "#7ee787", label: "each metal (Mg left … Ag right)" }], { xMin: -0.6, xMax: 4.6, yMin: 0 });
    const n = Object.keys(grid).length, order = METALS.slice().sort((a, b) => METALS.filter(Y => (grid[b + Y] || 0) > 0.5).length - METALS.filter(Y => (grid[a + Y] || 0) > 0.5).length);
    relabel(["temperature", "temperature rise", "no heat lost rise", "ΔH (per mole)", "order from the grid"]);
    read.set("a", D.T.toFixed(1) + " °C"); read.set("b", (D.max - 20).toFixed(1) + " °C"); read.set("c", riseNoLoss(D.X, D.Y).toFixed(1) + " °C"); read.set("d", reacts(D.X, D.Y) ? dispDH(D.X, D.Y).toFixed(1) + " kJ mol⁻¹" : "no reaction"); read.set("e", n ? order.join(" > ") : "press ▦ Do them all");
    ui.hud("A more reactive metal displaces a less reactive one");
  } else if (P.view === "simple") {
    chA.opts.title = "Your recorded voltages"; chA.opts.xLabel = "reading"; chA.opts.yLabel = "V"; chA.draw([{ pts: recorded.map((q, i) => [i + 1, q.v]), type: "bars", w: 0.6, color: "#7ee787", label: "measured" }, { pts: recorded.map((q, i) => [i + 1, Math.abs((COUPLES[q.a] || COUPLES.Cu)[1] - (COUPLES[q.b] || COUPLES.Cu)[1])]), type: "dots", r: 5, color: "#ffd166", label: "E° difference" }], { xMin: 0, yMin: 0 });
    const ks = Object.keys(GAL); chB.opts.title = "Galvanic series in salt water"; chB.opts.xLabel = "Mg · Zn · Al · Fe · Pb · Cu · Ag · C"; chB.opts.yLabel = "V vs reference"; chB.draw([{ pts: ks.map((k, i) => [i, GAL[k]]), type: "bars", w: 0.6, color: "#5ad1ff", label: "potential" }], { xMin: -0.6, xMax: 7.6 });
    relabel(["voltage of the cell(s)", "negative electrode", "positive electrode", "current", "LED"]);
    const e = Math.abs(GAL[P.e1] - GAL[P.e2]) * P.ncell; read.set("a", simpleV().toFixed(2) + " V"); read.set("b", GNAME[GAL[P.e1] < GAL[P.e2] ? P.e1 : P.e2]); read.set("c", GNAME[GAL[P.e1] < GAL[P.e2] ? P.e2 : P.e1]); read.set("d", (1000 * e / (400 * P.ncell + (P.load === "meter" ? 1e6 : P.load === "led" ? 300 : 10))).toFixed(2) + " mA"); read.set("e", e >= 1.8 ? "would light" : "would not light (needs 1.8 V)");
    ui.hud("Further apart in reactivity, bigger voltage");
  } else if (P.view === "half") {
    const ks = Object.keys(COUPLES); chA.opts.title = "E° ladder"; chA.opts.xLabel = "couple"; chA.opts.yLabel = "E° (V)"; chA.draw([{ pts: ks.map((k, i) => [i, COUPLES[k][1]]), type: "bars", w: 0.6, color: "#3a4a6b", label: "E°" }, { pts: [[ks.indexOf(P.neg), COUPLES[P.neg][1]], [ks.indexOf(P.pos), COUPLES[P.pos][1]]], type: "dots", r: 6, color: "#ffd166", label: "chosen" }], { xMin: -0.6, xMax: ks.length - 0.4 });
    chB.opts.title = "Your readings against E°cell"; chB.opts.xLabel = "E°cell predicted (V)"; chB.opts.yLabel = "measured (V)"; chB.draw([{ pts: [[-3.5, -3.5], [4.6, 4.6]], color: "#3a4a6b", label: "equal" }, { pts: reads.map(q => [q.th, q.v]), type: "dots", r: 5, color: "#7ee787", label: "readings" }], {});
    const emf = emfNow(), dG = -COUPLES[P.pos][2] * F * Math.abs(emf) / 1000;
    relabel(["EMF now", "E°cell", "feasible?", "last reading", "ΔG = −nFE (extension)"]);
    read.set("a", emf.toFixed(3) + " V"); read.set("b", (COUPLES[P.pos][1] - COUPLES[P.neg][1]).toFixed(2) + " V"); read.set("c", Math.abs(emf) > 0 ? "yes, in the direction shown (if fast enough)" : "no"); read.set("d", reads.length ? reads[reads.length - 1].v.toFixed(2) + " V" : "📏 take a reading"); read.set("e", dG.toFixed(0) + " kJ mol⁻¹ (n = " + COUPLES[P.pos][2] + ")");
    ui.hud("E°cell = E°(+) − E°(−)");
  } else if (P.view === "fuel") {
    if (P.fuel === "li") { const pts = []; for (let s = 1; s >= 0; s -= 0.02) pts.push([3 * (1 - s), liV(s)]); chA.opts.title = "Discharge curve (3.0 A h)"; chA.opts.xLabel = "charge delivered (A h)"; chA.opts.yLabel = "V"; chA.draw([{ pts, color: "#ffd166", label: "voltage" }, { pts: [[3 * (1 - soc), liV(soc)]], type: "dots", r: 6, color: "#fff", label: "now" }], { yMin: 2.5, yMax: 4.4, xMin: 0 }); chB.draw([], {}); chB.opts.title = ""; }
    else { const pts = [], pw = []; for (let j = 0.005; j <= 1.38; j += 0.01) { pts.push([j, fuelV(j)]); pw.push([j, fuelV(j) * j]); } chA.opts.title = "Voltage against current density"; chA.opts.xLabel = "A cm⁻²"; chA.opts.yLabel = "V"; chA.draw([{ pts, color: "#5ad1ff", label: "V" }, { pts: [[P.j, fuelV(P.j)]], type: "dots", r: 6, color: "#fff", label: "now" }, { pts: [[0, 1.229], [1.4, 1.229]], color: "#ffd166", dash: [5, 4], label: "E° 1.23 V" }], { yMin: 0, yMax: 1.3, xMin: 0 }); chB.opts.title = "Power per cm²"; chB.opts.xLabel = "A cm⁻²"; chB.opts.yLabel = "W cm⁻²"; chB.draw([{ pts: pw, color: "#7ee787", label: "power" }, { pts: [[P.j, fuelV(P.j) * P.j]], type: "dots", r: 6, color: "#fff", label: "now" }], { yMin: 0, xMin: 0 }); }
    relabel(["voltage", "current (10 cm²)", "power", "efficiency", ""]);
    const V = P.fuel === "li" ? liV(soc) : fuelV(P.j); read.set("a", V.toFixed(3) + " V"); read.set("b", P.fuel === "li" ? "1.5 A" : (P.j * 10).toFixed(1) + " A"); read.set("c", P.fuel === "li" ? (V * 1.5).toFixed(2) + " W" : (V * P.j * 10).toFixed(2) + " W"); read.set("d", P.fuel === "li" ? "about 95% round trip" : (100 * V / 1.48).toFixed(0) + "% (V ÷ 1.48 V)"); read.set("e", "");
    ui.hud(P.fuel === "li" ? "Storage cell: rechargeable, Li⁺ shuttles between electrodes" : "Fuel cell: fuel and oxygen in, electricity and water out");
  } else {
    const k = P.kind, pts = []; const end = tit.end; for (let v = 0.2; v <= end * 1.4; v += end / 100) { let E; if (k === "mn") { E = v < end ? 0.77 + 0.0257 * Math.log(v / (end - v)) : 1.51 + 0.0257 / 5 * Math.log(Math.max(1e-6, (v - end) / end)); } else { E = v < end ? 0.54 + 0.0128 * Math.log((end - v) / end + 1e-6) : 0.08 + 0.0128 * Math.log(Math.max(1e-6, v - end)); } pts.push([v, E]); }
    chA.opts.title = "Your titres"; chA.opts.xLabel = "titration"; chA.opts.yLabel = "titre (cm³)"; chA.draw([{ pts: titres.map((t, i) => [i + 1, t]), type: "bars", w: 0.6, color: "#c9a0ff", label: "titre" }], { xMin: 0, yMin: 0 });
    chB.opts.title = "Potential of the flask (beyond the spec)"; chB.opts.xLabel = "volume added (cm³)"; chB.opts.yLabel = "E (V)"; chB.draw([{ pts, color: "#ffd166", label: "E" }, { pts: [[tit.v, 0], [tit.v, 1.6]], color: "#fff", label: "now" }], { xMin: 0 });
    const conc = titres.length >= 2 ? (() => { const s = titres.slice().sort((a, b) => a - b); for (let i = 0; i < s.length - 1; i++) if (s[i + 1] - s[i] <= 0.10) return concFrom(k, (s[i] + s[i + 1]) / 2); return null; })() : null;
    relabel(["added so far", "titres", "concordant mean", `[${TIT[k].analyte}] found`, ""]);
    read.set("a", tit.v.toFixed(2) + " cm³"); read.set("b", titres.map(t => t.toFixed(2)).join(", ") || "none yet"); read.set("c", conc ? (conc / TIT[k].cT / TIT[k].ratio * 0.025 * 1000).toFixed(2) + " cm³" : "need two within 0.10 cm³"); read.set("d", conc ? conc.toFixed(4) + " mol dm⁻³" : "–"); read.set("e", "");
    ui.hud("Rough titre first, then add dropwise near the end point");
  }
}
let frame = 0;
ui.run(dt => { if (dt > 0) tick(dt); }, () => { draw(); if (frame++ % 6 === 0) charts(); });
set({});
ui.tip("Five views at the top of the controls. Start with displacement.", 6000);
