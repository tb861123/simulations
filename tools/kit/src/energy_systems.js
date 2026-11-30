/* =====================================================================
   ENERGY SYSTEMS
   Muscles run on one fuel only: ATP. There is enough ATP in a muscle for
   about two seconds of flat-out effort, so it must be remade as fast as
   it is used, by three "energy systems" working side by side:

     ATP-PC       phosphocreatine (PC) rebuilds ATP almost instantly, but
                  the PC store runs out in about 10 s of flat-out work
     GLYCOLYTIC   glucose (from glycogen) is broken down WITHOUT oxygen:
                  fast, but makes lactate and H+ ions, which cause fatigue
     AEROBIC      glucose and fat are broken down WITH oxygen: slow to get
                  going and limited by how fast oxygen arrives (VO2 max),
                  but it can go on for hours

   Every tenth of a second the model works out how much energy the
   athlete needs, and takes it from the aerobic system first, then the
   others make up the shortfall. The oxygen the aerobic system could not
   supply at the start is the OXYGEN DEFICIT; the extra oxygen breathed
   afterwards to restore PC and remove lactate is EPOC.

   UNITS: power in watts per kg of body mass (W/kg); 1 ml of oxygen
   releases about 20.9 J, so 60 ml/kg/min of oxygen = 20.9 W/kg.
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
/* A drawn person (appearance only). J holds the joints in canvas pixels: head (centre), neck, hip, and for each side
   elbow/hand (eL, hL, eR, hR) and knee/foot (kL, fL, kR, fR). Limbs on the far side (L) are drawn first and a little
   darker, so the figure looks solid. o: { s: size (head radius), shirt, shorts, skin, legs (skin colour of the legs), hair, shoes, ground: y of the floor } */
