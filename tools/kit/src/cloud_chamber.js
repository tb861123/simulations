/* =====================================================================
   CLOUD CHAMBER
   A diffusion cloud chamber: a box with a cold black floor (dry ice,
   about −78 °C) and a felt strip round the top soaked in isopropyl
   alcohol. Alcohol vapour sinks and cools, so just above the floor
   there is a thin "sensitive layer" (a couple of cm deep) where the vapour
   is SUPERSATURATED: it wants to condense but has nothing to condense on.

   A charged particle passing through knocks electrons off air molecules
   (it IONISES them). The ions are perfect seeds: alcohol droplets grow on
   them within a fraction of a second, leaving a line of mist that shows
   the particle's path, like a jet's vapour trail. A lamp at the side makes
   the droplets shine against the black floor.

   What the tracks tell you (all of it comes from the physics below):
     ALPHA (helium nucleus, charge +2): heavy and slow, so it ionises
       strongly: a short, thick, straight track. Every alpha of the same
       energy stops at the same distance (its RANGE), and the track gets
       thicker near the end (the Bragg peak), where it is slowest.
     BETA (electron, charge −1): light and fast, ionises weakly: a thin,
       faint track, knocked sideways by collisions with nuclei (multiple
       scattering), curling up as it slows at the end.
     MUON (cosmic ray, from showers in the upper atmosphere): very fast,
       a thin dead-straight line, often right across the chamber.
     GAMMA: uncharged, so it leaves no track. Now and then it knocks an
       electron out of an atom (Compton scattering), and that electron's
       track starts from nowhere in the middle of the chamber.

   The physics used:
     • alpha range (Geiger's rule, air at 15 °C and 101 kPa):
                 R = 0.318 E^1.5   cm  (E in MeV, good for 4–8 MeV)
       scaled by the air's density: R ∝ 1/ρ ∝ T/p. The sensitive layer is
       cold (−25 °C), so tracks are about 14% shorter than the textbook value.
     • energy loss along an alpha track follows from the same rule:
       dE/dx ∝ (distance still to go)^(−1/3), so it peaks at the end.
     • electrons lose energy at about 1.55 β^(−1.65) MeV cm²/g (a fit to
       the NIST ESTAR tables for air) and scatter with the Highland angle
       θ₀ = 13.6 MeV/(βpc) √(x/X₀) (radiation length of air X₀ = 36.6 g/cm²).
     • a magnetic field B (pointing out of the floor) bends every charged
       particle in a circle of radius r = p / (BQ); positive and negative
       charges bend opposite ways.
   ===================================================================== */
"use strict";
const RCH = 14;                 // radius of the sensitive area (cm)
const LAYER = 2.5;              // depth of the sensitive layer (cm)
const T_LAYER = 248;            // temperature of the sensitive layer (K), about −25 °C
const P_ATM = 101.3;            // normal air pressure (kPa)
const ME = 0.511, MALPHA = 3727.4;          // rest energies (MeV) of an electron and an alpha particle
const C_SI = 2.998;             // r (cm) = p (MeV/c) ÷ (2.998 × Q × B (T)): from r = p / (BQ) with these units
const SRC = { x: -11, y: 0, z: 1.0 };       // the tip of the source holder (cm)
const SOURCE_SPREAD = 0.5;      // the holder lets particles out within ±0.5 rad (about ±29°) of straight across
const LN2 = Math.LN2;
const T_RN220 = 55.6, T_PO216 = 0.145;      // half-lives (s) of radon-220 (thoron) and polonium-216
const FPS = 30;                 // the "camera" logs pair delays to the nearest frame, as a phone video would

// ---------------- Air ----------------
const rho = env => 1.225e-3 * (env.p / P_ATM) * (288 / T_LAYER);           // density of the air (g/cm³)
const rangeScale = env => (P_ATM / env.p) * (T_LAYER / 288);                 // range compared with air at 15 °C, 101.3 kPa
const alphaRange = (E, env) => 0.318 * Math.pow(E, 1.5) * rangeScale(env);  // Geiger's rule (cm)
const alphaEnergyFromRange = (R, env) => Math.pow(R / (0.318 * rangeScale(env)), 2 / 3);
// momentum (MeV/c) of a particle with kinetic energy T and rest energy m: (pc)² = T² + 2Tmc²
const momentum = (T, m) => Math.sqrt(T * T + 2 * T * m);
const radius = (T, m, Q, B) => B === 0 ? Infinity : momentum(T, m) / (C_SI * Math.abs(Q) * Math.abs(B));   // cm
// electron: rough CSDA range in air (Katz–Penfold), used only to choose a sensible step length
const eRange = (T, env) => 0.412 * Math.pow(T, 1.265 - 0.0954 * Math.log(T)) / rho(env);

// ---------------- Sources ----------------
// Thorium-232 chain (an old gas-lamp mantle): every alpha in the chain, in secular equilibrium. w = share of the alphas.
const TH_ALPHAS = [["Th-232", 4.01, 1], ["Th-228", 5.42, 1], ["Ra-224", 5.69, 1], ["Rn-220", 6.29, 1], ["Po-216", 6.78, 1], ["Bi-212", 6.05, 0.36], ["Po-212", 8.78, 0.64]];
const TH_BETAS = [["Ac-228", 2.13], ["Pb-212", 0.57], ["Bi-212", 2.25]];   // about one beta for every two alphas
const RN_BG = [["Rn-222", 5.49], ["Po-218", 6.00], ["Po-214", 7.69]];       // radon in the room's air
const SOURCES = {
  none: { name: "No source (background only)", short: "" },
  am: { name: "Americium-241 (alpha, 5.49 MeV)", short: "Am-241" },
  th: { name: "Thorium gas mantle (alphas and betas)", short: "Th-232" },
  sr: { name: "Strontium-90 (beta)", short: "Sr-90" },
  bi: { name: "Bismuth-207 (electrons of fixed energy)", short: "Bi-207" },
  co: { name: "Cobalt-60 (gamma)", short: "Co-60" },
  rn: { name: "Thoron gas, radon-220 (puffed in)", short: "" },
  mys: { name: "Mystery source", short: "?" }
};
const BG = { mu: 2.5, rn: 0.08, e: 0.4 };   // background tracks per second: cosmic muons, radon alphas, stray electrons

// pick a beta energy (MeV) from an allowed spectrum N(T) ∝ p E (Q − T)² (no Coulomb correction), by rejection
function betaEnergy(Q, r) { const f = T => momentum(T, ME) * (T + ME) * (Q - T) * (Q - T); let fm = 0; for (let i = 1; i < 40; i++) fm = Math.max(fm, f(Q * i / 40)); fm *= 1.1;
  for (let k = 0; k < 500; k++) { const T = r() * Q; if (r() * fm < f(T)) return Math.max(0.005, T); } return Q / 3; }
function thoriumAlpha(r) { let u = r() * 6, k = 0; for (; k < TH_ALPHAS.length - 1; k++) { u -= TH_ALPHAS[k][2]; if (u < 0) break; } return TH_ALPHAS[k]; }
function poisson(m, r) { if (m <= 0) return 0; if (m > 40) return Math.max(0, Math.round(m + Math.sqrt(m) * r.gauss())); let L = Math.exp(-m), k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; }

/* ---------------- Tracks ----------------
   A track is a list of points (x, y in cm on the floor; z height in the layer) with the energy lost per cm (keV/cm) at each.
   vis[i] = 1 if point i is inside the sensitive layer (only there do droplets form). */
function newTrack(kind, Q, E, label) { return { kind, Q, E, label, x: [], y: [], z: [], de: [], vis: [], kids: [] }; }
function push(t, x, y, z, de) { t.x.push(x); t.y.push(y); t.z.push(z); t.de.push(de); t.vis.push(z >= 0 && z <= LAYER && x * x + y * y < RCH * RCH ? 1 : 0); }
// straight distance between the first and last visible points: what a ruler laid on the photo measures
function trackLength(t) { let a = -1, b = -1; for (let i = 0; i < t.x.length; i++) if (t.vis[i]) { if (a < 0) a = i; b = i; } return a < 0 ? 0 : Math.hypot(t.x[b] - t.x[a], t.y[b] - t.y[a]); }
// unit vector from an angle in the floor's plane (ang) and an elevation above it (el)
const dir3 = (ang, el) => [Math.cos(el) * Math.cos(ang), Math.cos(el) * Math.sin(ang), Math.sin(el)];
// turn the direction about the vertical (the field's direction) by angle a
function rotZ(d, a) { const c = Math.cos(a), s = Math.sin(a), x = d[0] * c - d[1] * s, y = d[0] * s + d[1] * c; d[0] = x; d[1] = y; }

