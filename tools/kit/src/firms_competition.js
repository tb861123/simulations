/* =====================================================================
   FIRMS, COSTS AND COMPETITION
   A firm makes the most profit at the output where the extra revenue
   from one more unit (marginal revenue, MR) equals the extra cost
   (marginal cost, MC). Whether that profit lasts depends on the market:
   with no barriers, profit attracts new firms, which push the price
   down until profits are normal (price = lowest average cost). With
   high barriers, a few firms (or one) keep the price high.

   Three views:
     * One firm: its costs and revenue, and the profit rectangle
     * Market structures: firms entering and leaving, from monopoly to
       perfect competition (each firm chooses its best output given what
       the others make: the Cournot model)
     * Price game (A level): two firms deciding to charge high or low,
       again and again (the prisoner's dilemma)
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
const whole = f => v => Math.abs(v - Math.round(v)) < 0.01 ? f(v) : "";   // label category axes only at whole numbers

// ---- one firm: cost C(q) = FC + c q + d q² (so MC rises and AC is U-shaped) ----
const FIRM = { FC: 400, c: 10, d: 0.25 };
const TC = q => FIRM.FC + FIRM.c * q + FIRM.d * q * q, MC = q => FIRM.c + 2 * FIRM.d * q, AC = q => q > 0 ? TC(q) / q : Infinity, AVC = q => FIRM.c + FIRM.d * q;
const qMinAC = Math.sqrt(FIRM.FC / FIRM.d), minAC = AC(qMinAC);    // 40 units at £30
// demand facing the firm: a price taker sees a flat AR = P; a price maker sees AR = A − B q
const AR = (q, o) => o.taker ? o.P : Math.max(0, o.A - o.B * q), MR = (q, o) => o.taker ? o.P : o.A - 2 * o.B * q;
function bestQ(o) {   // the output each objective aims for
  let q = 0;
  if (o.obj === "profit") { q = o.taker ? (o.P - FIRM.c) / (2 * FIRM.d) : (o.A - FIRM.c) / (2 * o.B + 2 * FIRM.d); }       // MR = MC
  else if (o.obj === "revenue") q = o.taker ? 120 : o.A / (2 * o.B);                                                          // MR = 0 (a price taker would sell all it could)
  else { let lo = 0, hi = 200; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (AR(m, o) >= AC(m)) lo = m; else hi = m; } q = lo; }   // sales: as many as possible without a loss (AR = AC)
  return Math.max(0, Math.min(150, q));
}

// ---- a market of identical firms (Cournot): demand P = a − b Q; each firm has the cost above plus a sunk entry cost ----
function cournot(n, a, b) { const q = (a - FIRM.c) / (b * (n + 1) + 2 * FIRM.d); const P = a - b * n * q; return { q, P, profit: (P - AVC(q)) * q - FIRM.FC, Q: n * q }; }
/* run a market for some years: entry when profits beat the entry cost, exit after losses
   o = { a (market size), b, barrier (sunk entry cost, £), legal (no entry allowed), n0 }  */
function marketYears(o, r, years) {
  let n = o.n0, hist = [];
  for (let y = 0; y < years; y++) {
    const shock = 1 + 0.04 * r.gauss(), eq = cournot(n, o.a * shock, o.b);
    hist.push({ y, n, P: eq.P, q: eq.q, profit: eq.profit });
    if (!o.legal && eq.profit > o.barrier / 10 && r() < 0.5) n += 1 + Math.min(2, Math.floor((eq.profit - o.barrier / 10) / 3000));   // big profits draw several entrants at once                 // profit beats the yearly cost of the entry investment: a new firm joins
    else if (eq.profit < 0 && n > 1 && r() < 0.6) n--;                           // losses: a firm leaves
  }
  return hist;
}

// ---- the price game: High or Low price, repeated ----
const PAY = { HH: [10, 10], HL: [2, 15], LH: [15, 2], LL: [5, 5] };     // £ thousand profit per round for (me, rival)
const STRATS = {
  cartel: { name: "Always high (cartel)", f: () => "H" },
  undercut: { name: "Always low", f: () => "L" },
  tft: { name: "Tit for tat", f: (my, th) => th.length ? th[th.length - 1] : "H" },
  grim: { name: "Grim trigger", f: (my, th) => th.includes("L") ? "L" : "H" },
  wsls: { name: "Win-stay, lose-shift", f: (my, th) => { if (!my.length) return "H"; const p = PAY[my[my.length - 1] + th[th.length - 1]][0]; return p >= 10 ? my[my.length - 1] : (my[my.length - 1] === "H" ? "L" : "H"); } },
  random: { name: "Random", f: (my, th, r) => r() < 0.5 ? "H" : "L" }
};
function match(sa, sb, rounds, err, r) {
  const A = [], B = [], sc = [0, 0], log = [];
  for (let k = 0; k < rounds; k++) {
    let a = STRATS[sa].f(A, B, r), b = STRATS[sb].f(B, A, r);
    if (r() < err) a = a === "H" ? "L" : "H"; if (r() < err) b = b === "H" ? "L" : "H";      // mistakes: a price set wrongly by accident
    A.push(a); B.push(b); const p = PAY[a + b]; sc[0] += p[0]; sc[1] += p[1]; log.push([k + 1, sc[0], sc[1]]);
  }
  return { A, B, sc, log };
}

