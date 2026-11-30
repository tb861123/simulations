/* =====================================================================
   HEART, LUNGS AND BLOOD IN EXERCISE: how the body controls them
   The CARDIAC CONTROL CENTRE (CCC) in the medulla sets heart rate through
   the sympathetic nerve (speeds up) and the vagus nerve (slows down), using
   information from:
     PROPRIOCEPTORS   movement of muscles and joints (fast: the first rise)
     CHEMORECEPTORS   CO₂ and acidity (H⁺) in the blood (slower)
     BARORECEPTORS    blood pressure in the arteries (brake if it rises too far)
     THERMORECEPTORS  body temperature
   plus ADRENALINE, which raises heart rate even before exercise starts
   (the anticipatory rise). Cardiac output Q = stroke volume SV × heart rate HR.
   SV depends on VENOUS RETURN (Starling's law: more blood in, more out),
   helped by the skeletal muscle pump, the respiratory pump and pocket valves.
   The VASCULAR SHUNT: arterioles to muscles dilate and those to the gut
   constrict, so muscles' share of Q rises from about 20% to 80%.
   The RESPIRATORY CONTROL CENTRE raises breathing rate and depth
   (VE = TV × f) mainly in response to CO₂.
   In a long, hot session sweating thins the plasma, SV falls and HR drifts
   up: CARDIOVASCULAR DRIFT.
   ===================================================================== */
// ---------------- LOOK: depth and artwork helpers (appearance only, no science) ----------------
// Soft shadows, gentle gradients, shaded balls and drawn pictures. Anything costly (a blurred shadow,
// a shaded sphere, an SVG picture) is drawn ONCE into a small offscreen canvas and then copied with
// drawImage every frame, so the page stays fast on a tablet. Shaded balls and cached pictures come from
// the kit's shared K.fx helpers; the rounded-box shadows and cards are added here.
const LOOK = (() => {
  const SS = 2, cache = new Map();                                  // sprites are drawn at 2× so they stay sharp
  const off = (w, h) => { const o = document.createElement("canvas"); o.width = Math.ceil(w * SS); o.height = Math.ceil(h * SS); const g = o.getContext("2d"); g.scale(SS, SS); return [o, g]; };
  const rr = (c, x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  // any CSS colour → [r, g, b, a], so we can make lighter and darker shades of it
  const pc = document.createElement("canvas").getContext("2d"), rgbOf = col => { if (cache.has("c" + col)) return cache.get("c" + col); pc.clearRect(0, 0, 1, 1); pc.fillStyle = "#000"; pc.fillStyle = col; pc.fillRect(0, 0, 1, 1); const d = pc.getImageData(0, 0, 1, 1).data, v = [d[0], d[1], d[2], d[3] / 255]; cache.set("c" + col, v); return v; };
  const shade = (col, t, a) => { const [r, g, b, a0] = rgbOf(col), m = t > 0 ? 255 : 0, k = Math.abs(t); return `rgba(${Math.round(r + (m - r) * k)},${Math.round(g + (m - g) * k)},${Math.round(b + (m - b) * k)},${a == null ? a0 : a})`; };
  /* A soft drop shadow under a rounded box of any size. It is a "nine-slice" sprite: one blurred square is drawn
     once per corner radius, then its corners are copied as they are and its edges stretched to fit the box. */
  function shadow(c, x, y, w, h, r = 8, o = {}) {
    const blur = o.blur || 9, dy = o.dy == null ? 3 : o.dy, al = o.alpha || 0.5, k = `s${r},${blur},${al}`; let s = cache.get(k);
    const p = blur * 2, q = r + blur, n = 2 * (p + q) + 2;                  // p: how far the shadow spreads outside; q: depth of the curved corner zone
    if (!s) { const [o2, g] = off(n, n); g.shadowColor = `rgba(0,0,0,${al})`; g.shadowBlur = blur * SS; g.shadowOffsetX = 1000 * SS; rr(g, p - 1000, p, n - 2 * p, n - 2 * p, r); g.fill(); s = o2; cache.set(k, s); }
    const X = x - p, Y = y - p + dy, W = w + 2 * p, H = h + 2 * p, e = Math.min(p + q, W / 2, H / 2), E = e * SS, N = n * SS, M = N - 2 * E;
    const pc2 = (sx, sy, sw, sh, dx, dy2, dw, dh) => { if (dw > 0.5 && dh > 0.5) c.drawImage(s, sx, sy, sw, sh, dx, dy2, dw, dh); };
    pc2(0, 0, E, E, X, Y, e, e); pc2(N - E, 0, E, E, X + W - e, Y, e, e); pc2(0, N - E, E, E, X, Y + H - e, e, e); pc2(N - E, N - E, E, E, X + W - e, Y + H - e, e, e);
    pc2(E, 0, M, E, X + e, Y, W - 2 * e, e); pc2(E, N - E, M, E, X + e, Y + H - e, W - 2 * e, e); pc2(0, E, E, M, X, Y + e, e, H - 2 * e); pc2(N - E, E, E, M, X + W - e, Y + e, e, H - 2 * e);
    pc2(E, E, M, M, X + e, Y + e, W - 2 * e, H - 2 * e);
  }
  // a card: soft shadow, then a rounded box with a gentle top-to-bottom gradient and a faint top highlight
  function card(c, x, y, w, h, o = {}) {
    const r = o.r == null ? 8 : o.r, fill = o.fill || "#16203a"; if (o.shadow !== false) shadow(c, x, y, w, h, r, o);
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, shade(fill, o.lift == null ? 0.1 : o.lift)); g.addColorStop(1, shade(fill, -0.12));
    rr(c, x, y, w, h, r); c.fillStyle = g; c.fill(); if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = o.lw || 1; c.stroke(); c.lineWidth = 1; }
    if (h > 10 && o.gloss !== false) { c.save(); rr(c, x, y, w, h, r); c.clip(); c.fillStyle = "rgba(255,255,255,.07)"; c.fillRect(x, y, w, Math.min(h * 0.45, 14)); c.restore(); }
  }
  // a shaded sphere (a ball or a token), lit from the top left (the kit's K.fx.ball); ground: true adds a soft contact shadow
  function ball(c, x, y, r, col, o = {}) {
    const a = rgbOf(col)[3]; K.fx.stamp(c, K.fx.ball(col, r, { shadow: o.ground ? 0.35 : 0 }), x, y, a);
  }
  // a horizontal gauge: a sunken rounded track, filled to fraction f with a shaded colour bar
  function bar(c, x, y, w, h, f, col, o = {}) {
    card(c, x, y, w, h, { r: h / 2, fill: o.track || "#141b2e", gloss: false, blur: 4, dy: 1, alpha: 0.35 }); const fw = w * Math.max(0, Math.min(1, f));
    if (fw > 0.5) card(c, x, y, Math.max(fw, Math.min(h, w)), h, { r: h / 2, fill: col, shadow: false, lift: 0.18 });
  }
  // a rounded node or token that carries a label: gently domed (lighter at the top) with a soft shadow, flatter than ball() so text on it stays easy to read
  function disc(c, x, y, r, col, o = {}) {
    if (o.shadow !== false) blob(c, x + r * 0.08, y + r * 0.35, r * 1.15, r * 1.05, 0.45);
    const g = c.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, shade(col, 0.2)); g.addColorStop(1, shade(col, -0.22)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill();
    if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = o.lw || 1.5; c.stroke(); c.lineWidth = 1; }
  }
  // a soft elliptical shadow on the ground (one cached blurred disc, stretched)
  function blob(c, x, y, rx, ry, alpha = 0.35) {
    let s = cache.get("blob"); if (!s) { const [o2, g] = off(64, 64), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.6, "rgba(0,0,0,.45)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); s = o2; cache.set("blob", s); }
    const a = c.globalAlpha; c.globalAlpha = a * alpha; c.drawImage(s, x - rx, y - ry, 2 * rx, 2 * ry); c.globalAlpha = a;
  }
  // a picture from inline SVG text: decoded once into an Image, then drawn with drawImage (nothing shows until it has loaded)
  function svg(text) { const im = new Image(); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(text); return im; }
  function pic(c, im, x, y, w, h) { if (im.complete && im.naturalWidth) c.drawImage(im, x, y, w, h); }
  // a picture drawn once by a function draw(g, w, h) on an offscreen canvas, cached under a key (the kit's K.fx.sprite)
  const sprite = (key, w, h, draw) => K.fx.sprite("look|" + key, w, h, draw);
  return { rr, shade, shadow, card, bar, ball, disc, blob, svg, pic, sprite };
})();
/* Drawn organs (appearance only): a heart with its great vessels and a pair of lungs with the trachea and bronchi.
   Each is an inline SVG picture, decoded once, then scaled and drawn with drawImage every frame. */
