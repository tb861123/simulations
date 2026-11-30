/* =====================================================================
   PLANT TRANSPORT AND RESPONSES
   • XYLEM carries water and mineral ions from the roots to the leaves.
     Water evaporates from the leaves and diffuses out through the
     STOMATA: TRANSPIRATION. This pulls a continuous column of water up
     the xylem (cohesion–tension at A level).
   • Transpiration is faster in bright light (stomata open), low humidity
     (steeper diffusion gradient), wind (moist air blown away) and warmth.
   • PHLOEM carries sucrose and amino acids from the leaves (sources) to
     where they are needed (sinks): growing tips, flowers, roots.
   • A POTOMETER measures water uptake by a leafy shoot: a bubble moves
     along a capillary tube.
   • TROPISMS: shoots grow towards light (phototropism) and away from
     gravity; roots grow towards gravity (geotropism). AUXIN moves to the
     shaded (or lower) side and changes the growth rate there.
   ===================================================================== */
const whole = f => v => Math.abs(v - Math.round(v)) < 0.01 ? f(v) : "";
const es = T => 0.6108 * Math.exp(17.27 * T / (T + 237.3));                   // saturation vapour pressure (kPa)
// how open the stomata are (0.29 in the dark to 1 in full light, as a fraction of fully open)
const stoma = L => 0.29 + 0.71 * L / (L + 6);
// transpiration of the potometer shoot (mm of bubble movement per minute in a 0.5 mm radius capillary)
// light L (%), humidity RH (0–1), wind (m/s), temperature (°C)
const windF = w => (1 + 1.2 * w / (w + 0.35));
const E = (L, RH, w, T) => 36.9 * (1 - RH) * stoma(L) / stoma(80) * windF(w) / windF(0) * es(T) / es(20);
// a measurement: shoots differ (SD 13%), the bubble is timed (reading the scale ±0.5 mm over 5 minutes)
const measure = (L, RH, w, T, r, rad = 0.5) => E(L, RH, w, T) * (0.5 / rad) ** 2 * (1 + 0.13 * r.gauss()) + 0.1 * r.gauss();
// phototropism: the bend after 4 hours of light from one side (degrees)
const bend = (L, hours = 4) => 34 * L / (L + 15) * (1 - Math.exp(-hours / 2.5));
// a day: sun, temperature and humidity follow the clock
function weather(hr) { const sun = Math.max(0, Math.sin(Math.PI * (hr - 6) / 12)); return { L: 100 * sun, T: 14 + 10 * Math.max(0, Math.sin(Math.PI * (hr - 8) / 14)), RH: 0.85 - 0.45 * Math.max(0, Math.sin(Math.PI * (hr - 8) / 14)) }; }