// ALPHA: slows steadily (Geiger's rule), so its range is fixed by its energy; the field bends it with r = p/(2eB)
function alphaTrack(x, y, z, d, E, env, r, label) {
  const t = newTrack("a", 2, E, label), R = alphaRange(E, env) * (1 + 0.012 * r.gauss()), k = 0.318 * rangeScale(env), ds = 0.02;   // range straggling about 1.2%
  d = d.slice(); let s = 0;
  while (s < R) {
    const rem = Math.max(0.004, R - s), Es = Math.pow(rem / k, 2 / 3), dEdx = 1000 * (2 / 3) * Math.pow(1 / k, 2 / 3) * Math.pow(rem, -1 / 3);   // keV/cm
    push(t, x, y, z, Math.min(dEdx, 4000));
    if (env.B) rotZ(d, -C_SI * 2 * env.B * ds / momentum(Es, MALPHA));   // positive charge, field out of the floor: turns clockwise
    const st = Math.min(ds, rem); x += d[0] * st; y += d[1] * st; z += d[2] * st; s += st;
    if (x * x + y * y > RCH * RCH * 1.05) break;   // hit the wall
  }
  push(t, x, y, z, 4000); t.range = R; return t;
}
// ELECTRON (or positron, Q = +1): followed in small steps, losing energy, scattering and bending, in 3D (it can leave the layer)
function electronTrack(x, y, z, d, T, Q, env, r, label, maxSteps = 5000) {
  const t = newTrack("e", Q, T, label), rh = rho(env), X0 = 36.6 / rh; d = d.slice();
  for (let k = 0; k < maxSteps && T > 0.004; k++) {
    const p = momentum(T, ME), beta = p / (T + ME), dEdx = 1.55 * Math.pow(beta, -1.65) * rh;   // MeV/cm
    push(t, x, y, z, dEdx * 1000);
    const ds = Math.max(0.004, Math.min(0.15, eRange(T, env) / 40));
    // multiple scattering: two small random kicks at right angles to the direction of travel (Highland, without its log term)
    const th = 0.8 * 13.6 / (beta * p) * Math.sqrt(ds / X0), a = th * r.gauss(), b = th * r.gauss();
    let u = Math.abs(d[2]) < 0.9 ? [-d[1], d[0], 0] : [0, -d[2], d[1]]; const ul = Math.hypot(u[0], u[1], u[2]); u = [u[0] / ul, u[1] / ul, u[2] / ul];
    const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    for (let i = 0; i < 3; i++) d[i] += a * u[i] + b * v[i]; const dl = Math.hypot(d[0], d[1], d[2]); d[0] /= dl; d[1] /= dl; d[2] /= dl;
    if (env.B) rotZ(d, -Q * C_SI * env.B * ds / p);   // the magnetic force: Q = −1 turns anticlockwise
    x += d[0] * ds; y += d[1] * ds; z += d[2] * ds; T -= dEdx * ds;
    if (x * x + y * y > RCH * RCH * 1.1 || z < -0.05) break;   // the wall, or the floor (it stops in the cold plate)
    if (z > 4) break;                                          // gone up into the chamber; it will not come back down to the layer
  }
  push(t, x, y, z, 30000); return t;
}
// MUON: from a cosmic-ray shower, coming down at zenith angle θ. Through a horizontal layer the rate goes as cos³θ (cos²θ flux × projected area).
function muonTrack(env, r) {
  const cosT = Math.pow(r(), 0.25), th = Math.acos(cosT), phi = r() * 2 * Math.PI, Q = r() < 0.56 ? 1 : -1;   // a few more positive muons than negative
  const pMu = 1000 * (1 + 4 * -Math.log(1 - r() * 0.98));   // momentum (MeV/c): mostly a few GeV
  const a = Math.sqrt(r()) * RCH, b = r() * 2 * Math.PI, L = LAYER / Math.max(0.03, cosT);   // path length through the layer
  const d = [Math.sin(th) * Math.cos(phi), Math.sin(th) * Math.sin(phi), -cosT];
  let x = a * Math.cos(b) - d[0] * L / 2, y = a * Math.sin(b) - d[1] * L / 2, z = LAYER;
  const t = newTrack("mu", Q, pMu, (Q > 0 ? "μ⁺" : "μ⁻") + " cosmic"), ds = Math.min(0.08, L / 10), n = Math.ceil(L / ds), rh = rho(env);
  for (let i = 0; i <= n; i++) {
    push(t, x, y, z, 2.0 * rh * 1000);
    // knock-on electrons (delta rays): about 0.0765 ρ (1/Tmin − 1/Tmax) per cm with T from a 1/T² spectrum, Tmin = 10 keV
    if (r() < 0.0765 * rh * (1 / 0.01 - 1 / 0.5) * ds && i < n) { const T = 1 / (1 / 0.01 - r() * (1 / 0.01 - 1 / 0.5)), ce = Math.sqrt(T / (T + 2 * ME)), se = Math.sqrt(1 - ce * ce), w = r() * 2 * Math.PI;
      let u = [-d[1], d[0], 0]; const ul = Math.hypot(u[0], u[1]) || 1; u = [u[0] / ul, u[1] / ul, 0]; const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
      const dd = [0, 1, 2].map(k => ce * d[k] + se * (Math.cos(w) * u[k] + Math.sin(w) * v[k])); t.kids.push(electronTrack(x, y, z, dd, T, -1, env, r, "δ-ray " + (T * 1000).toFixed(0) + " keV")); }
    if (env.B) rotZ(d, -Q * C_SI * env.B * ds / pMu);
    x += d[0] * ds; y += d[1] * ds; z += d[2] * ds;
  }
  return t;
}
// a direction leaving the source holder: within ±SOURCE_SPREAD of straight across, and nearly level (±5°)
const fromSource = r => dir3((r() * 2 - 1) * SOURCE_SPREAD, (r() * 2 - 1) * 0.09);
const randomDir = r => { const c = r() * 2 - 1; return dir3(r() * 2 * Math.PI, Math.asin(c)); };
const randomPoint = r => { const a = Math.sqrt(r()) * (RCH - 0.5), b = r() * 2 * Math.PI; return [a * Math.cos(b), a * Math.sin(b), r() * LAYER]; };

// one decay (or interaction) from a source: returns a list of tracks
function sourceTracks(src, env, r) {
  const { x, y, z } = SRC;
  if (src === "am") return [alphaTrack(x, y, z, fromSource(r), 5.49, env, r, "α Am-241 5.49 MeV")];
  if (src === "th") { if (r() < 1 / 3) { const [n, Q] = TH_BETAS[r.int(3)], T = betaEnergy(Q, r); return [electronTrack(x, y, z, fromSource(r), T, -1, env, r, `β⁻ ${n} ${(T * 1000).toFixed(0)} keV`)]; }
    const [n, E] = thoriumAlpha(r); return [alphaTrack(x, y, z, fromSource(r), E, env, r, `α ${n} ${E} MeV`)]; }
  if (src === "sr") { const Q = r() < 0.5 ? 0.546 : 2.28, T = betaEnergy(Q, r); return [electronTrack(x, y, z, fromSource(r), T, -1, env, r, `β⁻ ${Q > 1 ? "Y-90" : "Sr-90"} ${(T * 1000).toFixed(0)} keV`)]; }
  if (src === "bi") { const u = r(), T = u < 0.7 ? 0.976 : u < 0.9 ? 0.482 : 1.048; return [electronTrack(x, y, z, fromSource(r), T, -1, env, r, `e⁻ Bi-207 ${(T * 1000).toFixed(0)} keV`)]; }
  if (src === "co") return [comptonTrack(r() < 0.5 ? 1.17 : 1.33, env, r)];
  return [];
}
// GAMMA from the cobalt source: the photon leaves no track; where it Compton-scatters, an electron appears from nowhere
function comptonTrack(Eg, env, r) {
  const a = Eg / ME, Tmax = Eg * 2 * a / (1 + 2 * a);
  const ang = (r() * 2 - 1) * 0.7, s = 1 + r() * 24, px = SRC.x + s * Math.cos(ang), py = SRC.y + s * Math.sin(ang);   // where the photon interacts
  const T = Math.max(0.01, r() * Tmax), cphi = (1 + 1 / a) * Math.sqrt(T / (T + 2 * ME));   // electron's angle to the photon: cos φ = ((E + mc²)/E) √(T/(T + 2mc²))
  const phi = Math.acos(Math.min(1, cphi * 0.999)) * (r() < 0.5 ? -1 : 1), el = (r() * 2 - 1) * 0.6;
  return electronTrack(px, py, r() * LAYER, dir3(ang + phi, el), T, -1, env, r, `e⁻ (from γ ${Eg} MeV) ${(T * 1000).toFixed(0)} keV`);
}
function backgroundTrack(kind, env, r) {
  if (kind === "mu") return muonTrack(env, r);
  if (kind === "rn") { const [n, E] = r.pick(RN_BG), [x, y, z] = randomPoint(r); return alphaTrack(x, y, z, randomDir(r), E, env, r, `α ${n} (radon in the air) ${E} MeV`); }
  const [x, y, z] = randomPoint(r), T = 0.03 + r() * 0.8; return electronTrack(x, y, z, randomDir(r), T, -1, env, r, `e⁻ background ${(T * 1000).toFixed(0)} keV`);
}
// THORON: a radon-220 atom anywhere in the layer gives an alpha (6.29 MeV); its daughter polonium-216 follows from the same spot a fraction of a second later
const thoronPair = (env, r) => { const [x, y, z] = randomPoint(r), delay = -Math.log(1 - r()) * T_PO216 / LN2;
  return { delay, logged: Math.round(delay * FPS) / FPS, a: alphaTrack(x, y, z, randomDir(r), 6.29, env, r, "α Rn-220 6.29 MeV"), b: () => alphaTrack(x + 0.01 * r.gauss(), y + 0.01 * r.gauss(), z, randomDir(r), 6.78, env, r, "α Po-216 6.78 MeV") }; };

// ---------------- Measurements used by the batch runs ----------------
// fit a circle to points (Kåsa's method: least squares on x² + y² + Dx + Ey + F = 0) and return its radius
function fitCircle(P) { let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, sxz = 0, syz = 0, sz = 0; const n = P.length;
  for (const [x, y] of P) { const z = x * x + y * y; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; sxz += x * z; syz += y * z; sz += z; }
  const A = [[sxx, sxy, sx], [sxy, syy, sy], [sx, sy, n]], b = [-sxz, -syz, -sz], det = M => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
  const D0 = det(A), sol = [0, 1, 2].map(c => det(A.map((row, i) => row.map((v, j) => j === c ? b[i] : v))) / D0), [D, E, F] = sol;
  return Math.sqrt(Math.max(0, D * D / 4 + E * E / 4 - F)); }
// the radius of a fixed-energy electron's track, measured over its first arc (as a student would with the circle tool)
function measureRadius(T, B, env, r) {
  const t = electronTrack(0, 0, 1.2, [1, 0, 0], T, -1, Object.assign({}, env, { B }), r, "", 900), R0 = radius(T, ME, 1, B), L = Math.min(3, 1.2 * R0);
  const P = []; let s = 0; for (let i = 0; i < t.x.length && s < L; i++) { P.push([t.x[i], t.y[i]]); if (i) s += Math.hypot(t.x[i] - t.x[i - 1], t.y[i] - t.y[i - 1]); }
  return fitCircle(P); }
// mean straight length of n alpha tracks of energy E from the source
function meanAlphaLength(E, env, n, r) { let s = 0; for (let i = 0; i < n; i++) s += trackLength(alphaTrack(SRC.x, SRC.y, SRC.z, fromSource(r), E, env, r, "")); return s / n; }

if (typeof module !== "undefined") module.exports = { alphaRange, alphaEnergyFromRange, alphaTrack, electronTrack, muonTrack, sourceTracks, backgroundTrack, thoronPair, trackLength, fitCircle, measureRadius, meanAlphaLength, radius, momentum, betaEnergy, rho, rangeScale, TH_ALPHAS, ME };
else page();