// ---------------- The page ----------------
const P = { mode: "firm", taker: false, P: 40, A: 80, B: 0.5, obj: "profit", mkt: "perfect", a: 200, b: 0.1, barrier: 0, legal: false, sa: "tft", sb: "undercut", err: 0, rounds: 30 };
let rnd = K.rng(Date.now() % 99991 + 41), speed = 1, q = 10, dayLog = [], mk = null, game = null, gameT = 0;
const MKT = {
  perfect: { name: "Perfect competition", a: 200, b: 0.1, barrier: 0, legal: false, n0: 3, note: "Many small firms, identical products, no barriers to entry." },
  monocomp: { name: "Monopolistic competition", a: 200, b: 0.5, barrier: 500, legal: false, n0: 2, note: "Many firms with slightly different products (each faces a steeper demand), low barriers." },
  oligopoly: { name: "Oligopoly", a: 200, b: 0.5, barrier: 15000, legal: false, n0: 3, note: "A few large firms; high barriers (big sunk costs, brand loyalty)." },
  monopoly: { name: "Monopoly", a: 200, b: 0.5, barrier: 0, legal: true, n0: 1, note: "One firm; a legal barrier (a patent or licence) stops anyone else entering." }
};
// a small shop front: a striped awning in the given colour over a window and door, drawn once per colour and size
const shop = (col, n) => LOOK.sprite(`shop${col}|${n}`, n, n, g => {
  const wg = g.createLinearGradient(0, 0, 0, n); wg.addColorStop(0, "#d8dce6"); wg.addColorStop(1, "#8a93a6"); g.fillStyle = wg; g.fillRect(n * 0.06, n * 0.3, n * 0.88, n * 0.7);
  for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? "#ffffff" : col; g.fillRect(n * (0.02 + k * 0.192), n * 0.12, n * 0.192, n * 0.24); } g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(n * 0.02, n * 0.34, n * 0.96, n * 0.04);
  g.fillStyle = "#2a4a6a"; g.fillRect(n * 0.14, n * 0.48, n * 0.42, n * 0.3); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(n * 0.16, n * 0.5, n * 0.12, n * 0.26); g.fillStyle = "#4a3424"; g.fillRect(n * 0.64, n * 0.5, n * 0.2, n * 0.5); });
