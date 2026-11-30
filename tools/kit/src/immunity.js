/* =====================================================================
   IMMUNITY AND VACCINATION
   When a pathogen gets past the skin and mucus:
     • PHAGOCYTES engulf and digest pathogens (non-specific, fast);
     • LYMPHOCYTES recognise the pathogen's ANTIGENS. The matching
       lymphocytes divide (CLONAL EXPANSION) and become plasma cells that
       release ANTIBODIES specific to that antigen. Antibodies clump
       pathogens together and help phagocytes find them.
     • Some become MEMORY CELLS. Next time the same pathogen arrives the
       response is FASTER and BIGGER (the secondary response), so we
       don't fall ill: we are IMMUNE.
   VACCINATION puts harmless antigens in the body (a dead or weakened
   pathogen, or part of one), so memory cells form without illness.
   Antibiotics kill bacteria, but not viruses.
   ===================================================================== */
const whole = f => v => Math.abs(v - Math.round(v)) < 0.01 ? f(v) : "";
const PATHOGENS = { bact: { name: "bacterium (e.g. Salmonella)", r: 1.5, abx: true, col: "#7ee787" }, virus: { name: "virus (e.g. flu)", r: 1.8, abx: false, col: "#ff8a70" }, fungus: { name: "fungus (e.g. athlete's foot)", r: 0.8, abx: false, col: "#e8d43a" }, prot: { name: "protoctist (e.g. malaria)", r: 1.2, abx: false, col: "#c9a0ff" } };
// The smooth model, day by day. P: pathogen load (1 = enough to make you ill), C: plasma-cell clone, A: antibody level.
// After a lag (about a week first time, a day with memory cells) the clone divides for 5 days, then the plasma cells die away.
// o = { T (days), events: [{ t, type: infect|vaccine|passive|antibiotic, dose }], pathogen, g (clone growth ×), memK (memory ×), phago (×), mem (starting memory) }
function body(o) {
  const dt = 0.02, out = [], ev = (o.events || []).slice().sort((a, b) => a.t - b.t), path = PATHOGENS[o.pathogen || "bact"], g = 1.15 * (o.g || 1), ph = 0.5 * (o.phago || 1);
  let P = 0, C = 0, A = 0, H = 0, exp = -1, vac = 0, mem = o.mem || 1, abx = false, ill = 0; const peaks = [];
  for (let t = 0; t <= o.T; t += dt) {
    while (ev.length && ev[0].t <= t + 1e-9) { const e = ev.shift(); if (e.type === "infect") P += e.dose; if (e.type === "vaccine") vac += 1; if (e.type === "passive") A += e.dose; if (e.type === "antibiotic") abx = true; }
    const ag = P + vac, lag = mem > 1 ? 1.0 : 7;
    if (exp < 0) { H = Math.max(0, H + dt * (ag > 0.002 ? 1 / lag : -0.2)); if (H >= 1) { exp = 0; C = mem; } }
    else if (exp < 5) { C += dt * g * C; exp += dt; if (exp >= 5) mem = Math.max(mem, 8 * (o.memK || 1)); }
    else { C -= dt * 0.4 * C; if (C < 0.5 && ag < 0.002) { exp = -1; H = 0; C = 0; } }
    A += dt * (0.02 * C - 0.25 * A);
    P += dt * (path.r * P * (1 - P / 50) - ph * P / (1 + P) - 1.2 * A * P - (abx && path.abx ? 3 * P : 0)); if (P < 1e-7) P = 0;
    vac = Math.max(0, vac - dt * vac * 0.35); if (vac < 1e-3) vac = 0;
    if (P > 1) ill += dt;
    if (Math.round(t / dt) % 5 === 0) out.push({ t, P, A, C, mem });
  }
  // antibody peaks: local maxima of the antibody level (above 0.2) over a ±1 day window
  for (let i = 10; i < out.length - 10; i++) { const a = out[i].A; if (a > 0.2 && out.slice(i - 10, i + 11).every(q => q.A <= a)) { if (!peaks.length || out[i].t - peaks[peaks.length - 1][0] > 3) peaks.push([out[i].t, a]); } }
  return { out, ill, peaks, mem };
}
const avg = o => body(Object.assign({ g: 1, memK: 1, phago: 1 }, o));
const person = (r, o) => body(Object.assign({ g: 1 + 0.08 * r.gauss(), memK: Math.max(0.3, 1 + 0.2 * r.gauss()), phago: Math.max(0.3, 1 + 0.2 * r.gauss()) }, o));
const SCENES = {
  first: { label: "First infection", T: 40, ev: [{ t: 2, type: "infect", dose: 0.01 }] },
  again: { label: "Infected again 60 days later", T: 100, ev: [{ t: 2, type: "infect", dose: 0.01 }, { t: 62, type: "infect", dose: 0.01 }] },
  vaccine: { label: "Vaccinated, then infected", T: 80, ev: [{ t: 2, type: "vaccine" }, { t: 42, type: "infect", dose: 0.01 }] },
  passive: { label: "Antibody injection (passive), then infected twice", T: 100, ev: [{ t: 2, type: "passive", dose: 3 }, { t: 7, type: "infect", dose: 0.01 }, { t: 70, type: "infect", dose: 0.01 }] },
  antibiotic: { label: "Infected, antibiotics on day 5", T: 40, ev: [{ t: 2, type: "infect", dose: 0.01 }, { t: 7, type: "antibiotic" }] },
  weak: { label: "Weakened immune system (e.g. HIV)", T: 40, ev: [{ t: 2, type: "infect", dose: 0.01 }], g: 0.65 }
};