function page() {
// ---------------- State ----------------
let env = { p: P_ATM, B: 0 }, src = "am", mystery = "am", strength = 4, bgOn = true, speed = 1, colourBy = false, labels = false, simT = 0;
let shownFrom = 0, rnAtoms = 0, pendingPo = [], live = [], countLog = [], countBin = { a: 0, e: 0, mu: 0 }, binT = 0, alphaLens = [], pairDelays = [], measures = [], tool = "look";
const view = { x: 0, y: 0, s: 1, fit: true };   // camera: centre (cm) and scale (CSS px per cm)
const R = K.rng((Math.random() * 1e9) | 0);   // the live view's random numbers
const srcNow = () => src === "mys" ? mystery : src;

const ui = K.app({
  title: "Cloud Chamber", subject: "Physics",
  blurb: "Watch alpha, beta and cosmic-ray tracks form in a supersaturated mist, then measure them",
  sound: "A soft tick for every track",
  reset: () => setUp({ src: "am", p: P_ATM, B: 0, strength: 4, bg: true }),
  levels: { std: "Standard (GCSE)", adv: "Advanced (A level)", specs: { std: "GCSE / iGCSE Physics, radioactivity: α, β and γ radiation, how strongly each ionises and how far it travels in air, background radiation (radon and cosmic rays), random decay and half-life.", adv: "A level Physics, nuclear and particle physics: α-particle range and energy, r = p / BQ and the momentum of relativistic electrons, the sign of a particle's charge from its curvature, half-life from a decay chain, detectors." } },
  missions: [
    { title: "Alpha, beta or cosmic ray?", q: "Start with no source and watch the background for a minute. Then try americium-241 and strontium-90. Describe the three kinds of track you see. Which kind ionises the air most strongly, and how can you tell?", hint: "Background: thin straight lines, often across the whole chamber (cosmic-ray muons), short stubs (steep muons), a few faint wiggly ones (stray electrons) and now and then a short fat track from radon in the air. Am-241: short, thick, straight alpha tracks that all stop at the same distance. Sr-90: long, thin, wandering beta tracks. The thickness of a track shows how many ions it made per cm: alphas ionise thousands of times more strongly than betas, which is why they stop so soon.", setup() { setUp({ src: "none", p: P_ATM, B: 0, strength: 4, bg: true }); } },
    { title: "How far does an alpha go?", q: "With americium-241, pause and use 📏 Ruler to measure the length of ten alpha tracks, from the source to the end. Find the mean and its uncertainty. Why do they all stop at nearly the same distance, when betas do not?", hint: "About 3.5 cm here. Each alpha loses energy steadily, in thousands of tiny collisions, so all alphas of the same energy (5.49 MeV) run out at the same distance, give or take about 1%. Electrons are knocked about and lose energy in big uneven lumps, so their paths have no fixed length. The textbook range of 4.1 cm is for air at 15 °C; the sensitive layer is at about −25 °C, so its denser air stops them sooner.", setup() { setUp({ src: "am", p: P_ATM, B: 0, strength: 3, bg: false }); setTool("ruler"); } },
    { title: "Thinner air, longer tracks", q: "Measure the alpha range at 50, 100 and 150 kPa. How does the range depend on pressure? Predict the range at 200 kPa, then check.", hint: "The range is inversely proportional to the pressure (to the density of the air): halving the pressure doubles the range, because an alpha meets half as many molecules per cm. A graph of range against 1/pressure is a straight line through the origin. At 200 kPa expect about 1.8 cm.", setup() { setUp({ src: "am", p: 50, B: 0, strength: 3, bg: false }); setTool("ruler"); } },
    { title: "What's in a gas mantle?", q: "Old camping-lamp mantles contain thorium. Watch the alpha tracks from one. How many different track lengths can you see? What does that tell you about the source?", hint: "The thorium-232 decay chain has seven alpha emitters with different energies, from 4.0 MeV (Th-232, about 2.2 cm) to 8.8 MeV (Po-212, about 7.1 cm, the longest by far). Each energy gives its own range, so the histogram of track lengths shows several peaks. One source, many different nuclei: a decay chain. Open the batch run 'Unpicking the thorium chain' to see the peaks clearly.", setup() { setUp({ src: "th", p: P_ATM, B: 0, strength: 6, bg: false }); } },
    { title: "Where are the gamma rays?", q: "Choose cobalt-60, a gamma source. Do you see tracks coming from the source? What do you see instead, and why?", hint: "Gamma rays are uncharged and ionise very weakly, so they leave no track. Occasionally one gives all or part of its energy to an electron (Compton scattering) and that electron makes a thin, wandering track that starts in the middle of the chamber, mostly heading away from the source. This is why gamma rays pass easily through matter: they interact only rarely.", setup() { setUp({ src: "co", p: P_ATM, B: 0, strength: 6, bg: false }); } },
    { title: "Radon in the room", q: "Puff thoron (radon-220) into the chamber. Watch the 'Tracks per 10 s' graph as the gas decays. Read the half-life from the graph.", hint: "The alpha count rate halves about every 56 s (the half-life of radon-220). The number of decays is random, so the graph is noisy: read the time for the rate to fall from, say, 40 to 20 per 10 s, then from 20 to 10, and average. Radon-222 from rocks such as granite is the biggest source of background radiation in the UK.", setup() { setUp({ src: "rn", p: P_ATM, B: 0, strength: 4, bg: false }); } },
    { lvl: "adv", title: "Thoron pairs: a 0.15 s half-life", q: "With thoron in the chamber, set the speed to × 0.25. Look for two alpha tracks from the same point, one just after the other. The second graph collects the delays. Use them to find the half-life of polonium-216.", hint: "Radon-220 decays to polonium-216, which decays by alpha emission with a half-life of 0.145 s, from almost the same spot: a 'V'. The delays are exponentially distributed; their mean is T½ / ln 2 = 0.209 s, so T½ = 0.693 × mean delay. With 30 pairs, expect about ±18% uncertainty (1/√30). Measured with a 30 frames-per-second camera, as in real school experiments.", setup() { setUp({ src: "rn", p: P_ATM, B: 0, strength: 4, bg: false }); setSpeed(0.25); } },
    { lvl: "adv", title: "Measuring momentum: r = p / BQ", q: "Choose bismuth-207, which gives electrons of fixed energy (mostly 976 keV), and set B = 0.20 T. Pause, choose ◯ Circle and click three points along the start of a track. Use r to find p = BQr, and compare with the momentum from pc = √(T² + 2Tmc²).", hint: "pc = √(0.976² + 2 × 0.976 × 0.511) = 1.40 MeV, p = 7.45 × 10⁻²² kg m/s, so r = p/(BQ) = 7.45 × 10⁻²² / (0.20 × 1.60 × 10⁻¹⁹) = 2.3 cm. The non-relativistic formula p = √(2mT) would give 5.3 × 10⁻²² kg m/s, far too small: these electrons move at 94% of the speed of light. The radius shrinks as the electron loses energy, and scattering jiggles it, so measure near the start.", setup() { setUp({ src: "bi", p: P_ATM, B: 0.2, strength: 3, bg: false }); setTool("circle"); } },
    { lvl: "adv", title: "Which way do they bend?", q: "Use the thorium mantle with B = 1.0 T. Which way do the alpha tracks bend, and which way the beta tracks? Why are the alpha tracks so much straighter, even though alphas are slower?", hint: "Positive alphas curve clockwise (seen from above with the field pointing out of the floor); negative electrons curve anticlockwise, from F = BQv and Fleming's left-hand rule. An alpha has about 200 times the momentum of a 1 MeV electron (pc ≈ 200 MeV against 1.4 MeV) but only twice the charge, so its radius r = p/BQ is about 70 times bigger: 34 cm at 1 T for a 5.5 MeV alpha.", setup() { setUp({ src: "th", p: P_ATM, B: 1, strength: 6, bg: false }); } },
    { title: "Identify the mystery source", q: "Choose 'Mystery source'. Watch and measure the tracks. Is it alpha, beta or gamma, or a mixture? Which isotope is it most likely to be? (Labels on will tell you, once you have decided.)", hint: "Alpha: short thick tracks of a fixed length from the holder. Beta: long thin tracks from the holder. Gamma: thin tracks starting out in the chamber, not at the holder. Several alpha lengths: a decay chain (thorium). Each press of the button picks a new source at random.", setup() { setUp({ src: "mys", p: P_ATM, B: 0, strength: 5, bg: true }); } }
  ],
  batch: [
    { title: "Alpha range and air pressure", question: "How does the range of americium-241 alphas depend on the pressure of the air?", how: "Each run: 20 alpha tracks from the source at that pressure; the result is their mean straight length (as a ruler would measure it).", xLabel: "air pressure (kPa)", yLabel: "mean alpha track length (cm)", xs: [40, 60, 80, 100, 125, 150, 200], reps: 3, yMin: 0, theory: p => alphaRange(5.49, { p }), theoryLabel: "R ∝ 1/p (Geiger's rule)", run: (p, r) => meanAlphaLength(5.49, { p, B: 0 }, 20, r), note: "Range is inversely proportional to pressure: 8.8 cm at 40 kPa, 3.5 cm at 101 kPa, 1.8 cm at 200 kPa. Plot range against 1/p for a straight line through the origin. The scatter is range straggling (about 1%), so 20 tracks give a mean good to about 0.1%." },
    { title: "Range and energy (Geiger's rule)", question: "How does an alpha's range depend on its energy?", how: "Each run: 10 alpha tracks of the chosen energy at 101 kPa; the result is their mean length.", xLabel: "alpha energy (MeV)", yLabel: "mean track length (cm)", xs: [4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.8], reps: 3, yMin: 0, theory: E => alphaRange(E, { p: P_ATM }), theoryLabel: "R = 0.318E^1.5 × (cold air)", run: (E, r) => meanAlphaLength(E, { p: P_ATM, B: 0 }, 10, r), note: "Range rises faster than energy: R ∝ E^1.5. A graph of ln R against ln E is a straight line of gradient 1.5. Faster alphas spend less time near each molecule, so they lose energy more slowly per cm at first. Use it backwards to find an unknown alpha's energy from its track length." },
    { lvl: "adv", title: "Bending electrons: r = p / BQ", question: "How does the radius of a 976 keV electron's track depend on the magnetic field strength?", how: "Each run: one bismuth-207 electron (976 keV) starts level; a circle is fitted to the first part of its track (up to 3 cm, as you would with the circle tool) and its radius found.", xLabel: "magnetic field B (T)", yLabel: "radius of track (cm)", xs: [0.08, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5], reps: 6, yMin: 0, theory: B => radius(0.976, ME, 1, B), theoryLabel: "r = p/BQ, pc = 1.40 MeV", run: (B, r) => measureRadius(0.976, B, { p: P_ATM }, r), note: "Doubling B halves r: r × B is constant (0.47 cm T), giving p = 7.45 × 10⁻²² kg m/s. Multiple scattering kicks the electron at random, so single measurements scatter by several per cent, more at weak fields where the arc used is less curved. The relativistic momentum is needed: p = √(2mT) would predict radii 30% smaller." },
    { lvl: "adv", title: "Half-life of polonium-216 from thoron pairs", question: "If you time 40 thoron pairs and work out the half-life, how close do you get to 0.145 s?", how: "Each run: 40 thoron 'V' pairs; each delay is timed to the nearest frame of a 30 frames-per-second video; T½ = ln 2 × mean delay.", xLabel: "", yLabel: "measured half-life of Po-216 (s)", reps: 300, bins: 28, lo: 0.06, hi: 0.24, theory: T_PO216, theoryLabel: "T½ = 0.145 s", run(x, r) { let s = 0; for (let i = 0; i < 40; i++) s += Math.round(-Math.log(1 - r()) * T_PO216 / LN2 * FPS) / FPS; return LN2 * s / 40; }, note: "Decay is random, so each set of 40 delays gives a different answer, spread by about 1/√40 = 16%. The mean of an exponential distribution is T½ / ln 2, which is why T½ = 0.693 × mean. Timing to the nearest frame (0.033 s) adds a little extra scatter but no bias." },
    { title: "Radon-220 decaying", question: "How does the number of alpha tracks per 10 s fall after a puff of thoron?", how: "Each run: 400 radon-220 atoms puffed in at time 0; the result is how many decay in the 10 s starting at the chosen time.", xLabel: "time after the puff (s)", yLabel: "radon decays in 10 s", xs: [0, 30, 60, 90, 120, 150, 180, 240], reps: 5, yMin: 0, theory: t => 400 * (Math.exp(-LN2 * t / T_RN220) - Math.exp(-LN2 * (t + 10) / T_RN220)), theoryLabel: "half-life 55.6 s", run(t, r) { let n = 0; const p0 = Math.exp(-LN2 * t / T_RN220), p1 = Math.exp(-LN2 * (t + 10) / T_RN220); for (let i = 0; i < 400; i++) { const u = r(); if (u < p0 && u >= p1) n++; } return n; }, note: "The count halves every 55.6 s, whatever count you start from: exponential decay. The counts are random (Poisson), so a single 10 s count is uncertain by about its square root; late on, when counts are small, the percentage uncertainty is large. (Each radon decay is followed by a polonium-216 alpha, so you see twice this many alpha tracks.)" },
    { title: "Counting the background", question: "If you count background tracks for one minute again and again, how much does the count vary?", how: "Each run: tracks are generated at random times for 60 s (cosmic muons 2.5 per second, radon alphas 0.08, stray electrons 0.4); the result is the number counted.", xLabel: "", yLabel: "background tracks in 60 s", reps: 300, bins: 24, theory: 60 * (BG.mu + BG.rn + BG.e), theoryLabel: "mean 179", run(x, r) { let n = 0, t = -Math.log(1 - r()) / (BG.mu + BG.rn + BG.e); while (t < 60) { n++; t += -Math.log(1 - r()) / (BG.mu + BG.rn + BG.e); } return n; }, note: "Counts follow a Poisson distribution: the standard deviation is about √179 ≈ 13. This is why a background count must be measured for a good while and subtracted from a source's count. Most background tracks here are cosmic-ray muons; in a real room radon is a bigger share of the dose, because its alphas are absorbed in the lungs." },
    { title: "Unpicking the thorium chain", question: "What does the spread of alpha track lengths from a thorium mantle look like?", how: "Each run: one alpha from the thorium mantle; the result is its track length. Many runs build up a histogram.", xLabel: "", yLabel: "alpha track length (cm)", reps: 1500, bins: 60, lo: 1.5, hi: 8, run: (x, r) => { const [, E] = thoriumAlpha(r); return trackLength(alphaTrack(SRC.x, SRC.y, SRC.z, fromSource(r), E, { p: P_ATM, B: 0 }, r, "")); }, note: "Separate peaks, one for each alpha energy in the chain: about 2.2 cm (Th-232, 4.0 MeV), 3.4–3.7 cm (Th-228 and Ra-224, too close to separate), 4.1 cm (Bi-212), 4.3 cm (Rn-220), 4.8 cm (Po-216) and a lone peak at 7.1 cm (Po-212, 8.8 MeV). Bi-212 and Po-212 are smaller because Bi-212 branches between them. Read each range and use Geiger's rule backwards to find each energy." }
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "Radioactivity", text: "Alpha (α) particles are helium nuclei (2 protons, 2 neutrons). They are strongly ionising, travel only a few cm in air and are stopped by paper or skin." },
      { lvl: "std", tag: "Radioactivity", text: "Beta (β⁻) particles are fast electrons from the nucleus. They are moderately ionising, travel about a metre in air and are stopped by a few mm of aluminium." },
      { lvl: "std", tag: "Radioactivity", text: "Gamma (γ) rays are electromagnetic waves. They are weakly ionising, very penetrating and only reduced (never completely stopped) by thick lead or concrete." },
      { lvl: "std", tag: "Radioactivity", text: "Ionising radiation knocks electrons off atoms, making ions. In a cloud chamber the ions seed droplets in supersaturated vapour, so the path shows as a line of mist: thick for strongly ionising alphas, thin for betas, none at all for gamma rays." },
      { lvl: "std", tag: "Background", text: "Background radiation is always present: from radon gas (from rocks such as granite), cosmic rays, food and drink, buildings, and medical uses. Measure it and subtract it from a source's count." },
      { lvl: "std", tag: "Half-life", text: "Decay is random: you cannot predict when a nucleus will decay. The half-life is the time for the number of undecayed nuclei, or the activity, to halve." },
      { lvl: "adv", tag: "Range", text: "Alphas of one energy all have the same range, because they lose energy steadily in many small collisions. Range ∝ 1/density of the medium; in air R ≈ 0.318 E^1.5 cm (E in MeV), so a track's length gives its energy." },
      { lvl: "adv", tag: "B-fields", text: "A charged particle moving at right angles to a magnetic field moves in a circle: BQv = mv²/r, so r = p/(BQ). Positive and negative particles curve opposite ways; the radius gives the momentum." },
      { lvl: "adv", tag: "Relativity", text: "Beta electrons of about 1 MeV travel at over 90% of the speed of light, so their momentum must be found relativistically: (pc)² = T² + 2T mc², not p = √(2mT)." },
      { lvl: "adv", tag: "Decay chains", text: "In a decay chain each daughter has its own half-life. A very short-lived daughter (Po-216, 0.145 s) decays soon after its parent, giving a pair of tracks from one point; the delays between them are exponentially distributed with mean T½ / ln 2." }
    ],
    questions: [
      { lvl: "std", marks: 3, q: "Describe the tracks made by alpha particles and beta particles in a cloud chamber, and explain the difference.", ans: "<ul><li>Alpha tracks are short, thick and straight, all about the same length</li><li>Beta tracks are long, thin and wandering, of different lengths</li><li>Alphas are much more strongly ionising: they make many more ions per cm, so more droplets, and lose their energy in a short distance</li></ul>" },
      { lvl: "std", marks: 2, q: "A cobalt-60 source emits gamma rays. Explain why no tracks are seen coming from it in a cloud chamber.", ans: "<ul><li>Gamma rays are uncharged / electromagnetic waves, so they are only weakly ionising</li><li>They make too few ions along their path to leave a track (only the occasional electron they knock out is seen)</li></ul>" },
      { lvl: "std", marks: 2, q: () => `With no source, ${Math.round(60 * (BG.mu + BG.rn + BG.e))} tracks are counted in one minute. Name two sources of this background radiation.`, ans: "<ul><li>Cosmic rays (muons from showers in the atmosphere)</li><li>Radon gas in the air (from rocks such as granite); also rocks, buildings, food</li></ul>" },
      { lvl: "std", marks: 3, q: "The count of alpha tracks from thoron gas falls from 48 to 12 per 10 s in 112 s. Find the half-life.", ans: "<ul><li>48 → 24 → 12 is two half-lives</li><li>2 half-lives = 112 s</li><li>half-life = 56 s</li></ul>" },
      { lvl: "std", marks: 2, q: "Explain why the alpha tracks from americium-241 all stop at about the same distance from the source.", ans: "<ul><li>All the alphas have the same energy (5.49 MeV)</li><li>Each loses energy steadily in many small collisions with air molecules, so they all run out of energy after the same distance</li></ul>" },
      { lvl: "adv", marks: 4, q: () => `An alpha track is ${(alphaRange(5.49, env) * 1).toFixed(1)} cm long in air at ${env.p.toFixed(0)} kPa. Predict its length at ${(env.p * 2).toFixed(0)} kPa and at ${(env.p / 2).toFixed(0)} kPa, and explain.`, ans: () => `<ul><li>Range is inversely proportional to the density (pressure) of the air</li><li>At ${(env.p * 2).toFixed(0)} kPa: ${(alphaRange(5.49, env) / 2).toFixed(2)} cm</li><li>At ${(env.p / 2).toFixed(0)} kPa: ${(alphaRange(5.49, env) * 2).toFixed(1)} cm</li><li>The alpha meets twice / half as many molecules per cm, so loses its energy in half / twice the distance</li></ul>` },
      { lvl: "adv", marks: 4, q: "An electron track in a field of 0.15 T has a radius of 3.1 cm. Calculate the electron's momentum, and show that it is relativistic. (e = 1.60 × 10⁻¹⁹ C, mₑ = 9.11 × 10⁻³¹ kg)", ans: "<ul><li>p = BQr = 0.15 × 1.60 × 10⁻¹⁹ × 0.031 = 7.4 × 10⁻²² kg m/s</li><li>Classically v = p/m = 7.4 × 10⁻²² / 9.11 × 10⁻³¹ = 8.2 × 10⁸ m/s</li><li>which is greater than c, impossible</li><li>so the electron must be relativistic (it moves at about 0.94c)</li></ul>" },
      { lvl: "adv", marks: 3, q: "An alpha particle and an electron enter the same magnetic field. Explain why the electron's track is curved far more, although the alpha particle has twice the charge.", ans: "<ul><li>r = p / BQ</li><li>The alpha's momentum is far larger (its mass is about 7300 times bigger; pc ≈ 200 MeV against about 1.4 MeV)</li><li>so its radius is much larger (tens of cm against a few cm), and it curves the opposite way because its charge is positive</li></ul>" },
      { lvl: "adv", marks: 3, q: "Thoron pairs: the mean delay between the radon-220 track and the polonium-216 track in 50 pairs is 0.21 s. Find the half-life of polonium-216 and estimate its uncertainty.", ans: "<ul><li>For exponential decay the mean lifetime τ = T½ / ln 2</li><li>T½ = 0.693 × 0.21 = 0.146 s</li><li>Uncertainty about 1/√50 ≈ 14%, so ±0.02 s</li></ul>" }
    ]
  },
  notes: `<h3>What is being modelled</h3>
<ul><li><b>The chamber:</b> a diffusion cloud chamber 28 cm across. Only the sensitive layer just above the cold floor (2.5 cm deep, about −25 °C) is modelled; tracks show only while the particle is in it. The view is from above, lit by a lamp at the bottom of the picture.</li>
<li><b>Alpha particles</b> follow Geiger's rule, range R = 0.318 E^1.5 cm in air at 15 °C and 101 kPa, scaled by T/p for the cold layer and the pressure you set (so about 3.5 cm for americium-241 at 101 kPa). The energy left at each point comes from the same rule, and so does the number of droplets per cm, which is proportional to the energy lost per cm (dE/dx ∝ (distance still to go)^(−1/3)): the Bragg peak at the end. Each range varies at random by about 1.2% (straggling).</li>
<li><b>Electrons</b> (beta particles, Compton electrons, delta rays) are followed in small steps in 3D: they lose energy at 1.55 β^(−1.65) MeV cm²/g (a fit to the NIST ESTAR values for air, within about 15% from 10 keV to 2 MeV), are scattered by random kicks of size 0.8 × 13.6 MeV/(βpc) √(step/X₀) (Highland's formula without its log term) and can leave the layer and stop showing.</li>
<li><b>The magnetic field</b> points out of the floor. Every charged particle's direction turns by Q B Δs / p (in suitable units) each step, so tracks follow r = p / BQ with p from (pc)² = T² + 2T mc².</li>
<li><b>Cosmic muons</b> (2.5 per second here) arrive with a cos³θ spread of zenith angles through the layer, a few GeV of momentum, and the occasional knock-on electron (delta ray) at the rate 0.0765 ρ (1/T_min − 1/T_max) per cm for 10–500 keV. Steep muons cross the thin layer in a short distance and make stubs.</li>
<li><b>Sources:</b> americium-241 (5.49 MeV alphas); a thorium mantle (the alphas of the Th-232 chain in equilibrium, with Bi-212 branching 36% / 64%, and about one beta for every two alphas); strontium-90 / yttrium-90 (beta spectra with end points 0.546 and 2.28 MeV, shape p E (Q − T)², no Coulomb correction); bismuth-207 (conversion electrons, 976 keV mostly, with 482 and 1048 keV); cobalt-60 (photons of 1.17 and 1.33 MeV that Compton-scatter somewhere in front of the holder, giving electrons with energies spread evenly up to the Compton edge); thoron (radon-220 atoms decaying with T½ = 55.6 s anywhere in the layer, each followed by polonium-216, T½ = 0.145 s, from the same point). 'Source strength' is in tracks per second.</li>
<li><b>Background:</b> 2.5 cosmic muons, 0.08 radon alphas (Rn-222, Po-218, Po-214) and 0.4 stray electrons per second.</li>
<li><b>Droplets:</b> a track seeds about 22 × (dE/dx ÷ 2.8 keV/cm)^0.45 droplets per cm (in reality the ions per cm are proportional to dE/dx, but very dense tracks saturate). The droplets grow over a fifth of a second, spread out by diffusion, drift on slow air currents and fade after about 2.6 s. The graphics card draws every droplet, plus the falling 'drizzle' of a real chamber, and adds the glow.</li></ul>
<h3>Measuring</h3>
<ul><li>📏 <b>Ruler</b>: drag along a track; the length (cm) is logged. ◯ <b>Circle</b>: click three points along a curved track; the radius is logged. ⬇ CSV saves your measurements. Pause first: tracks fade in under 3 s.</li>
<li>The 'Alpha track lengths' graph is filled automatically, as if every frame were photographed and measured; with thoron, the second graph shows the pair delays (to the nearest 1/30 s, as a phone video would).</li></ul>
<h3>Assumptions and simplifications</h3>
<ul><li>The sensitive layer is uniform, always sensitive and exactly 2.5 cm deep; in a real chamber it is patchy, sensitive mainly near the middle, and needs a few minutes to settle. The cosmic-ray rate is set below the real sea-level flux through this area (about 7 per second) for that reason.</li>
<li>Alpha tracks are not scattered (alphas are deflected by nuclei only very rarely); electrons have no hard single scatters, no bremsstrahlung, and no Fermi function in their spectra.</li>
<li>A field of up to 1 T over a whole cloud chamber needs a large electromagnet: school chambers have none. Research chambers (where the positron and the muon were discovered, in 1932 and 1936) did.</li>
<li>Gamma rays only make Compton electrons in the air in front of the holder; in a real chamber many more come from the walls and floor. Each source emits only what is listed (Am-241's 60 keV gamma rays, for example, are left out).</li>
<li>Track timings are real seconds; the droplet picture runs at real speed unless you slow it.</li></ul>
<p>See also <a href="../radioactive_decay/radioactive-decay.html">Radioactive Decay</a> (half-life, absorbers and the Geiger counter), <a href="../particle_physics/particle-physics.html">Particle Physics</a> and <a href="../magnetism_induction/magnetism-induction.html">Magnetism and Induction</a> (charged particles in fields).</p>`
});