const ui = K.app({
  title: "Firms, Costs and Competition", subject: "Economics",
  blurb: "Costs, revenue and profit; firms entering and leaving; from monopoly to perfect competition",
  reset: () => set({ mode: P.mode }),
  levels: { std: "Standard (GCSE)", adv: "Advanced (A level)", specs: { std: "Edexcel International GCSE Economics (4EC1) 1.4 the role of firms: costs (fixed, variable, total, average), revenue, profit and loss; business objectives (profit, revenue, sales maximisation); competitive and monopoly markets; barriers to entry; economies of scale.", adv: "Edexcel A level Economics A (9EC0) Theme 3: costs and revenues (MC, AC, MR), profit maximisation MC = MR, normal and supernormal profit, shutdown; market structures (perfect competition, monopolistic competition, oligopoly, monopoly, contestability), concentration ratios, game theory and collusion." } },
  missions: [
    { title: "Where is profit greatest?", q: "The firm starts by making 10 units a day and moves its output each day to try to earn more. Watch the totals graph. Where does it settle? What is true of MC and MR there?", hint: "Profit = total revenue − total cost, the gap between the TR and TC curves. It is greatest where the curves are furthest apart, which is where their slopes are equal: marginal revenue = marginal cost. Producing one more beyond that adds more to cost than to revenue.", setup() { set({ mode: "firm" }); } },
    { title: "Fixed and variable costs", q: "At an output of 40, read off the fixed cost, variable cost and total cost. Why does average cost fall at first and then rise?", hint: "Fixed costs (£400 here: rent, machines) do not change with output, so spreading them over more units makes the average fall. Variable costs per unit rise as the factory gets crowded (diminishing returns). Together they give a U-shaped average cost, lowest at 40 units (£30 each).", setup() { set({ mode: "firm", taker: true, P: 30 }); } },
    { title: "Different objectives", q: "Switch between profit, revenue and sales maximisation. How do output, price and profit change? Why might a firm not maximise profit?", hint: "Revenue maximisation (MR = 0) and sales maximisation (as much as possible without a loss, AR = AC) both mean more output and a lower price than profit maximisation. Managers may be paid by sales or market share, or a firm may want to grow and keep rivals out.", setup() { set({ mode: "firm", obj: "revenue" }); } },
    { title: "Profit attracts entry", q: "Start a perfectly competitive market with 3 firms making big profits. Watch firms enter. What happens to the price and to each firm's profit? Where does the price settle?", hint: "Supernormal profit with no barriers draws new firms in, raising supply and pushing the price down. Entry stops when profit is normal (zero economic profit): the price ends near the lowest average cost (£30). That is productive efficiency, and price = marginal cost is allocative efficiency.", setup() { set({ mode: "market", mkt: "perfect" }); } },
    { title: "A monopoly", q: "Now a monopoly protected by a legal barrier. Compare its price and profit with the competitive market. Who gains and who loses?", hint: "The monopolist restricts output to where MR = MC and charges a high price, well above average cost, so it keeps supernormal profit for ever. Consumers pay more and buy less; there is a deadweight loss. Patents allow this deliberately, to reward invention.", setup() { set({ mode: "market", mkt: "monopoly" }); } },
    { title: "Barriers to entry", q: "In an oligopoly, raise or lower the cost of entering the market. How many firms survive, and what happens to the price?", hint: "High sunk costs (advertising, research, specialist factories) mean newcomers need years of profit to pay back the investment, so only a few firms stay and prices stay above average cost. Low barriers make the market contestable: the threat of entry keeps prices down even with few firms.", setup() { set({ mode: "market", mkt: "oligopoly" }); } },
    { lvl: "adv", title: "The prisoner's dilemma", q: "Two firms each choose a High or Low price every month. Look at the payoff matrix: what is each firm's dominant strategy? Is the outcome good for them?", hint: "Whatever the rival does, charging Low pays more (15 > 10 if they go High; 5 > 2 if they go Low): Low is dominant, and both Low (5, 5) is the Nash equilibrium. But both High (10, 10) would be better for both. That is why firms are tempted to collude, and why cartels are illegal.", setup() { set({ mode: "game", sa: "undercut", sb: "undercut" }); } },
    { lvl: "adv", title: "Tit for tat", q: "Play tit for tat (copy what the rival did last month) against a cartel member, then against always-low. Then add mistakes. Which strategies do well over many rounds?", hint: "Repeated games change everything: tit for tat cooperates with cooperators and punishes undercutters, so collusion can last without any agreement (tacit collusion). Mistakes can set off long price wars between strict strategies; forgiving ones like win-stay, lose-shift recover.", setup() { set({ mode: "game", sa: "tft", sb: "cartel" }); } }
  ],
  batch: [
    { title: "Where is profit greatest?", question: "How does the firm's profit depend on its output (price maker, demand P = 80 − 0.5q)?", how: "Output 5 to 100; costs vary by ±2% each day. Theory: profit = TR − TC, greatest where MR = MC (q = 46.7).", xLabel: "output a day", yLabel: "profit (£ a day)", xs: [5, 15, 25, 35, 45, 55, 65, 75, 85, 100], reps: 4, theory: x => (80 - 0.5 * x) * x - TC(x), theoryLabel: "TR − TC", run: (x, r) => (80 - 0.5 * x) * x - TC(x) * (1 + 0.02 * r.gauss()), note: "A hill: profit rises while MR > MC and falls once MC > MR. The top is at MR = MC." },
    { title: "More firms, lower prices", question: "How does the market price depend on the number of competing firms?", how: "Cournot competition with demand P = 200 − 0.5Q (±3% shocks); 1 to 20 firms. Theory: P = a − b n q with q = (a − c) ÷ (b(n + 1) + 2d).", xLabel: "number of firms", yLabel: "price (£)", xs: [1, 2, 3, 4, 6, 8, 10, 15, 20], reps: 4, yMin: 0, theory: n => cournot(Math.round(n), 200, 0.5).P, theoryLabel: "Cournot", run: (x, r) => cournot(x, 200 * (1 + 0.03 * r.gauss()), 0.5).P, note: "A monopoly charges the most; each extra rival pushes the price down, quickly at first, then towards marginal cost." },
    { title: "Where does a competitive price settle?", question: "In a perfectly competitive market with free entry and exit, where does the price end up after 80 years?", how: "Each run starts with 3 firms; demand P = 200 − 0.1Q with ±4% yearly shocks; firms enter after profits and leave after losses. Theory: the lowest average cost, £30.", reps: 100, bins: 20, theory: minAC, theoryLabel: "lowest AC", yLabel: "price in year 80 (£)", run: (x, r) => { const h = marketYears({ a: 200, b: 0.1, barrier: 0, legal: false, n0: 3 }, r, 80); return h[h.length - 1].P; }, note: "Prices end near the lowest average cost: profits are competed away (normal profit). They scatter because demand changes each year and entry takes time. The average sits a little above £30 (about £31–32): there must be a whole number of firms, and once the next entrant would make a loss, nobody joins, so the forty-odd firms keep a sliver of supernormal profit. (Each firm here also sets its own output, Cournot style, so it has a tiny amount of market power.)" },
    { title: "Barriers and the number of firms", question: "How many firms survive as the cost of entering rises?", how: "Demand P = 200 − 0.5Q; sunk entry cost £0 to £30 000; 60 years each.", xLabel: "entry cost (£ thousand)", yLabel: "firms after 60 years", xs: [0, 1, 2, 5, 10, 15, 20, 30], reps: 4, yMin: 0, run: (x, r) => { const h = marketYears({ a: 200, b: 0.5, barrier: x * 1000, legal: false, n0: 1 }, r, 60); return h[h.length - 1].n; }, note: "High barriers protect the firms already there, so the market stays concentrated and prices stay higher." },
    { lvl: "adv", title: "Which pricing strategy earns most?", question: "Over 50 rounds against every strategy (including itself), which one earns most on average, with 5% mistakes?", how: "1 Always high, 2 Always low, 3 Tit for tat, 4 Grim trigger, 5 Win-stay lose-shift, 6 Random. Score = average profit per round over a round-robin.", xLabel: "strategy (1–6)", yLabel: "average profit per round (£k)", xs: [1, 2, 3, 4, 5, 6], reps: 4, yMin: 0, run: (x, r) => { const keys = Object.keys(STRATS), me = keys[x - 1]; let s = 0; for (const k of keys) s += match(me, k, 50, 0.05, r).sc[0]; return s / (50 * keys.length); }, note: "The ranking depends on who else is playing. Here always-low comes top because it exploits the naive always-high and random players; grim trigger and win-stay, lose-shift come close by cooperating with each other and punishing undercutters. In Axelrod's famous tournaments, with fewer naive players, tit for tat won." }
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "4EC1 1.4.3", text: "Fixed costs do not change with output; variable costs do. Total cost = fixed + variable. Average cost = total cost ÷ output." },
      { lvl: "std", tag: "4EC1 1.4.3", text: "Revenue = price × quantity. Profit = total revenue − total cost." },
      { lvl: "std", tag: "4EC1 1.4.5", text: "Business objectives: profit maximisation, revenue maximisation, sales (market share) maximisation, survival." },
      { lvl: "std", tag: "4EC1 1.4.6", text: "Competitive markets have many firms and low barriers: low prices and choice. A monopoly has one firm and high barriers: higher prices, possibly less innovation, but maybe economies of scale." },
      { lvl: "adv", tag: "9EC0 3.3", text: "Profit maximisation: MC = MR. Normal profit: AR = AC; supernormal: AR > AC. Short-run shutdown if price < AVC." },
      { lvl: "adv", tag: "9EC0 3.4", text: "Perfect competition in the long run: P = MC = minimum AC (allocative and productive efficiency). Monopoly: P > MC, deadweight loss, supernormal profit protected by barriers." },
      { lvl: "adv", tag: "9EC0 3.4", text: "Oligopoly: interdependence, concentration ratios, collusion (overt or tacit) and the prisoner's dilemma; contestable markets where the threat of entry disciplines prices." }
    ],
    questions: [
      { lvl: "std", marks: 2, q: () => `At an output of ${Math.max(1, Math.round(q))}, total cost is £${TC(Math.max(1, Math.round(q))).toFixed(2)}. Calculate the average cost.`, ans: () => { const n = Math.max(1, Math.round(q)); return `<ul><li>AC = TC ÷ q = ${TC(n).toFixed(2)} ÷ ${n}</li><li>= £${AC(n).toFixed(2)}</li></ul>`; } },   // use the same whole-number output in the question and the answer
      { lvl: "std", marks: 3, q: "Explain why a firm with high fixed costs may lower its average cost by producing more.", ans: "<ul><li>fixed costs stay the same however much is produced</li><li>spread over more units, fixed cost per unit falls</li><li>so average cost falls (until rising variable costs per unit outweigh it)</li></ul>" },
      { lvl: "std", marks: 4, q: "Explain how barriers to entry allow a monopoly to keep high profits.", ans: "<ul><li>high profits would normally attract new firms</li><li>barriers (patents, high start-up costs, control of resources, brand loyalty) stop them entering</li><li>so supply does not increase and the price stays high</li><li>the monopoly keeps supernormal profit in the long run</li></ul>" },
      { lvl: "adv", marks: 3, q: "Explain why profit is maximised where MC = MR.", ans: "<ul><li>if MR > MC, producing one more unit adds more to revenue than cost: profit rises</li><li>if MC > MR, the last unit lowered profit</li><li>so profit is greatest where they are equal</li></ul>" },
      { lvl: "adv", marks: 4, q: "Using the payoff matrix (both high 10/10, one low 15/2, both low 5/5), explain why firms may end up charging low prices and how repetition can change this.", ans: "<ul><li>low is the dominant strategy: better whatever the rival does</li><li>both choose low: Nash equilibrium (5, 5), worse for both than (10, 10)</li><li>in a repeated game, strategies such as tit for tat punish undercutting</li><li>so tacit collusion at high prices can be sustained</li></ul>" }
    ]
  },
  notes: `<h3>What is being modelled</h3>
<ul><li><b>Costs</b>: total cost = £400 + £10 q + £0.25 q². So MC = 10 + 0.5 q, and AC is U-shaped with its lowest point at q = 40, AC = £30.</li>
<li><b>One firm</b>: a price taker faces a fixed price; a price maker faces demand P = A − B q, so MR = A − 2B q. Each day the firm moves a third of the way towards the output its objective calls for.</li>
<li><b>Markets</b>: identical firms with these costs share demand P = a − b Q. Each firm chooses the output that maximises its profit given what the others make (Cournot). Each year demand changes by about ±4%; if profit beats a tenth of the sunk entry cost a new firm may join; after a loss a firm may leave. A legal barrier blocks entry entirely.</li>
<li><b>Price game</b>: payoffs per round (both high £10k each; one low £15k against £2k; both low £5k each). Mistakes flip a choice by accident.</li></ul>
<h3>Simplifications</h3>
<ul><li>Firms in a market are identical and products are not differentiated (monopolistic competition is shown by a steeper demand for each firm).</li>
<li>There are no economies of scale beyond the U-shaped cost curve; the earlier version had a view of economies of scale, price discrimination, cartels and the kinked demand curve.</li>
<li>All numbers are illustrative.</li></ul>
<p>The earlier version of this simulation, with its worksheets, is kept in <a href="original/firms-competition.html">original/firms-competition.html</a>.</p>`
});

