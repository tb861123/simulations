/* =====================================================================
   HOMEOSTASIS
   Keeping conditions inside the body steady, by NEGATIVE FEEDBACK: a
   change is detected by receptors, a coordination centre responds, and
   effectors bring the value back towards normal.
     * BLOOD GLUCOSE: after a meal glucose rises; beta cells in the
       pancreas release INSULIN, which makes the liver and muscles take
       glucose in (the liver stores it as glycogen). When it falls, alpha
       cells release GLUCAGON and the liver releases glucose.
       Type 1 diabetes: no insulin made. Type 2: cells respond less to
       insulin and less is made.
     * BODY TEMPERATURE (about 37 °C): too hot → sweating, vasodilation;
       too cold → shivering, vasoconstriction (the hypothalamus controls
       it).
     * WATER: the kidneys filter the blood and reabsorb what is needed.
       If the blood is too concentrated, the pituitary releases ADH, the
       collecting ducts reabsorb more water, and a little concentrated
       urine is made.
   The models are simple, with typical values for an adult.
   ===================================================================== */
const whole = f => v => Math.abs(v - Math.round(v)) < 0.01 ? f(v) : "";
const clock = m => { const h = Math.floor(6 + m / 60) % 24, mm = Math.floor(m % 60); return (h < 10 ? "0" : "") + h + ":" + (mm < 10 ? "0" : "") + mm; };
/* ---- blood glucose, one step of dt minutes from 06:00 ----
   G glucose (mmol/L), I insulin (relative), Gn glucagon (relative), gly liver glycogen (g), gut carbohydrate in the gut (g).
   o = { who: "none" | "t2" | "t1", treat: "none" | "insulin" | "metformin", walk, meals: [[minute, grams]], ins: [[minute, units]] } */
const MEALS = [[90, 60], [390, 80], [750, 90]];                                     // breakfast 07:30, lunch 12:30, dinner 18:30 (grams of carbohydrate)
function gluStep(s, o, dt) {
  const beta = o.who === "t1" ? 0 : o.who === "t2" ? 0.08 : 1, sens = (o.who === "t2" ? 0.12 : 1) * (o.treat === "metformin" ? 1.4 : 1) * (o.sensF || 1);
  for (const [m, g] of o.meals || MEALS) if (s.t <= m && s.t + dt > m) s.gut += g;
  for (const [m, u] of o.ins || []) if (s.t <= m && s.t + dt > m) s.depot += u;
  const absorb = 0.015 * s.gut, toBlood = absorb * 0.37;                          // 1 g of glucose in 15 L of fluid raises it by 0.37 mmol/L
  const secrete = beta * 0.9 * Math.pow(Math.max(0, s.G - 4.6), 1.3), injected = 0.04 * s.depot + (o.treat === "insulin" && o.who === "t1" ? 0.02 : 0);
  s.I += (secrete + injected * 6 - 0.12 * s.I) * dt; s.depot -= 0.04 * s.depot * dt;
  s.Gn += ((s.G < 4.8 ? (4.8 - s.G) * 2 : 0) - 0.2 * s.Gn) * dt;
  const muscle = 0.0045 * sens * s.I * s.G + (o.walk && s.t > 540 && s.t < 600 ? 0.025 : 0), brain = 0.035;
  const store = Math.min(0.006 * sens * s.I * s.G, s.gly < 100 ? 1 : 0), release = s.gly > 0 ? (0.035 + 0.05 * s.Gn) * (o.treat === "metformin" ? 0.65 : 1) * (o.who === "t2" ? 1.3 : 1) / (1 + 0.6 * s.I * sens) : 0;
  const urine = s.G > 10 ? 0.012 * (s.G - 10) : 0;
  s.G = Math.max(1.5, s.G + (toBlood + release - muscle - brain - store - urine) * dt); s.gut -= absorb * dt; s.gly = Math.max(0, Math.min(100, s.gly + (store - release) / 0.37 * 0.18 * dt)); s.t += dt;
  s.rates = { absorb: toBlood, release, muscle, store, urine, secrete };
}
const GLU0 = () => ({ t: 0, G: 5, I: 0.4, Gn: 0, gly: 70, gut: 0, depot: 0 });
function glucoseDay(o) { const s = GLU0(), pts = []; for (let k = 0; k < 1080; k++) { gluStep(s, o, 1); if (k % 5 === 0) pts.push([s.t, s.G, s.I, s.Gn, s.gly]); } return pts; }
function gtt(o) { const s = GLU0(); for (let k = 0; k < 120; k++) gluStep(s, Object.assign({}, o, { meals: [[0, 75]] }), 1); return s.G; }
/* ---- body temperature: heat made by the body (W) against heat lost; one step of dt minutes. 70 kg body, 245 kJ per °C */
function tempStep(s, o, dt) {
  const ctl = o.control !== false, err = s.T - 37, act = { rest: 0, walk: 220, run: 700 }[o.act];
  const shiver = ctl && err < -0.1 ? Math.min(400, 500 * (-err - 0.1)) : 0, sweat = ctl && err > 0.1 ? Math.min(1000, 900 * (err - 0.1)) * (1 - 0.8 * o.hum) : 0;
  const flow = ctl ? Math.max(0.35, Math.min(3, 1 + 2.2 * err)) : 1;          // skin blood flow: vasodilation (> 1) or vasoconstriction (< 1)
  const ins = { light: 1, normal: 0.6, warm: 0.3 }[o.clothes], kSkin = 9 * ins * (0.5 + 0.5 * flow);
  s.Tskin = (s.T * flow + o.air * 0.8) / (flow + 0.8);
  const made = 80 + act + shiver, lost = kSkin * (s.Tskin - o.air) + sweat;
  s.T += (made - lost) * 60 * dt / 245000; s.t += dt; s.fx = { made, lost, shiver, sweat, flow };
}
function coreAfter(o, mins = 180) { const s = { T: 37, Tskin: 33, t: 0 }; for (let k = 0; k < mins * 2; k++) tempStep(s, o, 0.5); return s; }
/* ---- water balance: body water W (L), solutes S (mOsm); osmolarity = S ÷ W. ADH rises above 285 mOsm/kg; urine flow falls as ADH rises */
function waterStep(s, o, dt) {
  const osm = s.S / s.W, adh = o.di ? 0 : 10 / (1 + Math.exp(-(osm - 284) / 1.5));          // ADH released by the pituitary as the blood gets more concentrated
  const urine = (0.4 + 15 * Math.exp(-(osm - 279) / 1.5) * (adh < 0.5 ? 1.5 : 1) + (o.di ? 8 : 0)) / 1000;   // L per minute: about 15 cm³/min when dilute, 0.4 when concentrated
  const sweat = o.heat ? 0.015 : 0, glucoseLoss = o.glu > 10 ? (o.glu - 10) * 0.6 : 0;
  s.W += (-Math.min(urine, 0.02) - sweat - 0.0005) * dt; s.S += (o.heat ? -sweat * 50 : 0) * dt; s.t += dt;     // solutes are excreted at the rate they are eaten, except salt lost in sweat
  s.osm = osm; s.adh = adh; s.urine = Math.min(urine, 0.02) * 1000; s.ug = glucoseLoss; s.vol += s.urine * dt;
}
const WAT0 = () => ({ W: 42, S: 42 * 285, t: 0, vol: 0 });
function urineAfterDrink(L, mins = 120) { const s = WAT0(); s.W += L; let v = 0; for (let k = 0; k < mins; k++) { waterStep(s, {}, 1); v += s.urine; } return v; }