// ---------------- Controls ----------------
const ctl = {}; let g = ui.group("Source");
ctl.src = K.seg(g, { value: src, options: [["none", "None"], ["am", "Am-241 α"], ["th", "Th mantle"], ["sr", "Sr-90 β"], ["bi", "Bi-207 e⁻"], ["co", "Co-60 γ"], ["rn", "Thoron"], ["mys", "Mystery"]], on: v => setSource(v) });
ctl.str = K.slider(g, { label: "Source strength", min: 0.5, max: 20, step: 0.5, value: strength, fmt: v => v + " tracks per second", on: v => strength = v });
let r1 = K.row(g); const bPuff = K.btn(r1, "💨 Puff in thoron", () => { rnAtoms += 400; if (src !== "rn") ctl.src.set("rn", true); }, "small"); bPuff.title = "Adds 400 radon-220 atoms";
K.btn(r1, "🎲 New mystery", () => { setSource("mys"); ctl.src.set("mys"); }, "small");
ctl.bg = K.toggle(g, { label: "Background (cosmic rays, radon)", value: bgOn, on: v => bgOn = v });
g = ui.group("The chamber");
ctl.p = K.slider(g, { label: "Air pressure", min: 30, max: 200, step: 1, value: env.p, fmt: v => v + " kPa" + (Math.abs(v - 101) <= 1 ? " (normal)" : ""), on: v => env.p = v });
ctl.B = K.slider(g, { label: "Magnetic field B (out of the floor)", min: -1, max: 1, step: 0.01, value: env.B, fmt: v => (v < 0 ? "−" : "") + Math.abs(v).toFixed(2) + " T" + (v < 0 ? " (into the floor)" : ""), on: v => env.B = v });
ctl.speed = K.seg(g, { label: "Speed", value: 1, options: [[0.1, "× 0.1"], [0.25, "× 0.25"], [0.5, "× ½"], [1, "× 1"], [2, "× 2"]], on: v => speed = v }); ui.headerSpeed(ctl.speed, { label: "Speed" });
g = ui.group("Measure");
ctl.tool = K.seg(g, { value: tool, options: [["look", "✋ Look"], ["ruler", "📏 Ruler"], ["circle", "◯ Circle"]], on: v => setTool(v) });
K.note(g, "Pause (space bar) to freeze the tracks. Ruler: drag along a track. Circle: click three points on a curved track. Scroll to zoom; with ✋ drag to move.");
r1 = K.row(g); K.btn(r1, "⤢ Fit view", () => { view.fit = true; }, "small"); K.btn(r1, "✕ Clear", () => { measures = []; shownFrom = 0; showMeasures(); }, "small");
K.btn(r1, "⬇ CSV", () => measures.length && K.download("cloud-chamber-measurements.csv", "n,type,value (cm),pressure (kPa),B (T),source\n" + measures.map((m, i) => `${i + 1},${m.type},${m.v.toFixed(3)},${m.p},${m.B},${m.src}`).join("\n")), "small");
const readM = K.readout(g, [["last", "last measurement"], ["mean", "mean ± SE"], ["pBQr", "p = BQr (last circle)"]]);
g = ui.group("Show");
ctl.col = K.toggle(g, { label: "Colour by particle", value: false, on: v => colourBy = v });
ctl.lab = K.toggle(g, { label: "Label tracks", value: false, on: v => labels = v });
r1 = K.row(g); K.btn(r1, "📷 Screenshot", () => K.gl.screenshot("cloud-chamber", glv, cv));
const read = K.readout(g, [["src", "source"], ["rate", "tracks per minute (α · e · μ)"], ["range", "expected Am-241 α range"], ["rn", "thoron atoms left"]]);
function setTool(v) { tool = v; ctl.tool.set(v); pend = []; ui.hideTip(); }
function setSpeed(v) { speed = v; ctl.speed.set(v); }
function setSource(v) { if (v === "mys") { const pool = ["am", "th", "sr", "bi", "co"]; mystery = pool[Math.floor(Math.random() * pool.length)]; } src = v; if (v === "rn" && rnAtoms < 50) rnAtoms += 400; alphaLens = []; pairDelays = []; }
function setUp(o) { rnAtoms = 0; shownFrom = measures.length; setSource(o.src); ctl.src.set(o.src); env.p = o.p; ctl.p.set(o.p); env.B = o.B; ctl.B.set(o.B); strength = o.strength; ctl.str.set(o.strength); bgOn = o.bg; ctl.bg.set(o.bg);
  setSpeed(1); setTool("look"); live = []; pendingPo = []; countLog = []; countBin = { a: 0, e: 0, mu: 0 }; binT = simT; view.fit = true; ui.setPlaying(true); }