// ---------------- Controls ----------------
const ctl = {}, grp = {};
let g = ui.group("View");
ctl.mode = K.seg(g, { value: "firm", options: [["firm", "🏭 One firm"], ["market", "🏪 Market structures"], ["game", "🎲 Price game (A level)"]], on: v => set({ mode: v }) });
grp.firm = g = ui.group("The firm");
ctl.taker = K.seg(g, { label: "Demand", value: false, options: [[true, "Price taker (flat AR)"], [false, "Price maker (AR slopes down)"]], on: v => { P.taker = v; showFirm(); } });
ctl.P = K.slider(g, { label: "Market price", min: 5, max: 70, step: 1, value: 40, unit: "£", on: v => P.P = v });
ctl.A = K.slider(g, { label: "Demand: highest price (A)", min: 30, max: 120, step: 1, value: 80, unit: "£", on: v => P.A = v });
ctl.obj = K.seg(g, { label: "Objective", value: "profit", options: [["profit", "Profit (MC = MR)"], ["revenue", "Revenue (MR = 0)"], ["sales", "Sales (AR = AC)"]], on: v => P.obj = v });
grp.market = g = ui.group("The market");
ctl.mkt = K.seg(g, { value: "perfect", options: Object.entries(MKT).map(([k, m]) => [k, m.name]), on: v => set({ mode: "market", mkt: v }) });
const mNote = K.note(g, "");
ctl.barrier = K.slider(g, { label: "Cost of entering (sunk)", min: 0, max: 30000, step: 500, value: 0, fmt: v => "£" + v.toLocaleString(), on: v => P.barrier = v });
ctl.legal = K.toggle(g, { label: "Legal barrier (no new firms allowed)", value: false, on: v => P.legal = v });
ctl.a = K.slider(g, { label: "Size of the market", min: 100, max: 300, step: 10, value: 200, on: v => P.a = v });
K.btn(K.row(g), "↺ Start the market again", () => newMarket(), "primary");
grp.game = g = ui.group("Two firms, repeated");
ctl.sa = K.seg(g, { label: "Firm A plays", value: "tft", options: Object.entries(STRATS).map(([k, s]) => [k, s.name]), on: v => { P.sa = v; newGame(); } });
ctl.sb = K.seg(g, { label: "Firm B plays", value: "undercut", options: Object.entries(STRATS).map(([k, s]) => [k, s.name]), on: v => { P.sb = v; newGame(); } });
ctl.err = K.slider(g, { label: "Mistakes", min: 0, max: 0.2, step: 0.01, value: 0, fmt: v => Math.round(v * 100) + "% of moves", on: v => { P.err = v; newGame(); } });
K.btn(K.row(g), "↺ Play again", () => newGame(), "primary");
g = ui.group("Watch");
ctl.speed = K.slider(g, { label: "Speed", min: 0.25, max: 5, step: 0.25, value: 1, fmt: v => "× " + v, on: v => speed = v });
ui.headerSpeed(ctl.speed);   // playback speed lives in the header, beside Pause and Reset
const read = K.readout(g, [["a", ""], ["b", ""], ["c", ""], ["d", ""]]);
const relabel = l => l.forEach((x, i) => read.el.children[i].firstElementChild.textContent = x);
function showFirm() { ctl.P.el.style.display = P.taker ? "" : "none"; ctl.A.el.style.display = P.taker ? "none" : ""; }
function newMarket() { mk = { n: MKT[P.mkt].n0, hist: [], y: 0, acc: 0, firms: [] }; for (let i = 0; i < mk.n; i++) mk.firms.push({ age: 99 }); }
function newGame() { game = match(P.sa, P.sb, P.rounds, P.err, rnd); gameT = 0; }
function set(o) {
  const m = MKT[o.mkt || "perfect"];
  Object.assign(P, { taker: false, P: 40, A: 80, B: 0.5, obj: "profit", mkt: "perfect", a: m.a, b: m.b, barrier: m.barrier, legal: m.legal, sa: "tft", sb: "undercut", err: 0 }, o);
  for (const k of ["P", "A", "barrier", "a", "err"]) ctl[k].set(P[k]); for (const k of ["mode", "taker", "obj", "mkt", "sa", "sb"]) ctl[k].set(P[k]); ctl.legal.set(P.legal);
  for (const k in grp) grp[k].style.display = k === P.mode ? "" : "none"; showFirm(); q = 10; dayLog = []; newMarket(); newGame(); mNote.textContent = m.note;
  chA.opts.title = { firm: "Total revenue and total cost", market: "Price and the lowest average cost", game: "Running total profit" }[P.mode];
  chB.opts.title = { firm: "Profit each day", market: "Number of firms", game: "Payoff matrix: profit per round (£k)" }[P.mode];
  relabel({ firm: ["output", "price", "average cost", "profit a day"], market: ["firms", "price", "profit per firm", "concentration (CR4 · HHI)"], game: ["round", "firm A total", "firm B total", "both high (cooperating)"] }[P.mode]);
}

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
const T = (c, s, x, y, col = "#aab6cc", al = "left", f = "12px") => { c.fillStyle = col; c.font = f + " Segoe UI,sans-serif"; c.textAlign = al; c.fillText(s, x, y); };
function costDiagram(c, x0, y0, w, h, o, qNow, curves) {
  const X = qq => x0 + 40 + qq / 120 * (w - 60), Y = v => y0 + h - 30 - v / 100 * (h - 50);
  c.strokeStyle = "#7d8aa5"; c.lineWidth = 1; c.beginPath(); c.moveTo(X(0), Y(100)); c.lineTo(X(0), Y(0)); c.lineTo(X(120), Y(0)); c.stroke();
  T(c, "£ per unit", X(0) - 8, Y(100) - 6, "#aab6cc", "left", "11px"); T(c, "output", X(120), Y(0) + 18, "#aab6cc", "right", "11px"); for (const v of [0, 20, 40, 60, 80, 100]) T(c, v, X(0) - 5, Y(v) + 4, "#7d8aa5", "right", "10px"); for (const v of [0, 40, 80, 120]) T(c, v, X(v), Y(0) + 14, "#7d8aa5", "center", "10px");
  // profit (or loss) rectangle: (AR − AC) × q
  const ar = curves.ar(qNow), ac = AC(qNow); if (qNow > 0.5 && isFinite(ac)) { c.fillStyle = ar >= ac ? "rgba(127,227,160,0.25)" : "rgba(255,93,108,0.25)"; c.fillRect(X(0), Y(Math.max(ar, ac)), X(qNow) - X(0), Y(Math.min(ar, ac)) - Y(Math.max(ar, ac))); T(c, ar >= ac ? "profit" : "loss", X(qNow / 2), Y((ar + ac) / 2) + 4, ar >= ac ? "#7fe3a0" : "#ff5d6c", "center", "600 12px"); }
  const line = (f, col, lab, dash) => { c.strokeStyle = col; c.lineWidth = 2.2; c.setLineDash(dash || []); c.beginPath(); let first = true; for (let qq = 1; qq <= 120; qq += 1) { const v = f(qq); if (!isFinite(v) || v > 105 || v < -5) { first = true; continue; } first ? c.moveTo(X(qq), Y(v)) : c.lineTo(X(qq), Y(v)); first = false; } c.stroke(); c.setLineDash([]); let lq = 115; while (lq > 2 && !(f(lq) <= 100 && f(lq) >= 0)) lq -= 3; T(c, lab, X(lq) + 4, Y(f(lq)) - 4, col, "left", "600 11px"); };
  line(AC, "#ffb347", "AC"); if (ui.level === "adv") line(AVC, "#c9a96a", "AVC", [4, 3]); line(MC, "#ff5d6c", "MC");
  line(curves.ar, "#6fb1ff", curves.arLab || "AR"); if (curves.mr) line(curves.mr, "#7fe3a0", "MR", [6, 4]);
  c.strokeStyle = "#eef2f8"; c.setLineDash([2, 3]); c.beginPath(); c.moveTo(X(qNow), Y(0)); c.lineTo(X(qNow), Y(Math.max(ar, 0))); c.stroke(); c.setLineDash([]); c.fillStyle = "#fff"; c.beginPath(); c.arc(X(qNow), Y(ar), 5, 0, 6.3); c.fill();
}
function drawFirm(c, w, h) {
  const o = { taker: P.taker, P: P.P, A: P.A, B: P.B, obj: P.obj };
  costDiagram(c, 10, 30, w * 0.62, h - 30, o, q, { ar: qq => AR(qq, o), mr: o.taker ? null : qq => MR(qq, o), arLab: o.taker ? "AR = MR = P" : "AR (demand)" });
  const x = w * 0.66; let y = 140; const L = (s, col = "#eef2f8", f = "13px") => { T(c, s, x, y, col, "left", f); y += 22; };
  const qq = Math.round(q), pr = AR(qq, o), tr = pr * qq, tc = TC(qq);
  L(`Making ${qq} a day at £${pr.toFixed(2)} each`, "#eef2f8", "600 14px"); y += 4;
  L(`fixed cost £${FIRM.FC}`); L(`variable cost £${(tc - FIRM.FC).toFixed(0)}`); L(`total cost £${tc.toFixed(0)}`, "#ffb347"); L(`total revenue £${tr.toFixed(0)}`, "#6fb1ff");
  L(`profit £${(tr - tc).toFixed(0)} a day`, tr >= tc ? "#7fe3a0" : "#ff5d6c", "600 15px"); y += 6;
  L(`MC £${MC(qq).toFixed(1)} · MR £${(o.taker ? o.P : MR(qq, o)).toFixed(1)}`, "#aab6cc");
  if (ui.level === "adv" && o.taker) { L(`shutdown below £${FIRM.c.toFixed(0)} (lowest AVC)`, "#c9a96a", "12px"); L(`break-even at £${minAC.toFixed(0)} (lowest AC)`, "#ffb347", "12px"); }
}
function drawMarket(c, w, h) {
  const eq = cournot(mk.n, P.a, P.b), gw = w * 0.42, n = mk.n, cols = Math.ceil(Math.sqrt(n * 1.6)), cell = Math.min(60, (gw - 20) / cols), sz = cell * 0.8 * Math.min(1, 0.4 + eq.q / 60);
  T(c, `${MKT[P.mkt].name}: ${n} firm${n > 1 ? "s" : ""}`, 20, 34, "#eef2f8", "left", "600 15px");
  mk.firms.forEach((f, i) => { const x = 24 + (i % cols) * cell, y = 60 + Math.floor(i / cols) * cell; c.fillStyle = eq.profit > 1 ? "#7fe3a0" : eq.profit < -1 ? "#ff5d6c" : "#ffd166"; c.globalAlpha = f.age < 2 ? 0.5 + 0.5 * Math.sin(performance.now() / 120) : 1; c.drawImage(shop(c.fillStyle, Math.max(6, Math.round(sz))), x, y, sz, sz); c.globalAlpha = 1;   /* each firm drawn as a little shop, its awning coloured by profit */ if (f.age < 2) T(c, "new", x + sz / 2, y + sz / 2 + 4, "#0b1020", "center", "600 10px"); });
  if (mk.leaving) { T(c, "a firm has left", 24, h - 20, "#ff5d6c", "left", "600 12px"); }
  // a typical firm's diagram: its own AR (residual demand given the others' output), MR, MC and AC
  const others = (n - 1) * eq.q, o = { taker: false, A: P.a - P.b * others, B: P.b };
  costDiagram(c, gw + 10, 20, w - gw - 20, h - 20, o, eq.q, { ar: qq => o.A - o.B * qq, mr: qq => o.A - 2 * o.B * qq, arLab: "AR (this firm)" });
}
function drawGame(c, w, h) {
  const G2 = game, k = Math.min(G2.A.length, Math.floor(gameT));
  // payoff matrix
  const mx = 30, my = 60, cw = 120, ch = 54; T(c, "Firm B →", mx + 100 + cw, my - 24, "#aab6cc", "center"); T(c, "Firm A ↓", mx, my + ch + 10, "#aab6cc");
  [["H", "High price"], ["L", "Low price"]].forEach(([b, lb], j) => T(c, lb, mx + 100 + cw * j + cw / 2, my - 6, "#eef2f8", "center", "600 12px"));
  [["H", "High"], ["L", "Low"]].forEach(([a, la], i) => { T(c, la, mx + 90, my + ch * i + ch / 2 + 4, "#eef2f8", "right", "600 12px"); [["H"], ["L"]].forEach(([b], j) => { const p = PAY[a + b], x = mx + 100 + cw * j, y = my + ch * i, last = k > 0 && G2.A[k - 1] === a && G2.B[k - 1] === b; LOOK.card(c, x, y, cw - 4, ch - 4, { r: 8, fill: last ? "#4a4630" : "#18223a", blur: last ? 12 : 6, dy: last ? 5 : 3 }); T(c, `${p[0]} , ${p[1]}`, x + cw / 2, y + ch / 2 + 4, a + b === "LL" ? "#ffd166" : "#eef2f8", "center", "600 14px"); if (a + b === "LL") T(c, "Nash ★", x + cw / 2, y + ch - 10, "#ffd166", "center", "10px"); }); });
  // the match so far: one square per round, green high, red low
  const sx = 30, sy = my + 2 * ch + 50, sq = Math.min(22, (w - 60) / G2.A.length);
  T(c, STRATS[P.sa].name, sx, sy - 8, "#eef2f8", "left", "600 12px"); T(c, STRATS[P.sb].name, sx, sy + sq + 36, "#eef2f8", "left", "600 12px");
  for (let i = 0; i < k; i++) { c.fillStyle = G2.A[i] === "H" ? "#7fe3a0" : "#ff5d6c"; c.fillRect(sx + i * sq, sy, sq - 2, sq - 2); c.fillStyle = G2.B[i] === "H" ? "#7fe3a0" : "#ff5d6c"; c.fillRect(sx + i * sq, sy + sq + 4, sq - 2, sq - 2); }
  T(c, "■ high price   ■ low price", sx, sy + 2 * sq + 60, "#aab6cc"); c.fillStyle = "#7fe3a0"; c.fillRect(sx - 2, sy + 2 * sq + 50, 10, 10); c.fillStyle = "#ff5d6c"; c.fillRect(sx + 82, sy + 2 * sq + 50, 10, 10);
}
function draw() { const c = cv.ctx, w = cv.w, h = cv.h; c.fillStyle = "#0b1020"; c.fillRect(0, 0, w, h); ({ firm: drawFirm, market: drawMarket, game: drawGame })[P.mode](c, w, h); }