// ---------------- The page ----------------
const P = { view: "glucose", who: "none", treat: "none", walk: false, air: 20, hum: 0.4, act: "rest", clothes: "normal", control: true, ecto: false, heat: false, glu: 5, di: false, pos: false };
let rnd = K.rng(Date.now() % 99991 + 31), speed = 1, GS = GLU0(), ghist = [], ins = [], TS = { T: 37, Tskin: 33, t: 0 }, thist = [], liz = { T: 30, sun: true }, WS = WAT0(), whist = [], FB = { x: 0, t: 0, hist: [] }, gtts = [], tg = 0;
const ui = K.app({
  title: "Homeostasis", subject: "Biology",
  blurb: "Blood glucose and diabetes, body temperature, the kidney and water balance, and negative feedback",
  reset: () => set({ view: P.view }),
  levels: { std: "Standard (iGCSE)", adv: "Advanced (A level)", specs: { std: "Pearson Edexcel International GCSE Biology (4BI1) 2(j) co-ordination and response: homeostasis; insulin and the control of blood glucose with the liver's glycogen store; thermoregulation by the skin (sweating, vasodilation, vasoconstriction, shivering); hormones (ADH, adrenaline); 2(i) excretion: the kidney, ultrafiltration, selective reabsorption, ADH and osmoregulation (Biology only). Glucagon, negative feedback and diabetes types are beyond the 4BI1 wording.", adv: "OCR A level Biology A (H420) 5.1.1 communication and homeostasis (negative and positive feedback, endotherms and ectotherms), 5.1.2 excretion (the nephron, ADH, kidney failure), 5.1.4 hormonal communication (insulin, glucagon, diabetes types 1 and 2 and their treatment)." } },
  missions: [
    { title: "A day of meals", q: "Run a normal day. How high does blood glucose go after a meal, and how quickly does it come back? What does insulin do?", hint: "It rises to about 7–8 mmol/L after each meal and returns to about 5 within two hours. Beta cells detect the rise and release insulin; liver and muscle cells take up glucose and the liver stores it as glycogen. That is negative feedback.", setup() { set({ view: "glucose", who: "none" }); } },
    { title: "Type 1 diabetes", q: "Switch to type 1 diabetes with no treatment. What happens? Then give insulin injections with each meal.", hint: "No insulin is made, so glucose climbs above 15–20 mmol/L and spills into the urine. Injecting insulin before meals (matched to the carbohydrate) brings it back into a safer range: treatment, not a cure.", setup() { set({ view: "glucose", who: "t1", treat: "none" }); } },
    { title: "Type 2 diabetes", q: "Compare type 2 diabetes with and without metformin and a walk after lunch.", hint: "Cells respond poorly to insulin (insulin resistance), so glucose stays high for longer. Exercise uses glucose and improves sensitivity; metformin reduces glucose release by the liver. Diet and weight loss are the first treatment.", setup() { set({ view: "glucose", who: "t2" }); } },
    { title: "Glucose tolerance test", q: "Run a glucose tolerance test (75 g of glucose, measured after 2 hours) for each type of person. Which are above 11.1 mmol/L (diabetes)?", hint: "No diabetes: under 7.8 mmol/L at 2 hours. Type 2: often above 11.1. Type 1 untreated: very high. The test shows how well the body brings glucose back down.", setup() { set({ view: "glucose", who: "none" }); runGTT(); } },
    { title: "A hot day", q: "Put the person in 38 °C air and make them run. How does the body keep its core temperature near 37 °C?", hint: "Sweat glands release sweat, which cools the skin as it evaporates; arterioles to the skin dilate (vasodilation), so more blood flows near the surface and loses heat. In humid air sweat evaporates less, so it works less well.", setup() { set({ view: "temp", air: 38, act: "run", hum: 0.3 }); } },
    { title: "Out in the cold", q: "Put the person in 0 °C air in light clothes. What responses keep them warm? Then switch off the control.", hint: "Shivering (muscles contract, releasing heat), vasoconstriction (less blood to the skin, so less heat lost), hairs stand up. With no control, the core temperature keeps falling: hypothermia.", setup() { set({ view: "temp", air: 0, act: "rest", clothes: "light" }); } },
    { title: "Drinking and ADH", q: "Drink a litre of water. What happens to ADH and the amount of urine? Then try a hot day with no drink.", hint: "The blood becomes more dilute, so the pituitary releases less ADH; the collecting ducts become less permeable, less water is reabsorbed, and lots of dilute urine is made. On a hot day sweating concentrates the blood, ADH rises and a little concentrated urine is made.", setup() { set({ view: "kidney" }); drink(1); } },
    { title: "Glucose in the urine", q: "Raise blood glucose above 10 mmol/L. What appears in the urine? Why?", hint: "All glucose is normally reabsorbed in the proximal tubule, but the carriers can only take up so much. Above about 10 mmol/L (the renal threshold) some is left in the urine: a sign of untreated diabetes.", setup() { set({ view: "kidney", glu: 14 }); } },
    { lvl: "adv", title: "Endotherm and ectotherm", q: "Compare the person with a lizard as the air temperature changes. How does the lizard control its temperature?", hint: "Mammals (endotherms) make heat internally and keep their core temperature constant over a wide range of air temperatures. The lizard (an ectotherm) depends on outside heat and controls its temperature by behaviour: basking in the sun, moving to the shade.", setup() { set({ view: "temp", ecto: true, air: 20 }); } },
    { lvl: "adv", title: "Positive feedback", q: "Switch the feedback loop to positive feedback and disturb it. What happens? Where does this happen in the body?", hint: "Positive feedback increases the change instead of reversing it, so it runs away. It is useful only for things that must finish quickly: oxytocin in childbirth, blood clotting, the action potential (Na⁺ channels). Homeostasis uses negative feedback.", setup() { set({ view: "fb", pos: true }); } }
  ],
  batch: [
    { title: "Glucose tolerance test", question: "Blood glucose 2 hours after drinking 75 g of glucose, for different people.", how: "1 no diabetes, 2 type 2 diabetes, 3 type 1 (untreated). Each person's insulin sensitivity varies ±20%; meter ±0.3 mmol/L. WHO: under 7.8 normal, 11.1 or more diabetes.", xLabel: "person (1 none, 2 type 2, 3 type 1)", yLabel: "glucose at 2 hours (mmol/L)", xs: [1, 2, 3], reps: 8, yMin: 0, run: (x, r) => gtt({ who: ["none", "t2", "t1"][x - 1], treat: "none", sensF: 1 + 0.2 * r.gauss() }) + 0.3 * r.gauss(), note: "People without diabetes are back near normal; type 2 is usually above 11.1 mmol/L; type 1 untreated is very high." },
    { title: "Insulin sensitivity and the peak after a meal", question: "How does insulin sensitivity change the highest glucose reached after lunch?", how: "Lunch of 80 g carbohydrate; insulin sensitivity from 20% to 120% of normal; meter ±0.2 mmol/L.", xLabel: "insulin sensitivity (× normal)", yLabel: "peak glucose after lunch (mmol/L)", xs: [0.2, 0.4, 0.6, 0.8, 1, 1.2], reps: 3, yMin: 0, run: (x, r) => { const d = glucoseDay({ who: "none", treat: "none", sensF: x }); return Math.max(...d.filter(q => q[0] > 390 && q[0] < 600).map(q => q[1])) + 0.2 * r.gauss(); }, note: "The less sensitive the cells, the higher and longer the peak: insulin resistance is the start of type 2 diabetes." },
    { title: "Core temperature against air temperature", question: "After 3 hours at rest, how does core temperature depend on the air temperature? (Dashed: the same body with no control.)", how: "Normal clothes, 40% humidity; individual variation ±0.1 °C.", xLabel: "air temperature (°C)", yLabel: "core temperature (°C)", xs: [-5, 0, 5, 10, 15, 20, 25, 30, 35, 40], reps: 3, theory: a => coreAfter({ air: a, hum: 0.4, act: "rest", clothes: "normal", control: false }).T, theoryLabel: "no control", run: (x, r) => coreAfter({ air: x, hum: 0.4, act: "rest", clothes: "normal", control: true }).T + 0.1 * r.gauss(), note: "With the hypothalamus in control the core stays within about a degree of 37 °C over a huge range of air temperatures; without control it follows the surroundings." },
    { title: "Sweating and air temperature", question: "How much heat does sweating remove while walking, at different air temperatures?", how: "Walking, normal clothes, 40% humidity, after 1 hour.", xLabel: "air temperature (°C)", yLabel: "heat lost by sweating (W)", xs: [10, 15, 20, 25, 30, 35, 40], reps: 3, yMin: 0, run: (x, r) => coreAfter({ air: x, hum: 0.4, act: "walk", clothes: "normal", control: true }, 60).fx.sweat * (1 + 0.05 * r.gauss()), note: "Walking makes enough heat that some sweating is needed even in cool air; it doubles by 40 °C, because the hotter the air, the less heat the skin can lose by radiation and convection." },
    { title: "Drinking and urine", question: "How much urine is made in 2 hours after drinking different volumes of water?", how: "Drink at time 0; ±5% measurement.", xLabel: "water drunk (litres)", yLabel: "urine in 2 hours (cm³)", xs: [0, 0.25, 0.5, 0.75, 1, 1.5], reps: 3, yMin: 0, run: (x, r) => urineAfterDrink(x) * (1 + 0.05 * r.gauss()), note: "More water drunk → more dilute blood → less ADH → more urine. The kidneys get rid of the extra water within a couple of hours." },
    { title: "The renal threshold", question: "How much glucose appears in the urine at different blood glucose concentrations?", how: "All glucose is reabsorbed up to about 10 mmol/L; above that the carriers are saturated. ±5%.", xLabel: "blood glucose (mmol/L)", yLabel: "glucose lost in urine (mmol per hour)", xs: [4, 6, 8, 10, 12, 14, 16, 18, 20], reps: 3, yMin: 0, theory: g => g > 10 ? (g - 10) * 0.6 : 0, theoryLabel: "model", run: (x, r) => (x > 10 ? (x - 10) * 0.6 : 0) * (1 + 0.05 * r.gauss()), note: "None below the threshold, then rising in proportion: a positive urine test for glucose (Benedict's or a dipstick) suggests diabetes." }
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "4BI1 2.81", text: "Homeostasis: maintaining a constant internal environment (glucose, temperature, water) despite changes inside and outside the body." },
      { lvl: "std", tag: "4BI1 2.94", text: "High blood glucose → pancreas releases insulin → liver and muscle cells take up glucose; the liver converts it to glycogen. (Beyond 4BI1: low glucose → glucagon → glycogen to glucose.)" },
      { lvl: "std", tag: "beyond 4BI1", text: "Type 1 diabetes: no insulin made; treated with insulin injections. Type 2: cells stop responding to insulin; treated with diet, exercise, drugs (metformin) and sometimes insulin." },
      { lvl: "std", tag: "4BI1 2.93", text: "Too hot: sweating (evaporation cools the skin), vasodilation (more blood near the surface). Too cold: shivering, vasoconstriction, hairs raised. Controlled by the hypothalamus." },
      { lvl: "std", tag: "4BI1 2.77B", text: "Kidney: ultrafiltration in the glomerulus; selective reabsorption of glucose (proximal tubule); water reabsorbed in the collecting duct under the control of ADH." },
      { lvl: "std", tag: "4BI1 2.79B", text: "Blood too concentrated → pituitary releases ADH → collecting ducts more permeable → more water reabsorbed → small volume of concentrated urine." },
      { lvl: "adv", tag: "H420 5.1.1", text: "Negative feedback reverses a change and keeps a value near its set point; positive feedback amplifies a change (childbirth, clotting, action potentials)." },
      { lvl: "adv", tag: "H420 5.1.4", text: "Beta cells: glucose enters by GLUT2, ATP closes K⁺ channels, depolarisation opens Ca²⁺ channels, insulin released by exocytosis. Glucagon (alpha cells) stimulates glycogenolysis and gluconeogenesis." },
      { lvl: "adv", tag: "H420 5.1.1", text: "Endotherms make heat internally and regulate physiologically; ectotherms depend on external heat and regulate by behaviour (basking, shade)." }
    ],
    questions: [
      { lvl: "std", marks: 3, q: "Describe how the body responds to a rise in blood glucose after a meal.", ans: "<ul><li>the pancreas detects the rise and releases insulin</li><li>insulin makes liver and muscle cells take up glucose</li><li>the liver converts glucose to glycogen, so the level falls back to normal</li></ul>" },
      { lvl: "std", marks: 3, q: "Explain how sweating and vasodilation cool the body.", ans: "<ul><li>sweat evaporates from the skin, using heat energy from the skin</li><li>vasodilation: arterioles to the skin widen</li><li>more blood flows near the surface, so more heat is lost by radiation</li></ul>" },
      { lvl: "std", marks: 3, q: "On a hot day a person makes a small volume of dark urine. Explain why.", ans: "<ul><li>water lost in sweat makes the blood more concentrated</li><li>the pituitary releases more ADH</li><li>the collecting ducts reabsorb more water, so little, concentrated urine is made</li></ul>" },
      { lvl: "std", marks: 2, q: () => `Blood glucose rose from 5.0 to ${(GS.G > 5.5 ? GS.G : 8).toFixed(1)} mmol/L after a meal. Calculate the percentage increase.`, ans: () => { const g = GS.G > 5.5 ? GS.G : 8; return `<ul><li>increase = ${(g - 5).toFixed(1)} mmol/L</li><li>% increase = ${(g - 5).toFixed(1)} ÷ 5.0 × 100 = ${((g - 5) / 5 * 100).toFixed(0)}%</li></ul>`; } },
      { lvl: "std", marks: 2, q: "Explain why glucose is found in the urine of a person with untreated diabetes.", ans: "<ul><li>blood glucose is so high that more is filtered than the tubule carriers can reabsorb</li><li>the extra glucose stays in the filtrate and passes into the urine</li></ul>" },
      { lvl: "adv", marks: 3, q: "Explain the difference between negative and positive feedback, with an example of each.", ans: "<ul><li>negative feedback reverses a change, returning the value to the set point (e.g. blood glucose, temperature)</li><li>positive feedback increases the change further</li><li>e.g. oxytocin and contractions in childbirth, or blood clotting</li></ul>" },
      { lvl: "adv", marks: 4, q: "Describe how a rise in blood glucose causes beta cells to release insulin.", ans: "<ul><li>glucose enters the beta cell (GLUT2) and is respired, making more ATP</li><li>ATP closes K⁺ channels, so the membrane depolarises</li><li>voltage-gated Ca²⁺ channels open and Ca²⁺ diffuses in</li><li>vesicles of insulin are released by exocytosis</li></ul>" },
      { lvl: "adv", marks: 3, q: "Compare the causes and treatments of type 1 and type 2 diabetes.", ans: "<ul><li>type 1: beta cells destroyed (autoimmune), so no insulin; treated with insulin injections</li><li>type 2: target cells respond less to insulin (often linked to obesity) / less insulin released</li><li>treated with diet, exercise and drugs (e.g. metformin), insulin later if needed</li></ul>" },
      { lvl: "adv", marks: 3, q: "Explain how ADH increases the reabsorption of water in the collecting duct.", ans: "<ul><li>ADH binds to receptors on collecting duct cells</li><li>vesicles containing aquaporins fuse with the membrane</li><li>more water moves out of the duct by osmosis into the medulla, which has a low water potential</li></ul>" },
      { lvl: "adv", marks: 2, q: "A lizard basks in the sun in the morning. Explain why, and why a mammal does not need to.", ans: "<ul><li>the lizard is an ectotherm: it relies on external heat to raise its body temperature for enzyme activity</li><li>a mammal is an endotherm: it releases heat by respiration and controls its temperature physiologically</li></ul>" }
    ]
  },
  notes: `<h3>The models (simple, typical adult values)</h3>
<ul><li><b>Glucose</b> (1-minute steps from 06:00): carbohydrate is absorbed from the gut; beta cells release insulin in proportion to the rise above about 4.6 mmol/L (none in type 1, less in type 2); insulin drives uptake by muscle and storage as glycogen in the liver; below about 4.8 mmol/L glucagon makes the liver release glucose; the brain uses glucose steadily; above 10 mmol/L some is lost in urine. Type 2: insulin sensitivity 12% of normal and a much smaller insulin response from the beta cells. Treatments: insulin injected with meals (1 unit per 10 g carbohydrate) plus a background dose; metformin (less release by the liver, better sensitivity); a walk after lunch.</li>
<li><b>Temperature</b>: heat made (80 W at rest, more with activity and shivering) against heat lost from the skin (depends on air temperature, clothes and skin blood flow) and by sweating (less in humid air). The hypothalamus control switches sweating, shivering and vasodilation/constriction on in proportion to the error from 37 °C.</li>
<li><b>Water</b>: body water and solutes give the blood's concentration; ADH rises above about 283 mOsm/kg; urine flow falls as ADH rises (from about 14 to 0.5 cm³ per minute).</li></ul>
<h3>Simplifications</h3>
<ul><li>One compartment for glucose and water; no fat, adrenaline, exercise hormones or individual differences beyond the settings. Not medical advice.</li>
<li>The earlier version's nephron diagram, urine tests and colorimeter, kidney failure and dialysis, and the beta-cell and cAMP signalling diagrams are not included here.</li></ul>
<p>The earlier version of this simulation, with its worksheets, is kept in <a href="original/homeostasis.html">original/homeostasis.html</a>.</p>`
});