// ---------------- The page ----------------
const P = { view: "plant", L: 80, RH: 0.5, wind: 0, T: 20, rad: 0.5, soil: 1, lightSide: 60, gravity: true, hours: 4 };
let hr = 6, bubble = 0, rnd = K.rng(Date.now() % 9973 + 13), readings = [], tropT = 0, dayLog = [];
const ui = K.app({
  title: "Plant Transport and Responses", subject: "Biology",
  blurb: "Xylem and phloem, transpiration and the potometer, stomata, and how auxin makes shoots and roots bend",
  reset: () => set({}),
  levels: { std: "Standard (iGCSE)", adv: "Advanced (A level)", specs: { std: "Pearson Edexcel International GCSE Biology (4BI1) 2(h) transport in flowering plants: phloem (sucrose and amino acids), xylem (water and mineral ions), root hair cells, transpiration and the effect of humidity, wind, temperature and light; the practical on transpiration from a leafy shoot; 2(g) stomata; 2(j) geotropism and phototropism, auxin.", adv: "OCR A level Biology A (H420) 3.1.3 transport in plants: xylem and phloem structure, transpiration, the potometer (PAG5), apoplast and symplast, cohesion–tension, xerophytes and hydrophytes, translocation; 5.1.5 plant responses: auxin, gibberellins, phototropism and geotropism (PAG11)." } },
  missions: [
    { title: "A day in the life of a plant", q: "Watch the sunflower from dawn to dusk. When is transpiration fastest? Why does water uptake by the roots lag behind?", hint: "Fastest in the early afternoon: bright light (stomata open), warm and dry air. The leaves lose water first; the tension it creates then pulls water up the stem and into the roots, so uptake lags.", setup() { set({ view: "plant" }); } },
    { title: "Light and the potometer", q: "Use the potometer. Measure the bubble's speed in the dark and in bright light. Why does light matter?", hint: "In the dark the stomata close, so little water vapour escapes (about 5 mm/min); in bright light they open (about 18 mm/min). Above about 40% light the stomata are fully open, so more light adds little.", setup() { set({ view: "pot", L: 0 }); } },
    { title: "Humidity", q: "Change the humidity from 20% to 95%. What happens to transpiration? Why?", hint: "Humid air already holds lots of water vapour, so the diffusion gradient from the leaf is shallow: transpiration falls in a straight line as humidity rises.", setup() { set({ view: "pot", RH: 0.2 }); } },
    { title: "Wind", q: "Turn on a fan. How does transpiration change from still air to a light breeze to a strong wind?", hint: "Wind blows away the layer of moist air around the leaf, keeping the gradient steep: a big rise at first, then it levels off.", setup() { set({ view: "pot", wind: 1 }); } },
    { title: "Phloem: sources and sinks", q: "Watch the orange sucrose in the phloem. Where does it go? Why can it move up and down?", hint: "From the leaves (sources) to the flower and growing tip above and to the roots below (sinks). Unlike xylem, phloem flow can go both ways.", setup() { set({ view: "plant" }); } },
    { title: "Phototropism", q: "Shine light from one side on a seedling for 4 hours. Which way does it bend? What does auxin do?", hint: "Towards the light. Auxin moves to the shaded side, where it makes cells elongate more, so the shoot bends towards the light: more light for photosynthesis.", setup() { set({ view: "trop", lightSide: 60 }); } },
    { title: "Geotropism", q: "Lay the seedling on its side in the dark. Which way do the root and shoot grow?", hint: "Shoot up (negative geotropism), root down (positive geotropism). Auxin collects on the lower side: in shoots it speeds up elongation, in roots it slows it.", setup() { set({ view: "trop", lightSide: 0, gravity: true }); } },
    { lvl: "adv", title: "Cohesion–tension", q: "In the leaf view, follow the water from the xylem to the air. What pulls the water up?", hint: "Water evaporates from the spongy mesophyll cell walls and diffuses out through the stomata. This lowers the water potential in the leaf; water moves in from the xylem; hydrogen bonds hold the water molecules together (cohesion) and to the xylem walls (adhesion), so the whole column is pulled up under tension.", setup() { set({ view: "leaf" }); } },
    { lvl: "adv", title: "Capillary radius (PAG5)", q: "Change the capillary radius of the potometer. How does the bubble speed depend on it?", hint: "Speed ∝ 1/r² (the same volume per minute spread over a cross-section πr²): halve the radius, four times the speed. Convert speed to volume: rate = speed × πr².", setup() { set({ view: "pot", rad: 0.25 }); } }
  ],
  batch: [
    { title: "Light and transpiration", question: "How does the bubble speed depend on light intensity?", how: "Potometer (0.5 mm radius), 50% humidity, still air, 20 °C; shoots differ by about 13%.", xLabel: "light (% of full sun)", yLabel: "bubble speed (mm/min)", xs: [0, 20, 40, 60, 80, 100], reps: 10, yMin: 0, theory: L => E(L, 0.5, 0, 20), theoryLabel: "stomatal model", run: (L, r) => measure(L, 0.5, 0, 20, r), note: "A steep rise as the stomata open, then a plateau once they are fully open." },
    { title: "Humidity and transpiration", question: "How does the bubble speed depend on humidity?", how: "Light 80%, still air, 20 °C.", xLabel: "relative humidity (%)", yLabel: "bubble speed (mm/min)", xs: [20, 35, 50, 65, 80, 95], reps: 10, yMin: 0, theory: RH => E(80, RH / 100, 0, 20), theoryLabel: "∝ (1 − humidity)", run: (RH, r) => measure(80, RH / 100, 0, 20, r), note: "A straight line down: the diffusion gradient is proportional to how far the air is from saturation." },
    { title: "Wind and transpiration", question: "How does the bubble speed depend on wind speed?", how: "Light 80%, humidity 50%, 20 °C.", xLabel: "wind speed (m/s)", yLabel: "bubble speed (mm/min)", xs: [0, 1, 2, 3, 4], reps: 10, yMin: 0, theory: w => E(80, 0.5, w, 20), theoryLabel: "boundary-layer model", run: (w, r) => measure(80, 0.5, w, 20, r), note: "A big jump from still air to a breeze, then smaller gains: the moist layer is already mostly blown away." },
    { title: "How precise is one potometer result?", question: "If 500 classes each measure one shoot under the same conditions, what bubble speeds do they get?", how: "Light 80%, humidity 50%, still air, 20 °C.", yLabel: "bubble speed (mm/min)", reps: 500, bins: 24, theory: E(80, 0.5, 0, 20), theoryLabel: "model", run: (x, r) => measure(80, 0.5, 0, 20, r), note: "Mostly within about ±15%: shoots differ in leaf area and stomata, so repeat with several shoots or measure leaf area." },
    { title: "Capillary radius and bubble speed", question: "How does the bubble speed depend on the radius of the capillary?", how: "Same shoot and conditions; plotted on log scales.", xLabel: "log₁₀(radius / mm)", yLabel: "log₁₀(speed / mm min⁻¹)", xs: [Math.log10(0.2), Math.log10(0.3), Math.log10(0.5), Math.log10(0.7), Math.log10(1)], reps: 5, fit: true, theory: x => Math.log10(E(80, 0.5, 0, 20) * (0.5 / 10 ** x) ** 2), theoryLabel: "gradient −2", run: (x, r) => Math.log10(Math.max(0.01, measure(80, 0.5, 0, 20, r, 10 ** x))), note: "A straight line of gradient −2: speed ∝ 1/r², because the same volume of water moves through a cross-section of area πr²." },
    { title: "Phototropism: brighter light, bigger bend?", question: "How far does a seedling bend in 4 hours with light of different intensities from one side?", how: "Seedlings differ by about 15%.", xLabel: "light from one side (%)", yLabel: "bend (degrees)", xs: [0, 5, 10, 20, 40, 60, 100], reps: 8, yMin: 0, theory: L => bend(L), theoryLabel: "auxin model", run: (L, r) => Math.max(0, bend(L) * (1 + 0.15 * r.gauss())), note: "Even dim one-sided light causes a bend; brighter light bends more, up to a limit." }
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "4BI1 2(h)", text: "Xylem transports water and mineral ions from the roots to the rest of the plant (one way, up). Phloem transports sucrose and amino acids from leaves to growing and storage regions (both ways)." },
      { lvl: "std", tag: "4BI1 2(h)", text: "Root hair cells have a large surface area for absorbing water (by osmosis) and mineral ions (by active transport)." },
      { lvl: "std", tag: "4BI1 2(h)", text: "Transpiration: evaporation of water from leaves through the stomata. Faster with more light, higher temperature, more wind and lower humidity." },
      { lvl: "std", tag: "4BI1 2(j)", text: "Phototropism: shoots grow towards light. Geotropism: roots grow towards gravity, shoots away. Auxin collects on the shaded or lower side." },
      { lvl: "adv", tag: "H420 3.1.3", text: "Cohesion–tension: evaporation lowers water potential in the leaf; water is pulled up the xylem as a continuous column held by cohesion (hydrogen bonds) and adhesion. Apoplast and symplast routes across the root; the Casparian strip (enrichment)." },
      { lvl: "adv", tag: "H420 3.1.3", text: "Translocation: sucrose actively loaded into phloem sieve tubes at the source (companion cells, H⁺ co-transport), mass flow to sinks. Xerophytes: thick cuticle, sunken stomata, rolled leaves, hairs." },
      { lvl: "adv", tag: "H420 5.1.5", text: "Auxin promotes cell elongation in shoots (inhibits it in roots); gibberellins cause stem elongation and seed germination; abscisic acid closes stomata (enrichment)." }
    ],
    questions: [
      { lvl: "std", marks: 3, q: "Explain why transpiration is faster on a warm, windy day.", ans: "<ul><li>warmth: water molecules have more energy, so evaporate and diffuse faster</li><li>wind: moist air is blown away from the leaf surface</li><li>so the concentration (diffusion) gradient of water vapour stays steep</li></ul>" },
      { lvl: "std", marks: 2, q: () => `A potometer bubble moves ${E(P.L, P.RH, P.wind, P.T).toFixed(1)} mm in 1 minute in a capillary of radius 0.5 mm. Calculate the volume of water taken up per minute (volume = πr² × distance).`, ans: () => `<ul><li>V = π × 0.5² × ${E(P.L, P.RH, P.wind, P.T).toFixed(1)}</li><li>= ${(Math.PI * 0.25 * E(P.L, P.RH, P.wind, P.T)).toFixed(1)} mm³ per minute</li></ul>` },
      { lvl: "std", marks: 3, q: "Explain how a plant shoot grows towards light.", ans: "<ul><li>auxin moves to the shaded side of the shoot tip</li><li>auxin makes cells on the shaded side elongate more</li><li>so the shoot bends towards the light</li></ul>" },
      { lvl: "adv", marks: 4, q: "Explain how water moves from the roots to the leaves of a tall tree.", ans: "<ul><li>water evaporates from mesophyll cells and diffuses out of the stomata (transpiration)</li><li>water moves from the xylem into the leaf cells down a water potential gradient</li><li>cohesion between water molecules (hydrogen bonds) pulls the whole column up: tension</li><li>adhesion to the xylem walls; lignin stops the vessels collapsing</li></ul>" },
      { lvl: "std", marks: 3, q: "Describe how the potometer can be used to compare transpiration in still and moving air.", ans: "<ul><li>cut the shoot under water and seal the apparatus so no air leaks in</li><li>measure how far the bubble moves in a fixed time, with and without a fan at a fixed distance</li><li>keep light, temperature and the same shoot constant; repeat and take means</li></ul>" },
      { lvl: "std", marks: 2, q: "Explain why a potometer does not measure exactly the rate of transpiration.", ans: "<ul><li>it measures water uptake</li><li>some water taken up is used in photosynthesis or to keep cells turgid</li></ul>" },
      { lvl: "adv", marks: 3, q: "Explain how a xerophyte such as marram grass reduces water loss.", ans: "<ul><li>rolled leaves and sunken stomata in pits trap moist air, reducing the water potential gradient</li><li>hairs also trap moist air; a thick waxy cuticle reduces evaporation</li><li>fewer stomata</li></ul>" },
      { lvl: "adv", marks: 4, q: "Describe how sucrose is loaded into the phloem at a source and moved to a sink.", ans: "<ul><li>companion cells actively pump H⁺ out using ATP</li><li>H⁺ diffuse back in with sucrose by co-transport, and sucrose passes into sieve tube elements</li><li>water follows by osmosis, raising the hydrostatic pressure at the source</li><li>sap moves by mass flow to the sink, where sucrose is removed and used or stored</li></ul>" },
      { lvl: "adv", marks: 2, q: "A potometer bubble moved 24 mm in 4 minutes in a capillary of radius 0.4 mm. Calculate the rate of water uptake in mm³ per minute.", ans: "<ul><li>volume = π × 0.4² × 24 = 12.1 mm³</li><li>rate = 12.1 ÷ 4 = 3.0 mm³ per minute</li></ul>" }
    ]
  },
  notes: `<h3>The model</h3>
<ul><li>Transpiration (as bubble speed in a 0.5 mm radius capillary) = 36.9 mm/min × (1 − humidity) × stomatal opening × wind factor × temperature factor. Stomatal opening = 0.29 + 0.71 L/(L + 6) (closed in the dark, fully open above about 40% light). Wind factor 1 + 1.2w/(w + 0.35). Temperature: in proportion to the saturation vapour pressure.</li>
<li>Potometer: speed ∝ 1/r²; each shoot differs (SD 13%) and the scale is read to ±0.1 mm/min.</li>
<li>Whole plant: sun, temperature and humidity follow the time of day; uptake by the roots follows transpiration with a lag of about an hour; dry soil closes the stomata and the plant wilts.</li>
<li>Tropisms: bend after t hours = 34° × L/(L + 15) × (1 − e^(−t/2.5)); gravity bends a horizontal root down and the shoot up.</li></ul>
<h3>Left out</h3>
<ul><li>Leaf area and the number of stomata, root pressure, guttation details, the potometer's leaks and air locks, the real chemistry of auxin transport.</li></ul>
<p>The earlier version of this simulation, with its worksheets, is kept in <a href="original/plant-transport.html">original/plant-transport.html</a>.</p>`
});