function person(c, J, o = {}) {
  const s = o.s || 12, shirt = o.shirt || "#3d7bd9", shorts = o.shorts || "#1d2b4a", skin = o.skin || "#e0ac85", hair = o.hair || "#3b2a1f", shoe = o.shoes || "#f2f4f8";
  if (o.ground != null) LOOK.blob(c, (J.fL[0] + J.fR[0]) / 2, o.ground + 2, Math.abs(J.fL[0] - J.fR[0]) / 2 + s * 1.4, s * 0.45, 0.4);
  c.lineCap = "round"; c.lineJoin = "round";
  const limb = (a, b, d, col, wd) => { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.stroke(); };
  const legSkin = o.legs || skin, leg = (k, f, dark) => { limb(J.hip, k, f, LOOK.shade(legSkin, dark ? -0.25 : 0), s * 0.62); c.strokeStyle = LOOK.shade(shorts, dark ? -0.2 : 0); c.lineWidth = s * 0.8; c.beginPath(); c.moveTo(J.hip[0], J.hip[1]); c.lineTo(J.hip[0] + (k[0] - J.hip[0]) * 0.55, J.hip[1] + (k[1] - J.hip[1]) * 0.55); c.stroke(); c.fillStyle = LOOK.shade(shoe, dark ? -0.25 : 0); c.beginPath(); c.ellipse(f[0] + s * 0.2, f[1], s * 0.42, s * 0.24, 0, 0, 6.2832); c.fill(); };
  const arm = (e, h, dark) => { limb(J.neck, e, h, LOOK.shade(skin, dark ? -0.25 : 0), s * 0.48); c.strokeStyle = LOOK.shade(shirt, dark ? -0.22 : 0); c.lineWidth = s * 0.62; c.beginPath(); c.moveTo(J.neck[0], J.neck[1] + s * 0.25); c.lineTo(J.neck[0] + (e[0] - J.neck[0]) * 0.55, J.neck[1] + s * 0.25 + (e[1] - J.neck[1] - s * 0.25) * 0.55); c.stroke(); };
  leg(J.kL, J.fL, true); arm(J.eL, J.hL, true);
  // torso: a thick rounded stroke from neck to hip in the shirt colour, with a lighter stripe for roundness
  c.strokeStyle = shirt; c.lineWidth = s * 1.15; c.beginPath(); c.moveTo(J.neck[0], J.neck[1] + s * 0.2); c.lineTo(J.hip[0], J.hip[1] - s * 0.1); c.stroke();
  c.strokeStyle = LOOK.shade(shirt, 0.22); c.lineWidth = s * 0.35; c.beginPath(); c.moveTo(J.neck[0] - s * 0.2, J.neck[1] + s * 0.35); c.lineTo(J.hip[0] - s * 0.2, J.hip[1] - s * 0.3); c.stroke();
  leg(J.kR, J.fR, false); arm(J.eR, J.hR, false);
  // head: shaded skin, hair on top
  const [hx, hy] = J.head; c.strokeStyle = LOOK.shade(skin, -0.2); c.lineWidth = s * 0.5; c.beginPath(); c.moveTo(J.neck[0], J.neck[1] + s * 0.3); c.lineTo(hx, hy); c.stroke(); LOOK.ball(c, hx, hy, s, skin); c.fillStyle = hair; c.beginPath(); c.arc(hx, hy - s * 0.1, s * 1.02, Math.PI * 1.05, Math.PI * 1.95); c.quadraticCurveTo(hx, hy - s * 0.55, hx - s * 0.98, hy - s * 0.32); c.fill();
  c.lineCap = "butt";
}
const J_PER_ML = 20.9, REST = 3.5;
const LACK = { prod: 0.004, work: 0.006 };   // lactate made by aerobic work above the threshold, and taken up by working muscles (per second)              // J per ml of O2; resting oxygen use (ml/kg/min)
const ATHLETES = {
  student: { name: "untrained student", vo2: 42, lt: 0.6, pc: 1, gly: 1, sprint: 1 },
  sprinter: { name: "sprinter", vo2: 50, lt: 0.62, pc: 1.3, gly: 1.1, sprint: 1.35 },
  middle: { name: "middle-distance runner", vo2: 64, lt: 0.75, pc: 1.1, gly: 1.2, sprint: 1.15 },
  distance: { name: "distance runner", vo2: 72, lt: 0.82, pc: 1, gly: 1.4, sprint: 1 },
  games: { name: "games player", vo2: 56, lt: 0.7, pc: 1.15, gly: 1.15, sprint: 1.15 }
};
class Athlete {
  constructor(A) {
    this.A = A; this.vo2max = A.vo2 * J_PER_ML / 60;                 // W/kg at VO2 max
    this.PC0 = 300 * A.pc; this.PC = this.PC0;                         // J/kg in the phosphocreatine store
    this.atp = 40; this.ATP0 = 40;                                      // J/kg in the ATP store itself (about 2 s flat out)
    this.gly0 = 95000 * A.gly; this.gly = this.gly0;                    // J/kg of glycogen (about 90 minutes of hard running)
    this.vo2 = REST * J_PER_ML / 60; this.lac = 1; this.glyRate = 0;   // oxygen uptake (W/kg), blood lactate (mmol/L), glycolysis speed
    this.t = 0; this.def = 0; this.epoc = 0; this.done = { atp: 0, pc: 0, gly: 0, aer: 0 }; this.now = { atp: 0, pc: 0, gly: 0, aer: 0 }; this.out = 0; this.exhausted = false; this.dist = 0; this.temp = 0;
  }
  // most power the anaerobic systems can supply right now
  maxPower() { const A = this.A; return this.vo2 + 40 * A.sprint * Math.min(1, this.PC / 40) + 14 * A.gly * Math.max(0.2, 1 - (this.lac - 4) / 22) + (this.atp > 1 ? 10 : 0); }
  /* one step of dt seconds. want = power wanted (W/kg) or "max" for flat out */
  step(dt, want) {
    const A = this.A, need = want === "max" ? this.maxPower() : want;
    // ---- AEROBIC: oxygen uptake climbs towards what is needed, but takes time (a time constant of about 25 s) and cannot pass VO2 max ----
    const o2want = Math.min(this.vo2max, Math.max(REST * J_PER_ML / 60, need)) + (need > A.lt * this.vo2max ? 0.08 * (need - A.lt * this.vo2max) : 0);   // above the lactate threshold oxygen cost creeps up
    this.vo2 += (Math.min(this.vo2max, o2want) - this.vo2) * (1 - Math.exp(-dt / (want === 0 || need < this.vo2 ? 35 : 25)));
    let aer = Math.min(need, this.vo2), gap = need - aer;
    if (this.gly <= 0) { aer = Math.min(aer, 0.55 * this.vo2max); gap = need - aer; }       // no glycogen left: fat alone cannot run fast ("hitting the wall")
    // ---- what oxygen cannot cover: the oxygen deficit, met by the other systems ----
    const pcRate = Math.min(gap, 40 * A.sprint * Math.min(1, this.PC / 40)); this.PC -= pcRate * dt; gap -= pcRate;                // ATP–PC: fastest, but the store is small
    this.glyRate += ((gap > 0 ? 1 : 0) * 14 * A.gly * Math.max(0.2, 1 - (this.lac - 4) / 22) - this.glyRate) * Math.min(1, dt / 4);    // glycolysis speeds up over a few seconds, slowed by acid
    const glyP = Math.min(gap, this.glyRate); gap -= glyP; const atpP = Math.min(gap, this.atp / dt, 20); this.atp -= atpP * dt; gap -= atpP;
    // lactate: made by glycolysis, plus a little from aerobic work above the threshold; removed fastest during light exercise
    const above = Math.max(0, aer - A.lt * this.vo2max);
    this.lac += (glyP / 62.7 * 1.2 + LACK.prod * Math.pow(above, 1.5) - LACK.work * (this.lac - 1) * Math.min(1, aer / this.vo2max) - 0.0011 * (this.lac - 1) * (want > 0 && need < 0.6 * this.vo2max ? 2.2 : 1) - (aer < A.lt * this.vo2max ? 0.004 * (this.lac - 1) * aer / this.vo2max : 0)) * dt;   /* passive removal: half-life about 10 minutes; working muscles below the threshold use lactate as fuel */
    if (this.lac < 1) this.lac = 1;
    // ---- recovery: spare oxygen rebuilds ATP and PC (half-life about 30 s); this is the fast part of EPOC ----
    const spare = Math.max(0, this.vo2 - need);
    if (spare > 0) { const pcBack = Math.min(this.PC0 - this.PC, (this.PC0 - this.PC) * (1 - Math.pow(0.5, dt / (need > 0.3 * this.vo2max ? 50 : 30))) / dt), atpBack = Math.min(this.ATP0 - this.atp, 30 * dt); this.PC += pcBack * dt; this.atp += atpBack; this.epoc += spare * dt / J_PER_ML; }
    else this.def += Math.max(0, need - this.vo2) * dt / J_PER_ML;
    this.gly -= (glyP + aer * Math.min(1, 0.1 + 0.9 * Math.pow(aer / this.vo2max, 2))) * dt * (this.gly > 0 ? 1 : 0); if (this.gly < 0) this.gly = 0;      // carbohydrate's share of aerobic fuel rises with intensity
    this.out = need - gap; this.exhausted = gap > 0.5 && want === "max" ? false : gap > 0.5;
    this.now = { atp: atpP, pc: pcRate, gly: glyP, aer }; for (const k in this.now) this.done[k] += this.now[k] * dt; this.t += dt;
    this.temp += ((this.out / this.vo2max) - this.temp) * dt / 300;
    return this.out;
  }
}
// running speed (m/s) from aerobic-equivalent power (W/kg), using the ACSM running equation (VO2 = 0.2 × speed in m/min + 3.5), plus an extra cost of sprinting
const speedOf = P => { const vo2 = P * 60 / J_PER_ML; return Math.max(0, (vo2 - REST) / 0.2 / 60) / (1 + Math.max(0, vo2 - 70) / 230); };
/* An event: returns a plan, want(t, a) gives the power wanted at time t.
   race: run at a % of VO2 max, or flat out, until the distance is covered. */