function showMeasures() { const v = measures.map(m => m.v), last = measures[measures.length - 1];
  readM.set("last", last ? `${last.type} ${last.v.toFixed(2)} cm` : "–"); readM.set("mean", v.length ? `${K.mean(v).toFixed(2)} ± ${(v.length > 1 ? K.se(v) : 0).toFixed(2)} cm (n = ${v.length})` : "–");
  const c = [...measures].reverse().find(m => m.type === "radius"); readM.set("pBQr", c && c.B ? `${(Math.abs(c.B) * 1.602e-19 * c.v / 100).toExponential(2)} kg m/s (pc = ${(Math.abs(c.B) * C_SI * c.v).toFixed(2)} MeV)` : "–"); }

// ---------------- The graphics card ----------------
const glv = K.gl.create(ui.stage, { dprMax: 2 });
// ---- Sharp text (K.labels) ----
// Words written on the stage canvas (object names, callouts, value tags) go into a K.labels layer: real web text
// over the picture, so they stay crisp when the page is zoomed or shown on a projector, and they fade out of the
// way of the heads-up box and the question. sharp.text(c, s, x, y) is used just like c.fillText(s, x, y): it reads
// the context's font, colour, alignment, baseline and position. Text on graphs (K.chart), on offscreen pictures,
// rotated text and text with a gradient fill are still drawn with fillText. Labels are only a picture: the model never reads them.
const sharp = (() => {
  const sets = new Map();   // canvas element → its label layer
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const BASE = { top: "top", hanging: "top", middle: "middle", bottom: "bottom", ideographic: "bottom" };
  const ALIGN = { start: "left", end: "right", center: "center", right: "right" };
  // One frame of labels: a tick at the start of every animation frame (it runs just before the simulation's own
  // drawing) begins the frame; the labels are placed straight after the drawing code finishes. Labels that were
  // not drawn this frame fade out.
  // is a CSS colour dark? (its brightness, 0 to 1, below 0.4)
  const probe = document.createElement("canvas").getContext("2d"), darkSeen = new Map();
  const dark = col => { if (darkSeen.has(col)) return darkSeen.get(col); probe.fillStyle = "#000"; probe.fillStyle = col; const h = probe.fillStyle, v = h[0] === "#" ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : (h.match(/[\d.]+/g) || [255, 255, 255]).map(Number); const r = (0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2]) / 255 < 0.4; darkSeen.set(col, r); return r; };
  const finish = S => { if (!S.ended) { S.ended = true; S.lab.end(); } };
  return {
    add(cv) {
      const S = { cv, lab: K.labels(cv), ended: true, queued: false };
      const tick = () => { finish(S); S.lab.begin(); S.ended = false; requestAnimationFrame(tick); };
      requestAnimationFrame(tick); sets.set(cv.el, S); return S.lab;
    },
    text(c, s, x, y) {
      const S = sets.get(c.canvas), m = S && c.getTransform();
      if (!S || m.b || m.c || !(m.a > 0) || Math.abs(m.a - m.d) > 1e-6 || typeof c.fillStyle !== "string" || c.globalCompositeOperation !== "source-over") { c.fillText(s, x, y); return; }
      if (S.ended) { S.lab.begin(); S.ended = false; }   // drawn outside the animation loop (after a click, say)
      if (!S.queued) { S.queued = true; queueMicrotask(() => { S.queued = false; finish(S); }); }
      const d = S.cv.dpr || 1, k = m.a / d;   // k: any extra scaling the drawing code has applied
      const font = Math.abs(k - 1) < 1e-6 ? c.font : c.font.replace(/([\d.]+)px/, (_, p) => (+p * k).toFixed(1) + "px");
      // dark words (on a light box) get no dark outline; see-through text keeps its see-through look
      const a = c.globalAlpha, st = (dark(c.fillStyle) ? "text-shadow:none;" : "") + (a < 0.995 ? `opacity:${a.toFixed(2)};` : "");
      const html = st ? `<span style="${st}">${esc(s)}</span>` : esc(s);
      // a short label fades out from under the heads-up box; a long line (a heading or status line) stays put, as it was drawn before
      const avoid = c.measureText(s).width * k > 300 ? false : "fade";
      S.lab.put((m.a * x + m.e) / d, (m.d * y + m.f) / d, html, { font, color: c.fillStyle, align: ALIGN[c.textAlign] || "left", base: BASE[c.textBaseline] || "alphabetic", avoid });
    }
  };
})();
const cv = ui.canvas(() => { });
sharp.add(cv);   // stage text becomes sharp web-text labels (see "Sharp text" above)
const gl = glv.gl, ok = glv.ok, CAP = 1 << 18;   // up to 262 144 droplets at once
let quad, prDrop, prDriz, prBlur, prComp, scene, blurA, blurB, dropBuf, drizBuf, dropData = new Float32Array(CAP * 8), wp = 0, newFrom = 0, newCount = 0, NDRIZ = 9000;
const HASH = `float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }`;
if (ok) {
  quad = K.gl.quad(gl);
  // each droplet: aA = (x, y, birth time, random seed), aB = (size, colour index, brightness, spare)
  prDrop = K.gl.program(gl, `precision highp float; attribute vec4 aA; attribute vec4 aB; uniform float uTime, uLife, uSize, uColour; uniform vec2 uView, uHalf; uniform float uPx; varying vec3 vCol; varying float vI; ${HASH}
    void main() {
      float age = uTime - aA.z;
      if (age < 0.0 || age > uLife) { gl_Position = vec4(3.0, 3.0, 3.0, 1.0); gl_PointSize = 0.0; vI = 0.0; vCol = vec3(0.0); return; }
      float s = aA.w, grow = smoothstep(0.0, 0.2, age), fade = 1.0 - smoothstep(uLife * 0.3, uLife, age);
      vec2 p = aA.xy + (vec2(h1(s), h1(s + 3.7)) - 0.5) * 0.11 * sqrt(age);                        // diffusion spreads the trail
      p += 0.14 * vec2(sin(0.23 * p.y + 1.3 + 0.03 * aA.z), sin(0.19 * p.x - 0.7 + 0.02 * aA.z)) * age;   // slow air currents
      p.y -= 0.05 * age * age;
      gl_Position = vec4((p - uView) * uPx / uHalf, 0.0, 1.0);
      gl_PointSize = max(1.0, uSize * aB.x * (0.45 + 0.75 * grow) * (0.7 + 0.6 * h1(s + 9.1)));
      float lamp = 0.3 + 0.7 * exp(-(p.y + 14.0) / 15.0);                                      // the lamp shines in from the bottom edge
      vI = aB.z * grow * fade * lamp;
      vec3 white = vec3(0.92, 0.96, 1.0);
      vec3 c = aB.y < 0.5 ? vec3(1.0, 0.55, 0.3) : aB.y < 1.5 ? vec3(0.35, 0.8, 1.0) : vec3(0.5, 1.0, 0.45);
      vCol = mix(white, c, uColour);
    }`, `precision highp float; varying vec3 vCol; varying float vI; void main() { vec2 q = gl_PointCoord - 0.5; float r2 = dot(q, q) * 4.0; if (r2 > 1.0) discard; gl_FragColor = vec4(vCol * vI * exp(-r2 * 2.5), 1.0); }`);
  // the drizzle: droplets that keep forming and falling all over the layer
  prDriz = K.gl.program(gl, `precision highp float; attribute vec4 aA; uniform float uTime, uSize; uniform vec2 uView, uHalf; uniform float uPx; varying float vI; ${HASH}
    void main() { float s = aA.x, per = 1.2 + 2.5 * h1(s + 1.0), ph = fract(uTime / per + h1(s + 2.0)), cyc = floor(uTime / per + h1(s + 2.0));
      float a = sqrt(h1(s + cyc * 7.13)) * 13.8, b = 6.2832 * h1(s + cyc * 3.71 + 5.0); vec2 p = vec2(a * cos(b), a * sin(b));
      p += 0.14 * vec2(sin(0.23 * p.y + 1.3), sin(0.19 * p.x - 0.7)) * ph * per; p.y -= 0.25 * ph;
      gl_Position = vec4((p - uView) * uPx / uHalf, 0.0, 1.0); gl_PointSize = max(1.0, uSize * (0.6 + 0.8 * h1(s + 4.0)));
      float lamp = 0.3 + 0.7 * exp(-(p.y + 14.0) / 15.0); vI = 0.16 * sin(3.1416 * ph) * sin(3.1416 * ph) * lamp; }`,
    `precision highp float; varying float vI; void main() { vec2 q = gl_PointCoord - 0.5; float r2 = dot(q, q) * 4.0; if (r2 > 1.0) discard; gl_FragColor = vec4(vec3(0.85, 0.9, 1.0) * vI * exp(-r2 * 2.5), 1.0); }`);
  prBlur = K.gl.program(gl, K.gl.QUAD_VS, `precision highp float; varying vec2 vUv; uniform sampler2D uSrc; uniform vec2 uStep;
    void main() { vec3 c = texture2D(uSrc, vUv).rgb * 0.227; c += (texture2D(uSrc, vUv + uStep * 1.38).rgb + texture2D(uSrc, vUv - uStep * 1.38).rgb) * 0.316; c += (texture2D(uSrc, vUv + uStep * 3.23).rgb + texture2D(uSrc, vUv - uStep * 3.23).rgb) * 0.070; gl_FragColor = vec4(c, 1.0); }`);
  // the final picture: the chamber floor and wall, the lamp, then the droplets and their glow
  prComp = K.gl.program(gl, K.gl.QUAD_VS, `precision highp float; varying vec2 vUv; uniform sampler2D uScene, uBloom; uniform vec2 uView, uHalf; uniform float uPx, uLight;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
    void main() {
      vec2 w = (vUv * 2.0 - 1.0) * uHalf / uPx + uView; float r = length(w);
      vec3 bench = mix(vec3(0.035, 0.038, 0.045), vec3(0.06, 0.062, 0.07), vUv.y) * (0.8 + 0.2 * vnoise(w * 0.7));
      float felt = 0.6 + 0.4 * vnoise(w * 9.0) * vnoise(w * 2.3);
      vec3 floorC = vec3(0.010, 0.011, 0.014) * felt + vec3(0.30, 0.34, 0.42) * 0.05 * exp(-(w.y + 14.0) / 4.0) + vec3(0.2, 0.24, 0.3) * 0.018 * exp(-(w.y + 14.0) / 12.0);
      vec3 col = r < 14.0 ? floorC : bench;
      float rim = exp(-pow((r - 14.35) / 0.22, 2.0)), facing = 0.35 + 0.65 * smoothstep(0.4, -1.0, w.y / max(r, 0.01));
      col += vec3(0.55, 0.62, 0.72) * rim * 0.22 * facing + vec3(0.5, 0.55, 0.65) * exp(-pow((r - 14.9) / 0.12, 2.0)) * 0.06;
      // the lamp, low down at the bottom edge, and its glow on the glass
      vec2 L = vec2(0.0, -15.6); float dl = length((w - L) * vec2(0.35, 1.0));
      col += vec3(1.0, 0.95, 0.85) * (exp(-dl * dl * 6.0) * 1.4 + exp(-dl * 0.9) * 0.05) * uLight;
      vec3 d = texture2D(uScene, vUv).rgb + texture2D(uBloom, vUv).rgb * 0.6;
      col += d;
      col = 1.0 - exp(-col * 1.25);                                            // soft highlights (tone mapping)
      col *= 1.0 - 0.35 * smoothstep(0.55, 1.25, length(vUv - 0.5) * 1.6);      // vignette
      gl_FragColor = vec4(pow(col, vec3(0.92)), 1.0);
    }`);
  dropBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, dropBuf); for (let i = 0; i < CAP; i++) dropData[i * 8 + 2] = -1e6; gl.bufferData(gl.ARRAY_BUFFER, dropData, gl.DYNAMIC_DRAW);
  drizBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, drizBuf); const dz = new Float32Array(NDRIZ * 4); for (let i = 0; i < NDRIZ; i++) dz[i * 4] = i * 0.6180339 % 1 * 1000 + i * 0.001; gl.bufferData(gl.ARRAY_BUFFER, dz, gl.STATIC_DRAW);
}
function makeTargets() { if (!ok) return; const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight; if (scene && scene.w === W && scene.h === H) return;
  if (scene) { scene.dispose(); blurA.dispose(); blurB.dispose(); } scene = K.gl.target(gl, W, H, { float: true, blend: true, filter: "linear" });
  const bw = Math.max(2, W >> 2), bh = Math.max(2, H >> 2); blurA = K.gl.target(gl, bw, bh, { float: true, filter: "linear" }); blurB = K.gl.target(gl, bw, bh, { float: true, filter: "linear" }); }
