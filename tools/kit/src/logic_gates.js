/* =====================================================================
   LOGIC GATES AND CIRCUITS
   A logic gate takes binary inputs (0 or 1) and gives a binary output:
     NOT  X = NOT A                 AND  X = A AND B   (1 only if both 1)
     OR   X = A OR B (1 if either)  XOR  X = A XOR B   (1 if different)
     NAND X = NOT (A AND B)         NOR  X = NOT (A OR B)
   A TRUTH TABLE lists the output for every combination of inputs
   (2ⁿ rows for n inputs). Circuits combine gates; a logic expression
   describes the same thing in words or Boolean algebra.
   HALF ADDER: Sum = A XOR B, Carry = A AND B.
   FULL ADDER: adds A, B and a carry in; chaining n of them makes an
   n-bit RIPPLE-CARRY adder (each carry ripples to the next column).
   NAND (or NOR) alone can build every other gate: they are UNIVERSAL.
   An SR FLIP-FLOP (two cross-coupled NOR gates) has feedback: its
   output depends on what happened before, so it can store one bit.
   A KARNAUGH MAP lays out a truth table so that neighbouring cells
   differ in one input; grouping 1s gives a simplified expression.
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
// ---------------- 1. Gate logic ----------------
const OPS = { AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b, NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b), NOT: a => 1 - a };
// Each circuit: inputs, gates {id, op, ins, x, y} (positions 0–1 across the stage), outputs [name, signal, x, y]
const CIRC = {
  gate: { name: "one gate", inputs: ["A", "B"], gates: [{ id: "X", op: "AND", ins: ["A", "B"], x: 0.55, y: 0.5 }], outputs: [["X", "X", 0.85, 0.5]], expr: () => `X = A ${P.gop} B` },
  expr: { name: "X = (A AND B) OR NOT C", inputs: ["A", "B", "C"], gates: [{ id: "g1", op: "AND", ins: ["A", "B"], x: 0.4, y: 0.33 }, { id: "g2", op: "NOT", ins: ["C"], x: 0.4, y: 0.72 }, { id: "X", op: "OR", ins: ["g1", "g2"], x: 0.66, y: 0.5 }], outputs: [["X", "X", 0.88, 0.5]], expr: () => "X = (A AND B) OR (NOT C)", kmap: "X" },
  half: { name: "half adder", inputs: ["A", "B"], gates: [{ id: "S", op: "XOR", ins: ["A", "B"], x: 0.55, y: 0.32 }, { id: "Cout", op: "AND", ins: ["A", "B"], x: 0.55, y: 0.7 }], outputs: [["Sum", "S", 0.85, 0.32], ["Carry", "Cout", 0.85, 0.7]], expr: () => "Sum = A XOR B,  Carry = A AND B" },
  full: { name: "full adder", inputs: ["A", "B", "Cin"], gates: [{ id: "x1", op: "XOR", ins: ["A", "B"], x: 0.36, y: 0.25 }, { id: "a1", op: "AND", ins: ["A", "B"], x: 0.36, y: 0.6 }, { id: "S", op: "XOR", ins: ["x1", "Cin"], x: 0.62, y: 0.3 }, { id: "a2", op: "AND", ins: ["x1", "Cin"], x: 0.62, y: 0.55 }, { id: "Cout", op: "OR", ins: ["a2", "a1"], x: 0.8, y: 0.66 }], outputs: [["Sum", "S", 0.92, 0.3], ["Carry out", "Cout", 0.94, 0.66]], expr: () => "Sum = A XOR B XOR Cin,  Cout = (A AND B) OR ((A XOR B) AND Cin)", kmap: "Cout" },
  nandxor: { name: "XOR from 4 NANDs", inputs: ["A", "B"], gates: [{ id: "n1", op: "NAND", ins: ["A", "B"], x: 0.36, y: 0.5 }, { id: "n2", op: "NAND", ins: ["A", "n1"], x: 0.58, y: 0.3 }, { id: "n3", op: "NAND", ins: ["n1", "B"], x: 0.58, y: 0.7 }, { id: "X", op: "NAND", ins: ["n2", "n3"], x: 0.78, y: 0.5 }], outputs: [["X", "X", 0.92, 0.5]], expr: () => "X = A XOR B, made only of NAND gates" },
  sr: { name: "SR flip-flop (A level)", adv: true, inputs: ["S", "R"], gates: [{ id: "Qb", op: "NOR", ins: ["S", "Q"], x: 0.52, y: 0.3 }, { id: "Q", op: "NOR", ins: ["R", "Qb"], x: 0.52, y: 0.7 }], outputs: [["Q̄", "Qb", 0.85, 0.3], ["Q", "Q", 0.85, 0.7]], expr: () => "two cross-coupled NOR gates: S sets Q to 1, R resets Q to 0, S = R = 0 holds", seq: true },
  adder4: { name: "4-bit adder (A level)", adv: true, ripple: true },
};
// evaluate a circuit; for the flip-flop, repeat until the outputs settle (feedback)
function evaluate(Cc, inp, prev) {
  const v = Object.assign({}, prev || {}, inp); for (const g of Cc.gates) if (v[g.id] == null) v[g.id] = 0;
  for (let k = 0; k < (Cc.seq ? 8 : 1); k++) for (const g of Cc.gates) { const op = g.id === "X" && Cc === CIRC.gate ? P.gop : g.op; const a = v[g.ins[0]], b = v[g.ins[1]]; v[g.id] = op === "NOT" ? OPS.NOT(a) : OPS[op](a, b); }
  return v;
}
// 4-bit ripple-carry adder: returns sum bits, carries, and how far the carry rippled
function ripple(A, B, n = 4) { const s = [], c = [0]; for (let i = 0; i < n; i++) { const a = (A >> i) & 1, b = (B >> i) & 1; s.push(a ^ b ^ c[i]); c.push((a & b) | ((a ^ b) & c[i])); } return { s, c, value: s.reduce((t, bit, i) => t + (bit << i), 0) + (c[n] << n) }; }
/* Exact expected longest carry chain for random n-bit numbers. Each column independently GENERATES a carry (a = b = 1, chance ¼),
   PROPAGATES one (a ≠ b, chance ½) or KILLS it (a = b = 0, chance ¼). Track the chance of each (current run, longest so far). */
