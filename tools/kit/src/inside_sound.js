/* =====================================================================
   INSIDE A SOUND
   A sound is a LONGITUDINAL wave: air particles vibrate back and forth
   along the direction the wave travels, making COMPRESSIONS (particles
   bunched, higher pressure) and RAREFACTIONS (spread out, lower pressure).
     • FREQUENCY (Hz, vibrations per second) → we hear PITCH;
     • AMPLITUDE (size of the pressure swing) → we hear LOUDNESS;
     • the WAVEFORM (its shape) → we hear TIMBRE: any repeating wave is a
       sum of sine waves at f, 2f, 3f, … (its HARMONICS or partials).
   The wave travels at the speed of sound v (about 343 m/s in air at 20 °C):
        v = f λ        (λ = wavelength, the distance between compressions)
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
// harmonic amplitudes (first 16) for each waveform: sine 1; square 1/n (odd); triangle ±1/n² (odd); sawtooth ±1/n (all)
const SHAPES = { sine: "sine", square: "square", triangle: "triangle", saw: "sawtooth" };
function partials(shape, N = 16) { const a = []; for (let n = 1; n <= N; n++) a.push(shape === "sine" ? (n === 1 ? 1 : 0) : shape === "square" ? (n % 2 ? 1 / n : 0) : shape === "triangle" ? (n % 2 ? (-1) ** ((n - 1) / 2) / (n * n) : 0) : (-1) ** (n + 1) / n); return a; }
// the waveform value at phase θ (one cycle = 2π), as the sum of its partials (scaled so the biggest swing is about 1)
const SCALE = { sine: 1, square: Math.PI / 4, triangle: Math.PI * Math.PI / 8, saw: 1 / 1.85 };
const wave = (shape, th, a = partials(shape)) => SCALE[shape] * a.reduce((s, v, i) => s + v * Math.sin((i + 1) * th), 0);
// speed of sound: air 331 + 0.6T m/s; water ≈ 1480 m/s; steel ≈ 5960 m/s
const MEDIA = { air: { name: "air", v: T => 331 + 0.6 * T }, water: { name: "water", v: () => 1480 }, steel: { name: "steel", v: () => 5960 } };
// sound level: 0 dB at the threshold of hearing (20 µPa); every ×10 in pressure adds 20 dB
const dB = p => 20 * Math.log10(p / 20e-6);
// measuring the size of each harmonic from a sampled waveform (a discrete Fourier transform), as a sound analyser does
function dft(samples, n) { let re = 0, im = 0; const N = samples.length; for (let k = 0; k < N; k++) { const th = 2 * Math.PI * n * k / N; re += samples[k] * Math.cos(th); im += samples[k] * Math.sin(th); } return 2 * Math.hypot(re, im) / N; }

// ---------------- Sound (Web Audio) ----------------
const SND = { ctx: null, nodes: [] };
async function audioOn() { SND.ctx = SND.ctx || new (window.AudioContext || window.webkitAudioContext)(); await SND.ctx.resume(); return SND.ctx; }
function stopSound() { for (const n of SND.nodes) { try { n.stop(); } catch (e) { } } SND.nodes = []; }
// play a set of partials [frequency, amplitude] with an envelope; negative amplitudes are played inverted (a negative gain)
function playPartials(parts, o) {
  const ctx = SND.ctx, t = ctx.currentTime + 0.03, norm = Math.max(1, parts.reduce((s, p) => s + Math.abs(p[1]), 0));
  for (const [f, a] of parts) {
    if (!a || f >= ctx.sampleRate / 2 || f < 15) continue; const osc = ctx.createOscillator(), g = ctx.createGain(), L = o.vol * a / norm;
    osc.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(L, t + 0.02); g.gain.setValueAtTime(L, t + o.dur - 0.08); g.gain.linearRampToValueAtTime(0, t + o.dur);
    osc.connect(g); g.connect(ctx.destination); osc.start(t); osc.stop(t + o.dur + 0.05); SND.nodes.push(osc);
  }
}

// ---------------- The page ----------------
const P = { f: 262, amp: 0.6, shape: "sine", medium: "air", T: 20, scope: false, tb: 1, vdiv: 0.5, vol: 0.4, harm: 16, speed: 1 };
let T0 = 0, paused = false, rnd = K.rng(Date.now() % 9973 + 41);
const ui = K.app({
  title: "Inside a Sound", subject: "Music",
  blurb: "Air particles, compressions and rarefactions; pitch, loudness and waveform; v = fλ, the oscilloscope and the spectrum",
  reset: () => set({}),
  levels: { std: "Standard (GCSE)", adv: "Advanced (A level)", specs: { std: "GCSE Music (the elements of music: pitch, dynamics, timbre/sonority) and GCSE Physics (sound as a longitudinal wave, compressions and rarefactions, frequency and amplitude, v = fλ, the range of human hearing 20 Hz–20 kHz, reading oscilloscope traces).", adv: "A level Physics (WJEC Eduqas and others: progressive waves, superposition, the speed of sound, intensity and the decibel scale) and A level Music (timbre and the harmonic series). Fourier analysis is beyond most specifications." } },
  missions: [
    { title: "Compressions and rarefactions", q: "Watch the air particles. Do they travel along with the wave? Where are the compressions?", hint: "Each particle only vibrates back and forth around its own place; the pattern of compressions (bunched, high pressure) and rarefactions (spread out, low pressure) is what travels. That is a longitudinal wave.", setup() { set({}); } },
    { title: "Higher pitch", q: "Double the frequency from 262 Hz (middle C) to 524 Hz. What happens to the pitch, the compressions and the wavelength?", hint: "The pitch goes up an octave; the compressions come twice as often and are half as far apart (λ halves, from 1.31 m to 0.65 m), because v = fλ and the speed stays the same.", setup() { set({ f: 524 }); } },
    { title: "Louder", q: "Increase the amplitude. What changes in the particles, the trace and the sound? Does the pitch change?", hint: "The particles move further and the pressure swings are bigger, so it sounds louder. The frequency (pitch) and wavelength stay the same.", setup() { set({ amp: 1 }); } },
    { title: "Waveforms and timbre", q: "Compare a sine and a square wave at the same frequency. Which sounds brighter? Look at the spectrum.", hint: "The square wave contains odd harmonics (3f, 5f, 7f… with amplitudes 1/3, 1/5, 1/7…), so it sounds brighter and buzzier. Same pitch, different timbre.", setup() { set({ shape: "square" }); } },
    { title: "Reading an oscilloscope", q: "Switch on the oscilloscope. Count the squares for one cycle and use the time base to find the period and the frequency.", hint: "Period = number of squares × time base (ms per square); frequency = 1 ÷ period. Amplitude = squares from the centre × volts per square.", setup() { set({ scope: true, f: 400, tb: 1 }); } },
    { title: "Sound in water and steel", q: "Change the medium to water, then steel. What happens to the wavelength of the same note? Why?", hint: "Sound travels faster in water (1480 m/s) and steel (5960 m/s) because the particles are closer together and more strongly linked. The frequency stays the same, so the wavelength is longer (λ = v ÷ f).", setup() { set({ medium: "water" }); } },
    { title: "The limits of hearing", q: "Try 25 Hz and 15 000 Hz. Can you hear them? What range can humans hear?", hint: "Humans hear roughly 20 Hz to 20 000 Hz, and the upper limit falls with age. Below 20 Hz is infrasound; above 20 kHz ultrasound (used for scans and cleaning). Your speakers may not reproduce very low notes.", setup() { set({ f: 15000 }); } },
    { lvl: "adv", title: "Building a square wave", q: "Reduce the number of harmonics used for the square wave from 16 to 1, 3 and 5. How does the shape build up?", hint: "One harmonic gives a sine wave; adding 3f and 5f squares the corners. Any periodic wave can be built from sine waves (Fourier). The wiggles near the jumps never quite go away (the Gibbs effect).", setup() { set({ shape: "square", harm: 3 }); } },
    { lvl: "adv", title: "Decibels", q: "Double the amplitude. By how many decibels does the sound level rise?", hint: "Level = 20 log₁₀(p ÷ 20 µPa), so doubling the pressure amplitude adds 20 log₁₀ 2 = 6 dB. Doubling the intensity (power) adds 3 dB.", setup() { set({ amp: 0.3 }); } }
  ],
  batch: [
    { title: "Measuring wavelength: v = fλ", question: "If you measure the distance between compressions for notes of different frequency, does f × λ stay the same?", how: "Air at 20 °C; distance across 5 compressions measured with a tape (±2 cm), divided by 5.", xLabel: "frequency (Hz)", yLabel: "wavelength measured (m)", xs: [100, 200, 300, 400, 600, 800], reps: 8, yMin: 0, theory: f => MEDIA.air.v(20) / f, theoryLabel: "λ = v ÷ f", run: (f, r) => (5 * MEDIA.air.v(20) / f + 0.02 * r.gauss()) / 5, note: "λ falls as 1/f: doubling the frequency halves the wavelength, because the speed of sound in the air is the same for every note." },
    { title: "Speed of sound and temperature", question: "How does the speed of sound in air change with temperature?", how: "Timing an echo from a wall 50 m away (100 m there and back) with light gates (±0.5 ms).", xLabel: "temperature (°C)", yLabel: "speed of sound (m/s)", xs: [-10, 0, 10, 20, 30, 40], reps: 6, theory: T => 331 + 0.6 * T, theoryLabel: "331 + 0.6T", run: (T, r) => 100 / (100 / (331 + 0.6 * T) + 0.0005 * r.gauss()), note: "Warmer air carries sound faster (the molecules move faster): about 0.6 m/s more per °C." },
    { title: "Harmonics of a square wave", question: "Using a sound analyser (a Fourier transform) on a square wave, how big is each harmonic?", how: "One cycle of the square wave (16 partials) sampled 256 times; amplitude of harmonic n relative to the fundamental.", xLabel: "harmonic number n", yLabel: "amplitude ÷ fundamental", xs: [1, 2, 3, 4, 5, 6, 7, 9], reps: 1, yMin: 0, theory: n => Math.round(n) % 2 ? 1 / n : 0, theoryLabel: "1/n for odd n", run: n => { const s = Array.from({ length: 256 }, (_, k) => wave("square", 2 * Math.PI * k / 256)); return dft(s, n) / dft(s, 1); }, note: "Only odd harmonics, getting weaker as 1/n: that recipe is what makes a square wave sound like a clarinet-ish buzz." },
    { title: "Reading the period from an oscilloscope", question: "If students read the period of a 400 Hz trace (time base 1 ms per square) to the nearest 0.1 square, what frequencies do they get?", how: "True period 2.5 squares; each student reads it to ±0.1 square (SD).", yLabel: "frequency found (Hz)", reps: 300, bins: 20, theory: 400, theoryLabel: "true", run: (x, r) => 1 / ((2.5 + 0.1 * r.gauss()) * 1e-3), note: "About ±16 Hz (4%) from one reading: measuring across several cycles and dividing is far more precise." },
    { title: "Doubling the amplitude", question: "How does the sound level (dB) change as the pressure amplitude increases?", how: "Pressure amplitudes from 0.002 to 2 Pa.", xLabel: "log₁₀(pressure amplitude / Pa)", yLabel: "sound level (dB)", xs: [-2.7, -2, -1.3, -0.7, 0, 0.3], reps: 1, theory: x => dB(10 ** x), theoryLabel: "20 log₁₀(p ÷ 20 µPa)", run: x => dB(10 ** x), note: "A straight line: every ×10 in pressure adds 20 dB, and every doubling adds 6 dB. Our ears hear ratios, not differences." }
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "GCSE Physics", text: "Sound is a longitudinal wave: the particles vibrate parallel to the direction the wave travels, making compressions and rarefactions. It needs a medium; it cannot travel through a vacuum." },
      { lvl: "std", tag: "GCSE Physics", text: "Frequency (Hz) = number of waves per second; higher frequency = higher pitch. Amplitude = size of the vibration; bigger amplitude = louder. Wave speed v = fλ; sound in air ≈ 340 m/s." },
      { lvl: "std", tag: "GCSE Physics", text: "Human hearing: about 20 Hz to 20 kHz. Ultrasound is above 20 kHz (scans, cleaning, sonar)." },
      { lvl: "std", tag: "GCSE Music", text: "Timbre (sonority) is the 'colour' of a sound: what makes a flute and a violin playing the same note sound different. It comes from the mixture of harmonics and how the sound starts and dies away." },
      { lvl: "adv", tag: "A level", text: "Any periodic waveform is a sum of sine waves at f, 2f, 3f… (Fourier). Square: odd harmonics ∝ 1/n; triangle: odd harmonics ∝ 1/n²; sawtooth: all harmonics ∝ 1/n." },
      { lvl: "adv", tag: "A level", text: "Sound level L = 20 log₁₀(p/p₀) = 10 log₁₀(I/I₀), p₀ = 20 µPa, I₀ = 10⁻¹² W m⁻². Doubling intensity: +3 dB; doubling pressure: +6 dB." }
    ],
    questions: [
      { lvl: "std", marks: 2, q: "A dolphin's click has a frequency of 120 kHz. Can a person hear it? Explain.", ans: "<ul><li>no: human hearing is about 20 Hz to 20 kHz</li><li>120 kHz is above 20 kHz, so it is ultrasound</li></ul>" },
      { lvl: "std", marks: 3, q: "A 740 Hz note passes from air (343 m/s) into water (1480 m/s). What happens to its frequency, its speed and its wavelength?", ans: "<ul><li>the frequency stays 740 Hz (it is set by the source)</li><li>the speed rises from 343 m/s to 1480 m/s</li><li>so the wavelength rises: λ = v ÷ f, from 0.46 m to 2.0 m</li></ul>" },
      { lvl: "std", marks: 2, q: "Explain why sound cannot travel through space.", ans: "<ul><li>sound is passed on by particles vibrating and pushing their neighbours</li><li>space is (almost) a vacuum: there are no particles to carry the vibration</li></ul>" },
      { lvl: "std", marks: 2, q: () => `A note has frequency ${P.f} Hz. Calculate its wavelength in ${MEDIA[P.medium].name} (v = ${MEDIA[P.medium].v(P.T).toFixed(0)} m/s).`, ans: () => `<ul><li>λ = v ÷ f = ${MEDIA[P.medium].v(P.T).toFixed(0)} ÷ ${P.f}</li><li>= ${(MEDIA[P.medium].v(P.T) / P.f).toFixed(3)} m</li></ul>` },
      { lvl: "std", marks: 3, q: "Describe how the particles of air move as a sound wave passes, and explain what compressions and rarefactions are.", ans: "<ul><li>particles vibrate back and forth about fixed positions, parallel to the direction of the wave</li><li>compressions: regions where particles are close together (higher pressure)</li><li>rarefactions: regions where particles are spread out (lower pressure)</li></ul>" },
      { lvl: "std", marks: 2, q: "On an oscilloscope one cycle of a trace takes 4 squares and the time base is 0.5 ms per square. Calculate the frequency.", ans: "<ul><li>period = 4 × 0.5 ms = 2 ms = 0.002 s</li><li>f = 1 ÷ 0.002 = 500 Hz</li></ul>" },
      { lvl: "adv", marks: 3, q: "The sound level near a speaker rises from 60 dB to 80 dB. By what factor have the intensity and the pressure amplitude increased?", ans: "<ul><li>L = 10 log₁₀(I ÷ I₀), so +20 dB means I is multiplied by 10² = 100</li><li>L = 20 log₁₀(p ÷ p₀), so p is multiplied by 10</li><li>(intensity ∝ pressure amplitude², and 10² = 100)</li></ul>" },
      { lvl: "adv", marks: 2, q: "Compare the harmonics in a sawtooth wave with those in a square wave of the same frequency.", ans: "<ul><li>sawtooth: every harmonic (f, 2f, 3f …) with amplitude ∝ 1/n</li><li>square: only the odd harmonics (f, 3f, 5f …), also ∝ 1/n</li></ul>" },
      { lvl: "adv", marks: 3, q: "Explain why a flute and a clarinet playing the same note sound different, using the idea of harmonics.", ans: "<ul><li>both have the same fundamental frequency (pitch)</li><li>but different amounts of each harmonic (the clarinet is strong in odd harmonics)</li><li>and different attacks and decays, so the waveforms and timbres differ</li></ul>" }
    ]
  },
  notes: `<h3>The model</h3>
<ul><li><b>Waveforms:</b> ideal periodic signals built from their first 16 harmonics (sine; square: odd harmonics 1/n; triangle: odd harmonics ±1/n²; sawtooth: all harmonics ±1/n). The sound you hear plays these partials at the real frequency.</li>
<li><b>Particles:</b> each particle is displaced along the line by an amount that follows the chosen waveform; the picture is slowed down enormously (real air particles at 262 Hz vibrate 262 times a second) and the displacement is exaggerated.</li>
<li><b>Speed of sound:</b> air 331 + 0.6T m/s; water 1480 m/s; steel 5960 m/s. Wavelength λ = v/f.</li>
<li><b>Level:</b> the amplitude slider is mapped to a pressure amplitude of 0.002–2 Pa for the decibel reading; real loudness also depends on frequency (our ears are most sensitive at 2–5 kHz) and on your speakers.</li>
<li><b>Oscilloscope:</b> the trace is the pressure (as a microphone voltage) against time, with the time base and volts per square you choose.</li></ul>
<h3>Left out</h3>
<ul><li>Damping, reflections, the ear's frequency response, real instruments' changing spectra. Very low or high notes may not be reproduced by your speakers.</li></ul>
<p>The earlier version of this simulation is kept in <a href="original/inside_sound.html">original/inside_sound.html</a>.</p>`
});

// ---------------- Controls ----------------
const ctl = {};
let g = ui.group("Sound");
ctl.f = K.slider(g, { label: "Frequency (pitch)", min: 20, max: 20000, step: 1, value: 262, unit: "Hz", on: v => { P.f = v; } });
ctl.amp = K.slider(g, { label: "Amplitude (loudness)", min: 0.05, max: 1, step: 0.01, value: 0.6, on: v => P.amp = v });
ctl.shape = K.seg(g, { label: "Waveform (timbre)", value: "sine", options: Object.entries(SHAPES).map(([k, v]) => [k, v]), on: v => P.shape = v });
ctl.harm = K.slider(g, { label: "Harmonics used (A level)", min: 1, max: 16, step: 1, value: 16, on: v => P.harm = v });
let rr = K.row(g); K.btn(rr, "▶ Play", () => play(), "primary"); K.btn(rr, "■ Stop", () => stopSound());
ctl.vol = K.slider(g, { label: "Listening volume", min: 0, max: 1, step: 0.05, value: 0.4, fmt: v => (v * 100).toFixed(0) + "%", on: v => P.vol = v });
g = ui.group("Medium");
ctl.medium = K.seg(g, { value: "air", options: Object.entries(MEDIA).map(([k, v]) => [k, v.name]), on: v => P.medium = v });
ctl.T = K.slider(g, { label: "Air temperature", min: -20, max: 40, step: 1, value: 20, unit: "°C", on: v => P.T = v });
g = ui.group("Oscilloscope");
ctl.scope = K.toggle(g, { label: "Show the oscilloscope", value: false, on: v => P.scope = v });
ctl.tb = K.seg(g, { label: "Time base", value: 1, options: [[0.1, "0.1 ms/div"], [0.2, "0.2"], [0.5, "0.5"], [1, "1"], [2, "2"], [5, "5 ms/div"]], on: v => P.tb = +v });
ctl.vdiv = K.seg(g, { label: "Volts per square", value: 0.5, options: [[0.1, "0.1 V"], [0.2, "0.2 V"], [0.5, "0.5 V"], [1, "1 V"]], on: v => P.vdiv = +v });
K.btn(K.row(g), "⏸ Pause the picture", () => paused = !paused);
const read = K.readout(ui.group("Readings"), [["f", "frequency · period"], ["v", "speed of sound"], ["l", "wavelength"], ["db", "sound level"], ["h", "can humans hear it?"]]);
function set(o) { Object.assign(P, { f: 262, amp: 0.6, shape: "sine", medium: "air", T: 20, scope: false, tb: 1, vdiv: 0.5, harm: 16 }, o); for (const k of ["f", "amp", "harm", "T"]) ctl[k].set(P[k]); ctl.shape.set(P.shape); ctl.medium.set(P.medium); ctl.scope.set(P.scope); ctl.tb.set(P.tb); ctl.vdiv.set(P.vdiv); }
const amps = () => partials(P.shape).map((v, i) => i < P.harm ? v : 0);
async function play() { try { await audioOn(); stopSound(); playPartials(amps().map((a, i) => [P.f * (i + 1), a * P.amp]), { vol: P.vol, dur: 2 }); ui.tip("Playing for 2 seconds", 1500); } catch (e) { ui.tip("Sound could not start: " + e.message, 4000); } }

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
// a loudspeaker cone seen side-on (inline SVG, decoded once)
const SPEAKER = LOOK.svg(`<svg xmlns="http://www.w3.org/2000/svg" width="52" height="168" viewBox="0 0 26 84"><defs><linearGradient id="c" x1="0" x2="1"><stop offset="0" stop-color="#3a4258"/><stop offset="1" stop-color="#8a93a8"/></linearGradient></defs><rect x="0" y="34" width="8" height="16" rx="2" fill="#555e72"/><path d="M8 32 L24 4 L24 80 L8 52Z" fill="url(#c)"/><rect x="22" y="2" width="4" height="80" rx="2" fill="#2a2f3c"/><ellipse cx="11" cy="42" rx="3" ry="8" fill="#20242e"/></svg>`);
function draw() {
  const c = cv.ctx, w = cv.w, h = cv.h; c.fillStyle = "#0b1020"; c.fillRect(0, 0, w, h); const a = amps(), v = MEDIA[P.medium].v(P.T), lam = v / P.f;
  // the picture shows 3 wavelengths across the screen whatever the frequency, so the slowed-down time runs one cycle every 2 s
  const lamPx = (w - 80) / 3, ph = T0 * Math.PI, sc = SCALE[P.shape];
  const y0 = 60, hh = P.scope ? h * 0.42 : h * 0.55, rows = 9, cols = Math.round((w - 80) / 9);
  // air particles: displaced along the line by the waveform (exaggerated)
  for (let rI = 0; rI < rows; rI++) for (let cI = 0; cI < cols; cI++) { const x0 = 40 + cI * 9 + (rI % 2) * 4.5, th = 2 * Math.PI * (x0 - 40) / lamPx - ph, d = P.amp * 0.85 * lamPx / (2 * Math.PI) * sc * a.reduce((s, q, i) => s - q * Math.cos((i + 1) * th) / (i + 1), 0); LOOK.ball(c, x0 + d, y0 + 20 + rI * (hh - 40) / rows, 2.6, cI === Math.round(cols / 3) && rI === 4 ? "#ff6b81" : "#7fb8ff"); }
  // the loudspeaker on the left: its cone moves with the air next to it
  { const d0 = P.amp * 0.85 * lamPx / (2 * Math.PI) * sc * a.reduce((s2, q, i) => s2 - q * Math.cos((i + 1) * -ph) / (i + 1), 0); LOOK.card(c, 4, y0 + 4, 22, hh - 28, { r: 5, fill: "#2a3142" }); c.save(); c.translate(Math.max(-4, Math.min(4, d0 * 0.25)), 0); LOOK.pic(c, SPEAKER, 10, y0 + (hh - 40) / 2 - 42 + 20, 26, 84); c.restore(); }
  // pressure graph under the particles
  const gy = y0 + hh + 66, gh = 40; c.strokeStyle = "rgba(255,255,255,.2)"; c.beginPath(); c.moveTo(40, gy); c.lineTo(w - 40, gy); c.stroke(); c.strokeStyle = "#ffd166"; c.lineWidth = 2; c.beginPath(); for (let x = 40; x <= w - 40; x += 2) { const th = 2 * Math.PI * (x - 40) / lamPx - ph, p = P.amp * wave(P.shape, th, a); x === 40 ? c.moveTo(x, gy - p * gh) : c.lineTo(x, gy - p * gh); } c.stroke(); c.lineWidth = 1;
  TX(c, "pressure along the line (compressions above, rarefactions below)", 40, gy + gh + 16, "#ffd166", "left", "11px");
  c.strokeStyle = "#7ee787"; c.beginPath(); c.moveTo(40, y0 + 8); c.lineTo(40 + lamPx, y0 + 8); c.stroke(); TX(c, `one wavelength λ = ${lam >= 1 ? lam.toFixed(2) + " m" : (lam * 100).toFixed(1) + " cm"}`, 40 + lamPx / 2, y0 + 2, "#7ee787", "center", "11.5px");
  TX(c, `${P.f} Hz ${SHAPES[P.shape]} wave in ${MEDIA[P.medium].name}, travelling at ${v.toFixed(0)} m/s`, 14, 24, "#eef2f8", "left", "600 13px"); TX(c, "particles vibrate back and forth (follow the red one); the bunched regions are compressions", 14, y0 + hh + 14, "#8fa0bf", "left", "11px");
  if (P.scope) {
    const sx = 40, sy = gy + gh + 30, sw = w - 80, sh = h - sy - 14, nx = 10, ny = 6; LOOK.card(c, sx - 8, sy - 8, sw + 16, sh + 16, { r: 10, fill: "#3a4252", stroke: "#5a6476" }); const sg = c.createRadialGradient(sx + sw / 2, sy + sh / 2, 10, sx + sw / 2, sy + sh / 2, sw * 0.6); sg.addColorStop(0, "#0b2414"); sg.addColorStop(1, "#040d07"); c.fillStyle = sg; c.fillRect(sx, sy, sw, sh);   /* the oscilloscope: a metal case round a glowing green screen */ c.strokeStyle = "rgba(126,231,135,.2)";
    for (let i = 0; i <= nx; i++) { c.beginPath(); c.moveTo(sx + i * sw / nx, sy); c.lineTo(sx + i * sw / nx, sy + sh); c.stroke(); } for (let j = 0; j <= ny; j++) { c.beginPath(); c.moveTo(sx, sy + j * sh / ny); c.lineTo(sx + sw, sy + j * sh / ny); c.stroke(); }
    const volts = P.amp * 1.0; c.strokeStyle = "#7ee787"; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= sw; i++) { const tms = i / sw * nx * P.tb, th = 2 * Math.PI * P.f * tms / 1000, y = sy + sh / 2 - volts * wave(P.shape, th, a) / P.vdiv * sh / ny; i ? c.lineTo(sx + i, Math.max(sy, Math.min(sy + sh, y))) : c.moveTo(sx, y); } c.stroke(); c.lineWidth = 1;
    TX(c, `oscilloscope: ${P.tb} ms per square across, ${P.vdiv} V per square up (peak ${volts.toFixed(2)} V)`, sx + 4, sy + 14, "#7ee787", "left", "11px");
  }
}

