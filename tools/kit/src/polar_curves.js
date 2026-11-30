/* =====================================================================
   POLAR CURVES
   A point is given by its distance r from the POLE O and the angle θ
   from the INITIAL LINE (the positive x-axis):  x = r cos θ, y = r sin θ.
   A polar curve r = f(θ) is traced by an arm that turns through θ and
   stretches to length f(θ). (Edexcel takes r ≥ 0: where f(θ) < 0 nothing
   is drawn.)
     r = a(1 + cos θ)   cardioid            r = a + b cos θ   limaçon
     r = a cos nθ       rose                r = aθ            spiral
   AREA: a thin sector of angle δθ has area ≈ ½r²δθ, so the area swept
   between θ = α and θ = β is   A = ½ ∫ r² dθ  (from α to β).
   TANGENTS: parallel to the initial line where dy/dθ = 0 (y = r sin θ);
   perpendicular to it where dx/dθ = 0 (x = r cos θ).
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
const CURVES = {
  cardioid: { name: "cardioid r = a(1 + cos θ)", f: (t, q) => q.a * (1 + Math.cos(t)), range: 2 * Math.PI },
  limacon: { name: "limaçon r = a + b cos θ", f: (t, q) => q.a + q.b * Math.cos(t), range: 2 * Math.PI },
  rose: { name: "rose r = a cos nθ", f: (t, q) => q.a * Math.cos(q.n * t), range: 2 * Math.PI },
  spiral: { name: "spiral r = aθ", f: (t, q) => q.a * t / 2, range: 6 * Math.PI },
  circle: { name: "circle r = 2a cos θ", f: (t, q) => 2 * q.a * Math.cos(t), range: 2 * Math.PI },
  lemn: { name: "lemniscate r² = a² cos 2θ", f: (t, q) => { const v = q.a * q.a * Math.cos(2 * t); return v >= 0 ? Math.sqrt(v) : -1; }, range: 2 * Math.PI },
};
const rOf = (Q, t) => CURVES[Q.curve].f(t, Q);
// ½∫r² dθ, counting only r ≥ 0 (Simpson's rule with many strips: effectively exact)
function area(Q, a, b) { const n = 2000, h = (b - a) / n; let s = 0; for (let i = 0; i <= n; i++) { const r = Math.max(0, rOf(Q, a + i * h)), w = i === 0 || i === n ? 1 : i % 2 ? 4 : 2; s += w * r * r; } return 0.5 * s * h / 3; }
function sectorSum(Q, a, b, N) { const h = (b - a) / N; let s = 0; for (let i = 0; i < N; i++) { const r = Math.max(0, rOf(Q, a + (i + 0.5) * h)); s += 0.5 * r * r * h; } return s; }
// points where the tangent is parallel (dy/dθ = 0) or perpendicular (dx/dθ = 0) to the initial line
function tangents(Q) {
  const R = CURVES[Q.curve].range, out = [], N = 4000, d = 1e-5;
  const xy = t => { const r = rOf(Q, t); return r < 0 ? null : [r * Math.cos(t), r * Math.sin(t)]; };
  const dd = (t, k) => { const p = xy(t + d), m = xy(t - d); return p && m ? (p[k] - m[k]) / (2 * d) : NaN; };
  for (const [k, kind] of [[1, "par"], [0, "perp"]]) { let pt = 0.0001, pv = dd(pt, k); for (let i = 1; i <= N; i++) { const t = 0.0001 + R * i / N, v = dd(t, k); if (isFinite(v) && isFinite(pv) && pv * v < 0) { let a = pt, b = t; for (let j = 0; j < 40; j++) { const m = (a + b) / 2; dd(a, k) * dd(m, k) <= 0 ? b = m : a = m; } const tm = (a + b) / 2, p = xy(tm); if (p && Math.hypot(p[0], p[1]) > 1e-3 && !out.some(o => o.kind === kind && Math.hypot(o.p[0] - p[0], o.p[1] - p[1]) < 1e-3)) out.push({ t: tm, p, kind }); } pt = t; pv = v; } }
  return out;
}

// ---------------- State ----------------
const DEF = { curve: "cardioid", a: 2, b: 1, n: 3, al: 0, be: 90, N: 12, showArea: true, showSec: true, showTan: false, speed: 1 };
const P = Object.assign({}, DEF);
let th = 0;
const rad = d => d * Math.PI / 180;

// ---------------- The page ----------------
const ui = K.app({
  title: "Polar Curves", subject: "Further Mathematics",
  blurb: "An arm turns through θ and stretches to r = f(θ): cardioids, limaçons, roses and spirals, areas from ½∫r² dθ, and tangents parallel and perpendicular to the initial line",
  reset: () => { th = 0; },
  levels: { std: "Curves and areas (9FM0)", adv: "Tangents (9FM0)", specs: {
    std: "Pearson Edexcel A level Further Mathematics (9FM0) Core Pure 2, polar coordinates: converting between polar and Cartesian, sketching curves r = f(θ) (cardioids, limaçons, roses, spirals, circles), and the area enclosed, A = ½∫r² dθ. (Polar coordinates are not in AS 8FM0.)",
    adv: "Pearson Edexcel A level Further Mathematics (9FM0) Core Pure 2: tangents to polar curves parallel to the initial line (dy/dθ = 0, with y = r sin θ) and perpendicular to it (dx/dθ = 0, with x = r cos θ), and areas between two curves." } },
  missions: [
    { title: "Tracing a cardioid", q: "Watch the arm turn. At which θ is r largest? Where does the curve pass through the pole?", hint: "r = a(1 + cos θ) is largest (2a) at θ = 0 and zero at θ = π, where the cardioid has its cusp at the pole.", setup: () => set({ curve: "cardioid" }) },
    { title: "Area of a cardioid", q: "Shade from θ = 0 to 2π. Compare the sector sum with ½∫r² dθ. What is the area when a = 2?", hint: "½∫a²(1 + cos θ)² dθ over 0 to 2π = 3πa²/2 = 6π ≈ 18.85 for a = 2. The sectors (thin triangles) approach it as N grows.", setup: () => set({ curve: "cardioid", al: 0, be: 360, N: 24 }) },
    { title: "Limaçons: dimple or loop?", q: "r = a + b cos θ with a = 2. Change b from 0.5 to 2. When does the curve get a dimple? When does it touch the pole?", hint: "b < a/2 (here b < 1): convex, egg-shaped; a/2 < b < a: a dimple; b = a: a cardioid (touches the pole). With r ≥ 0 only, for b > a parts of θ are missing.", setup: () => set({ curve: "limacon", a: 2, b: 0.5 }) },
    { title: "Roses", q: "r = a cos nθ. Count the petals for n = 2, 3, 4, 5. What is the rule?", hint: "With Edexcel's r ≥ 0, n petals for each n (the negative-r half is not drawn). (If negative r is allowed, even n gives 2n petals.) Each petal spans an angle π/n.", setup: () => set({ curve: "rose", n: 3 }) },
    { title: "One petal's area", q: "r = 2 cos 3θ: shade one petal, from −π/6 to π/6 (−30° to 30°). Find its area.", hint: "½∫4cos²3θ dθ from −π/6 to π/6 = π/3 ≈ 1.047. Use cos²3θ = ½(1 + cos 6θ).", setup: () => set({ curve: "rose", a: 2, n: 3, al: -30, be: 30, N: 10 }) },
    { title: "Spiral", q: "r = aθ/2. How far apart are successive turns? Does the area grow steadily?", hint: "Each turn adds aπ to r, so the turns are evenly spaced (Archimedean spiral). Area grows like θ³: ½∫(aθ/2)² dθ = a²θ³/24.", setup: () => set({ curve: "spiral", a: 1, al: 0, be: 720 }) },
    { lvl: "adv", title: "Tangents parallel to the initial line", q: "Cardioid: show the tangent points. Where is the tangent parallel to the initial line? Check dy/dθ = 0 with y = a(1 + cos θ) sin θ.", hint: "dy/dθ = a(cos θ + cos 2θ) = 0 gives cos θ = ½ (θ = ±π/3) or cos θ = −1 (the pole). So the top and bottom of the cardioid are at θ = ±π/3, r = 3a/2.", setup: () => set({ curve: "cardioid", showTan: true, showArea: false }) },
    { lvl: "adv", title: "Tangents perpendicular to the initial line", q: "Limaçon r = 2 + 1.5 cos θ: where is the tangent perpendicular to the initial line? How many such points are there?", hint: "dx/dθ = 0 where x = r cos θ has a turning point: at θ = 0 (the far right) and at the points on either side of the dimple, and the far left. The yellow squares mark them.", setup: () => set({ curve: "limacon", a: 2, b: 1.5, showTan: true, showArea: false }) },
  ],
  batch: [
    { title: "Sectors approaching the area", question: "For the cardioid (a = 2) from θ = 0 to π/2, how far is the sum of N midpoint sectors from ½∫r² dθ?", how: "Exact calculation; the exact area is a²(3π/8 + 1).", xLabel: "number of sectors N", yLabel: "|sector sum − area|", xs: [2, 4, 6, 8, 12, 16, 24], reps: 1, yMin: 0, theory: N => 0.411 / (N * N), theoryLabel: "≈ 0.411/N²", run: N => Math.abs(sectorSum(Object.assign({}, DEF), 0, Math.PI / 2, N) - 4 * (3 * Math.PI / 8 + 1)), note: "The error falls like 1/N² (midpoint sectors). Area is the limit of the sum of ½r²δθ: this is where ½∫r² dθ comes from." },
    { title: "Random points inside a cardioid", question: "Throw random points into the square −1 ≤ x ≤ 3, −2 ≤ y ≤ 2. What fraction land inside r = 1 + cos θ?", how: "Each run: 400 random points; a point is inside if its distance from O is less than 1 + cos θ at its angle.", yLabel: "fraction inside", reps: 300, bins: 24, theory: (3 * Math.PI / 2) / 16, theoryLabel: "(3π/2) ÷ 16", run: (x, r) => { let k = 0; for (let i = 0; i < 400; i++) { const px = -1 + 4 * r(), py = -2 + 4 * r(); if (Math.hypot(px, py) < 1 + Math.cos(Math.atan2(py, px))) k++; } return k / 400; }, note: "A Monte Carlo check of the area 3π/2 for a = 1: the fraction is the area ratio (3π/2)/16 ≈ 0.295." },
    { title: "Area of a rose", question: "What is the total area of the rose r = cos nθ (r ≥ 0 only)?", how: "½∫r² dθ over 0 to 2π, counting only r ≥ 0. Exact calculation.", xLabel: "n", yLabel: "total area", xs: [1, 2, 3, 4, 5, 6, 7], reps: 1, yMin: 0, theory: () => Math.PI / 4, theoryLabel: "π/4 for every n", run: n => area({ curve: "rose", a: 1, n }, 0, 2 * Math.PI), note: "The same for every n: each of the n petals has area π/(4n). (Allowing negative r would double it for even n.)" },
    { title: "Spiral area grows like θ³", question: "How much area has r = θ/2 swept out after angle θ?", how: "½∫(θ/2)² dθ, exact calculation.", xLabel: "turns", yLabel: "area swept", xs: [0.5, 1, 1.5, 2, 2.5, 3], reps: 1, yMin: 0, theory: k => (2 * Math.PI * k) ** 3 / 24, theoryLabel: "θ³/24", run: k => area({ curve: "spiral", a: 1 }, 0, 2 * Math.PI * k), note: "The swept area includes the overlapping earlier turns: it counts every region once per pass of the arm." },
    { title: "Average distance from the pole", question: "Pick a random angle θ. On average, how far is the cardioid r = 2(1 + cos θ) from the pole?", how: "Each run: the mean r over 100 random angles.", yLabel: "mean r", reps: 300, bins: 20, theory: 2, theoryLabel: "a", run: (x, r) => { let s = 0; for (let i = 0; i < 100; i++) s += 2 * (1 + Math.cos(2 * Math.PI * r())); return s / 100; }, note: "The average of cos θ over a full turn is 0, so the mean r is a. (The mean of r² is 3a²/2, which is why the area is 3πa²/2.)" },
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "CP2", text: "x = r cos θ, y = r sin θ, r² = x² + y², tan θ = y/x. Edexcel uses r ≥ 0 and usually 0 ≤ θ < 2π or −π < θ ≤ π." },
      { lvl: "std", tag: "CP2", text: "Cardioid r = a(1 + cos θ); limaçon r = a + b cos θ (egg-shaped if a ≥ 2b, dimpled if b < a < 2b); rose r = a cos nθ; spiral r = aθ; circle r = 2a cos θ (centre (a, 0))." },
      { lvl: "std", tag: "CP2", text: "Area enclosed between θ = α and θ = β: A = ½∫ r² dθ. Use cos²θ = ½(1 + cos 2θ). For a region between two curves, subtract areas, finding where they meet." },
      { lvl: "adv", tag: "CP2", text: "Tangent parallel to the initial line: dy/dθ = 0 where y = r sin θ. Perpendicular: dx/dθ = 0 where x = r cos θ. Check that r is not zero (the pole) at the answer." },
    ],
    questions: [
      { lvl: "std", marks: 5, q: "Find the area enclosed by the cardioid r = a(1 + cos θ).", ans: "<ul><li>A = ½∫₀^{2π} a²(1 + 2cos θ + cos²θ) dθ</li><li>cos²θ = ½(1 + cos 2θ)</li><li>= ½a²[θ + 2 sin θ + ½θ + ¼ sin 2θ]₀^{2π}</li><li>= ½a² × 3π</li><li>= 3πa²/2</li></ul>" },
      { lvl: "std", marks: 2, q: "Convert the polar equation r = 4 cos θ to Cartesian form and describe the curve.", ans: "<ul><li>r² = 4r cos θ, so x² + y² = 4x</li><li>(x − 2)² + y² = 4: a circle, centre (2, 0), radius 2</li></ul>" },
      { lvl: "std", marks: 3, q: () => `For the curve ${CURVES[P.curve].name.split(" ").slice(-4).join(" ")} with a = ${P.a}${P.curve === "limacon" ? ", b = " + P.b : ""}${P.curve === "rose" ? ", n = " + P.n : ""}, find the area between θ = ${P.al}° and θ = ${P.be}°.`, ans: () => `<ul><li>A = ½∫ r² dθ from ${(rad(P.al)).toFixed(4)} to ${(rad(P.be)).toFixed(4)} radians</li><li>= ${area(P, rad(P.al), rad(P.be)).toFixed(4)}</li></ul>` },
      { lvl: "adv", marks: 5, q: "Find the points on r = a(1 + cos θ) where the tangent is parallel to the initial line.", ans: "<ul><li>y = a(1 + cos θ) sin θ = a(sin θ + ½ sin 2θ)</li><li>dy/dθ = a(cos θ + cos 2θ) = 0</li><li>2cos²θ + cos θ − 1 = 0, (2cos θ − 1)(cos θ + 1) = 0</li><li>cos θ = ½: θ = ±π/3, r = 3a/2 (cos θ = −1 is the pole)</li><li>points (3a/2, π/3) and (3a/2, −π/3)</li></ul>" },
    ]
  },
  notes: `<h3>What the page does</h3><ul><li>The arm turns at a steady rate; the curve is drawn wherever r ≥ 0. The chart shows r against θ, which helps when sketching.</li><li>The shaded area between α and β is split into N thin sectors (triangles from the pole, using r at the middle of each); their total approaches ½∫r² dθ (computed by Simpson's rule with 2000 strips).</li><li>Tangent points are found by numerically locating where dy/dθ or dx/dθ changes sign.</li></ul>
<h3>Conventions and simplifications</h3><ul><li>r ≥ 0 only (the Edexcel convention). Some textbooks allow negative r, which draws extra loops.</li><li>Angles on the sliders are in degrees for convenience; all calculus uses radians.</li></ul>`,
});

const C = {};
let g = ui.group("Curve");
C.curve = K.seg(g, { value: "cardioid", options: Object.entries(CURVES).map(([k, v]) => [k, v.name]), on: v => { P.curve = v; th = 0; showCtl(); } });
C.a = K.slider(g, { label: "a", min: 0.5, max: 3, step: 0.25, value: 2, on: v => P.a = v });
C.b = K.slider(g, { label: "b", min: 0, max: 3, step: 0.25, value: 1, on: v => P.b = v });
C.n = K.slider(g, { label: "n", min: 1, max: 8, step: 1, value: 3, on: v => P.n = v });
C.speed = K.slider(g, { label: "Arm speed", min: 0.2, max: 4, step: 0.2, value: 1, fmt: v => v.toFixed(1) + "×", on: v => P.speed = v });
ui.headerSpeed(C.speed);   // playback speed lives in the header, beside Pause and Reset
g = ui.group("Area ½∫r² dθ");
C.showArea = K.toggle(g, { label: "Shade the area from α to β", value: true, on: v => P.showArea = v });
C.al = K.slider(g, { label: "α", min: -180, max: 360, step: 5, value: 0, unit: "°", on: v => P.al = Math.min(v, P.be) });
C.be = K.slider(g, { label: "β", min: -180, max: 1080, step: 5, value: 90, unit: "°", on: v => P.be = Math.max(v, P.al) });
C.showSec = K.toggle(g, { label: "Show the thin sectors", value: true, on: v => P.showSec = v });
C.N = K.slider(g, { label: "Number of sectors N", min: 1, max: 100, step: 1, value: 12, on: v => P.N = v });
C.showTan = K.toggle(ui.group("Tangents (A level)"), { label: "Mark tangents parallel (●) and perpendicular (■) to the initial line", value: false, on: v => P.showTan = v });
const read = K.readout(ui.group("Numbers"), [["pt", "Arm now"], ["xy", "Cartesian (x, y)"], ["A", "Area ½∫r² dθ"], ["S", "Sum of N sectors"]]);
function showCtl() { C.b.el.style.display = P.curve === "limacon" ? "" : "none"; C.n.el.style.display = P.curve === "rose" ? "" : "none"; C.showTan.el.parentNode.style.display = ui.level === "adv" ? "" : "none"; }
function set(o) { Object.assign(P, DEF, o); if (o.showTan && ui.setLevel && ui.level !== "adv") ui.setLevel("adv"); for (const k of ["a", "b", "n", "speed", "al", "be", "N"]) C[k].set(P[k]); for (const k of ["curve", "showArea", "showSec", "showTan"]) C[k].set(P[k]); th = 0; showCtl(); }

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
const chA = K.chart(ui.dock, { title: "r against θ (dashed: where f(θ) < 0, not drawn)", xLabel: "θ (degrees)", yLabel: "r" });
const chB = K.chart(ui.dock, { title: "Sector sum approaching the area", xLabel: "number of sectors N", yLabel: "area" });
const TX = (c, s, x, y, col = "#c9d4ea", al = "left", f = "12px") => { c.fillStyle = col; c.font = f + " Segoe UI,system-ui,sans-serif"; c.textAlign = al; c.fillText(s, x, y); };
let zoom = null, lastDraw = performance.now();   // the zoom shown on screen, gliding towards the one the curve needs
function draw() {
  const c = cv.ctx, w = cv.w, h = cv.h; c.fillStyle = "#0b1222"; c.fillRect(0, 0, w, h);
  const R = CURVES[P.curve].range; let rmax = 0.5; for (let i = 0; i <= 720; i++) rmax = Math.max(rmax, rOf(P, R * i / 720));
  // the zoom glides (K.ease.follow) when a new curve or setting needs a different size: picture only, every number is exact
  const now = performance.now(), dts = Math.min(0.1, (now - lastDraw) / 1000); lastDraw = now;
  const uT = Math.min(w, h) * 0.44 / rmax, oxT = w / 2 - (P.curve === "cardioid" || P.curve === "circle" || P.curve === "limacon" ? rmax * uT * 0.35 : 0);
  zoom = zoom ? { u: K.ease.follow(zoom.u, uT, dts, 0.35), ox: K.ease.follow(zoom.ox, oxT, dts, 0.35) } : { u: uT, ox: oxT };
  const u = zoom.u, ox = zoom.ox, oy = h / 2, S = (r, t) => [ox + r * Math.cos(t) * u, oy - r * Math.sin(t) * u];
  // polar grid: circles and rays every 30°
  c.strokeStyle = "#16203a"; const step = rmax > 4 ? 1 : 0.5; for (let r = step; r <= rmax * 1.05; r += step) { c.beginPath(); c.arc(ox, oy, r * u, 0, 6.3); c.stroke(); }
  for (let k = 0; k < 12; k++) { const [x, y] = S(rmax * 1.05, k * Math.PI / 6); c.beginPath(); c.moveTo(ox, oy); c.lineTo(x, y); c.stroke(); TX(c, (k * 30) + "°", ox + (rmax * 1.12) * u * Math.cos(k * Math.PI / 6), oy - (rmax * 1.12) * u * Math.sin(k * Math.PI / 6) + 4, "#5d6e93", "center", "10px"); }
  c.strokeStyle = "#5d6e93"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + rmax * 1.1 * u, oy); c.stroke(); c.lineWidth = 1; TX(c, "initial line", ox + rmax * 1.1 * u, oy + 16, "#8fa0bf", "right", "11px"); TX(c, "O", ox - 12, oy + 14, "#fff");
  // the area and its sectors
  if (P.showArea) {
    const a = rad(P.al), b = rad(P.be);
    c.fillStyle = "rgba(90,209,255,.2)"; c.beginPath(); c.moveTo(ox, oy); for (let i = 0; i <= 400; i++) { const t = a + (b - a) * i / 400, r = Math.max(0, rOf(P, t)), [x, y] = S(r, t); c.lineTo(x, y); } c.closePath(); c.fill();
    if (P.showSec) { const hh = (b - a) / P.N; c.strokeStyle = "rgba(255,230,109,.7)"; c.fillStyle = "rgba(255,230,109,.12)"; for (let i = 0; i < P.N; i++) { const r = Math.max(0, rOf(P, a + (i + 0.5) * hh)); c.beginPath(); c.moveTo(ox, oy); c.arc(ox, oy, r * u, -(a + i * hh), -(a + (i + 1) * hh), true); c.closePath(); c.fill(); c.stroke(); } }
  }
  // the curve itself, drawn up to the arm's current angle
  c.strokeStyle = "#ffb454"; c.lineWidth = 2.6; c.beginPath(); let pen = false; for (let i = 0; i <= 1500; i++) { const t = R * i / 1500; if (t > th) break; const r = rOf(P, t); if (r < 0) { pen = false; continue; } const [x, y] = S(r, t); pen ? c.lineTo(x, y) : c.moveTo(x, y); pen = true; } c.stroke(); c.lineWidth = 1;
  const r = rOf(P, th), [ax, ay] = S(Math.max(0, r), th); c.strokeStyle = "#fff"; c.lineWidth = 2; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ax, ay); c.stroke(); c.lineWidth = 1; LOOK.ball(c, ax, ay, 5.5, r >= 0 ? "#ffffff" : "#ff6b81");   /* the moving point, a shaded ball */
  c.strokeStyle = "#ffe66d"; c.beginPath(); c.arc(ox, oy, 26, 0, -(th % (2 * Math.PI)), true); c.stroke();
  if (P.showTan && ui.level === "adv") for (const q of tangents(P)) { const [x, y] = [ox + q.p[0] * u, oy - q.p[1] * u]; c.fillStyle = q.kind === "par" ? "#7ee787" : "#ffe66d"; if (q.kind === "par") { c.beginPath(); c.arc(x, y, 6, 0, 6.3); c.fill(); c.strokeStyle = "#7ee787"; c.beginPath(); c.moveTo(x - 40, y); c.lineTo(x + 40, y); c.stroke(); } else { c.fillRect(x - 5, y - 5, 10, 10); c.strokeStyle = "#ffe66d"; c.beginPath(); c.moveTo(x, y - 40); c.lineTo(x, y + 40); c.stroke(); } }
  ui.hud(`θ = ${(th * 180 / Math.PI).toFixed(0)}°  (${th.toFixed(3)} rad)<br>r = ${r >= 0 ? r.toFixed(3) : "negative: not drawn"}`);
}
function panels() {
  const r = rOf(P, th); read.set("pt", `(${r >= 0 ? r.toFixed(3) : "–"}, ${(th * 180 / Math.PI).toFixed(0)}°)`); read.set("xy", r >= 0 ? `(${(r * Math.cos(th)).toFixed(3)}, ${(r * Math.sin(th)).toFixed(3)})` : "–");
  const a = rad(P.al), b = rad(P.be), A = area(P, a, b); read.set("A", A.toFixed(5)); read.set("S", sectorSum(P, a, b, P.N).toFixed(5));
  const R = CURVES[P.curve].range, pos = [], neg = []; for (let i = 0; i <= 360; i++) { const t = R * i / 360, v = rOf(P, t); (v >= 0 ? pos : neg).push([t * 180 / Math.PI, v]); }
  chA.draw([{ pts: pos.length ? (() => { const o = []; for (let i = 0; i <= 360; i++) { const t = R * i / 360, v = rOf(P, t); o.push([t * 180 / Math.PI, v >= 0 ? v : NaN]); } return o; })() : [], color: K.cssVar("--s1"), label: "r = f(θ)" }, { pts: (() => { const o = []; for (let i = 0; i <= 360; i++) { const t = R * i / 360; o.push([t * 180 / Math.PI, P.curve === "lemn" ? NaN : CURVES[P.curve].f(t, P)]); } return o; })(), color: K.cssVar("--muted"), dash: [3, 4] }], { hlines: [{ y: 0 }], vlines: [{ x: th * 180 / Math.PI }] });
  const S = []; for (let N = 1; N <= 60; N++) S.push([N, sectorSum(P, a, b, N)]); chB.draw([{ pts: S, color: K.cssVar("--s5"), label: "sector sum" }, { pts: S, type: "dots", r: 2, color: K.cssVar("--s5") }], { hlines: [{ y: A, color: K.cssVar("--s2"), label: "½∫r² dθ" }], vlines: [{ x: P.N }] });
}
let frame = 0;
ui.run(dt => { th += dt * P.speed * 0.9; if (th > CURVES[P.curve].range + 1) th = 0; }, () => { draw(); if (frame++ % 5 === 0) panels(); });
ui.onLevel = () => showCtl();
set({});
ui.tip("The white arm turns through θ and stretches to length r. Shade an area to see it split into thin sectors.", 7000);