// ---------------- Controls ----------------
const ctl = {}, grp = {};
let g = ui.group("View");
ctl.view = K.seg(g, { value: "glucose", options: [["glucose", "🩸 Blood glucose"], ["temp", "🌡️ Body temperature"], ["kidney", "🫘 Kidney and water"], ["fb", "📡 Feedback"]], on: v => set({ view: v }) });
grp.glucose = g = ui.group("A day");
ctl.who = K.seg(g, { label: "Person", value: "none", options: [["none", "no diabetes"], ["t2", "type 2"], ["t1", "type 1"]], on: v => set({ view: "glucose", who: v, treat: P.treat, walk: P.walk }) });
ctl.treat = K.seg(g, { label: "Treatment", value: "none", options: [["none", "none"], ["insulin", "insulin injections"], ["metformin", "metformin"]], on: v => set({ view: "glucose", who: P.who, treat: v, walk: P.walk }) });
ctl.walk = K.toggle(g, { label: "Walk after lunch (15:00–16:00)", value: false, on: v => set({ view: "glucose", who: P.who, treat: P.treat, walk: v }) });
let rg = K.row(g); K.btn(rg, "🧪 Glucose tolerance test", () => runGTT(), "primary"); K.btn(rg, "↺ Start the day again", () => restartGlu());
grp.temp = g = ui.group("Conditions");
ctl.air = K.slider(g, { label: "Air temperature", min: -10, max: 45, step: 1, value: 20, unit: "°C", on: v => P.air = v });
ctl.hum = K.slider(g, { label: "Humidity", min: 0, max: 1, step: 0.05, value: 0.4, fmt: v => (v * 100).toFixed(0) + "%", on: v => P.hum = v });
ctl.act = K.seg(g, { label: "Activity", value: "rest", options: [["rest", "resting"], ["walk", "walking"], ["run", "running"]], on: v => P.act = v });
ctl.clothes = K.seg(g, { label: "Clothes", value: "normal", options: [["light", "light"], ["normal", "normal"], ["warm", "warm"]], on: v => P.clothes = v });
ctl.control = K.toggle(g, { label: "Hypothalamus control working", value: true, on: v => P.control = v });
ctl.ecto = K.toggle(g, { label: "Compare a lizard (ectotherm, A level)", value: false, on: v => P.ecto = v });
grp.kidney = g = ui.group("Water");
let rk = K.row(g); K.btn(rk, "💧 Drink 0.5 L", () => drink(0.5), "primary"); K.btn(rk, "💧 Drink 1 L", () => drink(1)); K.btn(rk, "🧂 Salty meal", () => { WS.S += 900; });
ctl.heat = K.toggle(g, { label: "Exercise in the heat (sweating)", value: false, on: v => P.heat = v });
ctl.glu = K.slider(g, { label: "Blood glucose", min: 4, max: 20, step: 0.5, value: 5, unit: "mmol/L", on: v => P.glu = v });
ctl.di = K.toggle(g, { label: "No ADH made (diabetes insipidus, A level)", value: false, on: v => P.di = v });
grp.fb = g = ui.group("Feedback loop");
let rf = K.row(g); K.btn(rf, "⚡ Disturb it", () => { FB.x += 3; }, "primary"); K.btn(rf, "Disturb the other way", () => { FB.x -= 3; });
ctl.pos = K.toggle(g, { label: "Positive feedback instead (A level)", value: false, on: v => { P.pos = v; FB = { x: 0.3, t: 0, hist: [] }; } });
ctl.speed = K.slider(ui.group("Watch"), { label: "Speed", min: 0.25, max: 8, step: 0.25, value: 1, fmt: v => v + "×", on: v => speed = v });
ui.headerSpeed(ctl.speed);   // playback speed lives in the header, beside Pause and Reset
const read = K.readout(ui.group("Readings"), [["a", ""], ["b", ""], ["c", ""], ["d", ""]]);
const relabel = l => l.forEach((x, i) => read.el.children[i].firstElementChild.textContent = x);
function insPlan() { return P.who === "t1" && P.treat === "insulin" ? MEALS.map(([m, gr]) => [m - 15, gr / 20]) : P.who === "t2" && P.treat === "insulin" ? MEALS.map(([m, gr]) => [m - 15, gr / 20]) : []; }
function gopts() { return { who: P.who, treat: P.treat, walk: P.walk, ins: insPlan() }; }
function restartGlu() { GS = GLU0(); ghist = []; }
function runGTT() { const v = gtt({ who: P.who, treat: "none" }); gtts.push({ who: P.who, v }); if (gtts.length > 9) gtts.shift(); ui.tip(`Glucose tolerance test (${({ none: "no diabetes", t2: "type 2", t1: "type 1" })[P.who]}): ${v.toFixed(1)} mmol/L after 2 hours`, 4000); }
function drink(L) { WS.W += L; }
function set(o) {
  Object.assign(P, { who: "none", treat: "none", walk: false, air: 20, hum: 0.4, act: "rest", clothes: "normal", control: true, ecto: false, heat: false, glu: 5, di: false, pos: false }, o);
  for (const k of ["view", "who", "treat", "act", "clothes"]) ctl[k].set(P[k]); for (const k of ["air", "hum", "glu"]) ctl[k].set(P[k]); for (const k of ["walk", "control", "ecto", "heat", "di", "pos"]) ctl[k].set(P[k]);
  for (const k in grp) grp[k].style.display = k === P.view ? "" : "none";
  restartGlu(); TS = { T: 37, Tskin: 33, t: 0 }; thist = []; liz = { T: 30, sun: true }; WS = WAT0(); whist = []; FB = { x: P.pos ? 0.3 : 0, t: 0, hist: [] };
  relabel({ glucose: ["time", "blood glucose", "insulin · glucagon", "liver glycogen"], temp: ["core temperature", "skin temperature", "heat made · heat lost", "response"], kidney: ["blood concentration", "ADH", "urine flow", "glucose in urine"], fb: ["value", "difference from normal", "response", "kind of feedback"] }[P.view]);
}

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