// put a track's droplets into the buffer: about 22 × (dE/dx ÷ 2.8 keV/cm)^0.45 per cm, scattered across the trail's width
const KIND_COL = { a: 0, e: 1, mu: 2 };
function seedDroplets(t, t0) {
  const wid = t.kind === "a" ? 0.04 : 0.012, bright = t.kind === "a" ? 0.08 : 0.75, ci = KIND_COL[t.kind], size = t.kind === "a" ? 1.15 : 1;
  for (let i = 1; i < t.x.length; i++) { if (!t.vis[i] || !t.vis[i - 1]) continue;
    const dx = t.x[i] - t.x[i - 1], dy = t.y[i] - t.y[i - 1], L = Math.hypot(dx, dy), n = poisson(22 * Math.pow(t.de[i - 1] / 2.8, 0.45) * L, R);
    for (let k = 0; k < n; k++) { const f = R(), o = wid * R.gauss(), nx = L ? -dy / L : 0, ny = L ? dx / L : 0, j = wp * 8;
      dropData[j] = t.x[i - 1] + dx * f + nx * o; dropData[j + 1] = t.y[i - 1] + dy * f + ny * o; dropData[j + 2] = t0 + 0.05 * R(); dropData[j + 3] = R() * 1000;
      dropData[j + 4] = size; dropData[j + 5] = ci; dropData[j + 6] = bright; dropData[j + 7] = 0;
      if (newCount < CAP) newCount++; wp = (wp + 1) % CAP; } }
  for (const kid of t.kids) seedDroplets(kid, t0);
}
function uploadDroplets() { if (!newCount) return; gl.bindBuffer(gl.ARRAY_BUFFER, dropBuf);
  const end = newFrom + newCount; if (end <= CAP) gl.bufferSubData(gl.ARRAY_BUFFER, newFrom * 32, dropData.subarray(newFrom * 8, end * 8));
  else { gl.bufferSubData(gl.ARRAY_BUFFER, newFrom * 32, dropData.subarray(newFrom * 8)); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dropData.subarray(0, (end - CAP) * 8)); }
  newFrom = wp; newCount = 0; }