const EVENTS = {
  m100: { name: "100 m", dist: 100, pace: "max" }, m400: { name: "400 m", dist: 400, pace: "max" }, m800: { name: "800 m", dist: 800, pace: 1.35 }, m1500: { name: "1500 m", dist: 1500, pace: 1.12 },
  m5000: { name: "5000 m", dist: 5000, pace: 0.95 }, marathon: { name: "marathon", dist: 42195, pace: 0.78 },
  rsa: { name: "repeated sprints (6 × 6 s, 24 s rest)", reps: 6, work: 6, rest: 24 }, pc: { name: "ATP–PC training (10 × 8 s, 40 s rest)", reps: 10, work: 8, rest: 40 }, gly: { name: "glycolytic intervals (5 × 45 s, 90 s rest)", reps: 5, work: 45, rest: 90 },
  football: { name: "football (10 minutes)", game: 600 }
};
// a seeded "game": jogging and walking with sprints at random
function gamePlan(rnd, len) { const out = []; let t = 0; while (t < len) { const r = rnd(), d = r < 0.08 ? 3 + rnd() * 4 : 6 + rnd() * 20, p = r < 0.08 ? "max" : r < 0.4 ? 0.85 : r < 0.75 ? 0.55 : 0.3; out.push([t, t + d, p]); t += d; } return out; }
function wantAt(ev, t, a, plan, cool) {
  const E = EVENTS[ev], vmax = a.vo2max;
  if (E.dist) return a.dist >= E.dist ? (cool ? cool * vmax : 0) : E.pace === "max" ? "max" : E.pace * vmax;
  if (E.reps) { const per = E.work + E.rest, k = Math.floor(t / per); if (k >= E.reps) return cool ? cool * vmax : 0; return t - k * per < E.work ? "max" : 0.15 * vmax; }
  if (E.game) { if (t >= E.game) return cool ? cool * vmax : 0; const seg = plan.find(q => t >= q[0] && t < q[1]); return seg ? (seg[2] === "max" ? "max" : seg[2] * vmax) : 0.3 * vmax; }
}
// run an event (and some recovery) without drawing
function session(ev, athlete, rnd, opts = {}) {
  const a = new Athlete(Object.assign({}, ATHLETES[athlete], opts.tweak || {})), plan = gamePlan(rnd, 700), rec = opts.recover == null ? 300 : opts.recover, dt = 0.1; let finish = null, peakLac = 1, t = 0, share = null;
  while (t < 36000) {
    const ended = finish != null; if (ended && t > finish + rec) break;
    const w = wantAt(ev, t, a, plan, opts.cool || 0), P = a.step(dt, w); if (!ended) a.dist += speedOf(P) * dt;
    if (finish == null && (EVENTS[ev].dist ? a.dist >= EVENTS[ev].dist : EVENTS[ev].reps ? t >= EVENTS[ev].reps * (EVENTS[ev].work + EVENTS[ev].rest) : t >= EVENTS[ev].game)) finish = t;
    if (opts.each) opts.each(a, t, finish); if (a.lac > peakLac) peakLac = a.lac; if (finish === t && share == null) { const tot = a.done.atp + a.done.pc + a.done.gly + a.done.aer; share = 100 * a.done.aer / tot; } t += dt;
  }
  return { a, finish, peakLac, aerShare: share };
}