// ---- drawn organs: each painted once into a sprite (w, h are the half-width and half-height of the organ) ----
function shadeFill(x, path, col, w, h) { const g = x.createRadialGradient(-w * 0.35, -h * 0.4, 2, 0, 0, Math.max(w, h) * 1.1); g.addColorStop(0, mixCol(col, "#ffffff", 0.4)); g.addColorStop(0.55, col); g.addColorStop(1, mixCol(col, "#000000", 0.45)); x.fillStyle = g; x.fill(path); x.strokeStyle = mixCol(col, "#000000", 0.5); x.lineWidth = 1.2; x.stroke(path); }
const ORGAN_ART = {
  // the small intestine: a long tube folded back and forth
  gut(x, w, h) { const col = "#c9a27a", p = new Path2D(); p.ellipse(0, 0, w, h, 0, 0, 6.2832); shadeFill(x, p, "#a1825f", w, h); x.save(); x.clip(p); x.lineCap = "round";
    const coil = new Path2D(); for (let k = 0; k < 5; k++) { const yy = -h * 0.7 + k * h * 0.35; coil.moveTo(-w * 0.85, yy); coil.bezierCurveTo(-w * 0.4, yy - h * 0.25, w * 0.4, yy + h * 0.25, w * 0.85, yy); }
    x.strokeStyle = mixCol(col, "#000000", 0.45); x.lineWidth = h * 0.3; x.stroke(coil); x.strokeStyle = col; x.lineWidth = h * 0.22; x.stroke(coil); x.strokeStyle = "rgba(255,240,220,0.45)"; x.lineWidth = h * 0.06; x.save(); x.translate(-1, -h * 0.06); x.stroke(coil); x.restore(); x.restore(); },
  // the liver: a large wedge, two lobes, smooth and dark red-brown
  liver(x, w, h) { const p = new Path2D(); p.moveTo(-w, -h * 0.2); p.bezierCurveTo(-w * 0.8, -h * 1.05, w * 0.6, -h * 1.0, w, -h * 0.55); p.bezierCurveTo(w * 0.7, h * 0.2, w * 0.1, h * 0.9, -w * 0.3, h * 0.95); p.bezierCurveTo(-w * 0.8, h, -w * 1.02, h * 0.4, -w, -h * 0.2); shadeFill(x, p, "#a8524a", w, h);
    x.strokeStyle = "rgba(60,15,15,0.5)"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-w * 0.05, -h * 0.95); x.quadraticCurveTo(-w * 0.15, -h * 0.2, -w * 0.3, h * 0.6); x.stroke(); },
  // the pancreas: a long, knobbly, pale-yellow gland
  pancreas(x, w, h) { const p = new Path2D(); for (let k = 0; k <= 40; k++) { const t = k / 40, a = t * 6.2832, r = 1 + 0.07 * Math.sin(a * 9); const px = Math.cos(a) * w * r, py = Math.sin(a) * h * r * (0.55 + 0.45 * (1 - Math.cos(a)) / 2); k ? p.lineTo(px, py) : p.moveTo(px, py); } p.closePath(); shadeFill(x, p, "#e8c060", w, h);
    x.fillStyle = "rgba(120,80,10,0.25)"; const r = K.rng(5); for (let k = 0; k < 30; k++) { x.beginPath(); x.arc((r() - 0.5) * w * 1.6, (r() - 0.5) * h * 0.9, 1.5 + r() * 2, 0, 6.2832); x.fill(); } },
  // a muscle: a bundle of red fibres with tendons at each end
  muscle(x, w, h) { const p = new Path2D(); p.moveTo(-w, 0); p.bezierCurveTo(-w * 0.5, -h * 1.1, w * 0.5, -h * 1.1, w, 0); p.bezierCurveTo(w * 0.5, h * 1.1, -w * 0.5, h * 1.1, -w, 0); shadeFill(x, p, "#d65c4a", w, h);
    x.save(); x.clip(p); x.strokeStyle = "rgba(255,200,190,0.35)"; x.lineWidth = 1; for (let k = -4; k <= 4; k++) { x.beginPath(); x.moveTo(-w, 0); x.quadraticCurveTo(0, k * h * 0.26, w, 0); x.stroke(); } x.restore();
    x.fillStyle = "#e8e0d0"; for (const sd of [-1, 1]) { x.beginPath(); x.ellipse(sd * w * 0.98, 0, w * 0.12, h * 0.16, 0, 0, 6.2832); x.fill(); } },
  // the brain: a rounded, folded organ, pinkish
  brain(x, w, h) { const p = new Path2D(); p.ellipse(0, 0, w, h, 0, 0, 6.2832); shadeFill(x, p, "#c9a0ff", w, h); x.save(); x.clip(p); x.strokeStyle = "rgba(70,40,110,0.45)"; x.lineWidth = 1.2; x.lineCap = "round";
    const r = K.rng(8); for (let k = 0; k < 16; k++) { let px = (r() - 0.5) * w * 1.8, py = (r() - 0.5) * h * 1.8; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 4; j++) { px += (r() - 0.5) * w * 0.5; py += (r() - 0.5) * h * 0.5; x.quadraticCurveTo(px + (r() - 0.5) * 8, py + (r() - 0.5) * 8, px, py); } x.stroke(); }
    x.strokeStyle = "rgba(70,40,110,0.6)"; x.lineWidth = 1.8; x.beginPath(); x.moveTo(0, -h); x.lineTo(0, h); x.stroke(); x.restore(); }
};
// a red blood cell: a disc with a dimple in the middle
function paintRBC(x) { const g = x.createRadialGradient(-2, -2, 0.5, 0, 0, 7); g.addColorStop(0, "#ff8a8a"); g.addColorStop(1, "#a0202c"); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 7, 5, 0, 0, 6.2832); x.fill(); x.fillStyle = "rgba(110,10,25,0.45)"; x.beginPath(); x.ellipse(0.4, 0.4, 3, 2, 0, 0, 6.2832); x.fill(); }
function arrow(c, x1, y1, x2, y2, col, w = 2, lab) { c.strokeStyle = "rgba(0,0,0,0.45)"; c.lineWidth = w + 2.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); const a = Math.atan2(y2 - y1, x2 - x1); c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - 9 * Math.cos(a - 0.4), y2 - 9 * Math.sin(a - 0.4)); c.lineTo(x2 - 9 * Math.cos(a + 0.4), y2 - 9 * Math.sin(a + 0.4)); c.fill(); if (lab) TX(c, lab, (x1 + x2) / 2 + 6, (y1 + y2) / 2 - 6, col, "left", "11px"); }
// an organ: its drawn picture (with a soft shadow) and its name on a dark tab so it stays readable
function organ(c, x, y, w, h, lab, col) {
  const spr = ART.get("organ" + lab, 2 * w + 8, (q) => ORGAN_ART[lab](q, w, h), 2 * h + 8), sh = ART.get("shadow", 2 * w + 20, paintShadow, 2 * h + 14);
  c.drawImage(sh, x - w - 10 + 6, y - h - 7 + 8, 2 * w + 20, 2 * h + 14); c.drawImage(spr, x - w - 4, y - h - 4, 2 * w + 8, 2 * h + 8);
  c.font = "600 12px Segoe UI,sans-serif"; const tw = c.measureText(lab).width + 12; c.fillStyle = "rgba(8,12,22,0.7)"; c.beginPath(); c.roundRect(x - tw / 2, y - 9, tw, 18, 9); c.fill(); TX(c, lab, x, y + 4, "#eef2f8", "center", "600 12px"); }