// ---------------- The page ----------------
const P = { scene: "first", pathogen: "bact", dose: 0.01, speed: 2 };
let res = null, day = 0, rnd = K.rng(Date.now() % 9973 + 7), cells = [];
const ui = K.app({
  title: "Immunity and Vaccination", subject: "Biology",
  blurb: "Phagocytes, lymphocytes and antibodies fight an infection; memory cells, vaccination and why the second response is faster",
  reset: () => set({}),
  levels: { std: "Standard (iGCSE)", adv: "Advanced (A level)", specs: { std: "Pearson Edexcel International GCSE Biology (4BI1): pathogens (bacteria, viruses, fungi, protoctists) and 2(h) the immune system: phagocytes ingest pathogens, lymphocytes release antibodies specific to the pathogen, vaccination and memory cells (antibodies produced sooner, faster and in greater quantity).", adv: "OCR A level Biology A (H420) 4.1.1: non-specific defences and phagocytosis, the specific immune response (clonal selection and expansion; T helper, T killer, B, plasma and memory cells), antibodies (opsonins, agglutinins, antitoxins), primary and secondary responses, active and passive, natural and artificial immunity, vaccination, antibiotics." } },
  missions: [
    { title: "A first infection", q: "Watch a first infection with bacteria. Why does the person fall ill before the antibodies rise?", hint: "Phagocytes act at once but cannot keep up; specific lymphocytes take about a week to be activated and divide, so antibodies only rise after the pathogen has multiplied: several days of illness.", setup() { set({ scene: "first" }); } },
    { title: "The second time", q: "The same pathogen arrives again 60 days later. Compare the two antibody responses.", hint: "Memory cells respond within a day: the secondary response is faster, bigger (about 8 times here) and lasts longer, so the pathogen is destroyed before it causes illness. You are immune.", setup() { set({ scene: "again" }); } },
    { title: "Vaccination", q: "Vaccinate, then infect 40 days later. Is the person ill at all?", hint: "The vaccine's antigens trigger a primary response and memory cells without illness, so the real infection meets a secondary response.", setup() { set({ scene: "vaccine" }); } },
    { title: "Antibiotics and viruses", q: "Give antibiotics on day 5 for a bacterial infection, then for a virus. What is the difference?", hint: "Antibiotics kill bacteria (or stop them growing), so the bacterial infection ends sooner; they do nothing to viruses, which live inside our cells. Overusing them selects for resistant bacteria.", setup() { set({ scene: "antibiotic", pathogen: "bact" }); } },
    { title: "A big dose", q: "Increase the number of pathogens that get in. What happens to the illness?", hint: "A bigger dose reaches the illness threshold sooner, before the lymphocytes have responded, so the illness is longer. Hygiene reduces the dose.", setup() { set({ scene: "first", dose: 1 }); } },
    { lvl: "adv", title: "Passive immunity", q: "Inject antibodies, then infect twice. Why does the protection not last?", hint: "Passive immunity: ready-made antibodies protect at once but are broken down within weeks, and no memory cells form, so a later infection is a primary response. (Active immunity, from infection or vaccination, makes memory cells.)", setup() { set({ scene: "passive" }); } },
    { lvl: "adv", title: "A weakened immune system", q: "Make the clonal expansion weaker (as with HIV killing T helper cells). What happens?", hint: "Fewer B cells are activated and they divide more slowly, so antibodies stay low and the infection lasts much longer: opportunistic infections.", setup() { set({ scene: "weak" }); } }
  ],
  batch: [
    { title: "How much bigger is the secondary response?", question: "Across 200 people, how many times bigger is the second antibody peak than the first?", how: "Infection, then the same pathogen 60 days later; each person's clone growth (±8%), memory and phagocytes (±20%) vary.", yLabel: "secondary ÷ primary antibody peak", reps: 200, bins: 24, theory: avg({ T: 100, events: SCENES.again.ev }).peaks.map(p => p[1]).reduce((a, b) => b / a), theoryLabel: "average person", run: (x, r) => { const b = person(r, { T: 100, events: SCENES.again.ev }); return b.peaks.length > 1 ? b.peaks[1][1] / b.peaks[0][1] : null; }, note: "Usually several times bigger, with a lopsided spread: people whose first response was weak gain most from their memory cells." },
    { title: "Time to the antibody peak", question: "How long after re-infection does the antibody level peak, for different gaps between infections?", how: "Average person; days from the second infection to the second peak.", xLabel: "days between infections", yLabel: "days to the second peak", xs: [30, 40, 60, 120, 200, 300], reps: 3, yMin: 0, theory: gap => { const b = avg({ T: gap + 40, events: [{ t: 2, type: "infect", dose: 0.01 }, { t: 2 + gap, type: "infect", dose: 0.01 }] }); return b.peaks[1] ? b.peaks[1][0] - 2 - gap : NaN; }, theoryLabel: "average person", run: (gap, r) => { const b = person(r, { T: gap + 40, events: [{ t: 2, type: "infect", dose: 0.01 }, { t: 2 + gap, type: "infect", dose: 0.01 }] }); return b.peaks[1] ? b.peaks[1][0] - 2 - gap : null; }, note: "About a week, whatever the gap: memory cells last for years. The first peak takes about two weeks." },
    { title: "Bigger doses, more illness", question: "How many days is someone ill, for different doses of pathogen?", how: "First infection; each person varies; dose relative to the usual.", xLabel: "log₁₀(dose ÷ usual)", yLabel: "days ill", xs: [-1, 0, 1, 2, 3], reps: 20, yMin: 0, theory: x => avg({ T: 40, events: [{ t: 2, type: "infect", dose: 0.01 * 10 ** x }] }).ill, theoryLabel: "average person", run: (x, r) => person(r, { T: 40, events: [{ t: 2, type: "infect", dose: 0.01 * 10 ** x }] }).ill, note: "More pathogens reach the illness threshold sooner, before the specific response arrives." },
    { title: "Does vaccination protect against big doses?", question: "How many days is a vaccinated person ill, for different doses?", how: "Vaccinated 40 days before the infection.", xLabel: "log₁₀(dose ÷ usual)", yLabel: "days ill", xs: [-1, 0, 1, 2, 3], reps: 20, yMin: 0, theory: x => avg({ T: 80, events: [{ t: 2, type: "vaccine" }, { t: 42, type: "infect", dose: 0.01 * 10 ** x }] }).ill, theoryLabel: "average person", run: (x, r) => person(r, { T: 80, events: [{ t: 2, type: "vaccine" }, { t: 42, type: "infect", dose: 0.01 * 10 ** x }] }).ill, note: "Vaccinated people are protected against normal doses; only a huge dose can outrun the secondary response." },
    { title: "Antibiotics: bacteria or virus?", question: "Do antibiotics shorten the illness?", how: "Antibiotics from day 5. 1 bacterium, no antibiotics; 2 bacterium + antibiotics; 3 virus, no antibiotics; 4 virus + antibiotics.", xLabel: "case", yLabel: "days ill", xs: [1, 2, 3, 4], reps: 20, yMin: 0, theory: x => avg({ T: 40, pathogen: x <= 2 ? "bact" : "virus", events: [{ t: 2, type: "infect", dose: 0.01 }].concat(x % 2 === 0 ? [{ t: 7, type: "antibiotic" }] : []) }).ill, theoryLabel: "average person", run: (x, r) => person(r, { T: 40, pathogen: x <= 2 ? "bact" : "virus", events: [{ t: 2, type: "infect", dose: 0.01 }].concat(x % 2 === 0 ? [{ t: 7, type: "antibiotic" }] : []) }).ill, note: "Antibiotics cut a bacterial illness short but make no difference to a virus." },
    { title: "How long does passive immunity last?", question: "If someone is given antibodies and then infected, how ill are they, for different delays?", how: "Antibody injection on day 2; infection after the delay; average person with varied responses.", xLabel: "days from the injection to the infection", yLabel: "days ill", xs: [5, 10, 20, 30, 40, 60], reps: 10, yMin: 0, theory: d => avg({ T: d + 40, events: [{ t: 2, type: "passive", dose: 3 }, { t: 2 + d, type: "infect", dose: 0.01 }] }).ill, theoryLabel: "average person", run: (d, r) => person(r, { T: d + 40, events: [{ t: 2, type: "passive", dose: 3 }, { t: 2 + d, type: "infect", dose: 0.01 }] }).ill, note: "Protection fades within weeks as the injected antibodies are broken down: no memory cells are made." }
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "4BI1 1", text: "Pathogens are microorganisms that cause disease: bacteria, viruses, fungi and protoctists." },
      { lvl: "std", tag: "4BI1 2(h)", text: "Phagocytes engulf and digest pathogens. Lymphocytes produce antibodies that are specific to the antigens on a pathogen." },
      { lvl: "std", tag: "4BI1 2(h)", text: "Memory cells remain after an infection. On a second infection, antibodies are produced sooner, faster and in greater quantity, so the person does not fall ill: immunity." },
      { lvl: "std", tag: "4BI1 2(h)", text: "Vaccination: a harmless form of the antigen stimulates lymphocytes to make antibodies and memory cells, without illness." },
      { lvl: "beyond", tag: "Not 4BI1 wording", text: "Antibiotics kill bacteria (or stop them reproducing) but do not affect viruses." },
      { lvl: "adv", tag: "H420 4.1.1", text: "Specific response: clonal selection (the B cell with the matching receptor), T helper cells release cytokines, clonal expansion, plasma cells secrete antibodies, memory cells. T killer cells destroy infected cells." },
      { lvl: "adv", tag: "H420 4.1.1", text: "Antibodies: opsonins (mark pathogens for phagocytes), agglutinins (clump pathogens), antitoxins (neutralise toxins). Structure: two heavy and two light chains, variable regions bind the antigen." },
      { lvl: "adv", tag: "H420 4.1.1", text: "Active immunity (your own antibodies and memory cells: natural infection or artificial vaccination) lasts; passive immunity (antibodies given: placenta, breast milk or injection) is immediate but short-lived." }
    ],
    questions: [
      { lvl: "std", marks: 3, q: "Explain why a person who has had measles does not usually catch it again.", ans: "<ul><li>memory cells remain from the first infection</li><li>on a second infection antibodies are produced faster and in larger amounts</li><li>the virus is destroyed before symptoms develop</li></ul>" },
      { lvl: "std", marks: 2, q: "Explain why antibiotics should not be used to treat a cold.", ans: "<ul><li>colds are caused by viruses</li><li>antibiotics do not kill viruses (and overuse leads to resistant bacteria)</li></ul>" },
      { lvl: "adv", marks: 4, q: "Describe the events from the entry of a bacterium to the production of antibodies in a primary immune response.", ans: "<ul><li>phagocytes engulf the bacterium and present its antigens</li><li>T helper cells with the matching receptor are activated and release cytokines</li><li>the matching B cells are selected and divide (clonal expansion)</li><li>they become plasma cells that secrete antibodies; memory cells also form</li></ul>" },
      { lvl: "adv", marks: 3, q: () => { const r = res; return r && r.peaks.length > 1 ? `On screen the first antibody peak is ${r.peaks[0][1].toFixed(1)} and the second ${r.peaks[1][1].toFixed(1)} (arbitrary units). Calculate how many times bigger the secondary response is and explain the difference.` : "Explain why the secondary immune response is faster and larger than the primary response."; }, ans: () => { const r = res; return `<ul>${r && r.peaks.length > 1 ? `<li>${r.peaks[1][1].toFixed(1)} ÷ ${r.peaks[0][1].toFixed(1)} = ${(r.peaks[1][1] / r.peaks[0][1]).toFixed(1)} times</li>` : ""}<li>many memory cells specific to the antigen already exist</li><li>they are activated quickly and divide into many plasma cells</li></ul>`; } },
      { lvl: "std", marks: 3, q: "Describe how phagocytes and lymphocytes each help to destroy pathogens.", ans: "<ul><li>phagocytes engulf (ingest) pathogens and digest them</li><li>lymphocytes produce antibodies</li><li>antibodies are specific: each fits the antigens on one kind of pathogen</li></ul>" },
      { lvl: "std", marks: 2, q: "Explain why a vaccine against one disease does not protect against a different disease.", ans: "<ul><li>antibodies and memory cells are specific to one antigen</li><li>a different pathogen has different antigens, so it is not recognised</li></ul>" },
      { lvl: "adv", marks: 3, q: "Compare the roles of T helper cells, T killer cells and B cells in the specific immune response.", ans: "<ul><li>T helper cells release cytokines that activate B cells and T killer cells</li><li>T killer cells destroy the body's own cells that are infected (e.g. by viruses)</li><li>B cells divide into plasma cells that secrete antibodies, and into memory cells</li></ul>" },
      { lvl: "adv", marks: 3, q: "Describe how antibodies help to destroy pathogens.", ans: "<ul><li>agglutinins clump pathogens together so phagocytes can engulf several at once</li><li>opsonins mark pathogens so phagocytes recognise them</li><li>antitoxins bind to and neutralise toxins</li></ul>" },
      { lvl: "adv", marks: 2, q: "Suggest why a new flu vaccine is needed every year, but one measles vaccination gives lifelong protection.", ans: "<ul><li>the flu virus mutates quickly, so its antigens change (antigenic variability) and old memory cells no longer recognise it</li><li>the measles virus's antigens stay the same</li></ul>" }
    ]
  },
  notes: `<h3>The model</h3>
<ul><li>A smooth, day-by-day model of one body. Pathogen load P grows (rate r: bacteria 1.5, viruses 1.8, fungi 0.8, protoctists 1.2 per day, up to a ceiling) and is removed by phagocytes (fast but easily overwhelmed) and by antibodies (in proportion to the antibody level). P > 1 counts as being ill.</li>
<li>Lymphocytes: once antigen is present the matching cells are activated after a lag (7 days the first time, 1 day with memory cells), then divide for 5 days (clonal expansion) into plasma cells, which make antibodies and then die away. Memory: after a response the starting clone is 8 times bigger.</li>
<li>Vaccine: antigen without growth, removed over a few days. Passive immunity: antibodies added directly. Antibiotics: an extra death rate for bacteria only.</li>
<li>People differ: in batch runs each person's clone growth varies by about 8% and their memory and phagocytes by about 20%.</li>
<li>The tissue picture is drawn from the smooth model (numbers of cells ∝ the model's values); the sizes are arbitrary units, not real counts.</li></ul>
<h3>Left out</h3>
<ul><li>T killer cells and infected-cell death in detail, inflammation and fever, mutation of the pathogen (new flu each year), antibiotic resistance (see Antibiotic Resistance), and spread between people (see Epidemics).</li></ul>
<p>The earlier version of this simulation (an agent model of the tissue and more scenarios), with its worksheets, is kept in <a href="original/immunity.html">original/immunity.html</a>.</p>`
});