// ---------------- The page ----------------
let ev = "m400", who = "student", cool = 0, speedX = 1, ath, plan, t = 0, finish = null, log = [], rnd = K.rng(Date.now() % 99991 + 31), phase = "run";
function restart() { ath = new Athlete(Object.assign({}, ATHLETES[who])); plan = gamePlan(rnd, 700); t = 0; finish = null; log = []; }
const COLS = { atp: "#ffd166", pc: "#ff8a70", gly: "#c58cff", aer: "#6fb1ff" };
const ui = K.app({
  title: "Energy Systems", subject: "Physical Education",
  blurb: "Where the energy comes from in a sprint, a marathon and a game, and how the body recovers",
  reset: () => set({}),
  levels: { std: "Standard (GCSE)", adv: "Advanced (A level)", specs: { std: "OCR GCSE (9–1) Physical Education (J587) 1.2 Physical training and the energy systems: aerobic and anaerobic exercise, EPOC, the recovery process.", adv: "OCR A level Physical Education (H555) 1.1 Energy for exercise: ATP, the ATP–PC, glycolytic and aerobic systems, the energy continuum, oxygen deficit, EPOC, OBLA and recovery." } },
  missions: [
    { title: "The 100 m", q: "A 100 m sprint, flat out. Watch the energy bar and the stores. Which system supplies most of the energy? How much oxygen does the athlete use during the race?", hint: "Almost all of it comes from the ATP store and the ATP–PC system: they are the only ones fast enough. The PC store is nearly empty by the line. The aerobic system has hardly started, because oxygen uptake takes over a minute to rise. The athlete runs almost the whole race on an oxygen deficit, repaid afterwards (EPOC).", setup() { set({ ev: "m100", who: "sprinter" }); } },
    { title: "The 400 m: why it hurts", q: "A 400 m flat out. Watch the speed, the lactate and the energy bar. When does the athlete start to slow down? Why?", hint: "PC is used up within about 10 seconds, so glycolysis takes over: fast, but making lactate and hydrogen ions. Blood lactate passes OBLA (4 mmol/L) early and climbs past 12 mmol/L; the acid slows glycolysis and the athlete fades over the last 100 m. Nobody can sprint 400 m: the trick is to ration the effort.", setup() { set({ ev: "m400", who: "middle" }); } },
    { title: "The marathon", q: "A marathon at a steady pace. Which system supplies the energy? Watch the glycogen store. What happens if it runs out? (Speed it up: 1 second is 5 minutes.)", hint: "The aerobic system supplies nearly everything, using both carbohydrate (glycogen) and fat. Lactate stays low because the pace is below the lactate threshold. If the glycogen runs out (around 30 km if the pace is too hard), fat alone cannot supply energy fast enough, and the runner is forced to slow sharply: 'hitting the wall'. Try 85% of VO₂ max.", setup() { set({ ev: "marathon", who: "distance", speed: 300 }); } },
    { title: "The energy continuum", q: "Run the 100 m, then the 800 m, then the 5000 m. For each, read off the share of the energy that came from the aerobic system at the end. Plot them (the batch run does this for you).", hint: "About 10% for the 100 m, around 50–60% for the 800 m and over 90% for the 5000 m. All three systems are always working together; what changes is the share. Events up to about 75 seconds are mainly anaerobic, longer ones mainly aerobic. This is the energy continuum.", setup() { set({ ev: "m800", who: "middle" }); } },
    { title: "Repeated sprints", q: "Six 6-second sprints with 24 seconds' rest. Watch the PC store between sprints and the speed of each sprint. Does the athlete recover fully?", hint: "PC is rebuilt during the rests, but only partly: half of it returns in about 30 seconds, all of it takes 2 to 3 minutes. So each sprint starts with less PC, uses more glycolysis, and is slower. This is what happens in football, hockey and rugby. Training raises the PC store and speeds up its recovery.", setup() { set({ ev: "rsa", who: "games" }); } },
    { title: "Recovery: oxygen debt", q: "Run the 400 m, then watch what happens after the finish. Why does the athlete go on breathing hard? How long does it take to get the PC back, and the lactate down?", hint: "Excess post-exercise oxygen consumption (EPOC). The fast part, in the first two or three minutes, restores ATP and PC and refills myoglobin. The slow part, over the next hour or so, removes lactate, brings down the heart rate, breathing and temperature. The EPOC is larger than the oxygen deficit that caused it.", setup() { set({ ev: "m400", who: "middle" }); } },
    { title: "Active or passive recovery?", q: "Run the 400 m with a passive recovery (sitting down), and note how fast the lactate falls. Then run it again with a gentle jog afterwards (cool-down at 35%).", hint: "A light jog removes lactate about twice as fast, because working muscles take it up and use it as fuel, and the raised blood flow carries it away. PC, on the other hand, recovers fastest at complete rest. So: walk or jog lightly after hard anaerobic work, rest completely between short sprints.", setup() { set({ ev: "m400", who: "middle", cool: 0 }); } },
    { title: "Training makes a difference", q: "Run the 1500 m with an untrained student, then with a middle-distance runner. Compare the times, the lactate and the share from the aerobic system.", hint: "The trained runner has a higher VO₂ max (more oxygen delivered and used each minute) and a higher lactate threshold, so a larger share of the energy comes aerobically, less lactate is made, and the race is much faster. Aerobic training improves the heart, the capillaries and the mitochondria; anaerobic training enlarges the PC store and the tolerance of lactate.", setup() { set({ ev: "m1500", who: "student" }); } },
    { lvl: "adv", title: "OBLA and pacing", q: "Run the 5000 m at 95% of VO₂ max with the distance runner, then the student at the same percentage. Watch blood lactate against the OBLA line. Why can the student not hold the pace?", hint: "OBLA (onset of blood lactate accumulation, 4 mmol/L) comes at a much lower percentage of VO₂ max in the untrained student. Above it lactate keeps rising and the race is lost. Endurance athletes train to raise their lactate threshold, and pace so as to stay just under it for as long as possible.", setup() { set({ ev: "m5000", who: "distance" }); } }
  ],
  batch: [
    { title: "The energy continuum", question: "What share of the energy comes from the aerobic system in races of different lengths?", how: "Each run: a middle-distance runner whose fitness varies by about 5%, run at a realistic pace. The result is the aerobic share of all the energy used in the race.", xLabel: "race distance (m)", yLabel: "energy from the aerobic system (%)", xs: [100, 200, 400, 800, 1500, 5000], reps: 4, yMin: 0, yMax: 100, run(x, r) { const ev = { 100: "m100", 200: "m200", 400: "m400", 800: "m800", 1500: "m1500", 5000: "m5000" }[x]; EVENTS.m200 = EVENTS.m200 || { name: "200 m", dist: 200, pace: "max" }; return session(ev, "middle", r, { recover: 0, tweak: { vo2: 64 * (1 + 0.05 * r.gauss()) } }).aerShare; }, theory: x => { const T = [[100, 10], [200, 29], [400, 43], [800, 66], [1500, 84], [5000, 94]]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const f = (Math.log(x) - Math.log(T[i - 1][0])) / (Math.log(T[i][0]) - Math.log(T[i - 1][0])); return T[i - 1][1] + f * (T[i][1] - T[i - 1][1]); } return 94; }, theoryLabel: "measured in athletes (Gastin 2001)", note: "Every race uses all the systems; only the share changes. The point where aerobic and anaerobic contribute equally is around 75 seconds of maximal effort, about 600 to 800 m." },
    { title: "How fast does PC come back?", question: "After a 10-second sprint, how much of the PC store is back after a given rest?", how: "Each run: a sprinter (PC store varying by 10%) sprints flat out for 10 s, then rests completely for the chosen time.", xLabel: "rest (seconds)", yLabel: "PC store restored (%)", xs: [0, 15, 30, 45, 60, 90, 120, 180], reps: 4, yMin: 0, yMax: 105, theory: x => 100 * (1 - Math.pow(0.5, x / 30)), theoryLabel: "half-life 30 s", run(x, r) { const a = new Athlete(Object.assign({}, ATHLETES.sprinter, { pc: 1.3 * (1 + 0.1 * r.gauss()) })); for (let t = 0; t < 10; t += 0.1) a.step(0.1, "max"); for (let t = 0; t < x; t += 0.1) a.step(0.1, 0); return 100 * a.PC / a.PC0; } },
    { title: "Active recovery and lactate", question: "Does a cool-down jog clear lactate faster than sitting still?", how: "Each run: a 400 m flat out, then 15 minutes of recovery at the chosen intensity. The result is blood lactate at the end.", xLabel: "recovery intensity (% of VO₂ max)", yLabel: "lactate after 15 minutes (mmol/L)", xs: [0, 10, 20, 30, 45, 60, 75, 85], reps: 4, yMin: 0, run: (x, r) => session("m400", "middle", r, { recover: 900, cool: x / 100, tweak: { vo2: 64 * (1 + 0.05 * r.gauss()) } }).a.lac, note: "Light exercise is best: hard enough to raise blood flow and use lactate as fuel, gentle enough not to make more. Above the lactate threshold the 'cool-down' starts adding lactate again." },
    { title: "Fitness and the 1500 m", question: "How much faster does a higher VO₂ max make a 1500 m runner?", how: "Each run: a middle-distance runner with the chosen VO₂ max runs 1500 m at 112% of VO₂ max (lactate threshold varies by ±3%).", xLabel: "VO₂ max (ml/kg/min)", yLabel: "1500 m time (s)", xs: [45, 50, 55, 60, 65, 70, 75], reps: 4, run: (x, r) => session("m1500", "middle", r, { recover: 0, tweak: { vo2: x * (1 + 0.02 * r.gauss()) } }).finish },
    { title: "Repeated sprints", question: "How does sprint speed fall over repeated sprints with short rests?", how: "Each run: a games player sprints 6 s, rests 24 s, six times. The result is the average speed of the chosen sprint.", xLabel: "sprint number", yLabel: "average speed (m/s)", xs: [1, 2, 3, 4, 5, 6], reps: 6, yMin: 0, run(x, r) { let d0 = null, d1 = null; session("rsa", "games", r, { recover: 0, tweak: { pc: 1.15 * (1 + 0.08 * r.gauss()) }, each: (a, t) => { if (Math.abs(t - (x - 1) * 30) < 0.05) d0 = a.dist; if (Math.abs(t - ((x - 1) * 30 + 6)) < 0.05) d1 = a.dist; } }); return (d1 - d0) / 6; }, note: "PC is only partly restored in 24 seconds, so each sprint relies more on glycolysis and is slower." }
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "J587 1.2", text: "Aerobic exercise uses oxygen: glucose + oxygen → energy + carbon dioxide + water. Used for long, low-to-moderate intensity activity." },
      { lvl: "std", tag: "J587 1.2", text: "Anaerobic exercise does not use oxygen: glucose → energy + lactic acid. Used for short, high-intensity activity; lactic acid causes fatigue." },
      { lvl: "std", tag: "J587 1.2", text: "EPOC (oxygen debt): the extra oxygen taken in after exercise to remove lactic acid and recover." },
      { lvl: "std", tag: "J587 1.2", text: "Recovery: cool-down (gentle exercise and stretching) helps remove lactic acid; also rehydration, nutrition (carbohydrate), ice baths and massage." },
      { lvl: "adv", tag: "H555 1.1", text: "ATP → ADP + Pi + energy (ATPase). ATP–PC system: PC → P + C + energy, coupled to resynthesise ATP (creatine kinase); 1 ATP per PC; lasts about 10 s; no fatiguing by-products." },
      { lvl: "adv", tag: "H555 1.1", text: "Glycolytic system: glucose → pyruvic acid (PFK) → lactic acid without oxygen; 2 ATP per glucose; up to about 3 minutes; lactate and H⁺ cause fatigue." },
      { lvl: "adv", tag: "H555 1.1", text: "Aerobic system: glycolysis, Krebs cycle and electron transport chain in the mitochondria; about 38 ATP per glucose; also uses fat (β-oxidation)." },
      { lvl: "adv", tag: "H555 1.1", text: "Energy continuum: all systems work together; the predominant one depends on intensity and duration. OBLA: blood lactate passing 4 mmol/L." },
      { lvl: "adv", tag: "H555 1.1", text: "Oxygen deficit: the oxygen not taken in at the start of exercise. EPOC: fast component (resynthesis of ATP and PC, myoglobin) and slow component (lactate removal, elevated ventilation, heart rate and temperature)." }
    ],
    questions: [
      { lvl: "std", marks: 3, q: "Explain why a 100 m sprinter works anaerobically.", ans: "<ul><li>The event is very short and very high intensity</li><li>Energy is needed faster than the heart and lungs can deliver oxygen</li><li>so energy is released without oxygen (anaerobic)</li></ul>" },
      { lvl: "std", marks: 2, q: "Give the word equation for aerobic respiration.", ans: "<ul><li>glucose + oxygen →</li><li>energy + carbon dioxide + water</li></ul>" },
      { lvl: "std", marks: 3, q: "Explain why a 400 m runner breathes heavily for several minutes after the race.", ans: "<ul><li>During the race not enough oxygen could be supplied, so energy was released anaerobically</li><li>Lactic acid built up</li><li>Extra oxygen (EPOC / oxygen debt) is needed to remove the lactic acid and recover</li></ul>" },
      { lvl: "std", marks: 3, q: "Describe two ways a footballer can speed up recovery after a match.", ans: "<ul><li>Cool-down: light jogging and stretching to keep blood flowing and remove lactic acid</li><li>Rehydration and refuelling with carbohydrate (to replace glycogen)</li><li>Also: ice bath, massage, rest and sleep (any two, explained)</li></ul>" },
      { lvl: "std", marks: 2, q: () => `The marathon in the simulation was run at ${Math.round(100 * (EVENTS.marathon.pace))}% of VO₂ max. Which energy system was mainly used, and why?`, ans: "<ul><li>Aerobic</li><li>The intensity is moderate and the event lasts a long time, so enough oxygen can be supplied</li></ul>" },
      { lvl: "adv", marks: 4, q: "Describe how ATP is resynthesised by the ATP–PC system, and explain why this system can only be used for about 10 seconds.", ans: "<ul><li>PC is broken down by creatine kinase: PC → P + C + energy</li><li>The energy is used to resynthesise ATP from ADP + P (a coupled reaction)</li><li>One ATP per molecule of PC; anaerobic, in the sarcoplasm</li><li>The PC store in the muscle is small and runs out in about 10 s of maximal work</li></ul>" },
      { lvl: "adv", marks: 4, q: "Explain the fast and slow components of EPOC.", ans: "<ul><li>Fast (alactacid) component: in the first 2–3 minutes; resynthesis of ATP and PC; resaturation of myoglobin with oxygen</li><li>Slow (lactacid) component: up to an hour or more</li><li>Removal of lactate (converted to pyruvate and oxidised, or to glucose / glycogen)</li><li>Maintaining raised ventilation, heart rate and body temperature</li></ul>" },
      { lvl: "adv", marks: 3, q: "Define OBLA and explain why raising it benefits an endurance athlete.", ans: "<ul><li>Onset of blood lactate accumulation: the point at which blood lactate rises sharply above about 4 mmol/L</li><li>A higher OBLA (as a % of VO₂ max) lets the athlete work at a higher intensity aerobically</li><li>without fatiguing lactate / H⁺ build-up, delaying fatigue</li></ul>" },
      { lvl: "adv", marks: 3, q: "A games player performs repeated sprints with 30 s recovery. Explain why performance declines over the sprints.", ans: "<ul><li>PC is only partly restored in 30 s (about half in 30 s; full recovery takes 2–3 minutes)</li><li>so later sprints rely more on the glycolytic system</li><li>lactate and H⁺ accumulate, causing fatigue and slower sprints</li></ul>" }
    ]
  },
  notes: `<h3>What is being modelled</h3>
<p>Every 0.1 s the model works out the power the athlete wants (watts per kg of body mass) and where it comes from.</p>
<ul><li><b>Aerobic:</b> oxygen uptake rises towards what is needed with a time constant of about 25 s, up to VO₂ max. Above the lactate threshold the oxygen cost creeps up. With no glycogen left, fat alone supplies at most 55% of VO₂ max.</li>
<li><b>The oxygen deficit</b> (what oxygen cannot cover) is met, in order, by the ATP–PC system (fast, but slowing as the PC store empties), glycolysis (speeds up over a few seconds and is slowed by acid) and the ATP store itself.</li>
<li><b>Lactate:</b> 1 mmol/L for about 63 J/kg of glycolytic energy. Removal is fastest with light exercise.</li>
<li><b>Recovery:</b> spare oxygen rebuilds PC with a half-life of about 30 s (slower if still exercising); the oxygen used for this and for lactate removal is EPOC.</li>
<li><b>Speed</b> comes from the ACSM running equation, VO₂ = 0.2 × speed (m/min) + 3.5, with an extra cost of sprinting.</li>
<li><b>Athletes</b> differ in VO₂ max (42 to 72 ml/kg/min), lactate threshold (60 to 82% of VO₂ max) and the sizes of the PC and glycogen stores.</li></ul>
<h3>Simplifications</h3>
<ul><li>Several rates are illustrative, chosen so that race times, peak lactate after a 400 m and the energy shares (Gastin, 2001) are realistic. They are not measured from any one athlete.</li>
<li>No muscle fibre types, heat, dehydration, tactics or finishing kick; the heart and lungs are not modelled separately; no feeding during a marathon.</li>
<li>Muscle and blood lactate are treated as the same; in reality blood lactate peaks a few minutes after the effort.</li>
<li>The figure on the track is a picture of the numbers, not part of the model.</li></ul>
<h3>The earlier version</h3>
<p>The previous version of this simulation, with its worksheets, is still here: <a href="original/energy-systems.html" style="color:var(--accent)">open the earlier version</a>.</p>`
});

