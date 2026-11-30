/* =====================================================================
   STRINGS: PLUCK, BOW, STRIKE
   A string fixed at both ends can only vibrate in STANDING WAVES that fit
   a whole number of half-wavelengths into its length L:
        λₙ = 2L ÷ n        fₙ = n f₁        f₁ = (1 ÷ 2L) √(T ÷ μ)
   (T: tension, μ: mass per metre). Shorter, tighter or lighter strings
   sound higher. All the harmonics sound at once; WHERE you pluck decides
   how much of each: plucking at the middle cannot excite the even
   harmonics (they have a node there), so the sound is hollower; plucking
   near the bridge gives many harmonics and a bright, twangy sound.
   Frets shorten the string: each fret raises the pitch a semitone, so
   it multiplies the length by 2^(−1/12) ≈ 0.944.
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
const whole = f => v => Math.abs(v - Math.round(v)) < 0.01 ? f(v) : "";
const f1 = (L, T, mu) => Math.sqrt(T / mu) / (2 * L);                          // fundamental frequency (Hz); μ in kg/m
// how strongly each mode n is excited by playing at a fraction p of the length
//   pluck (a triangle shape, released from rest): 2 sin(nπp) ÷ (n²π² p(1−p))
//   strike (a hammer gives a velocity at one point): sin(nπp) ÷ n
//   bow (sustained Helmholtz motion): ≈ 1/n for every n, missing the modes with a node at the bow
function modeAmp(n, p, method) { const s = Math.sin(n * Math.PI * p); if (method === "pluck") return 2 * s / (n * n * Math.PI * Math.PI * p * (1 - p)) * (Math.PI * Math.PI * p * (1 - p) / 2 / Math.max(1e-9, Math.abs(Math.sin(Math.PI * p)))); if (method === "strike") return s / n; return Math.sign(s) * (Math.abs(s) > 0.02 ? 1 : 0) / n; }
// a stiff string (piano, thick strings) is not quite harmonic: fₙ = n f₁ √(1 + B n²)
const fn = (n, F1, B) => n * F1 * Math.sqrt(1 + B * n * n);
// higher modes die away faster (air drag, internal friction); a bowed string is kept going
const tau = (n, method, dur) => method === "bow" ? 1e9 : dur / (0.8 + 0.35 * (n - 1));
const PRESETS = { guitarE: { name: "guitar low E (E2)", L: 0.648, T: 72, mu: 6.3 }, guitarHighE: { name: "guitar high E (E4)", L: 0.648, T: 72, mu: 0.39 }, violinA: { name: "violin A (A4)", L: 0.328, T: 50, mu: 0.6 }, bassE: { name: "bass guitar E (E1)", L: 0.864, T: 100, mu: 19.7 }, sono: { name: "school sonometer", L: 0.6, T: 40, mu: 1.0 } };

// ---------------- Sound (Web Audio) ----------------
const SND = { ctx: null, nodes: [] };
async function audioOn() { SND.ctx = SND.ctx || new (window.AudioContext || window.webkitAudioContext)(); await SND.ctx.resume(); return SND.ctx; }
function stopSound() { for (const n of SND.nodes) { try { n.stop(); } catch (e) { } } SND.nodes = []; }
// partials [frequency, amplitude, decay time]; a quick attack, then each partial dies away at its own rate (or is sustained)
function playPartials(parts, vol, dur) {
  const ctx = SND.ctx, t = ctx.currentTime + 0.03, norm = Math.max(1, parts.reduce((s, p) => s + Math.abs(p[1]), 0));
  for (const [f, a, tc] of parts) { if (!a || f >= ctx.sampleRate / 2 || f < 15) continue; const o = ctx.createOscillator(), g = ctx.createGain(), L = vol * a / norm; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(L, t + 0.008); if (tc < 1e6) g.gain.setTargetAtTime(0, t + 0.008, tc / 3); else g.gain.setValueAtTime(L, t + dur - 0.1); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.05); SND.nodes.push(o); }
}

// ---------------- The page ----------------
const P = { L: 0.648, T: 72, mu: 6.3, pos: 0.2, method: "pluck", fret: 0, B: 0, dur: 3, vol: 0.5, preset: "guitarE" };
let T0 = 0, strum = 0, rnd = K.rng(Date.now() % 9973 + 43);
const ui = K.app({
  title: "Strings: Pluck, Bow, Strike", subject: "Music",
  blurb: "Standing waves on a string: length, tension, mass and frets set the pitch; where and how you play sets the harmonics",
  reset: () => set({}),
  levels: { std: "Standard (GCSE)", adv: "Advanced (A level)", specs: { std: "GCSE Music (string instruments and techniques: pizzicato, arco, how pitch is changed; timbre) and GCSE Physics (waves: frequency and wavelength; higher frequency for shorter, tighter strings).", adv: "A level Physics (WJEC Eduqas and others: stationary waves on strings, nodes and antinodes, f = (1/2L)√(T/μ), the practical with a sonometer or vibration generator) and A level Music (the harmonic series). Inharmonicity is beyond the spec." } },
  missions: [
    { title: "Shorter string, higher note", q: "Halve the length of the string. Predict the new frequency, then play it.", hint: "Twice the frequency: an octave higher. f₁ = (1/2L)√(T/μ), so f ∝ 1/L. That is how a guitarist's finger, or a fret, changes the note.", setup() { set({ L: 0.648 }); } },
    { title: "Tighter string", q: "Double the tension. Does the frequency double too?", hint: "No: f ∝ √T, so doubling the tension raises the frequency by √2 (about 41%: half an octave, a tritone, a little less than a fifth). Turning a tuning peg changes the tension.", setup() { set({}); } },
    { title: "Thick strings sound low", q: "Compare the guitar's high E and low E strings. They have the same length and similar tension. What is different?", hint: "The low E is about 16 times heavier per metre, so it is √16 = 4 times lower: two octaves (E2 = 82 Hz against E4 = 330 Hz).", setup() { set({ preset: "guitarHighE" }); } },
    { title: "Where you pluck", q: "Pluck at the middle, then near the bridge (5%). Compare the spectrum and the sound.", hint: "At the middle the even harmonics are missing (they have a node there): a soft, hollow sound. Near the bridge many harmonics are strong: bright and twangy. Guitarists use this (sul ponticello, sul tasto).", setup() { set({ pos: 0.5 }); } },
    { title: "Pluck, strike or bow", q: "Play the same string by plucking, striking and bowing. How does the sound change over time?", hint: "Plucked and struck notes die away (the high harmonics fastest, so the sound gets mellower); a bowed note keeps going because the bow keeps feeding energy in. Striking gives stronger high harmonics than plucking.", setup() { set({ method: "bow", pos: 0.12 }); } },
    { title: "Frets", q: "Play fret 12. What has happened to the string length and the note?", hint: "Fret 12 halves the vibrating length: an octave up. Each fret shortens the string by a factor of 2^(−1/12) ≈ 0.944: one semitone.", setup() { set({ fret: 12 }); } },
    { lvl: "adv", title: "Stationary wave formula", q: "Use f₁ = (1/2L)√(T/μ) to check the guitar low E: L = 0.648 m, T = 72 N, μ = 6.3 g/m.", hint: "v = √(T/μ) = √(72 ÷ 0.0063) = 107 m/s; λ = 2L = 1.296 m; f = v/λ = 82.5 Hz: E2.", setup() { set({ preset: "guitarE" }); } },
    { lvl: "adv", title: "Stiff strings", q: "Add stiffness (inharmonicity B = 0.0004, as on a piano's bass strings). Are the overtones still exact multiples of f₁?", hint: "No: fₙ = nf₁√(1 + Bn²), so the high partials are sharp. Piano tuners 'stretch' the octaves to match. An ideal flexible string has B = 0.", setup() { set({ B: 0.0004, method: "strike", pos: 0.12 }); } }
  ],
  batch: [
    { title: "Sonometer: frequency and length", question: "How does the frequency depend on the vibrating length?", how: "Sonometer: T = 40 N, μ = 1.0 g/m; length measured to ±2 mm; frequency from a signal generator at resonance (±1%). Plotted against 1/L.", xLabel: "1 ÷ length (m⁻¹)", yLabel: "frequency (Hz)", xs: [1.25, 1.67, 2, 2.5, 3.33, 4, 5], reps: 5, yMin: 0, fit: true, theory: x => f1(1 / x, 40, 0.001), theoryLabel: "(1/2L)√(T/μ)", run: (x, r) => f1(1 / x + 0.002 * r.gauss(), 40, 0.001) * (1 + 0.01 * r.gauss()), note: "A straight line through the origin: f ∝ 1/L, with gradient √(T/μ)/2 = 100 m/s here." },
    { title: "Frequency and tension", question: "How does the frequency depend on the tension?", how: "L = 0.6 m, μ = 1.0 g/m; tension from hanging masses (±1%).", xLabel: "√(tension / N)", yLabel: "frequency (Hz)", xs: [2, 3, 4, 5, 6, 7], reps: 5, yMin: 0, fit: true, theory: x => f1(0.6, x * x, 0.001), theoryLabel: "∝ √T", run: (x, r) => f1(0.6, x * x * (1 + 0.01 * r.gauss()), 0.001) * (1 + 0.01 * r.gauss()), note: "f ∝ √T: a straight line against √T. Four times the tension doubles the frequency." },
    { title: "Where you pluck: the 3rd harmonic", question: "How strong is the 3rd harmonic for different plucking positions?", how: "Ideal plucked string; amplitude of harmonic 3 relative to the fundamental.", xLabel: "plucking position (fraction of the length)", yLabel: "3rd harmonic ÷ fundamental", xs: [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.333, 0.4, 0.5], reps: 1, yMin: 0, theory: p => Math.abs(Math.sin(3 * Math.PI * p) / (9 * Math.sin(Math.PI * p))), theoryLabel: "|sin 3πp ÷ 9 sin πp|", run: p => Math.abs(modeAmp(3, p, "pluck") / modeAmp(1, p, "pluck")), note: "It vanishes when you pluck at 1/3 of the length (a node of the 3rd harmonic) and is strongest near the end." },
    { title: "Frets and semitones", question: "What frequency ratio does each fret give?", how: "Fret k leaves a length L × 2^(−k/12); f ÷ f(open string).", xLabel: "fret number", yLabel: "frequency ÷ open string", xs: [0, 1, 2, 3, 4, 5, 7, 9, 12], reps: 1, yMin: 0, theory: k => 2 ** (k / 12), theoryLabel: "2^(k/12)", run: k => f1(0.648 * 2 ** (-k / 12), 72, 0.0063) / f1(0.648, 72, 0.0063), note: "Equal steps in pitch are equal RATIOS in frequency: fret 12 doubles the frequency (an octave), fret 7 multiplies it by 1.498 (a fifth)." },
    { title: "Measuring μ with a sonometer", question: "If students find μ from the gradient of f against 1/L, how close do they get to the true 1.0 g/m?", how: "Five lengths (0.2–0.8 m), errors as above; μ = T ÷ (2 × gradient)².", yLabel: "μ found (g/m)", reps: 200, bins: 20, theory: 1.0, theoryLabel: "true", run: (x, r) => { const pts = [0.2, 0.35, 0.5, 0.65, 0.8].map(L => [1 / (L + 0.002 * r.gauss()), f1(L, 40, 0.001) * (1 + 0.01 * r.gauss())]); let sxy = 0, sxx = 0; for (const [a, b] of pts) { sxy += a * b; sxx += a * a; } const gr = sxy / sxx; return 40 / (2 * gr) ** 2 * 1000; }, note: "Within about 2%: a graph uses all the readings, so it beats any single measurement." },
    { title: "Stiff strings are sharp (A level)", question: "How far above n × f₁ is each partial of a stiff string?", how: "Inharmonicity B = 0.0004 (like a piano's bass); deviation in cents (100 cents = 1 semitone).", xLabel: "partial number n", yLabel: "sharpness (cents)", xs: [1, 2, 4, 6, 8, 10, 12, 16], reps: 1, yMin: 0, theory: n => 1200 * Math.log2(Math.sqrt(1 + 0.0004 * n * n) / Math.sqrt(1.0004)), theoryLabel: "1200 log₂(√(1 + Bn²)/√(1 + B))", run: n => 1200 * Math.log2(fn(n, 1, 0.0004) / (n * fn(1, 1, 0.0004))), note: "High partials are many cents sharp: the reason pianos are tuned with stretched octaves." }
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "GCSE Music", text: "String players change pitch by shortening the string (fingers, frets), changing the tension (tuning pegs) or choosing a thicker or thinner string. Techniques: arco (bowed), pizzicato (plucked), col legno, harmonics, sul ponticello (near the bridge: bright)." },
      { lvl: "std", tag: "GCSE Physics", text: "A shorter, tighter or lighter string vibrates at a higher frequency, giving a higher pitch." },
      { lvl: "adv", tag: "A level", text: "Stationary waves on a string fixed at both ends: nodes at the ends, λₙ = 2L/n, fₙ = nv/2L, with wave speed v = √(T/μ)." },
      { lvl: "adv", tag: "A level", text: "A stationary wave forms from two progressive waves travelling in opposite directions; nodes are half a wavelength apart; points between adjacent nodes vibrate in phase." },
      { lvl: "adv", tag: "A level", text: "Plucking at a point excites only the modes that do not have a node there; the n-th harmonic is missing when the string is plucked at 1/n of its length." }
    ],
    questions: [
      { lvl: "std", marks: 2, q: "Give two ways a violinist can make a string play a higher note.", ans: "<ul><li>shorten the vibrating length (press the string down with a finger)</li><li>tighten the string with the peg (more tension), or play on a thinner, lighter string</li></ul>" },
      { lvl: "std", marks: 2, q: "What is the difference between arco and pizzicato?", ans: "<ul><li>arco: the string is bowed, so the note can be sustained</li><li>pizzicato: the string is plucked, so the note is short and dies away</li></ul>" },
      { lvl: "std", marks: 2, q: "A guitar string plays 110 Hz. The guitarist presses it at the 12th fret, halving the vibrating length. What frequency is played now?", ans: "<ul><li>f ∝ 1/L, so halving L doubles f</li><li>220 Hz (an octave higher)</li></ul>" },
      { lvl: "adv", marks: 3, q: "A string fixed at both ends vibrates in its 3rd harmonic. How many nodes and antinodes are there (counting the ends), and what is the wavelength in terms of the length L?", ans: "<ul><li>4 nodes (including the two ends)</li><li>3 antinodes</li><li>three half-wavelengths fit: λ = 2L ÷ 3</li></ul>" },
      { lvl: "adv", marks: 3, q: "The tension in a string is raised from 60 N to 135 N. Its fundamental was 200 Hz. Calculate the new fundamental.", ans: "<ul><li>f ∝ √T (length and μ unchanged)</li><li>√(135 ÷ 60) = √2.25 = 1.5</li><li>new f = 1.5 × 200 = 300 Hz</li></ul>" },
      { lvl: "adv", marks: 2, q: "Explain how a stationary wave forms on a plucked string.", ans: "<ul><li>waves travel along the string and reflect at the fixed ends</li><li>the waves travelling in opposite directions superpose; at the resonant frequencies this gives fixed nodes and antinodes</li></ul>" },
      { lvl: "adv", marks: 3, q: () => `A string of length ${P.L.toFixed(3)} m and mass per unit length ${P.mu} g/m is under a tension of ${P.T} N. Calculate the frequency of its fundamental.`, ans: () => `<ul><li>v = √(T/μ) = √(${P.T} ÷ ${(P.mu / 1000).toFixed(4)}) = ${Math.sqrt(P.T / (P.mu / 1000)).toFixed(1)} m/s</li><li>λ = 2L = ${(2 * P.L).toFixed(3)} m</li><li>f = v/λ = ${f1(P.L, P.T, P.mu / 1000).toFixed(1)} Hz</li></ul>` },
      { lvl: "adv", marks: 3, q: "Explain why a string plucked at its midpoint produces no second harmonic.", ans: "<ul><li>the second harmonic has a node at the midpoint</li><li>plucking at the midpoint displaces the string most there</li><li>so the shape cannot contain the second harmonic (or any even harmonic)</li></ul>" }
    ]
  },
  notes: `<h3>The model</h3>
<ul><li>An ideal flexible string fixed at both ends: f₁ = √(T/μ)/(2L); partials at nf₁ (a stiff string: nf₁√(1 + Bn²)). Frets shorten the vibrating length to L × 2^(−k/12).</li>
<li>Excitation at a fraction p of the length: a pluck (triangle, from rest) gives mode n an amplitude ∝ sin(nπp)/n²; a strike (an initial velocity) ∝ sin(nπp)/n; a bow (Helmholtz motion) ≈ 1/n for every mode except those with a node at the bow.</li>
<li>Damping: plucked and struck partials die away, mode n with a time ∝ 1/(0.8 + 0.35(n − 1)), so the high partials go first; a bowed note is sustained.</li>
<li>The picture shows the string's shape (the sum of the first 24 modes), slowed down and exaggerated; the sound plays at the real frequencies.</li></ul>
<h3>Left out</h3>
<ul><li>The instrument body (which radiates the sound and colours it), the bow's stick–slip friction, string vibrations in two planes, and the real spectra of instruments.</li></ul>
<p>The earlier version of this simulation is kept in <a href="original/strings.html">original/strings.html</a>.</p>`
});

// ---------------- Controls ----------------
const ctl = {};
let g = ui.group("String");
ctl.preset = K.seg(g, { value: "guitarE", options: Object.entries(PRESETS).map(([k, v]) => [k, v.name]), on: v => set({ preset: v }) });
ctl.L = K.slider(g, { label: "Length (open string)", min: 0.1, max: 1.2, step: 0.001, value: 0.648, unit: "m", on: v => P.L = v });
ctl.T = K.slider(g, { label: "Tension", min: 5, max: 200, step: 0.5, value: 72, unit: "N", on: v => P.T = v });
ctl.mu = K.slider(g, { label: "Mass per metre μ", min: 0.2, max: 25, step: 0.05, value: 6.3, unit: "g/m", on: v => P.mu = v });
ctl.fret = K.slider(g, { label: "Fret", min: 0, max: 19, step: 1, value: 0, fmt: v => v ? "fret " + v : "open string", on: v => P.fret = v });
ctl.B = K.slider(g, { label: "Stiffness (inharmonicity B, A level)", min: 0, max: 0.002, step: 0.0001, value: 0, fmt: v => v ? v.toFixed(4) : "ideal (0)", on: v => P.B = v });
g = ui.group("Playing");
ctl.method = K.seg(g, { value: "pluck", options: [["pluck", "pluck (pizzicato)"], ["strike", "strike (piano hammer)"], ["bow", "bow (arco)"]], on: v => P.method = v });
ctl.pos = K.slider(g, { label: "Playing position (from the bridge)", min: 0.02, max: 0.5, step: 0.01, value: 0.2, fmt: v => (v * 100).toFixed(0) + "% of the length", on: v => P.pos = v });
ctl.dur = K.slider(g, { label: "Note length", min: 0.5, max: 6, step: 0.5, value: 3, unit: "s", on: v => P.dur = v });
let rr = K.row(g); K.btn(rr, "▶ Play", () => play(), "primary"); K.btn(rr, "■ Stop", () => stopSound());
ctl.vol = K.slider(g, { label: "Listening volume", min: 0, max: 1, step: 0.05, value: 0.5, fmt: v => (v * 100).toFixed(0) + "%", on: v => P.vol = v });
const read = K.readout(ui.group("Readings"), [["f", "fundamental f₁"], ["note", "nearest note"], ["v", "wave speed √(T/μ)"], ["Lv", "vibrating length"], ["lam", "λ₁ = 2L"]]);
const Lnow = () => P.L * 2 ** (-P.fret / 12), F1 = () => f1(Lnow(), P.T, P.mu / 1000);
const NAMES = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
const noteOf = f => { const m = 69 + 12 * Math.log2(f / 440), r = Math.round(m); return `${NAMES[(r % 12 + 12) % 12]}${Math.floor(r / 12) - 1} (${(100 * (m - r)) >= 0 ? "+" : ""}${(100 * (m - r)).toFixed(0)} cents)`; };
function set(o) { const pr = PRESETS[o.preset || P.preset || "guitarE"]; Object.assign(P, { L: pr.L, T: pr.T, mu: pr.mu, pos: 0.2, method: "pluck", fret: 0, B: 0, dur: 3, preset: o.preset || "guitarE" }, o); for (const k of ["L", "T", "mu", "fret", "B", "pos", "dur"]) ctl[k].set(P[k]); ctl.method.set(P.method); ctl.preset.set(P.preset); strum = 0; }
async function play() { try { await audioOn(); stopSound(); const parts = []; for (let n = 1; n <= 24; n++) parts.push([fn(n, F1(), P.B), modeAmp(n, P.pos, P.method), tau(n, P.method, P.dur)]); playPartials(parts, P.vol, P.dur); strum = 0; } catch (e) { ui.tip("Sound could not start: " + e.message, 4000); } }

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
/* The guitar neck: a rosewood fingerboard with metal frets (placed at 2^(−k/12) of the length, as on a real
   instrument) and pearl inlay dots, drawn once for each width and then copied */