function drawGlucose(c, w, h) {
  const s = GS, r = s.rates || {}, bx = w * 0.5, by = h * 0.5;
  organ(c, w * 0.18, h * 0.3, 60, 30, "gut", "#c9a27a"); organ(c, w * 0.18, h * 0.72, 70, 36, "liver", "#a8524a"); organ(c, w * 0.82, h * 0.3, 55, 28, "pancreas", "#ffd166"); organ(c, w * 0.82, h * 0.72, 60, 30, "muscle", "#ff8a70"); organ(c, w * 0.5, h * 0.14, 46, 26, "brain", "#c9a0ff");
  // the blood: a pool of plasma with red cells drifting in it
  c.drawImage(ART.get("bloodpool", 190, (q) => { const g = q.createRadialGradient(-25, -18, 5, 0, 0, 95); g.addColorStop(0, "rgba(255,120,130,0.35)"); g.addColorStop(1, "rgba(150,20,40,0.25)"); q.fillStyle = g; q.save(); q.scale(1, 60 / 90); q.beginPath(); q.arc(0, 0, 90, 0, 6.2832); q.fill(); q.strokeStyle = "rgba(255,120,130,0.5)"; q.lineWidth = 2; q.stroke(); q.restore(); }, 130), bx - 95, by - 65, 190, 130);
  const rbc = ART.get("rbc", 16, paintRBC, 12), tt = performance.now() / 4000; c.globalAlpha = 0.55; for (let i = 0; i < 14; i++) { const a = i * 2.4 + tt * (i % 2 ? 1 : -1), rr = 25 + (i * 37) % 50; ART.put(c, rbc, bx + Math.cos(a) * rr, by + Math.sin(a) * rr * 0.6, a); } c.globalAlpha = 1;
  TX(c, "blood", bx, by - 18, "#ff5d6c", "center", "600 13px"); TX(c, `${s.G.toFixed(1)} mmol/L`, bx, by + 6, "#eef2f8", "center", "700 18px");
  const W = v => 1 + Math.min(9, v * 40);
  arrow(c, w * 0.18 + 60, h * 0.3, bx - 80, by - 20, "#c9a27a", W(r.absorb || 0), "absorbed");
  arrow(c, w * 0.18 + 70, h * 0.72 - 10, bx - 85, by + 20, "#a8524a", W(r.release || 0), "released (glucagon)");
  arrow(c, bx - 80, by + 35, w * 0.18 + 60, h * 0.72 + 15, "#7fe3a0", W(r.store || 0), "stored as glycogen (insulin)");
  arrow(c, bx + 85, by + 20, w * 0.82 - 60, h * 0.72, "#ff8a70", W(r.muscle || 0), "taken up (insulin)");
  arrow(c, bx, by - 60, bx, h * 0.14 + 26, "#c9a0ff", 2, "used by the brain");
  arrow(c, w * 0.82 - 55, h * 0.3 + 10, bx + 88, by - 25, "#ffd166", W((s.I || 0) / 10), "insulin");
  // gauge
  const gx = 30, gy = h - 40, gw = w * 0.4; c.fillStyle = "#222b40"; c.beginPath(); c.roundRect(gx, gy, gw, 10, 5); c.fill(); const X = v => gx + (v - 2) / 18 * gw;
  c.fillStyle = "rgba(127,227,160,0.5)"; c.fillRect(X(4), gy, X(7.8) - X(4), 10); c.fillStyle = "#ffd166"; c.fillRect(X(s.G) - 2, gy - 4, 4, 18);
  TX(c, "hypo < 4", X(3), gy + 26, "#ff8a70", "center", "10.5px"); TX(c, "normal", X(5.9), gy + 26, "#7fe3a0", "center", "10.5px"); TX(c, "high > 11", X(14), gy + 26, "#ff5d6c", "center", "10.5px");
  TX(c, `${clock(s.t)} · ${({ none: "no diabetes", t2: "type 2 diabetes", t1: "type 1 diabetes" })[P.who]}${P.treat !== "none" ? " · " + P.treat : ""}`, 20, 24, "#eef2f8", "left", "600 13px");
}
function drawTemp(c, w, h) {
  const s = TS, f = s.fx || {}, px = w * 0.3, py = h * 0.55, sk = Math.max(0, Math.min(1, (f.flow || 1) - 0.35) / 2.65);
  // a person: skin colour shows blood flow (vasodilation reddens the skin)
  const body = new Path2D(); body.arc(px, py - 120, 26, 0, 6.3); body.roundRect(px - 32, py - 90, 64, 124, [18, 18, 6, 6]); body.roundRect(px - 30, py + 28, 22, 92, [4, 4, 8, 8]); body.roundRect(px + 8, py + 28, 22, 92, [4, 4, 8, 8]); body.roundRect(px - 46, py - 84, 14, 96, 7); body.roundRect(px + 32, py - 84, 14, 96, 7);
  c.drawImage(ART.get("shadow", 140, paintShadow, 26), px - 64, py + 108, 140, 26);
  c.fillStyle = `rgb(${Math.round(200 + 50 * sk)},${Math.round(160 - 30 * sk)},${Math.round(140 - 40 * sk)})`; c.fill(body);
  const lit = c.createLinearGradient(px - 46, 0, px + 46, 0); lit.addColorStop(0, "rgba(255,255,255,0.22)"); lit.addColorStop(0.45, "rgba(255,255,255,0)"); lit.addColorStop(1, "rgba(0,0,0,0.3)"); c.fillStyle = lit; c.fill(body);    // light from the left makes the body look rounded
  if ((f.sweat || 0) > 20) { c.fillStyle = "#6fb1ff"; const drop = ART.get("drop", 10, (q) => { const g = q.createRadialGradient(-1, 0, 0.5, 0, 1, 4); g.addColorStop(0, "#e6f2ff"); g.addColorStop(1, "#4f95e8"); q.fillStyle = g; q.beginPath(); q.moveTo(0, -4.5); q.bezierCurveTo(2, -1.5, 3.5, 0.5, 3.5, 2); q.arc(0, 2, 3.5, 0, Math.PI); q.bezierCurveTo(-3.5, 0.5, -2, -1.5, 0, -4.5); q.fill(); }, 12);
    for (let i = 0; i < Math.min(12, f.sweat / 40); i++) c.drawImage(drop, px - 30 + ((i * 23) % 60) - 5, py - 80 + ((i * 37 + tg * 40) % 110) - 6, 10, 12); }      // beads of sweat
  if ((f.shiver || 0) > 10) TX(c, "shivering", px, py - 160, "#ffd166", "center", "600 12px");
  arrow(c, px + 40, py - 40, px + 140, py - 40, "#ff8a70", 1 + Math.min(10, (f.lost || 0) / 60), `heat lost ${(f.lost || 0).toFixed(0)} W`);
  TX(c, `heat made ${(f.made || 0).toFixed(0)} W`, px, py + 140, "#ffd166", "center", "12px");
  TX(c, `${P.air} °C air, ${(P.hum * 100).toFixed(0)}% humidity · ${P.act}${P.control ? "" : " · CONTROL OFF"}`, 20, 24, "#eef2f8", "left", "600 13px");
  const x = w * 0.58; let y = 70; const L = (q, col = "#aab6cc") => { TX(c, q, x, y, col, "left", "12.5px"); y += 22; };
  L(`core ${s.T.toFixed(2)} °C`, Math.abs(s.T - 37) < 0.5 ? "#7fe3a0" : "#ff5d6c"); L(`skin ${s.Tskin.toFixed(1)} °C`);
  L(f.flow > 1.2 ? "vasodilation: skin arterioles wide" : f.flow < 0.8 ? "vasoconstriction: skin arterioles narrow" : "skin blood flow normal");
  if ((f.sweat || 0) > 5) L(`sweating: ${f.sweat.toFixed(0)} W removed`, "#6fb1ff"); if ((f.shiver || 0) > 5) L(`shivering: ${f.shiver.toFixed(0)} W extra`, "#ffd166");
  if (P.ecto) { const lx = w * 0.62, ly = h * 0.78; if (liz.sun) { c.globalCompositeOperation = "lighter"; K.fx.stamp(c, K.fx.glow("#ffd166", 16, { halo: 3 }), lx - 40, ly - 50, 0.8); c.globalCompositeOperation = "source-over"; } c.fillStyle = liz.sun ? "#ffd166" : "#3a4560"; c.beginPath(); c.arc(lx - 40, ly - 50, 16, 0, 6.3); c.fill();
    // the lizard: body, head, tail and four legs, painted once
    ART.put(c, ART.get("lizard", 110, (q) => { q.strokeStyle = "#3f8a3a"; q.lineWidth = 3; q.lineCap = "round"; for (const [a, b] of [[-14, 1], [14, 1]]) for (const sd of [-1, 1]) { q.beginPath(); q.moveTo(a, 0); q.lineTo(a + b * 6, sd * 13); q.lineTo(a + b * 10, sd * 14); q.stroke(); }
      const body = new Path2D(); body.ellipse(0, 0, 24, 8, 0, 0, 6.2832); body.ellipse(28, 0, 9, 6, 0, 0, 6.2832); body.moveTo(-20, -4); body.quadraticCurveTo(-45, -2, -54, 4); body.quadraticCurveTo(-45, 2, -20, 4);
      const g = q.createLinearGradient(0, -8, 0, 8); g.addColorStop(0, "#9be08e"); g.addColorStop(0.5, "#6fc06a"); g.addColorStop(1, "#3a7a35"); q.fillStyle = g; q.fill(body); q.fillStyle = "rgba(30,70,30,0.4)"; for (let k = -16; k < 20; k += 6) { q.beginPath(); q.arc(k, -2, 1.4, 0, 6.2832); q.fill(); } q.fillStyle = "#111"; q.beginPath(); q.arc(32, -2, 1.5, 0, 6.2832); q.fill(); }, 40), lx + (liz.sun ? 0 : 120), ly); TX(c, `lizard ${liz.T.toFixed(1)} °C · ${liz.sun ? "basking in the sun" : "in the shade"}`, lx - 40, ly + 30, "#6fc06a", "left", "12px"); }
}
function drawKidney(c, w, h) {
  const s = WS, nx = w * 0.12, ny = 70;
  // a nephron drawn simply: glomerulus, proximal tubule, loop of Henle, collecting duct
  // the nephron is a tube: drawn three times (dark edge, colour, a thin shine) so it looks round
  const neph = new Path2D(); neph.moveTo(nx + 52, ny + 30); neph.lineTo(nx + 160, ny + 30); neph.lineTo(nx + 160, h - 90); neph.lineTo(nx + 200, h - 90); neph.lineTo(nx + 200, ny + 60); neph.lineTo(nx + 280, ny + 60); neph.lineTo(nx + 280, h - 50);
  const caps = new Path2D(); caps.arc(nx + 30, ny + 30, 22, 0, 6.3); c.lineJoin = "round";
  for (const pth of [caps, neph]) { c.strokeStyle = "#6e5236"; c.lineWidth = 11; c.stroke(pth); c.strokeStyle = "#c9a27a"; c.lineWidth = 8; c.stroke(pth); c.strokeStyle = "rgba(255,240,220,0.5)"; c.lineWidth = 2; c.save(); c.translate(-1.5, -1.5); c.stroke(pth); c.restore(); }
  c.strokeStyle = "#c4453a"; c.lineWidth = 2; c.beginPath(); for (let k = 0; k < 7; k++) { const a = k * 0.9; c.moveTo(nx + 30 + Math.cos(a) * 4, ny + 30 + Math.sin(a) * 4); c.quadraticCurveTo(nx + 30 + Math.cos(a + 0.5) * 16, ny + 30 + Math.sin(a + 0.5) * 16, nx + 30 + Math.cos(a + 1) * 6, ny + 30 + Math.sin(a + 1) * 6); } c.stroke();     // the glomerulus: a knot of capillaries
  TX(c, "glomerulus: filtration", nx, ny - 4, "#c9a27a", "left", "11px"); TX(c, "glucose reabsorbed", nx + 70, ny + 18, "#7fe3a0", "left", "11px"); TX(c, "loop of Henle", nx + 165, h - 70, "#aab6cc", "left", "11px"); TX(c, "collecting duct", nx + 290, h / 2, "#aab6cc", "left", "11px");
  const adh = s.adh || 0; for (let i = 0; i < Math.round(adh * 1.5); i++) arrow(c, nx + 276, ny + 90 + i * 22, nx + 236, ny + 90 + i * 22, "#6fb1ff", 2);
  TX(c, adh > 3 ? "lots of water reabsorbed (ADH high)" : adh > 0.5 ? "some water reabsorbed" : "little water reabsorbed (ADH low)", nx + 290, h / 2 + 20, "#6fb1ff", "left", "11.5px");
  if (P.glu > 10) TX(c, "glucose left in the filtrate", nx + 70, ny + 50, "#ff5d6c", "left", "600 11px");
  // bladder
  const bx = w * 0.78, by = h * 0.6, fill = Math.min(1, s.vol / 500); c.fillStyle = "rgba(255,200,180,0.08)"; c.beginPath(); c.ellipse(bx, by, 60, 70, 0, 0, 6.3); c.fill(); c.strokeStyle = "#c9d3e6"; c.lineWidth = 2; c.stroke();
  const conc = Math.min(1, ((s.osm || 285) - 270) / 40 + (adh / 10)); c.fillStyle = `rgba(${Math.round(240 - 20 * conc)},${Math.round(230 - 90 * conc)},${Math.round(120 - 80 * conc)},0.8)`; c.save(); c.beginPath(); c.ellipse(bx, by, 58, 68, 0, 0, 6.3); c.clip(); c.fillRect(bx - 60, by + 70 - 140 * fill, 120, 140 * fill); const bs = c.createRadialGradient(bx - 22, by - 25, 4, bx, by, 75); bs.addColorStop(0, "rgba(255,255,255,0.16)"); bs.addColorStop(0.6, "rgba(255,255,255,0)"); bs.addColorStop(1, "rgba(0,0,0,0.12)"); c.fillStyle = bs; c.fillRect(bx - 60, by - 70, 120, 140); c.restore();
  TX(c, `${s.vol.toFixed(0)} cm³ of urine`, bx, by + 95, "#eef2f8", "center", "12px"); TX(c, "bladder", bx, by - 80, "#aab6cc", "center", "11px");
  TX(c, `${clock(s.t)}`, 20, 24, "#eef2f8", "left", "600 13px");
}
function drawFB(c, w, h) {
  const steps = ["change detected", "receptors", "coordination centre", "effectors", "response"], cx = w * 0.5, cy = h * 0.5, R = Math.min(w, h) * 0.32;
  steps.forEach((s, i) => { const a = -Math.PI / 2 + i / steps.length * 2 * Math.PI, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a); c.drawImage(ART.get("fbnode", 108, (q) => { const g = q.createRadialGradient(-14, -18, 4, 0, 0, 46); g.addColorStop(0, "#34456c"); g.addColorStop(1, "#141c30"); q.fillStyle = "rgba(0,0,0,0.35)"; q.beginPath(); q.arc(4, 6, 48, 0, 6.2832); q.fill(); q.fillStyle = g; q.beginPath(); q.arc(0, 0, 46, 0, 6.2832); q.fill(); }), x - 54, y - 54, 108, 108); /* a softly shaded disc */ c.strokeStyle = "#56607a"; c.beginPath(); c.arc(x, y, 46, 0, 6.3); c.stroke(); TX(c, s, x, y + 4, "#eef2f8", "center", "12px"); const a2 = -Math.PI / 2 + (i + 1) / steps.length * 2 * Math.PI; arrow(c, x + 46 * Math.cos(a + 0.9), y + 46 * Math.sin(a + 0.9), cx + R * Math.cos(a2) - 46 * Math.cos(a2 - 0.9), cy + R * Math.sin(a2) - 46 * Math.sin(a2 - 0.9), "#7d8aa5", 2); });
  TX(c, P.pos ? "POSITIVE feedback: the response makes the change bigger" : "NEGATIVE feedback: the response reverses the change", cx, cy - 6, P.pos ? "#ff5d6c" : "#7fe3a0", "center", "600 13px");
  TX(c, `value ${(37 + FB.x * 0.3).toFixed(2)} (normal 37.00)`, cx, cy + 18, "#ffd166", "center", "12.5px");
}
function draw() { labFrame(cv);   // a new frame of stage labels
  const c = cv.ctx, w = cv.w, h = cv.h;
  c.drawImage(K.fx.sprite("hobg|" + w + "x" + h, w, h, (x) => { const g = x.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.hypot(w, h) * 0.6); g.addColorStop(0, "#131a2e"); g.addColorStop(1, "#070a14"); x.fillStyle = g; x.fillRect(0, 0, w, h); paintBokeh(x, 0, 0, w, h, 30, "220,150,170", 6); }), 0, 0, w, h);   // background with a little depth
  ({ glucose: drawGlucose, temp: drawTemp, kidney: drawKidney, fb: drawFB })[P.view](c, w, h); K.fx.vignette(c, w, h, 0.35); }

