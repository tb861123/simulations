/* =====================================================================
   HEATING AND INSULATION
   Thermal energy moves from hot to cold by
     CONDUCTION  (vibrating particles pass energy on; metals are best,
                  trapped air is a poor conductor: an INSULATOR),
     CONVECTION  (warm fluid rises, carrying energy with it),
     RADIATION   (infrared; matt black surfaces emit and absorb best,
                  shiny silver surfaces worst).
   A hot object cools faster the hotter it is compared with its
   surroundings (Newton's law of cooling, beyond the spec):
        T − T_room falls exponentially, with a time constant τ.
   In a house, heat loss through each part = U × area × temperature
   difference (U-values, beyond the spec); insulation lowers U.
   ===================================================================== */
const whole = f => v => Math.abs(v - Math.round(v)) < 0.01 ? f(v) : "";
// ---------------- cooling cans ----------------
// k = 1/τ for a can of 200 g of water; each insulator adds "resistance" (in units of 1/k, seconds)
const K0 = 2.73e-4, INS = { none: { name: "bare can", add: 0 }, news: { name: "newspaper", add: 592 }, bubble: { name: "bubble wrap", add: 2587 }, cotton: { name: "cotton wool", add: 4402 }, felt: { name: "felt", add: 3094 }, foil: { name: "aluminium foil", add: 3379 } };
const kCan = (ins, layers) => 1 / (1 / K0 + INS[ins].add * layers);
// evaporation from an open can adds extra loss that grows quickly with temperature (why the fall curves upwards)
const evap = T => 2.0e-5 * (Math.exp(0.06 * (T - 20)) - 1);
function coolCan(T0, ins, layers, lid, secs = 600, Ta = 20) { let T = T0; const k = kCan(ins, layers), dt = 1; const hist = [[0, T]]; for (let t = 1; t <= secs; t++) { T -= (k * (T - Ta) + (lid ? 0 : evap(T)) * (T - Ta) / Math.max(1, T - Ta)) * dt; if (t % 15 === 0) hist.push([t, T]); } return { T, hist }; }
// ---------------- radiation ----------------
const SURF = { mblack: { name: "matt black", e: 0.95, col: "#111" }, sblack: { name: "shiny black", e: 0.845, col: "#2a2a30" }, mwhite: { name: "matt white", e: 0.795, col: "#e8e8e8" }, silver: { name: "shiny silver", e: 0.07, col: "#c8ccd4" } };
const leslie = (e, T, Ta = 20) => 1.741e-10 * e * ((T + 273) ** 4 - (Ta + 273) ** 4);   // thermopile reading (mV)
// coin drop: a plate absorbs from a heater; wax holding a coin melts at 20 + 0.57 × (absorbed ÷ loss) … modelled with τ = 184.5 s
function coinTime(e) { const X = 0.57; return e > X ? -184.5 * Math.log(1 - X / e) : Infinity; }
// ---------------- the house ----------------
const HOUSE = { walls: 100, windows: 15, floor: 50, loft: 50, vol: 250 };
const Uloft = d => 1 / (0.43 + d / 1000 / 0.04);   // W m⁻² K⁻¹, d in mm of mineral wool
const PRICE = 0.07, HOURS = 5800, TOUT = 8.6;      // 7p per kWh (gas), heating season hours, effective outside temperature
function houseLoss(o) {
  const parts = { walls: HOUSE.walls * (o.cavity ? 0.5 : 1.5), windows: HOUSE.windows * (o.glazing === "single" ? 5.0 : o.glazing === "double" ? 2.8 : 1.2), floor: HOUSE.floor * 0.6, loft: HOUSE.loft * Uloft(o.loft), air: 0.33 * o.ach * HOUSE.vol * (o.draught ? 0.6 : 1) };
  const UA = Object.values(parts).reduce((a, b) => a + b, 0), cost = UA * (o.Tin - TOUT) * HOURS / 1000 * PRICE / o.eff;
  return { parts, UA, cost, watts: UA * (o.Tin - o.Tnow) };
}