function neck(W, x0, x1) { return LOOK.sprite(`neck${Math.round(W)}`, W, 96, g => { const ox = x0 - 10;
  LOOK.shadow(g, 0, 10, W, 60, 4, { blur: 8, dy: 5 }); const wg = g.createLinearGradient(0, 10, 0, 70); wg.addColorStop(0, "#5a3e24"); wg.addColorStop(0.5, "#3a2715"); wg.addColorStop(1, "#24170c"); g.fillStyle = wg; g.fillRect(0, 10, W, 60);
  g.strokeStyle = "rgba(0,0,0,.18)"; for (let y = 14; y < 70; y += 5) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + 2, W * 0.6, y - 2, W, y + 1); g.stroke(); }   /* wood grain */
  for (let k = 1; k <= 19; k++) { const x = x0 + (x1 - x0) * 2 ** (-k / 12) - ox, fg = g.createLinearGradient(x - 2, 0, x + 2, 0); fg.addColorStop(0, "#8a857a"); fg.addColorStop(0.5, "#f2eee4"); fg.addColorStop(1, "#7a756a"); g.fillStyle = fg; g.fillRect(x - 1.8, 10, 3.6, 60);
    if ([3, 5, 7, 9, 12, 15, 17].includes(k)) { const mx = (x + x0 + (x1 - x0) * 2 ** (-(k - 1) / 12) - ox) / 2; LOOK.ball(g, mx, 84, 3.5, "#efe6d6"); } }
}); }
function draw() {
  const c = cv.ctx, w = cv.w, h = cv.h; c.fillStyle = "#0b1020"; c.fillRect(0, 0, w, h);
  const x0 = 60, x1 = w - 60, cy = h * 0.4, Lf = Lnow() / P.L, xe = x0 + (x1 - x0) * Lf, A = 60;
  // neck with frets, bridge and nut
  c.drawImage(neck(x1 - x0 + 20, x0, x1), x0 - 10, cy - 40, x1 - x0 + 20, 96);   /* the fingerboard, frets and inlays: drawn once for each width */
  LOOK.card(c, x0 - 7, cy - 35, 8, 70, { r: 3, fill: "#f4f1e8", blur: 6, dy: 3 }); LOOK.card(c, x1, cy - 35, 8, 70, { r: 3, fill: "#f4f1e8", blur: 6, dy: 3 });   /* bone bridge and nut */ TX(c, "bridge", x0, cy + 54, "#aab6cc", "center", "11px"); TX(c, "nut", x1, cy + 54, "#aab6cc", "center", "11px");
  if (P.fret) { LOOK.ball(c, xe + 6, cy, 8, "#ffd166", { ground: true }); }
  // the string's shape: sum of the first 24 modes with their decays (slowed down)
  const ts = strum * 0.15, Fv = F1(); c.strokeStyle = "#e8e0d0"; c.lineWidth = 2.4; c.beginPath();
  for (let i = 0; i <= 200; i++) { const u = i / 200; let y = 0; for (let n = 1; n <= 24; n++) { const a = modeAmp(n, P.pos, P.method); if (!a) continue; const env = Math.exp(-strum / tau(n, P.method, P.dur)); y += a * env * Math.sin(n * Math.PI * u) * (P.method === "strike" ? Math.sin(2 * Math.PI * fn(n, 1, P.B) * ts) : Math.cos(2 * Math.PI * fn(n, 1, P.B) * ts)); } const x = x0 + (xe - x0) * u; i ? c.lineTo(x, cy - A * y) : c.moveTo(x, cy - A * y); }
  c.stroke(); c.lineWidth = 1; c.strokeStyle = "#e8e0d0"; c.beginPath(); c.moveTo(xe, cy); c.lineTo(x1, cy); c.stroke();
  const px = x0 + (xe - x0) * P.pos; c.strokeStyle = "#ff8a70"; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(px, cy - 80); c.lineTo(px, cy + 80); c.stroke(); c.setLineDash([]); TX(c, P.method === "bow" ? "bow" : P.method === "strike" ? "hammer" : "pluck", px, cy - 86, "#ff8a70", "center", "600 11.5px");
  // the first four modes, drawn small below
  for (let n = 1; n <= 4; n++) { const yy = h * 0.68 + (n - 1) * 34, a = modeAmp(n, P.pos, P.method); c.strokeStyle = a ? "#5ad1ff" : "#3a4a6b"; c.beginPath(); for (let i = 0; i <= 100; i++) { const u = i / 100, x = x0 + (x1 - x0) * 0.6 * u; c.lineTo(x, yy - 12 * Math.sin(n * Math.PI * u) * Math.cos(T0 * 3 * n)); } c.stroke(); TX(c, `harmonic ${n}: ${(n * Fv).toFixed(0)} Hz, ${a ? "amplitude " + Math.abs(a / modeAmp(1, P.pos, P.method) || 0).toFixed(2) : "not excited (node at the playing point)"}`, x0 + (x1 - x0) * 0.62, yy + 4, a ? "#cfd8ea" : "#56607a", "left", "11.5px"); }
  TX(c, `f₁ = ${Fv.toFixed(1)} Hz · ${noteOf(Fv)}`, 14, 26, "#eef2f8", "left", "600 14px");
}