// ---------------- Charts ----------------
let refDay = null, refKey = "";
function charts() {
  if (P.view === "glucose") {
    const key = JSON.stringify(gopts()); if (key !== refKey) { refKey = key; refDay = glucoseDay({ who: "none", treat: "none" }); }
    chA.opts.title = "Blood glucose through the day"; chA.opts.xLabel = "time"; chA.opts.yLabel = "mmol/L"; chA.opts.xFmt = v => clock(v);
    chA.draw([{ pts: refDay.map(q => [q[0], q[1]]), color: "#56607a", dash: [5, 4], label: "no diabetes" }, { pts: ghist.map(q => [q[0], q[1]]), color: "#ff5d6c", label: "this person" }], { xMin: 0, xMax: 1080, yMin: 0, yMax: Math.max(12, ...ghist.map(q => q[1] * 1.1)), bands: [{ x0: 0, x1: 1080, color: "rgba(0,0,0,0)" }], hlines: [{ y: 4, color: "#ff8a70", label: "hypo" }, { y: 11.1, color: "#ff5d6c", label: "high" }] });
    if (gtts.length) { chB.opts.title = "Glucose tolerance tests (2 hours after 75 g)"; chB.opts.xLabel = ""; chB.opts.yLabel = "mmol/L"; chB.opts.xFmt = whole(v => gtts[Math.round(v)] ? ({ none: "none", t2: "type 2", t1: "type 1" })[gtts[Math.round(v)].who] : ""); chB.draw([{ pts: gtts.map((q, i) => [i, q.v]), type: "bars", w: 0.6, color: "#ffd166" }], { xMin: -0.6, xMax: Math.max(3, gtts.length) - 0.4, yMin: 0, hlines: [{ y: 7.8, color: "#7fe3a0", label: "normal below 7.8" }, { y: 11.1, color: "#ff5d6c", label: "diabetes 11.1+" }] }); }
    else { chB.opts.title = "Insulin, glucagon and liver glycogen"; chB.opts.xLabel = "time"; chB.opts.yLabel = "relative"; chB.opts.xFmt = v => clock(v); chB.draw([{ pts: ghist.map(q => [q[0], q[2]]), color: "#ffd166", label: "insulin" }, { pts: ghist.map(q => [q[0], q[3] * 5]), color: "#c9a0ff", label: "glucagon" }, { pts: ghist.map(q => [q[0], q[4] / 10]), color: "#a8524a", label: "glycogen ÷ 10 (g)" }], { xMin: 0, xMax: 1080, yMin: 0 }); }
    read.set("a", clock(GS.t)); read.set("b", GS.G.toFixed(1) + " mmol/L"); read.set("c", `${GS.I.toFixed(1)} · ${GS.Gn.toFixed(2)}`); read.set("d", GS.gly.toFixed(0) + " g");
    ui.hud(GS.G > 11 ? "Too high: not enough insulin effect" : GS.G < 4 ? "Too low (hypoglycaemia)" : GS.rates && GS.rates.absorb > 0.05 ? "Glucose absorbed from the meal; insulin released" : "Steady: negative feedback");
  } else if (P.view === "temp") {
    chA.opts.title = "Core and skin temperature"; chA.opts.xLabel = "minutes"; chA.opts.yLabel = "°C"; chA.opts.xFmt = null;
    chA.draw([{ pts: thist.map(q => [q[0], q[1]]), color: "#ff8a70", label: "core" }, { pts: thist.map(q => [q[0], q[2]]), color: "#ffd166", label: "skin" }].concat(P.ecto ? [{ pts: thist.map(q => [q[0], q[5]]), color: "#6fc06a", label: "lizard" }] : []), { xMin: Math.max(0, TS.t - 180), xMax: Math.max(180, TS.t), hlines: [{ y: 37, color: "#7fe3a0", label: "37 °C" }] });
    chB.opts.title = "Responses"; chB.opts.xLabel = "minutes"; chB.opts.yLabel = "W (or ×100 for blood flow)"; chB.opts.xFmt = null;
    chB.draw([{ pts: thist.map(q => [q[0], q[3]]), color: "#6fb1ff", label: "sweating (W)" }, { pts: thist.map(q => [q[0], q[4]]), color: "#ffd166", label: "shivering (W)" }, { pts: thist.map(q => [q[0], q[6] * 100]), color: "#ff5d6c", label: "skin blood flow × 100" }], { xMin: Math.max(0, TS.t - 180), xMax: Math.max(180, TS.t), yMin: 0 });
    const f = TS.fx || {};
    read.set("a", TS.T.toFixed(2) + " °C"); read.set("b", TS.Tskin.toFixed(1) + " °C"); read.set("c", `${(f.made || 0).toFixed(0)} · ${(f.lost || 0).toFixed(0)} W`); read.set("d", (f.sweat || 0) > 10 ? "sweating, vasodilation" : (f.shiver || 0) > 10 ? "shivering, vasoconstriction" : "none needed");
    ui.hud(!P.control ? "No control: the core temperature drifts with the surroundings" : "The hypothalamus keeps the core near 37 °C");
  } else if (P.view === "kidney") {
    chA.opts.title = "Urine flow and ADH"; chA.opts.xLabel = "minutes"; chA.opts.yLabel = "cm³ per minute · ADH"; chA.opts.xFmt = null;
    chA.draw([{ pts: whist.map(q => [q[0], q[2]]), color: "#ffd166", label: "urine flow" }, { pts: whist.map(q => [q[0], q[3]]), color: "#6fb1ff", label: "ADH" }], { xMin: Math.max(0, WS.t - 240), xMax: Math.max(240, WS.t), yMin: 0 });
    chB.opts.title = "Blood concentration"; chB.opts.xLabel = "minutes"; chB.opts.yLabel = "mOsm per kg"; chB.opts.xFmt = null;
    chB.draw([{ pts: whist.map(q => [q[0], q[1]]), color: "#ff8a70", label: "blood" }], { xMin: Math.max(0, WS.t - 240), xMax: Math.max(240, WS.t), yMin: 270, yMax: 305, hlines: [{ y: 285, color: "#7fe3a0", label: "normal" }] });
    read.set("a", (WS.osm || 285).toFixed(1) + " mOsm/kg"); read.set("b", (WS.adh || 0).toFixed(2)); read.set("c", (WS.urine || 0).toFixed(2) + " cm³/min"); read.set("d", P.glu > 10 ? "yes (above the renal threshold)" : "none");
    ui.hud((WS.adh || 0) > 3 ? "Blood concentrated: ADH high, little concentrated urine" : (WS.adh || 0) < 0.5 ? "Blood dilute: ADH low, lots of dilute urine" : "Water balance about right");
  } else {
    chA.opts.title = P.pos ? "Positive feedback: runaway" : "Negative feedback: back to normal"; chA.opts.xLabel = "time"; chA.opts.yLabel = "value"; chA.opts.xFmt = null;
    chA.draw([{ pts: FB.hist.map(q => [q[0], 37 + q[1] * 0.3]), color: P.pos ? "#ff5d6c" : "#7fe3a0", label: "value" }], { xMin: Math.max(0, FB.t - 30), xMax: Math.max(30, FB.t), yMin: 34, yMax: 40, hlines: [{ y: 37, color: "#56607a", label: "normal" }] });
    chB.opts.title = "Response"; chB.opts.xLabel = "time"; chB.opts.yLabel = "effector activity"; chB.opts.xFmt = null;
    chB.draw([{ pts: FB.hist.map(q => [q[0], (P.pos ? 1 : -1) * q[1]]), color: "#ffd166", label: P.pos ? "adds to the change" : "opposes the change" }], { xMin: Math.max(0, FB.t - 30), xMax: Math.max(30, FB.t) });
    read.set("a", (37 + FB.x * 0.3).toFixed(2)); read.set("b", (FB.x * 0.3).toFixed(2)); read.set("c", P.pos ? "increases the change" : "reverses the change"); read.set("d", P.pos ? "positive" : "negative");
    ui.hud(P.pos ? "Positive feedback: useful only when something must finish quickly" : "Press 'Disturb it' and watch the value return");
  }
}