// ---------------- Controls ----------------
const ctl = {};
let g = ui.group("The activity");
ctl.ev = K.seg(g, { label: "Race", value: "m400", options: [["m100", "100 m"], ["m400", "400 m"], ["m800", "800 m"], ["m1500", "1500 m"], ["m5000", "5000 m"]], on: v => { ev = v; ctl.ev2.set(""); ctl.ev3.set(""); restart(); } });
ctl.ev2 = K.seg(g, { value: "", options: [["marathon", "marathon"], ["football", "football"]], on: v => { ev = v; ctl.ev.set(""); ctl.ev3.set(""); restart(); } });
ctl.ev3 = K.seg(g, { label: "Interval training", value: "", options: [["rsa", "6 × 6 s"], ["pc", "10 × 8 s"], ["gly", "5 × 45 s"]], on: v => { ev = v; ctl.ev.set(""); ctl.ev2.set(""); restart(); } });
ctl.pace = K.slider(g, { label: "Pace", min: 0.5, max: 1.6, step: 0.01, value: 1.12, fmt: v => Math.round(v * 100) + "% of VO₂ max", on: v => { if (EVENTS[ev].dist && EVENTS[ev].pace !== "max") EVENTS[ev].pace = v; } });
g = ui.group("The athlete");
ctl.who = K.seg(g, { value: "student", options: Object.entries(ATHLETES).map(([k, a]) => [k, a.name.split(" ")[0]]), on: v => { who = v; restart(); } });
const whoNote = K.note(g, "");
g = ui.group("Afterwards");
ctl.cool = K.slider(g, { label: "Cool-down", min: 0, max: 0.6, step: 0.05, value: 0, fmt: v => v === 0 ? "sit down (passive)" : "jog at " + Math.round(v * 100) + "% of VO₂ max", on: v => cool = v });
let r1 = K.row(g); K.btn(r1, "↺ Start again", () => restart(), "primary");
ctl.speed = K.seg(g, { label: "Speed", value: 1, options: [[0.5, "½×"], [1, "1×"], [5, "5×"], [30, "30×"], [300, "300×"]], on: v => speedX = v });
ui.headerSpeed(ctl.speed);   // playback speed lives in the header, beside Pause and Reset
const read = K.readout(g, [["t", "time"], ["d", "distance"], ["v", "speed"], ["o2", "oxygen uptake"], ["lac", "blood lactate"], ["main", "main system now"], ["def", "oxygen deficit"], ["epoc", "EPOC so far"], ["share", "aerobic share so far"]]);
function set(o) {
  ev = o.ev || "m400"; who = o.who || "middle"; cool = o.cool || 0; speedX = o.speed || 1;
  ctl.ev.set(["m100", "m400", "m800", "m1500", "m5000"].includes(ev) ? ev : ""); ctl.ev2.set(["marathon", "football"].includes(ev) ? ev : ""); ctl.ev3.set(["rsa", "pc", "gly"].includes(ev) ? ev : ""); ctl.who.set(who); ctl.cool.set(cool); ctl.speed.set(speedX); restart();
}