// ---------------- Charts and readings ----------------
function charts() {
  const Fv = F1(), a1 = Math.abs(modeAmp(1, P.pos, P.method)) || 1;
  chA.opts.title = "Spectrum: how much of each harmonic"; chA.opts.xLabel = "frequency (Hz)"; chA.opts.yLabel = "relative amplitude";
  chA.draw([{ pts: Array.from({ length: 16 }, (_, i) => [fn(i + 1, Fv, P.B), Math.abs(modeAmp(i + 1, P.pos, P.method)) / a1]), type: "bars", w: Fv * 0.35, color: "#c9a0ff", label: P.method }], { yMin: 0, xMin: 0, xMax: Fv * 17 });
  const pts = []; for (let L = 0.15; L <= 1.2; L += 0.01) pts.push([1 / L, f1(L, P.T, P.mu / 1000)]);
  chB.opts.title = "Frequency against 1/L (this string)"; chB.opts.xLabel = "1 ÷ length (m⁻¹)"; chB.opts.yLabel = "f₁ (Hz)"; chB.draw([{ pts, color: "#7ee787", label: "f ∝ 1/L" }, { pts: [[1 / Lnow(), Fv]], type: "dots", r: 6, color: "#fff", label: "now" }], { yMin: 0, xMin: 0 });
  read.set("f", Fv.toFixed(2) + " Hz"); read.set("note", noteOf(Fv)); read.set("v", Math.sqrt(P.T / (P.mu / 1000)).toFixed(1) + " m/s"); read.set("Lv", Lnow().toFixed(3) + " m" + (P.fret ? ` (fret ${P.fret})` : "")); read.set("lam", (2 * Lnow()).toFixed(3) + " m");
  ui.hud("f₁ = (1/2L)√(T/μ): shorter, tighter, lighter → higher");
}
let frame = 0;
ui.run(dt => { if (dt > 0) { T0 += dt; strum += dt; if (P.method !== "bow" && strum > P.dur * 1.5) strum = 0; } }, () => { draw(); if (frame++ % 6 === 0) charts(); });
set({});
ui.tip("Press ▶ Play. Then change where and how the string is played.", 6000);