function drawPoints(pr, buf, n, layout) { pr.use(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); const locs = [];
  for (const [name, size, off, stride] of layout) { const loc = gl.getAttribLocation(pr.prog, name); if (loc < 0) continue; gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off); locs.push(loc); }
  gl.drawArrays(gl.POINTS, 0, n); for (const l of locs) if (l !== 0) gl.disableVertexAttribArray(l); }

// ---------------- Camera and measuring ----------------
function fitView() { const s = Math.min(cv.w, cv.h) / 31.5; view.s = s; view.x = 0; view.y = -0.3; }
// Smoother motion: the picture is drawn with "vw", a copy of the view that glides (K.tween) to the real one when you
// zoom with the wheel or press Fit view. Clicks, the ruler and the circle tool use the exact view; while you drag to
// pan, vw follows exactly so the picture never lags behind the mouse.
const vwTw = K.tween({ x: 0, y: -0.3, s: 1 }, { time: 0.25 }); let vw = { x: 0, y: -0.3, s: 1 }, vwSize = "";
const toScr = (x, y) => [cv.w / 2 + (x - vw.x) * vw.s, cv.h / 2 - (y - vw.y) * vw.s];
const toWorld = (sx, sy) => [view.x + (sx - cv.w / 2) / view.s, view.y - (sy - cv.h / 2) / view.s];
let drag = null, pend = [], hoverPt = null;
K.pointer(cv.el, {
  down(p) { const w = toWorld(p.x, p.y);
    if (tool === "look") drag = { sx: p.x, sy: p.y, x: view.x, y: view.y };
    else if (tool === "ruler") drag = { a: w, b: w };
    else { pend.push(w); if (pend.length === 3) { const [a, b, c] = pend, rr = circleThrough(a, b, c); if (isFinite(rr.r) && rr.r < 500) { measures.push({ type: "radius", v: rr.r, p: env.p, B: env.B, src: srcName(), c: rr }); showMeasures(); } pend = []; } } },
  drag(p) { if (!drag) return; if (tool === "look") { view.fit = false; view.x = drag.x - (p.x - drag.sx) / view.s; view.y = drag.y + (p.y - drag.sy) / view.s; } else if (drag.a) drag.b = toWorld(p.x, p.y); },
  up() { if (drag && drag.a) { const L = Math.hypot(drag.b[0] - drag.a[0], drag.b[1] - drag.a[1]); if (L > 0.05) { measures.push({ type: "length", v: L, p: env.p, B: env.B, src: srcName(), a: drag.a, b: drag.b }); showMeasures(); } } drag = null; },
  hover(p) { hoverPt = toWorld(p.x, p.y); }, leave() { hoverPt = null; }
});
cv.el.addEventListener("wheel", e => { e.preventDefault(); const r = cv.el.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top, w0 = toWorld(sx, sy);
  view.fit = false; view.s = K.clamp(view.s * Math.exp(-e.deltaY * 0.0015), 8, 400); const w1 = toWorld(sx, sy); view.x += w0[0] - w1[0]; view.y += w0[1] - w1[1]; }, { passive: false });
function circleThrough(a, b, c) { const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])); if (Math.abs(d) < 1e-9) return { r: Infinity };
  const s = q => q[0] * q[0] + q[1] * q[1], ux = (s(a) * (b[1] - c[1]) + s(b) * (c[1] - a[1]) + s(c) * (a[1] - b[1])) / d, uy = (s(a) * (c[0] - b[0]) + s(b) * (a[0] - c[0]) + s(c) * (b[0] - a[0])) / d;
  return { x: ux, y: uy, r: Math.hypot(a[0] - ux, a[1] - uy) }; }
const srcName = () => src === "mys" ? "mystery" : (SOURCES[src].short || src);

// ---------------- Simulation ----------------
const LIFE = 2.6;
function addTrack(t, when) { const kind = t.kind, len = trackLength(t); countBin[kind]++; live.push({ t, born: when, len });
  if (kind === "a" && t.vis[0] && (t.label.indexOf("radon in") < 0)) alphaLens.push(len); if (alphaLens.length > 4000) alphaLens.splice(0, 1000);
  if (ok) seedDroplets(t, when); if (K.sound.on) K.sound.tone(kind === "a" ? 900 : 1500, { dur: 0.03, vol: kind === "a" ? 0.06 : 0.03, type: "triangle" }); }
function step(dtReal) {
  const dt = dtReal * speed, t0 = simT; simT += dt; const s = srcNow();
  if (s !== "none" && s !== "rn") { const n = poisson(strength * dt, R); for (let i = 0; i < n; i++) for (const t of sourceTracks(s, env, R)) addTrack(t, t0 + R() * dt); }
  if (rnAtoms > 0) { const n = Math.min(rnAtoms, poisson(rnAtoms * (1 - Math.exp(-LN2 * dt / T_RN220)), R)); rnAtoms -= n;
    for (let i = 0; i < n; i++) { const pr = thoronPair(env, R), tt = t0 + R() * dt; addTrack(pr.a, tt); pendingPo.push({ at: tt + pr.delay, make: pr.b, logged: pr.logged }); } }
  for (let i = pendingPo.length - 1; i >= 0; i--) if (pendingPo[i].at <= simT) { const q = pendingPo[i]; addTrack(q.make(), q.at); pairDelays.push(q.logged); pendingPo.splice(i, 1); }
  if (bgOn) for (const k of ["mu", "rn", "e"]) { const n = poisson(BG[k] * dt, R); for (let i = 0; i < n; i++) addTrack(backgroundTrack(k, env, R), t0 + R() * dt); }
  while (simT - binT >= 10) { countLog.push([binT + 10, countBin.a, countBin.e, countBin.mu]); if (countLog.length > 90) countLog.shift(); countBin = { a: 0, e: 0, mu: 0 }; binT += 10; }
  live = live.filter(L => simT - L.born < LIFE);
}