function expectedLongestChain(n) {
  let dist = new Map([["0,0", 1]]);
  for (let i = 0; i < n; i++) { const nx = new Map(), add = (run, best, p) => { const k = run + "," + Math.max(best, run); nx.set(k, (nx.get(k) || 0) + p); };
    for (const [k, p] of dist) { const [run, best] = k.split(",").map(Number); add(1, best, p / 4); add(run > 0 ? run + 1 : 0, best, p / 2); add(0, best, p / 4); }
    dist = nx; }
  let e = 0; for (const [k, p] of dist) e += +k.split(",")[1] * p; return e;
}
function longestCarryChain(A, B, n) { let best = 0, run = 0, carry = 0; for (let i = 0; i < n; i++) { const a = (A >> i) & 1, b = (B >> i) & 1; const gen = a & b, prop = a ^ b; if (gen) { run = 1; } else if (prop && carry) run++; else run = 0; carry = gen | (prop & carry); best = Math.max(best, run); } return best; }

// ---------------- 2. State ----------------
const DEF = { circ: "gate", gop: "AND", A: 0, B: 0, C: 0, Cin: 0, S: 0, R: 0, n1: 5, n2: 9, kmap: false };
const P = Object.assign({}, DEF);
let state = {}, history = [];
const inputsOf = () => { const Cc = CIRC[P.circ], o = {}; for (const k of Cc.inputs || []) o[k] = P[k] | 0; return o; };

