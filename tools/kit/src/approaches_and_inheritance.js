/* =====================================================================
   NATURE AND NURTURE: TWIN AND ADOPTION STUDIES
   How much of the variation in a psychological trait comes from genes?
   The classic model (the 'ACE' model) splits the variation into
     A  additive genetic effects (heritability, h²)
     C  the COMMON (shared) environment: things siblings in the same home share
     E  the UNIQUE environment: everything else (different friends,
        illnesses, chance events, and measurement error)
   with  A + C + E = 1  (the whole variance).
   IDENTICAL (monozygotic, MZ) twins share all their genes;
   NON-IDENTICAL (dizygotic, DZ) twins share on average half.
   Twins reared together share C as well. So
     r(MZ together)  = A + C
     r(DZ together)  = ½A + C
   and FALCONER'S FORMULA estimates heritability from the difference:
     h² ≈ 2 (r_MZ − r_DZ)
   MZ twins reared APART share only genes: r = A.
   ADOPTION studies compare a child with the biological parent (shares
   genes, r = ½A) and the adoptive parent (shares the home, r = C).
   For a DISORDER (like schizophrenia or OCD) we count CONCORDANCE: if one
   twin has it, how often does the other? The 'liability threshold' model:
   each person has a liability (genes + environment); the disorder appears
   if liability passes a threshold. This is a DIATHESIS–STRESS model:
   genes give a vulnerability, stress may push someone over the threshold.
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

// ---------------- 1. Generating families ----------------
// a person's trait = √A·(genes) + √C·(family environment) + √E·(own environment), each part a standard normal number
// MZ twins: the same genes. DZ twins: genes correlated 0.5. Reared together: the same family environment.
// 'eea' breaks the equal environments assumption: MZ twins are treated more alike, so they share an extra slice of environment.
function twinPairs(r, n, Q, kind) {
  const a = Math.sqrt(Q.A), c = Math.sqrt(Q.C), e = Math.sqrt(Math.max(0, 1 - Q.A - Q.C)), out = [];
  const xtra = kind === "mz" ? Math.min(Q.eea, Math.max(0, 1 - Q.A - Q.C)) : 0, eRest = Math.sqrt(Math.max(0, 1 - Q.A - Q.C - xtra)), x = Math.sqrt(xtra);
  for (let i = 0; i < n; i++) {
    const g1 = r.gauss(), g2 = kind === "dz" ? 0.5 * g1 + Math.sqrt(0.75) * r.gauss() : g1;      // genes
    const f1 = r.gauss(), f2 = kind === "apart" ? r.gauss() : f1;                                     // family (shared) environment
    const s = r.gauss();                                                                              // extra environment only MZ twins share (EEA violation)
    const t1 = a * g1 + c * f1 + (xtra ? x * s + eRest * r.gauss() : e * r.gauss()), t2 = a * g2 + c * f2 + (xtra ? x * s + eRest * r.gauss() : e * r.gauss());
    out.push([t1, t2]);
  }
  return out;
}
// adoption: child (raised by adoptive parents) compared with biological parent and adoptive parent.
// selective placement 'sel': agencies place children in homes like their birth family, so the adoptive home correlates with the birth parent's genes
function adoptions(r, n, Q) {
  const a = Math.sqrt(Q.A), c = Math.sqrt(Q.C), e = Math.sqrt(Math.max(0, 1 - Q.A - Q.C)), bio = [], adp = [];
  for (let i = 0; i < n; i++) {
    const gB = r.gauss(), gC = 0.5 * gB + Math.sqrt(0.75) * r.gauss();               // parent–child genes correlate 0.5
    const home = Q.sel * gB + Math.sqrt(1 - Q.sel * Q.sel) * r.gauss();              // the adoptive family environment
    const child = a * gC + c * home + e * r.gauss(), bioP = a * gB + c * r.gauss() + e * r.gauss(), adpP = a * r.gauss() + c * home + e * r.gauss();
    bio.push([bioP, child]); adp.push([adpP, child]);
  }
  return { bio, adp };
}
function corr(p) { const n = p.length; let mx = 0, my = 0; for (const q of p) { mx += q[0]; my += q[1]; } mx /= n; my /= n; let sxy = 0, sxx = 0, syy = 0; for (const q of p) { sxy += (q[0] - mx) * (q[1] - my); sxx += (q[0] - mx) ** 2; syy += (q[1] - my) ** 2; } return sxy / Math.sqrt(sxx * syy); }
// the threshold that a fraction 'prev' of people exceed (inverse normal by bisection)
const erf = x => { const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); };
const Phi = z => 0.5 * (1 + erf(z / Math.SQRT2));
const zAbove = p => { let lo = -8, hi = 8; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (1 - Phi(m) > p) lo = m; else hi = m; } return (lo + hi) / 2; };
// concordance: of the twins who have the disorder, what fraction have an affected co-twin? (probandwise concordance)
function concordance(pairs, thr) { let both = 0, one = 0; for (const [x, y] of pairs) { const a = x > thr, b = y > thr; if (a && b) both++; else if (a || b) one++; } return 2 * both + one ? 2 * both / (2 * both + one) : 0; }
// the stress slider raises everyone's environmental stress by s (standard deviations of the environment part)
const threshold = Q => zAbove(Q.prev) ;
const stressShift = Q => Q.stress * Math.sqrt(Math.max(0, 1 - Q.A));

// ---------------- 2. State ----------------
const DEF = { mode: "trait", A: 0.5, C: 0.2, eea: 0, sel: 0, n: 300, prev: 0.01, stress: 0 };
const P = Object.assign({}, DEF);
let rand = K.rng(Date.now() % 1e6), S = null;
function sample() {
  const n = P.mode === "disorder" ? 20000 : P.n;
  S = { mz: twinPairs(rand, n, P, "mz"), dz: twinPairs(rand, n, P, "dz"), ap: twinPairs(rand, Math.max(30, Math.round(n / 4)), P, "apart"), ad: adoptions(rand, n, P) };
  S.rMZ = corr(S.mz); S.rDZ = corr(S.dz); S.rAp = corr(S.ap); S.rBio = corr(S.ad.bio); S.rAdp = corr(S.ad.adp);
  S.h2 = 2 * (S.rMZ - S.rDZ); S.c2 = 2 * S.rDZ - S.rMZ; S.e2 = 1 - S.rMZ;
  // disorder: a fixed threshold set so that 'prev' of an unstressed population is affected; stress moves people towards it
  const thr = threshold(P) - stressShift(P); S.thr = thr; S.cMZ = concordance(S.mz, thr); S.cDZ = concordance(S.dz, thr);
  S.prevNow = S.mz.reduce((s, q) => s + (q[0] > thr) + (q[1] > thr), 0) / (2 * S.mz.length);
}

// ---------------- 3. The page ----------------
const ui = K.app({
  title: "Nature and Nurture: Twin Studies", subject: "Psychology",
  blurb: "Generate twins and adoptees from known genetic and environmental effects, then see how well twin correlations, Falconer's formula and concordance rates recover the truth",
  reset: () => sample(),
  levels: { std: "AS (AQA 7181)", adv: "A level (AQA 7182)", specs: {
    std: "AQA AS and A level Psychology 3.2.1 Approaches: the biological approach: the influence of genes on behaviour; genotype and phenotype; twin studies and concordance rates. 3.1.4 Psychopathology: genetic explanations of OCD (diathesis–stress).",
    adv: "AQA A level Psychology (7182) 3.3.1 Issues and debates: the nature–nurture debate, the relative importance of heredity and environment, the interactionist approach; twin and adoption studies of schizophrenia and aggression (Gottesman, 1991), the diathesis–stress model, and the limitations of twin studies (the equal environments assumption, selective placement)." } },
  missions: [
    { title: "Identical v non-identical twins", q: "With heritability 0.5, compare the scatter graphs for MZ and DZ twins reared together. Which correlation is higher, and why?", hint: "MZ twins share all their genes, DZ twins about half, but both share their home. r_MZ ≈ A + C = 0.7 and r_DZ ≈ ½A + C = 0.45.", setup: () => set({ A: 0.5, C: 0.2 }) },
    { title: "No genes at all", q: "Set heritability to 0 and the shared environment to 0.4. What happens to the gap between MZ and DZ twins?", hint: "Both correlations ≈ 0.4: twins are alike only because they share a home. Equal MZ and DZ correlations point to environment, not genes.", setup: () => set({ A: 0, C: 0.4 }) },
    { title: "Concordance for a disorder", q: "Switch to 'a disorder'. About 1% of people are affected. With genes A = 0.6 and shared environment C = 0.25, what concordance rates do MZ and DZ twins show? Why is MZ concordance not 100%?", hint: "About 45% for MZ and 17% for DZ, close to Gottesman's (1991) schizophrenia figures (48% and 17%). Identical genes give the same vulnerability (diathesis), but whether someone passes the threshold also depends on their own environment (stress).", setup: () => set({ mode: "disorder", A: 0.6, C: 0.25 }) },
    { title: "Diathesis and stress", q: "In disorder mode, raise the population's stress level. What happens to the number of people affected, and to MZ concordance?", hint: "More people pass the threshold and concordance rises: the same genetic diathesis is 'triggered' more often. Genes and environment interact (the interactionist approach).", setup: () => set({ mode: "disorder", A: 0.6, C: 0 }) },
    { lvl: "adv", title: "Falconer's formula", q: "Set A = 0.4 and C = 0.3. Does h² = 2(r_MZ − r_DZ) recover the true heritability? How much does it vary from one sample of 100 pairs to the next (press Reset several times)?", hint: "On average yes (0.4), but with 100 pairs each estimate can easily be out by ±0.2: twin studies need hundreds or thousands of pairs.", setup: () => set({ A: 0.4, C: 0.3, n: 100 }) },
    { lvl: "adv", title: "The equal environments assumption", q: "Keep the true heritability at 0.4 but make MZ twins treated more alike than DZ twins (an extra shared environment of 0.15). What does Falconer's formula now say?", hint: "It overestimates: about 0.4 + 2 × 0.15 = 0.7. The extra similarity caused by environment is wrongly credited to genes. Critics of twin studies argue this happens in real life.", setup: () => set({ A: 0.4, C: 0.2, eea: 0.15, n: 500 }) },
    { lvl: "adv", title: "Adoption and selective placement", q: "Compare adopted children with their biological and adoptive parents. Then add selective placement. What happens to the evidence?", hint: "Without selective placement r(biological) ≈ ½A and r(adoptive) ≈ C. Selective placement puts children in homes like their birth families, so the adoptive home carries some of the genetic similarity: both correlations change and the two influences become confounded.", setup: () => set({ A: 0.5, C: 0.2, sel: 0.6, n: 500 }) },
  ],
  batch: [
    { title: "Falconer's estimate v true heritability", question: "Does h² = 2(r_MZ − r_DZ) give the right answer on average?", how: "Each run: 200 MZ and 200 DZ pairs reared together with shared environment C = 0.1.", xLabel: "true heritability A", yLabel: "estimated h²", xs: [0, 0.2, 0.4, 0.6, 0.8], reps: 10, theory: a => a, theoryLabel: "estimate = truth", run: (a, r) => { const Q = { A: a, C: 0.1, eea: 0 }; return 2 * (corr(twinPairs(r, 200, Q, "mz")) - corr(twinPairs(r, 200, Q, "dz"))); }, note: "The formula is unbiased when its assumptions hold, but each estimate scatters a lot: doubling a difference of two noisy correlations doubles the noise." },
    { title: "How many twin pairs?", question: "How much do heritability estimates vary for different numbers of pairs?", how: "Each run: one twin study with true A = 0.5, C = 0.2. Look at the SD and the scatter as the sample grows.", xLabel: "pairs of each type", yLabel: "estimated h²", xs: [25, 50, 100, 200, 400, 800], reps: 12, theory: () => 0.5, theoryLabel: "true h²", run: (n, r) => { const Q = { A: 0.5, C: 0.2, eea: 0 }; return 2 * (corr(twinPairs(r, n, Q, "mz")) - corr(twinPairs(r, n, Q, "dz"))); }, note: "Small twin studies give very uncertain heritabilities. The spread roughly halves each time the sample is multiplied by four (standard error ∝ 1/√n)." },
    { title: "Breaking the equal environments assumption (A level)", question: "If MZ twins share extra environment, what does Falconer's formula report?", how: "Each run: 400 pairs of each type, true A = 0.4, C = 0.2, with an extra environment shared only by MZ twins.", xLabel: "extra environment shared by MZ twins", yLabel: "estimated h²", xs: [0, 0.05, 0.1, 0.15, 0.2], reps: 8, theory: v => 0.4 + 2 * v, theoryLabel: "0.4 + 2 × extra", run: (v, r) => { const Q = { A: 0.4, C: 0.2, eea: v }; return 2 * (corr(twinPairs(r, 400, Q, "mz")) - corr(twinPairs(r, 400, Q, "dz"))); }, note: "Every bit of extra MZ similarity counts double in the heritability estimate. This is the strongest criticism of twin studies." },
    { title: "MZ concordance v heritability", question: "For a disorder affecting 1% of people, how does MZ concordance depend on heritability?", how: "Each run: 20 000 MZ pairs, liability threshold model, probandwise concordance.", xLabel: "heritability of liability", yLabel: "MZ concordance", xs: [0.2, 0.4, 0.6, 0.8, 0.9], reps: 4, yMin: 0, yMax: 1, run: (a, r) => concordance(twinPairs(r, 20000, { A: a, C: 0, eea: 0 }, "mz"), zAbove(0.01)), note: "Even with high heritability, concordance stays well below 100%: genes raise the risk but most MZ co-twins of someone with a rare disorder never pass the threshold." },
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "3.2.1", text: "Genotype: a person's genetic make-up. Phenotype: how the genes are expressed, which depends on the environment too. MZ twins have the same genotype but can have different phenotypes." },
      { lvl: "std", tag: "3.2.1", text: "Concordance rate: the percentage of twin pairs where, if one has a trait or disorder, the other has it too. Higher MZ than DZ concordance suggests a genetic influence; MZ concordance below 100% shows the environment matters." },
      { lvl: "std", tag: "3.1.4", text: "Diathesis–stress: genes give a vulnerability (diathesis); an environmental trigger (stress) is needed for the disorder to appear (e.g. OCD: Nestadt et al., 2010 found 68% MZ v 31% DZ concordance)." },
      { lvl: "std", tag: "3.2.1", text: "Evolution and behaviour: behaviours that helped our ancestors survive and reproduce (e.g. attachment, fear of predators) were passed on by natural selection, so they are partly in our genes today." },
      { lvl: "std", tag: "3.2.1", text: "Adoption studies separate genes from home: a stronger correlation with the biological parent suggests genes, with the adoptive parent suggests the environment. Selective placement (homes chosen to match the birth family) muddles the two." },
      { lvl: "adv", tag: "3.3.1", text: "Nature–nurture: heritability is the proportion of variation in a population due to genetic differences (0 to 1). It is not about individuals and changes if the environment changes. Twin studies: Falconer h² ≈ 2(r_MZ − r_DZ)." },
      { lvl: "adv", tag: "3.3.1", text: "Limitations: the equal environments assumption (MZ twins are treated more alike), selective placement in adoption, small samples, and genes–environment interaction. Schizophrenia: Gottesman (1991) MZ 48%, DZ 17%." },
    ],
    questions: [
      { lvl: "std", marks: 3, q: "Explain what a concordance rate of 48% for MZ twins and 17% for DZ twins suggests about schizophrenia.", ans: "<ul><li>MZ twins share 100% of genes, DZ about 50%, so higher MZ concordance suggests a genetic influence</li><li>but MZ concordance is not 100%</li><li>so environmental factors must also play a role (diathesis–stress)</li></ul>" },
      { lvl: "std", marks: 2, q: "Distinguish between genotype and phenotype.", ans: "<ul><li>genotype: the genetic make-up (the genes a person has)</li><li>phenotype: the characteristics expressed, resulting from the interaction of genotype with the environment</li></ul>" },
      { lvl: "std", marks: 2, q: "Explain why a concordance rate of less than 100% for MZ twins shows that a disorder cannot be entirely genetic.", ans: "<ul><li>MZ twins share 100% of their genes</li><li>so if the disorder were entirely genetic, whenever one twin had it the other would too; the difference must come from the environment</li></ul>" },
      { lvl: "adv", marks: 4, q: "Adopted children's aggression scores correlate 0.25 with their biological parents and 0.10 with their adoptive parents. What does this suggest, and why should it be interpreted with caution?", ans: "<ul><li>the stronger link with biological parents suggests genes play a bigger part than the family environment</li><li>(roughly, h² ≈ 2 × 0.25 = 0.5)</li><li>but selective placement may put children in homes like their birth family, confounding genes and environment</li><li>and the biological mother also provided the prenatal environment (the womb), which is not genetic</li></ul>" },
      { lvl: "adv", marks: 2, q: "A twin study finds the heritability of intelligence is 0.5. A student says 'so half of my intelligence comes from my genes'. Explain why this is wrong.", ans: "<ul><li>heritability describes the proportion of VARIATION between people in a population that is due to genetic differences</li><li>it says nothing about how much of one individual's trait comes from genes (and it changes if the environment changes)</li></ul>" },
      { lvl: "adv", marks: 4, q: "MZ twins correlate 0.70 for aggression and DZ twins 0.45. Use Falconer's formula to estimate heritability and explain one reason why this might be an overestimate.", ans: "<ul><li>h² = 2(0.70 − 0.45) = 0.5</li><li>the equal environments assumption may be violated</li><li>MZ twins are often treated more similarly (dressed alike, same friends)</li><li>so part of their extra similarity is environmental but is counted as genetic</li></ul>" },
    ]
  },
  notes: `<h3>The model</h3><ul><li>Each person's trait is the sum of three independent normal parts: genes (variance A), family environment (variance C) and their own unique environment (variance E = 1 − A − C). MZ twins share genes completely, DZ twins with correlation 0.5; twins reared together share the family part.</li><li>Adoptees share genes with their biological parent (correlation 0.5) and the home with their adoptive parent. Selective placement makes the adoptive home correlate with the birth parent's genes.</li><li>Disorder mode uses a liability threshold: a person is affected if their trait (liability) is above the level that 1% (or the chosen prevalence) of people exceed. Stress shifts everyone's environmental part upwards.</li><li>Concordance is probandwise: of all affected twins, the fraction whose co-twin is affected too (the measure Gottesman reported).</li></ul>
<h3>Assumptions and simplifications</h3><ul><li>Genes act additively; no dominance, no gene–gene or gene–environment interaction (except the threshold).</li><li>Mating is random and the trait is measured without bias.</li><li>Real studies also have to deal with zygosity errors, small samples of twins reared apart and the fact that twins share a womb.</li></ul>`,
});

// ---------------- 4. Controls ----------------
const C = {};
let g = ui.group("What are we measuring?");
C.mode = K.seg(g, { value: "trait", options: [["trait", "a trait (e.g. aggression score)"], ["disorder", "a disorder (yes / no)"]], on: v => { P.mode = v; showCtl(); sample(); } });
g = ui.group("The truth: where the variation comes from");
C.A = K.slider(g, { label: "Genes A (true heritability)", min: 0, max: 1, step: 0.05, value: 0.5, on: v => { P.A = v; if (P.A + P.C > 1) { P.C = +(1 - P.A).toFixed(2); C.C.set(P.C); } sample(); } });
C.C = K.slider(g, { label: "Shared family environment C", min: 0, max: 1, step: 0.05, value: 0.2, on: v => { P.C = v; if (P.A + P.C > 1) { P.A = +(1 - P.C).toFixed(2); C.A.set(P.A); } sample(); } });
const eNote = K.note(g, "");
const gt = ui.group("Twin and adoption studies");
C.n = K.slider(gt, { label: "Pairs of each type", min: 20, max: 1000, step: 10, value: 300, on: v => { P.n = v; sample(); } });
C.eea = K.slider(gt, { label: "Extra environment shared only by MZ twins (breaks the equal environments assumption)", min: 0, max: 0.3, step: 0.05, value: 0, on: v => { P.eea = v; sample(); } });
C.sel = K.slider(gt, { label: "Selective placement of adoptees", min: 0, max: 0.9, step: 0.1, value: 0, on: v => { P.sel = v; sample(); } });
const gd = ui.group("Disorder");
C.prev = K.seg(gd, { label: "How common (unstressed population)", value: 0.01, options: [[0.01, "1% (like schizophrenia)"], [0.02, "2% (like OCD)"], [0.1, "10%"]], on: v => { P.prev = +v; sample(); } });
C.stress = K.slider(gd, { label: "Population stress (environmental triggers)", min: 0, max: 1.5, step: 0.1, value: 0, on: v => { P.stress = v; sample(); } });
let rw = K.row(ui.controls); K.btn(rw, "New sample", () => sample(), "primary");
const read = K.readout(ui.group("Results"), [["a", ""], ["b", ""], ["c", ""], ["d", ""]]);
const relabel = n => n.forEach((x, i) => read.el.children[i].firstElementChild.textContent = x);
function showCtl() { const dis = P.mode === "disorder"; gt.style.display = dis ? "none" : ""; gd.style.display = dis ? "" : "none"; C.eea.el.style.display = C.sel.el.style.display = ui.level === "adv" ? "" : "none"; eNote.innerHTML = `Unique environment E = 1 − A − C = <b>${Math.max(0, 1 - P.A - P.C).toFixed(2)}</b>`; }
function set(o) { Object.assign(P, DEF, o); for (const k of ["mode", "A", "C", "n", "eea", "sel", "prev", "stress"]) C[k].set(P[k]); showCtl(); sample(); }
ui.onLevel = showCtl;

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
// a small scatter graph of pairs, with r in the corner. For disorders, the threshold lines split it into affected / unaffected
function scatter(c, x0, y0, w, h, pts, title, col, r, thr) {
  LOOK.card(c, x0, y0, w, h, { r: 8, fill: "#101a2e", stroke: "#2a3a5c", gloss: false });
  TX(c, title, x0 + 8, y0 + 16, col, "left", "600 12px"); if (r != null) TX(c, "r = " + r.toFixed(2), x0 + w - 8, y0 + 16, "#fff", "right", "600 13px");
  const L = 3.6, X = v => x0 + w / 2 + v / L * (w / 2 - 6), Y = v => y0 + 10 + h / 2 - v / L * (h / 2 - 16);
  if (thr != null) { c.strokeStyle = "#ff6b81"; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(X(thr), y0 + 22); c.lineTo(X(thr), y0 + h); c.moveTo(x0, Y(thr)); c.lineTo(x0 + w, Y(thr)); c.stroke(); c.setLineDash([]); }
  c.save(); c.beginPath(); c.rect(x0, y0 + 20, w, h - 20); c.clip();   // keep the dots inside the box
  const step = Math.max(1, Math.floor(pts.length / 1500));      // draw at most ~1500 points (the statistics use them all)
  for (let i = 0; i < pts.length; i += thr != null ? 1 : step) { const [a, b] = pts[i]; if (thr != null && a <= thr && b <= thr && i % 12) continue; c.fillStyle = thr != null && (a > thr || b > thr) ? (a > thr && b > thr ? "#ff6b81" : "#ffd166") : col; c.globalAlpha = thr != null && (a > thr || b > thr) ? 0.95 : 0.45; c.fillRect(X(a) - 1.5, Y(b) - 1.5, 3, 3); }
  c.globalAlpha = 1; c.restore();
}
function draw() {
  const c = cv.ctx, w = cv.w, h = cv.h; c.fillStyle = "#0b1222"; c.fillRect(0, 0, w, h); if (!S) return;
  const pad = 10, top = Math.max(pad, (parseFloat(ui.stage.style.getPropertyValue("--k-banner-h")) || 0) + 4);   // start below an investigation's question box, if one is showing
  if (P.mode === "trait") {
    const cw = (w - pad * 4) / 3, ch = (h - top - pad * 2 - 20) / 2;
    scatter(c, pad, top, cw, ch, S.mz, "MZ twins reared together", "#5ad1ff", S.rMZ);
    scatter(c, pad * 2 + cw, top, cw, ch, S.dz, "DZ twins reared together", "#ffb454", S.rDZ);
    scatter(c, pad * 3 + 2 * cw, top, cw, ch, S.ap, `MZ twins reared apart (${S.ap.length} pairs)`, "#b388ff", S.rAp);
    scatter(c, pad, top + pad + ch, cw, ch, S.ad.bio, "adoptee v biological parent", "#7ee787", S.rBio);
    scatter(c, pad * 2 + cw, top + pad + ch, cw, ch, S.ad.adp, "adoptee v adoptive parent", "#ff9aa9", S.rAdp);
    // the box of estimates
    const bx = pad * 3 + 2 * cw, by = top + pad + ch; LOOK.card(c, bx, by, cw, ch, { r: 8, fill: "#101a2e", stroke: "#2a3a5c", gloss: false });
    let y = by + 20; const ln = (s, col = "#c9d4ea", f = "12.5px") => { TX(c, s, bx + 10, y, col, "left", f); y += 19; };
    ln("What the studies suggest", "#fff", "600 13px");
    ln(`Falconer: h² = 2(r_MZ − r_DZ) = ${S.h2.toFixed(2)}`, "#ffd166", "600 12.5px"); ln(`shared env. c² = 2r_DZ − r_MZ = ${S.c2.toFixed(2)}`); ln(`unique env. e² = 1 − r_MZ = ${S.e2.toFixed(2)}`);
    ln(`MZ apart: h² ≈ r = ${S.rAp.toFixed(2)}`); ln(`adoption: h² ≈ 2r(bio parent) = ${(2 * S.rBio).toFixed(2)}`); ln(`              c² ≈ r(adoptive parent) = ${S.rAdp.toFixed(2)}`);
    y += 4; ln(`Truth: A = ${P.A.toFixed(2)}, C = ${P.C.toFixed(2)}, E = ${Math.max(0, 1 - P.A - P.C).toFixed(2)}`, "#7ee787", "600 12.5px");
    TX(c, "Each dot is one pair: twin 1 across, twin 2 up (or parent across, child up).", w / 2, h - 8, "#8fa0bf", "center", "12px");
  } else {
    const cw = (w - pad * 3) / 2, ch = h - top - pad - 90;
    scatter(c, pad, top, cw, ch, S.mz, "MZ twins: liability to the disorder", "#5ad1ff", null, S.thr);
    scatter(c, pad * 2 + cw, top, cw, ch, S.dz, "DZ twins: liability to the disorder", "#ffb454", null, S.thr);
    TX(c, `MZ concordance ${(100 * S.cMZ).toFixed(0)}%`, pad + cw / 2, top + ch + 30, "#5ad1ff", "center", "700 20px"); TX(c, `DZ concordance ${(100 * S.cDZ).toFixed(0)}%`, pad * 2 + cw * 1.5, top + ch + 30, "#ffb454", "center", "700 20px");
    TX(c, "red dashed lines: the threshold. Yellow: one twin affected. Red: both affected. (20 000 pairs; most unaffected pairs not drawn)", w / 2, top + ch + 58, "#8fa0bf", "center", "12px");
    TX(c, `${(100 * S.prevNow).toFixed(1)}% of people affected`, w / 2, top + ch + 78, "#fff", "center", "600 13px");
  }
}
function panels() {
  if (P.mode === "trait") {
    relabel(["r MZ together", "r DZ together", "Falconer h²", "True A"]); read.set("a", S.rMZ.toFixed(3)); read.set("b", S.rDZ.toFixed(3)); read.set("c", S.h2.toFixed(3)); read.set("d", P.A.toFixed(2));
    chA.opts.title = "Family correlations"; chA.opts.xLabel = "1 MZ together · 2 DZ together · 3 MZ apart · 4 bio parent · 5 adoptive parent"; chA.opts.yLabel = "correlation"; chA.opts.xFmt = chB.opts.xFmt = v => Math.abs(v - Math.round(v)) < 1e-6 ? String(Math.round(v)) : "";
    const A = P.A, Cc = P.C, eea = Math.min(P.eea, Math.max(0, 1 - A - Cc)), exp = [A + Cc + eea, A / 2 + Cc, A, A / 2, Cc], obs = [S.rMZ, S.rDZ, S.rAp, S.rBio, S.rAdp];
    chA.draw([{ pts: obs.map((v, i) => [i + 1 - 0.17, v]), type: "bars", w: 0.32, color: K.cssVar("--s0"), label: "observed" }, { pts: exp.map((v, i) => [i + 1 + 0.17, v]), type: "bars", w: 0.32, color: K.cssVar("--s1"), label: "model (no sel. placement)" }], { yMin: Math.min(0, ...obs), yMax: 1 });
    chB.opts.title = "Variance: truth v estimate"; chB.opts.xLabel = "1 genes (A, h²) · 2 shared environment (C, c²) · 3 unique environment (E, e²)"; chB.opts.yLabel = "proportion of variance";
    chB.draw([{ pts: [[0.83, P.A], [1.83, P.C], [2.83, Math.max(0, 1 - P.A - P.C)]], type: "bars", w: 0.32, color: K.cssVar("--s2"), label: "truth" }, { pts: [[1.17, S.h2], [2.17, S.c2], [3.17, S.e2]], type: "bars", w: 0.32, color: K.cssVar("--s3"), label: "Falconer" }], { yMin: Math.min(0, S.c2, S.h2), yMax: 1 });
  } else {
    relabel(["MZ concordance", "DZ concordance", "People affected", "True A"]); read.set("a", (100 * S.cMZ).toFixed(1) + "%"); read.set("b", (100 * S.cDZ).toFixed(1) + "%"); read.set("c", (100 * S.prevNow).toFixed(2) + "%"); read.set("d", P.A.toFixed(2));
    // the distribution of liability with the threshold: genes alone v genes + environment
    const h = K.histogram(S.mz.map(q => q[0]), 60, -4, 4); chA.opts.xFmt = chB.opts.xFmt = null; chA.opts.title = "Liability (genes + environment)"; chA.opts.xLabel = "liability"; chA.opts.yLabel = "people";
    chA.draw([{ pts: h.pts.filter(p => p[0] <= S.thr), type: "bars", w: h.w, color: K.cssVar("--s0"), label: "unaffected" }, { pts: h.pts.filter(p => p[0] > S.thr), type: "bars", w: h.w, color: K.cssVar("--s3"), label: "affected" }], { vlines: [{ x: S.thr, label: "threshold" }] });
    // concordance curve: probandwise MZ and DZ concordance across heritabilities, at the current shared environment (20 000 pairs each)
    if (!S.curve) { const r = K.rng(11), cm = [], cd = []; for (let a = 0; a <= 1.0001; a += 0.1) { const Q = { A: a, C: Math.min(P.C, 1 - a), eea: 0 }, thr = zAbove(P.prev) - P.stress * Math.sqrt(Math.max(0, 1 - a)); cm.push([a, 100 * concordance(twinPairs(r, 20000, Q, "mz"), thr)]); cd.push([a, 100 * concordance(twinPairs(r, 20000, Q, "dz"), thr)]); } S.curve = { cm, cd }; }
    chB.opts.title = `Concordance v heritability (C = ${P.C})`; chB.opts.xLabel = "heritability A"; chB.opts.yLabel = "concordance %";
    chB.draw([{ pts: S.curve.cm, color: K.cssVar("--s0"), label: "MZ" }, { pts: S.curve.cd, color: K.cssVar("--s1"), label: "DZ" }, { pts: [[P.A, 100 * S.cMZ], [P.A, 100 * S.cDZ]], type: "dots", r: 5, color: K.cssVar("--s2"), label: "your sample" }], { yMin: 0, yMax: 100 });
  }
}
let frame = 0;
ui.run(() => { }, () => { draw(); if (frame++ % 10 === 0) panels(); });
set({});
ui.tip("Each dot is a pair of twins. Move the genes and environment sliders and compare MZ and DZ twins.", 7000);