// ---------------- Drawing ----------------
let lastFit = "";
function draw() {
  const key = cv.w + "x" + cv.h; if (view.fit || key !== lastFit) { if (view.fit) fitView(); lastFit = key; }
  const tgt = { x: view.x, y: view.y, s: view.s }; if ((drag && tool === "look") || key !== vwSize) { vwTw.set(tgt); vwSize = key; } else vwTw.to(tgt); vw = vwTw.value;
  const c = cv.ctx; c.clearRect(0, 0, cv.w, cv.h);
  if (ok) {
    makeTargets(); uploadDroplets();
    const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, d = glv.dpr, common = { uView: [vw.x, vw.y], uHalf: [W / 2, H / 2], uPx: vw.s * d };
    K.gl.bindTarget(gl, scene); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const ds = Math.max(1.5, Math.min(5, vw.s * d * 0.085));
    prDriz.set(Object.assign({ uTime: simT, uSize: ds * 0.8 }, common)); drawPoints(prDriz, drizBuf, NDRIZ, [["aA", 4, 0, 16]]);
    prDrop.set(Object.assign({ uTime: simT, uLife: LIFE, uSize: ds, uColour: colourBy ? 1 : 0 }, common)); drawPoints(prDrop, dropBuf, CAP, [["aA", 4, 0, 32], ["aB", 4, 16, 32]]);
    gl.disable(gl.BLEND);
    prBlur.set({ uSrc: scene, uStep: [1 / scene.w * 2, 0] }); quad.draw(prBlur, blurA);
    prBlur.set({ uSrc: blurA, uStep: [0, 1 / blurA.h] }); quad.draw(prBlur, blurB);
    prBlur.set({ uSrc: blurB, uStep: [1 / blurB.w * 2, 0] }); quad.draw(prBlur, blurA);
    prBlur.set({ uSrc: blurA, uStep: [0, 2 / blurA.h] }); quad.draw(prBlur, blurB);
    prComp.set({ uScene: scene, uBloom: blurB, uView: [vw.x, vw.y], uHalf: [W / 2, H / 2], uPx: vw.s * d, uLight: 1 }); quad.draw(prComp, null);
  }
  overlay(c);
}
function overlay(c) {
  const k = vw.s, s = srcNow();
  // the source holder: a metal rod through the wall, with the source on its tip
  if (s !== "none" && s !== "rn") { const [x0, y0] = toScr(-RCH - 2, 0), [x1] = toScr(SRC.x, 0), hh = Math.max(3, 0.28 * k);
    const gr = c.createLinearGradient(0, y0 - hh, 0, y0 + hh); gr.addColorStop(0, "#9aa3ad"); gr.addColorStop(0.5, "#5d646c"); gr.addColorStop(1, "#2c3036"); c.fillStyle = gr; c.fillRect(x0, y0 - hh, x1 - x0, 2 * hh);
    c.fillStyle = "#c9b27a"; c.beginPath(); c.arc(x1, y0, hh * 1.1, 0, 7); c.fill();
    c.font = "12px Segoe UI,system-ui,sans-serif"; c.fillStyle = "rgba(220,226,235,.75)"; c.textAlign = "left"; c.textBaseline = "bottom"; sharp.text(c, src === "mys" ? "mystery source" : SOURCES[s].short, x0 + 6, y0 - hh - 4); }
  // scale bar
  { const step = k > 60 ? 1 : 5, x0 = 18, y0 = cv.h - 18, L = step * k; c.strokeStyle = "rgba(220,226,235,.8)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + L, y0);
    for (let i = 0; i <= step * (step === 1 ? 10 : 1); i++) { const x = x0 + i * L / (step === 1 ? 10 : step), tall = step === 1 ? (i % 5 ? 3 : 6) : 6; c.moveTo(x, y0); c.lineTo(x, y0 - tall); } c.stroke();
    c.fillStyle = "rgba(220,226,235,.85)"; c.font = "12px Segoe UI,system-ui,sans-serif"; c.textAlign = "left"; c.textBaseline = "bottom"; sharp.text(c, step + " cm", x0 + L + 6, y0 + 4); }
  // field direction
  if (env.B) { const [x, y] = [cv.w - 34, cv.h - 34]; c.strokeStyle = c.fillStyle = "rgba(220,226,235,.85)"; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 11, 0, 7); c.stroke();
    if (env.B > 0) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); } else { c.beginPath(); c.moveTo(x - 6, y - 6); c.lineTo(x + 6, y + 6); c.moveTo(x + 6, y - 6); c.lineTo(x - 6, y + 6); c.stroke(); }
    c.textAlign = "right"; c.textBaseline = "middle"; c.font = "12px Segoe UI,system-ui,sans-serif"; sharp.text(c, `B = ${Math.abs(env.B).toFixed(2)} T ${env.B > 0 ? "out of" : "into"} the floor`, x - 18, y); }
  // labels on fresh tracks
  if (labels) { c.font = "11px Segoe UI,system-ui,sans-serif"; c.textBaseline = "middle"; c.textAlign = "left";
    for (const L of live) { const age = simT - L.born; if (age < 0 || age > 2) continue; const t = L.t; let i = t.vis.indexOf(1); if (i < 0) continue; const j = Math.min(t.x.length - 1, i + Math.floor(t.x.length * 0.35));
      const [x, y] = toScr(t.x[j], t.y[j]); c.globalAlpha = Math.min(1, 2 - age); c.fillStyle = t.kind === "a" ? "#ffb08a" : t.kind === "e" ? "#8fdcff" : "#a6ff9a"; sharp.text(c, t.label, x + 6, y - 8); }
    c.globalAlpha = 1; }
  // measurements: the last few rulers and circles
  c.lineWidth = 1.5; c.font = "12px Segoe UI,system-ui,sans-serif";
  const ms = measures.slice(Math.max(shownFrom, measures.length - 4));   // drawn only since the last set-up; all stay in the log if (drag && drag.a) ms.push({ type: "length", v: Math.hypot(drag.b[0] - drag.a[0], drag.b[1] - drag.a[1]), a: drag.a, b: drag.b, now: true });
  for (const m of ms) { c.strokeStyle = c.fillStyle = m.now ? "#ffe066" : "rgba(255,224,102,.55)";
    if (m.type === "length") { const [ax, ay] = toScr(...m.a), [bx, by] = toScr(...m.b); c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); const n = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / n * 5, ny = (bx - ax) / n * 5; c.beginPath(); c.moveTo(ax - nx, ay - ny); c.lineTo(ax + nx, ay + ny); c.moveTo(bx - nx, by - ny); c.lineTo(bx + nx, by + ny); c.stroke(); c.textAlign = "left"; c.textBaseline = "bottom"; sharp.text(c, m.v.toFixed(2) + " cm", bx + 6, by - 4); }
    else if (m.c) { const [cx, cy] = toScr(m.c.x, m.c.y); c.setLineDash([5, 4]); c.beginPath(); c.arc(cx, cy, m.v * k, 0, 7); c.stroke(); c.setLineDash([]); c.textAlign = "center"; c.textBaseline = "bottom"; sharp.text(c, "r = " + m.v.toFixed(2) + " cm", cx, cy - 4); } }
  if (tool === "circle") { c.fillStyle = "#ffe066"; for (const q of pend) { const [x, y] = toScr(...q); c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill(); }
    if (pend.length === 2 && hoverPt) { const rr = circleThrough(pend[0], pend[1], hoverPt); if (isFinite(rr.r) && rr.r < 200) { const [cx, cy] = toScr(rr.x, rr.y); c.strokeStyle = "rgba(255,224,102,.5)"; c.setLineDash([4, 4]); c.beginPath(); c.arc(cx, cy, rr.r * k, 0, 7); c.stroke(); c.setLineDash([]); } } }
  cv.el.style.cursor = tool === "look" ? (drag ? "grabbing" : "grab") : "crosshair";
}

// ---------------- Charts and readings ----------------
const chC = K.chart(ui.dock, { title: "Tracks per 10 s", xLabel: "time (s)", yLabel: "tracks", yMin: 0 });
const chL = K.chart(ui.dock, { title: "Alpha track lengths", xLabel: "length (cm)", yLabel: "tracks", yMin: 0 });
let fr = 0;
function charts() {
  const s = srcNow(), cols = [K.cssVar("--s0"), K.cssVar("--s1"), K.cssVar("--s2")];
  const part = simT - binT, now = [countBin.a * 10 / part, countBin.e * 10 / part, countBin.mu * 10 / part], log = part > 2 ? countLog.concat(countLog.length ? [[simT, ...now]] : [[binT, ...now], [simT, ...now]]) : countLog;   // the bin still filling, scaled up to 10 s
  chC.draw([{ pts: log.map(q => [q[0], q[1]]), color: cols[0], label: "alpha" }, { pts: log.map(q => [q[0], q[2]]), color: cols[1], label: "electron" }, { pts: log.map(q => [q[0], q[3]]), color: cols[2], label: "muon" }], {});
  if (src === "rn" || pairDelays.length) {
    const h = pairDelays.length ? K.histogram(pairDelays, 16, 0, 0.8) : { pts: [], w: 0.05 }, n = pairDelays.length, lam = LN2 / T_PO216, m = n ? K.mean(pairDelays) : NaN;
    const th = []; for (let x = 0; x <= 0.8; x += 0.01) th.push([x, n * h.w * lam * Math.exp(-lam * x)]);
    chL.draw([{ pts: h.pts, w: h.w, type: "bars", color: cols[1], label: "measured delays" }, { pts: th, color: cols[0], dash: [5, 4], label: "theory, T½ = 0.145 s" }], { title: `Thoron pair delays (n = ${n}${n > 1 ? `, T½ = 0.693 × mean = ${(LN2 * m).toFixed(3)} s` : ""})`, xLabel: "delay between the pair of tracks (s)", xMin: 0, xMax: 0.8, vlines: [] });
  } else {
    const h = alphaLens.length ? K.histogram(alphaLens, 50, 0, 9) : { pts: [], w: 0.18 }, Es = s === "am" ? [5.49] : s === "th" ? TH_ALPHAS.map(q => q[1]) : [];
    chL.draw([{ pts: h.pts, w: h.w, type: "bars", color: cols[0] }], { title: `Alpha track lengths (n = ${alphaLens.length}${alphaLens.length ? ", mean " + K.mean(alphaLens).toFixed(2) + " cm" : ""})`, xLabel: "length (cm)", xMin: 0, xMax: 9, vlines: Es.length === 1 ? [{ x: alphaRange(Es[0], env), label: "Geiger's rule" }] : [] });
  }
  const rate = log.length ? log.slice(-3) : null, per = k => rate ? (K.mean(rate.map(q => q[k])) * 6).toFixed(0) : "–";
  read.set("src", src === "mys" ? "mystery" + (labels ? " (" + SOURCES[mystery].short + ")" : "") : SOURCES[src].name);
  read.set("rate", `${per(1)} · ${per(2)} · ${per(3)}`); read.set("range", alphaRange(5.49, env).toFixed(2) + " cm"); read.set("rn", rnAtoms ? rnAtoms.toFixed(0) : "–");
  ui.hud(`<b style="font-size:15px">${src === "mys" ? "Mystery source" : SOURCES[src].name}</b><br>${env.p.toFixed(0)} kPa · B = ${env.B.toFixed(2)} T · t = ${simT.toFixed(0)} s`);
}
ui.run(dt => step(dt), () => { draw(); if (fr++ % 12 === 0) charts(); });
showMeasures();
window.ccTest = { env, step: s => { for (let i = 0; i < s * 30; i++) step(1 / 30); }, live: () => live.length, view, setUp, measures: () => measures, alphaLens: () => alphaLens, pairDelays: () => pairDelays, simT: () => simT };
ui.tip("A cloud chamber seen from above: every streak of mist is the path of one charged particle · pause and measure with 📏 Ruler", 9000);
}