// ---------------- The loop ----------------
let frame = 0;
ui.run(dt => {
  if (!(dt > 0)) return; const s = dt * speed;
  if (P.mode === "firm") { const o = { taker: P.taker, P: P.P, A: P.A, B: P.B, obj: P.obj }; q += (bestQ(o) - q) * Math.min(1, s * 0.8); if (!dayLog.length || frame % 15 === 0) { dayLog.push([dayLog.length, (AR(q, o) - AC(q)) * q]); if (dayLog.length > 200) dayLog.shift(); } }
  else if (P.mode === "market") {
    mk.acc += s; if (mk.acc > 0.6) { mk.acc = 0; const step = marketYears({ a: P.a, b: P.b, barrier: P.barrier, legal: P.legal, n0: mk.n }, rnd, 2); const before = mk.n; mk.n = step[1].n; mk.y++; mk.hist.push({ y: mk.y, P: step[0].P, n: step[0].n, profit: step[0].profit }); if (mk.hist.length > 150) mk.hist.shift();
      for (const f of mk.firms) f.age++; while (mk.firms.length < mk.n) mk.firms.push({ age: 0 }); mk.leaving = mk.firms.length > mk.n; if (mk.leaving) mk.firms.splice(Math.floor(rnd() * mk.firms.length), mk.firms.length - mk.n); }
  } else gameT = Math.min(game.A.length, gameT + s * 2);
}, () => {
  draw(); if (frame++ % 5) return;
  if (P.mode === "firm") {
    const o = { taker: P.taker, P: P.P, A: P.A, B: P.B, obj: P.obj }, tr = [], tc = []; for (let qq = 0; qq <= 120; qq += 2) { tr.push([qq, AR(qq, o) * qq]); tc.push([qq, TC(qq)]); }
    chA.opts.xLabel = "output a day"; chA.opts.yLabel = "£ a day"; chB.opts.xLabel = "day"; chB.opts.yLabel = "profit (£)";
    chA.draw([{ pts: tr, color: "#6fb1ff", label: "TR" }, { pts: tc, color: "#ffb347", label: "TC" }, { pts: [[q, AR(q, o) * q], [q, TC(q)]], color: "#7fe3a0", width: 3, label: "profit gap" }], { xMin: 0, xMax: 120, yMin: 0 });
    chB.draw([{ pts: dayLog, color: "#7fe3a0", label: "profit" }], { hlines: [{ y: 0, color: "#7d8aa5" }] });
    read.set("a", Math.round(q) + " a day"); read.set("b", "£" + AR(q, o).toFixed(2)); read.set("c", "£" + AC(q).toFixed(2)); read.set("d", "£" + ((AR(q, o) - AC(q)) * q).toFixed(0));
    ui.hud(`MC £${MC(q).toFixed(1)} · MR £${(o.taker ? o.P : MR(q, o)).toFixed(1)}<br>${Math.abs(MC(q) - (o.taker ? o.P : MR(q, o))) < 1 ? "<b>MC = MR</b>: most profit" : MC(q) < (o.taker ? o.P : MR(q, o)) ? "MR > MC: making more adds profit" : "MC > MR: making less adds profit"}`);
  } else if (P.mode === "market") {
    const H = mk.hist, eq = cournot(mk.n, P.a, P.b); chA.opts.xLabel = "year"; chA.opts.yLabel = "£"; chB.opts.xLabel = "year"; chB.opts.yLabel = "firms";
    chA.draw([{ pts: H.map(x => [x.y, x.P]), color: "#6fb1ff", label: "price" }], { yMin: 0, hlines: [{ y: minAC, color: "#ffb347", label: "lowest AC (£30)" }] });
    chB.draw([{ pts: H.map(x => [x.y, x.n]), color: "#7fe3a0", label: "firms" }], { yMin: 0 });
    read.set("a", mk.n); read.set("b", "£" + eq.P.toFixed(1)); read.set("c", "£" + eq.profit.toFixed(0) + " a year"); read.set("d", `${Math.min(100, Math.round(400 / mk.n))}% · ${Math.round(10000 / mk.n)}`);
    ui.hud(`year ${mk.y} · price £${eq.P.toFixed(1)}<br>each firm: ${eq.profit > 1 ? '<b style="color:#7fe3a0">supernormal profit</b>' : eq.profit < -1 ? '<b style="color:#ff5d6c">loss</b>' : "normal profit"}`);
  } else {
    const k = Math.min(game.A.length, Math.floor(gameT)), L = game.log.slice(0, k);
    chA.opts.xLabel = "round"; chA.opts.yLabel = "£ thousand"; chB.opts.xLabel = ""; chB.opts.yLabel = "";
    chA.draw([{ pts: L.map(x => [x[0], x[1]]), color: "#ff8a70", label: "firm A" }, { pts: L.map(x => [x[0], x[2]]), color: "#6fb1ff", label: "firm B" }, { pts: [[0, 0], [P.rounds, 10 * P.rounds]], color: "#7fe3a0", dash: [5, 4], label: "if both always high" }], { xMin: 0, xMax: P.rounds, yMin: 0 });
    chB.opts.xFmt = whole(v => ["", "both high", "A low", "B low", "both low"][Math.round(v)] || ""); chB.draw([{ pts: [[1, 10], [2, 15], [3, 2], [4, 5]], type: "bars", w: 0.35, color: "#ff8a70", label: "firm A" }, { pts: [[1.4, 10], [2.4, 2], [3.4, 15], [4.4, 5]], type: "bars", w: 0.35, color: "#6fb1ff", label: "firm B" }], { xMin: 0.5, xMax: 4.9, yMin: 0 });
    const both = game.A.slice(0, k).filter((a, i) => a === "H" && game.B[i] === "H").length;
    read.set("a", `${k} of ${P.rounds}`); read.set("b", `£${L.length ? L[L.length - 1][1] : 0}k`); read.set("c", `£${L.length ? L[L.length - 1][2] : 0}k`); read.set("d", k ? Math.round(100 * both / k) + "%" : "–");
    ui.hud(`each round: both high 10 + 10 · one undercuts 15 + 2 · both low 5 + 5`);
  }
  if (P.mode !== "game") chB.opts.xFmt = null;
  ctl.mode.el.querySelectorAll("button")[2].style.display = ui.level === "adv" ? "" : "none"; if (ui.level !== "adv" && P.mode === "game") set({ mode: "firm" });
});
set({});
ui.tip("The firm adjusts its output each day · switch views at the top of the controls", 7000);