// ---------------- The page ----------------
const DEF = { view: "cans", T0: 80, ins: "none", layers: 1, lid: true, Ta: 20, surf: "mblack", Tcube: 80, loft: 270, cavity: false, glazing: "double", ach: 0.8, draught: false, Tin: 20, Tnow: 5, eff: 0.9, speed: 10 };
const P = Object.assign({}, DEF);
let rnd = K.rng(Date.now() % 9973 + 4), tC = 0, Tc = 80, histC = [], tR = 0, Tp = { mblack: 20, sblack: 20, mwhite: 20, silver: 20 }, dropped = {};
const ui = K.app({
  title: "Heating and Insulation", subject: "Physics",
  blurb: "Cooling cans and insulators, radiation from different surfaces, and the heat lost from a house: what insulation saves",
  reset: () => set({}),
  levels: { std: "Standard (iGCSE)", adv: "Advanced (A level)", specs: { std: "Pearson Edexcel International GCSE Physics (4PH1) 4(b): conduction, convection and radiation; emission and absorption and the surface; reducing unwanted energy transfer (insulation); efficiency; the practical on thermal energy transfer (cooling cans, Leslie cube); 4(c) power = energy ÷ time. ΔQ = mcΔT is 4PH1 5(c).", adv: "WJEC Eduqas thermal physics: internal energy, heat and work, the first law ΔU = Q − W, Q = mcΔT; Stefan's law. Beyond the spec: U-values, Newton's law of cooling (ln graph), emissivity." } },
  missions: [
    { title: "Which insulator is best?", q: "Wrap the can in one layer of each material and record the fall in temperature over 10 minutes. Which keeps it warmest?", hint: "Cotton wool (about 4 °C fall against 9 °C bare): it traps the most air, a very poor conductor that cannot convect when trapped in small pockets.", setup() { set({ view: "cans", ins: "cotton" }); } },
    { title: "More layers", q: "Add layers of cotton wool one at a time. Does each layer save as much as the one before?", hint: "No: 9.1, 4.3, 2.8, 2.0 … °C. Each layer adds the same resistance, but the saving gets smaller: diminishing returns (like loft insulation).", setup() { set({ view: "cans", ins: "cotton", layers: 2 }); } },
    { title: "Take the lid off", q: "Compare a can with and without a lid, starting at 80 °C. Why does the lid help so much?", hint: "Without a lid, energy is lost by evaporation and convection from the water surface. Evaporation grows quickly with temperature, so hot drinks cool fast at first.", setup() { set({ view: "cans", lid: false }); } },
    { title: "The Leslie cube", q: "Measure the infrared from each face of a cube of hot water. Which surface emits most?", hint: "Matt black emits most and shiny silver least (about 1.35 mV against 0.10 mV), even though all four faces are at the same temperature.", setup() { set({ view: "rad" }); } },
    { title: "Black or shiny: the coin drop", q: "Heat four plates equally from a heater. Coins are stuck to the back with wax. Which drops first?", hint: "Matt black absorbs infrared best and drops first (about 3 minutes); shiny silver reflects most and may never get hot enough. Good emitters are good absorbers.", setup() { set({ view: "rad" }); } },
    { title: "Loft insulation", q: "Change the loft insulation from 0 to 300 mm. How much does it save each year? Where does most heat now escape?", hint: "About £500 a year, most of it in the first 100 mm. With a well-insulated loft the walls and air leaks lose the most: cavity wall insulation and draught-proofing are next.", setup() { set({ view: "house", loft: 0 }); } },
    { title: "Turn the thermostat down", q: "Lower the thermostat from 21 °C to 19 °C. How much is saved?", hint: "About 9% (roughly £130) for each degree: heat loss is proportional to the temperature difference with outside.", setup() { set({ view: "house", Tin: 21 }); } },
    { lvl: "adv", title: "Newton's law of cooling (beyond the spec)", q: "Plot ln(T − T_room) against time for the bare can. Is it a straight line? Find the time constant.", hint: "Yes (with a lid): gradient −k, so τ = 1/k ≈ 3700 s for the bare can. The same skill as capacitor discharge and radioactive decay.", setup() { set({ view: "cans", lid: true }); } }
  ],
  batch: [
    { title: "How precise is one cooling-can result?", question: "If 300 students do the bare-can experiment, how much do their 10-minute temperature falls vary?", how: "Start 80 °C, lid on; thermometer read to ±0.25 °C at start and end; start time ±5 s; room 20 ± 1 °C.", yLabel: "fall in 10 min (°C)", reps: 300, bins: 20, theory: 80 - coolCan(80, "none", 1, true).T, theoryLabel: "model", run: (x, r) => { const Ta = 20 + r.gauss(), T = coolCan(80, "none", 1, true, 600 + 5 * r.gauss(), Ta).T; return (80 + 0.25 * r.gauss()) - (T + 0.25 * r.gauss()); }, note: "Mean about 9.1 °C, SD about 0.5 °C: two cans must differ by more than about 1 °C before you can be confident one insulator is better." },
    { title: "Layers of cotton wool", question: "How does the temperature fall in 10 minutes depend on the number of layers?", how: "Cotton wool, lid on, start 80 °C; 5 repeats with thermometer error ±0.25 °C.", xLabel: "layers", yLabel: "fall in 10 min (°C)", xs: [0, 1, 2, 3, 4, 5], reps: 5, yMin: 0, theory: n => 80 - coolCan(80, "cotton", Math.round(n), true).T, theoryLabel: "model", run: (n, r) => 80 - coolCan(80, "cotton", n, true).T + 0.35 * r.gauss(), note: "Diminishing returns: the first layer halves the loss; later layers save less and less." },
    { title: "Which insulator is best?", question: "How much does one layer of each material reduce the temperature fall?", how: "0 bare · 1 newspaper · 2 bubble wrap · 3 cotton wool · 4 felt · 5 foil; lid on; 5 repeats.", xLabel: "material", yLabel: "fall in 10 min (°C)", xs: [0, 1, 2, 3, 4, 5], reps: 5, yMin: 0, theory: x => 80 - coolCan(80, ["none", "news", "bubble", "cotton", "felt", "foil"][Math.round(x)], 1, true).T, theoryLabel: "model", run: (x, r) => 80 - coolCan(80, ["none", "news", "bubble", "cotton", "felt", "foil"][x], 1, true).T + 0.35 * r.gauss(), note: "Cotton wool best, then foil (it reflects infrared back), felt and bubble wrap; one sheet of newspaper hardly helps." },
    { title: "Starting temperature (no lid)", question: "How does the 10-minute fall depend on the starting temperature?", how: "Bare can, no lid; 3 repeats.", xLabel: "start temperature (°C)", yLabel: "fall in 10 min (°C)", xs: [40, 50, 60, 70, 80, 90], reps: 3, yMin: 0, theory: T0 => T0 - coolCan(T0, "none", 1, false).T, theoryLabel: "model", run: (T0, r) => T0 - coolCan(T0, "none", 1, false).T + 0.35 * r.gauss(), note: "Roughly in proportion to how far above room temperature it starts (Newton's law of cooling), and a little more at high temperatures because evaporation from an open can grows quickly with temperature." },
    { title: "Leslie cube: the four faces", question: "What does a thermopile read from each face of a Leslie cube at 80 °C?", how: "0 matt black · 1 shiny black · 2 matt white · 3 shiny silver; reading ±0.02 mV.", xLabel: "face", yLabel: "thermopile reading (mV)", xs: [0, 1, 2, 3], reps: 5, yMin: 0, theory: x => leslie(Object.values(SURF)[Math.round(x)].e, 80), theoryLabel: "emissivity × σ(T⁴ − T₀⁴)", run: (x, r) => leslie(Object.values(SURF)[x].e, 80) + 0.02 * r.gauss(), note: "Matt black emits most, shiny silver least (about 14 times less). Colour matters less than shininess for infrared." },
    { title: "Black or shiny plate: coin drop", question: "How long until the wax melts and the coin drops from each plate?", how: "Plates equally far from a heater; time to ±3 s.", xLabel: "plate (0 matt black · 1 shiny black · 2 matt white)", yLabel: "time to drop (s)", xs: [0, 1, 2], reps: 5, yMin: 0, theory: x => coinTime(Object.values(SURF)[Math.round(x)].e), theoryLabel: "model", run: (x, r) => coinTime(Object.values(SURF)[x].e) + 3 * r.gauss(), note: "Matt black first (about 170 s), then shiny black and matt white. Shiny silver never gets hot enough: it reflects most of the infrared." },
    { title: "Loft insulation: how thick?", question: "How does the yearly heating bill depend on the thickness of loft insulation?", how: "Typical semi (walls 100 m², loft 50 m²), 20 °C, gas at 7p per kWh, boiler 90% efficient; each winter ±8% colder or milder (the same winter for every thickness in one repeat, so only the insulation changes).", xLabel: "loft insulation (mm)", yLabel: "heating cost (£ a year)", xs: [0, 25, 50, 100, 150, 200, 270, 300], reps: 5, yMin: 0, theory: d => houseLoss(Object.assign({}, DEF, { loft: d })).cost, theoryLabel: "average year", run: (d, r, winter) => houseLoss(Object.assign({}, DEF, { loft: d })).cost * (1 + 0.08 * (winter || r).gauss()), note: "Most of the saving comes from the first 100 mm; beyond 270 mm (the UK recommendation) each extra centimetre saves little." },
    { title: "Turning the thermostat down", question: "How does the yearly cost depend on the thermostat setting?", how: "As above, 270 mm loft.", xLabel: "thermostat (°C)", yLabel: "heating cost (£ a year)", xs: [16, 17, 18, 19, 20, 21, 22, 23, 24], reps: 5, yMin: 0, fit: true, theory: T => houseLoss(Object.assign({}, DEF, { Tin: T })).cost, theoryLabel: "∝ (T − 8.6 °C)", run: (T, r, winter) => houseLoss(Object.assign({}, DEF, { Tin: T })).cost * (1 + 0.08 * (winter || r).gauss()), note: "A straight line: about £130 (9%) per °C. Heat loss is proportional to the temperature difference with outside." }
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "4PH1 4(b)", text: "Conduction: particles vibrate and pass energy to neighbours (free electrons make metals good conductors). Convection: warm fluid becomes less dense and rises. Radiation: infrared, needs no medium." },
      { lvl: "std", tag: "4PH1 4(b)", text: "Matt black surfaces are the best emitters and absorbers of infrared; shiny silver surfaces are the worst (they reflect it). Insulators trap air in small pockets to stop conduction and convection." },
      { lvl: "std", tag: "4PH1 4(b)", text: "Efficiency = useful energy out ÷ total energy in. Payback time = cost of insulation ÷ yearly saving." },
      { lvl: "adv", tag: "Eduqas thermal", text: "First law: ΔU = Q − W. Q = mcΔT. Stefan's law: P = εσAT⁴ (σ = 5.67 × 10⁻⁸ W m⁻² K⁻⁴)." },
      { lvl: "adv", tag: "Beyond the spec", text: "Heat loss rate = UAΔT. Newton's law of cooling: T − T_room = (T₀ − T_room)e^(−kt), so ln(T − T_room) against t is a straight line." }
    ],
    questions: [
      { lvl: "std", marks: 3, q: "Explain how cotton wool reduces the energy lost from a hot can.", ans: "<ul><li>it traps air, which is a poor conductor</li><li>the trapped air cannot move, so there is little convection</li><li>so energy is transferred more slowly</li></ul>" },
      { lvl: "std", marks: 2, q: () => { const h = houseLoss(Object.assign({}, P, { loft: 0 })), k = houseLoss(Object.assign({}, P, { loft: 270 })); return `Loft insulation costs £400 and cuts the yearly bill from £${h.cost.toFixed(0)} to £${k.cost.toFixed(0)}. Calculate the payback time.`; }, ans: () => { const h = houseLoss(Object.assign({}, P, { loft: 0 })), k = houseLoss(Object.assign({}, P, { loft: 270 })); return `<ul><li>saving = £${(h.cost - k.cost).toFixed(0)} a year</li><li>payback = 400 ÷ ${(h.cost - k.cost).toFixed(0)} = ${(400 / (h.cost - k.cost)).toFixed(1)} years</li></ul>`; } },
      { lvl: "adv", marks: 3, q: "A room contains 60 kg of air (c = 1000 J kg⁻¹ K⁻¹). How much energy is needed to warm it by 5 K? Why does the room take far longer to warm than this suggests?", ans: "<ul><li>Q = mcΔT = 60 × 1000 × 5 = 300 kJ</li><li>the walls, floor and furniture must be warmed too (much larger heat capacity)</li><li>and energy is lost to outside at the same time</li></ul>" },
      { lvl: "std", marks: 4, q: "Describe an experiment to compare how well different materials insulate a can of hot water.", ans: "<ul><li>Pour the same volume of hot water into identical cans, each wrapped in a different material of the same thickness (keep one unwrapped as a control)</li><li>Measure the starting temperature with a thermometer and start a stopwatch</li><li>Record the temperature every minute for about 10 minutes, with the cans in the same place in the room</li><li>The best insulator gives the smallest fall in temperature</li></ul>" },
      { lvl: "std", marks: 2, q: "Explain why a matt black car gets hotter in sunshine than a white car.", ans: "<ul><li>Matt black surfaces are good absorbers of infrared radiation</li><li>White (shiny or light) surfaces reflect most of it</li></ul>" },
      { lvl: "std", marks: 3, q: "A 2.0 kW kettle is switched on for 120 s and 200 kJ of energy goes into the water. Calculate its efficiency.", ans: "<ul><li>energy in = P × t = 2000 × 120 = 240 000 J</li><li>efficiency = useful out ÷ total in = 200 000 ÷ 240 000</li><li>= 0.83 (83%)</li></ul>" },
      { lvl: "std", marks: 3, q: "Explain how a vacuum flask keeps a drink hot.", ans: "<ul><li>The vacuum between the walls has no particles, so it stops conduction and convection</li><li>The silvered walls reflect infrared, reducing radiation</li><li>The stopper stops convection and evaporation from the top</li></ul>" },
      { lvl: "adv", marks: 3, q: "A wall of area 12 m² has a U-value of 0.30 W m⁻² K⁻¹. Inside is 20 °C and outside 4 °C. Calculate the rate of energy loss and the energy lost in one day.", ans: "<ul><li>P = UAΔT = 0.30 × 12 × 16</li><li>= 58 W</li><li>energy = P × t = 57.6 × 86 400 ≈ 5.0 MJ</li></ul>" },
      { lvl: "adv", marks: 2, q: "A can of water cools from 80 °C in a room at 20 °C and is at 50 °C after 10 minutes. Using Newton's law of cooling, estimate its temperature after 20 minutes.", ans: "<ul><li>The excess temperature halves every 10 minutes: 60 → 30 → 15 °C above the room</li><li>so about 35 °C</li></ul>" },
      { lvl: "adv", marks: 2, q: "A matt black panel of area 0.050 m² is at 330 K. Use Stefan's law to calculate the power it radiates. (σ = 5.67 × 10⁻⁸ W m⁻² K⁻⁴; treat it as a black body)", ans: "<ul><li>P = σAT⁴ = 5.67 × 10⁻⁸ × 0.050 × 330⁴</li><li>= 34 W</li></ul>" },
      { lvl: "adv", marks: 2, q: "Use the first law of thermodynamics to explain why a house stays at a steady temperature when the heating power equals the rate of energy loss.", ans: "<ul><li>ΔU = Q − W with no work done (W = 0)</li><li>the net heat in (heating − losses) is zero, so the internal energy, and with it the temperature, does not change</li></ul>" }
    ]
  },
  notes: `<h3>The models</h3>
<ul><li>Cooling cans: 200 g of water, dT/dt = −k(T − T_room) with k = 2.73 × 10⁻⁴ s⁻¹ bare; each layer of insulation adds to 1/k (cotton wool 4402 s, felt 3094 s, foil 3379 s, bubble wrap 2587 s, newspaper 592 s). Without a lid, evaporation adds 2.0 × 10⁻⁵(e^(0.06(T − 20)) − 1) K s⁻¹.</li>
<li>Leslie cube: thermopile reading ∝ emissivity × (T⁴ − T₀⁴); emissivities matt black 0.95, shiny black 0.845, matt white 0.795, shiny silver 0.07. Coin drop: plate warming with τ = 184.5 s; the wax melts when absorption overcomes losses.</li>
<li>House: heat loss = Σ UA ΔT (walls U 1.5, or 0.5 with cavity fill; windows 5.0 single, 2.8 double, 1.2 triple; floor 0.6; loft 1/(0.43 + d/0.04)) plus air leaks 0.33 × air changes × volume. Yearly cost = UA × (T_in − 8.6 °C) × 5800 h × 7p/kWh ÷ boiler efficiency.</li></ul>
<h3>Left out</h3><ul><li>Solar and internal gains, thermal mass and heating schedules, condensation, real weather. All numbers are illustrative.</li></ul>
<p>The earlier version of this simulation and its worksheets are kept in <a href="original/heating-insulation.html">original/heating-insulation.html</a>.</p>`
});