// ---------------- The loop ----------------
let frame = 0;
ui.run(dt => {
  if (!(dt > 0)) return; tg += dt;
  if (P.view === "glucose" && GS.t < 1080) { const mins = dt * 20 * speed, n = Math.ceil(mins); for (let k = 0; k < n; k++) gluStep(GS, gopts(), mins / n); ghist.push([GS.t, GS.G, GS.I, GS.Gn, GS.gly]); }
  if (P.view === "temp") { const mins = dt * 3 * speed, n = Math.ceil(mins * 2); for (let k = 0; k < n; k++) tempStep(TS, P, mins / n); if (P.ecto) { const target = P.air + (liz.sun ? 12 : 0); liz.T += (target - liz.T) * 0.03 * mins; if (liz.T > 37) liz.sun = false; if (liz.T < 30) liz.sun = true; } const f = TS.fx; thist.push([TS.t, TS.T, TS.Tskin, f.sweat, f.shiver, liz.T, f.flow]); if (thist.length > 3000) thist.shift(); }
  if (P.view === "kidney") { const mins = dt * 4 * speed; waterStep(WS, P, mins); whist.push([WS.t, WS.osm, WS.urine, WS.adh]); if (whist.length > 3000) whist.shift(); }
  if (P.view === "fb") { const d = dt * speed; FB.x += (P.pos ? 0.35 : -0.6) * FB.x * d; FB.x = Math.max(-10, Math.min(10, FB.x)); FB.t += d; FB.hist.push([FB.t, FB.x]); if (FB.hist.length > 2000) FB.hist.shift(); }
}, () => { draw(); if (frame++ % 5 === 0) charts(); });
set({ view: "glucose" });
ui.tip("Four views at the top of the controls: blood glucose, body temperature, the kidney and water, and feedback.", 7000);