// ---------------- Drawing: the athlete on the track, and the three systems as fuel tanks ----------------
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
function figure(c, x, y, s, ph, eff, red) {   // a running athlete: stride follows speed, the legs glow red with acid
  const k = Math.sin(ph), k2 = Math.cos(ph), lean = 0.12 + 0.15 * eff;
  const hip = [x, y - 46 * s], neck = [x + lean * 40 * s, y - 86 * s];
  // each limb: two segments at angles ang1 (upper) and ang2 (lower) from straight down; returns [knee or elbow, foot or hand]
  const jt = (a, L1, L2, ang1, ang2) => { const k1 = [a[0] + Math.sin(ang1) * L1 * s, a[1] + Math.cos(ang1) * L1 * s]; return [k1, [k1[0] + Math.sin(ang2) * L2 * s, k1[1] + Math.cos(ang2) * L2 * s]]; };
  const [kL, fL] = jt(hip, 24, 24, -0.9 * eff * k, -0.9 * eff * k - 1.1 * eff * Math.max(0, k2) - 0.1), [eL, hL] = jt(neck, 18, 18, 0.9 * eff * k + 0.2, 0.9 * eff * k - 1.2);
  const [kR, fR] = jt(hip, 24, 24, 0.9 * eff * k, 0.9 * eff * k - 1.1 * eff * Math.max(0, -k2) - 0.1), [eR, hR] = jt(neck, 18, 18, -0.9 * eff * k + 0.2, -0.9 * eff * k - 1.2);
  // leg colour: normal skin, turning red as lactate builds up
  const legs = `rgb(${Math.round(224 + 31 * red)},${Math.round(172 - 110 * red)},${Math.round(133 - 80 * red)})`;
  person(c, { head: [neck[0] + lean * 10 * s, neck[1] - 13 * s], neck, hip, eL, hL, eR, hR, kL, fL, kR, fR }, { s: 9 * s, shirt: "#2f6fd6", shorts: "#14213d", legs, shoes: "#ffd166", ground: y });
}
/* The stadium behind the track: rows of seats with spectators, drawn once into a tile that repeats as it scrolls */
const STAND = LOOK.sprite("stand", 240, 64, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#16213a"); gr.addColorStop(1, "#24314f"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const cols = ["#e05a6a", "#6fb1ff", "#ffd166", "#cfd8ea", "#7ee787", "#c4a1ff"];
  for (let row = 0; row < 3; row++) { const yy = 16 + row * 17; g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, yy + 6, w, 4);
    for (let i = 0; i < 12; i++) { const xx = (i * 20 + row * 7) % w + 6, col = cols[(i * 5 + row * 3) % 6];
      g.fillStyle = col; g.beginPath(); g.ellipse(xx, yy + 5, 6, 5, 0, Math.PI, 0); g.fill();          // shoulders in team colours
      LOOK.ball(g, xx, yy - 3, 3.6, ["#e0ac85", "#8d5a3b", "#c68b63", "#f1c9a5"][(i + row) % 4]); } }
});
let stride = 0;
function draw(dt) {
  const c = cv.ctx, w = cv.w, h = cv.h, a = ath, v = speedOf(a.out), eff = K.clamp(v / 9, 0, 1), red = K.clamp((a.lac - 2) / 12, 0, 1);
  const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, "#0f1b33"); sky.addColorStop(1, "#1a2440"); c.fillStyle = sky; c.fillRect(0, 0, w, h);
  // the track scrolls past at the athlete's speed
  const ty = h * 0.48, tw0 = w * 0.55;
  const tg = c.createLinearGradient(0, ty, 0, ty + 46); tg.addColorStop(0, "#9c4532"); tg.addColorStop(1, "#7a3022"); c.fillStyle = tg; c.fillRect(0, ty, tw0, 46);   // the track, lit from above
  c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 2; for (const yy of [ty, ty + 46]) { c.beginPath(); c.moveTo(0, yy); c.lineTo(tw0, yy); c.stroke(); }
  const off = (a.dist * 22) % 80; c.strokeStyle = "rgba(255,255,255,.35)"; for (let x = -off; x < tw0; x += 80) { c.beginPath(); c.moveTo(x, ty + 2); c.lineTo(x, ty + 44); c.stroke(); }
  const gg = c.createLinearGradient(0, ty + 46, 0, ty + 76); gg.addColorStop(0, "#2d6a3a"); gg.addColorStop(1, "#1b4226"); c.fillStyle = gg; c.fillRect(0, ty + 46, tw0, 30);
  // the crowd in the stand scrolls past more slowly (it is further away)
  const so = ((a.dist * 4) % 240 + 240) % 240; c.save(); c.beginPath(); c.rect(0, ty - 64, tw0, 64); c.clip(); for (let x = -so; x < tw0; x += 240) c.drawImage(STAND, x, ty - 64, 240, 64); c.restore();
  c.fillStyle = "#3a4c6c"; c.fillRect(0, ty - 3, tw0, 3);   // the barrier between stand and track
  stride += dt * (2 + v * 1.1); figure(c, w * 0.26, ty + 38, 1.25, stride, v > 0.3 ? 0.35 + eff * 0.65 : 0.05, red);
  if (a.exhausted) { c.fillStyle = "#ffb060"; c.font = "600 13px Segoe UI,sans-serif"; c.textAlign = "center"; c.fillText("can't keep this up", w * 0.26, ty - 120); }
  // breath clouds grow with oxygen uptake
  const br = a.vo2 / a.vo2max; for (let k = 0; k < 6; k++) { const ph2 = (performance.now() / 1000 * (1 + 2 * br) + k / 6) % 1; c.fillStyle = `rgba(220,230,255,${0.25 * (1 - ph2) * br})`; c.beginPath(); c.arc(w * 0.26 + 30 + ph2 * 50, ty - 82 - ph2 * 10, 4 + ph2 * 10 * br, 0, 6.3); c.fill(); }
  // ---- the fuel tanks ----
  const tx = w * 0.6, tw = (w - tx - 30) / 4, th = h * 0.44, tyy = 40;
  const tanks = [["atp", "ATP store", a.atp / a.ATP0, "2 s"], ["pc", "PC store", a.PC / a.PC0, "10 s"], ["gly", "glycogen", a.gly / a.gly0, "90 min"], ["aer", "oxygen", a.vo2 / a.vo2max, "VO₂ max"]];
  tanks.forEach(([k, name, f, life], i) => { const x = tx + i * tw + 6, bw = tw - 14; LOOK.card(c, x, tyy, bw, th, { r: 10, fill: "#121a2b", stroke: "#3a4c6c", lw: 1.5, gloss: false });
    // the fuel: a liquid with a lighter surface, then a glass highlight down the left side of the tank
    const ff = K.clamp(f, 0, 1), fy = tyy + 3 + (th - 6) * (1 - ff), fh = (th - 6) * ff;
    if (fh > 0.5) { const lg = c.createLinearGradient(x, 0, x + bw, 0); lg.addColorStop(0, LOOK.shade(COLS[k], 0.15)); lg.addColorStop(0.5, COLS[k]); lg.addColorStop(1, LOOK.shade(COLS[k], -0.3)); c.globalAlpha = .9; LOOK.rr(c, x + 3, fy, bw - 6, fh, 7); c.fillStyle = lg; c.fill(); c.fillStyle = LOOK.shade(COLS[k], 0.4); c.fillRect(x + 5, fy, bw - 10, Math.min(3, fh)); c.globalAlpha = 1; }
    c.fillStyle = "rgba(255,255,255,.08)"; LOOK.rr(c, x + 5, tyy + 6, 6, th - 12, 3); c.fill();
    const flow = a.now[k] / Math.max(1, a.out); if (flow > 0.02) { c.fillStyle = COLS[k]; c.beginPath(); c.moveTo(x + bw / 2 - 8, tyy + th + 6); c.lineTo(x + bw / 2 + 8, tyy + th + 6); c.lineTo(x + bw / 2, tyy + th + 6 + 10 + 22 * flow); c.fill(); }
    c.fillStyle = "#eef2f8"; c.font = "600 12px Segoe UI,sans-serif"; c.textAlign = "center"; c.fillText(name, x + bw / 2, tyy - 8); c.fillStyle = "#aab6cc"; c.font = "11px Segoe UI,sans-serif"; c.fillText(k === "aer" ? Math.round(100 * f) + "% of VO₂ max" : Math.round(100 * f) + "% full", x + bw / 2, tyy + th + 50); });
  // where the energy is coming from right now
  const by = tyy + th + 84, bwid = w - tx - 30, tot = a.now.atp + a.now.pc + a.now.gly + a.now.aer || 1; let bx = tx + 6; c.font = "11px Segoe UI,sans-serif"; c.textAlign = "left"; c.fillStyle = "#cfd8ea"; c.fillText("where the energy is coming from now", tx + 6, by - 6);
  LOOK.shadow(c, bx, by, bwid, 18, 6); c.save(); LOOK.rr(c, bx, by, bwid, 18, 6); c.clip(); c.fillStyle = "#121a2b"; c.fillRect(bx, by, bwid, 18);
  for (const k of ["atp", "pc", "gly", "aer"]) { const ww = bwid * a.now[k] / tot; c.fillStyle = COLS[k]; c.fillRect(bx, by, ww, 18); bx += ww; }
  c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(tx + 6, by, bwid, 6); c.restore();
  // lactate thermometer with OBLA
  const lx = 30, lh = h * 0.3, ly = 50, lf = K.clamp(a.lac / 20, 0, 1); LOOK.card(c, lx, ly, 22, lh, { r: 11, fill: "#121a2b", stroke: "#3a4c6c", gloss: false }); const lcol = `rgb(${Math.round(120 + 135 * red)},${Math.round(200 - 140 * red)},120)`; LOOK.rr(c, lx + 4, ly + lh - (lh - 8) * lf - 4, 14, (lh - 8) * lf, 6); c.fillStyle = lcol; c.fill(); LOOK.ball(c, lx + 11, ly + lh + 4, 13, lcol);   // a thermometer bulb
  const oy = ly + lh - (lh - 8) * 4 / 20 - 4; c.strokeStyle = "#ffd166"; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(lx - 4, oy); c.lineTo(lx + 30, oy); c.stroke(); c.setLineDash([]); c.fillStyle = "#ffd166"; c.font = "10.5px Segoe UI,sans-serif"; c.fillText("OBLA", lx + 32, oy + 4); c.fillStyle = "#eef2f8"; c.font = "600 12px Segoe UI,sans-serif"; c.fillText("lactate " + a.lac.toFixed(1), lx - 4, ly - 10);
  // progress
  const E = EVENTS[ev]; c.fillStyle = "#eef2f8"; c.font = "600 15px Segoe UI,sans-serif"; c.textAlign = "left"; c.fillText(E.name + " · " + ATHLETES[who].name, 90, h - 60);
  c.font = "13px Segoe UI,sans-serif"; c.fillStyle = "#cfd8ea"; c.fillText(finish != null ? "finished in " + fmt(finish) + " · now recovering (" + fmt(t - finish) + ")" : E.dist ? Math.round(a.dist) + " m of " + E.dist + " m · " + fmt(t) : fmt(t), 90, h - 40);
}
const fmt = s => s < 60 ? s.toFixed(1) + " s" : Math.floor(s / 60) + " min " + String(Math.floor(s % 60)).padStart(2, "0") + " s";
const chE = K.chart(ui.dock, { title: "Energy from each system", xLabel: "time (s)", yLabel: "W/kg", yMin: 0 });
const chO = K.chart(ui.dock, { title: "Oxygen: deficit and EPOC", xLabel: "time (s)", yLabel: "ml/kg/min", yMin: 0 });