const ORGANS = {
  heart: LOOK.svg(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="220" viewBox="0 0 100 110"><defs><radialGradient id="h" cx=".38" cy=".38" r=".75"><stop offset="0" stop-color="#ff8a98"/><stop offset=".45" stop-color="#d23a4f"/><stop offset="1" stop-color="#7a1424"/></radialGradient></defs>
    <path d="M30 40 L30 12" stroke="#4d6fc0" stroke-width="8" stroke-linecap="round"/>
    <path d="M44 34 C40 12 54 2 66 7 C76 11 76 21 72 28" fill="none" stroke="#b8323f" stroke-width="10" stroke-linecap="round"/>
    <path d="M58 36 C60 22 50 16 38 18" fill="none" stroke="#5a7fd0" stroke-width="8" stroke-linecap="round"/>
    <path d="M50 102 C20 87 6 62 13 41 C18 25 36 20 50 35 C62 21 83 25 88 42 C94 64 78 88 50 102Z" fill="url(#h)"/>
    <path d="M52 37 C46 56 54 78 50 98 M50 62 C40 66 30 64 22 58 M51 76 C60 78 70 72 78 64" fill="none" stroke="#7a1424" stroke-width="1.6" opacity=".55"/>
    <ellipse cx="34" cy="46" rx="9" ry="6" fill="#fff" opacity=".18"/></svg>`),
  lungs: LOOK.svg(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="220" viewBox="0 0 120 110"><defs><radialGradient id="l" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ffd0d8"/><stop offset=".5" stop-color="#ec8a9e"/><stop offset="1" stop-color="#a8475c"/></radialGradient></defs>
    <path d="M52 28 C30 20 9 48 9 80 C9 100 30 107 48 99 C55 90 55 50 52 28Z" fill="url(#l)"/>
    <path d="M68 28 C90 20 111 48 111 80 C111 100 90 107 72 99 C70 90 77 82 71 75 C66 60 66 44 68 28Z" fill="url(#l)"/>
    <path d="M60 2 L60 38" stroke="#f3c6cf" stroke-width="8" stroke-linecap="round"/><path d="M60 2 L60 38" stroke="#c98d9a" stroke-width="8" stroke-dasharray="1.5 3"/>
    <path d="M60 37 L44 52 L34 66 M44 52 L42 72 M60 37 L76 52 L86 66 M76 52 L78 72" fill="none" stroke="#f6d5dc" stroke-width="3.2" stroke-linecap="round" opacity=".9"/>
    <path d="M34 66 L26 76 M34 66 L32 82 M86 66 L94 76 M86 66 L88 82" fill="none" stroke="#f6d5dc" stroke-width="1.6" stroke-linecap="round" opacity=".7"/></svg>`),
};
// a session: list of [duration (s), intensity 0–1 (fraction of VO₂max), label]
const SESSIONS = {
  steady: { name: "Steady run", seq: [[60, 0, "rest"], [30, -1, "about to start (anticipation)"], [180, 0.35, "warm-up"], [1500, 0.65, "steady run"], [300, 0.25, "active cool-down"], [300, 0, "rest"]] },
  interval: { name: "Interval session", seq: [[60, 0, "rest"], [30, -1, "about to start"], [180, 0.35, "warm-up"], ...[1, 2, 3, 4, 5].flatMap(k => [[60, 0.95, "fast rep " + k], [90, 0.3, "recovery jog"]]), [300, 0.2, "cool-down"]] },
  stop: { name: "Sprint, then stand still", seq: [[60, 0, "rest"], [30, -1, "about to start"], [120, 0.4, "warm-up"], [60, 1, "all-out effort"], [240, 0, "stand still (passive recovery)"]] }
};
const sessionLen = k => SESSIONS[k].seq.reduce((s, q) => s + q[0], 0);
const phaseAt = (k, t) => { let a = 0; for (const q of SESSIONS[k].seq) { if (t < a + q[0]) return q; a += q[0]; } return SESSIONS[k].seq[SESSIONS[k].seq.length - 1]; };
/* The body, simulated second by second. o: trained (bool), age, temp (°C air), drink (bool), anxiety (0–1), betaBlock (bool), pump (skeletal muscle pump works), session. */
function body(o) {
  const tr = o.trained, HRrest = tr ? 52 : 72, HRmax = 220 - o.age, SVrest = tr ? 95 : 70, SVmax = tr ? 160 : 115, VO2max = tr ? 4.0 : 3.0, mass = 70;
  let HR = HRrest, SV = SVrest, VE = 7, CO2 = 0, fast = 0, heat = 0, plasma = 1, chem = 0; const out = [], T = sessionLen(o.session);
  for (let t = 0; t <= T; t++) {
    const ph = phaseAt(o.session, t), x = Math.max(0, ph[1]), antic = ph[1] < 0 ? 1 : 0;
    // demand for oxygen and the CO₂ it makes (lags: CO₂ builds over about 40 s, faster above the threshold)
    const VO2 = 0.3 + x * (VO2max - 0.3); CO2 += ((x > 0.75 ? 1.25 : 1) * x - CO2) / 40; chem += (Math.max(0, CO2 - 0.15) - chem) / 25;
    fast += (x - fast) / 6;                                                                 // proprioceptors respond within seconds
    heat += 0.0006 * x * (1 + Math.max(0, o.temp - 15) / 15) - heat * (o.temp < 25 ? 0.0045 : 0.0021); heat = Math.max(0, heat);   // body heat: made by exercise, lost faster in cool air
    if (!o.drink) plasma = Math.max(0.86, plasma - 0.000015 * x * (1 + Math.max(0, o.temp - 10) / 10)); else plasma = Math.min(1, plasma + 0.00002);
    // the cardiac control centre: sympathetic drive from each receptor, then baroreceptor brake; adrenaline for anticipation
    let drive = 0.12 * (antic || 0) * (0.5 + o.anxiety) + 0.55 * fast + 0.4 * chem + 0.6 * heat;
    if (o.betaBlock) drive *= 0.6;
    // venous return: muscle pump (only while moving), respiratory pump (deep breathing), plasma volume, pooling in the legs when standing still after hard work
    const pumpOn = o.pump && x > 0.05 ? 1 : 0, VR = Math.min(1, (0.55 + 0.35 * pumpOn * Math.min(1, x / 0.4) + 0.1 * Math.min(1, VE / 60)) * plasma);
    const SVtarget = SVrest + (SVmax - SVrest) * Math.min(1, 1.2 * Math.max(x, fast * 0.8)) * VR - (1 - VR) * 25;
    SV += (SVtarget - SV) / 15;
    const HRtarget = Math.min(HRmax, HRrest + (HRmax - HRrest) * Math.min(1, drive) * (1.25 - 0.25 * VR) + (SVtarget < SVrest ? (SVrest - SVtarget) * 0.4 : 0));
    HR += (HRtarget - HR) / (HRtarget > HR ? 8 : 25);                                     // rises fast, falls slowly
    const Q = HR * SV / 1000;                                                               // L/min
    // breathing: respiratory control centre driven by CO₂ (chemoreceptors) and movement (proprioceptors)
    const VEt = 7 + 140 * Math.min(1, 0.35 * fast + 0.75 * CO2) * (tr ? 0.9 : 1); VE += (VEt - VE) / 10; const f = 12 + 38 * Math.min(1, (VE - 7) / 140) ** 0.8, TV = VE / f;
    // the vascular shunt: share of cardiac output to the working muscles
    const muscle = 0.2 + 0.65 * Math.min(1, fast * 1.1), skin = 0.05 + 0.15 * Math.min(1, heat * 3), gutKid = Math.max(0.03, 0.47 - 0.42 * Math.min(1, fast * 1.1)), brain = 0.75 / Q, rest = Math.max(0, 1 - muscle - skin - gutKid - brain);
    const avO2 = VO2 / Q * 1000 / 10;                                                       // ml O₂ per 100 ml blood
    out.push({ t, ph: ph[2], x, HR, SV, Q, VE, f, TV, VO2, avO2, muscle, skin, gutKid, brain, other: rest, chem, fast, heat, plasma, BP: 90 + 25 * x * VR - (1 - VR) * 15 });
  }
  return out;
}
const at = (run, label) => run.filter(q => q.ph === label);
// steady-state heart rate at an intensity (for the batch run): 5 minutes at that intensity
function steadyHR(x, o, r) { const oo = Object.assign({}, o, { session: "custom" }); SESSIONS.custom = { name: "", seq: [[300, x, "x"]] }; const R = body(oo); return R[R.length - 1].HR + 3 * r.gauss(); }