// ---------------- Controls ----------------
const ctl = {};
let g = ui.group("View");
ctl.view = K.seg(g, { value: "plant", options: [["plant", "🌻 Whole plant"], ["pot", "🧪 Potometer"], ["leaf", "🍃 Leaf (A level)"], ["trop", "🌱 Tropisms"]], on: v => P.view = v });
g = ui.group("Conditions (potometer and leaf)");
ctl.L = K.slider(g, { label: "Light", min: 0, max: 100, step: 1, value: 80, unit: "%", on: v => P.L = v });
ctl.RH = K.slider(g, { label: "Humidity", min: 0.1, max: 0.98, step: 0.01, value: 0.5, fmt: v => (v * 100).toFixed(0) + "%", on: v => P.RH = v });
ctl.wind = K.slider(g, { label: "Wind", min: 0, max: 5, step: 0.1, value: 0, unit: "m/s", on: v => P.wind = v });
ctl.T = K.slider(g, { label: "Temperature", min: 5, max: 35, step: 1, value: 20, unit: "°C", on: v => P.T = v });
ctl.rad = K.slider(g, { label: "Capillary radius", min: 0.2, max: 1, step: 0.05, value: 0.5, unit: "mm", on: v => P.rad = v });
let rr = K.row(g); K.btn(rr, "📏 Measure (5 min)", () => { readings.push({ L: P.L, RH: P.RH, w: P.wind, T: P.T, v: measure(P.L, P.RH, P.wind, P.T, rnd, P.rad) }); }, "primary"); K.btn(rr, "clear", () => readings = []);
g = ui.group("Whole plant");
ctl.soil = K.slider(g, { label: "Soil water", min: 0.1, max: 1, step: 0.05, value: 1, fmt: v => v < 0.35 ? "dry" : v < 0.7 ? "moist" : "wet", on: v => P.soil = v });
g = ui.group("Tropisms");
ctl.lightSide = K.slider(g, { label: "Light from the right", min: 0, max: 100, step: 1, value: 60, unit: "%", on: v => { P.lightSide = v; tropT = 0; } });
ctl.gravity = K.toggle(g, { label: "Seedling laid on its side", value: false, on: v => { P.gravity = v; tropT = 0; } });
const read = K.readout(ui.group("Readings"), [["a", "–"], ["b", "–"], ["c", "–"], ["d", "–"]]);
const label = (i, s) => { read.el.children[i].firstElementChild.textContent = s; };
function set(o) { Object.assign(P, { view: "plant", L: 80, RH: 0.5, wind: 0, T: 20, rad: 0.5, soil: 1, lightSide: 60, gravity: false }, o); for (const k of ["L", "RH", "wind", "T", "rad", "soil", "lightSide"]) ctl[k].set(P[k]); ctl.view.set(P.view); ctl.gravity.set(P.gravity); hr = 6; tropT = 0; dayLog = []; readings = []; bubble = 0; }
// whole-plant transpiration through the day (water stress closes the stomata in dry soil)
function plantRate(h) { const w = weather(h), dry = Math.min(1, P.soil / 0.4); return E(w.L, w.RH, 0.5, w.T) * dry; }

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