// ---------------- Controls ----------------
const ctl = {};
let g = ui.group("Scenario");
ctl.scene = K.seg(g, { value: "first", options: Object.entries(SCENES).map(([k, v]) => [k, v.label]), on: v => { P.scene = v; restart(); } });
ctl.pathogen = K.seg(g, { label: "Pathogen", value: "bact", options: Object.entries(PATHOGENS).map(([k, v]) => [k, v.name]), on: v => { P.pathogen = v; restart(); } });
ctl.dose = K.slider(g, { label: "Number of pathogens getting in", min: 0.001, max: 10, step: 0.001, value: 0.01, fmt: v => "× " + (v / 0.01).toPrecision(2) + " the usual", on: v => { P.dose = v; restart(); } });
ctl.speed = K.slider(g, { label: "Speed", min: 0.5, max: 10, step: 0.5, value: 2, unit: "days per second", on: v => P.speed = v });
ui.headerSpeed(ctl.speed);   // playback speed lives in the header, beside Pause and Reset
K.btn(K.row(g), "↺ Start again", () => restart(), "primary");
const read = K.readout(ui.group("Readings"), [["d", "day"], ["p", "pathogens"], ["a", "antibodies"], ["ill", "days ill so far"], ["m", "memory"]]);
function set(o) { Object.assign(P, { scene: "first", pathogen: "bact", dose: 0.01 }, o); ctl.scene.set(P.scene); ctl.pathogen.set(P.pathogen); ctl.dose.set(P.dose); restart(); }
function restart() { const S = SCENES[P.scene]; res = avg({ T: S.T, g: S.g || 1, pathogen: P.pathogen, events: S.ev.map(e => e.type === "infect" ? Object.assign({}, e, { dose: P.dose }) : e) }); day = 0; cells = []; for (let i = 0; i < 12; i++) cells.push({ x: Math.random(), y: 0.3 + 0.6 * Math.random(), kind: "phago", vx: 0, vy: 0 }); }
const stateAt = d => res.out[Math.min(res.out.length - 1, Math.max(0, Math.round(d / 0.1)))];