// ---------------- The page ----------------
const DEF = { session: "steady", trained: false, age: 17, temp: 18, drink: true, anxiety: 0.5, betaBlock: false, pump: true };
const P = Object.assign({}, DEF); let run = null, t = 0, speed = 30;
const ui = K.app({
  title: "Heart, Lungs and Blood in Exercise", subject: "Physical Education",
  blurb: "How the cardiac and respiratory control centres respond to exercise: receptors, nerves and adrenaline, venous return, the vascular shunt and cardiovascular drift",
  reset: () => set({ session: P.session }),
  levels: { std: "Standard (GCSE)", adv: "Advanced (A level)", specs: { std: "OCR GCSE (9–1) Physical Education (J587) 1.1 cardiovascular and respiratory systems: heart rate, stroke volume and cardiac output, breathing rate and tidal volume during exercise, redistribution of blood (vascular shunting), the short-term effects of exercise and recovery.", adv: "OCR A level Physical Education (H555) 1.1 cardiovascular system: the cardiac control centre (sympathetic and parasympathetic nervous systems; chemoreceptors, proprioceptors, baroreceptors; adrenaline and the anticipatory rise), Starling's law and venous return mechanisms (skeletal muscle pump, respiratory pump, pocket valves), the vascular shunt, a-vO₂ difference, cardiovascular drift; respiratory system: the respiratory control centre and chemical, mechanical and thermal control of breathing." } },
  missions: [
    { title: "Before the start", q: "Watch heart rate in the 30 seconds before the run begins. Why does it rise before any exercise?", hint: "The anticipatory rise: adrenaline is released as the athlete prepares, acting on the SA node. Raise the anxiety slider: the rise is bigger.", setup() { set({ session: "steady" }); } },
    { title: "Q = SV × HR", q: "Steady run. Read SV, HR and Q at rest and during the run. Which rises more?", hint: "Q rises from about 5 to 15–20 L/min. HR roughly doubles or more; SV rises too, mainly early, as venous return increases (Starling's law), then levels off.", setup() { set({ session: "steady" }); } },
    { title: "Where does the blood go?", q: "Watch the blood distribution bars from rest to the steady run. What happens to the share going to the muscles and to the gut?", hint: "The vascular shunt: arterioles and pre-capillary sphincters to the muscles dilate, those to the gut and kidneys constrict. Muscles get about 20% of Q at rest and 80% in hard exercise (of a much bigger Q).", setup() { set({ session: "steady" }); } },
    { title: "Trained against untrained", q: "Compare a trained and an untrained 17-year-old. Resting HR, HR during the run, SV and recovery?", hint: "Training enlarges the heart (bigger SV), so the same output needs fewer beats: bradycardia at rest (about 50 bpm), lower HR at the same pace, faster recovery.", setup() { set({ session: "steady", trained: true }); } },
    { lvl: "adv", title: "Which receptor?", q: "Interval session. Look at the receptor bars. Which responds first when a rep starts, and which keeps HR high afterwards?", hint: "Proprioceptors respond within seconds of movement; chemoreceptors follow as CO₂ and H⁺ build up and stay active into the recovery. The CCC sends impulses down the sympathetic accelerator nerve to the SA node.", setup() { set({ session: "interval" }); } },
    { lvl: "adv", title: "Standing still after a sprint", q: "Sprint, then stand still. What happens to stroke volume and blood pressure? Now switch off the skeletal muscle pump during the warm-up too.", hint: "Without the muscle pump, blood pools in the legs, venous return falls, SV and blood pressure drop: dizziness. An active cool-down keeps the pump working and clears lactate faster.", setup() { set({ session: "stop" }); } },
    { lvl: "adv", title: "Cardiovascular drift", q: "Steady run at 30 °C with no drinks. What happens to HR and SV during the 25 minutes at constant pace?", hint: "Sweating reduces plasma volume and more blood goes to the skin, so venous return and SV fall; HR drifts upwards to keep Q up. Drinking reduces the drift.", setup() { set({ session: "steady", temp: 30, drink: false }); } }
  ],
  batch: [
    { title: "Heart rate and intensity", question: "What steady heart rate goes with each exercise intensity?", how: "5 minutes at each intensity; untrained 17-year-old; ±3 bpm measurement scatter.", xLabel: "intensity (% of VO₂max)", yLabel: "heart rate (bpm)", xs: [0, 20, 40, 60, 80, 100], reps: 5, fit: true, run: (x, r) => steadyHR(x / 100, DEF, r), note: "Close to a straight line from resting to maximum heart rate: the basis of training zones (Karvonen)." },
    { title: "Trained and untrained hearts", question: "At the same intensity, how does a trained athlete's heart rate compare?", how: "5 minutes at each intensity; trained (bigger SV, resting HR 52) against untrained (resting 72).", xLabel: "intensity (% of VO₂max)", yLabel: "HR untrained − trained (bpm)", xs: [0, 20, 40, 60, 80], reps: 5, run: (x, r) => steadyHR(x / 100, DEF, r) - steadyHR(x / 100, Object.assign({}, DEF, { trained: true }), r), note: "About 20 bpm lower at rest and at moderate work: a bigger stroke volume means fewer beats for the same output." },
    { lvl: "adv", title: "Cardiovascular drift and temperature", question: "How much does heart rate drift upwards over 25 minutes of steady running, with no drinks, at different air temperatures?", how: "Drift = HR at the end of the steady run − HR 3 minutes in; ±2 bpm scatter.", xLabel: "air temperature (°C)", yLabel: "drift (bpm)", xs: [5, 10, 15, 20, 25, 30, 35], reps: 4, yMin: 0, run: (T, r) => { const R = body(Object.assign({}, DEF, { temp: T, drink: false })), s = at(R, "steady run"); return s[s.length - 1].HR - s[180].HR + 2 * r.gauss(); }, note: "The hotter it is, the more sweat, the smaller the plasma volume and the bigger the drift." },
    { lvl: "adv", title: "Anticipatory rise and anxiety", question: "How high does heart rate rise in the 30 s before the start?", how: "HR at the start minus resting HR; ±2 bpm.", xLabel: "anxiety (0–1)", yLabel: "anticipatory rise (bpm)", xs: [0, 0.25, 0.5, 0.75, 1], reps: 5, yMin: 0, run: (a, r) => { const R = body(Object.assign({}, DEF, { anxiety: a })); return R[90].HR - R[55].HR + 2 * r.gauss(); }, note: "Adrenaline released before the start raises HR more in anxious athletes." }
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "J587 1.1", text: "During exercise heart rate, stroke volume and cardiac output rise (Q = SV × HR); breathing rate and tidal volume rise (minute ventilation VE = TV × f)." },
      { lvl: "std", tag: "J587 1.1", text: "Vascular shunting: during exercise more blood goes to the working muscles and less to the digestive system, by vasodilation and vasoconstriction." },
      { lvl: "adv", tag: "H555 1.1", text: "Cardiac control centre (medulla): sympathetic nerve raises HR, parasympathetic (vagus) lowers it. Receptors: proprioceptors (movement), chemoreceptors (CO₂, pH), baroreceptors (blood pressure). Adrenaline: anticipatory rise." },
      { lvl: "adv", tag: "H555 1.1", text: "Starling's law: greater venous return stretches the ventricle more, giving a stronger contraction and bigger SV. Venous return: skeletal muscle pump, respiratory pump, pocket valves, smooth muscle in veins, gravity." },
      { lvl: "adv", tag: "H555 1.1", text: "Vascular shunt mechanism: controlled by the vasomotor centre; pre-capillary sphincters and arterioles dilate to muscles, constrict to organs. a-vO₂ difference rises in exercise as muscles extract more oxygen." },
      { lvl: "adv", tag: "H555 1.1", text: "Cardiovascular drift: in prolonged exercise in the heat, sweating reduces plasma volume, venous return and SV fall, and HR rises to maintain Q. Respiratory control centre: chemoreceptors (CO₂), proprioceptors, thermoreceptors." }
    ],
    questions: [
      { lvl: "std", marks: 2, q: "Explain why less blood goes to the digestive system during exercise.", ans: "<ul><li>Vascular shunting: blood vessels to the working muscles widen (vasodilation) and those to the gut narrow (vasoconstriction) (1)</li><li>so more blood, carrying oxygen and glucose, reaches the muscles that need it (1)</li></ul>" },
      { lvl: "std", marks: 3, q: () => run ? `During the run, SV is ${run[1000].SV.toFixed(0)} ml and HR ${run[1000].HR.toFixed(0)} bpm. Calculate cardiac output in litres per minute.` : "Calculate cardiac output.", ans: () => { if (!run) return ""; const sv = Math.round(run[1000].SV), hr = Math.round(run[1000].HR); return `<ul><li>Q = SV × HR</li><li>= ${sv} × ${hr} = ${sv * hr} ml/min</li><li>= ${(sv * hr / 1000).toFixed(1)} L/min</li></ul>`; } },
      { lvl: "adv", marks: 4, q: "Explain how the cardiac control centre increases heart rate at the start of exercise.", ans: "<ul><li>proprioceptors detect movement; chemoreceptors detect rising CO₂/H⁺</li><li>information goes to the cardiac control centre in the medulla</li><li>impulses via the sympathetic (accelerator) nerve to the SA node</li><li>adrenaline also stimulates the SA node; HR rises</li></ul>" },
      { lvl: "adv", marks: 3, q: "Explain why an active cool-down is better than standing still after hard exercise.", ans: "<ul><li>the skeletal muscle pump keeps venous return up</li><li>prevents blood pooling, so SV and blood pressure stay up (no dizziness)</li><li>keeps oxygen supply high to remove lactate and repay EPOC faster</li></ul>" },
      { lvl: "adv", marks: 3, q: "State Starling's law and explain how the skeletal muscle pump helps raise stroke volume during exercise.", ans: "<ul><li>Starling's law: stroke volume rises with venous return, because a more stretched ventricle contracts more forcefully (1)</li><li>contracting skeletal muscles squeeze the veins between them; pocket valves stop the blood flowing back (1)</li><li>so more blood returns to the heart, the ventricle fills and stretches more, and SV rises (1)</li></ul>" },
    ]
  },
  notes: `<h3>The model (one second at a time)</h3>
<ul><li>Intensity follows the session (fraction of VO₂max). Proprioceptor drive follows intensity within about 6 s; CO₂ builds over about 40 s (faster above 75%), and chemoreceptor drive follows it; heat builds with intensity and air temperature.</li>
<li>Heart rate = resting + (maximum − resting) × sympathetic drive (proprioceptors, chemoreceptors, heat, adrenaline before the start), with more beats when venous return is poor; HR rises with a time constant of 8 s and falls with 25 s. Maximum HR = 220 − age.</li>
<li>Stroke volume rises from resting (70 ml untrained, 95 trained) towards maximum (115 or 160 ml) with intensity, scaled by venous return (muscle pump, respiratory pump, plasma volume). Without the muscle pump, or standing still, venous return drops.</li>
<li>Plasma volume falls with sweating if the athlete does not drink (down to 86%), causing drift. Blood shares: muscles 20% → 85%, gut and kidneys 47% → 5%, skin up with heat, brain 0.75 L/min.</li>
<li>Breathing: VE from 7 L/min towards 140 L/min, driven by CO₂ and movement; f and TV split it.</li></ul>
<h3>Simplifications</h3><ul><li>Numbers are typical, not one person's; real responses vary widely.</li><li>The beta-blocker switch simply cuts sympathetic drive by 40%: they are banned in some sports (shooting, archery) for this reason.</li></ul>`
});