// ---------------- Controls ----------------
const ctl = {}, grp = {};
let g = ui.group("View");
ctl.view = K.seg(g, { value: "cans", options: [["cans", "☕ cooling cans"], ["rad", "🔆 radiation"], ["house", "🏠 the house"]], on: v => { P.view = v; showGroups(); } });
ctl.speed = K.slider(g, { label: "Speed", min: 1, max: 60, step: 1, value: 10, fmt: v => v + "×", on: v => P.speed = v });
ui.headerSpeed(ctl.speed);   // playback speed lives in the header, beside Pause and Reset
grp.cans = g = ui.group("Cooling cans");
ctl.T0 = K.slider(g, { label: "Starting temperature", min: 40, max: 95, step: 1, value: 80, unit: "°C", on: v => P.T0 = v });
ctl.ins = K.seg(g, { value: "none", options: Object.entries(INS).map(([k, v]) => [k, v.name]), on: v => { P.ins = v; restartCan(); } });
ctl.layers = K.slider(g, { label: "Layers", min: 0, max: 5, step: 1, value: 1, on: v => { P.layers = v; restartCan(); } });
ctl.lid = K.toggle(g, { label: "Lid on", value: true, on: v => { P.lid = v; restartCan(); } });
let rr = K.row(g); K.btn(rr, "↺ Fresh can", () => restartCan(), "primary");
grp.rad = g = ui.group("Radiation");
ctl.Tcube = K.slider(g, { label: "Leslie cube water temperature", min: 30, max: 95, step: 1, value: 80, unit: "°C", on: v => P.Tcube = v });
ctl.surf = K.seg(g, { value: "mblack", options: Object.entries(SURF).map(([k, v]) => [k, v.name]), on: v => P.surf = v });
rr = K.row(g); K.btn(rr, "↺ Restart the coin drop", () => { tR = 0; for (const k in Tp) Tp[k] = 20; dropped = {}; });
grp.house = g = ui.group("The house");
ctl.loft = K.slider(g, { label: "Loft insulation", min: 0, max: 400, step: 5, value: 270, unit: "mm", on: v => P.loft = v });
ctl.cavity = K.toggle(g, { label: "Cavity wall insulation", value: false, on: v => P.cavity = v });
ctl.glazing = K.seg(g, { value: "double", options: [["single", "single glazing"], ["double", "double"], ["triple", "triple"]], on: v => P.glazing = v });
ctl.draught = K.toggle(g, { label: "Draught-proofing", value: false, on: v => P.draught = v });
ctl.Tin = K.slider(g, { label: "Thermostat", min: 15, max: 25, step: 0.5, value: 20, unit: "°C", on: v => P.Tin = v });
ctl.Tnow = K.slider(g, { label: "Outside now", min: -10, max: 20, step: 1, value: 5, unit: "°C", on: v => P.Tnow = v });
ctl.eff = K.slider(g, { label: "Boiler efficiency", min: 0.5, max: 1, step: 0.01, value: 0.9, fmt: v => (v * 100).toFixed(0) + "%", on: v => P.eff = v });
const read = K.readout(ui.group("Readings"), [["a", ""], ["b", ""], ["c", ""], ["d", ""], ["e", ""]]);
const relabel = names => names.forEach((n, i) => read.el.children[i].firstElementChild.textContent = n);
function showGroups() { for (const k in grp) grp[k].style.display = k === P.view ? "" : "none"; }
function restartCan() { tC = 0; Tc = P.T0; histC = [[0, Tc]]; }
function set(o) { Object.assign(P, DEF, o); for (const k of ["T0", "layers", "Tcube", "loft", "Tin", "Tnow", "eff"]) ctl[k].set(P[k]); ctl.ins.set(P.ins); ctl.lid.set(P.lid); ctl.surf.set(P.surf); ctl.cavity.set(P.cavity); ctl.glazing.set(P.glazing); ctl.draught.set(P.draught); ctl.view.set(P.view); restartCan(); tR = 0; for (const k in Tp) Tp[k] = 20; dropped = {}; showGroups(); }

