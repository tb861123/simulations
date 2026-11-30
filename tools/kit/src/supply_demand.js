/* =====================================================================
   THE TRADING PIT: supply and demand from the bottom up
   No curve is drawn first. Instead there are people:
     - each BUYER has a private value: the most they would pay
     - each SELLER has a private cost: the least they would accept
   They meet at random and haggle. A buyer who fails to buy bids a bit
   more next time; a seller who fails to sell asks a bit less. Nobody
   knows the "equilibrium price", yet the market finds it. The supply
   and demand curves are simply everyone's values and costs, sorted.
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
/* A drawn person from the waist up (appearance only): shaded shoulders in a shirt colour, neck, head and hair.
   Drawn once for each size and colour and then copied. (x, y) is the middle of the shoulders' base; s is the
   height of the figure; k picks one of four skin tones and hair styles. */
const SKINS = ["#e0ac85", "#8d5a3b", "#c68b63", "#f1c9a5"], HAIRS = ["#3b2a1f", "#1b1410", "#6b4a2b", "#b07a3a"];
function bust(c, x, y, s, shirt, k = 0, a = 1) {
  k = ((k % 4) + 4) % 4; const S = Math.round(s), W = Math.ceil(S * 0.9);
  const im = LOOK.sprite(`bust${S}|${shirt}|${k}`, W, S + 2, (g) => { const cx = W / 2, hr = S * 0.2;
    const sg = g.createLinearGradient(0, S * 0.45, 0, S); sg.addColorStop(0, LOOK.shade(shirt, 0.18)); sg.addColorStop(1, LOOK.shade(shirt, -0.3)); g.fillStyle = sg;
    g.beginPath(); g.moveTo(cx - S * 0.42, S); g.quadraticCurveTo(cx - S * 0.44, S * 0.5, cx, S * 0.5); g.quadraticCurveTo(cx + S * 0.44, S * 0.5, cx + S * 0.42, S); g.closePath(); g.fill();   /* shoulders */
    g.fillStyle = LOOK.shade(SKINS[k], -0.2); g.fillRect(cx - hr * 0.4, S * 0.38, hr * 0.8, S * 0.14);                                                                       /* neck */
    const hg = g.createRadialGradient(cx - hr * 0.35, S * 0.27 - hr * 0.4, hr * 0.1, cx, S * 0.27, hr); hg.addColorStop(0, LOOK.shade(SKINS[k], 0.35)); hg.addColorStop(1, LOOK.shade(SKINS[k], -0.25));
    g.fillStyle = hg; g.beginPath(); g.arc(cx, S * 0.27, hr, 0, 6.2832); g.fill();                                                                                         /* head */
    g.fillStyle = HAIRS[k]; g.beginPath(); g.arc(cx, S * 0.25, hr * 1.04, Math.PI * 1.02, Math.PI * 1.98); g.quadraticCurveTo(cx, S * 0.2, cx - hr * 1.02, S * 0.27); g.fill();   /* hair */
  });
  const o = c.globalAlpha; c.globalAlpha = o * a; c.drawImage(im, x - W / 2, y - S, W, S + 2); c.globalAlpha = o;
}
class Market {
  constructor(rand, o = {}) {
    this.r = rand; this.o = Object.assign({ n: 24, dShift: 0, sShift: 0, dSpread: 1, sSpread: 1, tax: 0, cap: 999, floor: 0 }, o);
    const n = this.o.n; this.base = []; for (let i = 0; i < n; i++) this.base.push({ f: 1 - 2 * (i + .5) / n, nv: (rand() - .5) * 5, nc: (rand() - .5) * 5 });   // each trader's place in the spread, plus a little individuality
    this.buyers = this.base.map(() => ({})); this.sellers = this.base.map(() => ({})); this.day = 0; this.ref = null; this.history = []; this.apply(); this.newDay();
  }
  // values and costs follow the sliders: shift moves everyone, spread stretches the range
  apply() { const o = this.o; this.base.forEach((b, i) => { this.buyers[i].v = Math.max(1, 60 + o.dShift + 40 * o.dSpread * b.f + b.nv); this.sellers[i].c = Math.max(1, 60 + o.sShift - 40 * o.sSpread * b.f + b.nc); }); }
  newDay() {
    const { r, o } = this; this.day++; this.trades = []; this.meetings = 0; this.stale = 0;
    for (const b of this.buyers) { b.done = false; b.price = null; b.bid = this.ref == null ? b.v * (0.6 + 0.3 * r()) : Math.min(b.v, this.ref * (0.88 + 0.1 * r())); }                        // open low…
    for (const s of this.sellers) { s.done = false; s.price = null; const m = s.c + o.tax; s.ask = this.ref == null ? m * (1.1 + 0.35 * r()) : Math.max(m, this.ref * (1.02 + 0.1 * r())); }     // …and high
  }
  // can any remaining pair still do a deal that is legal and worthwhile for both?
  open() { const o = this.o; let bv = -1, sc = 1e9; for (const b of this.buyers) if (!b.done && b.v > bv) bv = b.v; for (const s of this.sellers) if (!s.done && s.c + o.tax < sc) sc = s.c + o.tax; return bv >= sc && bv >= o.floor && sc <= o.cap && this.meetings < this.o.n * 6 && this.stale < this.o.n * 2.5 + 6; }   // the closing bell rings after a long spell with no deals
  // one random buyer meets a seller
  meet() {
    const { r, o } = this, B = this.buyers.filter(b => !b.done), S = this.sellers.filter(s => !s.done); if (!B.length || !S.length) return null;
    let b = B[r.int(B.length)], s = S[r.int(S.length)];
    // people shop around: half the time a buyer compares three sellers and approaches the cheapest, half the time a seller seeks out the keenest of three buyers
    if (r() < 0.5) { for (let k = 0; k < 2; k++) { const s2 = S[r.int(S.length)]; if (s2.ask < s.ask) s = s2; } } else { for (let k = 0; k < 2; k++) { const b2 = B[r.int(B.length)]; if (b2.bid > b.bid) b = b2; } }
    const min = s.c + o.tax; this.meetings++;
    let bid = b.bid, ask = s.ask;
    if (o.cap < ask && o.cap >= min) ask = o.cap;         // the law caps the price: a seller who can still profit must accept it
    if (o.floor > bid && o.floor <= b.v) bid = o.floor;   // the law sets a minimum price: a buyer who still values it must pay it
    let deal = bid >= ask, price = null;
    if (deal) { price = K.clamp((bid + ask) / 2, o.floor, o.cap); if (price < min || price > b.v) deal = false; }
    if (deal) { b.done = s.done = true; b.price = s.price = price; this.trades.push({ price, v: b.v, c: s.c }); this.stale = 0; }
    else { this.stale++; b.bid += (b.v - b.bid) * 0.5 * r(); s.ask -= (s.ask - min) * 0.5 * r(); }   // no deal: both give a little ground
    return { b, s, deal, price, bid, ask };
  }
  endDay() { const st = this.stats(); if (this.trades.length) this.ref = st.price; this.history.push(st); return st; }
  runDay() { while (this.open()) this.meet(); const st = this.endDay(); this.newDay(); return st; }
  stats() { const T = this.trades, t = this.o.tax; let cs = 0, ps = 0; for (const x of T) { cs += x.v - x.price; ps += x.price - t - x.c; } return { day: this.day, q: T.length, price: T.length ? K.mean(T.map(x => x.price)) : NaN, cs, ps, tax: t * T.length, total: cs + ps + t * T.length }; }
  // What a textbook would predict from the sorted values and costs
  theory() {
    const o = this.o, D = this.buyers.map(b => b.v).sort((a, b) => b - a), S0 = this.sellers.map(s => s.c).sort((a, b) => a - b), S = S0.map(c => c + o.tax), n = D.length;
    let q0 = 0; while (q0 < n && D[q0] >= S0[q0]) q0++; let q = 0; while (q < n && D[q] >= S[q]) q++;
    const lo = Math.max(q ? S[q - 1] : 0, q < n ? D[q] : 0), hi = Math.min(q ? D[q - 1] : 999, q < n ? S[q] : 999); let p = q ? (lo + hi) / 2 : NaN, note = "", gapN = 0;
    const want = x => D.filter(v => v >= x).length, offer = x => S.filter(c => c <= x).length;
    if (o.cap < p) { p = o.cap; gapN = want(p) - offer(p); q = Math.min(want(p), offer(p)); note = "shortage"; }
    if (o.floor > p) { p = o.floor; gapN = offer(p) - want(p); q = Math.min(want(p), offer(p)); note = "surplus"; }
    let max = 0; for (let k = 0; k < q0; k++) max += D[k] - S0[k]; let cs = 0, ps = 0; for (let k = 0; k < q; k++) { cs += D[k] - p; ps += p - o.tax - S0[k]; }
    return { D, S, S0, q, q0, p, cs, ps, tax: o.tax * q, max, dwl: max - cs - ps - o.tax * q, note, gapN };
  }
}
// Headless: one settled market, returning [mean price, mean quantity]
function settle2(rand, o, warm = 8, days = 5) { const m = new Market(rand, o); for (let i = 0; i < warm; i++) m.runDay(); const p = [], q = []; for (let i = 0; i < days; i++) { const st = m.runDay(); if (isFinite(st.price)) { p.push(st.price); q.push(st.q); } } return [K.mean(p), K.mean(q)]; }
// Headless: let the market settle for some days, then average the next few
function settle(rand, o, key, warm = 8, days = 5) { const m = new Market(rand, o); for (let i = 0; i < warm; i++) m.runDay(); const v = []; for (let i = 0; i < days; i++) { const st = m.runDay(); v.push(key(st, m)); } return K.mean(v.filter(isFinite)); }

