/* =====================================================================
   LUCK, SKILL AND THE LEAGUE
   Sixteen clubs, each with a hidden true skill. A match is decided by
   goals, and goals are rare, chancy events:
       goals scored ~ Poisson( 1.3 x e^(skill difference / 2) )
   so the better side usually wins but often does not. How many games
   does it take for skill to show through the luck? Does the best team
   win the league? The cup? And what really happens when a struggling
   club sacks its manager?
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
const NT = 16;
const NAMES = ["Ashford Rovers", "Brackley Town", "Calder United", "Dunmore City", "Eastleigh Athletic", "Fenwick Wanderers", "Glenmoor", "Harlow Borough", "Inverleigh", "Jesmond Park", "Kestrel Vale", "Larkhill", "Marlow Albion", "Northgate", "Oakhampton", "Penrose County"];
const HUES = [0, 22, 45, 70, 100, 140, 165, 190, 210, 230, 255, 280, 305, 330, 350, 60];
const tcol = (i, l = 58) => `hsl(${HUES[i]},70%,${l}%)`;

function poisson(r, lam) { const L = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; }
// One match: expected goals depend on the gap in skill, plus a bonus for playing at home
function playMatch(r, sh, sa, home) { const d = (sh - sa) / 2 + home; return [poisson(r, 1.3 * Math.exp(d)), poisson(r, 1.3 * Math.exp(-d))]; }
function makeSkills(r, spread) { const s = []; for (let i = 0; i < NT; i++) s.push(r.gauss() * spread); return s; }
// Fixture list: every club meets every other, home and away ("double round robin" = 30 games), repeated if asked
function fixtures(rounds) {
  const ids = [...Array(NT).keys()], half = [];
  for (let rd = 0; rd < NT - 1; rd++) { const m = []; for (let k = 0; k < NT / 2; k++) { const a = ids[k], b = ids[NT - 1 - k]; m.push(rd % 2 ? [a, b] : [b, a]); } half.push(m); ids.splice(1, 0, ids.pop()); }
  const one = half.concat(half.map(m => m.map(([a, b]) => [b, a]))); let all = []; for (let k = 0; k < rounds; k++) all = all.concat(one); return all;
}
class Season {
  constructor(r, skills, o = {}) {
    this.r = r; this.s = skills; this.o = Object.assign({ home: 0.15, robins: 1, sack: false }, o); this.fx = fixtures(this.o.robins); this.round = 0;
    this.t = skills.map((_, i) => ({ i, P: 0, W: 0, D: 0, L: 0, GF: 0, GA: 0, Pts: 0, form: [], since: 99, watch: null, sacked: 0 })); this.hist = [skills.map(() => 0)]; this.last = []; this.news = []; this.bounce = [];
  }
  get done() { return this.round >= this.fx.length; }
  playRound() {
    if (this.done) return; this.last = []; this.news = [];
    for (const [h, a] of this.fx[this.round]) {
      const [gh, ga] = playMatch(this.r, this.s[h], this.s[a], this.o.home); this.last.push([h, a, gh, ga]);
      for (const [me, gf, ga2] of [[h, gh, ga], [a, ga, gh]]) {
        const T = this.t[me], pts = gf > ga2 ? 3 : gf === ga2 ? 1 : 0; T.P++; T.GF += gf; T.GA += ga2; T.Pts += pts; pts === 3 ? T.W++ : pts === 1 ? T.D++ : T.L++; T.form.push(pts); T.since++;
        // A manager is sacked after 5 games with 3 points or fewer. NOTE: the sacking changes nothing about the team's skill.
        if (T.watch) { T.watch.after.push(pts); if (T.watch.after.length === 5) { this.bounce.push([T.watch.before / 5, T.watch.after.reduce((x, y) => x + y, 0) / 5]); T.watch = null; } }
        if (this.o.sack && T.since >= 10 && T.form.length >= 5 && !T.watch) { const l5 = T.form.slice(-5).reduce((x, y) => x + y, 0); if (l5 <= 3) { T.watch = { before: l5, after: [] }; T.since = 0; T.sacked++; this.news.push(me); } }
      }
    }
    this.round++; this.hist.push(this.t.map(T => T.Pts));
  }
  finish() { while (!this.done) this.playRound(); return this; }
  order() { return this.t.slice().sort((a, b) => b.Pts - a.Pts || (b.GF - b.GA) - (a.GF - a.GA) || b.GF - a.GF || a.i - b.i); }
  champion() { return this.order()[0].i; }
}
// A knockout cup: random draw, one match per tie, a drawn game goes to penalties (a coin toss)
function playCup(r, skills, home = 0) {
  let alive = [...Array(NT).keys()]; for (let i = NT - 1; i > 0; i--) { const j = r.int(i + 1);[alive[i], alive[j]] = [alive[j], alive[i]]; }
  const rounds = [];
  while (alive.length > 1) { const next = [], ms = []; for (let k = 0; k < alive.length; k += 2) { const a = alive[k], b = alive[k + 1], [ga, gb] = playMatch(r, skills[a], skills[b], home); const w = ga > gb ? a : gb > ga ? b : (r() < .5 ? a : b); ms.push({ a, b, ga, gb, w, pens: ga === gb }); next.push(w); } rounds.push(ms); alive = next; }
  return { rounds, winner: alive[0] };
}
const skillRank = (skills, i) => 1 + skills.filter(v => v > skills[i]).length;
const best = skills => skills.indexOf(Math.max(...skills));
function corr(xs, ys) { return K.linfit(xs.map((x, i) => [x, ys[i]])).r; }

// ---------------------------------------------------------------- page
let lastCorr = NaN, skills, season, cup, cupShown = 0, format = "league", speed = 4, showSkill = true, auto = true, wait = 0, tally, rows = [], acc = 0, rand = K.rng(Date.now()), seasons = 0, bounceAll = []; const S = {};
const ui = K.app({
  title: "Luck, Skill and the League", subject: "Physical Education", blurb: "Does the best team win? Leagues, cups, home advantage and the truth about sacking the manager.",
  reset: () => newClubs(),
  missions: [
    { title: "Spot the best team", q: "True skill is hidden. Watch the season. After 5 games, write down who you think is really the best team. Again after 15. Then reveal the true skill at the end. Were you right? Was the table?", hint: "Early tables are mostly noise: a mid-table side can top the league after five games through luck. The table becomes more trustworthy as games accumulate, but even after 30 the champion is often not the most skilful club.", setup: () => { S.show.set(false, true); S.format.set("league", true); S.speed.set(2, true); S.auto.set(false, true); newClubs(); } },
    { title: "Does the best team win?", q: "Let the seasons roll (same clubs, same skills). Watch the right-hand chart fill up. In what fraction of seasons does the truly best club take the title?", hint: "With a realistic spread of skill, the best club wins only about half the time. Being the best gives you the best <i>chance</i>, not a guarantee. One title does not prove a team was the best, and one bad season does not prove it was not.", setup: () => { S.show.set(true, true); S.format.set("league", true); S.speed.set(30, true); S.auto.set(true, true); newClubs(); } },
    { title: "League or cup?", q: "Switch the format to a knockout cup with the same clubs. Does the best team win more or less often than in the league? Why do supporters call the cup 'magic'?", hint: "The cup winner plays only four matches, so there is far less time for skill to outweigh luck: outsiders win much more often. Short competitions are exciting because they are unpredictable; long leagues are fairer because luck averages out.", setup: () => { S.show.set(true, true); S.format.set("cup", true); S.speed.set(6, true); S.auto.set(true, true); newClubs(); } },
    { title: "A league of equals", q: "Set <b>skill difference</b> to zero: every club is identical. Play a season. Is there still a champion and a bottom club? What would the pundits say about them?", hint: "Pure chance still produces a 'dominant' champion and a 'hopeless' bottom club, with a gap of 20 points or more between them. People are very good at inventing explanations for patterns that are only luck.", setup: () => { S.show.set(true, true); S.format.set("league", true); S.spread.set(0, true); S.speed.set(6, true); newClubs(); } },
    { title: "Sack the manager!", q: "Clubs now sack the manager after 5 games with 3 points or fewer. In this model a sacking changes <b>nothing</b> about the team. Run several seasons and compare points per game before and after a sacking.", hint: "Results improve sharply after a sacking, although nothing has changed. A run of 5 terrible games is partly bad luck, and luck does not persist: the next 5 games are closer to the team's true level. This is regression to the mean, and it flatters new managers, new training methods and 'miracle cures' alike.", setup: () => { S.show.set(true, true); S.format.set("league", true); S.sack.set(true, true); S.spread.set(0.5, true); S.speed.set(30, true); S.auto.set(true, true); newClubs(); } },
    { title: "Fortress", q: "Raise home advantage to its maximum and play a season. Then set it to zero. Does home advantage change who wins the league? Why might it matter more in a cup?", hint: "Over a league season every club plays everyone home and away, so home advantage cancels out. In a one-match cup tie it does not: the draw (who plays at home) becomes another piece of luck.", setup: () => { S.format.set("league", true); S.home.set(0.4, true); S.speed.set(6, true); newClubs(); } },
  ],
  batch: [
    { title: "Does the best team win the league?", question: "How does the best club's chance of the title depend on how unequal the league is?", how: "A new set of 16 clubs each run, 30-game season. Result = 1 if the most skilful club is champion.", xLabel: "skill difference between clubs (spread)", yLabel: "chance the best club wins", xs: [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1], reps: 60, yMin: 0, yMax: 1.05,
      run: (x, r) => { const s = makeSkills(r, x || 1e-9); return new Season(r, s).finish().champion() === best(s) ? 1 : 0; }, note: "Each run is one whole season with a yes/no outcome, so many runs are needed. With no skill differences the 'best' club is best in name only and wins 1 time in 16 (0.0625). A realistic league (bookmakers' odds suggest a spread around 0.4 to 0.5) gives the best club roughly an even chance." },
    { title: "How long should a season be?", question: "How many games does it take for the best team to come out on top?", how: "Skill spread 0.45. The season length is changed by making clubs meet more often.", xLabel: "games per club", yLabel: "chance the best club wins", xs: [30, 60, 120, 240], reps: 50, yMin: 0, yMax: 1.05,
      run: (x, r) => { const s = makeSkills(r, 0.45); return new Season(r, s, { robins: x / 30 }).finish().champion() === best(s) ? 1 : 0; }, note: "Luck averages out only slowly, like 1/√(games). Even a 240-game season does not make the best club certain to win, especially if the second-best club is nearly as good." },
    { title: "League against cup", question: "Which format rewards the best team more?", how: "Skill spread 0.45, new clubs each run. x = 0 is a 30-game league; x = 1 is a 16-club knockout cup (4 rounds).", xLabel: "format (0 = league, 1 = cup)", yLabel: "chance the best club wins", xs: [0, 1], reps: 150, yMin: 0, yMax: 1.05,
      run: (x, r) => { const s = makeSkills(r, 0.45); return (x ? playCup(r, s).winner : new Season(r, s).finish().champion()) === best(s) ? 1 : 0; }, note: "Yes/no outcomes again, so the standard error bars matter: compare the gap between the two means with the size of the bars." },
    { title: "The sacked-manager bounce", question: "How much do results improve after a sacking that changes nothing?", how: "Skill spread 0.45. One season per run; result = mean points per game in the 5 games after sackings minus the 5 games before.", xLabel: "", yLabel: "change in points per game after a sacking", reps: 200, bins: 24, theory: 0, theoryLabel: "no bounce",
      run: (x, r) => { const b = new Season(r, makeSkills(r, 0.45), { sack: true }).finish().bounce; return b.length ? K.mean(b.map(q => q[1] - q[0])) : null; }, note: "The whole distribution sits well above zero: a 'bounce' of roughly 0.7 points per game appears from nothing. Clubs are picked for sacking <i>because</i> their recent luck was bad. To test whether sackings truly help, compare with equally bad runs where the manager stayed." },
    { title: "How much of the table is skill?", question: "How well do final points reflect true skill?", how: "30-game season. Result = correlation between clubs' true skill and their final points (1 = table is a perfect guide, 0 = no guide at all).", xLabel: "skill difference between clubs (spread)", yLabel: "correlation of skill with points", xs: [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1], reps: 15, yMin: -0.5, yMax: 1,
      run: (x, r) => { const s = makeSkills(r, x || 1e-9), se = new Season(r, s).finish(); return corr(s, se.t.map(T => T.Pts)); }, note: "With only 16 clubs, a correlation worked out from one season is itself quite uncertain." },
  ],
  // Revise tab: the statistics of luck and skill (beyond the PE specs, but it is how coaches, analysts and pundits should read results)
  revise: {
    ideas: [
      { lvl: "beyond", tag: "Luck and skill", text: "A result = skill + luck. The closer the teams and the fewer the games, the bigger the share of luck. Over a long league season luck partly averages out, so the table is a better (never perfect) guide to skill." },
      { lvl: "beyond", tag: "Leagues and cups", text: "In a knockout cup one bad day ends your run, so outsiders win far more often than in a league. Home advantage cancels out over a home-and-away league, but in a one-match cup tie the draw (who plays at home) is more luck." },
      { lvl: "beyond", tag: "Regression to the mean", text: "An unusually good or bad run is partly luck, and luck does not persist, so the next run is usually closer to average. Teams that sack a manager after a bad run usually improve whatever the new manager does." },
      { lvl: "beyond", tag: "Fair tests", text: "To judge a change (a new manager, a training method, a diet), compare with a control group that had the same bad start but no change, and use enough games or athletes for luck to average out." },
      { lvl: "beyond", tag: "Correlation", text: "The correlation between true skill and points (−1 to 1) measures how well the table reflects skill: near 1, the table is a reliable guide; near 0, it is mostly luck." }
    ],
    questions: [
      { lvl: "beyond", marks: 3, q: "Explain why the team with the most skilful players does not always win the league.", ans: "<ul><li>each match result depends on luck as well as skill (deflections, refereeing, injuries, the bounce of the ball) (1)</li><li>a season has a limited number of games, so luck does not fully average out (1)</li><li>a slightly less skilful team can have a lucky season and finish above the best team; the best team has the best chance, not a certainty (1)</li></ul>" },
      { lvl: "beyond", marks: 3, q: "A club sacks its manager after five defeats in a row. Over the next five games results improve. Explain why this does not prove the new manager is better.", ans: "<ul><li>a run of five defeats is partly bad luck as well as (lack of) skill (1)</li><li>luck does not carry on, so results would be expected to move back towards the team's true level anyway: regression to the mean (1)</li><li>a fair test compares with clubs that had an equally bad run but kept their manager (1)</li></ul>" },
      { lvl: "beyond", marks: 2, q: "Explain why upsets are more common in a knockout cup than in a league.", ans: "<ul><li>a cup winner needs only a few wins, and one bad result knocks a team out (1)</li><li>so there are fewer games for skill to outweigh luck; in a league of 30 games luck averages out more (1)</li></ul>" },
      { lvl: "beyond", marks: 2, q: () => `In the simulation the correlation between true skill and points is ${isFinite(lastCorr) ? lastCorr.toFixed(2) : "0.65"}. Explain what this tells you about the league table.`, ans: () => { const c = isFinite(lastCorr) ? lastCorr : 0.65; return `<ul><li>${c > 0.7 ? "a strong" : c > 0.4 ? "a moderate" : c > 0.1 ? "a weak" : "almost no"} positive link between skill and points (1)</li><li>so the table ${c > 0.7 ? "mostly reflects skill, but some clubs are still placed by luck" : "is only a rough guide: luck has moved many clubs up or down"} (1)</li></ul>`; } },
      { lvl: "beyond", marks: 4, q: "A coach says a new training method works because the athletes who were slowest last month have improved most this month. Evaluate the coach's claim.", ans: "<ul><li>the slowest last month were partly unlucky (a bad day, illness, conditions) (1)</li><li>so they would be expected to improve most anyway: regression to the mean (1)</li><li>the claim needs a control group (similar athletes without the method), random allocation and enough athletes and trials (1)</li><li>the method might still work, but this evidence cannot show it: a judgement (1)</li></ul>" }
    ]
  },
  notes: `<h3>The rules</h3><ul><li>Each club has a fixed true skill, drawn from a normal distribution whose width is the <b>skill difference</b> slider.</li><li>Goals for each side follow a Poisson distribution with mean <code>1.3 × e^(±(skill gap)/2 ± home advantage)</code>.</li><li>League: everyone plays everyone home and away (30 games). 3 points for a win, 1 for a draw; ties split on goal difference.</li><li>Cup: random draw, single matches, drawn ties settled by a 50:50 penalty shoot-out.</li><li>Sacking rule: 3 points or fewer from the last 5 games (and at least 10 games since the last sacking). <b>The team's skill is not changed.</b></li></ul>
  <h3>Assumptions and simplifications</h3><ul><li>Skill is one fixed number per club: no injuries, transfers, form, fatigue or tactics, and no difference between attack and defence.</li><li>The two sides' goals are independent of each other, and matches are independent of each other: there is no real 'momentum' here, so any streak you see is luck.</li><li>Home advantage is the same for every club.</li><li>Clubs and their names are invented.</li></ul>
  <h3>Ideas to take away</h3><p>sample size · regression to the mean · the difference between a good decision and a good outcome · why short competitions are less 'fair' but more exciting</p>`,
});
let g = ui.group("Competition");
S.format = K.seg(g, { value: "league", options: [["league", "League (30 games)"], ["cup", "Knockout cup"]], on: v => { format = v; resetTally(); newSeason(); } });
S.spread = K.slider(g, { label: "Skill difference between clubs", min: 0, max: 1, step: 0.05, value: 0.45, fmt: v => v === 0 ? "none: pure luck" : v.toFixed(2) + (v < 0.3 ? " · very even" : v > 0.7 ? " · very unequal" : ""), on: () => newClubs() });
S.home = K.slider(g, { label: "Home advantage", min: 0, max: 0.4, step: 0.05, value: 0.15, fmt: v => v === 0 ? "none" : v.toFixed(2), on: v => { if (season) season.o.home = v; } });
S.sack = K.toggle(g, { label: "Clubs sack the manager after a bad run", value: false, on: () => { bounceAll = []; newSeason(); } });
const r1 = K.row(g); K.btn(r1, "New clubs", () => newClubs()); K.btn(r1, "Next season ▸", () => newSeason());
g = ui.group("View");
S.show = K.toggle(g, { label: "Reveal each club's true skill", value: true, on: v => showSkill = v });
S.auto = K.toggle(g, { label: "Keep playing seasons", value: true, on: v => auto = v });
S.speed = K.slider(g, { label: "Speed", min: 1, max: 30, step: 1, value: 4, fmt: v => v >= 30 ? "a season per blink" : v + " rounds per second", on: v => speed = v });
ui.headerSpeed(S.speed);   // playback speed lives in the header, beside Pause and Reset
g = ui.group("The story so far");
const read = K.readout(g, [["sn", "Seasons played"], ["bw", "Won by the truly best club"], ["r", "Skill ↔ points correlation"], ["b", "Points per game: before → after sacking"]]);

function resetTally() { tally = new Array(NT).fill(0); seasons = 0; }
function newClubs() { skills = makeSkills(rand, S.spread.value || 1e-9); resetTally(); bounceAll = []; rows = skills.map((_, i) => ({ y: i })); newSeason(); }
function newSeason() { season = new Season(rand, skills, { home: S.home.value, sack: S.sack.value }); cup = format === "cup" ? playCup(rand, skills, S.home.value) : null; cupShown = 0; wait = 0; ended = false; }
let ended = false;
function endSeason() { ended = true; const ch = format === "cup" ? cup.winner : season.champion(); tally[skillRank(skills, ch) - 1]++; seasons++; bounceAll = bounceAll.concat(season.bounce); wait = speed >= 30 ? 0.05 : 2.2; }

// ---- Drawing ----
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
const cv = ui.canvas();
sharpText(cv);   // the words drawn on the stage become sharp web-text labels (see sharpText above)
// a club's shield: drawn once per club and size (shaded, with a highlight and a soft shadow), then copied
function crest(c, x, y, i, s = 9) { s = Math.round(s * 2) / 2; const S = Math.ceil(s * 2 + 8);
  const im = LOOK.sprite(`crest${i}|${s}`, S, S + 4, (g, W) => { const cx = W / 2, cy = s + 3;
    const shape = (dx, dy) => { g.beginPath(); g.moveTo(cx - s + dx, cy - s + dy); g.lineTo(cx + s + dx, cy - s + dy); g.lineTo(cx + s + dx, cy + s * .2 + dy); g.quadraticCurveTo(cx + s + dx, cy + s + dy, cx + dx, cy + s * 1.25 + dy); g.quadraticCurveTo(cx - s + dx, cy + s + dy, cx - s + dx, cy + s * .2 + dy); };
    g.fillStyle = "rgba(0,0,0,.35)"; shape(0.8, 1.5); g.fill();                                         /* shadow */
    const gr = g.createLinearGradient(cx - s, cy - s, cx + s, cy + s); gr.addColorStop(0, tcol(i, 70)); gr.addColorStop(1, tcol(i, 44)); g.fillStyle = gr; shape(0, 0); g.fill();
    g.save(); shape(0, 0); g.clip(); g.fillStyle = tcol(i, 30); g.fillRect(cx - s, cy - s * .25, s * 2, s * .5); g.fillStyle = "rgba(255,255,255,.22)"; g.fillRect(cx - s, cy - s, s * 2, s * 0.55); g.restore();
    g.fillStyle = "#fff"; g.font = `700 ${s}px Segoe UI,sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(NAMES[i][0], cx, cy - s * .45 + s * .5); });
  c.drawImage(im, x - S / 2, y - s - 3, S, S + 4); }
function stars(c, x, y, i) { const rk = skillRank(skills, i); c.font = "600 10.5px Segoe UI,sans-serif"; c.textAlign = "center"; c.fillStyle = rk === 1 ? "#ffd166" : rk <= 4 ? "#c9d2e6" : "#6f7f9f"; c.fillText(showSkill || ended ? "skill #" + rk : "skill ?", x, y); }
function draw(dt) {
  const c = cv.ctx, w = cv.w, h = cv.h; const bg = c.createLinearGradient(0, 0, w, h); bg.addColorStop(0, "#0c1a22"); bg.addColorStop(1, "#080c18"); c.fillStyle = bg; c.fillRect(0, 0, w, h);
  const TW = w * 0.56; format === "cup" ? drawCup(c, TW, h) : drawTable(c, TW, h, dt);
  // --- right-hand side: latest results, then skill against points
  const x0 = TW + 26, x1 = w - 18; c.textAlign = "left"; c.font = "600 12px Segoe UI,sans-serif"; c.fillStyle = "#8fa0bf";
  if (format === "league") {
    c.fillText(season.round ? `MATCHDAY ${season.round} RESULTS` : "KICK-OFF", x0, 22);
    season.last.forEach(([hh, a, gh, ga], k) => { const col = k % 2, row = k >> 1, cx = x0 + col * (x1 - x0) / 2, y = 46 + row * 25, cw = (x1 - x0) / 2 - 8; LOOK.card(c, cx, y - 14, cw, 21, { r: 6, fill: "#16222e", blur: 5, dy: 2, alpha: 0.4 }); crest(c, cx + 12, y - 4, hh, 6.5); crest(c, cx + cw - 12, y - 4, a, 6.5); c.font = "600 13px Segoe UI,sans-serif"; c.textAlign = "center"; c.fillStyle = "#fff"; c.fillText(`${gh} – ${ga}`, cx + cw / 2, y + 1); c.font = "10.5px Segoe UI,sans-serif"; c.fillStyle = gh > ga ? "#fff" : "#8fa0bf"; c.textAlign = "left"; c.fillText(NAMES[hh].slice(0, 3).toUpperCase(), cx + 23, y); c.fillStyle = ga > gh ? "#fff" : "#8fa0bf"; c.textAlign = "right"; c.fillText(NAMES[a].slice(0, 3).toUpperCase(), cx + cw - 23, y); });
    if (season.news.length) { c.fillStyle = "#ff6b81"; c.font = "600 11.5px Segoe UI,sans-serif"; c.textAlign = "left"; c.fillText("MANAGER SACKED: " + season.news.map(i => NAMES[i].split(" ")[0]).join(", "), x0, 46 + 4 * 25 + 4); }
  }
  // scatter: true skill (x) against points per game (y)
  const sy0 = format === "league" ? 46 + 4 * 25 + 34 : 40, sy1 = h - 34, sx0 = x0 + 30, pts = format === "league" ? season.t.map(T => T.P ? T.Pts / T.P : 0) : null;
  c.fillStyle = "#8fa0bf"; c.font = "600 12px Segoe UI,sans-serif"; c.textAlign = "left"; c.fillText(format === "league" ? "TRUE SKILL AGAINST POINTS PER GAME" : "TRUE SKILL OF EACH CLUB", x0, sy0 - 10);
  c.strokeStyle = "#24324f"; c.lineWidth = 1; c.strokeRect(sx0 + .5, sy0 + .5, x1 - sx0, sy1 - sy0);
  const lim = Math.max(0.6, ...skills.map(Math.abs)) * 1.15, SX = v => sx0 + (v + lim) / (2 * lim) * (x1 - sx0), SY = v => sy1 - v / 3 * (sy1 - sy0);
  c.font = "11px Segoe UI,sans-serif"; c.fillStyle = "#8fa0bf"; c.textAlign = "center"; c.fillText("← weaker        true skill        stronger →", (sx0 + x1) / 2, sy1 + 16);
  if (format === "league") { c.textAlign = "right"; for (let v = 0; v <= 3; v++) c.fillText(v, sx0 - 5, SY(v) + 4); }
  if (!showSkill && !ended) { c.fillStyle = "#8fa0bf"; c.font = "600 14px Segoe UI,sans-serif"; c.textAlign = "center"; c.fillText("True skill is hidden.", (sx0 + x1) / 2, (sy0 + sy1) / 2 - 8); c.font = "12px Segoe UI,sans-serif"; c.fillText("Who do you think is really the best?", (sx0 + x1) / 2, (sy0 + sy1) / 2 + 12); return; }
  if (format === "league" && season.round > 1) { const f = K.linfit(skills.map((s, i) => [s, pts[i]])); c.strokeStyle = "rgba(255,255,255,.45)"; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(SX(-lim), SY(K.clamp(f.c - f.m * lim, 0, 3))); c.lineTo(SX(lim), SY(K.clamp(f.c + f.m * lim, 0, 3))); c.stroke(); c.setLineDash([]); }
  skills.forEach((s, i) => { const y = format === "league" ? SY(pts[i]) : sy0 + 18 + (i + .5) * (sy1 - sy0 - 30) / NT; crest(c, SX(s), y, i, 7.5); if (format === "cup") { c.fillStyle = "#8fa0bf"; c.font = "10.5px Segoe UI,sans-serif"; c.textAlign = "left"; c.fillText(NAMES[i], SX(s) + 12, y + 3); } });
}
function drawTable(c, TW, h, dt) {
  const ord = season.order(), rh = (h - 46) / NT, maxP = Math.max(10, ord[0].Pts), x0 = 14;
  c.font = "600 11px Segoe UI,sans-serif"; c.fillStyle = "#8fa0bf"; c.textAlign = "left"; c.fillText(`SEASON ${seasons + (ended ? 0 : 1)} · AFTER ${season.round} OF ${season.fx.length} MATCHDAYS`, x0, 20);
  const cols = [["P", 208], ["W", 232], ["D", 254], ["L", 276], ["GD", 304], ["Pts", 338]]; c.textAlign = "center"; for (const [n, x] of cols) c.fillText(n, x0 + x, 36);
  ord.forEach((T, pos) => { const R = rows[T.i]; R.y += (pos - R.y) * Math.min(1, dt * 14); });
  ord.slice().reverse().forEach(T => {
    const pos = ord.indexOf(T), y = 42 + rows[T.i].y * rh, champ = pos === 0 && ended;
    c.fillStyle = champ ? "rgba(255,209,102,.2)" : pos >= NT - 3 ? "rgba(255,107,129,.08)" : pos % 2 ? "rgba(255,255,255,.035)" : "rgba(255,255,255,.015)"; c.beginPath(); c.roundRect(x0 - 6, y + 1, TW - 16, rh - 2, 6); c.fill();
    const my = y + rh / 2; c.font = "600 12px Segoe UI,sans-serif"; c.textAlign = "right"; c.fillStyle = "#8fa0bf"; c.fillText(pos + 1, x0 + 16, my + 4); crest(c, x0 + 34, my, T.i, Math.min(9, rh * .34));
    c.textAlign = "left"; c.fillStyle = "#e9eef8"; c.font = "13px Segoe UI,sans-serif"; c.fillText(NAMES[T.i] + (champ ? "  🏆" : ""), x0 + 50, my + 4);
    c.textAlign = "center"; c.font = "12px Segoe UI,sans-serif"; c.fillStyle = "#b8c4dc"; const gd = T.GF - T.GA;[T.P, T.W, T.D, T.L, (gd > 0 ? "+" : "") + gd].forEach((v, k) => c.fillText(v, x0 + cols[k][1], my + 4)); c.font = "700 13px Segoe UI,sans-serif"; c.fillStyle = "#fff"; c.fillText(T.Pts, x0 + 338, my + 4);
    const bx = x0 + 362, bw = TW - bx - 78; LOOK.card(c, bx, my - 6, Math.max(4, bw * T.Pts / maxP), 12, { r: 4, fill: tcol(T.i, 45), blur: 4, dy: 1, alpha: 0.35, lift: 0.2 });
    T.form.slice(-5).forEach((p, k) => { c.fillStyle = p === 3 ? "#6ee7a0" : p === 1 ? "#8fa0bf" : "#ff6b81"; c.fillRect(bx + 2 + k * 7, my + 8, 5, 3); });
    stars(c, TW - 40, my + 4, T.i);
  });
}
function drawCup(c, TW, h) {
  c.font = "600 11px Segoe UI,sans-serif"; c.fillStyle = "#8fa0bf"; c.textAlign = "left"; c.fillText(`CUP ${seasons + (ended ? 0 : 1)} · ${["ROUND OF 16", "QUARTER-FINALS", "SEMI-FINALS", "FINAL", "FINAL"][Math.max(0, cupShown - 1)]}`, 14, 20);
  const cw = (TW - 30) / 4;
  cup.rounds.forEach((ms, rd) => ms.forEach((m, k) => {
    const x = 14 + rd * cw, slot = (h - 40) / ms.length, y = 32 + (k + .5) * slot, shown = rd < cupShown, known = rd <= cupShown;
    LOOK.card(c, x, y - 21, cw - 12, 42, { r: 7, fill: "#141f2c", stroke: "#24324f" });
    if (rd < 3) { c.strokeStyle = "#24324f"; c.beginPath(); c.moveTo(x + cw - 12, y); c.lineTo(x + cw, y); c.stroke(); }
    [[m.a, m.ga], [m.b, m.gb]].forEach(([t, gls], q) => { const yy = y - 10 + q * 20; if (!known) return; const lost = shown && m.w !== t; c.globalAlpha = lost ? .4 : 1; crest(c, x + 13, yy, t, 6.5); c.font = (shown && !lost ? "600 " : "") + "11.5px Segoe UI,sans-serif"; c.textAlign = "left"; c.fillStyle = "#e9eef8"; c.fillText(NAMES[t].split(" ")[0], x + 25, yy + 4); if (shown) { c.textAlign = "right"; c.fillText(gls + (m.pens && m.w === t ? " (p)" : ""), x + cw - 20, yy + 4); } if (showSkill || ended) { c.textAlign = "right"; c.fillStyle = "#6f7f9f"; c.font = "10px Segoe UI,sans-serif"; c.fillText("#" + skillRank(skills, t), x + cw - (shown ? 48 : 20), yy + 4); } c.globalAlpha = 1; });
  }));
  if (ended) { c.font = "600 15px Segoe UI,sans-serif"; c.fillStyle = "#ffd166"; c.textAlign = "center"; c.fillText(`🏆 ${NAMES[cup.winner]}`, 14 + 3.5 * cw - 6, 32 + (h - 40) / 2 + 48); c.font = "11px Segoe UI,sans-serif"; c.fillStyle = "#8fa0bf"; c.fillText(`true skill rank #${skillRank(skills, cup.winner)}`, 14 + 3.5 * cw - 6, 32 + (h - 40) / 2 + 66); }
}
const chR = K.chart(ui.dock, { title: "The title race", xLabel: "matchday", yLabel: "points" });
const chT = K.chart(ui.dock, { title: "Who wins? True skill rank of every champion so far", xLabel: "champion's true skill rank (1 = the best club)", yLabel: "titles", yMin: 0, xMin: 0.4, xMax: NT + .6 });
let frame = 0;
ui.run(dt => {
  if (wait > 0) { wait -= dt; if (wait <= 0 && auto) newSeason(); return; }
  if (ended) return;
  if (speed >= 30) { if (format === "league") season.finish(); else cupShown = 5; endSeason(); return; }
  acc += dt * (format === "cup" ? Math.min(speed, 3) * .5 : speed);
  while (acc >= 1 && !ended) { acc--; if (format === "league") { season.playRound(); if (season.done) endSeason(); } else { cupShown++; if (cupShown > 4) endSeason(); } }
}, dt => {
  draw(dt); if (frame++ % 4) return;
  const b = best(skills), ch = season.done ? season.champion() : -1;
  if (format === "league") chR.draw(skills.map((_, i) => ({ pts: season.hist.map((p, k) => [k, p[i]]), color: tcol(i), width: i === b && (showSkill || ended) ? 3.2 : i === ch ? 2.4 : 1, alpha: i === b || i === ch ? 1 : .55 })), { title: showSkill || ended ? `The title race (thick line: ${NAMES[b]}, the truly best club)` : "The title race", xMin: 0, xMax: season.fx.length });
  else chR.draw([{ pts: skills.map((s, i) => [skillRank(skills, i), s]), type: "dots", color: K.cssVar("--s0") }], { title: "True skill of each club", xLabel: "true skill rank", yLabel: "skill", xMin: 0, xMax: NT + 1 });
  chT.draw([{ pts: tally.map((n, i) => [i + 1, n]), type: "bars", w: 0.8, color: K.cssVar("--s5") }]);
  const r = format === "league" && season.round > 2 ? corr(skills, season.t.map(T => T.Pts)) : NaN; lastCorr = r;   // kept for the Revise tab
  read.set("sn", seasons); read.set("bw", seasons ? `${tally[0]} of ${seasons} (${(tally[0] / seasons * 100).toFixed(0)}%)` : "–"); read.set("r", isFinite(r) ? r.toFixed(2) : "–");
  read.set("b", bounceAll.length ? `${K.mean(bounceAll.map(q => q[0])).toFixed(2)} → ${K.mean(bounceAll.map(q => q[1])).toFixed(2)}` : S.sack.value ? "waiting…" : "sackings off");
});
newClubs();
ui.tip("The clubs keep the same true skill every season. How often does the best one actually win?", 8000);