// a leaf, painted once: shaded green blade, a pale midrib and side veins, lit from the top left
function leafSprite(dry) { return ART.get("leaf" + dry, 84, (x) => {
  const blade = new Path2D(); blade.moveTo(-40, 0); blade.bezierCurveTo(-20, -16, 20, -16, 40, 0); blade.bezierCurveTo(20, 16, -20, 16, -40, 0);
  const base = dry ? "#8fa04a" : "#4caf50", g = x.createLinearGradient(0, -14, 0, 14); g.addColorStop(0, mixCol(base, "#ffffff", 0.3)); g.addColorStop(0.5, base); g.addColorStop(1, mixCol(base, "#000000", 0.4));
  x.fillStyle = g; x.fill(blade); x.strokeStyle = mixCol(base, "#000000", 0.45); x.lineWidth = 0.8; x.stroke(blade);
  x.strokeStyle = mixCol(base, "#ffffff", 0.45); x.lineWidth = 1.2; x.beginPath(); x.moveTo(-38, 0); x.lineTo(38, 0); x.stroke(); x.lineWidth = 0.6;
  for (let k = -3; k <= 3; k++) { if (!k) continue; for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(k * 9, 0); x.lineTo(k * 9 + 7, sd * 9 * (1 - Math.abs(k) / 5)); x.stroke(); } }
}, 30); }
// sunflower head: yellow petals around a brown disc of seeds
function paintFlower(x) {
  const pet = ART.get("petal", 26, (q) => { const g = q.createLinearGradient(-12, 0, 12, 0); g.addColorStop(0, "#d99a14"); g.addColorStop(0.6, "#ffd23a"); g.addColorStop(1, "#ffe88a"); q.fillStyle = g; q.beginPath(); q.ellipse(0, 0, 12, 5, 0, 0, 6.2832); q.fill(); }, 12);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; x.save(); x.translate(22 * Math.cos(a), 22 * Math.sin(a)); x.rotate(a); x.drawImage(pet, -13, -6, 26, 12); x.restore(); }
  paintBall(x, 14, "#6a4020"); x.fillStyle = "rgba(40,20,5,0.6)"; for (let k = 0; k < 30; k++) { const r = 12 * Math.sqrt(k / 30), a = k * 2.39996; x.beginPath(); x.arc(r * Math.cos(a), r * Math.sin(a), 1, 0, 6.2832); x.fill(); }   // seeds in a spiral
}
// soil: dark, crumbly and a little lighter at the top, with stones; paler and cracked when dry
function paintSoil(x, w, h, dry) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, dry ? "#9a7a48" : "#5a4020"); g.addColorStop(1, dry ? "#6a5030" : "#2a1c0c"); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const r = K.rng(17); for (let k = 0; k < w * h / 900; k++) { const px = r() * w, py = r() * h, rr = 1 + r() * 3; x.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.25)" : "rgba(255,230,190,0.10)"; x.beginPath(); x.ellipse(px, py, rr, rr * 0.7, r() * 3, 0, 6.2832); x.fill(); }
  if (dry) { x.strokeStyle = "rgba(60,40,20,0.5)"; x.lineWidth = 1; for (let k = 0; k < w / 40; k++) { let px = r() * w, py = r() * h * 0.4; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 4; j++) { px += (r() - 0.5) * 18; py += r() * 10; x.lineTo(px, py); } x.stroke(); } }
  x.fillStyle = "rgba(0,0,0,0.35)"; x.fillRect(0, 0, w, 3);
  for (let k = 0; k < w / 9; k++) { const px = k * 9 + r() * 6, hh = 4 + r() * 8; x.strokeStyle = dry ? "#a89a50" : "#4f9a3f"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px, 1); x.quadraticCurveTo(px + 2, -hh / 2, px + (r() - 0.5) * 6, -hh); x.stroke(); }   // grass along the surface
}
// a stem or root as a round tube: dark edge, coloured middle, thin shine down one side
function tube(c, path, wd, col) { c.lineCap = "round"; c.strokeStyle = mixCol(col, "#000000", 0.45); c.lineWidth = wd + 2; c.stroke(path); c.strokeStyle = col; c.lineWidth = wd; c.stroke(path); c.strokeStyle = "rgba(255,255,255,0.3)"; c.lineWidth = Math.max(1, wd * 0.22); c.save(); c.translate(-wd * 0.22, 0); c.stroke(path); c.restore(); c.lineWidth = 1; }
function draw(t) { labFrame(cv);   // a new frame of stage labels
  const c = cv.ctx, w = cv.w, h = cv.h, adv = ui.level === "adv";
  if (P.view === "plant") {
    const W = weather(hr % 24), sun = W.L / 100, sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, `rgb(${20 + 80 * sun},${30 + 120 * sun},${60 + 160 * sun})`); sky.addColorStop(1, "#1a1408"); c.fillStyle = sky; c.fillRect(0, 0, w, h);
    const gy = h * 0.66, dry = P.soil < 0.35;
    if (sun > 0) { const sx2 = w * (0.1 + 0.8 * ((hr % 24) - 6) / 12), sy2 = 60 + 80 * (1 - sun); c.globalCompositeOperation = "lighter"; K.fx.stamp(c, K.fx.glow("#ffd76a", 22, { halo: 3.5, core: 0.7 }), sx2, sy2, 0.8); c.globalCompositeOperation = "source-over"; c.fillStyle = "#ffe08a"; c.beginPath(); c.arc(sx2, sy2, 22, 0, 6.3); c.fill(); }    // the sun, with a soft glow
    c.drawImage(K.fx.sprite("soil|" + w + "x" + Math.round(h - gy) + "|" + dry, w, h - gy + 14, (x, a, b) => { x.translate(0, 14); paintSoil(x, a, b - 14, dry); }), 0, gy - 14, w, h - gy + 14);
    const cx = w * 0.35, wilt = P.soil < 0.35 ? 0.6 : 0, rate = plantRate(hr % 24);
    // stem with xylem (blue, up) and phloem (orange, both ways)
    // roots first (behind), then the stem as a shaded tube
    const rootP = new Path2D(); for (let i = 0; i < 9; i++) { rootP.moveTo(cx, gy); rootP.quadraticCurveTo(cx + (i - 4) * 18, gy + 40, cx + (i - 4) * 30, gy + 90 + (i % 3) * 15); }
    tube(c, rootP, 2.2, "#d8c8a0"); c.strokeStyle = "rgba(232,220,190,0.45)"; c.lineWidth = 0.6; c.beginPath(); for (let i = 0; i < 9; i++) { const ex = cx + (i - 4) * 30, ey = gy + 90 + (i % 3) * 15; for (let k = 0; k < 5; k++) { const hx = ex - (i - 4) * 3 * k, hy = ey - 8 * k; c.moveTo(hx, hy); c.lineTo(hx + 4, hy + 3); c.moveTo(hx, hy); c.lineTo(hx - 4, hy + 3); } } c.stroke();     // root hairs: a huge surface for taking in water
    const stemP = new Path2D(); stemP.moveTo(cx, gy); stemP.quadraticCurveTo(cx + wilt * 40, gy - 150, cx + wilt * 80, gy - 240 + wilt * 60); tube(c, stemP, 12, "#3f8f3f");
    for (let i = 0; i < 12; i++) { const f = ((t * rate / 15 + i / 12) % 1); K.fx.stamp(c, K.fx.ball("#5ad1ff", 2.6, { shadow: 0 }), cx - 3 + wilt * 40 * f * f, gy - f * (240 - wilt * 60)); const f2 = ((t * 0.4 + i / 12) % 1); K.fx.stamp(c, K.fx.ball("#ffb454", 2.6, { shadow: 0 }), cx + 3 + wilt * 40 * (1 - f2) ** 2, gy - (i % 2 ? f2 : 1 - f2) * (200 - wilt * 60) * 0.9 - 20); }
    // leaves, flower and roots
    const lf = leafSprite(dry), sh = ART.get("shadow", 90, paintShadow, 34);
    for (const [dx, dy, s] of [[-1, 90, 1], [1, 140, 1], [-1, 190, 0.8]]) { const lx = cx + dx * 42 + wilt * 30, ly = gy - dy + wilt * dy * 0.2, a = dx * (0.35 + wilt) + (dx < 0 ? Math.PI : 0); ART.put(c, sh, lx + 4, ly + 6, a, s); ART.put(c, lf, lx, ly, a, s); }
    ART.put(c, ART.get("flower", 64, paintFlower), cx + wilt * 80, gy - 250 + wilt * 60, wilt * 0.6);
    // water vapour leaving the leaves
    for (let i = 0; i < Math.round(rate); i++) { const f = ((t * 0.6 + i * 0.137) % 1); K.fx.stamp(c, K.fx.glow("#c8e6ff", 1.6, { halo: 3 }), cx + (i % 2 ? 60 : -60) + Math.sin(i) * 20, gy - 120 - f * 80, 0.8 * (1 - f)); }      // water vapour: soft white wisps
    TX(c, `${String(Math.floor(hr % 24)).padStart(2, "0")}:${String(Math.floor((hr % 1) * 60)).padStart(2, "0")} · light ${W.L.toFixed(0)}% · ${W.T.toFixed(0)} °C · humidity ${(W.RH * 100).toFixed(0)}%`, 14, 24, "#eef2f8", "left", "600 13.5px");
    TX(c, "blue: water in the xylem (up) · orange: sucrose in the phloem (to the flower and the roots) · white: water vapour", 14, h - 12, "#cfd8ea", "left", "11px");
    if (P.soil < 0.35) TX(c, "Dry soil: the stomata close and the plant wilts", 14, 46, "#ff8a70", "left", "600 12.5px");
  } else if (P.view === "pot") {
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, w, h); const v = E(P.L, P.RH, P.wind, P.T) * (0.5 / P.rad) ** 2;
    // the shoot in a sealed tube, the capillary with a bubble and a scale
    const sx = w * 0.18, sy = h * 0.5; const shoot = new Path2D(); shoot.moveTo(sx, sy); shoot.lineTo(sx, sy - 160); tube(c, shoot, 6, "#3f8f3f"); for (const [dx, dy] of [[-1, 60], [1, 100], [-1, 140]]) ART.put(c, leafSprite(false), sx + dx * 34, sy - dy, dx * 0.4 + (dx < 0 ? Math.PI : 0), 0.85);
    c.fillStyle = "rgba(160,200,255,.3)"; c.fillRect(sx - 14, sy, 28, 70); c.fillRect(sx + 14, sy + 52, w * 0.62, Math.max(3, P.rad * 6)); c.strokeStyle = "rgba(255,255,255,.5)"; c.strokeRect(sx + 14, sy + 52, w * 0.62, Math.max(3, P.rad * 6));
    for (let mm = 0; mm <= 200; mm += 10) { const x = sx + 30 + mm / 200 * (w * 0.58); c.strokeStyle = "#aab6cc"; c.beginPath(); c.moveTo(x, sy + 70); c.lineTo(x, sy + (mm % 50 ? 76 : 82)); c.stroke(); if (!(mm % 50)) TX(c, mm + " mm", x, sy + 96, "#aab6cc", "center", "10px"); }
    const bx = sx + 30 + (bubble % 200) / 200 * (w * 0.58); const by2 = sy + 52 + Math.max(3, P.rad * 6) / 2, br = Math.max(2, P.rad * 3), bg2 = c.createRadialGradient(bx - 2, by2 - br * 0.4, 0.5, bx, by2, 6); bg2.addColorStop(0, "#ffffff"); bg2.addColorStop(1, "rgba(210,230,255,0.75)"); c.fillStyle = bg2; c.beginPath(); c.ellipse(bx, by2, 6, br, 0, 0, 6.3); c.fill();      // the air bubble, shiny TX(c, "air bubble", bx, sy + 40, "#fff", "center", "11px");
    if (P.wind > 0) for (let i = 0; i < 6; i++) { const x = ((t * 80 * P.wind + i * 60) % (w * 0.3)); c.strokeStyle = "rgba(200,230,255,.4)"; c.beginPath(); c.moveTo(sx - 120 + x, sy - 140 + i * 18); c.lineTo(sx - 100 + x, sy - 140 + i * 18); c.stroke(); }
    TX(c, `Potometer: the bubble moves ${v.toFixed(1)} mm per minute (capillary radius ${P.rad} mm) → water uptake ${(Math.PI * P.rad ** 2 * v).toFixed(1)} mm³/min`, 14, 28, "#eef2f8", "left", "600 13.5px");
    TX(c, `stomata ${(stoma(P.L) * 100).toFixed(0)}% open · humidity ${(P.RH * 100).toFixed(0)}% · wind ${P.wind} m/s · ${P.T} °C`, 14, 50, "#aab6cc", "left", "12.5px");
    TX(c, "Set up under water, cut the shoot at an angle, seal with petroleum jelly, let it settle before timing.", 14, h - 14, "#7d8aa5", "left", "11px");
  } else if (P.view === "leaf") {
    c.fillStyle = "#0b1610"; c.fillRect(0, 0, w, h); const v = E(P.L, P.RH, P.wind, P.T), op = stoma(P.L);
    c.fillStyle = "#c8e6a0"; c.fillRect(40, 40, w - 80, 14); TX(c, "waxy cuticle and upper epidermis", w / 2, 36, "#c8e6a0", "center", "11px");
    const pw2 = (w - 100) / 10 - 6, palS = ART.get("pal" + Math.round(pw2), pw2, (x) => { const g = x.createLinearGradient(-pw2 / 2, 0, pw2 / 2, 0); g.addColorStop(0, "#7fd07f"); g.addColorStop(0.5, "#4caf50"); g.addColorStop(1, "#2d7a30"); x.fillStyle = g; x.beginPath(); x.roundRect(-pw2 / 2, -35, pw2, 70, 6); x.fill(); for (let k = 0; k < 8; k++) { x.save(); x.translate((k % 2 ? 1 : -1) * pw2 * 0.22, -28 + k * 8); x.scale(1, 0.6); paintBall(x, 3.4, "#1f7a33"); x.restore(); } }, 70);
    for (let i = 0; i < 10; i++) c.drawImage(palS, 50 + i * (w - 100) / 10, 58, pw2, 70);       // palisade cells, packed with chloroplasts TX(c, "palisade mesophyll", 52, 146, "#9be09b", "left", "11px");
    const spS = ART.get("spg", 54, (x) => { const g = x.createRadialGradient(-8, -6, 2, 0, 0, 27); g.addColorStop(0, "#6fbf6f"); g.addColorStop(1, "#2a6e2a"); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 26, 18, 0, 0, 6.2832); x.fill(); x.strokeStyle = "rgba(200,255,200,0.35)"; x.lineWidth = 1; x.stroke(); for (const [a, b] of [[-8, 0], [6, 4], [2, -7]]) { x.save(); x.translate(a, b); x.scale(1, 0.6); paintBall(x, 3, "#1f6a2a"); x.restore(); } }, 38);
    for (let i = 0; i < 14; i++) c.drawImage(spS, 70 + i * (w - 140) / 13 - 27, 200 + (i % 2) * 30 - 19, 54, 38);    // spongy cells, with air spaces between TX(c, "spongy mesophyll: water evaporates from the cell walls into the air spaces", 52, 268, "#9be09b", "left", "11px");
    c.fillStyle = "#c8e6a0"; c.fillRect(40, 290, w - 80, 12); const sx = w * 0.6; c.fillStyle = "#0b1610"; c.fillRect(sx - 10 * op, 288, 20 * op, 16); c.fillStyle = "#7aa83a"; c.beginPath(); c.ellipse(sx - 10 * op - 7, 296, 8, 10, 0, 0, 6.3); c.ellipse(sx + 10 * op + 7, 296, 8, 10, 0, 0, 6.3); c.fill(); TX(c, `stoma ${(op * 100).toFixed(0)}% open (guard cells)`, sx, 324, "#cfd8ea", "center", "11px");
    for (let i = 0; i < Math.round(v / 2); i++) { const f = ((t * 0.5 + i * 0.11) % 1); K.fx.stamp(c, K.fx.ball("#a0d2ff", 2.6, { shadow: 0 }), sx + Math.sin(i * 3) * 30 * f, 240 + f * 120); }
    c.fillStyle = "#3a6aaa"; c.fillRect(w * 0.2, 150, 40, 120); TX(c, "xylem", w * 0.2 + 20, 145, "#7fb8ff", "center", "11px"); for (let i = 0; i < 6; i++) { const f = ((t * 0.3 + i / 6) % 1); c.fillStyle = "#9fd0ff"; c.beginPath(); c.arc(w * 0.2 + 20, 270 - f * 110, 3, 0, 6.3); c.fill(); }
    TX(c, "Evaporation lowers the water potential in the leaf; water is pulled from the xylem (cohesion–tension)", 14, h - 30, adv ? "#c9a0ff" : "#7d8aa5", "left", "12px"); if (!adv) TX(c, "Cohesion–tension is A level: switch to Advanced", 14, h - 10, "#8fa0bf", "left", "11px");
  } else {
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, w, h); const cx = w * 0.4, gy = h * 0.6, ang = (P.gravity ? 0 : bend(P.lightSide, tropT)) * Math.PI / 180, gAng = P.gravity ? Math.min(85, tropT * 20) * Math.PI / 180 : 0;
    if (P.lightSide > 0) { const lg = c.createLinearGradient(w, 0, cx, 0); lg.addColorStop(0, `rgba(255,230,140,${0.4 * P.lightSide / 100})`); lg.addColorStop(1, "rgba(255,230,140,0)"); c.fillStyle = lg; c.fillRect(cx, 0, w - cx, h); TX(c, "💡 light", w - 70, 40, "#ffe08a", "left", "14px"); }
    c.drawImage(K.fx.sprite("soil|" + w + "x" + Math.round(h - gy) + "|false", w, h - gy + 14, (x, a, b) => { x.translate(0, 14); paintSoil(x, a, b - 14, false); }), 0, gy - 14, w, h - gy + 14);
    // shoot: bends towards the light (or up, if laid sideways); auxin (purple dots) collects on the shaded / lower side
    c.strokeStyle = "#4caf50"; c.lineWidth = 8; c.beginPath(); let x = cx, y = gy, a = P.gravity ? Math.PI / 2 - gAng : 0; c.moveTo(x, y);
    for (let i = 1; i <= 20; i++) { const k = i / 20; const aa = P.gravity ? Math.PI / 2 - gAng * k : ang * k; x += 8 * Math.sin(aa); y -= 8 * Math.cos(aa); c.lineTo(x, y); }
    c.stroke(); c.lineWidth = 1; c.fillStyle = "#4caf50"; c.beginPath(); c.ellipse(x, y, 10, 5, 0, 0, 6.3); c.fill();
    for (let i = 0; i < 8; i++) { c.fillStyle = "#c9a0ff"; c.beginPath(); c.arc(x - 8 - (i % 3) * 3, y + 8 + i * 4, 2.5, 0, 6.3); c.fill(); }
    // root
    c.strokeStyle = "#e8d8b0"; c.lineWidth = 5; c.beginPath(); let rx = cx, ry = gy; c.moveTo(rx, ry); for (let i = 1; i <= 15; i++) { const k = i / 15; const aa = P.gravity ? Math.PI / 2 * (1 - k * Math.min(1, tropT / 4)) : 0; rx += 7 * Math.sin(aa); ry += 7 * Math.cos(aa); c.lineTo(rx, ry); } c.stroke(); c.lineWidth = 1;
    TX(c, P.gravity ? `Laid on its side for ${tropT.toFixed(1)} h: shoot grows up (negative geotropism), root down (positive geotropism)` : `Light from one side for ${tropT.toFixed(1)} h: bend ${bend(P.lightSide, tropT).toFixed(0)}° towards the light (phototropism)`, 14, 28, "#eef2f8", "left", "600 13px");
    TX(c, "purple: auxin, on the shaded / lower side", 14, h - 12, "#c9a0ff", "left", "11.5px");
  }
  K.fx.vignette(c, w, h, 0.3);
}