// ---------------------------------------------------------------- page
let mk, speed = 2, showVals = true, stalls = [], pause = 0, pops = [], allTrades = []; const S = {};
const money = v => "£" + v.toFixed(0);
const ui = K.app({
  title: "The Trading Pit", subject: "Economics", blurb: "Supply and demand built from people who haggle. Nobody sets the price, yet the market finds it.",
  reset: () => restart(),
  levels: { std: "Standard (iGCSE)", adv: "Advanced (A level)", specs: { std: "Pearson Edexcel International GCSE Economics (4EC1) 1.2 Allocation of resources: demand and supply, shifts and movements, market equilibrium, the price mechanism, price elasticity of demand and supply (and total revenue), indirect taxes, maximum and minimum prices.", adv: "Pearson Edexcel A level Economics A (9EC0) Theme 1, 1.2 How markets work: rational decision making, demand and supply, price, income and cross elasticities of demand (PED, YED, XED) and price elasticity of supply, PED and total revenue, price determination, the functions of the price mechanism (rationing, incentive, signalling), consumer and producer surplus, indirect taxes." } },
  missions: [
    { title: "The invisible hand", q: "Each trader knows only their own number. Look at the right-hand diagram: where do the sorted values and costs cross? Now watch several days of trading. Where do prices settle?", hint: "Prices converge on the crossing point, the equilibrium, within a few days, although no trader knows where it is. Buyers who overpaid bid less the next day; sellers who failed to sell ask less. Adam Smith called this the invisible hand; Vernon Smith won a Nobel Prize for showing it in classroom experiments like this one.", setup: () => { resetSliders(); restart(); } },
    { title: "Who is left out?", q: "With private values showing, watch who goes home without trading at the end of a day. What do those buyers and sellers have in common? Is it a bad thing that they did not trade?", hint: "Buyers with low values and sellers with high costs are left out: there is no price at which both would gain. That is the market doing its job: goods go to those who value them most, made by those who can make them most cheaply.", setup: () => { resetSliders(); S.vals.set(true, true); S.speed.set(1, true); restart(); } },
    { title: "A demand shock", q: "Let the price settle, then drag <b>Buyers' values</b> up by £20 (the product has gone viral). Predict the new price and quantity before the traders find them. Does the price rise by the full £20?", hint: "Demand shifts right: price and quantity both rise, but price rises by less than £20 because higher prices pull in extra sellers. How the £20 is shared between a higher price and a higher quantity depends on how steep the supply curve is.", setup: () => { resetSliders(); restart(); } },
    { title: "Who really pays a tax?", q: "The government taxes sellers £20 per unit. Before running it: will the price buyers pay rise by £20, £0, or something between? Watch what happens to the number of trades too.", hint: "The price rises by about £10: the burden is shared, even though sellers hand over the money. The grey triangle is the deadweight loss: trades that would have benefited both sides but no longer happen. Nobody gets that money, not even the government.", setup: () => { resetSliders(); S.tax.set(20, true); restart(); } },
    { title: "Tax and elasticity", q: "Same £20 tax, but now buyers are desperate (a steep, inelastic demand curve: think petrol or cigarettes). Who bears most of the tax now? How much does quantity fall?", hint: "The side that is less able to walk away bears more of the tax. With inelastic demand the price rises by nearly the whole tax, quantity barely falls and the deadweight loss is small: which is why governments tax fuel, alcohol and tobacco.", setup: () => { resetSliders(); S.tax.set(20, true); S.dsp.set(2.4, true); restart(); } },
    { title: "Rent control", q: "A price cap of £45 is imposed, well below the equilibrium. What happens to the number of trades? Count the buyers who wanted to buy at £45 but could not. Who ends up with the goods?", hint: "Fewer sellers are willing at £45, so fewer trades happen and there is a shortage. The lucky buyers gain, but who gets the goods is now down to luck, not who values them most: a keen buyer may miss out while a lukewarm one gets served. Queues, waiting lists and side-payments follow.", setup: () => { resetSliders(); S.cap.set(45, true); restart(); } },
    { title: "A minimum price", q: "Now a price floor of £75 (as with a minimum wage, where the 'sellers' are workers). What happens to the quantity traded? Who gains and who loses?", hint: "Sellers who do trade gain from the higher price, but fewer units are bought and there is a surplus of willing sellers who cannot find a buyer. How big that effect is depends on how elastic demand is: try steepening the demand curve.", setup: () => { resetSliders(); S.floor.set(75, true); restart(); } },
    { lvl: "adv", title: "PED and total revenue", q: "Raise sellers' costs step by step (£−20, 0, +20). Each time read the price, the quantity, total revenue and PED. When does a higher price bring in more revenue?", hint: "Total revenue rises with price while demand is inelastic (|PED| < 1) and falls once it is elastic (|PED| > 1). It is greatest where PED = −1, the midpoint of a straight-line demand curve (here about £50).", setup: () => { resetSliders(); S.ssh.set(-20); restart(); } },
    { lvl: "adv", title: "Luxury, necessity or inferior?", q: "Raise incomes by 10% for each kind of good. Read the YED tile. Which way does demand shift each time, and by how much?", hint: "A luxury (YED 2) gains 20% at the old price: demand shifts right a long way. A necessity (0.5) shifts a little. An inferior good (−0.8) shifts left: people switch to better alternatives when they are richer.", setup: () => { resetSliders(); S.inc.set(10); S.good.set("lux"); shiftD(); restart(); } },
    { lvl: "adv", title: "Substitutes and complements", q: "The price of a substitute rises by 10%. Then make it a complement instead. Predict each shift before you look.", hint: "Substitute dearer: buyers switch to this good, demand shifts right (XED positive). Complement dearer: fewer buy the pair, demand for this good shifts left (XED negative).", setup: () => { resetSliders(); S.relp.set(10); S.rel.set("sub"); shiftD(); restart(); } },
  ],
  batch: [
    { lvl: "adv", title: "Total revenue and price", question: "As supply shifts and the price changes, where is sellers' total revenue (price × quantity) greatest?", how: "24 traders each side; sellers' costs shifted from −30 to +30; revenue = mean price × trades per day after the market settles.", xLabel: "shift in sellers' costs (£)", yLabel: "total revenue (£ per day)", xs: [-30, -20, -10, 0, 10, 20, 30], reps: 6, yMin: 0,
      theory: x => { const P = 60 + x / 2; return P * 24 * (100 - P) / 80; }, theoryLabel: "P × Q on the demand curve", run: (x, r) => settle(r, { sShift: x }, st => st.price * st.q), note: "Revenue is greatest where demand is unit elastic (PED = −1, here at £50). The points sit about 15% above the line because the pit trades one or two more units a day than the curves predict: with random meetings, a few buyers and sellers who would be priced out at equilibrium find each other early in the day (real trading-floor experiments show the same). The peak is in the same place. Where demand is elastic (higher prices), a price rise lowers revenue; where it is inelastic, a price rise raises it." },
    { lvl: "adv", title: "PED along a straight demand curve", question: "Is price elasticity the same everywhere on a straight-line demand curve?", how: "60 traders a side. Arc PED from two settled markets £6 apart in sellers' costs: (%ΔQ) ÷ (%ΔP) using mid-points.", xLabel: "shift in sellers' costs (£)", yLabel: "PED", xs: [-25, -15, -5, 5, 15], reps: 8,
      theory: x => { const P = 60 + (x + 3) / 2; return -P / (100 - P); }, theoryLabel: "−P ÷ (100 − P)", run: (x, r) => { const A = settle2(r, { sShift: x, n: 60 }), B = settle2(r, { sShift: x + 6, n: 60 }), a = A[0], qa = A[1], b = B[0], qb = B[1]; const dp = (b - a) / ((a + b) / 2); return Math.abs(dp) < 0.005 ? null : ((qb - qa) / ((qa + qb) / 2)) / dp; }, note: "The same slope, but PED grows (more elastic) at higher prices and smaller quantities, because it compares percentage changes. Single markets are noisy: look at the means." },
    { title: "Tax and the price buyers pay", question: "If sellers are taxed £t per unit, how much does the price rise?", how: "24 buyers and 24 sellers. The market settles for 8 days; the mean price over the next 5 days is recorded.", xLabel: "tax per unit (£)", yLabel: "price paid by buyers (£)", xs: [0, 5, 10, 15, 20, 30, 40], reps: 8,
      theory: t => 60 + t / 2, theoryLabel: "equilibrium (half the tax passed on)", run: (t, r) => settle(r, { tax: t }, s => s.price), note: "Prices come from haggling, not from an auctioneer, and each market has its own random set of traders. Individual trades scatter around the equilibrium, especially with only a couple of dozen traders." },
    { title: "Deadweight loss of a tax", question: "Does doubling a tax double the harm?", how: "Deadweight loss = the largest possible total gain from trade minus the gain actually achieved (buyers + sellers + tax revenue).", xLabel: "tax per unit (£)", yLabel: "total gains lost (£ per day)", xs: [0, 10, 20, 30, 40, 50], reps: 8, yMin: 0,
      theory: t => 24 / 160 * t * t / 2, theoryLabel: "∝ tax² (the triangle)", run: (t, r) => settle(r, { tax: t }, (s, m) => m.theory().max - s.total), note: "Even with no tax the pit loses a little (about £30 a day), because random haggling sometimes pairs the 'wrong' traders, so the points sit a little above the triangle. The loss from the tax grows with the square of the tax: doubling the tax roughly quadruples the damage." },
    { title: "Price cap and quantity", question: "How does a maximum price change the number of trades?", how: "Equilibrium price is about £60. The cap is set at different levels and the trades per day are counted.", xLabel: "price cap (£)", yLabel: "units traded per day", xs: [30, 40, 50, 60, 70, 80], reps: 8, yMin: 0,
      theory: c => 24 * Math.min(c - 20, 40) / 80, theoryLabel: "sellers willing at that price", run: (c, r) => settle(r, { cap: c }, s => s.q), note: "Below the equilibrium the quantity is limited by how many sellers can cover their costs at the capped price. Above it, the cap makes no difference at all: it is 'not binding'. (Uncapped, the pit trades about 14 units rather than the 12 the curves predict, because random meetings let a few low-value buyers and low-cost sellers trade with each other.)" },
    { title: "Thin and thick markets", question: "Is the price steadier when there are more traders?", how: "After 8 days to settle, the average price on each of the next 10 days is recorded. Result = how much those daily prices vary (their standard deviation).", xLabel: "traders on each side", yLabel: "day-to-day variation in price (£)", xs: [4, 8, 16, 32, 60], reps: 10, yMin: 0,
      run: (n, r) => { const m = new Market(r, { n }); for (let i = 0; i < 8; i++) m.runDay(); const p = []; for (let i = 0; i < 10; i++) { const st = m.runDay(); if (isFinite(st.price)) p.push(st.price); } return p.length > 2 ? K.sd(p) : null; }, note: "In a thin market each day's price depends on which few traders happened to meet, so it jumps about. In a thick market those accidents average out. That is one reason trade concentrates in exchanges and marketplaces, and why prices of rarely traded things (houses, paintings) are so uncertain." },
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "4EC1 1.2", text: "Demand falls as price rises (movement along the curve); income, tastes and the prices of related goods shift it. Supply rises with price; costs, technology and taxes shift it." },
      { lvl: "std", tag: "4EC1 1.2", text: "Equilibrium is where demand equals supply. Above it there is a surplus, below it a shortage; prices move to clear them (the price mechanism)." },
      { lvl: "std", tag: "4EC1 1.2", text: "PED = % change in quantity demanded ÷ % change in price. Inelastic (|PED| < 1): a price rise raises total revenue. Elastic (|PED| > 1): a price rise lowers total revenue." },
      { lvl: "adv", tag: "9EC0 1.2.3", text: "YED = %ΔQd ÷ %Δincome: normal goods positive (luxuries above 1, necessities 0–1), inferior goods negative. XED = %ΔQd of A ÷ %ΔP of B: substitutes positive, complements negative." },
      { lvl: "adv", tag: "9EC0 1.2.3", text: "PED changes along a straight-line demand curve: elastic at high prices, unit elastic at the midpoint (where total revenue is greatest), inelastic at low prices." },
      { lvl: "adv", tag: "9EC0 1.2.7", text: "Functions of the price mechanism: rationing (higher prices ration scarce goods), signalling (prices show where demand is), incentive (profits encourage more supply)." },
      { lvl: "adv", tag: "9EC0 1.2.8", text: "Consumer surplus: the difference between what buyers are willing to pay and the price. Producer surplus: price minus the minimum sellers would accept." }
    ],
    questions: [
      { lvl: "std", marks: 2, q: "The price of a good rises from £50 to £55 and the quantity demanded falls from 200 to 170. Calculate the PED.", ans: "<ul><li>%ΔQ = −15%, %ΔP = +10%</li><li>PED = −1.5 (elastic)</li></ul>" },
      { lvl: "std", marks: 4, q: "Demand is Qd = 120 − 2P and supply is Qs = 3P − 30 (P in £). Find the equilibrium price and quantity. The government sets a maximum price of £20: how big is the shortage?", ans: "<ul><li>120 − 2P = 3P − 30, so 5P = 150, P = £30</li><li>Q = 120 − 60 = 60</li><li>at £20: Qd = 80, Qs = 30</li><li>shortage = 80 − 30 = 50 units</li></ul>" },
      { lvl: "std", marks: 3, q: "Explain why a firm selling a good with inelastic demand might raise its price.", ans: "<ul><li>quantity falls by a smaller percentage than the price rises</li><li>so total revenue rises</li><li>and costs may fall as fewer units are made, so profit rises</li></ul>" },
      { lvl: "adv", marks: 3, q: () => `In the pit now, the textbook price is £${(mk ? mk.theory().p : 60).toFixed(0)}. Use the demand curve to explain whether demand is elastic or inelastic at this price.`, ans: () => { const P = mk ? mk.theory().p : 60, e = pedNow(); return `<ul><li>PED = (ΔQ/ΔP) × P/Q ≈ ${isFinite(e) ? e.toFixed(2) : "–"}</li><li>${Math.abs(e) > 1 ? "elastic: |PED| > 1, so a price cut would raise revenue" : "inelastic: |PED| < 1, so a price rise would raise revenue"}</li><li>on a straight line, demand is more elastic at higher prices</li></ul>`; } },
      { lvl: "adv", marks: 2, q: "Incomes rise by 5% and the quantity of bus journeys demanded falls by 2%. Calculate YED and state what kind of good this is.", ans: "<ul><li>YED = −2 ÷ 5 = −0.4</li><li>negative: an inferior good</li></ul>" }
    ]
  },
  notes: `<h3>The rules</h3><ul><li>Each buyer wants one unit a day and has a private value; each seller can make one unit and has a private cost.</li><li>Traders shop around a little: a buyer compares three sellers and approaches the cheapest, or a seller seeks out the keenest of three buyers. The buyer has a bid in mind, the seller an asking price. If bid ≥ ask they trade halfway between.</li><li>If not, both give ground: the bid creeps up towards the buyer's value, the ask creeps down towards the seller's cost (plus any tax).</li><li>Next day everyone opens near yesterday's average price.</li></ul>
  <h3>The diagram</h3><p>The demand curve is the buyers' values sorted from highest to lowest; the supply curve is the sellers' costs sorted from lowest to highest. <b>Consumer surplus</b> = value − price. <b>Producer surplus</b> = price − cost (− tax). <b>Deadweight loss</b> = gains from trade that no longer happen.</p>
  <h3>Assumptions and simplifications</h3><ul><li>One identical product, one unit each, no stock carried over, no advertising or brand loyalty.</li><li>Traders follow a simple rule of thumb; they are not strategic and never collude.</li><li>Meetings are random, so some buyers and sellers who would be priced out at the textbook equilibrium trade with each other before the keenest traders are matched. The pit therefore trades a unit or two more than the curves predict, and loses a little of the possible gain from trade, as real classroom trading pits do.</li><li>Values and costs are fixed from day to day unless you move a slider.</li><li>Taxes are collected from sellers. (Taxing buyers instead gives the same outcome: try explaining why.)</li><li>Under a price cap, who gets served is random. The shaded areas show the best case, in which the keenest buyers are served.</li><li>Straight-line theory in the batch run assumes evenly spread values and costs.</li></ul>`,
});
let g = ui.group("The market");
S.n = K.slider(g, { label: "Traders on each side", min: 4, max: 60, step: 1, value: 24, on: () => restart() });
S.dsh = K.slider(g, { label: "Buyers' values (shift demand)", min: -30, max: 30, step: 1, value: 0, fmt: v => (v > 0 ? "+" : "") + "£" + v, on: () => shiftD() });
S.ssh = K.slider(g, { label: "Sellers' costs (shift supply)", min: -30, max: 30, step: 1, value: 0, fmt: v => (v > 0 ? "+" : "") + "£" + v, on: v => { mk.o.sShift = v; mk.apply(); } });
S.dsp = K.slider(g, { label: "Demand steepness", min: 0.2, max: 2.5, step: 0.1, value: 1, fmt: v => v.toFixed(1) + (v > 1.6 ? " · inelastic" : v < 0.6 ? " · elastic" : ""), on: v => { mk.o.dSpread = v; shiftD(); } });
S.ssp = K.slider(g, { label: "Supply steepness", min: 0.2, max: 2.5, step: 0.1, value: 1, fmt: v => v.toFixed(1) + (v > 1.6 ? " · inelastic" : v < 0.6 ? " · elastic" : ""), on: v => { mk.o.sSpread = v; mk.apply(); } });
const gE = g = ui.group("Elasticities (A level)");
S.good = K.seg(g, { label: "The good is", value: "nec", options: [["nec", "a necessity (YED 0.5)"], ["lux", "a luxury (YED 2)"], ["inf", "inferior (YED −0.8)"]], on: () => shiftD() });
S.inc = K.slider(g, { label: "Change in buyers' incomes", min: -20, max: 20, step: 1, value: 0, fmt: v => (v > 0 ? "+" : "") + v + "%", on: () => shiftD() });
S.rel = K.seg(g, { label: "A related good is", value: "sub", options: [["sub", "a substitute (XED +1.5)"], ["comp", "a complement (XED −1)"]], on: () => shiftD() });
S.relp = K.slider(g, { label: "Change in the related good's price", min: -20, max: 20, step: 1, value: 0, fmt: v => (v > 0 ? "+" : "") + v + "%", on: () => shiftD() });
g = ui.group("Government");
S.tax = K.slider(g, { label: "Tax on sellers, per unit", min: 0, max: 50, step: 1, value: 0, fmt: v => v ? "£" + v : "none", on: v => mk.o.tax = v });
S.cap = K.slider(g, { label: "Maximum price (cap)", min: 20, max: 121, step: 1, value: 121, fmt: v => v > 120 ? "none" : "£" + v, on: v => mk.o.cap = v > 120 ? 999 : v });
S.floor = K.slider(g, { label: "Minimum price (floor)", min: 0, max: 110, step: 1, value: 0, fmt: v => v ? "£" + v : "none", on: v => mk.o.floor = v });
g = ui.group("View");
S.vals = K.toggle(g, { label: "Show everyone's private value or cost", value: true, on: v => showVals = v });
S.speed = K.slider(g, { label: "Speed", min: 1, max: 6, step: 1, value: 2, fmt: v => v < 6 ? v + "×" : "a day per blink", on: v => speed = v });
ui.headerSpeed(S.speed);   // playback speed lives in the header, beside Pause and Reset
g = ui.group("Today against the textbook");
const read = K.readout(g, [["p", "Average price today"], ["pt", "Textbook price"], ["q", "Trades today"], ["qt", "Textbook quantity"], ["eff", "Efficiency yesterday"], ["dwl", "Textbook deadweight loss"], ["tr", "Total revenue (textbook)"], ["ped", "PED at this price"], ["yed", "YED / XED (A level)"]]);