// ---------------- 3. The page ----------------
const ui = K.app({
  title: "Logic Gates and Circuits", subject: "Computer Science",
  blurb: "Click the inputs: gates, truth tables and logic expressions, half and full adders, XOR from NAND gates, a flip-flop that remembers, a ripple-carry adder and Karnaugh maps",
  reset: () => set({ circ: P.circ }),
  levels: { std: "AS Level (9618)", adv: "A Level (9618)", specs: {
    std: "Cambridge International AS & A Level Computer Science 9618 (AS) topic 3.2: the logic gates NOT, AND, OR, NAND, NOR and XOR, their symbols and truth tables; constructing truth tables and logic circuits from a problem statement or logic expression, and writing logic expressions from circuits and truth tables.",
    adv: "Cambridge International AS & A Level Computer Science 9618 (A Level) topic 15.2: half adder and full adder circuits, SR and JK flip-flops (the role of feedback), Boolean algebra (De Morgan's laws) and Karnaugh maps to simplify expressions." } },
  missions: [
    { title: "Meet the gates", q: "Choose each gate in turn and click A and B through all four combinations. Which gate outputs 1 only when the inputs are different?", hint: "XOR. AND needs both, OR needs at least one, NAND and NOR are AND and OR followed by NOT. Every row of the truth table lights up as you try it.", setup: () => set({ circ: "gate", gop: "XOR" }) },
    { title: "From expression to truth table", q: "X = (A AND B) OR NOT C. Fill in the 8-row truth table yourself, then check by clicking the inputs.", hint: "X = 1 whenever C = 0 (four rows), and also when A = B = 1 with C = 1. So X = 0 only for C = 1 and not (A AND B): three rows.", setup: () => set({ circ: "expr" }) },
    { title: "Adding two bits", q: "Use the half adder. What are Sum and Carry for 1 + 1? Why do we need two outputs?", hint: "1 + 1 = 10 in binary: Sum 0, Carry 1. One bit cannot hold the answer 2, so the carry goes to the next column.", setup: () => set({ circ: "half", A: 1, B: 1 }) },
    { title: "A full adder", q: "The full adder also adds a carry in. Check A = 1, B = 1, Cin = 1. Why is a full adder needed for multi-bit numbers?", hint: "1 + 1 + 1 = 11 in binary: Sum 1, Carry 1. Every column except the first must also add the carry from the column to its right.", setup: () => set({ circ: "full", A: 1, B: 1, Cin: 1 }) },
    { title: "NAND is universal", q: "Four NAND gates build an XOR. Check every row. Why do chip makers like NAND gates?", hint: "It matches A XOR B in every row. Any circuit can be built from NAND gates alone, so a whole chip can use one simple, fast gate design.", setup: () => set({ circ: "nandxor" }) },
    { lvl: "adv", title: "A circuit that remembers", q: "SR flip-flop: set S = 1 then back to 0. What is Q? Then R = 1 then back to 0. What does S = R = 0 do?", hint: "S = 1 sets Q = 1, and Q STAYS 1 after S returns to 0 (feedback holds it). R resets Q to 0. S = R = 0 keeps the last value: one bit of memory. S = R = 1 is not allowed (both outputs 0).", setup: () => set({ circ: "sr" }) },
    { lvl: "adv", title: "Ripple-carry adder", q: "Add 7 + 9 with the 4-bit adder. Follow the carries. What goes wrong with 9 + 9?", hint: "0111 + 1001 = 10000: the carry ripples through every column. 9 + 9 = 18 needs 5 bits: the carry out of the last column is overflow for a 4-bit result.", setup: () => set({ circ: "adder4", n1: 7, n2: 9 }) },
    { lvl: "adv", title: "Karnaugh map", q: "Show the K-map for the full adder's carry. Group the 1s in pairs. What simplified expression do you get?", hint: "Three pairs: AB, A·Cin and B·Cin, so Cout = AB + A·Cin + B·Cin (the 'majority' function: 1 when at least two inputs are 1).", setup: () => set({ circ: "full", kmap: true }) },
  ],
  batch: [
    { title: "Does the adder add? (A level)", question: "For random 4-bit numbers, does the ripple-carry adder's 5-bit output equal A + B?", how: "Each run: 50 random pairs; records the fraction correct.", yLabel: "fraction correct", reps: 100, bins: 5, lo: 0.5, hi: 1.05, theory: 1, theoryLabel: "always", run: (x, r) => { let k = 0; for (let i = 0; i < 50; i++) { const a = r.int(16), b = r.int(16); if (ripple(a, b).value === a + b) k++; } return k / 50; }, note: "Always correct, because each full adder implements the column-addition rule exactly. This is a check of the logic, like testing a program." },
    { title: "How far does the carry ripple? (A level)", question: "Adding two random n-bit numbers, what is the longest run of columns a carry passes through?", how: "Each point: 200 random additions; the mean longest carry chain.", xLabel: "bits n", yLabel: "mean longest carry chain", xs: [4, 8, 12, 16, 20, 24, 30], reps: 4, yMin: 0, theory: n => expectedLongestChain(n), theoryLabel: "exact expectation (≈ log₂ n − 0.8)", run: (n, r) => { let s = 0; for (let i = 0; i < 200; i++) { let A = 0, B = 0; for (let k = 0; k < n; k++) { if (r() < 0.5) A |= 1 << k; if (r() < 0.5) B |= 1 << k; } s += longestCarryChain(A, B, n); } return s / 200; }, note: "Usually short (it grows only like log₂ n: the theory line is the exact average, worked out from the chances that each column generates, passes on or stops a carry), but a ripple-carry adder must wait for the worst case (n columns), which is why fast processors use carry-lookahead adders." },
    { title: "Does the flip-flop remember? (A level)", question: "Send random pulses to an SR flip-flop. After each, is Q equal to the last command (set or reset)?", how: "Each run: 40 random pulses (S, R or neither, never both); fraction of times Q matches the last set/reset.", yLabel: "fraction remembered", reps: 100, bins: 5, lo: 0.5, hi: 1.05, theory: 1, theoryLabel: "always", run: (x, r) => { let v = evaluate(CIRC.sr, { S: 0, R: 1 }); v = evaluate(CIRC.sr, { S: 0, R: 0 }, v); let last = 0, ok = 0; for (let i = 0; i < 40; i++) { const u = r(), S = u < 0.33 ? 1 : 0, R = u > 0.66 ? 1 : 0; v = evaluate(CIRC.sr, { S, R }, v); v = evaluate(CIRC.sr, { S: 0, R: 0 }, v); if (S) last = 1; if (R) last = 0; if (v.Q === last) ok++; } return ok / 40; }, note: "The feedback loop keeps Q steady when S = R = 0: a 1-bit memory cell, the basis of registers and static RAM." },
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "3.2", text: "NOT inverts; AND is 1 only if all inputs are 1; OR is 1 if any input is 1; XOR is 1 if the inputs differ; NAND = NOT AND; NOR = NOT OR. A truth table with n inputs has 2ⁿ rows." },
      { lvl: "std", tag: "3.2", text: "To draw a circuit from an expression, work from the innermost brackets out; to write an expression from a circuit, work from the inputs to the output, labelling each gate's output." },
      { lvl: "adv", tag: "15.2", text: "Half adder: S = A XOR B, C = A AND B. Full adder: S = A XOR B XOR Cin, Cout = AB + Cin(A XOR B). Full adders chained give a ripple-carry adder." },
      { lvl: "adv", tag: "15.2", text: "SR flip-flop: S = 1 sets Q = 1; R = 1 resets Q = 0; S = R = 0 keeps Q (memory, through feedback); S = R = 1 is invalid. A JK flip-flop removes the invalid state (J = K = 1 toggles) and is clocked." },
      { lvl: "adv", tag: "15.2", text: "Boolean algebra: A + AB = A; De Morgan: NOT(A AND B) = NOT A OR NOT B, NOT(A OR B) = NOT A AND NOT B. Karnaugh maps: group 1s in rectangles of 1, 2, 4 or 8 (wrapping round the edges) to simplify." },
    ],
    questions: [
      { lvl: "std", marks: 4, q: "Complete the truth table for X = (A AND B) OR NOT C.", ans: "<ul><li>C = 0: X = 1 in all four rows</li><li>C = 1: X = A AND B</li><li>so X = 0 for ABC = 001, 011, 101</li><li>X = 1 for the other five rows</li></ul>" },
      { lvl: "std", marks: 2, q: () => `Write the output X of the ${CIRC[P.circ].name} for the inputs on screen (${(CIRC[P.circ].inputs || []).map(k => k + " = " + (P[k] | 0)).join(", ")}).`, ans: () => { const Cc = CIRC[P.circ]; if (Cc.ripple) return ""; const v = evaluate(Cc, inputsOf(), state); return `<ul>${Cc.outputs.map(o => `<li>${o[0]} = ${v[o[1]]}</li>`).join("")}</ul>`; } },
      { lvl: "std", marks: 4, q: "A greenhouse alarm X sounds if the temperature is too high (T = 1) and the window is closed (W = 0), or if the heater is faulty (H = 1). Write a logic expression for X and draw the circuit.", ans: "<ul><li>X = (T AND NOT W) OR H (2: one for each part)</li><li>circuit: W through a NOT gate; that and T into an AND gate (1)</li><li>the AND output and H into an OR gate giving X (1)</li></ul>" },
      { lvl: "std", marks: 2, q: "Complete the truth table for a NOR gate and state how it is related to the OR gate.", ans: "<ul><li>A B X: 0 0 1, 0 1 0, 1 0 0, 1 1 0 (1)</li><li>NOR = NOT (A OR B): every output of OR is inverted (1)</li></ul>" },
      { lvl: "adv", marks: 3, q: "Use De Morgan's laws and Boolean algebra to simplify NOT(NOT A AND NOT B) AND A.", ans: "<ul><li>De Morgan: NOT(NOT A AND NOT B) = A OR B (1)</li><li>(A + B)·A = A·A + A·B = A + AB (1)</li><li>= A (absorption) (1)</li></ul>" },
      { lvl: "adv", marks: 3, q: "Explain the purpose of feedback in an SR flip-flop and what happens when S = R = 0.", ans: "<ul><li>each NOR gate's output is an input to the other</li><li>so the outputs hold each other in place</li><li>when S = R = 0 the flip-flop keeps its previous state: it stores one bit</li></ul>" },
      { lvl: "adv", marks: 3, q: "Use a Karnaugh map to simplify the full adder carry Cout (1 for ABCin = 011, 101, 110, 111).", ans: "<ul><li>K-map with three overlapping pairs</li><li>pairs AB, A·Cin and B·Cin</li><li>Cout = AB + ACin + BCin</li></ul>" },
    ]
  },
  notes: `<h3>What the page does</h3><ul><li>Click an input (left) to toggle it. Wires and gates glow when they carry a 1. The truth table row for the current inputs is highlighted.</li><li>Combinational circuits are evaluated gate by gate from inputs to outputs. The flip-flop repeats the evaluation until the outputs settle, starting from its previous state, which is what lets it remember.</li><li>The 4-bit adder is shown as four full adders (each built as in the full adder view).</li></ul>
<h3>Simplifications</h3><ul><li>Gates switch instantly; real gates have a propagation delay (which limits how fast a ripple-carry adder can work).</li><li>The SR flip-flop is unclocked; in a computer flip-flops are usually clocked (such as the JK or D flip-flop).</li><li>Inputs are perfect 0s and 1s; real voltages are only close to them.</li></ul>`,
});