// ---------------- The loop ----------------
let frame = 0;
ui.run(dt => {
  const steps = Math.min(400, Math.round(dt * speedX / 0.1) || 1), h = speedX >= 30 ? Math.min(0.5, dt * speedX / steps) : 0.1;
  for (let k = 0; k < steps; k++) {
    if (finish != null && t > finish + 1800) { ui.setPlaying(false); break; }
    const want = wantAt(ev, t, ath, plan, cool), P = ath.step(h, want); if (finish == null) ath.dist += speedOf(P) * h;
    const E = EVENTS[ev]; if (finish == null && (E.dist ? ath.dist >= E.dist : E.reps ? t >= E.reps * (E.work + E.rest) : t >= E.game)) finish = t;
    t += h; if (!log.length || t - log[log.length - 1][0] >= Math.max(0.2, (finish || t) / 400)) { log.push([t, ath.now.atp, ath.now.pc, ath.now.gly, ath.now.aer, ath.vo2 * 60 / J_PER_ML, Math.min(ath.out, 60) * 60 / J_PER_ML, ath.lac]); if (log.length > 1500) log = log.filter((q, i) => i % 2 === 0); }
  }
}, dt => {
  draw(ui.playing ? Math.min(dt, 0.1) * Math.min(speedX, 2) : 0); if (frame++ % 6) return;
  const a = ath, tot = a.done.atp + a.done.pc + a.done.gly + a.done.aer || 1, xMax = Math.max(10, t);
  // stacked energy supply
  const st = (k) => log.map(q => [q[0], q.slice(1, 1 + k).reduce((s, v) => s + v, 0)]);
  chE.draw([{ pts: st(4), color: COLS.aer, type: "area", label: "aerobic" }, { pts: st(3), color: COLS.gly, type: "area", label: "glycolytic" }, { pts: st(2), color: COLS.pc, type: "area", label: "ATP–PC" }, { pts: st(1), color: COLS.atp, type: "area", label: "ATP" }], { xMin: 0, xMax, vlines: finish != null ? [{ x: finish, label: "finish" }] : [] });
  chO.draw([{ pts: log.map(q => [q[0], q[6]]), color: "#ffd166", label: "oxygen needed", dash: [5, 4] }, { pts: log.map(q => [q[0], q[5]]), color: COLS.aer, type: "area", label: "oxygen taken in", width: 2 }], { xMin: 0, xMax, yMax: a.vo2max * 60 / J_PER_ML * 2.2, hlines: [{ y: a.A.vo2, label: "VO₂ max", color: "rgba(255,255,255,.4)" }], vlines: finish != null ? [{ x: finish, label: "finish" }] : [] });
  const v = speedOf(a.out), main = Object.entries(a.now).sort((p, q) => q[1] - p[1])[0][0];
  read.set("t", fmt(t)); read.set("d", Math.round(a.dist) + " m"); read.set("v", v.toFixed(1) + " m/s"); read.set("o2", Math.round(a.vo2 * 60 / J_PER_ML) + " ml/kg/min (" + Math.round(100 * a.vo2 / a.vo2max) + "%)"); read.set("lac", a.lac.toFixed(1) + " mmol/L" + (a.lac > 4 ? " (above OBLA)" : ""));
  read.set("main", { atp: "ATP store", pc: "ATP–PC", gly: "glycolytic", aer: "aerobic" }[main]); read.set("def", a.def.toFixed(1) + " ml/kg"); read.set("epoc", a.epoc.toFixed(1) + " ml/kg"); read.set("share", Math.round(100 * a.done.aer / tot) + "%");
  const A = ATHLETES[who]; whoNote.innerHTML = `VO₂ max ${A.vo2} ml/kg/min · lactate threshold ${Math.round(A.lt * 100)}% · PC store × ${A.pc} · glycogen × ${A.gly}`;
  ctl.pace.el.style.display = EVENTS[ev].dist && EVENTS[ev].pace !== "max" ? "" : "none"; if (EVENTS[ev].dist && EVENTS[ev].pace !== "max") ctl.pace.set(EVENTS[ev].pace);
  ui.hud("");
});
set({});
ui.tip("Four fuel tanks: ATP, PC, glycogen and oxygen · the bar shows which one is supplying the muscles now", 8000);