// income and related-good shifts: a demand shift of £Δ changes quantity at the old price by Δ ÷ (40 × steepness) of the midpoint quantity, so Δ = 0.4 × steepness × elasticity × % change
const YED = { nec: 0.5, lux: 2, inf: -0.8 }, XED = { sub: 1.5, comp: -1 };
const extraShift = () => 0.4 * S.dsp.value * (YED[S.good.value] * S.inc.value + XED[S.rel.value] * S.relp.value);
function shiftD() { if (!mk) return; mk.o.dShift = S.dsh.value + extraShift(); mk.o.dSpread = S.dsp.value; mk.apply(); }
// textbook quantity demanded at price P (a straight line through the buyers' values), and point PED there
const qd = (P, sh) => Math.max(0, Math.min(1, (60 + sh + 40 * S.dsp.value - P) / (80 * S.dsp.value))) * S.n.value;
function pedNow() { const P = mk.theory().p, Q = qd(P, mk.o.dShift); return Q > 0 ? -(S.n.value / (80 * S.dsp.value)) * P / Q : NaN; }
function resetSliders() { S.inc.set(0); S.relp.set(0); S.good.set("nec"); S.rel.set("sub"); S.dsh.set(0); S.ssh.set(0); S.dsp.set(1); S.ssp.set(1); S.tax.set(0); S.cap.set(121); S.floor.set(0); S.n.set(24); }
function restart() {
  mk = new Market(K.rng(Date.now()), { n: S.n.value, dShift: S.dsh.value + extraShift(), sShift: S.ssh.value, dSpread: S.dsp.value, sSpread: S.ssp.value, tax: S.tax.value, cap: S.cap.value > 120 ? 999 : S.cap.value, floor: S.floor.value });
  stalls = [null, null, null]; pops = []; allTrades = []; pause = 0; place();
}
// ---- Layout: the pit on the left, the diagram on the right ----
const cv = ui.canvas(() => mk && place()); let PW = 400;
const lab = K.labels(cv);   // sharp text labels (K.labels): prices, names and the diagram's labels as real web text, crisp at any zoom
/* When a setting changes, the demand and supply steps glide to their new places (K.ease.follow) instead of jumping, so you can
   see which way they moved. Only the picture glides: the equilibrium, the trades and every number shown are exact. */