// ---------------- 4. Controls ----------------
const C = {};
let g = ui.group("Circuit");
C.circ = K.seg(g, { value: "gate", options: Object.entries(CIRC).map(([k, v]) => [k, v.name]), on: v => set({ circ: v }) });
C.gop = K.seg(g, { label: "Gate", value: "AND", options: ["NOT", "AND", "OR", "XOR", "NAND", "NOR"].map(k => [k, k]), on: v => { P.gop = v; } });
C.kmap = K.toggle(g, { label: "Show the Karnaugh map (A level)", value: false, on: v => P.kmap = v });
const ga = ui.group("4-bit numbers");
C.n1 = K.slider(ga, { label: "A", min: 0, max: 15, step: 1, value: 5, fmt: v => `${v} = ${v.toString(2).padStart(4, "0")}`, on: v => P.n1 = v });
C.n2 = K.slider(ga, { label: "B", min: 0, max: 15, step: 1, value: 9, fmt: v => `${v} = ${v.toString(2).padStart(4, "0")}`, on: v => P.n2 = v });
const read = K.readout(ui.group("Now"), [["in", "Inputs"], ["out", "Outputs"], ["ex", "Expression"]]);
function showCtl() { const Cc = CIRC[P.circ]; C.gop.el.style.display = P.circ === "gate" ? "" : "none"; C.kmap.el.style.display = ui.level === "adv" && Cc.kmap ? "" : "none"; ga.style.display = Cc.ripple ? "" : "none"; C.circ.el.querySelectorAll("button").forEach((b, i) => b.style.display = !Object.values(CIRC)[i].adv || ui.level === "adv" ? "" : "none"); }
function set(o) { Object.assign(P, DEF, o); const Cc = CIRC[P.circ]; if ((Cc.adv || P.kmap) && ui.setLevel && ui.level !== "adv") ui.setLevel("adv"); C.circ.set(P.circ); C.gop.set(P.gop); C.kmap.set(P.kmap); C.n1.set(P.n1); C.n2.set(P.n2); state = Cc.seq ? evaluate(Cc, { S: 0, R: 1 }) : {}; if (Cc.seq) state = evaluate(Cc, { S: 0, R: 0 }, state); history = []; showCtl(); }