// ---------------- Drawing ----------------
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

// ---- the cells and molecules, each painted once ----
// a pathogen, in its own colour: bacterium (rod with flagella), virus (spiky ball), fungus (budding yeast cells),
// protoctist (a blob with a nucleus)
function paintPathogen(x, kind, col) {
  if (kind === "virus") { x.strokeStyle = mixCol(col, "#ffffff", 0.4); x.lineWidth = 0.8; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.2832; x.beginPath(); x.moveTo(Math.cos(a) * 3, Math.sin(a) * 3); x.lineTo(Math.cos(a) * 5, Math.sin(a) * 5); x.stroke(); } paintBall(x, 3.6, col); return; }
  if (kind === "fungus") { x.save(); x.translate(3.5, -2); paintBall(x, 2.6, col); x.restore(); paintBall(x, 4, col); return; }
  if (kind === "bact") { x.strokeStyle = mixCol(col, "#ffffff", 0.3); x.globalAlpha = 0.5; x.lineWidth = 0.7; x.beginPath(); x.moveTo(-6, 0); for (let k = 1; k <= 5; k++) x.lineTo(-6 - k * 0.9, Math.sin(k * 1.5) * 1.3); x.stroke(); x.globalAlpha = 1; }
  const g = x.createLinearGradient(0, -3, 0, 3); g.addColorStop(0, mixCol(col, "#ffffff", 0.5)); g.addColorStop(0.45, col); g.addColorStop(1, mixCol(col, "#000000", 0.45));
  x.fillStyle = g; x.beginPath(); kind === "bact" ? x.roundRect(-6, -3, 12, 6, 3) : x.ellipse(0, 0, 6.5, 3.6, 0, 0, 6.2832); x.fill(); x.strokeStyle = mixCol(col, "#000000", 0.45); x.lineWidth = 0.6; x.stroke();
  if (kind !== "bact") { x.fillStyle = mixCol(col, "#000000", 0.4); x.beginPath(); x.arc(1, 0, 1.4, 0, 6.2832); x.fill(); }
  x.fillStyle = "rgba(255,255,255,0.5)"; x.beginPath(); x.ellipse(-1.5, -1.6, 3, 0.7, 0, 0, 6.2832); x.fill();
}
// an antibody: a Y-shaped protein; the tips of the two arms are the binding sites that fit one antigen
function paintAntibody(x) {
  x.lineCap = "round"; const arm = (w2, col) => { x.strokeStyle = col; x.lineWidth = w2; x.beginPath(); x.moveTo(0, 5); x.lineTo(0, 0); x.lineTo(-4, -4); x.moveTo(0, 0); x.lineTo(4, -4); x.stroke(); };
  arm(2.8, "#a8862e"); arm(1.7, "#ffd166"); arm(0.6, "rgba(255,255,255,0.7)");
  for (const s of [-1, 1]) { x.fillStyle = "#fff1c2"; x.beginPath(); x.arc(s * 4.4, -4.4, 1.1, 0, 6.2832); x.fill(); }
}
// a phagocyte: a big pale cell with a lobed nucleus and granules, reaching out with pseudopodia
function paintPhagocyte(x, r) {
  const g = x.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r); g.addColorStop(0, "rgba(255,255,255,0.92)"); g.addColorStop(0.7, "rgba(228,230,250,0.75)"); g.addColorStop(1, "rgba(175,180,220,0.8)");
  x.fillStyle = g; x.beginPath(); for (let k = 0; k <= 40; k++) { const a = k / 40 * 6.2832, rr = r * (1 + 0.1 * Math.max(0, Math.sin(3 * a + 1)) ** 3 + 0.04 * Math.sin(7 * a)); x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.fill();
  x.strokeStyle = "rgba(255,255,255,0.8)"; x.lineWidth = 0.8; x.stroke();
  x.fillStyle = "#8a7ad8"; for (const [a, b, rr] of [[0.05, -0.2, 0.3], [0.35, 0.05, 0.27], [0.1, 0.3, 0.25]]) { x.beginPath(); x.arc(a * r, b * r, rr * r, 0, 6.2832); x.fill(); }
  x.fillStyle = "rgba(255,190,220,0.8)"; const rr = K.rng(2); for (let k = 0; k < 8; k++) { const a = rr() * 6.2832, d = r * (0.45 + 0.35 * rr()); x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, 0.9, 0, 6.2832); x.fill(); }
}
// a plasma cell (a B lymphocyte making antibodies): round, blue, with its nucleus off to one side
function paintPlasma(x) { paintBall(x, 7, "#5ad1ff"); x.fillStyle = "rgba(20,60,110,0.55)"; x.beginPath(); x.arc(-2.2, 1.6, 3.2, 0, 6.2832); x.fill(); }
// the tissue and a capillary along the bottom: painted once per size
function paintTissue(x, w, h) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#22101a"); g.addColorStop(1, "#140910"); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const rng = K.rng(5);
  for (let i = 0; i < 40; i++) { const cx = rng() * w, cy = 40 + rng() * (h - 140), a = rng() * 3, cg = x.createRadialGradient(cx - 8, cy - 6, 2, cx, cy, 30);
    cg.addColorStop(0, "rgba(255,190,190,.20)"); cg.addColorStop(1, "rgba(255,150,160,.06)"); x.fillStyle = cg; x.beginPath(); x.ellipse(cx, cy, 30, 20, a, 0, 6.3); x.fill();
    x.strokeStyle = "rgba(255,190,200,.12)"; x.lineWidth = 1; x.stroke(); x.fillStyle = "rgba(170,90,140,.22)"; x.beginPath(); x.arc(cx + 3, cy, 6, 0, 6.3); x.fill(); }    // body cells, each with its nucleus
  paintBokeh(x, 0, 0, w, h - 80, 30, "255,190,210", 13);
  // the capillary: a tube, lit along the top and shaded below, with red blood cells inside
  const t = x.createLinearGradient(0, h - 80, 0, h - 30); t.addColorStop(0, "rgba(230,80,95,.55)"); t.addColorStop(0.3, "rgba(200,40,60,.38)"); t.addColorStop(1, "rgba(90,10,25,.6)"); x.fillStyle = t; x.fillRect(0, h - 80, w, 50);
  x.fillStyle = "rgba(255,200,205,.35)"; x.fillRect(0, h - 80, w, 1.5);
  for (let k = 0; k < w / 26; k++) { const cx = k * 26 + rng() * 10, cy = h - 55 + (rng() - 0.5) * 22, rg = x.createRadialGradient(cx - 2, cy - 2, 0.5, cx, cy, 7); rg.addColorStop(0, "rgba(255,120,120,.55)"); rg.addColorStop(1, "rgba(150,20,40,.45)"); x.fillStyle = rg; x.beginPath(); x.ellipse(cx, cy, 7, 4.5, rng(), 0, 6.3); x.fill(); x.fillStyle = "rgba(110,10,30,.35)"; x.beginPath(); x.ellipse(cx, cy, 3, 1.8, 0, 0, 6.3); x.fill(); }
}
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
function draw(dt) { labFrame(cv);   // a new frame of stage labels
  const c = cv.ctx, w = cv.w, h = cv.h, st = stateAt(day), path = PATHOGENS[P.pathogen]; 
  // tissue cells and a capillary (one ready-made picture)
  c.drawImage(K.fx.sprite("tissue|" + w + "x" + h, w, h, paintTissue), 0, 0, w, h); TX(c, "capillary: phagocytes, lymphocytes and antibodies arrive in the blood", 14, h - 86, "#ffb0b8", "left", "11.5px");
  // pathogens (number ∝ load), antibodies (Y shapes ∝ level), plasma cells (∝ clone, log)
  const pSpr = ART.get("path" + P.pathogen + path.col, 18, x => paintPathogen(x, P.pathogen, path.col)), nP = Math.min(260, Math.round(st.P * 40)), nA = Math.min(160, Math.round(st.A * 12)), nC = Math.min(30, Math.round(Math.log10(1 + st.C) * 6)), pr = K.rng(11);
  for (let i = 0; i < nP; i++) { const x = (pr() * w + Math.sin(day * 2 + i) * 6), y = 40 + pr() * (h - 150); const clump = st.A > 0.3 && i % 3 === 0; ART.put(c, pSpr, x + (clump ? 4 : 0), y, P.pathogen === "virus" ? 0 : i); }
  const abSpr = ART.get("antibody", 14, paintAntibody); for (let i = 0; i < nA; i++) { const x = pr() * w, y = 40 + pr() * (h - 150); c.drawImage(abSpr, x - 7, y - 7, 14, 14); }
  for (let i = 0; i < nC; i++) { const x = 30 + (i * 37) % (w - 60), y = h - 70 + (i % 2) * 18; ART.put(c, ART.get("plasma", 18, paintPlasma), x, y); TX(c, "B", x + 1, y + 3, "#0a1020", "center", "600 9px"); }
  const phSpr = ART.get("phago", 34, x => paintPhagocyte(x, 14)), phSh = ART.get("shadow", 36, paintShadow);
  // phagocytes chase the nearest pathogen positions (drawn as big cells)
  for (const ph of cells) { const tx = 0.5 + 0.4 * Math.sin(day * 0.7 + ph.x * 9), ty = 0.4 + 0.3 * Math.cos(day * 0.5 + ph.y * 7); ph.x += (tx - ph.x) * 0.01; ph.y += (ty - ph.y) * 0.01; const px = ph.x * w, py = 40 + ph.y * (h - 160); c.drawImage(phSh, px - 15, py - 12, 36, 36); c.drawImage(phSpr, px - 17, py - 17, 34, 34); }
  K.fx.vignette(c, w, h, 0.4);
  const ill = st.P > 1; TX(c, `Day ${day.toFixed(1)}: ${ill ? "ILL (symptoms)" : st.P > 0.01 ? "infected, no symptoms yet" : "healthy"}`, 14, 26, ill ? "#ff6b81" : "#7ee787", "left", "600 15px");
  TX(c, "white: phagocytes · coloured: pathogens · yellow Y: antibodies · blue B: plasma cells (lymphocytes)", 14, h - 10, "#c8a0a8", "left", "11px");
  const ev = SCENES[P.scene].ev.filter(e => e.t <= day && e.t > day - 1.5); for (const e of ev) TX(c, { infect: "⚠ pathogens enter", vaccine: "💉 vaccine", passive: "💉 antibodies injected", antibiotic: "💊 antibiotics" }[e.type], w / 2, 60, "#ffd166", "center", "600 16px");
}