// ---------------- Simulation ----------------
function tick(dt) {
  const s = dt * P.speed;
  if (P.view === "cans" && tC < 1200) { const k = kCan(P.ins, P.layers); for (let i = 0; i < 10; i++) { Tc -= (k * (Tc - 20) + (P.lid ? 0 : evap(Tc))) * s / 10; tC += s / 10; } if (tC - histC[histC.length - 1][0] >= 10) histC.push([tC, Tc]); }
  if (P.view === "rad") { tR += s; for (const k in SURF) if (!dropped[k] && tR >= coinTime(SURF[k].e)) dropped[k] = tR; /* each coin drops when its plate reaches the wax's melting point */ }
}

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
const heatCol = T => { const u = K.clamp((T - 20) / 70, 0, 1); return `rgb(${Math.round(80 + 175 * u)},${Math.round(120 - 60 * u)},${Math.round(220 - 180 * u)})`; };
/* ---- Artwork (look only: nothing here changes the physics) ----
   The can, its lagging, the lid, the Leslie cube's sheen, the heater, the coins and the house are painted once
   (cached by K.fx.sprite) and stamped each frame with drawImage, so it stays smooth on a tablet. */
const labArt = (w, h) => K.fx.sprite(`hi-lab${w}x${h}`, w, h, (g) => { const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, "#111a2e"); b.addColorStop(.8, "#0b1020"); b.addColorStop(.8, "#1a2236"); b.addColorStop(1, "#0e1424"); g.fillStyle = b; g.fillRect(0, 0, w, h); });
const benchShadow = () => K.fx.sprite("hi-shadow", 128, 32, (g) => { g.translate(64, 16); g.scale(1, .25); const r = g.createRadialGradient(0, 0, 0, 0, 0, 64); r.addColorStop(0, "rgba(0,0,0,.6)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(-64, -64, 128, 128); });
// a metal can: shaded like a cylinder (bright stripe left of centre, dark edges)
const canArt = (W, H) => K.fx.sprite(`hi-can${W}x${H}`, W, H, (g) => { const m = g.createLinearGradient(0, 0, W, 0); m.addColorStop(0, "#4b5262"); m.addColorStop(.3, "#e3e8f0"); m.addColorStop(.45, "#a9b1c0"); m.addColorStop(1, "#3d4352"); g.fillStyle = m; g.fillRect(0, 0, W, H); g.fillStyle = "rgba(0,0,0,.25)"; for (const y of [8, H - 10]) g.fillRect(0, y, W, 2); });
const canShine = (W, H) => K.fx.sprite(`hi-canshine${W}x${H}`, W, H, (g) => { const r = g.createLinearGradient(0, 0, W, 0); r.addColorStop(0, "rgba(0,0,0,.35)"); r.addColorStop(.25, "rgba(255,255,255,.12)"); r.addColorStop(.35, "rgba(255,255,255,0)"); r.addColorStop(.8, "rgba(0,0,0,0)"); r.addColorStop(1, "rgba(0,0,0,.4)"); g.fillStyle = r; g.fillRect(5, 20, W - 10, H - 25); });
const lidArt = (W) => K.fx.sprite("hi-lid" + W, W, 10, (g) => { const m = g.createLinearGradient(0, 0, W, 0); m.addColorStop(0, "#4b5262"); m.addColorStop(.3, "#d0d6e2"); m.addColorStop(1, "#3d4352"); g.fillStyle = m; g.beginPath(); g.roundRect(0, 0, W, 10, 3); g.fill(); });
const tubeArt = (H) => K.fx.sprite("hi-tube" + H, 12, H + 4, (g) => { const t = g.createLinearGradient(0, 0, 12, 0); t.addColorStop(0, "#9aa3b2"); t.addColorStop(.4, "#ffffff"); t.addColorStop(1, "#aab2c0"); g.fillStyle = t; g.beginPath(); g.roundRect(1, 1, 10, H + 2, 5); g.fill(); });
// the lagging, drawn so each material is recognisable
const wrapArt = (ins, W, H) => K.fx.sprite(`hi-wrap${ins}${W}x${H}`, W, H, (g) => {
  const base = { news: "#c8c0a8", bubble: "rgba(200,230,255,.55)", cotton: "#f4f4f4", felt: "#6a4a7a", foil: "#d8dce4" }[ins], r = K.rng(3); g.fillStyle = base; g.beginPath(); g.roundRect(0, 0, W, H, 6); g.fill(); g.save(); g.clip();
  if (ins === "news") { g.fillStyle = "rgba(40,40,40,.28)"; for (let y = 6; y < H; y += 5) for (let x = 4; x < W - 4; x += 14 + (r() * 10 | 0)) g.fillRect(x, y, 8 + r() * 10, 1.5); }
  if (ins === "bubble") { for (let y = 5; y < H; y += 10) for (let x = (y / 10 % 2) * 5 + 5; x < W; x += 10) { const b = g.createRadialGradient(x - 1.5, y - 1.5, 0, x, y, 4.5); b.addColorStop(0, "rgba(255,255,255,.9)"); b.addColorStop(1, "rgba(160,200,240,.2)"); g.fillStyle = b; g.beginPath(); g.arc(x, y, 4.2, 0, 6.3); g.fill(); } }
  if (ins === "cotton") for (let i = 0; i < W * H / 30; i++) { g.fillStyle = `rgba(${r() < .5 ? "255,255,255" : "200,200,210"},.6)`; g.beginPath(); g.arc(r() * W, r() * H, 2 + r() * 3, 0, 6.3); g.fill(); }
  if (ins === "felt") for (let i = 0; i < W * H / 6; i++) { g.fillStyle = `rgba(${r() < .5 ? "150,110,170" : "60,30,70"},.35)`; g.fillRect(r() * W, r() * H, 2, 1); }
  if (ins === "foil") for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * H, L = 6 + r() * 16, a = r() * 3; g.strokeStyle = r() < .5 ? "rgba(255,255,255,.7)" : "rgba(90,96,110,.45)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + L * Math.cos(a), y + L * Math.sin(a)); g.stroke(); }
  const sh = g.createLinearGradient(0, 0, W, 0); sh.addColorStop(0, "rgba(0,0,0,.3)"); sh.addColorStop(.3, "rgba(255,255,255,.1)"); sh.addColorStop(1, "rgba(0,0,0,.35)"); g.fillStyle = sh; g.fillRect(0, 0, W, H); g.restore();
});
// a surface's sheen: shiny faces get a strong diagonal reflection, matt ones a faint even one
const faceSheen = (W, k, H = W) => K.fx.sprite(`hi-sheen${k}${W | 0}x${H | 0}`, W, H, (g) => { const shiny = k === "silver" || k === "sblack", r = g.createLinearGradient(0, 0, W, H); r.addColorStop(0, `rgba(255,255,255,${shiny ? .35 : .06})`); r.addColorStop(.35, "rgba(255,255,255,0)"); r.addColorStop(.55, `rgba(255,255,255,${shiny ? .18 : 0})`); r.addColorStop(.62, "rgba(255,255,255,0)"); r.addColorStop(1, "rgba(0,0,0,.15)"); g.fillStyle = r; g.fillRect(0, 0, W, H); });
// a thermopile: a polished cone that collects radiation, on a box
const thermopileArt = () => K.fx.sprite("hi-tp", 52, 40, (g) => { const m = g.createLinearGradient(0, 4, 0, 36); m.addColorStop(0, "#c9cfda"); m.addColorStop(.5, "#6c7385"); m.addColorStop(1, "#2c3140"); g.fillStyle = m; g.beginPath(); g.moveTo(2, 4); g.lineTo(22, 14); g.lineTo(22, 26); g.lineTo(2, 36); g.fill(); g.fillStyle = "#3d4352"; g.beginPath(); g.roundRect(20, 8, 30, 24, 3); g.fill(); g.fillStyle = "#11141b"; g.beginPath(); g.ellipse(3, 20, 2, 15, 0, 0, 6.3); g.fill(); });
// the radiant heater: a red-hot element with a soft orange glow around it
const heaterArt = (H) => K.fx.sprite("hi-heater" + (H | 0), 88, H + 48, (g) => {
  const gl = g.createLinearGradient(0, 0, 88, 0); gl.addColorStop(0, "rgba(255,110,50,0)"); gl.addColorStop(.5, "rgba(255,110,50,.35)"); gl.addColorStop(1, "rgba(255,110,50,0)"); g.fillStyle = gl; g.fillRect(0, 12, 88, H + 24);
  const e = g.createLinearGradient(24, 0, 64, 0); e.addColorStop(0, "#b83218"); e.addColorStop(.5, "#ffb36b"); e.addColorStop(1, "#b83218"); g.fillStyle = e; g.beginPath(); g.roundRect(24, 24, 40, H, 6); g.fill();
  g.strokeStyle = "rgba(255,230,180,.55)"; g.lineWidth = 1.5; for (let y = 32; y < H + 20; y += 10) { g.beginPath(); g.moveTo(28, y); g.lineTo(60, y); g.stroke(); }
});
const coinArt = () => K.fx.sprite("hi-coin", 22, 22, (g) => { const b = g.createRadialGradient(8, 8, 1, 11, 11, 10); b.addColorStop(0, "#fff2b5"); b.addColorStop(.5, "#d4af37"); b.addColorStop(1, "#7a5f12"); g.fillStyle = b; g.beginPath(); g.arc(11, 11, 9, 0, 6.3); g.fill(); g.strokeStyle = "rgba(90,70,10,.6)"; g.beginPath(); g.arc(11, 11, 6.5, 0, 6.3); g.stroke(); });
// the house view: an evening sky and lawn, then a brick house with a tiled roof
const sceneArt = (w, h, y0) => K.fx.sprite(`hi-scene${w}x${h}`, w, h, (g) => { const sky = g.createLinearGradient(0, 0, 0, y0); sky.addColorStop(0, "#0c1430"); sky.addColorStop(1, "#33406e"); g.fillStyle = sky; g.fillRect(0, 0, w, y0); const gr = g.createLinearGradient(0, y0, 0, h); gr.addColorStop(0, "#2f5a2a"); gr.addColorStop(1, "#13240f"); g.fillStyle = gr; g.fillRect(0, y0, w, h - y0); });
const houseArt = (W, H) => K.fx.sprite(`hi-house${W | 0}x${H | 0}`, W + 48, H + 124, (g) => {
  const x0 = 24, y0 = 124; g.fillStyle = "#3a2e2a"; g.fillRect(x0, y0, W, H);
  const r = K.rng(8); for (let y = 0, row = 0; y < H; y += 10, row++) for (let x = (row % 2) * -12; x < W; x += 24) { const v = 70 + r() * 30; g.fillStyle = `rgb(${v + 50 | 0},${v * .55 | 0},${v * .42 | 0})`; g.fillRect(x0 + Math.max(0, x) + 1, y0 + y + 1, Math.min(22, W - Math.max(0, x) - 1), 8); }   // bricks
  const sh = g.createLinearGradient(x0, 0, x0 + W, 0); sh.addColorStop(0, "rgba(255,255,255,.06)"); sh.addColorStop(1, "rgba(0,0,0,.25)"); g.fillStyle = sh; g.fillRect(x0, y0, W, H);
  g.save(); g.beginPath(); g.moveTo(x0 - 20, y0); g.lineTo(x0 + W / 2, y0 - 120); g.lineTo(x0 + W + 20, y0); g.closePath(); g.clip();
  g.fillStyle = "#59403a"; g.fillRect(0, 0, W + 48, y0); g.strokeStyle = "rgba(0,0,0,.3)"; g.lineWidth = 1; for (let y = y0; y > 0; y -= 9) { g.beginPath(); g.moveTo(0, y); g.lineTo(W + 48, y); g.stroke(); }   // roof tiles
  const rs = g.createLinearGradient(0, y0 - 120, 0, y0); rs.addColorStop(0, "rgba(255,255,255,.08)"); rs.addColorStop(1, "rgba(0,0,0,.25)"); g.fillStyle = rs; g.fillRect(0, 0, W + 48, y0); g.restore();
  g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x0, y0, W, 5);   // shadow under the eaves
});
function drawCans(c, w, h) {
  const cx = w * 0.3, by = h * 0.8, cw = 120, ch = 170, wrap = P.layers * (P.ins === "none" ? 0 : 10);
  c.drawImage(benchShadow(), cx - cw / 2 - wrap - 30, by - 14, cw + 2 * wrap + 60, 30);
  if (wrap) c.drawImage(wrapArt(P.ins, cw + 2 * wrap, ch + wrap + (P.lid ? 6 : 0)), cx - cw / 2 - wrap, by - ch - (P.lid ? 6 : 0));
  c.drawImage(canArt(cw, ch), cx - cw / 2, by - ch);
  // the hot water, its colour showing its temperature, darker at the bottom, with a bright surface line
  const wg = c.createLinearGradient(0, by - ch + 20, 0, by - 5); wg.addColorStop(0, heatCol(Tc)); wg.addColorStop(1, heatCol(Tc - 12)); c.fillStyle = wg; c.fillRect(cx - cw / 2 + 5, by - ch + 20, cw - 10, ch - 25);
  c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(cx - cw / 2 + 5, by - ch + 20, cw - 10, 2); c.drawImage(canShine(cw, ch), cx - cw / 2, by - ch);
  if (P.lid) { c.drawImage(lidArt(cw + 12), cx - cw / 2 - 6, by - ch - 8); } else { const t = performance.now() / 1000; c.strokeStyle = "rgba(220,230,255,.35)"; for (let i = 0; i < 5; i++) { c.beginPath(); for (let k = 0; k <= 20; k++) { const y = by - ch - 10 - k * 4, x = cx - 40 + i * 20 + 6 * Math.sin(k * 0.6 + t * 2 + i); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } TX(c, "steam: evaporation", cx, by - ch - 100, "#cfd8ea", "center", "11px"); }
  // thermometer
  c.drawImage(tubeArt(ch + 50), cx + 18, by - ch - 72); c.fillStyle = "#ff4d4d"; const hh = (Tc - 0) / 100 * (ch + 40); c.fillRect(cx + 21, by - 20 - hh, 6, hh); TX(c, Tc.toFixed(1) + " °C", cx + 36, by - 20 - hh + 4, "#ff8a70", "left", "600 14px");
  // heat flow arrows, length ∝ rate
  const rate = kCan(P.ins, P.layers) * (Tc - 20) + (P.lid ? 0 : evap(Tc)); const L = Math.min(80, rate * 4e4); c.strokeStyle = "#ff8a70"; c.lineWidth = 2; for (const [x, y, dx] of [[cx - cw / 2 - wrap, by - ch / 2, -1], [cx + cw / 2 + wrap, by - ch / 2, 1]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx * L, y); c.stroke(); } c.lineWidth = 1;
  TX(c, `${INS[P.ins].name}${P.ins !== "none" ? ` × ${P.layers}` : ""} · ${P.lid ? "lid on" : "no lid"} · ${(tC / 60).toFixed(1)} min · fallen ${(P.T0 - Tc).toFixed(1)} °C`, 20, 30, "#eef2f8", "left", "600 14px");
  // results table on the right
  const tx = w * 0.6; TX(c, "Fall in 10 minutes (model, lid on, from 80 °C):", tx, 70, "#cfd8ea", "left", "600 12.5px"); Object.entries(INS).forEach(([k, v], i) => { const f = 80 - coolCan(80, k, 1, true).T; TX(c, v.name, tx, 96 + i * 22, k === P.ins ? "#ffd166" : "#cfd8ea", "left", "12.5px"); c.fillStyle = k === P.ins ? "#ffd166" : "#3a4a6b"; c.fillRect(tx + 120, 86 + i * 22, f * 16, 12); TX(c, f.toFixed(1) + " °C", tx + 126 + f * 16, 96 + i * 22, "#8fa0bf", "left", "11px"); });
}
function drawRad(c, w, h) {
  // Leslie cube with a thermopile in front of the chosen face
  const cx = w * 0.22, cy = h * 0.35, s = 120; const faces = Object.entries(SURF);
  // the Leslie cube drawn as a block: the chosen face at the front, the next two faces as its top and side
  { const keys = Object.keys(SURF), i = keys.indexOf(P.surf), top = SURF[keys[(i + 1) % 4]].col, side = SURF[keys[(i + 2) % 4]].col, d = s * 0.16, x0 = cx - s / 2, y0 = cy - s / 2;
    c.drawImage(benchShadow(), x0 - 10, y0 + s - 10, s + d + 30, 26);
    c.fillStyle = top; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + d, y0 - d); c.lineTo(x0 + s + d, y0 - d); c.lineTo(x0 + s, y0); c.fill(); c.fillStyle = "rgba(255,255,255,.12)"; c.fill();
    c.fillStyle = side; c.beginPath(); c.moveTo(x0 + s, y0); c.lineTo(x0 + s + d, y0 - d); c.lineTo(x0 + s + d, y0 + s - d); c.lineTo(x0 + s, y0 + s); c.fill(); c.fillStyle = "rgba(0,0,0,.35)"; c.fill();
    c.fillStyle = SURF[P.surf].col; c.fillRect(x0, y0, s, s); c.drawImage(faceSheen(s, P.surf), x0, y0); c.strokeStyle = "rgba(207,216,234,.6)"; c.strokeRect(x0, y0, s, s); } TX(c, SURF[P.surf].name + " face", cx, cy + s / 2 + 18, "#cfd8ea", "center", "12px");
  const mv = leslie(SURF[P.surf].e, P.Tcube); c.drawImage(thermopileArt(), cx + s / 2 + 64, cy - 20); TX(c, "thermopile", cx + s / 2 + 90, cy - 22, "#cfd8ea", "center", "11px"); TX(c, mv.toFixed(2) + " mV", cx + s / 2 + 90, cy + 34, "#7ee787", "center", "600 14px");
  const n = Math.round(mv * 6), t = performance.now() / 1000; c.strokeStyle = "#ff8a70"; for (let i = 0; i < n; i++) { const u = (t * 0.8 + i / Math.max(1, n)) % 1, y = cy - s / 2 + 10 + (i * 37 % (s - 20)); c.beginPath(); c.moveTo(cx + s / 2 + u * 60, y); c.lineTo(cx + s / 2 + u * 60 + 10, y); c.stroke(); }
  TX(c, `water at ${P.Tcube} °C`, cx, cy - s / 2 - 10, "#cfd8ea", "center", "12px");
  // coin drop: four plates facing a heater
  const hx = w * 0.62, top = 110; c.drawImage(heaterArt(h * 0.62), hx - 20 - 24, top - 24); TX(c, "radiant heater", hx, top - 10, "#ff8a70", "center", "12px");
  faces.forEach(([k, v], i) => { const side = i % 2 ? 1 : -1, row = Math.floor(i / 2), px = hx + side * 130, py = top + 30 + row * (h * 0.32); c.fillStyle = v.col; c.fillRect(px - 8, py, 16, h * 0.24); c.drawImage(faceSheen(16, k, h * 0.24), px - 8, py); c.strokeStyle = "rgba(207,216,234,.6)"; c.strokeRect(px - 8, py, 16, h * 0.24); const fell = dropped[k] != null, cyc = fell ? Math.min(h * 0.88, py + h * 0.12 + (tR - dropped[k]) * 30) : py + h * 0.12; K.fx.stamp(c, coinArt(), px + side * 18, cyc); TX(c, `${v.name}: ${fell ? "dropped at " + dropped[k].toFixed(0) + " s" : Number.isFinite(coinTime(v.e)) ? "waiting" : "never melts"}`, px + side * 34, py + 14, "#cfd8ea", side > 0 ? "left" : "right", "11.5px"); });
  TX(c, `${tR.toFixed(0)} s since the heater was switched on`, hx, h - 18, "#eef2f8", "center", "600 13px");
}
function drawHouse(c, w, h) {
  const r = houseLoss(P), x0 = 170, y0 = h * 0.82, W = w * 0.5, H = h * 0.42, total = Object.values(r.parts).reduce((a, b) => a + b, 0), parts = r.parts;
  c.drawImage(sceneArt(w, h, y0), 0, 0, w, h); c.drawImage(houseArt(W, H), x0 - 24, y0 - H - 124);
  if (P.loft) { c.fillStyle = "#e8d080"; c.fillRect(x0, y0 - H - Math.min(30, P.loft / 10), W, Math.min(30, P.loft / 10)); }
  c.fillStyle = heatCol(P.Tin + 45); c.globalAlpha = 0.3; c.fillRect(x0 + 10, y0 - H + 10, W - 20, H - 20); c.globalAlpha = 1;
  for (let i = 0; i < 3; i++) { const wx = x0 + 30 + i * (W - 60) / 3, wy = y0 - H + 40; c.fillStyle = "#e8e2d6"; c.fillRect(wx - 4, wy - 4, 68, 68); c.fillStyle = P.glazing === "single" ? "#7fb2e8" : P.glazing === "double" ? "#5a8fc8" : "#3d6fa8"; c.fillRect(wx, wy, 60, 60);
    c.fillStyle = "#e8e2d6"; c.fillRect(wx + 28, wy, 4, 60); c.fillRect(wx, wy + 28, 60, 4); c.fillStyle = "rgba(255,255,255,.25)"; c.beginPath(); c.moveTo(wx + 4, wy + 26); c.lineTo(wx + 22, wy + 4); c.lineTo(wx + 28, wy + 4); c.lineTo(wx + 10, wy + 26); c.fill();   // frame, glazing bars and a reflection
    if (P.glazing !== "single") { c.strokeStyle = "rgba(255,255,255,.35)"; c.strokeRect(wx + 3.5, wy + 3.5, 53, 53); } }
  if (P.cavity) { c.strokeStyle = "#e8d080"; c.lineWidth = 6; c.strokeRect(x0 + 3, y0 - H + 3, W - 6, H - 6); c.lineWidth = 1; }
  // heat-loss arrows, thickness ∝ watts through each part
  const Wt = k => parts[k] * (P.Tin - P.Tnow); const arrowW = (k, x1, y1, x2, y2) => { const wv = Wt(k); c.strokeStyle = "#ff6b3d"; c.lineWidth = Math.max(1, Math.min(22, wv / 80)); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.lineWidth = 1; TX(c, `${k}: ${wv.toFixed(0)} W`, x2 + (x2 > x1 ? 8 : -8), y2 + 4, "#ff8a70", x2 > x1 ? "left" : "right", "600 12px"); };
  arrowW("loft", x0 + W / 2, y0 - H - 40, x0 + W / 2 + 120, y0 - H - 130); arrowW("walls", x0 + W, y0 - H / 2, x0 + W + 90, y0 - H / 2); arrowW("windows", x0 + W, y0 - H + 70, x0 + W + 90, y0 - H + 40); arrowW("floor", x0 + W / 2, y0, x0 + W / 2 + 90, y0 + 30); arrowW("air", x0, y0 - H / 2, x0 - 60, y0 - H / 2 - 40);
  TX(c, `Heat loss now: ${r.watts.toFixed(0)} W (UA = ${r.UA.toFixed(0)} W/K × ${(P.Tin - P.Tnow).toFixed(0)} K) · yearly bill £${r.cost.toFixed(0)}`, 20, 30, "#eef2f8", "left", "600 14px");
}
function draw() { const c = cv.ctx, w = cv.w, h = cv.h; c.drawImage(labArt(w, h), 0, 0, w, h); ({ cans: drawCans, rad: drawRad, house: drawHouse })[P.view](c, w, h); K.fx.vignette(c, w, h); }

// ---------------- Charts and readings ----------------
function charts() {
  if (P.view === "cans") {
    const th = coolCan(P.T0, P.ins, P.layers, P.lid, 1200).hist;
    chA.opts.title = "Temperature against time"; chA.opts.xLabel = "time (s)"; chA.opts.yLabel = "°C"; chA.draw([{ pts: th, color: "#3a4a6b", label: "model" }, { pts: histC, color: "#ff8a70", label: "this can" }], { xMin: 0, xMax: 1200 });
    if (ui.level === "adv") { chB.opts.title = "ln(T − T_room) against time"; chB.opts.xLabel = "time (s)"; chB.opts.yLabel = "ln(T − 20)"; const lp = histC.filter(p => p[1] > 20.5).map(([t, T]) => [t, Math.log(T - 20)]); const ser = [{ pts: lp, type: "dots", r: 3, color: "#7ee787", label: "this can" }]; if (lp.length > 3) { const f = K.linfit(lp); ser.push({ pts: [[0, f.c], [1200, f.c + f.m * 1200]], color: "#7ee787", dash: [4, 3], label: `τ = ${(-1 / f.m).toFixed(0)} s` }); } chB.draw(ser, { xMin: 0, xMax: 1200 }); }
    else { const ls = []; for (let n = 0; n <= 5; n++) ls.push([n, 80 - coolCan(80, P.ins === "none" ? "cotton" : P.ins, n, true).T]); chB.opts.title = "Fall in 10 min against layers"; chB.opts.xLabel = "layers"; chB.opts.yLabel = "°C"; chB.draw([{ pts: ls, type: "bars", w: 0.6, color: "#c9a0ff", label: P.ins === "none" ? "cotton wool" : INS[P.ins].name }], { xMin: -0.6, xMax: 5.6, yMin: 0 }); }
    relabel(["temperature", "time", "fall so far", "rate of cooling", "energy lost (Q = mcΔT)"]);
    read.set("a", Tc.toFixed(1) + " °C"); read.set("b", (tC / 60).toFixed(1) + " min"); read.set("c", (P.T0 - Tc).toFixed(2) + " °C"); read.set("d", ((kCan(P.ins, P.layers) * (Tc - 20) + (P.lid ? 0 : evap(Tc))) * 60).toFixed(3) + " °C per min"); read.set("e", (0.2 * 4180 * (P.T0 - Tc) / 1000).toFixed(1) + " kJ (200 g of water)");
    ui.hud("Trapped air is a poor conductor and cannot convect");
  } else if (P.view === "rad") {
    const pts = Object.values(SURF).map((v, i) => [i, leslie(v.e, P.Tcube)]);
    chA.opts.title = "Leslie cube: each face"; chA.opts.xLabel = "0 matt black · 1 shiny black · 2 matt white · 3 silver"; chA.opts.yLabel = "mV"; chA.draw([{ pts, type: "bars", w: 0.6, color: "#ff8a70", label: "thermopile" }], { xMin: -0.6, xMax: 3.6, yMin: 0 });
    const tp = []; for (let T = 20; T <= 95; T += 1) tp.push([T, leslie(SURF[P.surf].e, T)]);
    chB.opts.title = "Reading against water temperature"; chB.opts.xLabel = "°C"; chB.opts.yLabel = "mV"; chB.draw([{ pts: tp, color: "#ffd166", label: SURF[P.surf].name }, { pts: [[P.Tcube, leslie(SURF[P.surf].e, P.Tcube)]], type: "dots", r: 6, color: "#fff", label: "now" }], { xMin: 20, yMin: 0 });
    relabel(["thermopile now", "emissivity", "coin drop: matt black", "coin drop: shiny silver", "Stefan's law (A level)"]);
    read.set("a", leslie(SURF[P.surf].e, P.Tcube).toFixed(3) + " mV"); read.set("b", SURF[P.surf].e.toFixed(3)); read.set("c", coinTime(0.95).toFixed(0) + " s"); read.set("d", "never (reflects most)"); read.set("e", "P = εσAT⁴: ∝ T⁴ in kelvin");
    ui.hud("Good emitters are good absorbers: matt black best, shiny silver worst");
  } else {
    const r = houseLoss(P), ks = Object.keys(r.parts);
    chA.opts.title = "Where the heat goes"; chA.opts.xLabel = "walls · windows · floor · loft · air"; chA.opts.yLabel = "W per K"; chA.draw([{ pts: ks.map((k, i) => [i, r.parts[k]]), type: "bars", w: 0.6, color: "#ff8a70", label: "UA" }], { xMin: -0.6, xMax: 4.6, yMin: 0 });
    const lp = []; for (let d = 0; d <= 400; d += 10) lp.push([d, houseLoss(Object.assign({}, P, { loft: d })).cost]);
    chB.opts.title = "Yearly bill against loft insulation"; chB.opts.xLabel = "loft insulation (mm)"; chB.opts.yLabel = "£ a year"; chB.draw([{ pts: lp, color: "#7ee787", label: "bill" }, { pts: [[P.loft, r.cost]], type: "dots", r: 6, color: "#fff", label: "now" }], { xMin: 0, yMin: 0 });
    const base = houseLoss(Object.assign({}, P, { loft: 0 }));
    relabel(["heat loss now", "yearly bill", "saved by the loft insulation", "payback (£400 for 270 mm)", "per °C on the thermostat"]);
    read.set("a", r.watts.toFixed(0) + " W"); read.set("b", "£" + r.cost.toFixed(0)); read.set("c", "£" + (base.cost - r.cost).toFixed(0) + " a year"); read.set("d", (400 / Math.max(1, base.cost - houseLoss(Object.assign({}, P, { loft: 270 })).cost)).toFixed(1) + " years"); read.set("e", "£" + (r.UA * HOURS / 1000 * PRICE / P.eff).toFixed(0) + " a year");
    ui.hud("Heat loss = U × area × temperature difference");
  }
}
let frame = 0;
ui.run(dt => { if (dt > 0) tick(dt); }, () => { draw(); if (frame++ % 6 === 0) charts(); });
set({});
ui.tip("Three views at the top of the controls. The can is cooling at 10× speed.", 6000);