// ---------------- 5. Drawing ----------------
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
const ON = "#ffb454", OFF = "#4a5670";
let hits = [];
// standard gate symbols, size s, centred at (x, y); returns input and output pin positions
function gateShape(c, op, x, y, s, on) {
  const w = s * 1.2, h = s, x0 = x - w / 2, y0 = y - h / 2; c.lineWidth = 2.5; c.strokeStyle = on ? ON : "#9fb0cf"; c.fillStyle = on ? "rgba(255,180,84,.15)" : "#121b30"; c.beginPath();
  const bubble = op === "NAND" || op === "NOR" || op === "NOT";
  if (op === "AND" || op === "NAND") { c.moveTo(x0, y0); c.lineTo(x0 + w * 0.5, y0); c.arc(x0 + w * 0.5, y, h / 2, -Math.PI / 2, Math.PI / 2); c.lineTo(x0, y0 + h); c.closePath(); }
  else if (op === "NOT") { c.moveTo(x0, y0); c.lineTo(x0 + w * 0.85, y); c.lineTo(x0, y0 + h); c.closePath(); }
  else { c.moveTo(x0, y0); c.quadraticCurveTo(x0 + w * 0.6, y0, x0 + w, y); c.quadraticCurveTo(x0 + w * 0.6, y0 + h, x0, y0 + h); c.quadraticCurveTo(x0 + w * 0.3, y, x0, y0); }
  { const fs = c.fillStyle; LOOK.blob(c, x + 3, y + h * 0.62, w * 0.6, h * 0.12, 0.45); const gg = c.createLinearGradient(0, y0, 0, y0 + h); gg.addColorStop(0, on ? "#4a3a24" : "#22304e"); gg.addColorStop(1, on ? "#2a2014" : "#0f1628"); c.fillStyle = gg; c.fill(); c.fillStyle = fs; } c.stroke();   /* the gate body: a soft shadow and a gentle top-lit gradient */
  if (op === "XOR") { c.beginPath(); c.moveTo(x0 - 8, y0); c.quadraticCurveTo(x0 + w * 0.3 - 8, y, x0 - 8, y0 + h); c.stroke(); }
  let ox = op === "NOT" ? x0 + w * 0.85 : x0 + w; if (bubble) { c.beginPath(); c.arc(ox + 6, y, 6, 0, 6.3); c.fillStyle = "#0b1222"; c.fill(); c.stroke(); ox += 12; }
  c.lineWidth = 1; TX(c, op, x - (op === "NOT" ? 8 : 4), y + 4, on ? ON : "#9fb0cf", "center", "600 10px");
  return { ins: op === "NOT" ? [[x0, y]] : [[x0 - (op === "XOR" ? 4 : 0), y - h * 0.27], [x0 - (op === "XOR" ? 4 : 0), y + h * 0.27]], out: [ox, y] };
}
function wire(c, a, b, on) { c.strokeStyle = on ? ON : OFF; c.lineWidth = on ? 3 : 2; c.beginPath(); c.moveTo(a[0], a[1]); const mx = (a[0] + b[0]) / 2; c.lineTo(mx, a[1]); c.lineTo(mx, b[1]); c.lineTo(b[0], b[1]); c.stroke(); c.lineWidth = 1; }
function inputBtn(c, name, x, y, v) { LOOK.card(c, x - 26, y - 16, 52, 32, { r: 8, fill: v ? ON : "#1b2a48", stroke: v ? "#fff" : "#5d6e93", lw: 2, blur: v ? 10 : 6, dy: v ? 2 : 4 }); c.lineWidth = 1;   /* a push-button switch: lit when it is 1 */ TX(c, `${name} = ${v}`, x, y + 5, v ? "#1a1000" : "#fff", "center", "600 13px"); hits.push({ x, y, name }); }
function draw() {
  const c = cv.ctx, w = cv.w, h = cv.h; c.fillStyle = "#0b1222"; c.fillRect(0, 0, w, h); hits = [];
  const Cc = CIRC[P.circ], tableW = Cc.ripple ? 0 : Math.min(300, w * 0.3), W = w - tableW - 20;
  if (Cc.ripple) return drawAdder(c, w, h);
  const inp = inputsOf(); const v = evaluate(Cc, inp, Cc.seq ? state : null); if (Cc.seq) state = v;
  const s = Math.min(70, h / 6), ix = 60, iy = k => h * (0.2 + 0.6 * (Cc.inputs.length === 1 ? 0.5 : k / (Cc.inputs.length - 1)));
  const pos = {}; Cc.inputs.forEach((k, i) => pos[k] = [ix + 30, iy(i)]);
  const pins = {}; for (const gt of Cc.gates) { const op = gt.id === "X" && P.circ === "gate" ? P.gop : gt.op; pins[gt.id] = gateShape(c, op, gt.x * W, gt.y * h, s, v[gt.id]); pos[gt.id] = pins[gt.id].out; }
  for (const gt of Cc.gates) { const op = gt.id === "X" && P.circ === "gate" ? P.gop : gt.op; const p = pins[gt.id]; const ins = op === "NOT" ? [gt.ins[0]] : gt.ins; ins.forEach((src, k) => { let a = pos[src]; if (Cc.seq && (src === "Q" || src === "Qb")) { const o = pins[src].out; c.strokeStyle = v[src] ? ON : OFF; c.lineWidth = v[src] ? 3 : 2; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(o[0] + 10, o[1]); c.lineTo(o[0] + 10, (o[1] + p.ins[k][1]) / 2); c.lineTo(p.ins[k][0] - 24, (o[1] + p.ins[k][1]) / 2); c.lineTo(p.ins[k][0] - 24, p.ins[k][1]); c.lineTo(p.ins[k][0], p.ins[k][1]); c.stroke(); c.setLineDash([]); c.lineWidth = 1; return; } wire(c, a, p.ins[k], v[src]); }); }
  for (const [nm, sig, x, y] of Cc.outputs) { const o = pins[sig].out; wire(c, o, [x * W - 18, y * h], v[sig]); if (v[sig]) K.fx.stamp(c, K.fx.glow(ON, 18, { halo: 2, core: 0.3 }), x * W, y * h); LOOK.disc(c, x * W, y * h, 18, v[sig] ? ON : "#1b2a48", { stroke: "#fff" });   /* the output lamp glows when it is 1 */ TX(c, v[sig], x * W, y * h + 5, v[sig] ? "#1a1000" : "#fff", "center", "600 15px"); TX(c, nm, x * W, y * h - 26, "#c9d4ea", "center", "600 13px"); }
  Cc.inputs.forEach((k, i) => inputBtn(c, k, ix, iy(i), inp[k]));
  TX(c, Cc.expr(), 20, h - 16, "#ffd166", "left", "600 13px");
  // the truth table (or the flip-flop's history), and optionally the K-map
  const tx = w - tableW, rows = 1 << Cc.inputs.length, cols = Cc.inputs.concat(Cc.outputs.map(o => o[0])), cw = Math.min(56, tableW / cols.length), rh = Math.min(24, (h - 150) / (rows + 1)), T0 = 106;
  if (Cc.seq) { TX(c, "S R → Q", tx, 110, "#c9d4ea", "left", "600 13px"); TX(c, "S=1: set · R=1: reset · 0 0: hold · 1 1: not allowed", tx, 130, "#8fa0bf", "left", "11px"); history.slice(-14).forEach((hh, i) => TX(c, `${hh}`, tx, 156 + i * 20, "#c9d4ea", "left", "13px Consolas,monospace,")); }
  else if (!(P.kmap && Cc.kmap && ui.level === "adv")) {
    cols.forEach((nm, j) => TX(c, nm, tx + j * cw + cw / 2, T0 - 6, j < Cc.inputs.length ? "#5ad1ff" : "#ffb454", "center", "600 12px"));
    for (let r = 0; r < rows; r++) { const ins = {}; Cc.inputs.forEach((k, i) => ins[k] = (r >> (Cc.inputs.length - 1 - i)) & 1); const vv = evaluate(Cc, ins); const cur = Cc.inputs.every(k => ins[k] === inp[k]); if (cur) { c.fillStyle = "rgba(255,180,84,.2)"; c.fillRect(tx - 4, T0 + r * rh, cols.length * cw + 8, rh); } cols.forEach((nm, j) => { const val = j < Cc.inputs.length ? ins[nm] : vv[Cc.outputs[j - Cc.inputs.length][1]]; TX(c, val, tx + j * cw + cw / 2, T0 + r * rh + rh * 0.7, cur ? "#fff" : j < Cc.inputs.length ? "#9fb0cf" : "#ffd9a0", "center", "13px Consolas,monospace,"); }); }
  } else {   // Karnaugh map: rows A, columns B Cin (Gray code 00 01 11 10)
    const out = Cc.kmap, gray = [0, 1, 3, 2], cs = Math.min(56, tableW / 5), x0 = tx + 40, y0 = 140; const names = Cc.inputs;
    TX(c, `K-map for ${Cc.outputs.find(o => o[1] === out)[0]}`, tx, 104, "#ffd166", "left", "600 13px"); TX(c, `${names[1]}${names[2]}`, x0 + 2 * cs, y0 - 22, "#5ad1ff", "center", "600 12px"); TX(c, names[0], x0 - 24, y0 + cs, "#5ad1ff", "center", "600 12px");
    gray.forEach((gc, j) => TX(c, gc.toString(2).padStart(2, "0"), x0 + j * cs + cs / 2, y0 - 6, "#8fa0bf", "center", "12px"));
    for (let a = 0; a < 2; a++) { TX(c, a, x0 - 10, y0 + a * cs + cs / 2 + 4, "#8fa0bf", "right", "12px"); gray.forEach((gc, j) => { const ins = { [names[0]]: a, [names[1]]: gc >> 1, [names[2]]: gc & 1 }, val = evaluate(Cc, ins)[out], cur = names.every(k => ins[k] === inp[k]); c.fillStyle = cur ? "rgba(255,180,84,.35)" : val ? "rgba(126,231,135,.18)" : "#121b30"; c.fillRect(x0 + j * cs, y0 + a * cs, cs - 2, cs - 2); TX(c, val, x0 + j * cs + cs / 2, y0 + a * cs + cs / 2 + 6, val ? "#7ee787" : "#5d6e93", "center", "600 18px"); }); }
    TX(c, P.circ === "full" ? "pairs: AB, A·Cin, B·Cin" : "groups: AB (a pair) and C̄ (the four cells with C = 0, wrapping round)", tx, y0 + 2 * cs + 30, "#c9d4ea", "left", "12px"); TX(c, P.circ === "full" ? "Cout = AB + A·Cin + B·Cin" : "X = AB + C̄", tx, y0 + 2 * cs + 52, "#7ee787", "left", "600 13px");
  }
  ui.hud(Cc.outputs.map(o => `${o[0]} = <b>${v[o[1]]}</b>`).join(" · "));
}
function drawAdder(c, w, h) {
  const r = ripple(P.n1, P.n2), bw = Math.min(150, (w - 120) / 4.6), x0 = w - 80 - bw, y = h * 0.45;
  TX(c, `${P.n1} + ${P.n2} = ${r.value}   (${P.n1.toString(2).padStart(4, "0")} + ${P.n2.toString(2).padStart(4, "0")} = ${r.value.toString(2).padStart(5, "0")})`, 20, 30, "#ffd166", "left", "600 15px");
  for (let i = 0; i < 4; i++) { const x = x0 - i * (bw + 26), a = (P.n1 >> i) & 1, b = (P.n2 >> i) & 1;
    LOOK.card(c, x, y - 40, bw, 80, { r: 8, fill: "#16203a", stroke: "#9fb0cf", lw: 2 }); TX(c, "full adder", x + bw / 2, y - 6, "#9fb0cf", "center", "12px"); TX(c, `column ${i} (2${"⁰¹²³"[i]})`, x + bw / 2, y + 12, "#5d6e93", "center", "11px");
    for (const [lab, val, dx] of [["A" + i, a, 0.3], ["B" + i, b, 0.7]]) { c.strokeStyle = val ? ON : OFF; c.lineWidth = 3; c.beginPath(); c.moveTo(x + bw * dx, y - 90); c.lineTo(x + bw * dx, y - 40); c.stroke(); c.lineWidth = 1; TX(c, `${lab} = ${val}`, x + bw * dx, y - 96, val ? ON : "#9fb0cf", "center", "600 13px"); }
    c.strokeStyle = r.s[i] ? ON : OFF; c.lineWidth = 3; c.beginPath(); c.moveTo(x + bw / 2, y + 40); c.lineTo(x + bw / 2, y + 90); c.stroke(); c.lineWidth = 1; TX(c, `S${i} = ${r.s[i]}`, x + bw / 2, y + 108, r.s[i] ? ON : "#9fb0cf", "center", "600 14px");
    const cin = r.c[i], cout = r.c[i + 1]; c.strokeStyle = cout ? ON : OFF; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y + 20); c.lineTo(x - 26, y + 20); c.stroke(); c.lineWidth = 1; TX(c, `C${i + 1} = ${cout}`, x - 13, y + 38, cout ? ON : "#8fa0bf", "center", "11px");
    if (i === 0) TX(c, `Cin = 0`, x + bw + 8, y + 24, "#8fa0bf", "left", "11px"); }
  const ov = r.c[4]; TX(c, ov ? "carry out of column 3 = 1: the answer needs 5 bits (overflow for a 4-bit register)" : "no carry out of column 3: the answer fits in 4 bits", 20, h - 20, ov ? "#ff9aa9" : "#7ee787", "left", "600 13px");
  ui.hud(`carries: ${r.c.slice(1).join(" ")} (columns 0→3)<br>longest carry chain: ${longestCarryChain(P.n1, P.n2, 4)} column(s)`);
}
K.pointer(cv.el, { down: p => { for (const b of hits) if (Math.abs(p.x - b.x) < 30 && Math.abs(p.y - b.y) < 20) { P[b.name] = 1 - (P[b.name] | 0); if (CIRC[P.circ].seq) { const v = evaluate(CIRC.sr, inputsOf(), state); history.push(`${P.S} ${P.R} → Q = ${v.Q}${P.S && P.R ? "  (not allowed!)" : ""}`); } } }, hover: p => cv.el.style.cursor = hits.some(b => Math.abs(p.x - b.x) < 30 && Math.abs(p.y - b.y) < 20) ? "pointer" : "default" });
function panels() {
  const Cc = CIRC[P.circ];
  if (Cc.ripple) { const r = ripple(P.n1, P.n2); read.set("in", `A = ${P.n1}, B = ${P.n2}`); read.set("out", `${r.value} = ${r.value.toString(2).padStart(5, "0")}`); read.set("ex", "four full adders, carry ripples left"); }
  else { const v = evaluate(Cc, inputsOf(), Cc.seq ? state : null); read.set("in", Cc.inputs.map(k => `${k} = ${P[k] | 0}`).join(", ")); read.set("out", Cc.outputs.map(o => `${o[0]} = ${v[o[1]]}`).join(", ")); read.set("ex", Cc.expr()); }
  // chart A: how many rows of the truth table give 1 for each gate type; chart B: carry chains for every pair of 4-bit numbers
  const gates = ["AND", "OR", "XOR", "NAND", "NOR"]; chA.opts.title = "Rows of the 2-input truth table that give 1"; chA.opts.xLabel = ""; chA.opts.yLabel = "rows out of 4"; chA.opts.xFmt = x => Math.abs(x - Math.round(x)) < 1e-6 ? gates[Math.round(x)] || "" : "";
  chA.draw([{ pts: gates.map((gn, i) => [i, [0, 1, 2, 3].filter(r => OPS[gn](r >> 1, r & 1)).length]), type: "bars", w: 0.6, color: K.cssVar("--s1") }], { xMin: -0.6, xMax: 4.6, yMin: 0, yMax: 4 });
  const hc = [0, 0, 0, 0, 0]; for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) hc[longestCarryChain(a, b, 4)]++;
  chB.opts.title = "All 256 sums of two 4-bit numbers: longest carry chain"; chB.opts.xLabel = "columns the carry passes through"; chB.opts.yLabel = "sums"; chB.draw([{ pts: hc.map((n, i) => [i, n]), type: "bars", w: 0.7, color: K.cssVar("--s0") }], { xMin: -0.6, xMax: 4.6 });
}
let frame = 0;
ui.run(() => { }, () => { draw(); if (frame++ % 8 === 0) panels(); });
ui.onLevel = v => { if (v === "std" && CIRC[P.circ].adv) set({}); showCtl(); };
set({});
ui.tip("Click the input buttons on the left to switch them between 0 and 1.", 7000);