// ---------------- Charts and readings ----------------
function charts() {
  const cut = res.out.filter(q => q.t <= day), T = SCENES[P.scene].T;
  chA.opts.title = "Antibodies and pathogens"; chA.opts.xLabel = "day"; chA.opts.yLabel = "level (arbitrary units)";
  const maxA = Math.max(1, ...res.out.map(q => q.A));
  chA.draw([{ pts: cut.map(q => [q.t, q.A]), color: "#ffd166", label: "antibodies" }, { pts: cut.map(q => [q.t, Math.min(q.P, 50) / 50 * maxA]), color: PATHOGENS[P.pathogen].col, label: "pathogens (scaled)" }, { pts: res.out.map(q => [q.t, q.A]), color: "rgba(255,209,102,.25)", dash: [3, 3], label: "" }], { xMin: 0, xMax: T, yMin: 0, hlines: [{ y: maxA / 50, label: "illness threshold", color: "#ff6b81" }], vlines: SCENES[P.scene].ev.map(e => ({ x: e.t, color: "rgba(255,255,255,.25)" })) });
  chB.opts.title = "Plasma cells (log scale)"; chB.opts.xLabel = "day"; chB.opts.yLabel = "cells (log₁₀)"; chB.draw([{ pts: cut.map(q => [q.t, Math.log10(1 + q.C)]), color: "#5ad1ff", label: "clone" }], { xMin: 0, xMax: T, yMin: 0 });
  const st = stateAt(day), illSoFar = res.out.filter(q => q.t <= day && q.P > 1).length * 0.1;
  read.set("d", day.toFixed(1)); read.set("p", st.P < 0.001 ? "none" : st.P.toFixed(2) + (st.P > 1 ? " (ill)" : "")); read.set("a", st.A.toFixed(2)); read.set("ill", illSoFar.toFixed(1) + ` (whole run ${res.ill.toFixed(1)})`); read.set("m", st.mem > 1 ? `memory cells (× ${st.mem.toFixed(0)})` : "none yet");
  ui.hud(st.P > 1 ? "The pathogens are multiplying faster than they are destroyed" : st.A > 0.5 ? "Antibodies are clearing the infection" : "Phagocytes patrol; lymphocytes wait for their antigen");
}
let frame = 0;
ui.run(dt => { if (dt > 0) { day += dt * P.speed; if (day > SCENES[P.scene].T) day = SCENES[P.scene].T; } }, dt => { draw(dt); if (frame++ % 6 === 0) charts(); });
set({});
ui.tip("Watch the antibodies rise. Then try 'Infected again' and 'Vaccinated'.", 6000);