// ---------------- Controls ----------------
const ctl = {}; let g = ui.group("Session");
ctl.session = K.seg(g, { value: "steady", options: Object.entries(SESSIONS).filter(([k]) => k !== "custom").map(([k, x]) => [k, x.name]), on: v => set({ session: v }) });
g = ui.group("Athlete and conditions");
ctl.trained = K.toggle(g, { label: "Trained endurance athlete", value: false, on: v => { P.trained = v; rerun(); } });
ctl.age = K.slider(g, { label: "Age", min: 12, max: 70, step: 1, value: 17, unit: "years", on: v => { P.age = v; rerun(); } });
ctl.anxiety = K.slider(g, { label: "Anxiety before the start", min: 0, max: 1, step: 0.05, value: 0.5, on: v => { P.anxiety = v; rerun(); } });
ctl.temp = K.slider(g, { label: "Air temperature", min: 0, max: 38, step: 1, value: 18, unit: "°C", on: v => { P.temp = v; rerun(); } });
ctl.drink = K.toggle(g, { label: "Drinks during the session", value: true, on: v => { P.drink = v; rerun(); } });
ctl.pump = K.toggle(g, { label: "Skeletal muscle pump working", value: true, on: v => { P.pump = v; rerun(); } });
ctl.betaBlock = K.toggle(g, { label: "Beta-blocker (cuts sympathetic drive)", value: false, on: v => { P.betaBlock = v; rerun(); } });
ctl.speed = K.slider(g, { label: "Speed", min: 5, max: 120, step: 5, value: 30, fmt: v => v + "× real time", on: v => speed = v });
ui.headerSpeed(ctl.speed);   // playback speed lives in the header, beside Pause and Reset
K.btn(K.row(g), "↺ Start again", () => t = 0, "primary");
const read = K.readout(ui.group("Now"), [["ph", "phase"], ["hr", "heart rate"], ["sv", "stroke volume"], ["q", "cardiac output"], ["ve", "breathing VE = TV × f"], ["av", "a-vO₂ difference"]]);
function sync() { ctl.session.set(P.session); for (const k of ["age", "anxiety", "temp"]) ctl[k].set(P[k]); for (const k of ["trained", "drink", "pump", "betaBlock"]) ctl[k].set(P[k]); const adv = ui.level === "adv"; ctl.betaBlock.el.style.display = adv ? "" : "none"; ctl.pump.el.style.display = adv ? "" : "none"; }
function set(o) { Object.assign(P, DEF, o); sync(); rerun(); }
function rerun() { run = body(P); t = 0; }