// ---------------- Charts and readings ----------------
function charts() {
  chA.opts.xFmt = null; chB.opts.xFmt = null;
  if (P.view === "plant") {
    const pts = [], up = []; for (let h2 = 0; h2 <= 24; h2 += 0.25) { pts.push([h2, plantRate(h2)]); up.push([h2, plantRate(h2 - 1)]); }
    chA.opts.title = "Transpiration and uptake through the day"; chA.opts.xLabel = "time of day (h)"; chA.opts.yLabel = "rate (relative)"; chA.draw([{ pts, color: "#5ad1ff", label: "transpiration" }, { pts: up, color: "#ffd166", dash: [5, 4], label: "uptake by roots" }], { xMin: 0, xMax: 24, yMin: 0, vlines: [{ x: hr % 24, label: "now" }] });
    const wp = []; for (let h2 = 0; h2 <= 24; h2 += 0.5) { const W = weather(h2); wp.push([h2, W.L, W.RH * 100, W.T]); }
    chB.opts.title = "The weather"; chB.opts.xLabel = "time of day (h)"; chB.opts.yLabel = ""; chB.draw([{ pts: wp.map(q => [q[0], q[1]]), color: "#ffe08a", label: "light %" }, { pts: wp.map(q => [q[0], q[2]]), color: "#7fb8ff", label: "humidity %" }, { pts: wp.map(q => [q[0], q[3]]), color: "#ff8a70", label: "°C" }], { xMin: 0, xMax: 24, yMin: 0 });
    label(0, "time"); label(1, "transpiration"); label(2, "uptake"); label(3, "stomata"); const W = weather(hr % 24); read.set("a", (hr % 24).toFixed(1) + " h"); read.set("b", plantRate(hr % 24).toFixed(1)); read.set("c", plantRate(hr % 24 - 1).toFixed(1)); read.set("d", (stoma(W.L) * 100).toFixed(0) + "% open");
  } else if (P.view === "trop") {
    const pts = []; for (let L = 0; L <= 100; L += 2) pts.push([L, bend(L, 4)]); chA.opts.title = "Bend after 4 hours"; chA.opts.xLabel = "light from one side (%)"; chA.opts.yLabel = "degrees"; chA.draw([{ pts, color: "#7ee787", label: "bend" }, { pts: [[P.lightSide, bend(P.lightSide, 4)]], type: "dots", r: 6, color: "#fff", label: "now" }], { yMin: 0 });
    const tp = []; for (let t = 0; t <= 8; t += 0.2) tp.push([t, bend(P.lightSide, t)]); chB.opts.title = "Bend over time"; chB.opts.xLabel = "hours"; chB.opts.yLabel = "degrees"; chB.draw([{ pts: tp, color: "#ffd166", label: "bend" }], { yMin: 0, vlines: [{ x: tropT, label: "now" }] });
    label(0, "time"); label(1, "bend"); label(2, "auxin"); label(3, "–"); read.set("a", tropT.toFixed(1) + " h"); read.set("b", bend(P.lightSide, tropT).toFixed(1) + "°"); read.set("c", "shaded side"); read.set("d", "–");
  } else {
    const Ls = []; for (let L = 0; L <= 100; L += 2) Ls.push([L, E(L, P.RH, P.wind, P.T) * (0.5 / P.rad) ** 2]);
    chA.opts.title = "Bubble speed against light (now: other conditions)"; chA.opts.xLabel = "light (%)"; chA.opts.yLabel = "mm/min"; chA.draw([{ pts: Ls, color: "#ffe08a", label: "model" }, { pts: readings.map(q => [q.L, q.v]), type: "dots", r: 5, color: "#fff", label: "your measurements" }], { yMin: 0 });
    const Rs = []; for (let RH = 10; RH <= 98; RH += 2) Rs.push([RH, E(P.L, RH / 100, P.wind, P.T) * (0.5 / P.rad) ** 2]); chB.opts.title = "… against humidity"; chB.opts.xLabel = "humidity (%)"; chB.opts.yLabel = "mm/min"; chB.draw([{ pts: Rs, color: "#7fb8ff", label: "model" }, { pts: readings.map(q => [q.RH * 100, q.v]), type: "dots", r: 5, color: "#fff", label: "yours" }], { yMin: 0 });
    const v = E(P.L, P.RH, P.wind, P.T) * (0.5 / P.rad) ** 2; label(0, "bubble speed"); label(1, "water uptake"); label(2, "stomata"); label(3, "your last reading"); read.set("a", v.toFixed(1) + " mm/min"); read.set("b", (Math.PI * P.rad ** 2 * v).toFixed(1) + " mm³/min"); read.set("c", (stoma(P.L) * 100).toFixed(0) + "% open"); read.set("d", readings.length ? readings[readings.length - 1].v.toFixed(1) + " mm/min" : "press Measure");
  }
  ui.hud({ plant: "Water up the xylem, sucrose both ways in the phloem", pot: "The potometer measures water uptake", leaf: "Evaporation pulls the water column up", trop: "Auxin on the shaded side makes the shoot bend" }[P.view]);
}
let frame = 0, T = 0;
ui.run(dt => { if (!(dt > 0)) return; T += dt; hr += dt * 0.8; if (hr > 30) hr = 6; bubble += dt * E(P.L, P.RH, P.wind, P.T) * (0.5 / P.rad) ** 2 * 2; tropT = Math.min(8, tropT + dt * 0.5); }, () => { draw(T); if (frame++ % 6 === 0) charts(); });
set({});
ui.tip("Four views: the whole plant through a day, the potometer, the leaf and tropisms.", 6000);