const shown = {};
function glide(key, arr, dt) {
  const o = shown[key]; if (!o || o.length !== arr.length || !(dt > 0)) return (shown[key] = arr.slice());
  for (let k = 0; k < arr.length; k++) o[k] = isFinite(arr[k]) && isFinite(o[k]) ? K.ease.follow(o[k], arr[k], dt, 0.45) : arr[k];
  return o;
}
function place() {
  PW = cv.w * 0.44; const n = mk.o.n, cols = Math.ceil(n / (n > 30 ? 3 : 2)), dx = (PW - 50) / cols;
  const put = (list, top) => list.forEach((a, i) => { const row = Math.floor(i / cols), col = i % cols; a.hx = 30 + dx * (col + .5) + (row % 2) * dx * .25; a.hy = top ? 62 + row * 46 : cv.h - 64 - row * 46; if (a.x == null) { a.x = a.hx; a.y = a.hy; } });
  put(mk.buyers, true); put(mk.sellers, false);
}
const labId = new WeakMap(); let labN = 0; const idOf = a => labId.get(a) || (labId.set(a, ++labN), labN);   // a steady label key for each trader
function person(c, a, col, label) {
  const sc = mk.o.n > 30 ? 0.8 : 1, x = a.x, y = a.y; c.globalAlpha = a.done ? 0.32 : 1;
  c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.ellipse(x, y + 13 * sc, 9 * sc, 3 * sc, 0, 0, 6.3); c.fill();
  bust(c, x, y + 12 * sc, 30 * sc, col, Math.round(x / 9) + Math.round(y / 13));   /* a drawn trader, shirt in their side's colour */
  if (showVals) lab.put(x, y + 26 * sc, label, { key: "v" + idOf(a), align: "center", size: mk.o.n > 30 ? 9 : 10.5, color: a.done ? "rgba(223,232,247,.35)" : "#dfe8f7" });
  if (a.done && a.price != null) lab.put(x, y - 17 * sc, "✓ " + money(a.price), { key: "d" + idOf(a), align: "center", size: 10, weight: 600, color: "rgba(126,231,135,.8)" });
  c.globalAlpha = 1;
}
function draw(dt) {
  lab.begin(); const c = cv.ctx, w = cv.w, h = cv.h; const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#0d152b"); bg.addColorStop(1, "#080c18"); c.fillStyle = bg; c.fillRect(0, 0, w, h);
  // --- the pit
  LOOK.card(c, 10, h / 2 - 46, PW - 20, 92, { r: 14, fill: "#141d33", stroke: "#24324f" });   /* the trading floor */
  lab.put(14, 18, "BUYERS" + (showVals ? "  (the most each would pay)" : ""), { color: "#5ad1ff", size: 11, weight: 600, key: "buyers", avoid: "move" }); lab.put(14, h - 8, "SELLERS" + (showVals ? "  (the least each would accept" + (mk.o.tax ? ", before tax)" : ")") : ""), { color: "#ffb454", size: 11, weight: 600, key: "sellers" });
  lab.put(PW / 2, h / 2 - 30, `DAY ${mk.day}  ·  TRADING FLOOR`, { align: "center", color: "#8fa0bf", size: 11, weight: 600, key: "day" });
  for (const a of [...mk.buyers, ...mk.sellers]) { const tx = a.tx != null ? a.tx : a.hx, ty = a.ty != null ? a.ty : a.hy, k = 0.43 / Math.max(1, speed * .7); a.x = K.ease.follow(a.x, tx, dt, k); a.y = K.ease.follow(a.y, ty, dt, k); }   // traders glide to their stalls at the same pace at any frame rate
  mk.buyers.forEach(b => person(c, b, "#5ad1ff", money(b.v))); mk.sellers.forEach(s => person(c, s, "#ffb454", money(s.c)));
  // speech bubbles at the stalls
  for (const st of stalls) if (st && st.t > 0.35) {
    const bub = (a, txt, up, col) => { const y = a.y + (up ? -30 : 34); c.font = "600 11px Segoe UI,sans-serif"; const tw = c.measureText(txt).width + 12; c.fillStyle = "rgba(8,14,26,.9)"; c.strokeStyle = col; c.lineWidth = 1; c.beginPath(); c.roundRect(a.x - tw / 2, y - 10, tw, 19, 6); c.fill(); c.stroke(); lab.put(a.x, y + 4, txt, { align: "center", color: col, size: 11, weight: 600, fade: false }); };   // fade: false, so the words appear with their bubble
    bub(st.ev.b, "bid " + money(st.ev.bid), true, "#5ad1ff"); bub(st.ev.s, "ask " + money(st.ev.ask), false, "#ffb454");
    if (st.t > 0.7) lab.put(st.ev.b.x + 24, h / 2 + 5, st.ev.deal ? "deal " + money(st.ev.price) : "no deal", { color: st.ev.deal ? "#7ee787" : "#ff6b81", size: 15, weight: 600, fade: false });
  }
  // --- the diagram
  const th = mk.theory(), n = mk.o.n, gx0 = PW + 62, gx1 = w - 22, gy0 = 30, gy1 = h - 40, PMAX = 130, X = q => gx0 + q / n * (gx1 - gx0), Y = p => gy1 - Math.min(p, PMAX) / PMAX * (gy1 - gy0);
  c.strokeStyle = "#1f2c47"; c.lineWidth = 1; c.font = "11px Segoe UI,sans-serif"; c.fillStyle = "#8fa0bf"; c.textAlign = "right";
  for (let p = 0; p <= PMAX; p += 20) { c.beginPath(); c.moveTo(gx0, Y(p)); c.lineTo(gx1, Y(p)); c.stroke(); lab.put(gx0 - 6, Y(p) + 4, "£" + p, { align: "right", size: 11, color: "#8fa0bf", key: "p" + p }); }
  c.textAlign = "center"; const qs = n > 30 ? 10 : n > 12 ? 4 : 2; for (let q = 0; q <= n; q += qs) lab.put(X(q), gy1 + 15, q, { align: "center", size: 11, color: "#8fa0bf", key: "q" + q }); lab.put((gx0 + gx1) / 2, gy1 + 31, "quantity (units per day)", { align: "center", size: 11, color: "#8fa0bf", key: "qaxis" });
  c.save(); c.translate(PW + 16, (gy0 + gy1) / 2); c.rotate(-Math.PI / 2); c.fillText("price", 0, 0); c.restore();
  // shaded gains from trade (textbook best case)
  const D = glide("D", th.D, dt), S = glide("S", th.S, dt), S0 = glide("S0", th.S0, dt), pE = glide("p", [isFinite(th.p) ? th.p : NaN], dt)[0];
  const pBuy = pE, pSell = pE - mk.o.tax;
  for (let k = 0; k < th.q0; k++) {
    if (k < th.q) { c.fillStyle = "rgba(90,209,255,.22)"; c.fillRect(X(k), Y(D[k]), X(k + 1) - X(k), Y(pBuy) - Y(D[k])); c.fillStyle = "rgba(255,180,84,.22)"; c.fillRect(X(k), Y(pSell), X(k + 1) - X(k), Y(S0[k]) - Y(pSell)); if (mk.o.tax) { c.fillStyle = "rgba(196,161,255,.3)"; c.fillRect(X(k), Y(pBuy), X(k + 1) - X(k), Y(pSell) - Y(pBuy)); } }
    else { c.fillStyle = "rgba(160,170,190,.3)"; c.fillRect(X(k), Y(D[k]), X(k + 1) - X(k), Y(S0[k]) - Y(D[k])); }
  }
  const steps = (arr, col, dash, wd) => { c.strokeStyle = col; c.lineWidth = wd || 2.5; c.setLineDash(dash || []); c.beginPath(); arr.forEach((v, k) => { k ? c.lineTo(X(k), Y(v)) : c.moveTo(X(0), Y(v)); c.lineTo(X(k + 1), Y(v)); }); c.stroke(); c.setLineDash([]); };
  if (mk.o.tax) steps(S0, "#ffb454", [4, 4], 1.5); steps(D, "#5ad1ff"); steps(S, "#ffb454");
  lab.put(X(0) + 6, Y(D[0]) - 7, "Demand", { color: "#5ad1ff", size: 12, weight: 600, key: "D" }); lab.put(X(n) - 4, Y(S[n - 1]) - 7, mk.o.tax ? "Supply + tax" : "Supply", { align: "right", color: "#ffb454", size: 12, weight: 600, key: "S" });
  const hline = (p, col, txt) => { c.strokeStyle = col; c.lineWidth = 1.5; c.setLineDash([7, 4]); c.beginPath(); c.moveTo(gx0, Y(p)); c.lineTo(gx1, Y(p)); c.stroke(); c.setLineDash([]); lab.put(gx1 - 4, Y(p) - 5, txt, { align: "right", color: col, size: 11, weight: 600, key: "h" + col }); };
  if (mk.o.cap < 200) hline(mk.o.cap, "#ff6b81", "price cap " + money(mk.o.cap) + (th.note === "shortage" ? ` · shortage of ${th.gapN}` : " · not binding"));
  if (mk.o.floor > 0) hline(mk.o.floor, "#7ee787", "price floor " + money(mk.o.floor) + (th.note === "surplus" ? ` · surplus of ${th.gapN}` : " · not binding"));
  if (isFinite(th.p)) { c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(gx0, Y(pE)); c.lineTo(X(th.q), Y(pE)); c.lineTo(X(th.q), gy1); c.stroke(); c.setLineDash([]); }
  // today's trades, in the order they happened
  mk.trades.forEach((t, k) => LOOK.ball(c, X(k + .5), Y(t.price), 4.4, "#ffffff"));
  // legend
  c.font = "11px Segoe UI,sans-serif"; c.textAlign = "left"; let ly = gy0 + 4; const lx = gx0 + (gx1 - gx0) * 0.34;
  for (const [col, txt] of [["rgba(90,209,255,.6)", "buyers' gain " + money(th.cs)], ["rgba(255,180,84,.6)", "sellers' gain " + money(th.ps)], ...(mk.o.tax ? [["rgba(196,161,255,.7)", "tax revenue " + money(th.tax)]] : []), ...(th.dwl > 0.5 ? [["rgba(160,170,190,.7)", "deadweight loss " + money(th.dwl)]] : []), ["#fff", "● today's trades"]]) { c.fillStyle = "rgba(8,14,26,.6)"; c.fillRect(lx - 4, ly - 9, 182, 15); c.fillStyle = col; if (txt[0] !== "●") c.fillRect(lx, ly - 6, 10, 10); lab.put(txt[0] === "●" ? lx : lx + 15, ly + 3, txt, { color: txt[0] === "●" ? "#fff" : "#dfe8f7", size: 11, key: "leg" + txt.split(" ")[0] }); ly += 16; }
  lab.end();
}
const chP = K.chart(ui.dock, { title: "Every trade so far", xLabel: "day", yLabel: "price (£)" });
const chS = K.chart(ui.dock, { title: "Who gains from trade (per day)", xLabel: "day", yLabel: "£", yMin: 0 });
let frame = 0;
function finishDay() { mk.endDay(); pause = speed >= 6 ? 0 : 0.9; }
ui.run(dt => {
  if (pause > 0) { pause -= dt * Math.max(1, speed / 2); if (pause <= 0) { mk.newDay(); for (const a of [...mk.buyers, ...mk.sellers]) a.tx = a.ty = null; } return; }
  if (speed >= 6) { while (mk.open()) { const ev = mk.meet(); if (ev && ev.deal) allTrades.push([mk.day + mk.trades.length / (mk.o.n + 1), ev.price]); } finishDay(); mk.newDay(); stalls = [null, null, null]; return; }
  // up to three pairs haggle at once, each at its own stall
  for (let k = 0; k < 3; k++) {
    let st = stalls[k];
    if (!st) { if (!mk.open()) continue; const ev = mk.meet(); if (!ev) continue; const x = PW * (0.2 + 0.3 * k); ev.b.tx = x; ev.b.ty = cv.h / 2 - 12; ev.s.tx = x; ev.s.ty = cv.h / 2 + 16; stalls[k] = { ev, t: 0 }; if (ev.deal) allTrades.push([mk.day + mk.trades.length / (mk.o.n + 1), ev.price]); continue; }
    st.t += dt * speed * 4; if (st.t > 1.25) { st.ev.b.tx = st.ev.b.ty = st.ev.s.tx = st.ev.s.ty = null; stalls[k] = null; }
  }
  if (!mk.open() && stalls.every(s => !s)) finishDay();
  if (allTrades.length > 2500) allTrades.splice(0, 500);
}, dt => {
  draw(dt); if (frame++ % 5) return; const th = mk.theory(), H = mk.history, st = mk.stats();
  chP.draw([{ pts: allTrades, type: "dots", color: K.cssVar("--s0"), r: 2.2, alpha: .7, label: "trades" }, { pts: H.map(d => [d.day + .5, d.price]), color: K.cssVar("--s2"), label: "daily average", width: 2.2 }], { hlines: isFinite(th.p) ? [{ y: th.p, label: "textbook equilibrium", color: K.cssVar("--s1") }] : [], xMin: Math.max(1, mk.day - 24), xMax: mk.day + 1 });
  chS.draw([{ pts: H.map(d => [d.day, d.cs]), color: K.cssVar("--s0"), label: "buyers" }, { pts: H.map(d => [d.day, d.ps]), color: K.cssVar("--s1"), label: "sellers" }, { pts: H.map(d => [d.day, d.tax]), color: K.cssVar("--s4"), label: "tax" }, { pts: H.map(d => [d.day, d.total]), color: K.cssVar("--s2"), label: "total", width: 2.4 }], { hlines: [{ y: th.max, label: "largest possible total" }], xMin: Math.max(1, mk.day - 24), xMax: mk.day + 1 });
  const last = H[H.length - 1];
  read.set("p", isFinite(st.price) ? "£" + st.price.toFixed(1) : "–"); read.set("pt", isFinite(th.p) ? "£" + th.p.toFixed(1) : "–"); read.set("q", st.q); read.set("qt", th.q); read.set("eff", last ? (last.total / th.max * 100).toFixed(0) + "%" : "–"); read.set("dwl", "£" + Math.max(0, th.dwl).toFixed(0)); const adv = ui.level === "adv"; read.set("tr", isFinite(th.p) ? "£" + (th.p * th.q).toFixed(0) : "–"); const e = pedNow(); read.set("ped", isFinite(e) ? e.toFixed(2) + (Math.abs(e) > 1 ? " (elastic)" : " (inelastic)") : "–");
  if (adv) { const P0 = th.p, base = qd(P0, S.dsh.value), y = S.inc.value ? ((qd(P0, S.dsh.value + 0.4 * S.dsp.value * YED[S.good.value] * S.inc.value) - base) / base * 100) / S.inc.value : NaN, x = S.relp.value ? ((qd(P0, S.dsh.value + 0.4 * S.dsp.value * XED[S.rel.value] * S.relp.value) - base) / base * 100) / S.relp.value : NaN; read.set("yed", `${isFinite(y) ? y.toFixed(2) : "–"} / ${isFinite(x) ? x.toFixed(2) : "–"}`); } else read.set("yed", "A level");
  gE.style.display = adv ? "" : "none";
});
restart();
ui.tip("Blue buyers and orange sellers meet in the middle and haggle. Watch the white dots on the diagram.", 8000);