// ---------------- Drawing ----------------
/* ---- Sharp text on the stage (K.labels) ----
   Words written on the stage canvas with fillText are only a picture of text: they go soft when the page is zoomed
   or shown on a projector, and they can end up under the heads-up box or the question. sharpText(cv) sends this one
   canvas's fillText to K.labels instead, which shows the same words as real web text over the canvas, in the same
   place, colour, font and alignment. Rotated words and words filled with a gradient stay painted on the canvas.
   The labels are put in batches: the first word of a frame starts a batch and it is finished as soon as that frame's
   drawing is done, so words no longer drawn fade away. Labels are only a picture: nothing the model calculates reads them. */
function sharpText(cv) {
  const lab = K.labels(cv), c = cv.ctx, paint = c.fillText;
  const BASE = { top: "top", hanging: "top", middle: "middle", alphabetic: "alphabetic", ideographic: "bottom", bottom: "bottom" };
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  // dark words (on a pale panel) get a soft pale halo instead of the labels' usual dark one
  const dark = col => { const v = col[0] === "#" ? [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16)) : (col.match(/[\d.]+/g) || [255, 255, 255]).map(Number); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] < 110; };
  let open = false;
  c.fillText = function (s, x, y, maxW) {
    const m = this.getTransform(), col = this.fillStyle;
    if (m.b || m.c || typeof col !== "string") return paint.call(this, s, x, y, maxW);
    if (!open) { open = true; lab.begin(); queueMicrotask(() => { open = false; lab.end(); }); }
    const px = (m.a * x + m.e) / cv.dpr, py = (m.d * y + m.f) / cv.dpr;
    if (px < -80 || py < -40 || px > cv.w + 80 || py > cv.h + 40) return;   // off the canvas: nothing to show
    const k = m.a / cv.dpr, a = this.globalAlpha, font = Math.abs(k - 1) < 1e-6 ? this.font : this.font.replace(/([\d.]+)px/, (_, v) => (v * k).toFixed(1) + "px");
    const el = lab.put(px, py, esc(s), { font, color: a < 0.999 ? `color-mix(in srgb, ${col} ${Math.round(a * 100)}%, transparent)` : col, align: this.textAlign, base: BASE[this.textBaseline] || "alphabetic" });
    const ca = col.startsWith("rgba") ? +col.slice(col.lastIndexOf(",") + 1, -1) : 1;
    const ts = a * ca < 0.7 ? "none" : dark(col) ? "0 0 3px rgba(255,255,255,.85)" : "";   // faded words get no halo if (el._ts !== ts) { el.style.textShadow = ts; el._ts = ts; }
    if (!el._pre) { el.style.whiteSpace = "pre"; el._pre = true; }   // keep runs of spaces, as fillText did
  };
  return lab;
}
const cv = ui.canvas(() => { });
sharpText(cv);   // the words drawn on the stage become sharp web-text labels (see sharpText above)
const chA = K.chart(ui.dock, {}), chB = K.chart(ui.dock, {});
const TX = (c, s, x, y, col = "#aab6cc", al = "left", f = "12px") => { c.fillStyle = col; c.font = f + " Segoe UI,sans-serif"; c.textAlign = al; c.fillText(s, x, y); };
function draw() {
  const c = cv.ctx, w = cv.w, h = cv.h, adv = ui.level === "adv"; c.fillStyle = "#0b1020"; c.fillRect(0, 0, w, h); if (!run) return;
  const k = Math.min(run.length - 1, Math.floor(t)), s = run[k], beat = (t * s.HR / 60 / speed * speed) % 1;
  TX(c, `${SESSIONS[P.session].name}: ${s.ph}`, 24, 32, "#eef2f8", "left", "600 15px"); TX(c, `${Math.floor(s.t / 60)} min ${(s.t % 60).toFixed(0).padStart(2, "0")} s · intensity ${(100 * s.x).toFixed(0)}% of VO₂max`, 24, 52, "#aab6cc", "left", "12px");
  // the control centre and its inputs
  const bx = 30, by = 80; LOOK.card(c, bx, by, 200, 54, { r: 10, fill: "#1f2a45", stroke: "#33415f" }); TX(c, "Cardiac control centre", bx + 100, by + 22, "#eef2f8", "center", "600 12.5px"); TX(c, "(medulla oblongata)", bx + 100, by + 40, "#8fa0bf", "center", "11px");
  const inputs = [["Proprioceptors (movement)", s.fast, "#5ad1ff"], ["Chemoreceptors (CO₂, H⁺)", Math.min(1, s.chem * 2), "#7ee787"], ["Thermoreceptors (heat)", Math.min(1, s.heat * 3), "#ffb454"], ["Adrenaline (anticipation)", s.ph.includes("about to start") ? 0.3 + 0.7 * P.anxiety : 0, "#ff6b81"]];
  inputs.forEach(([n, v, col], i) => { const y = by + 76 + i * 30; LOOK.bar(c, bx, y, 200, 12, v, col); TX(c, n, bx, y - 3, adv ? "#cfd8ea" : "#8fa0bf", "left", "11px"); });
  TX(c, adv ? "→ sympathetic (accelerator) nerve to the SA node" : "→ nerves to the heart", bx, by + 210, "#ffd166", "left", "11.5px");
  // the heart, beating, with SV shown as its size
  const hx = w * 0.42, hy = 150, size = 30 + 0.25 * s.SV, pulse = 1 + 0.12 * Math.max(0, Math.sin(beat * 6.283)); const R = size * pulse * 0.85; LOOK.blob(c, hx, hy + R * 1.3, R, R * 0.2, 0.4); LOOK.pic(c, ORGANS.heart, hx - R * 1.3, hy - R * 1.45, R * 2.6, R * 2.86);   /* the heart beats, and its size shows stroke volume */
  TX(c, `${s.HR.toFixed(0)} bpm`, hx, hy + 6, "#fff", "center", "600 16px"); TX(c, `SV ${s.SV.toFixed(0)} ml · Q ${s.Q.toFixed(1)} L/min`, hx, hy + size + 26, "#cfd8ea", "center", "12.5px");
  // lungs
  const lx = w * 0.42, ly = 330, br = 1 + 0.25 * Math.sin(t * s.f / 60 * 6.283 / speed * speed); const LW = 52 * br * (0.6 + s.TV / 3); LOOK.pic(c, ORGANS.lungs, lx - LW * 1.1, ly - 50, LW * 2.2, 96);   /* the lungs widen with each breath; depth shows tidal volume */
  TX(c, `VE ${s.VE.toFixed(0)} L/min = ${s.TV.toFixed(2)} L × ${s.f.toFixed(0)} breaths`, lx, ly + 62, "#cfd8ea", "center", "12px");
  // blood distribution (the vascular shunt)
  const dx = w * 0.66, dw = w - dx - 24; TX(c, "Where the blood goes (share of Q)", dx, 90, "#eef2f8", "left", "600 12.5px");
  [["Working muscles", s.muscle, "#ff6b81"], ["Gut and kidneys", s.gutKid, "#ffb454"], ["Skin", s.skin, "#ffd166"], ["Brain", s.brain, "#c4a1ff"], ["Heart and other", s.other, "#8fa0bf"]].forEach(([n, v, col], i) => { const y = 108 + i * 40; LOOK.bar(c, dx, y + 10, dw, 14, v, col); TX(c, `${n}: ${(100 * v).toFixed(0)}% (${(v * s.Q).toFixed(1)} L/min)`, dx, y + 6, "#cfd8ea", "left", "11.5px"); });
  if (adv) { TX(c, `muscle pump helping venous return: ${P.pump && s.x > 0.05 ? "yes" : "no"}`, dx, 320, "#aab6cc", "left", "11.5px"); TX(c, `plasma volume ${(100 * s.plasma).toFixed(0)}%`, dx, 338, "#aab6cc", "left", "11.5px"); }
  ui.hud("");
}
function charts() { if (!run) return; const k = Math.min(run.length - 1, Math.floor(t)), S = run.slice(0, k + 1).filter((q, i) => i % 5 === 0), T = run.length / 60, s = run[k];
  chA.opts.title = "Heart rate, stroke volume and output"; chA.opts.xLabel = "minutes"; chA.opts.yLabel = "bpm / ml / L·min⁻¹ ×10"; chA.draw([{ pts: S.map(q => [q.t / 60, q.HR]), color: "#ff6b81", label: "HR (bpm)" }, { pts: S.map(q => [q.t / 60, q.SV]), color: "#5ad1ff", label: "SV (ml)" }, { pts: S.map(q => [q.t / 60, 10 * q.Q]), color: "#ffd166", label: "Q × 10 (L/min)" }], { xMin: 0, xMax: T, yMin: 0, yMax: 220 });
  chB.opts.title = "Breathing and blood to muscles"; chB.opts.xLabel = "minutes"; chB.opts.yLabel = "L/min or %"; chB.draw([{ pts: S.map(q => [q.t / 60, q.VE]), color: "#7ee787", label: "VE (L/min)" }, { pts: S.map(q => [q.t / 60, 100 * q.muscle]), color: "#ff6b81", label: "% of Q to muscles" }, { pts: S.map(q => [q.t / 60, q.BP]), color: "#c4a1ff", dash: [4, 3], label: "mean blood pressure" }], { xMin: 0, xMax: T, yMin: 0 });
  read.set("ph", s.ph); read.set("hr", s.HR.toFixed(0) + " bpm"); read.set("sv", s.SV.toFixed(0) + " ml"); read.set("q", s.Q.toFixed(1) + " L/min"); read.set("ve", `${s.VE.toFixed(0)} L/min`); read.set("av", ui.level === "adv" ? s.avO2.toFixed(1) + " ml per 100 ml" : "A level");
}
let frame = 0;
ui.onLevel = () => sync();
ui.run(dt => { if (dt > 0 && run) t = Math.min(run.length - 1, t + dt * speed); }, () => { draw(); if (frame++ % 5 === 0) charts(); });
set({});
ui.tip("One session, second by second. Watch the receptors, the heart, the lungs and where the blood goes.", 7000);