// ---------------- Charts and readings ----------------
function charts() {
  const a = amps();
  chA.opts.title = "Spectrum: the harmonics in this sound"; chA.opts.xLabel = "frequency (Hz)"; chA.opts.yLabel = "relative amplitude";
  chA.draw([{ pts: a.map((v, i) => [P.f * (i + 1), Math.abs(v)]).filter(q => q[1] > 0), type: "bars", w: P.f * 0.35, color: "#c9a0ff", label: "harmonics" }], { yMin: 0, yMax: 1.05, xMin: 0, xMax: P.f * 17 });
  chB.opts.title = "Waveform over two cycles"; chB.opts.xLabel = "time (ms)"; chB.opts.yLabel = "pressure"; const pts = []; for (let k = 0; k <= 200; k++) { const tms = k / 200 * 2000 / P.f; pts.push([tms, P.amp * wave(P.shape, 2 * Math.PI * k / 100, a)]); }
  chB.draw([{ pts, color: "#ffd166", label: SHAPES[P.shape] }], { yMin: -1.2, yMax: 1.2, hlines: [{ y: 0 }] });
  const v = MEDIA[P.medium].v(P.T), p = 0.002 * 1000 ** P.amp;
  read.set("f", `${P.f} Hz · ${(1000 / P.f).toFixed(3)} ms`); read.set("v", `${v.toFixed(0)} m/s in ${MEDIA[P.medium].name}`); read.set("l", `${(v / P.f).toFixed(3)} m`); read.set("db", `${dB(p).toFixed(0)} dB (pressure amplitude ${p.toFixed(3)} Pa)`);
  read.set("h", P.f < 20 ? "no: infrasound" : P.f > 20000 ? "no: ultrasound" : P.f > 15000 ? "yes for young people (older people often can't)" : "yes");
  ui.hud("Frequency → pitch · amplitude → loudness · waveform → timbre");
}
let frame = 0;
ui.run(dt => { if (dt > 0 && !paused) T0 += dt * P.speed; }, () => { draw(); if (frame++ % 6 === 0) charts(); });
set({});
ui.tip("Press ▶ Play to hear the sound. Watch how the particles move.", 6000);
