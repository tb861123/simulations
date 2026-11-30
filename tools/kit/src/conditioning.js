/* =====================================================================
   LEARNING: CLASSICAL AND OPERANT CONDITIONING
   CLASSICAL CONDITIONING (Pavlov): a neutral stimulus (a bell) is paired
   with an unconditioned stimulus (food) that naturally causes an
   unconditioned response (salivation). After pairings the bell alone
   (now a CONDITIONED stimulus) causes salivation (a CONDITIONED
   response). How strong the association V grows is modelled by the
   Rescorla–Wagner rule:   ΔV = αβ(λ − V)
   (learning is fast at first, then slows as V approaches the maximum λ).
   EXTINCTION: the bell without food → V falls. After a rest the response
   partly returns (SPONTANEOUS RECOVERY). Similar sounds also cause some
   response (STIMULUS GENERALISATION).
   OPERANT CONDITIONING (Skinner): behaviour followed by REINFORCEMENT
   becomes more likely. Positive reinforcement adds something pleasant;
   negative reinforcement removes something unpleasant; punishment makes
   behaviour less likely. SCHEDULES of reinforcement:
     continuous (every response)        fast learning, fast extinction
     fixed ratio FR-n (every nth)        high rate, pause after reward
     variable ratio VR-n (on average n)  high steady rate, very hard to extinguish
     fixed interval FI-t (first after t s)  'scalloped' pattern
     variable interval VI-t              slow steady rate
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
// ---------------- 1. Classical: Rescorla–Wagner ----------------
function rwTrial(V, food, ab, lambda = 1) { return V + ab * ((food ? lambda : 0) - V); }
const salivaDrops = (r, V) => Math.max(0, Math.round(10 * V + 1.2 * r.gauss() * Math.sqrt(0.2 + V)));   // the measured response is noisy
const generalise = (V, diff, width) => V * Math.exp(-(diff * diff) / (2 * width * width));
// ---------------- 2. Operant: a rat in a Skinner box ----------------
const SCHEDS = { crf: { name: "continuous", ratio: 1 }, fr: { name: "fixed ratio", ratio: 10 }, vr: { name: "variable ratio", ratio: 10 }, fi: { name: "fixed interval", interval: 30 }, vi: { name: "variable interval", interval: 30 } };
function newRat(r) { return { p: 0.03, E: 1, pExt0: null, u: 0, count: 0, since: 0, nextVar: 1 + r.int(19), nextT: 30, presses: 0, rewards: 0, record: [[0, 0]], t: 0, lastPress: -1, extStart: null }; }
// one second in the box: the rat may press; the schedule decides if the press is reinforced
function ratSecond(R, r, Q) {
  R.t++; R.since++; const S = Q.sched, ext = Q.extinct; if (!ext) R.pExt0 = null;
  let pNow = R.p; if (S === "fi" && !ext && R.rewards > 3) pNow = R.p * Math.min(1, 0.08 + Math.pow(R.since / Q.interval, 2));   // after learning, presses bunch up just before the interval ends (scallop)
  if (S === "fr" && !ext && R.rewards > 3 && R.count === 0 && R.since < 4) pNow *= 0.15;                                            // post-reinforcement pause
  if (r() < pNow) {
    R.presses++; R.count++; let rein = false;
    if (!ext) { if (S === "crf") rein = true; else if (S === "fr") rein = R.count >= Q.ratio; else if (S === "vr") rein = R.count >= R.nextVar; else if (S === "fi") rein = R.since >= Q.interval; else rein = R.since >= R.nextT; }
    if (rein) { R.E += 0.2 * (R.count - R.E); R.rewards++; R.count = 0; R.since = 0; R.nextVar = 1 + r.int(2 * Q.ratio - 1); R.nextT = 1 + r.int(2 * Q.interval - 1); R.p += 0.12 * (0.95 - R.p); }
    else if (ext) {
      // extinction: unrewarded presses only start to weaken pressing once there have been more of them than the rat usually makes
      // between rewards (E); the fading is also slower for a rat used to long runs without food (partial reinforcement effect)
      if (R.pExt0 == null) { R.pExt0 = R.p; R.u = 0; }
      R.u++; R.p = R.pExt0 * Math.exp(-Math.max(0, R.u - R.E) / (3 * R.E + 10));
    }
    R.lastPress = R.t;
  }
  R.record.push([R.t, R.presses]); if (R.record.length > 1200) R.record.shift();
}
// train on a schedule, then extinguish: how many presses before the rat stops (no press for 120 s)?
function extinctionPresses(r, sched, ratio) { const Q = { sched, ratio, interval: 30, extinct: false }, R = newRat(r); for (let s = 0; s < 1500; s++) ratSecond(R, r, Q); Q.extinct = true; const start = R.presses; let quiet = 0; for (let s = 0; s < 6000 && quiet < 120; s++) { const b = R.presses; ratSecond(R, r, Q); quiet = R.presses > b ? 0 : quiet + 1; } return R.presses - start; }

// ---------------- 3. State ----------------
const DEF = { mode: "classical", ab: 0.2, food: true, width: 1.5, pitch: 0, sched: "crf", ratio: 10, interval: 30, extinct: false, speed: 4 };
const P = Object.assign({}, DEF);
let rand = K.rng(Date.now() % 1e6), V = 0, trials = [], phase = "acq", rest = false, rat = null, acc = 0, flash = 0, lastDrops = 0;
function restart() { V = 0; trials = []; rat = newRat(rand); acc = 0; }
function pavlovTrial() { const food = P.food && !P.extinctC; const Vg = generalise(V, P.pitch, P.width), drops = salivaDrops(rand, Vg); trials.push({ n: trials.length + 1, V: Vg, drops, food }); V = rwTrial(V, food, P.ab); lastDrops = drops; flash = 1; if (trials.length > 300) trials.shift(); }   // the response on a trial depends on V BEFORE that trial's learning

// ---------------- 4. The page ----------------
const ui = K.app({
  title: "Learning: Conditioning", subject: "Psychology",
  blurb: "Pavlov's dog with the Rescorla–Wagner learning curve, extinction, spontaneous recovery and generalisation; a Skinner box rat on different reinforcement schedules",
  reset: () => restart(),
  levels: { std: "AS (AQA 7181)", adv: "A level (AQA 7182)", specs: {
    std: "AQA AS and A level Psychology (7181/7182) 3.2.1 Approaches: the behaviourist approach: classical conditioning (Pavlov) and operant conditioning (Skinner): types of reinforcement and punishment; also 3.1.4 Psychopathology: the two-process model of phobias (classical conditioning to acquire, operant conditioning to maintain).",
    adv: "AQA A level Psychology (7182): evaluating the behaviourist approach (lab experiments with animals, extrapolation to humans, determinism) and applying learning theory: schedules of reinforcement, extinction, the partial reinforcement effect and behavioural therapies (systematic desensitisation, flooding, token economies)." } },
  missions: [
    { title: "Pavlov's dog", q: "Pair the bell with food on each trial. How quickly does salivation to the bell grow? Why does it slow down?", hint: "Fast at first, then levelling off: each trial adds a fraction of what is left to learn (Rescorla–Wagner, ΔV = αβ(λ − V)). The bell has become a conditioned stimulus.", setup: () => set({ mode: "classical" }) },
    { title: "Extinction and spontaneous recovery", q: "After about 20 pairings, switch the food off. What happens? Then press 'Rest overnight'.", hint: "Salivation fades (extinction): the bell no longer predicts food. After a rest some response returns (spontaneous recovery), so extinction is new learning, not forgetting.", setup: () => set({ mode: "classical" }, () => { for (let i = 0; i < 20; i++) pavlovTrial(); P.food = false; C.food.set(false); }) },
    { title: "Generalisation", q: "After conditioning to one bell, ring a higher or lower bell. Is there still salivation? How does it depend on the difference?", hint: "Yes, but less for bigger differences: a generalisation gradient. Little Albert's fear of the rat generalised to other white furry things (Watson and Rayner, 1920).", setup: () => set({ mode: "classical" }, () => { for (let i = 0; i < 25; i++) pavlovTrial(); P.food = false; C.food.set(false); P.pitch = 1.5; C.pitch.set(1.5); }) },
    { title: "A rat learns to press", q: "Continuous reinforcement: every press gives food. Watch the cumulative record (presses against time). What happens to its slope?", hint: "It gets steeper as pressing is reinforced (operant conditioning by positive reinforcement). The slope of a cumulative record is the response rate.", setup: () => set({ mode: "operant", sched: "crf" }) },
    { title: "Schedules of reinforcement", q: "Compare fixed ratio, variable ratio, fixed interval and variable interval. Which gives the fastest pressing? Which gives a scalloped record?", hint: "Ratio schedules give fast pressing (more presses = more food), VR the steadiest. Fixed interval gives a scallop: little pressing just after food, speeding up as the time comes round again. Variable interval gives slow, steady pressing.", setup: () => set({ mode: "operant", sched: "fi" }) },
    { lvl: "adv", title: "Which is hardest to extinguish?", q: "Train on continuous reinforcement, then switch to extinction. Repeat after training on variable ratio. Which rat keeps pressing longer?", hint: "The VR rat: it is used to many unrewarded presses, so non-reward is not surprising (the partial reinforcement extinction effect). That is why gambling (a VR schedule) is so persistent.", setup: () => set({ mode: "operant", sched: "vr" }) },
  ],
  batch: [
    { title: "Rescorla–Wagner learning curve", question: "How many drops of saliva does the bell produce after n pairings with food?", how: "Each point: one dog's response on trial n (noisy measurement), αβ = 0.2.", xLabel: "pairings", yLabel: "drops of saliva", xs: [1, 2, 4, 6, 8, 12, 16, 24], reps: 8, yMin: 0, theory: n => 10 * (1 - Math.pow(0.8, n - 1)), theoryLabel: "10(1 − 0.8ⁿ⁻¹)", run: (n, r) => { let v = 0; for (let i = 1; i < n; i++) v = rwTrial(v, true, 0.2); return salivaDrops(r, v); }, note: "Negatively accelerated: big gains early, small gains later. Individual trials scatter because the response is noisy." },
    { title: "Generalisation gradient", question: "After conditioning to one tone, how much salivation do other tones produce?", how: "Each point: one dog's response to a tone that differs by the given amount (conditioned to V ≈ 1).", xLabel: "difference from the trained tone", yLabel: "drops of saliva", xs: [0, 0.5, 1, 1.5, 2, 3, 4], reps: 8, yMin: 0, theory: d => 10 * generalise(0.995, d, 1.5), theoryLabel: "bell-shaped gradient", run: (d, r) => salivaDrops(r, generalise(0.995, d, 1.5)), note: "The more different the stimulus, the weaker the response. Discrimination training (food only with one tone) would make the gradient narrower." },
    { title: "Partial reinforcement extinction effect (A level)", question: "After training on a variable ratio schedule (VR-n), how many presses before the rat gives up in extinction?", how: "Each point: one rat trained for 25 minutes, then food stops; counts presses until it stops for 2 minutes. n = 1 is continuous reinforcement.", xLabel: "average presses per reward (VR-n)", yLabel: "presses in extinction", xs: [1, 2, 5, 10, 20], reps: 4, yMin: 0, run: (n, r) => extinctionPresses(r, n === 1 ? "crf" : "vr", n), note: "Rats trained with rarer, unpredictable rewards keep pressing much longer when rewards stop: non-reward is less of a surprise." },
    { title: "Response rate under ratio schedules", question: "How fast does the rat press on a variable ratio schedule, for different ratios?", how: "Each point: one rat over 25 minutes; presses per minute in the last 10 minutes.", xLabel: "VR-n", yLabel: "presses per minute", xs: [1, 2, 5, 10, 20, 40], reps: 4, yMin: 0, run: (n, r) => { const Q = { sched: n === 1 ? "crf" : "vr", ratio: n, interval: 30, extinct: false }, R = newRat(r); for (let s = 0; s < 900; s++) ratSecond(R, r, Q); const a = R.presses; for (let s = 0; s < 600; s++) ratSecond(R, r, Q); return (R.presses - a) / 10; }, note: "Higher ratios keep the rate high only if enough rewards still arrive to sustain learning; very lean schedules learned from scratch lead to slow learning ('ratio strain')." },
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "3.2.1", text: "Classical conditioning: UCS (food) → UCR (salivation). NS (bell) paired with UCS repeatedly → CS → CR. Extinction (CS without UCS), spontaneous recovery, stimulus generalisation and discrimination." },
      { lvl: "std", tag: "3.2.1", text: "Operant conditioning: learning from consequences. Positive reinforcement (add a reward), negative reinforcement (remove something unpleasant, e.g. avoidance), punishment (makes behaviour less likely). Skinner's boxes with rats and pigeons." },
      { lvl: "std", tag: "3.1.4", text: "Two-process model of phobias (Mowrer): acquired by classical conditioning (Little Albert), maintained by negative reinforcement (avoidance reduces anxiety, so the fear is never extinguished)." },
      { lvl: "adv", tag: "3.2.1", text: "Schedules: continuous, fixed/variable ratio, fixed/variable interval. Partial reinforcement (especially variable) makes behaviour resistant to extinction." },
      { lvl: "adv", tag: "Evaluation", text: "Behaviourism: scientific, controlled lab methods and real applications (token economies, systematic desensitisation), but mostly animal research, environmental determinism, and it ignores cognition (social learning theory adds mediational processes)." },
    ],
    questions: [
      { lvl: "std", marks: 4, q: "Using Pavlov's research, explain how a dog learns to salivate to a bell. Use the terms UCS, UCR, NS, CS and CR.", ans: "<ul><li>food (UCS) naturally produces salivation (UCR)</li><li>the bell (NS) is repeatedly presented just before the food</li><li>the bell becomes a CS</li><li>it produces salivation on its own: the CR</li></ul>" },
      { lvl: "std", marks: 3, q: "Explain the difference between negative reinforcement and punishment.", ans: "<ul><li>negative reinforcement removes something unpleasant after a behaviour</li><li>so the behaviour becomes MORE likely (e.g. leaving to escape anxiety)</li><li>punishment adds an unpleasant consequence (or removes a pleasant one), making behaviour LESS likely</li></ul>" },
      { lvl: "std", marks: 3, q: "After conditioning, Pavlov rang the bell many times without food. Then, after a rest, he rang it again. Explain what would happen.", ans: "<ul><li>without the UCS the CR (salivation) gradually weakens and disappears: extinction</li><li>after the rest the CR partly returns when the bell is rung: spontaneous recovery</li><li>so extinction does not erase the association; it is new learning that the CS no longer predicts the UCS</li></ul>" },
      { lvl: "std", marks: 4, q: "Use the two-process model to explain how a phobia of dogs could be acquired and maintained.", ans: "<ul><li>acquisition by classical conditioning: a dog (NS) is paired with being bitten (UCS → fear, the UCR)</li><li>the dog becomes a CS producing fear (CR); this may generalise to all dogs</li><li>maintenance by operant conditioning: avoiding dogs reduces anxiety</li><li>this negative reinforcement strengthens avoidance, so the person never learns that dogs are usually safe and the fear does not extinguish</li></ul>" },
      { lvl: "adv", marks: 4, q: "Evaluate the behaviourist approach.", ans: "<ul><li>strength: scientific, with well-controlled lab experiments that can be replicated</li><li>strength: real-world applications, e.g. token economies and systematic desensitisation</li><li>limitation: much research uses animals (rats, dogs, pigeons), so extrapolating to humans is questionable</li><li>limitation: environmental determinism ignores free will and the role of cognition (social learning theory adds mediational processes)</li></ul>" },
      { lvl: "adv", marks: 4, q: "Explain why a gambler on a slot machine may keep playing long after winning stops, using operant conditioning.", ans: "<ul><li>slot machines pay out on a variable ratio schedule</li><li>wins come unpredictably after an average number of plays, producing a high, steady response rate</li><li>so a long run without a win is not unusual and does not signal that rewards have stopped</li><li>behaviour learned on variable partial reinforcement is highly resistant to extinction</li></ul>" },
    ]
  },
  notes: `<h3>The models</h3><ul><li><b>Classical:</b> associative strength V follows the Rescorla–Wagner rule ΔV = αβ(λ − V) with λ = 1 when food follows the bell and 0 when it does not. Salivation = 10V drops plus measurement noise. A different-pitched bell gives V × e^(−d²/2w²). 'Rest overnight' restores part of the lost strength (spontaneous recovery, modelled as recovering 35% of what extinction removed).</li><li><b>Operant:</b> each second the rat presses with probability p. Reinforced presses raise p; the rat keeps a running average E of how many presses it usually makes per reward. In extinction, pressing only starts to fade once unrewarded presses exceed E, and fades more slowly for large E, so rats used to frequent rewards give up sooner. FI scallops and FR post-reward pauses are built in once the schedule is learned.</li></ul>
<h3>Assumptions and simplifications</h3><ul><li>Real animals vary, get full (satiation), and learn about timing in more complex ways.</li><li>The parameters are chosen to show the classic patterns, not fitted to particular experiments.</li><li>Applying animal findings to humans (extrapolation) is a major criticism of the behaviourist approach.</li></ul>`,
});

// ---------------- 5. Controls ----------------
const C = {};
let g = ui.group("Type of conditioning");
C.mode = K.seg(g, { value: "classical", options: [["classical", "classical (Pavlov)"], ["operant", "operant (Skinner)"]], on: v => set({ mode: v }) });
const gc = ui.group("Pavlov's dog"), go = ui.group("Skinner box");
C.food = K.toggle(gc, { label: "Food follows the bell (switch off for extinction)", value: true, on: v => P.food = v });
C.ab = K.slider(gc, { label: "Learning rate αβ", min: 0.05, max: 0.6, step: 0.05, value: 0.2, on: v => P.ab = v });
C.pitch = K.slider(gc, { label: "Bell pitch (difference from the trained bell)", min: -4, max: 4, step: 0.5, value: 0, on: v => P.pitch = v });
let rw = K.row(gc); K.btn(rw, "🔔 One trial", () => { ui.setPlaying(false); pavlovTrial(); }, "primary"); K.btn(rw, "Rest overnight", () => { V = V + 0.35 * (Math.max(...trials.map(t => t.V), 0) - V); trials.push({ n: trials.length + 1, V, drops: null, rest: true }); });
C.sched = K.seg(go, { label: "Schedule", value: "crf", options: Object.entries(SCHEDS).map(([k, v]) => [k, v.name]), on: v => { P.sched = v; } });
C.ratio = K.slider(go, { label: "Ratio n (presses per reward)", min: 2, max: 40, step: 1, value: 10, on: v => P.ratio = v });
C.interval = K.slider(go, { label: "Interval t (seconds)", min: 5, max: 120, step: 5, value: 30, unit: "s", on: v => P.interval = v });
C.extinct = K.toggle(go, { label: "Extinction: no more food", value: false, on: v => P.extinct = v });
C.speed = K.slider(ui.controls, { label: "Speed", min: 0.5, max: 20, step: 0.5, value: 4, fmt: v => v + "×", on: v => P.speed = v });
ui.headerSpeed(C.speed);   // playback speed lives in the header, beside Pause and Reset
let rw2 = K.row(ui.controls); K.btn(rw2, "Start again", () => restart(), "danger");
const read = K.readout(ui.group("Now"), [["a", ""], ["b", ""], ["c", ""]]);
const relabel = n => n.forEach((x, i) => read.el.children[i].firstElementChild.textContent = x);
function showCtl() { gc.style.display = P.mode === "classical" ? "" : "none"; go.style.display = P.mode === "operant" ? "" : "none"; C.ratio.el.style.display = P.sched === "fr" || P.sched === "vr" ? "" : "none"; C.interval.el.style.display = P.sched === "fi" || P.sched === "vi" ? "" : "none"; }
function set(o, then) { Object.assign(P, DEF, o); for (const k of ["mode", "food", "ab", "pitch", "sched", "ratio", "interval", "extinct", "speed"]) C[k].set(P[k]); showCtl(); restart(); if (then) then(); }
C.sched.el.addEventListener("click", showCtl);

// ---------------- 6. Drawing ----------------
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
const TX = (c, s, x, y, col = "#c9d4ea", al = "left", f = "12px") => { c.fillStyle = col; c.font = f + " Segoe UI,system-ui,sans-serif"; c.textAlign = al; c.fillText(s, x, y); };
function tick(dt) { if (P.mode === "classical") { acc += dt * P.speed * 0.4; while (acc >= 1) { acc--; pavlovTrial(); } flash = Math.max(0, flash - dt * 2); } else { acc += dt * P.speed * 3; while (acc >= 1) { acc--; ratSecond(rat, rand, P); } } }
/* Drawn pictures (inline SVG, decoded once): Pavlov's dog, the bell and the rat */
const ART = {
  dog: LOOK.svg(`<svg xmlns="http://www.w3.org/2000/svg" width="620" height="460" viewBox="0 0 310 230"><defs><radialGradient id="b" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#e2c08a"/><stop offset="1" stop-color="#a5804a"/></radialGradient><radialGradient id="hd" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#e8c896"/><stop offset="1" stop-color="#ad8650"/></radialGradient></defs>
    <path d="M14 128 C2 110 0 90 8 72" fill="none" stroke="#a5804a" stroke-width="9" stroke-linecap="round"/>
    <rect x="34" y="160" width="20" height="68" rx="9" fill="#8f6c3c"/><rect x="152" y="162" width="20" height="66" rx="9" fill="#8f6c3c"/>
    <ellipse cx="112" cy="140" rx="106" ry="52" fill="url(#b)"/><path d="M190 120 C210 100 220 95 236 100 L246 140 C226 150 206 150 190 150Z" fill="url(#b)"/>
    <rect x="62" y="166" width="21" height="62" rx="9" fill="url(#b)"/><rect x="180" y="164" width="21" height="64" rx="9" fill="url(#b)"/>
    <ellipse cx="252" cy="82" rx="46" ry="40" fill="url(#hd)"/><ellipse cx="288" cy="100" rx="26" ry="17" fill="#ecd2a6"/><circle cx="311" cy="92" r="7" fill="#2a1d12"/>
    <path d="M272 112 Q288 118 302 108" fill="none" stroke="#5a3e22" stroke-width="2"/><circle cx="268" cy="68" r="5.5" fill="#1a120b"/><circle cx="270" cy="66" r="1.8" fill="#fff"/>
    <ellipse cx="226" cy="64" rx="15" ry="31" transform="rotate(-22 226 64)" fill="#7a5a32"/>
    <path d="M214 116 Q234 132 250 120" fill="none" stroke="#c0392b" stroke-width="7" stroke-linecap="round"/><circle cx="236" cy="128" r="4" fill="#ffd166"/>
    <ellipse cx="96" cy="112" rx="60" ry="14" fill="#fff" opacity=".12"/></svg>`),
  bell: LOOK.svg(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="150" viewBox="0 0 80 75"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#8a6a1c"/><stop offset=".35" stop-color="#ffe08a"/><stop offset=".6" stop-color="#e0b040"/><stop offset="1" stop-color="#7a5a14"/></linearGradient></defs>
    <rect x="36" y="2" width="8" height="12" rx="3" fill="#6b4c2a"/><path d="M40 12 C22 12 18 28 16 44 C15 52 8 56 4 60 L76 60 C72 56 65 52 64 44 C62 28 58 12 40 12Z" fill="url(#g)"/><rect x="3" y="58" width="74" height="6" rx="3" fill="#b8902e"/><circle cx="40" cy="68" r="6" fill="#8a6a1c"/><path d="M28 22 C24 30 23 40 22 50" stroke="#fff" stroke-width="3" opacity=".35" fill="none" stroke-linecap="round"/></svg>`),
  rat: LOOK.svg(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="160" viewBox="0 0 160 80"><defs><radialGradient id="r" cx=".45" cy=".3" r=".8"><stop offset="0" stop-color="#f4f4f6"/><stop offset="1" stop-color="#a9adb8"/></radialGradient></defs>
    <path d="M42 48 C20 56 14 70 30 76" fill="none" stroke="#e8a0ab" stroke-width="3" stroke-linecap="round"/><ellipse cx="80" cy="46" rx="40" ry="22" fill="url(#r)"/><ellipse cx="117" cy="38" rx="17" ry="12" fill="url(#r)"/>
    <circle cx="112" cy="24" r="7" fill="#f1b5be"/><circle cx="112" cy="24" r="4" fill="#e48a98"/><circle cx="125" cy="33" r="2.6" fill="#c0283c"/><circle cx="134" cy="39" r="2.4" fill="#e48a98"/>
    <path d="M132 40 L148 36 M132 41 L148 44" stroke="#c9ccd4" stroke-width=".8"/><ellipse cx="96" cy="66" rx="7" ry="4" fill="#e8a0ab"/><ellipse cx="62" cy="66" rx="7" ry="4" fill="#e8a0ab"/></svg>`),
};
function draw() {
  const c = cv.ctx, w = cv.w, h = cv.h; c.fillStyle = "#0b1222"; c.fillRect(0, 0, w, h);
  if (P.mode === "classical") {
    const cx = w * 0.32, cy = h * 0.5;
    // a simple dog: body, head, ear, and drops of saliva falling into a measuring tube
    LOOK.blob(c, cx - 50, cy + 110, 170, 14, 0.45); LOOK.pic(c, ART.dog, cx - 195, cy - 120, 310, 230);
    const drops = Math.min(14, lastDrops); for (let i = 0; i < drops; i++) { LOOK.ball(c, cx + 100, cy - 10 + i * 9 * (1 - flash * 0.5), 4, "#7fdcff"); }
    LOOK.shadow(c, cx + 120, cy - 20, 24, 140, 4); c.fillStyle = "rgba(180,200,230,.08)"; c.fillRect(cx + 120, cy - 20, 24, 140); c.strokeStyle = "#8fa0bf"; c.strokeRect(cx + 120, cy - 20, 24, 140); const lv = Math.min(1, lastDrops / 14);
    if (lv > 0) { const sg = c.createLinearGradient(cx + 121, 0, cx + 143, 0); sg.addColorStop(0, "#8ae4ff"); sg.addColorStop(1, "#2a9ad0"); c.fillStyle = sg; c.fillRect(cx + 121, cy + 120 - 140 * lv, 22, 140 * lv); }
    c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(cx + 124, cy - 18, 4, 136);   /* the glass measuring tube with a highlight */ TX(c, `${lastDrops} drops`, cx + 132, cy + 140, "#5ad1ff", "center", "600 13px");
    // the bell and the food
    const pitchCol = P.pitch === 0 ? "#ffd166" : "#ffb454"; c.globalAlpha = 0.4 + 0.6 * flash; LOOK.pic(c, ART.bell, w * 0.72 - 40 + Math.sin(performance.now() / 40) * 3 * flash, h * 0.25 - 40, 80, 75); c.globalAlpha = 1; TX(c, P.pitch === 0 ? "trained bell" : `bell ${P.pitch > 0 ? "higher" : "lower"} by ${Math.abs(P.pitch)}`, w * 0.72, h * 0.25 + 44, pitchCol, "center", "600 12px");
    TX(c, P.food ? "🍖 food after the bell" : "no food (extinction)", w * 0.72, h * 0.25 + 76, P.food ? "#7ee787" : "#ff9aa9", "center", "600 14px");
    TX(c, `associative strength V = ${V.toFixed(3)}`, w * 0.72, h * 0.6, "#fff", "center", "600 15px"); TX(c, `ΔV = αβ(λ − V) = ${P.ab} × (${P.food ? 1 : 0} − ${V.toFixed(2)})`, w * 0.72, h * 0.6 + 24, "#c9d4ea", "center", "13px");
    ui.hud(`trial ${trials.length}<br>${!P.food && trials.length ? "extinction: bell without food" : V < 0.2 ? "bell is still (nearly) neutral" : "bell is a conditioned stimulus"}`);
  } else {
    const R = rat, bannerH = parseFloat(ui.stage.style.getPropertyValue("--k-banner-h")) || 0, bx = 40, by = Math.max(60, bannerH + 30), bw = w * 0.45, bh = Math.max(120, h - by - 80);   // start below an investigation's question box, if one is showing
    LOOK.card(c, bx, by, bw, bh, { r: 6, fill: "#1a2540", stroke: "#8fa0bf", lw: 2, blur: 14, dy: 6 }); const fg = c.createLinearGradient(0, by + bh * 0.68, 0, by + bh); fg.addColorStop(0, "#2a3656"); fg.addColorStop(1, "#1a2238"); c.fillStyle = fg; c.fillRect(bx + 2, by + bh * 0.68, bw - 4, bh * 0.32 - 2);   /* the box: walls and a floor */
    c.strokeStyle = "rgba(255,255,255,.08)"; for (let gx = bx + 14; gx < bx + bw; gx += 14) { c.beginPath(); c.moveTo(gx, by + bh * 0.68); c.lineTo(gx, by + bh - 2); c.stroke(); }   /* the grid floor */ TX(c, "SKINNER BOX", bx + bw / 2, by - 12, "#8fa0bf", "center", "600 13px");
    const pressedNow = R.t - R.lastPress < 1; LOOK.card(c, bx + bw - 60, by + bh * 0.4 + (pressedNow ? 6 : 0), 50, 10, { r: 4, fill: pressedNow ? "#ffb454" : "#8a93a6", blur: 5, dy: 3 }); TX(c, "lever", bx + bw - 35, by + bh * 0.4 - 8, "#c9d4ea", "center", "11px");
    LOOK.card(c, bx + bw - 50, by + bh * 0.7, 40, 24, { r: 4, fill: "#8fa0bf" }); if (R.since < 2 && R.rewards) LOOK.ball(c, bx + bw - 30, by + bh * 0.7 + 8, 5, "#a86a3a");   /* food tray, with a pellet just after a reward */ TX(c, "food tray", bx + bw - 30, by + bh * 0.7 + 40, "#c9d4ea", "center", "11px");
    const rx = bx + bw - 120 + (pressedNow ? 30 : 0) - (1 - R.p) * 120, ry = by + bh * 0.55; LOOK.blob(c, rx, ry + 22, 46, 6, 0.45); LOOK.pic(c, ART.rat, rx - 80, ry - 45, 160, 80);   /* the rat moves towards the lever as pressing becomes more likely */
    if (R.since < 2 && R.rewards) TX(c, "🍖 reinforced!", bx + bw - 30, by + bh * 0.7 - 14, "#7ee787", "center", "600 12px");
    const S = SCHEDS[P.sched], desc = P.sched === "crf" ? "every press gives food" : P.sched === "fr" ? `food after every ${P.ratio}th press` : P.sched === "vr" ? `food after a random number of presses (average ${P.ratio})` : P.sched === "fi" ? `food for the first press after ${P.interval} s` : `food for the first press after a random time (average ${P.interval} s)`;
    TX(c, `${S.name}: ${desc}${P.extinct ? " · EXTINCTION (no food)" : ""}`, bx + bw + 20, by + 10, P.extinct ? "#ff9aa9" : "#ffd166", "left", "600 13px");
    TX(c, `time ${Math.floor(R.t / 60)} min ${R.t % 60} s`, bx + bw + 20, by + 40, "#c9d4ea", "left", "13px"); TX(c, `presses ${R.presses} · rewards ${R.rewards}`, bx + bw + 20, by + 62, "#c9d4ea", "left", "13px"); TX(c, `chance of pressing each second: ${(100 * R.p).toFixed(0)}%`, bx + bw + 20, by + 84, "#c9d4ea", "left", "13px");
    ui.hud(`cumulative record below: slope = rate of pressing`);
  }
}
function panels() {
  if (P.mode === "classical") {
    relabel(["Trials", "Associative strength V", "Last response"]); read.set("a", trials.length); read.set("b", V.toFixed(3)); read.set("c", lastDrops + " drops");
    chA.opts.title = "Learning curve: salivation to the bell on each trial"; chA.opts.xLabel = "trial"; chA.opts.yLabel = "drops"; chA.draw([{ pts: trials.filter(t => t.drops != null).map(t => [t.n, t.drops]), type: "dots", r: 3, color: K.cssVar("--s0"), label: "drops" }, { pts: trials.map(t => [t.n, 10 * t.V]), color: K.cssVar("--s1"), label: "10 × V" }], { yMin: 0, yMax: 12, vlines: trials.filter(t => t.rest).map(t => ({ x: t.n, label: "rest" })) });
    const Gp = []; for (let d = -4; d <= 4.001; d += 0.1) Gp.push([d, 10 * generalise(V, d, P.width)]); chB.opts.title = "Generalisation: response to bells of other pitches now"; chB.opts.xLabel = "pitch difference"; chB.opts.yLabel = "expected drops"; chB.draw([{ pts: Gp, color: K.cssVar("--s4") }], { yMin: 0, yMax: 11, vlines: [{ x: P.pitch }] });
  } else {
    relabel(["Presses", "Rewards", "Presses per minute (last minute)"]); read.set("a", rat.presses); read.set("b", rat.rewards); const rec = rat.record, last = rec[rec.length - 1], prev = rec[Math.max(0, rec.length - 61)]; read.set("c", (last[1] - prev[1]).toFixed(0));
    chA.opts.title = "Cumulative record: total presses against time"; chA.opts.xLabel = "time (s)"; chA.opts.yLabel = "total presses"; chA.draw([{ pts: rec, color: K.cssVar("--s1"), label: SCHEDS[P.sched].name }], { yMin: 0 });
    chB.opts.title = "Chance of pressing each second"; chB.opts.xLabel = "time (s)"; chB.opts.yLabel = "probability"; if (!rat.ph) rat.ph = []; rat.ph.push([rat.t, rat.p]); if (rat.ph.length > 600) rat.ph.shift(); chB.draw([{ pts: rat.ph, color: K.cssVar("--s2") }], { yMin: 0, yMax: 1 });
  }
}
let frame = 0;
ui.run(dt => tick(dt), () => { draw(); if (frame++ % 6 === 0) panels(); });
set({});
ui.tip("Each trial: bell, then food. Watch the saliva tube and the learning curve.", 7000);
