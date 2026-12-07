/* =====================================================================
   CONDUCTION AND CONVECTION
   Two ways thermal energy moves through matter.
   CONDUCTION: particles vibrate and pass energy to their neighbours.
     Rate of flow  P = k A ΔT / L   (Fourier's law; k = thermal conductivity).
     Metals are best (free electrons); glass, wood, polystyrene and still
     air are poor conductors: INSULATORS.
   CONVECTION: a warm fluid expands, becomes less dense and RISES; cooler,
     denser fluid SINKS to take its place. The circulating loop is a
     convection current, and it carries energy much faster than conduction.
   RADIATION: every object emits infrared (an electromagnetic wave), more
     the hotter it is. It needs no particles, so it crosses a vacuum.
     Matte black surfaces are the best emitters AND absorbers; shiny silver
     surfaces are the worst (they reflect instead).
   This page has three views (the third, radiation, is described below).
   1. A metal-rod experiment (wax holds a ball bearing at each pin; it drops
      when the wax melts) solved with the 1-D heat equation.
   2. A room in cross-section. Place a heater or an air conditioner anywhere
      and watch the air move. The air is a small fluid simulation: buoyancy
      (warm air is lighter) drives the flow, and a pressure projection keeps
      the air from piling up (incompressible). Switch off "air can move" to
      see conduction alone.
   3. Radiation. A Leslie cube of hot water with four different faces and an
      infrared detector; and five painted cans of water that warm under a lamp
      (absorbing) or cool down from hot (emitting).
   ===================================================================== */

// ---------------- materials for the rod (SI units) ----------------
// k = thermal conductivity (W m⁻¹ K⁻¹); rc = density × specific heat capacity (J m⁻³ K⁻¹)
const MAT = {
  copper: { name: "Copper", k: 400, rc: 3.45e6, col: "#c8763a" },
  alum: { name: "Aluminium", k: 237, rc: 2.42e6, col: "#b8c0cc" },
  steel: { name: "Steel", k: 50, rc: 3.85e6, col: "#7f8794" },
  glass: { name: "Glass", k: 1.0, rc: 2.1e6, col: "#8fc4d6" },
  wood: { name: "Wood", k: 0.15, rc: 1.0e6, col: "#9a6b3c" },
  poly: { name: "Polystyrene", k: 0.033, rc: 0.04e6, col: "#e8e8e0" }
};
const MKEYS = Object.keys(MAT);
const ROD = { L: 0.25, r: 0.005, N: 100, hLoss: 10, pins: [0.05, 0.10, 0.15, 0.20], melt: 60, Ta: 20 };
const ROD_A = Math.PI * ROD.r * ROD.r;

// One run of the rod: heated end at Th, far end held at Tc, optional lagging.
// Implicit (backward-Euler) steps so that even copper is stable with dt = 0.5 s.
// Returns the final temperatures, the time each pin's wax melts, and the history at the 10 cm and 5 cm pins (columns 1 and 2).
function rodRun(mat, Th, Tc, lagged, tEnd, dt = 0.5) {
  const m = MAT[mat], N = ROD.N, dx = ROD.L / (N - 1), al = m.k / m.rc;
  const lam = lagged ? 0 : (2 * ROD.hLoss / ROD.r) / m.rc;   // side losses: 2h/r per volume, ÷ ρc
  const r = al * dt / (dx * dx), T = new Float64Array(N).fill(ROD.Ta);
  T[0] = Th; T[N - 1] = Tc;
  const pinI = ROD.pins.map(x => Math.round(x / dx)), drops = ROD.pins.map(() => NaN), hist = [];
  const cp = new Float64Array(N), dp = new Float64Array(N);
  let t = 0;
  while (t < tEnd - 1e-9) {
    // Thomas algorithm for  -r T[i-1] + (1 + 2r + lam dt) T[i] - r T[i+1] = T_old[i] + lam dt Ta
    const b = 1 + 2 * r + lam * dt;
    cp[0] = 0; dp[0] = Th;
    for (let i = 1; i < N - 1; i++) { const den = b + r * cp[i - 1]; cp[i] = -r / den; dp[i] = (T[i] + lam * dt * ROD.Ta + r * dp[i - 1]) / den; }
    T[N - 1] = Tc;
    for (let i = N - 2; i >= 1; i--) T[i] = dp[i] - cp[i] * T[i + 1];
    t += dt;
    pinI.forEach((p, i) => { if (isNaN(drops[i]) && T[p] >= ROD.melt) drops[i] = t; });
    if (Math.round(t / dt) % 2 === 0) hist.push([t, T[pinI[1]], T[pinI[0]]]);
  }
  const flux = i => -m.k * ROD_A * (T[i + 1] - T[i]) / dx;   // power along the rod, W
  return { T, drops, hist, flux, dx, mat: m, t };
}
// time at which the 10 cm pin passes a given melting temperature (history is every 1 s)
function dropAt(hist, melt, col = 1) { for (const q of hist) if (q[col] >= melt) return q[0]; return NaN; }
const rodCache = {};
function rodHist(mat) { return rodCache[mat] || (rodCache[mat] = rodRun(mat, 100, 20, false, 1200).hist); }

// ---------------- RADIATION: surfaces, a Leslie cube and painted cans ----------------
// Every object emits infrared radiation. The power emitted per square metre is  M = ε σ T⁴  (Stefan–Boltzmann),
// where T is in kelvin and ε (the EMISSIVITY, 0 to 1) depends on the surface. A surface that is a good emitter is
// an equally good absorber of the same kind of radiation (Kirchhoff's law): ε also = the fraction of infrared absorbed.
// Two numbers per surface:
//   eIR  = emissivity (and absorptivity) for the long-wave infrared that warm objects (and a dark heater) give off
//   aSun = the fraction of SUNLIGHT (or light from a bright lamp: visible and near infrared) that is absorbed
// Colour matters a lot for sunlight (white reflects most of it). For long-wave infrared, any paint (black or white)
// is a good emitter; what matters most is the finish: a shiny metal surface is a very poor emitter and absorber.
// Values are typical of real surfaces (shiny black = gloss paint; shiny white = gloss paint; shiny silver = polished metal).
const SIGMA = 5.67e-8, ZK = 273.15;          // Stefan–Boltzmann constant (W m⁻² K⁻⁴); 0 °C in kelvin
const SURF = {
  mblack: { name: "Matte black", eIR: 0.95, aSun: 0.95, paint: "#17181c", shine: 0, cc: "#b48cff" },
  gblack: { name: "Shiny black", eIR: 0.88, aSun: 0.90, paint: "#1d1f26", shine: 0.6, cc: "#6ab0ff" },
  mwhite: { name: "Matte white", eIR: 0.85, aSun: 0.25, paint: "#e6e6e0", shine: 0, cc: "#f4f4f4" },
  gwhite: { name: "Shiny white", eIR: 0.80, aSun: 0.20, paint: "#f2f2ee", shine: 0.6, cc: "#7ee787" },
  silver: { name: "Shiny silver", eIR: 0.05, aSun: 0.10, paint: "#b9c0cb", shine: 1, cc: "#ffb35c" }
};
const SKEYS = Object.keys(SURF);
const FACES = ["mblack", "gblack", "mwhite", "silver"];   // the four faces of the Leslie cube
const RTA = 20;                                           // the room (surroundings) is at 20 °C

// Net radiation per m² from a surface at T °C to surroundings at Ta °C: emitted ε σ T⁴ minus the ε σ Ta⁴ it absorbs
// from the room (the room radiates back at it, and the surface absorbs the same fraction ε that it emits).
const netM = (eps, T, Ta = RTA) => eps * SIGMA * (Math.pow(T + ZK, 4) - Math.pow(Ta + ZK, 4));
// Thermal-camera "apparent temperature": a camera assumes ε = 1, but a shiny surface sends it only ε of its own
// emission plus the room's radiation reflected off it, so shiny metal looks as cold as the room.
const appT = (eps, T, Ta = RTA) => Math.pow(eps * Math.pow(T + ZK, 4) + (1 - eps) * Math.pow(Ta + ZK, 4), 0.25) - ZK;

// The SPECTRUM of the radiation (Planck's law for a black body, ε = 1): the power per m² per micrometre of wavelength,
//   M_λ = 2πhc² / λ⁵ × 1 / (e^(hc/λkT) − 1)
// A face with emissivity ε gives out ε × this at every wavelength (a "grey" surface: one ε for all long-wave infrared).
// The area under the curve is the Stefan–Boltzmann total ε σ T⁴, and the peak is at λ_max = b/T (Wien's law,
// b = 2.898 × 10⁻³ m K): about 8 µm for water at 80 °C, far into the infrared, which is why we cannot see it glow.
const PL_H = 6.626e-34, PL_C = 2.998e8, PL_K = 1.381e-23, WIEN = 2.898e-3;
function planck(lamUm, T) {            // W m⁻² µm⁻¹ at wavelength lamUm (µm), temperature T (°C)
  const l = lamUm * 1e-6, x = PL_H * PL_C / (l * PL_K * (T + ZK));
  return 2 * Math.PI * PL_H * PL_C * PL_C / Math.pow(l, 5) / Math.expm1(x) * 1e-6;
}
const wienUm = T => WIEN / (T + ZK) * 1e6;   // peak wavelength in µm

// Leslie cube: a 10 cm metal cube of hot water, each vertical face finished differently. An infrared detector
// (a thermopile) faces one face on its centre line at distance d. The fraction of the face's radiation that reaches
// the detector is the "view factor" F of a small flat detector looking at a square of side s: F → 1 close up, and
// F ≈ s²/(π d²) far away (the inverse square law).
const CUBE = { s: 0.10 };
function viewF(s, d) {
  const q = (a, b) => { const X = a / d, Y = b / d, x1 = Math.sqrt(1 + X * X), y1 = Math.sqrt(1 + Y * Y); return (X / x1 * Math.atan(Y / x1) + Y / y1 * Math.atan(X / y1)) / (2 * Math.PI); };
  return 4 * q(s / 2, s / 2);   // four quarter-squares, each with a corner on the centre line
}
// detector reading (W/m²) for one face, water at Tw °C, detector d metres away
const detReading = (face, Tw, d) => netM(SURF[face].eIR, Tw) * viewF(CUBE.s, d);

// Cans: 100 g of water in a small can (5 cm across, 8 cm tall), painted on the outside.
// Energy balance for each can:  m c dT/dt = absorbed from lamp − net radiation − convection to the air
//   absorbed  = a × I × Ap        (a = aSun for a bright lamp, eIR for an infrared heater; Ap = area facing the lamp)
//   radiation = ε σ A (T⁴ − Ta⁴)  (net, see netM)
//   convection= h A (T − Ta)      (the same for every can whatever its colour: a fair test. Zero in a vacuum.)
const CAN = { m: 0.1, c: 4200, A: 0.0145, Ap: 0.004, h: 8 };
function canPowers(s, T, o) {
  const S = SURF[s];
  const absorbed = o.lamp ? (o.lampType === "sun" ? S.aSun : S.eIR) * o.I * CAN.Ap : 0;
  const rad = netM(S.eIR, T) * CAN.A, conv = o.vac ? 0 : CAN.h * CAN.A * (T - RTA);
  return { absorbed, rad, conv, net: absorbed - rad - conv };
}
// run one can for tEnd seconds (1 s steps; the can changes temperature slowly, so this is very accurate)
function canRun(s, o, tEnd, T0) {
  let T = T0;
  for (let t = 0; t < tEnd; t++) T += canPowers(s, T, o).net / (CAN.m * CAN.c);
  return T;
}
const CANBASE = { lamp: true, lampType: "sun", I: 1000, vac: false };

// ---------------- the room: a small fluid simulation ----------------
const ROOM = { W: 4.0, H: 2.5 };           // metres (a cross-section, 1 m deep)
const G = 9.8, TREF = 293;                  // gravity, reference temperature (K)
const DRAG = 0.15;                          // s⁻¹, stands in for friction with furniture and walls (weak, so a rising
                                            // plume keeps the momentum to turn and run along the ceiling as a jet)
const ALPHA_AIR = 2.2e-5, ALPHA_EDDY = 1e-3; // m² s⁻¹: conduction in still air; stirring by small eddies when air moves
const KWALL = 1 / 3000;                     // s⁻¹: heat leaking through the (well insulated) walls to the outside (τ = 50 min)
const XRATE = 0.05;                         // s⁻¹: how fast air touching a heater or cooler pulls toward its surface temperature
const HSIZE = [0.5, 0.2], CSIZE = [0.8, 0.15]; // heater and air conditioner sizes (m)
const WIN_H = 1.0;                          // window height (m)
const GLASS = 0.015;                         // s⁻¹: air touching a closed window pulls toward the outside temperature (glass conducts heat well)
const LIFE = 240;                           // s: smoke dots fade out and are replaced after this long (the air itself never loses them)

function makeRoom(nx, ny, rnd, T0 = 20) {
  // A staggered ("MAC") grid, the standard layout for fluid simulations:
  //   T  is stored at the centre of each cell            (nx × ny values)
  //   u  (sideways speed) on the left/right cell faces   ((nx + 1) × ny values)
  //   v  (upward speed)   on the bottom/top cell faces   (nx × (ny + 1) values)
  // So the air flowing into and out of every cell is known exactly, and the walls are
  // faces where the speed through them is zero.
  const N = nx * ny, NU = (nx + 1) * ny, NV = nx * (ny + 1), dx = ROOM.W / nx, dy = ROOM.H / ny;
  const R = { nx, ny, N, dx, dy, t: 0, T0, win: null, T: new Float64Array(N).fill(T0), u: new Float64Array(NU), v: new Float64Array(NV), p: new Float64Array(N), div: new Float64Array(N), T2: new Float64Array(N), u2: new Float64Array(NU), v2: new Float64Array(NV) };
  if (rnd) for (let k = 0; k < N; k++) R.T[k] += 0.05 * rnd.gauss();   // tiny random warm/cool patches break the symmetry, like real air
  // bilinear sample of a w × h field f at grid position (gx, gy)
  const samp = (f, w, h, gx, gy) => {
    gx = Math.min(Math.max(gx, 0), w - 1.000001); gy = Math.min(Math.max(gy, 0), h - 1.000001);
    const i = gx | 0, j = gy | 0, fx = gx - i, fy = gy - j, k = i + j * w;
    return (f[k] * (1 - fx) + f[k + 1] * fx) * (1 - fy) + (f[k + w] * (1 - fx) + f[k + w + 1] * fx) * fy;
  };
  // the same, with the position in metres
  const sT = (f, x, y) => samp(f, nx, ny, x / dx - 0.5, y / dy - 0.5);
  const sU = (f, x, y) => samp(f, nx + 1, ny, x / dx, y / dy - 0.5);
  const sV = (f, x, y) => samp(f, nx, ny + 1, x / dx - 0.5, y / dy);
  R.vel = (x, y) => [sU(R.u, x, y), sV(R.v, x, y)];                     // air velocity at any point (m/s)
  R.samp = (f, x, y) => sT(f, x, y);                                    // temperature-like field at any point
  // Exact pressure solver. The cosine patterns cos(πk(i + ½)/n) are the natural "modes" of a box with
  // closed walls, so the pressure equation is solved by splitting into those modes (a discrete cosine transform).
  const Cx = [], Cy = [], lx = new Float64Array(nx), ly = new Float64Array(ny);
  for (let k = 0; k < nx; k++) { Cx.push(Float64Array.from({ length: nx }, (_, i) => Math.cos(Math.PI * k * (i + 0.5) / nx))); lx[k] = (2 * Math.cos(Math.PI * k / nx) - 2) / (dx * dx); }
  for (let k = 0; k < ny; k++) { Cy.push(Float64Array.from({ length: ny }, (_, j) => Math.cos(Math.PI * k * (j + 0.5) / ny))); ly[k] = (2 * Math.cos(Math.PI * k / ny) - 2) / (dy * dy); }
  const A = new Float64Array(N), B = new Float64Array(N);
  function poisson(rhs, out) {        // solves  ∇²p = rhs  with no flow through the walls
    for (let j = 0; j < ny; j++) for (let k = 0; k < nx; k++) { let s = 0; const c = Cx[k], o = j * nx; for (let i = 0; i < nx; i++) s += c[i] * rhs[o + i]; A[k + o] = s; }
    for (let l = 0; l < ny; l++) for (let k = 0; k < nx; k++) { let s = 0; const c = Cy[l]; for (let j = 0; j < ny; j++) s += c[j] * A[k + j * nx]; B[k + l * nx] = s; }
    for (let l = 0; l < ny; l++) for (let k = 0; k < nx; k++) { const e = lx[k] + ly[l]; B[k + l * nx] = e ? B[k + l * nx] / e * (k ? 2 : 1) / nx * (l ? 2 : 1) / ny : 0; }
    for (let j = 0; j < ny; j++) for (let k = 0; k < nx; k++) { let s = 0; for (let l = 0; l < ny; l++) s += Cy[l][j] * B[k + l * nx]; A[k + j * nx] = s; }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let s = 0; const o = j * nx; for (let k = 0; k < nx; k++) s += Cx[k][i] * A[o + k]; out[o + i] = s; }
  }
  R.step = function (o, dt) {
    const { T, u, v } = R;
    // 1. heater and air conditioner: air in contact relaxes toward the surface temperature
    const patch = (cx, cy, sz, Ts) => {
      const i0 = Math.max(0, Math.floor((cx - sz[0] / 2) / dx)), i1 = Math.min(nx - 1, Math.floor((cx + sz[0] / 2) / dx));
      const j0 = Math.max(0, Math.floor((cy - sz[1] / 2) / dy)), j1 = Math.min(ny - 1, Math.floor((cy + sz[1] / 2) / dy));
      const a = Math.min(1, XRATE * dt);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) T[i + j * nx] += a * (Ts - T[i + j * nx]);
    };
    if (o.hOn) patch(o.hx, o.hy, HSIZE, o.hT);
    if (o.cOn) patch(o.cx, o.cy, CSIZE, o.cT);
    // 2. heat leaking out through the walls
    const kw = Math.min(1, KWALL * dt); for (let k = 0; k < N; k++) T[k] += kw * (o.Tout - T[k]);
    // 2b. the window. Shut: the cold glass cools the air touching it. Open: outside air swaps with room air
    R.win = null;
    const wj0 = o.win ? Math.max(0, Math.floor((o.wy - WIN_H / 2) / dy)) : 0, wj1 = o.win ? Math.min(ny - 1, Math.floor((o.wy + WIN_H / 2) / dy)) : -1;
    if (o.win) {
      const col = o.wSide === "L" ? 0 : nx - 1, into = o.wSide === "L" ? 1 : -1;   // `into` points from the wall into the room
      if (o.wOpen && o.air) R.win = { col, face: o.wSide === "L" ? 0 : nx, j0: wj0, j1: wj1, into };
      else { const a = Math.min(1, GLASS * (o.wOpen ? 3 : 1) * dt); for (let j = wj0; j <= wj1; j++) for (let m = 0; m < 3; m++) { const k = col + into * m + j * nx; T[k] += a * (o.Tout - T[k]); } }
    }
    let Tm = 0; for (let k = 0; k < N; k++) Tm += T[k]; Tm /= N;
    if (o.air) {
      // 3. buoyancy: air warmer than the room average accelerates upward, cooler air downward.
      //    (Only differences matter: a uniform push is cancelled by the pressure of the floor and ceiling.)
      const dec = Math.exp(-DRAG * dt);
      for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) { const k = i + j * nx, Tf = 0.5 * (T[k] + T[k - nx]); v[k] = (v[k] + G * (Tf - Tm) / TREF * dt) * dec; }
      for (let k = 0; k < NU; k++) u[k] *= dec;
      // 4. carry the velocity and the temperature along with the flow (semi-Lagrangian: look back
      //    along the flow to see where this bit of air came from, and copy what was there)
      const { u2, v2, T2 } = R;
      for (let j = 0; j < ny; j++) for (let i = 0; i <= nx; i++) { const x = i * dx, y = (j + 0.5) * dy, k = i + j * (nx + 1), uu = u[k], vv = sV(v, x, y); u2[k] = sU(u, x - uu * dt, y - vv * dt); }
      for (let j = 0; j <= ny; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * dx, y = j * dy, k = i + j * nx, uu = sU(u, x, y), vv = v[k]; v2[k] = sV(v, x - uu * dt, y - vv * dt); }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * dx, y = (j + 0.5) * dy, k = i + j * nx, uu = sU(u, x, y), vv = sV(v, x, y); T2[k] = sT(T, x - uu * dt, y - vv * dt); }
      u.set(u2); v.set(v2); T.set(T2);
      // 4b. open window: denser (cooler) air flows in low down, lighter (warmer) air flows out high up
      //     (or the other way round if it is warmer outside). The speed grows with sqrt(g ΔT/T × height).
      if (R.win) {
        const { col, face, j0, j1, into } = R.win, dT = Tm - o.Tout, sgn = dT >= 0 ? 1 : -1, vmax = 1.0 * Math.sqrt(G * Math.abs(dT) / TREF * WIN_H);
        let sum = 0, n = 0;
        for (let j = j0; j <= j1; j++) { const yr = (j + 0.5) * dy - o.wy, inflow = yr * sgn < 0, k = face + j * (nx + 1); u[k] = (inflow ? into : -into) * vmax * Math.min(1, Math.abs(yr) / 0.2); sum += u[k]; n++; }
        for (let j = j0; j <= j1; j++) { const k = face + j * (nx + 1); u[k] -= sum / n; if (u[k] * into > 0) T[col + j * nx] = o.Tout; }   // as much air out as in; incoming air is outside air
      }
      // 5. pressure projection: remove any squashing or stretching so the air only circulates
      R.project();
    }
    // 6. conduction through the air (and stirring by small eddies if it is moving)
    const al = o.air ? ALPHA_EDDY : ALPHA_AIR, fx = al * dt / (dx * dx), fy = al * dt / (dy * dy), T2 = R.T2;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = i + j * nx, c = T[k], l = i > 0 ? T[k - 1] : c, r = i < nx - 1 ? T[k + 1] : c, d = j > 0 ? T[k - nx] : c, up = j < ny - 1 ? T[k + nx] : c;
      T2[k] = c + fx * (l + r - 2 * c) + fy * (d + up - 2 * c);
    }
    T.set(T2);
    R.t += dt;
  };
  R.project = function () {
    const { u, v, p, div } = R, W = R.win;
    // walls, floor and ceiling: no air passes through them, except through an open window
    for (let j = 0; j < ny; j++) { const open = W && j >= W.j0 && j <= W.j1; if (!(open && W.face === 0)) u[j * (nx + 1)] = 0; if (!(open && W.face === nx)) u[nx + j * (nx + 1)] = 0; }
    for (let i = 0; i < nx; i++) { v[i] = 0; v[i + ny * nx] = 0; }
    // net air flowing out of each cell
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = i + j * nx, ku = i + j * (nx + 1); div[k] = (u[ku + 1] - u[ku]) / dx + (v[k + nx] - v[k]) / dy; }
    // find the pressure whose push cancels it exactly, then apply that push
    poisson(div, p);
    for (let j = 0; j < ny; j++) for (let i = 1; i < nx; i++) u[i + j * (nx + 1)] -= (p[i + j * nx] - p[i - 1 + j * nx]) / dx;
    for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) { const k = i + j * nx; v[k] -= (p[k] - p[k - nx]) / dy; }
  };
  // speed of the air at the centre of cell k (for readings)
  R.speedAt = k => { const i = k % nx, j = (k / nx) | 0, ku = i + j * (nx + 1); return Math.hypot(0.5 * (R.u[ku] + R.u[ku + 1]), 0.5 * (R.v[k] + R.v[k + nx])); };
  // layer averages used by readings and the batch experiments
  R.rowMean = j => { let s = 0; for (let i = 0; i < nx; i++) s += R.T[i + j * nx]; return s / nx; };
  R.meanBand = (y0, y1) => { let s = 0, n = 0; for (let j = 0; j < ny; j++) { const y = (j + 0.5) * dy; if (y >= y0 && y <= y1) { s += R.rowMean(j); n++; } } return n ? s / n : 20; };
  R.at = (x, y) => sT(R.T, x, y);
  return R;
}
const RD = 0.25;     // fixed time step (s) for the headless runs
// Headless room run for the batch experiments (coarse 32 × 20 grid, no drawing)
function roomRun(o, seconds, rnd) {
  const R = makeRoom(32, 20, rnd);
  for (let t = 0; t < seconds; t += RD) R.step(o, RD);
  return R;
}
const BASE = { hOn: false, hx: 0.8, hy: 0.15, hT: 50, cOn: false, cx: 3.0, cy: 2.35, cT: 8, air: true, Tout: 20 };

// ---------------- The page ----------------
const DEF = { view: "room", T0: 20, Tout: 20, win: false, wOpen: false, wSide: "R", wy: 1.3, hOn: true, hx: 0.8, hy: 0.15, hT: 50, cOn: false, cx: 3.0, cy: 2.35, cT: 8, air: true, smoke: true, dots: 700, crange: "30", tool: "heat", mat: "copper", Th: 100, Tc: 20, lagged: false, speed: 5,
  rsub: "cube", Tw: 80, dist: 0.10, face: "mblack", irCam: false, lamp: true, lampType: "sun", I: 1000, Tcan0: 20, vac: false };
const P = Object.assign({}, DEF);
let rnd = K.rng(Date.now() % 9973 + 11);
let room = null, Tprev = null, acc = 0, hist = [], smoke = [], rod = null, rodT = 0, rodDrops = [], rodHistLive = [];
// radiation view: can temperatures, their history, and the picture-only particles (light rays and infrared waves)
let cans = null, photons = [], waves = [], detShown = 0;
const ui = K.app({
  title: "Thermal Energy Transfer", subject: "Physics",
  blurb: "Heat a metal rod and watch the wax drop; put a heater on the floor or an air conditioner on the ceiling of a room and watch convection currents form; then compare how black, white, matte and shiny surfaces emit and absorb infrared radiation",
  reset: () => set({}),
  levels: { std: "Standard (iGCSE)", adv: "Advanced (A level)", specs: { std: "Pearson Edexcel International GCSE Physics (4PH1) 4(b): conduction, convection and radiation; conduction in metals (free electrons) and in insulators; convection currents in fluids (density change); reducing unwanted energy transfer by insulation; the lagging and conduction practicals; thermal (infrared) radiation: all objects emit and absorb it, and how the colour and texture of a surface (matte black to shiny silver) affect emission and absorption (the Leslie cube and absorbing-cans practicals).", adv: "WJEC Eduqas thermal physics: conduction and thermal conductivity, rate of energy transfer P = kAΔT/L (Fourier's law); convection as bulk fluid motion driven by density differences; Stefan's law P = σAT⁴ for the power radiated (from the astrophysics unit). Beyond the spec: thermal diffusivity and why metals warm along their length quickly; emissivity ε (P = εσAT⁴), Kirchhoff's law (a good emitter is a good absorber) and why colour matters for sunlight but much less for long-wave infrared." } },
  missions: [
    { title: "A heater on the floor", q: "Switch on the heater on the floor of the cold room and watch with the smoke on. Describe the path the air takes. Where does the warm air end up?", hint: "Air touching the heater warms, expands and becomes less dense, so it rises in a plume to the ceiling, spreads along it, cools, and sinks down the far wall. That loop is a convection current. A hot ceiling layer builds up over a cooler floor layer.", setup() { set({ view: "room", hOn: true, hx: 0.8, hy: 0.15, cOn: false, air: true }); } },
    { title: "A heater on the ceiling", q: "Now drag the heater up to the ceiling. Does the room warm up as well as it did with the heater on the floor? Compare the temperature at the floor.", hint: "No. Warm air is less dense so it stays at the top: nothing makes it sink. The ceiling gets hot and the floor stays cold. This is why radiators are low down, and why a heater on the ceiling feels cold at your feet.", setup() { set({ view: "room", hOn: true, hx: 0.8, hy: 2.35, cOn: false, air: true }); } },
    { title: "An air conditioner on the ceiling", q: "Turn the heater off and place the air conditioner at the ceiling. What does the cold air do? Is the whole room cooled?", hint: "Cold air is denser, so it sinks in a stream and spreads across the floor, pushing the warmer air up. The whole room mixes and cools. A cooler at the ceiling works with convection; put it on the floor and the cold air just sits there.", setup() { set({ view: "room", hOn: false, cOn: true, cx: 3.0, cy: 2.35, air: true }); } },
    { title: "Air conditioner on the floor", q: "Move the air conditioner down to the floor. What happens to the air near the ceiling?", hint: "The cold air pools at the bottom and does not move: there is no convection current. Only the air by the floor cools. Cold sinks, so cooling belongs at the top and heating at the bottom.", setup() { set({ view: "room", hOn: false, cOn: true, cx: 3.0, cy: 0.1, air: true }); } },
    { title: "Heater and cooler together", q: "Switch on both the heater (floor, left) and the air conditioner (ceiling, right). What does the circulation look like?", hint: "They work together: warm air rises on the left, cold air sinks on the right, so one big loop forms and the air moves faster than with either alone. Good design for air conditioning of a room.", setup() { set({ view: "room", hOn: true, hx: 0.8, hy: 0.15, cOn: true, cx: 3.2, cy: 2.35, air: true }); } },
    { title: "A cold window", q: "Switch the heater off, make it 0 °C outside, and add a window (closed). Watch the air next to the glass. What does it do, and where do you feel it?", hint: "Air touching the cold glass cools, becomes denser and sinks, so a cold downdraught flows down the window and spreads across the floor: that is why you feel cold feet near a window even when it is shut.", setup() { set({ view: "room", hOn: false, win: true, wOpen: false, Tout: 0, speed: 10 }); } },
    { title: "Open the window", q: "It is 0 °C outside and 20 °C inside. Open the window. Where does the cold air come in and where does the warm air go out?", hint: "Cold, dense air enters low down and sinks across the floor; warm, light air leaves high up. A single window makes a two-way convection exchange. You can click the window to open and close it.", setup() { set({ view: "room", hOn: false, win: true, wOpen: true, Tout: 0, speed: 10 }); } },
    { title: "A hot room", q: "Set the starting temperature to 30 °C (outside 30 °C too), switch the heater off and put the air conditioner on the ceiling. How does the room cool down?", hint: "The cold air sinks from the unit and pushes the warm air up, so the whole room cools by convection. The colours are relative to the starting temperature.", setup() { set({ view: "room", T0: 30, Tout: 30, hOn: false, cOn: true, cx: 3.0, cy: 2.35, speed: 10 }); } },
    { title: "Conduction alone", q: "Put the heater on the floor and turn OFF “air can move”. Run it fast. How far does the heat spread, compared with when the air can move?", hint: "Air is a very poor conductor, so with no convection the heat hardly leaves the heater: after ten minutes it has spread a few centimetres. Convection is far faster than conduction in a fluid.", setup() { set({ view: "room", hOn: true, hx: 0.8, hy: 0.15, cOn: false, air: false, speed: 30 }); } },
    { title: "Which rod conducts best?", q: "Heat the copper rod, then the steel and glass rods. Which wax melts first? Which rods never drop their balls?", hint: "Copper first (about 26 s for the 5 cm pin), then aluminium, then steel (several minutes). Glass, wood and polystyrene never melt the wax in 20 min. Metals conduct best because their free electrons carry energy along as well as the vibrating atoms.", setup() { set({ view: "rod", mat: "copper", speed: 10 }); } },
    { title: "Lag the rod", q: "Use the copper rod and tick “lagged”. Compare the temperature along the rod with and without lagging.", hint: "Without lagging, energy leaks from the sides so the rod is cooler away from the heat. With lagging, the temperature falls in a straight line from the hot end to the cold end (all the energy goes down the rod).", setup() { set({ view: "rod", mat: "copper", lagged: true, speed: 10 }); } },
    { title: "Leslie cube: which face emits most?", q: "The cube is full of water at 80 °C, so all four faces are at the same temperature. Click each face in turn to point the infrared detector at it. Put the faces in order of the radiation they give out.", hint: "Matte black (about 105 W/m² at 10 cm) > shiny black (98) > matte white (94) > shiny silver (only about 6). Same temperature, very different emission: dark, dull surfaces are the best emitters and shiny silver the worst. Notice that the black and white paints are close: for infrared from warm objects the finish matters more than the colour.", setup() { set({ view: "rad", rsub: "cube", Tw: 80, face: "mblack", speed: 5 }); } },
    { title: "Leslie cube: hotter water", q: "Point the detector at the matte black face and change the water temperature from 40 °C to 100 °C. How does the reading change?", hint: "It rises, and faster and faster: hotter objects emit much more infrared. (At 10 cm the reading is about 29 W/m² at 40 °C and about 155 W/m² at 100 °C: 2½ times the temperature rise gives over 5 times the reading.) Every object emits infrared, even the cold water, but the detector measures the difference between what it receives from the face and what the room gives it.", setup() { set({ view: "rad", rsub: "cube", Tw: 40, face: "mblack", speed: 5 }); } },
    { title: "Which can cools fastest?", q: "Five cans of hot water (80 °C) are left to cool in a room at 20 °C, lamp off. Which cools fastest and which slowest? Why is it a fair test?", hint: "The matte black can cools fastest (about 16 °C in 10 minutes) and the shiny silver one slowest (about 10 °C): good emitters lose energy fastest. It is fair because every can holds the same mass of water, starts at the same temperature, is the same size and loses the same energy by convection; only the surface is different.", setup() { set({ view: "rad", rsub: "cans", lamp: false, Tcan0: 80, vac: false, speed: 30 }); } },
    { title: "Cans in the sunshine", q: "Start the cans at room temperature with the bright lamp (like sunshine) on. Which warms up most, and which least?", hint: "Matte black warms most (about 7 °C in 15 minutes), then shiny black; the white cans only about 1.5–2 °C and shiny silver less than 1 °C. Dark surfaces absorb light; white and shiny surfaces reflect most of it. That is why houses in hot countries are painted white. Watch the rays: shiny cans reflect them like a mirror, matte cans scatter them in all directions.", setup() { set({ view: "rad", rsub: "cans", lamp: true, lampType: "sun", I: 1000, Tcan0: 20, vac: false, speed: 30 }); } },
    { title: "Hot cans in a vacuum", q: "Tick “vacuum around the cans” and let the 80 °C cans cool. How much does the shiny silver can cool now, compared with the matte black one? What does this tell you about a vacuum flask?", hint: "With no air there is no convection (or conduction to the air), so radiation is the only way out. Matte black still cools by about 8 °C in 10 minutes; shiny silver by only about half a degree. A vacuum flask has a vacuum (stops conduction and convection) between silvered walls (cut radiation to almost nothing).", setup() { set({ view: "rad", rsub: "cans", lamp: false, Tcan0: 80, vac: true, speed: 30 }); } },
    { lvl: "adv", title: "An infrared camera is fooled", q: "Switch on the infrared camera view of the Leslie cube at 80 °C. What temperature does the camera say each face is? Why is the shiny silver face wrong?", hint: "A thermal camera assumes every surface is a perfect emitter (ε = 1). Matte black (ε = 0.95) reads about 78 °C, the painted faces 73–74 °C, but shiny silver (ε = 0.05) reads about 24 °C: it emits very little of its own and mostly reflects the 20 °C room. Engineers stick matte tape on shiny metal before measuring it.", setup() { set({ view: "rad", rsub: "cube", Tw: 80, irCam: true, face: "silver", speed: 5 }); } },
    { lvl: "adv", title: "Sunlight or infrared heater?", q: "Compare the cans warming under the bright lamp (sunlight) and then under the infrared heater (same 1000 W/m²). Which cans change their ranking, and why?", hint: "Under sunlight the white cans absorb only 20–25 %; under the infrared heater they absorb about 80–85 %, nearly as much as black (white paint is ‘black’ in the long-wave infrared). Shiny silver stays poor for both. Colour is about visible light; for long-wave infrared, metal against paint (the finish) is what matters. A good absorber of a wavelength is a good emitter of it (Kirchhoff).", setup() { set({ view: "rad", rsub: "cans", lamp: true, lampType: "ir", I: 1000, Tcan0: 20, vac: false, speed: 30 }); } },
    { lvl: "adv", title: "The spectrum of each face", q: "Look at the spectrum graph (A level). At 80 °C, at what wavelength does each face emit most strongly? How do the four curves compare? Now change the water temperature from 40 °C to 100 °C: what happens to the peak and to the area under the curves?", hint: "Every face peaks at the same wavelength, λ_max = 2.898 × 10⁻³ / 353 K ≈ 8.2 µm (Wien's law), far into the infrared: the faces are at the same temperature, and emissivity only scales the curve down (silver is only 5 % of the black-body curve). Hotter water moves the peak to shorter wavelengths (9.3 µm at 40 °C, 7.8 µm at 100 °C) and makes the curve much taller: the area under it is the total power εσT⁴ (Stefan–Boltzmann), which grows as T⁴. The dotted curve is what the 20 °C room sends back.", setup() { set({ view: "rad", rsub: "cube", Tw: 80, face: "mblack", speed: 5 }); } },
    { lvl: "adv", title: "Stefan–Boltzmann and distance", q: "Matte black face, 80 °C. Find the detector reading at 5, 10 and 20 cm. Is it an inverse square law?", hint: "About 244, 105 and 32 W/m². Doubling from 10 to 20 cm cuts the reading by 3.3, not 4: the face is not a point when you are close. Further away the view factor tends to s²/(πd²) and the inverse square law holds. The face itself emits ε σ (T⁴ − T_room⁴) = 0.95 × 5.67 × 10⁻⁸ × (353⁴ − 293⁴) ≈ 440 W/m².", setup() { set({ view: "rad", rsub: "cube", Tw: 80, face: "mblack", dist: 0.05, speed: 5 }); } },
    { lvl: "adv", title: "Fourier's law", q: "Lag the copper rod and wait for a steady state. Change the hot-end temperature. How does the heat flow P depend on ΔT? Check P = kAΔT/L.", hint: "P is proportional to ΔT. For copper (k = 400), A = 7.85 × 10⁻⁵ m², L = 0.25 m and ΔT = 80 K, P = 400 × 7.85 × 10⁻⁵ × 80 ÷ 0.25 ≈ 10 W.", setup() { set({ view: "rod", mat: "copper", lagged: true, Th: 100, speed: 30 }); } }
  ],
  batch: [
    { title: "How precise is one pin-drop time?", question: "300 students heat a copper rod and time when the 10 cm wax melts. How much do their times vary?", how: "Copper rod, hot end 100 °C, wax melting point 60 ± 2 °C (real wax is not exact), stopwatch ±1.5 s.", yLabel: "drop time (s)", reps: 300, bins: 20, theory: dropAt(rodHist("copper"), 60), theoryLabel: "model at 60 °C", run: (x, r) => dropAt(rodHist("copper"), 60 + 2 * r.gauss()) + 1.5 * r.gauss(), note: "The spread comes from the wax's melting point and the stopwatch. Time for one rod: report the mean of several, and the standard error says how well you know it." },
    { title: "Which material conducts best?", question: "How long does the wax at 5 cm take to melt for each material?", how: "Hot end 100 °C, far end 20 °C, side losses on. Stopwatch ±1.5 s. 0 copper · 1 aluminium · 2 steel · 3 glass · 4 wood · 5 polystyrene.", xLabel: "material (0 Cu · 1 Al · 2 steel · 3 glass · 4 wood · 5 polystyrene)", yLabel: "drop time (s); 1200 = still not melted after 20 min", xs: [0, 1, 2, 3, 4, 5], reps: 4, yMin: 0, theory: x => { const t = dropAt(rodHist(MKEYS[x]), 60, 2); return isNaN(t) ? 1200 : t; }, theoryLabel: "model", run: (x, r) => { const t = dropAt(rodHist(MKEYS[x]), 60, 2); return isNaN(t) ? 1200 : t + 1.5 * r.gauss(); }, note: "Copper first, then aluminium, then steel (much later). For glass, wood and polystyrene the wax never melts within the 20 minutes of the test, so they are plotted at the 1200 s limit: poor conductors (insulators). The real time for them would be far longer still." },
    { title: "Fourier's law: heat flow against temperature difference", question: "How does the steady heat flow along a lagged copper rod depend on the temperature difference between its ends?", how: "Copper, lagged, L = 0.25 m, r = 5 mm; steady state after 10 min; power meter ±3%.", xLabel: "temperature difference ΔT (K)", yLabel: "heat flow P (W)", xs: [20, 40, 60, 80, 120, 160], reps: 4, yMin: 0, theory: x => MAT.copper.k * ROD_A * x / ROD.L, theoryLabel: "P = kAΔT/L", run: (x, r) => { const q = rodRun("copper", 20 + x, 20, true, 600, 1); return q.flux(50) * (1 + 0.03 * r.gauss()); }, note: "A straight line through the origin: double ΔT, double the power. The slope is kA/L ≈ 0.126 W/K for this rod." },
    { title: "Heater height: does the room warm?", question: "Where should a heater sit? Warm-up of the lower half of the room (below 1.25 m) after 8 minutes, for a heater at different heights.", how: "Heater 50 °C at x = 0.8 m, outside 20 °C, air free to move; thermometer ±0.1 °C; the air starts with tiny random temperature differences.", xLabel: "heater height above the floor (m)", yLabel: "warming of the lower half (°C)", xs: [0.15, 0.6, 1.2, 1.8, 2.35], reps: 4, yMin: 0, theory: x => roomRun(Object.assign({}, BASE, { hOn: true, hy: x }), 480, null).meanBand(0, 1.25) - 20, theoryLabel: "noise-free run", run: (x, r) => roomRun(Object.assign({}, BASE, { hOn: true, hy: x }), 480, r).meanBand(0, 1.25) - 20 + 0.1 * r.gauss(), note: "A heater on the floor warms the lower half most; above head height it does very little, and at the ceiling almost nothing. Warm air rises, so a floor heater stirs the whole room, while a high heater only warms the air above it and leaves the cold air at the bottom undisturbed. (A heater at 1.2 m sits inside the lower half, so it warms that band directly.) The model grid is coarse (32 × 20) so numbers are indicative." },
    { title: "Air conditioner height: does it cool?", question: "Where should an air conditioner sit? Cooling of the whole room (average) after 8 minutes, for the cooler at different heights.", how: "Start with the room at 28 °C and outside 28 °C; cooler surface 8 °C at x = 3.0 m; thermometer ±0.1 °C.", xLabel: "cooler height above the floor (m)", yLabel: "cooling of the whole room (°C)", xs: [0.1, 0.6, 1.2, 1.8, 2.35], reps: 4, yMin: 0, theory: x => 28 - acRun(x, null), theoryLabel: "noise-free run", run: (x, r) => 28 - acRun(x, r) + 0.1 * r.gauss(), note: "A cooler near the ceiling lets cold air sink through the whole room, so the whole room cools. Near the floor the cold air collects at the bottom and the rest of the room is barely cooled." },
    { title: "Convection or conduction only?", question: "Temperature at head height (1.2 m) on the far side of the room (x = 3 m) after 10 minutes, with the air able to move (1) or not (0).", how: "Heater 50 °C on the floor at x = 0.8 m; thermometer ±0.1 °C.", xLabel: "air can move? (0 no · 1 yes)", yLabel: "temperature rise at 1.2 m, x = 3 m (°C)", xs: [0, 1], reps: 6, yMin: 0, theory: x => roomRun(Object.assign({}, BASE, { hOn: true, air: !!x }), 600, null).at(3, 1.2) - 20, theoryLabel: "noise-free run", run: (x, r) => roomRun(Object.assign({}, BASE, { hOn: true, air: !!x }), 600, r).at(3, 1.2) - 20 + 0.1 * r.gauss(), note: "With convection the warm air circulates to the far side of the room and the temperature rises. With conduction alone nothing reaches it (air is a very poor conductor): convection is the key way heat moves in air." },
    { title: "Open the window: how fast does the room cool?", question: "It is 0 °C outside and 20 °C inside. How much does the room cool in 8 minutes with the window shut (0) or open (1)?", how: "No heater; window on the right wall, 1 m tall, centred 1.3 m up; air free to move; thermometer ±0.1 °C.", xLabel: "window (0 shut · 1 open)", yLabel: "average cooling of the room (°C)", xs: [0, 1], reps: 6, yMin: 0, theory: x => 20 - roomRun(Object.assign({}, BASE, { win: true, wOpen: !!x, wSide: "R", wy: 1.3, Tout: 0 }), 480, null).meanBand(0, ROOM.H), theoryLabel: "noise-free run", run: (x, r) => 20 - roomRun(Object.assign({}, BASE, { win: true, wOpen: !!x, wSide: "R", wy: 1.3, Tout: 0 }), 480, r).meanBand(0, ROOM.H) + 0.1 * r.gauss(), note: "Shut, the room loses energy slowly through the walls and the cold glass. Open, cold outside air pours in low down and warm air leaves at the top, so the room cools several times faster and is close to the outside temperature within 8 minutes: a window lets convection carry the energy out." },
    { title: "Radiation: which can cools fastest?", question: "Five cans of water start at 80 °C and cool in a 20 °C room for 10 minutes. How much does each cool?", how: "100 g of water per can, same size; lamp off; air around the cans. Start temperature 80 ± 0.5 °C, thermometer ±0.3 °C. 0 matte black · 1 shiny black · 2 matte white · 3 shiny white · 4 shiny silver.", xLabel: "surface (0 matte black · 1 shiny black · 2 matte white · 3 shiny white · 4 shiny silver)", yLabel: "temperature drop in 10 min (°C)", xs: [0, 1, 2, 3, 4], reps: 5, yMin: 0, theory: x => 80 - canRun(SKEYS[x], { lamp: false, vac: false }, 600, 80), theoryLabel: "model", run: (x, r) => { const T0 = 80 + 0.5 * r.gauss(); return T0 - canRun(SKEYS[x], { lamp: false, vac: false }, 600, T0) + 0.3 * r.gauss(); }, note: "Matte black cools most and shiny silver least: dull, dark surfaces are the best emitters of infrared. The four painted cans are close together because paint of any colour emits infrared well; the polished metal is the odd one out. Every can loses the same energy by convection, which is why even the silver can cools by about 10 °C. Repeat readings matter: the differences between the painted cans are not much bigger than the spread." },
    { title: "Radiation: which can absorbs most sunlight?", question: "Five cans start at 20 °C under a bright lamp (like sunshine, 1000 W/m²). How much does each warm up in 15 minutes?", how: "100 g of water per can; lamp 1000 W/m² ± 3 % (the same for all the cans in one repeat); thermometer ±0.3 °C. 0 matte black · 1 shiny black · 2 matte white · 3 shiny white · 4 shiny silver.", xLabel: "surface (0 matte black · 1 shiny black · 2 matte white · 3 shiny white · 4 shiny silver)", yLabel: "temperature rise in 15 min (°C)", xs: [0, 1, 2, 3, 4], reps: 5, yMin: 0, theory: x => canRun(SKEYS[x], CANBASE, 900, 20) - 20, theoryLabel: "model", run: (x, r, sh) => canRun(SKEYS[x], Object.assign({}, CANBASE, { I: 1000 * (1 + 0.03 * sh.gauss()) }), 900, 20) - 20 + 0.3 * r.gauss(), note: "Black cans absorb most of the light and warm most; white cans reflect most of it, and shiny silver reflects almost all of it. For sunlight, colour matters most. That is why buildings in hot countries are painted white, and why a black car gets hot in the sun." },
    { title: "Radiation: an infrared heater instead of sunlight", question: "The same five cans under a dark infrared heater (1000 W/m², long-wave infrared, no visible light). How much does each warm up in 15 minutes?", how: "As the sunlight experiment, but the heater gives only long-wave infrared. 0 matte black · 1 shiny black · 2 matte white · 3 shiny white · 4 shiny silver.", xLabel: "surface (0 matte black · 1 shiny black · 2 matte white · 3 shiny white · 4 shiny silver)", yLabel: "temperature rise in 15 min (°C)", xs: [0, 1, 2, 3, 4], reps: 5, yMin: 0, theory: x => canRun(SKEYS[x], Object.assign({}, CANBASE, { lampType: "ir" }), 900, 20) - 20, theoryLabel: "model", run: (x, r, sh) => canRun(SKEYS[x], Object.assign({}, CANBASE, { lampType: "ir", I: 1000 * (1 + 0.03 * sh.gauss()) }), 900, 20) - 20 + 0.3 * r.gauss(), note: "Now the white cans warm almost as much as the black ones: white paint absorbs long-wave infrared well, even though it reflects light. Shiny silver still absorbs very little. Compare with the sunlight experiment: the best absorbers of infrared (here, all the paints) are also the best emitters in the cooling experiment. A good absorber is a good emitter." },
    { title: "Leslie cube: which face emits most?", question: "The cube holds water at 80 °C. What does the infrared detector read 10 cm from each face?", how: "Detector on the centre line of the face, 10 cm away; reading ±2 % ± 0.5 W/m². 0 matte black · 1 shiny black · 2 matte white · 3 shiny silver.", xLabel: "face (0 matte black · 1 shiny black · 2 matte white · 3 shiny silver)", yLabel: "detector reading (W/m²)", xs: [0, 1, 2, 3], reps: 5, yMin: 0, theory: x => detReading(FACES[x], 80, 0.10), theoryLabel: "model", run: (x, r) => detReading(FACES[x], 80, 0.10) * (1 + 0.02 * r.gauss()) + 0.5 * r.gauss(), note: "All four faces are at the same temperature, but the matte black face emits most and the shiny silver face hardly anything. Dull, dark surfaces are the best emitters; shiny ones the worst. (The painted faces are close together: in the long-wave infrared, finish matters more than colour.)" },
    { title: "Leslie cube: reading against water temperature", question: "How does the detector reading from the matte black face depend on the water temperature?", how: "Detector 5 cm from the matte black face; room 20 °C; reading ±2 % ± 0.5 W/m²; thermometer ±0.5 °C.", xLabel: "water temperature (°C)", yLabel: "detector reading (W/m²)", xs: [30, 40, 50, 60, 70, 80, 90, 100], reps: 4, yMin: 0, theory: x => detReading("mblack", x, 0.05), theoryLabel: "εσ(T⁴ − T_room⁴) × F", run: (x, r) => detReading("mblack", x + 0.5 * r.gauss(), 0.05) * (1 + 0.02 * r.gauss()) + 0.5 * r.gauss(), note: "The reading rises more and more steeply: the power radiated depends on T⁴ (T in kelvin). The detector measures the difference between what the face sends it and what the 20 °C room would, so the curve starts from zero at 20 °C. A level: plot the reading against (T⁴ − T_room⁴) with T in kelvin to get a straight line." },
    { title: "Leslie cube: reading against distance", question: "How does the detector reading fall off as the detector moves away from the matte black face?", how: "Water at 80 °C; detector on the centre line of the face; reading ±2 % ± 0.5 W/m²; ruler ±2 mm.", xLabel: "distance from the face (cm)", yLabel: "detector reading (W/m²)", xs: [3, 5, 7.5, 10, 15, 20, 30, 40], reps: 4, yMin: 0, theory: x => detReading("mblack", 80, x / 100), theoryLabel: "view factor (exact)", run: (x, r) => detReading("mblack", 80, x / 100 + 0.002 * r.gauss()) * (1 + 0.02 * r.gauss()) + 0.5 * r.gauss(), note: "Close to the face the reading levels off (the face fills the detector's view); far away it follows the inverse square law, reading ∝ 1/d². Doubling from 20 to 40 cm divides the reading by nearly 4; from 5 to 10 cm by only about 2.3." }
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "4PH1 4(b)", text: "Conduction: particles vibrate and pass energy to their neighbours. Metals conduct best because free electrons also carry energy. Insulators (glass, wood, polystyrene, still air) have no free electrons." },
      { lvl: "std", tag: "4PH1 4(b)", text: "Convection happens in fluids (liquids and gases). A warmed region expands, becomes less dense and rises; cooler, denser fluid sinks to replace it. This circulation is a convection current." },
      { lvl: "std", tag: "4PH1 4(b)", text: "Heaters go low in a room (warm air rises); coolers go high (cold air sinks). Put them the other way round and no convection current forms." },
      { lvl: "std", tag: "4PH1 4(b)", text: "Insulation works by trapping still air in small pockets: air is a poor conductor and cannot circulate, so conduction and convection are both stopped." },
      { lvl: "std", tag: "4PH1 4(b)", text: "Thermal radiation is infrared: an electromagnetic wave. All objects emit and absorb it, and the hotter an object, the more it emits. It needs no particles, so it is the only one of the three that crosses a vacuum (it brings us energy from the Sun)." },
      { lvl: "std", tag: "4PH1 4(b)", text: "Matte (dull) black surfaces are the best emitters and the best absorbers of radiation. Light-coloured and shiny surfaces are poor emitters and poor absorbers: they reflect it. Shiny silver is the worst of all. A good absorber is also a good emitter." },
      { lvl: "std", tag: "4PH1 4(b)", text: "Practicals: a Leslie cube (same temperature, different faces, measured with an infrared detector) compares emitters; painted cans under a lamp compare absorbers. Fair test: same mass of water, same can, same starting temperature, same distance from the lamp." },
      { lvl: "std", tag: "4PH1 4(b)", text: "A vacuum flask stops all three: the vacuum stops conduction and convection, and the silvered walls cut radiation (poor emitters, good reflectors)." },
      { lvl: "adv", tag: "Wien's law", text: "A hot object emits a continuous spectrum (black-body curve). Its peak wavelength λ_max = 2.898 × 10⁻³ m K ÷ T: hotter objects peak at shorter wavelengths. Warm water (about 350 K) peaks near 8 µm (infrared); the Sun (5800 K) near 0.5 µm (visible). The area under the curve is the total power per m², σT⁴." },
      { lvl: "adv", tag: "Stefan's law", text: "Power radiated P = εσAT⁴ (T in kelvin, σ = 5.67 × 10⁻⁸ W m⁻² K⁻⁴; ε = 1 for a perfect black body). An object at T in surroundings at T₀ loses a net εσA(T⁴ − T₀⁴)." },
      { lvl: "adv", tag: "Beyond the spec", text: "Emissivity depends on wavelength. White paint reflects sunlight but emits and absorbs long-wave infrared almost as well as black paint; polished metal is poor at both. A good absorber of a wavelength is a good emitter of the same wavelength (Kirchhoff's law)." },
      { lvl: "adv", tag: "Thermal physics", text: "Rate of energy transfer by conduction P = kAΔT/L: proportional to area and temperature difference, inversely proportional to length." },
      { lvl: "adv", tag: "Beyond the spec", text: "Thermal diffusivity α = k/ρc sets how fast a temperature change spreads: the time to reach distance L is about L²/α, so doubling the length quadruples the time." }
    ],
    questions: [
      { lvl: "std", marks: 3, q: "Explain why a radiator is placed near the floor and heats the whole room.", ans: "<ul><li>air next to the radiator is warmed and expands</li><li>so it becomes less dense and rises</li><li>cooler, denser air sinks to take its place, so a convection current circulates and warms the room</li></ul>" },
      { lvl: "std", marks: 2, q: "Why does a metal spoon in hot soup get hot at the handle, but a wooden spoon does not?", ans: "<ul><li>metals have free electrons which carry energy quickly along the spoon (conduction)</li><li>wood has no free electrons, so it is a poor conductor</li></ul>" },
      { lvl: "std", marks: 2, q: "Why should an air conditioner be fitted high on a wall?", ans: "<ul><li>cold air is denser so it sinks</li><li>the cold air falls through the room and sets up a convection current that cools all the air</li></ul>" },
      { lvl: "std", marks: 3, q: "Two identical cans, one matte black and one shiny silver, are filled with the same mass of water at 80 °C. Which cools faster? Explain why, and give two things that must be kept the same.", ans: "<ul><li>the matte black can cools faster</li><li>matte black is a better emitter of infrared radiation than shiny silver</li><li>keep the same: mass (volume) of water, starting temperature, size of can, room temperature (any two)</li></ul>" },
      { lvl: "std", marks: 2, q: "Why are houses in hot countries often painted white?", ans: "<ul><li>white surfaces are poor absorbers of radiation from the Sun: they reflect most of it</li><li>so less energy is absorbed and the house stays cooler</li></ul>" },
      { lvl: "std", marks: 3, q: "Explain how a vacuum flask keeps a hot drink hot.", ans: "<ul><li>the vacuum between the walls has no particles, so no conduction or convection across it</li><li>the silvered walls are poor emitters of infrared and reflect it back towards the drink</li><li>the stopper reduces convection (and evaporation) at the top</li></ul>" },
      { lvl: "adv", marks: 3, q: "A matte black surface (ε = 0.95) of area 0.010 m² is at 80 °C in a room at 20 °C. Calculate the net power it radiates. (σ = 5.67 × 10⁻⁸ W m⁻² K⁻⁴)", ans: "<ul><li>T = 353 K, T₀ = 293 K</li><li>P = εσA(T⁴ − T₀⁴) = 0.95 × 5.67 × 10⁻⁸ × 0.010 × (353⁴ − 293⁴)</li><li>≈ 4.4 W</li></ul>" },
      { lvl: "adv", marks: 3, q: "A Leslie cube holds water at 80 °C. Calculate the wavelength at which a face emits most strongly, and explain why the shiny silver face peaks at the same wavelength as the matte black face. (Wien constant 2.898 × 10⁻³ m K)", ans: "<ul><li>T = 353 K, so λ_max = 2.898 × 10⁻³ ÷ 353 ≈ 8.2 × 10⁻⁶ m (8.2 µm, infrared)</li><li>both faces are at the same temperature, and the peak depends only on temperature</li><li>the silver face's lower emissivity scales its whole curve down (smaller area, less power) without moving the peak</li></ul>" },
      { lvl: "adv", marks: 2, q: "A thermal camera shows a shiny metal kettle full of boiling water as only a little warmer than the room. Explain why.", ans: "<ul><li>the camera assumes the surface is a perfect emitter (ε = 1)</li><li>shiny metal has a very low emissivity: it emits little infrared and mostly reflects the room's radiation, so it looks cold</li></ul>" },
      { lvl: "adv", marks: 3, q: "A lagged copper rod is 0.25 m long with cross-section 7.9 × 10⁻⁵ m². One end is at 100 °C and the other at 20 °C. Find the power transferred. (k = 400 W m⁻¹ K⁻¹)", ans: "<ul><li>P = kAΔT/L</li><li>= 400 × 7.9 × 10⁻⁵ × 80 ÷ 0.25</li><li>≈ 10 W</li></ul>" },
      { lvl: "adv", marks: 3, q: "Why does the energy flow along the lagged rod give a straight-line temperature graph, but not for an unlagged one?", ans: "<ul><li>lagged: the same power must pass every cross-section, so the temperature gradient is constant</li><li>unlagged: some power escapes from the sides, so less passes along and the gradient gets smaller further from the heat (a curve)</li></ul>" }
    ]
  },
  notes: `<h3>The models</h3>
<ul><li><b>The rod</b>: the one-dimensional heat equation, ρc ∂T/∂t = k ∂²T/∂x² − (2h/r)(T − T_air), solved with backward-Euler steps of 0.5 s on 100 points. Length 25 cm, radius 5 mm, h = 10 W m⁻² K⁻¹ for side losses (none when lagged). Wax at each pin melts at 60 °C. Values of k and ρc (W m⁻¹ K⁻¹ and J m⁻³ K⁻¹): copper 400 and 3.45 × 10⁶, aluminium 237 and 2.42 × 10⁶, steel 50 and 3.85 × 10⁶, glass 1.0 and 2.1 × 10⁶, wood 0.15 and 1.0 × 10⁶, polystyrene 0.033 and 0.04 × 10⁶.</li>
<li><b>The room</b>: a cross-section 4 m × 2.5 m (1 m deep), 64 × 40 grid. Temperatures are stored at the centre of each cell and air speeds on the cell faces (a "staggered" grid), so the air flowing in and out of every cell is known exactly. Each step: (1) air touching the heater or air conditioner relaxes toward its surface temperature; (2) the walls leak heat to outside (time constant 50 min); (3) buoyancy: a = g(T − T_mean)/293 K; (4) the temperature and the velocity are carried by the flow; (5) a pressure projection keeps the air incompressible: the pressure is solved exactly every step, so no air is created or destroyed anywhere and it can only circulate; (6) conduction through the air.</li>
<li>Heater 0.5 m × 0.2 m, air conditioner 0.8 m × 0.15 m. The smoke is just tracer dots moving with the air (you choose how many). Because the air cannot be squashed, the dots stay evenly spread through the room while they circulate, as real smoke particles would. They cannot pass through the walls, floor or ceiling, and are replaced by new dots after 4 minutes (they fade out and in).</li>
<li><b>The spectrum</b> (A level graph for the Leslie cube): Planck's law for a black body, M_λ = 2πhc²/λ⁵ ÷ (e^(hc/λkT) − 1), drawn in W m⁻² per µm, multiplied by each face's ε (the faces are treated as "grey": one ε at all long-wave infrared wavelengths). Its peak obeys Wien's law and its area is σT⁴ per m². Real paints and metals have emissivities that vary a little with wavelength.</li>
<li><b>Radiation: the Leslie cube</b>: a 10 cm cube of water held at the temperature you set (a heater keeps it there). Each face sends out ε σ (T⁴ − T_room⁴) per m² more than it receives back from the 20 °C room (T in kelvin). The detector is small and faces the centre of a face; it receives that times the "view factor" F of the square face seen from the detector (F = 1 when touching, F ≈ s²/(πd²) far away). The infrared camera view shows the "apparent temperature" a camera that assumes ε = 1 would read: (ε T⁴ + (1 − ε) T_room⁴)^¼.</li>
<li><b>Radiation: the cans</b>: 100 g of water in a can 5 cm across and 8 cm tall (surface area 0.0145 m², 0.004 m² facing the lamp). Each second: energy absorbed from the lamp a × I × 0.004 m², minus net radiation ε σ A (T⁴ − T_room⁴), minus convection h A (T − T_room) with h = 8 W m⁻² K⁻¹ (zero in a vacuum); divided by m c (c = 4200 J kg⁻¹ K⁻¹). The water is assumed well mixed and the can itself has no heat capacity.</li>
<li>Surfaces (ε for long-wave infrared; fraction of sunlight absorbed): matte black 0.95, 0.95; shiny (gloss) black 0.88, 0.90; matte white 0.85, 0.25; shiny (gloss) white 0.80, 0.20; shiny silver (polished metal) 0.05, 0.10. These are typical real values. The "bright lamp" is like sunshine (visible and near infrared), so a can absorbs the sunlight fraction; the "infrared heater" gives only long-wave infrared, so a can absorbs ε of it (Kirchhoff's law: absorptivity = emissivity at the same wavelength).</li>
<li>The light rays and wavy infrared arrows are only a picture: how many there are shows how strong the flow of energy is. Shiny surfaces reflect rays like a mirror; matte surfaces scatter them in all directions. The wavy arrows show the net infrared emission (more than the room sends back).</li>
<li><b>Window</b> (1 m tall, in the left or right wall): when shut, air touching the glass relaxes toward the outside temperature (rate 0.015 s⁻¹ over the 20 cm next to the glass), so cold glass makes a downdraught; when open, air is pushed through at a speed 1.0 √(g ΔT/T × height), cooler air in low down and warmer air out up high (or the reverse if it is warmer outside), with equal amounts in and out, and the incoming air is at the outside temperature. The room starts at the starting temperature you choose; colours show the difference from it.</li></ul>
<h3>Left out or simplified</h3>
<ul><li>The room is two-dimensional, so the flow does not go sideways. Real room air is turbulent: here a weak drag term (0.15 s⁻¹) and an extra "stirring" diffusivity (1 × 10⁻³ m² s⁻¹) stand in for friction and small eddies. The drag is kept weak so that a rising plume keeps its momentum when it hits the ceiling and spreads along it as a fast "ceiling jet", as it does in a real room. The speeds are about right but not exact.</li>
<li>When "air can move" is off, only conduction through air (α = 2.2 × 10⁻⁵ m² s⁻¹) is used, so the heat barely leaves the heater.</li>
<li>The room view leaves out radiation (it is in its own view); the room has no walls with thermal mass, no wind or sunshine through the window, no moisture. The heater and cooler are fixed-temperature surfaces, not thermostat-controlled.</li>
<li>Radiation: the emissivities are single numbers for each kind of radiation; real ones vary smoothly with wavelength and with the angle you look from. In real classrooms, black and white paint on a Leslie cube often read almost the same, as here; textbooks often exaggerate the difference.</li>
<li>Batch runs of the room use a coarser 32 × 20 grid so they finish quickly; the numbers are indicative, not exact.</li></ul>`
});

// batch helper: cooling a room that starts at 28 °C
function acRun(y, r) {
  const R = makeRoom(32, 20, r); R.T.fill(28); if (r) for (let k = 0; k < R.N; k++) R.T[k] += 0.05 * r.gauss();
  const o = Object.assign({}, BASE, { cOn: true, cy: y, cx: 3.0, Tout: 28 });
  for (let t = 0; t < 480; t += RD) R.step(o, RD);
  return R.meanBand(0, ROOM.H);
}

// ---------------- Controls ----------------
const ctl = {}, grp = {};
let g = ui.group("View");
ctl.view = K.seg(g, { value: "room", options: [["rod", "🔥 Conduction", "A metal rod with wax and ball bearings"], ["room", "🌬 Convection", "A room with a heater and an air conditioner"], ["rad", "☀ Radiation", "A Leslie cube and painted cans"]], on: v => { P.view = v; showGroups(); if (v === "rod") restartRod(); if (v === "rad") restartCans(); } });
ctl.speed = K.slider(g, { label: "Speed", min: 1, max: 60, step: 1, value: 5, fmt: v => v + "×", on: v => P.speed = v });
ui.headerSpeed(ctl.speed);
// The three ways energy moves get their own buttons in the top bar (between the title and Pause), so it is obvious
// which simulation you are in and how to switch.
(() => {
  const top = document.querySelector(".k-top"), bar = document.createElement("div");
  bar.className = "cc-views"; bar.append(ctl.view.el); top.insertBefore(bar, top.querySelector(".k-actions"));
  const st = document.createElement("style");
  st.textContent = `.cc-views{flex:none;display:flex;align-items:center}
.cc-views .k-ctl{margin:0}
.cc-views .k-seg{flex-wrap:nowrap;gap:4px;padding:3px;border:1px solid var(--line);border-radius:10px}
.cc-views .k-seg .k-btn{flex:none;padding:5px 9px;font-size:13.5px;font-weight:600}
.cc-views .k-seg{gap:2px;padding:2px}
.k-top .k-blurb{display:none}
.k-top .k-title h1{font-size:17px}`;
  document.head.append(st);   // (the kit hides the View group itself once it holds only its heading)
})();
grp.room = g = ui.group("Heater (heat source)");
ctl.hOn = K.toggle(g, { label: "Heater on", value: true, on: v => P.hOn = v });
ctl.hT = K.slider(g, { label: "Heater surface", min: 30, max: 80, step: 1, value: 50, unit: "°C", on: v => P.hT = v });
let rr = K.row(g); K.btn(rr, "⬇ on the floor", () => { set({ hOn: true, hx: P.hx, hy: 0.15 }, true); }); K.btn(rr, "⬆ on the ceiling", () => { set({ hOn: true, hx: P.hx, hy: ROOM.H - 0.15 }, true); });
grp.room2 = g = ui.group("Air conditioner (cooling source)");
ctl.cOn = K.toggle(g, { label: "Air conditioner on", value: false, on: v => P.cOn = v });
ctl.cT = K.slider(g, { label: "Cooler surface", min: 0, max: 18, step: 1, value: 8, unit: "°C", on: v => P.cT = v });
rr = K.row(g); K.btn(rr, "⬆ on the ceiling", () => { set({ cOn: true, cx: P.cx, cy: ROOM.H - 0.1 }, true); }); K.btn(rr, "⬇ on the floor", () => { set({ cOn: true, cx: P.cx, cy: 0.1 }, true); });
grp.room3 = g = ui.group("Air and drawing");
ctl.air = K.toggle(g, { label: "Air can move (convection)", value: true, on: v => P.air = v });
ctl.smoke = K.toggle(g, { label: "Show smoke (air movement)", value: true, on: v => P.smoke = v });
ctl.crange = K.seg(g, { label: "Colour range (from the starting temperature)", tip: "“fit to room” stretches the colours over the air in the room now, to show small differences", value: "30", options: [["10", "±10 °C"], ["20", "±20 °C"], ["30", "−15/+30 °C"], ["fit", "fit to room"]], on: v => P.crange = v });
ctl.dots = K.slider(g, { label: "Smoke dots (how many)", min: 100, max: 4000, step: 100, value: 700, on: v => { P.dots = v; setSmoke(v); } });
ctl.tool = K.seg(g, { value: "heat", options: [["heat", "click places: heater"], ["cool", "air conditioner"]], on: v => P.tool = v });
rr = K.row(g); K.btn(rr, "↺ Fresh room", () => restartRoom(), "primary");
grp.room4 = g = ui.group("Room temperature and window");
ctl.T0 = K.slider(g, { label: "Starting room temperature", min: 5, max: 35, step: 1, value: 20, unit: "°C", on: v => { P.T0 = v; restartRoom(); } });
ctl.Tout = K.slider(g, { label: "Outside temperature", min: -10, max: 40, step: 1, value: 20, unit: "°C", on: v => P.Tout = v });
ctl.win = K.toggle(g, { label: "Window in the wall", value: false, on: v => P.win = v });
ctl.wOpen = K.seg(g, { value: "shut", options: [["shut", "shut"], ["open", "open"]], on: v => P.wOpen = v === "open" });
ctl.wSide = K.seg(g, { value: "R", options: [["L", "left wall"], ["R", "right wall"]], on: v => P.wSide = v });
ctl.wy = K.slider(g, { label: "Window height (centre)", min: 0.5, max: 2.0, step: 0.1, value: 1.3, unit: "m", on: v => P.wy = v });
grp.rod = g = ui.group("The rod");
ctl.mat = K.seg(g, { value: "copper", options: MKEYS.map(k => [k, MAT[k].name]), on: v => { P.mat = v; restartRod(); } });
ctl.Th = K.slider(g, { label: "Hot end", min: 60, max: 200, step: 5, value: 100, unit: "°C", on: v => { P.Th = v; restartRod(); } });
ctl.Tc = K.slider(g, { label: "Far end", min: 0, max: 40, step: 1, value: 20, unit: "°C", on: v => { P.Tc = v; restartRod(); } });
ctl.lagged = K.toggle(g, { label: "Lagged (insulated sides)", value: false, on: v => { P.lagged = v; restartRod(); } });
rr = K.row(g); K.btn(rr, "↺ Restart the experiment", () => restartRod(), "primary");
grp.rad = g = ui.group("Radiation experiment");
ctl.rsub = K.seg(g, { value: "cube", options: [["cube", "Leslie cube (emitting)"], ["cans", "Painted cans (absorb and emit)"]], on: v => { P.rsub = v; showGroups(); restartCans(); if (v === "cans" && P.speed < 30) ctl.speed.set(30, true); } });
grp.radCube = g = ui.group("Leslie cube");
ctl.Tw = K.slider(g, { label: "Water in the cube", min: 20, max: 100, step: 1, value: 80, unit: "°C", on: v => P.Tw = v });
ctl.face = K.seg(g, { label: "Detector points at (or click a face)", value: "mblack", options: FACES.map(k => [k, SURF[k].name]), on: v => P.face = v });
ctl.dist = K.slider(g, { label: "Detector distance", min: 0.03, max: 0.20, step: 0.005, value: 0.10, fmt: v => (v * 100).toFixed(1) + " cm", on: v => P.dist = v });
ctl.irCam = K.toggle(g, { label: "Infrared camera view", value: false, on: v => P.irCam = v });
grp.radCans = g = ui.group("Painted cans of water");
ctl.lamp = K.toggle(g, { label: "Lamp on", value: true, on: v => P.lamp = v });
ctl.lampType = K.seg(g, { value: "sun", options: [["sun", "☀ bright lamp (like sunlight)"], ["ir", "infrared heater"]], on: v => P.lampType = v });
ctl.I = K.slider(g, { label: "Radiation reaching the cans", min: 100, max: 1500, step: 50, value: 1000, unit: "W/m²", on: v => P.I = v });
ctl.Tcan0 = K.slider(g, { label: "Water starts at", min: 10, max: 90, step: 1, value: 20, unit: "°C", on: v => { P.Tcan0 = v; restartCans(); } });
ctl.vac = K.toggle(g, { label: "Vacuum around the cans (no convection)", value: false, on: v => P.vac = v });
rr = K.row(g); K.btn(rr, "↺ Restart the cans", () => restartCans(), "primary"); K.btn(rr, "🔥 Hot cans cooling", () => { set({ lamp: false, Tcan0: 80 }, true); restartCans(); });
const read = K.readout(ui.group("Readings"), [["a", ""], ["b", ""], ["c", ""], ["d", ""], ["e", ""]]);
const relabel = names => names.forEach((n, i) => read.el.children[i].firstElementChild.textContent = n);
// which view each control group belongs to
function showGroups() {
  for (const k in grp) {
    const v = k.startsWith("room") ? "room" : k.startsWith("rad") ? "rad" : "rod";
    const show = v === P.view && (k === "radCube" ? P.rsub === "cube" : k === "radCans" ? P.rsub === "cans" : true);
    grp[k].style.display = show ? "" : "none";
  }
}
// the five cans start again at the chosen temperature
function restartCans() {
  cans = { t: 0, T: {}, hist: [] };
  for (const k of SKEYS) cans.T[k] = P.Tcan0;
  cans.hist.push([0, SKEYS.map(k => cans.T[k])]);
  photons = []; waves = [];
}
function restartRoom() {
  room = makeRoom(64, 40, rnd, P.T0); Tprev = null; acc = 0; hist = [[0, P.T0, P.T0, P.T0]];
  smoke = []; setSmoke(P.dots);
}
// add or remove smoke dots to match the chosen number (new dots appear at random places in the room)
function setSmoke(n) {
  while (smoke.length > n) smoke.splice(Math.floor(rnd() * smoke.length), 1);
  while (smoke.length < n) smoke.push({ x: 0.05 + rnd() * (ROOM.W - 0.1), y: 0.05 + rnd() * (ROOM.H - 0.1), a: rnd() * 8 });
}
function restartRod() {
  rod = { T: null, t: 0 }; rodT = 0; rodDrops = ROD.pins.map(() => NaN); rodHistLive = [];
  rod.T = new Float64Array(ROD.N).fill(ROD.Ta); rod.T[0] = P.Th; rod.T[ROD.N - 1] = P.Tc;
}
function set(o, keep) {
  Object.assign(P, keep ? o : Object.assign({}, DEF, o));
  ctl.T0.set(P.T0); ctl.Tout.set(P.Tout); ctl.win.set(P.win); ctl.wOpen.set(P.wOpen ? "open" : "shut"); ctl.wSide.set(P.wSide); ctl.wy.set(P.wy);
  ctl.hOn.set(P.hOn); ctl.hT.set(P.hT); ctl.cOn.set(P.cOn); ctl.cT.set(P.cT); ctl.air.set(P.air); ctl.smoke.set(P.smoke); ctl.dots.set(P.dots); ctl.crange.set(P.crange); ctl.tool.set(P.tool);
  ctl.mat.set(P.mat); ctl.Th.set(P.Th); ctl.Tc.set(P.Tc); ctl.lagged.set(P.lagged); ctl.view.set(P.view); ctl.speed.set(P.speed);
  ctl.rsub.set(P.rsub); ctl.Tw.set(P.Tw); ctl.face.set(P.face); ctl.dist.set(P.dist); ctl.irCam.set(P.irCam);
  ctl.lamp.set(P.lamp); ctl.lampType.set(P.lampType); ctl.I.set(P.I); ctl.Tcan0.set(P.Tcan0); ctl.vac.set(P.vac);
  showGroups();
  if (!keep) { restartRoom(); restartRod(); restartCans(); } else if (P.view === "room") { hist = [[room.t, room.meanBand(0, 0.2), room.meanBand(1.1, 1.4), room.meanBand(ROOM.H - 0.2, ROOM.H)]]; }
}

// ---------------- Simulation ----------------
const DT = 0.1;
function tick(dt) {
  const s = dt * P.speed;
  if (P.view === "room") {
    acc += s; let n = 0;
    // Smoother motion: keep a copy of the temperatures from before each step, so the picture can be drawn part of
    // the way between the last two steps (see drawRoom). The model itself still takes exactly the same steps.
    while (acc >= DT && n < 25) { if (!Tprev || Tprev.length !== room.T.length) Tprev = new Float64Array(room.T.length); Tprev.set(room.T); room.step(P, DT); acc -= DT; n++; }
    if (acc > 2) acc = 0;
    if (!hist.length || room.t - hist[hist.length - 1][0] >= 6) hist.push([room.t, room.meanBand(0, 0.2), room.meanBand(1.1, 1.4), room.meanBand(ROOM.H - 0.2, ROOM.H)]);
    if (hist.length > 400) hist.shift();
    // smoke: dots drift with the air. They cannot pass through the walls, floor or ceiling: they stop at a surface and
    // slide along it with the air. Only an open window lets them out (a new dot comes in through the window instead).
    setSmoke(P.dots);
    let vfast = 0.05; for (let k = 0; k < room.N; k++) vfast = Math.max(vfast, room.speedAt(k));
    const nsub = Math.min(40, Math.ceil(s * vfast / (0.4 * room.dx))), h = s / nsub;
    for (const q of smoke) {
      // midpoint (2nd-order) steps, each short enough to move under half a grid cell: one big straight
      // step would cut the corner of every swirl and fling the dots outward onto the walls
      let px = q.x, py = q.y; const jig = 0.012 * Math.sqrt(s);
      for (let m = 0; m < nsub; m++) {
        const a = room.vel(px, py), b = room.vel(px + 0.5 * h * a[0], py + 0.5 * h * a[1]);
        px = K.clamp(px + h * b[0], 0.015, ROOM.W - 0.015); py = K.clamp(py + h * b[1], 0.015, ROOM.H - 0.015);
      }
      px += jig * rnd.gauss(); py += jig * rnd.gauss();
      q.a += s;
      const throughWindow = P.win && P.wOpen && P.air && (P.wSide === "L" ? px < 0.02 : px > ROOM.W - 0.02) && Math.abs(py - P.wy) < WIN_H / 2;
      if (throughWindow || q.a > LIFE) {
        // a dot that leaves through the window is replaced by one coming in with the outside air: through the
        // lower half of the window if the room is warmer than outside (cold air enters low), the upper half if not
        if (P.win && P.wOpen && P.air && (throughWindow || rnd() < 0.15)) { const low = room.meanBand(0, ROOM.H) >= P.Tout ? -1 : 1; q.x = P.wSide === "L" ? 0.05 : ROOM.W - 0.05; q.y = P.wy + low * rnd() * WIN_H * 0.45; }
        else { q.x = 0.05 + rnd() * (ROOM.W - 0.1); q.y = 0.05 + rnd() * (ROOM.H - 0.1); }
        if (!throughWindow) q.a = 0;   // a dot recycled through the window keeps its age, so it cannot circle the window for ever
        continue;
      }
      q.x = K.clamp(px, 0.015, ROOM.W - 0.015); q.y = K.clamp(py, 0.015, ROOM.H - 0.015);
    }
  } else if (P.view === "rad") {
    tickRad(dt, s);
  } else if (rodT < 1800) {
    // step the rod by re-running to the new time (the rod is tiny, so this is cheap)
    rodT = Math.min(1800, rodT + s);
    const rr = rodRun(P.mat, P.Th, P.Tc, P.lagged, Math.floor(rodT / 0.5) * 0.5);
    rod.T = rr.T; rod.rr = rr; rodDrops = rr.drops;
    if (!rodHistLive.length || rodT - rodHistLive[rodHistLive.length - 1][0] >= 15) rodHistLive.push([rodT, ROD.pins.map(p => rr.T[Math.round(p / rr.dx)])]);
  }
}

// Radiation view. The cans' water temperatures follow the energy balance in canPowers (1 s steps of model time).
// The light rays and infrared waves are only a picture, and move in real time (dt) whatever the speed setting.
let canAcc = 0;
function tickRad(dt, s) {
  if (P.rsub === "cans") {
    canAcc += s; let n = 0;
    while (canAcc >= 1 && n < 200) { for (const k of SKEYS) cans.T[k] += canPowers(k, cans.T[k], P).net / (CAN.m * CAN.c); cans.t += 1; canAcc -= 1; n++; }
    if (canAcc > 5) canAcc = 0;
    if (cans.t - cans.hist[cans.hist.length - 1][0] >= 10) cans.hist.push([cans.t, SKEYS.map(k => cans.T[k])]);
    if (cans.hist.length > 720) cans.hist = cans.hist.filter((_, i) => i % 2 === 0);   // keep the whole run, thinned out
  }
  // move the picture particles
  for (const q of photons) { q.x += q.vx * dt; q.y += q.vy * dt; q.age += dt; }
  for (const q of waves) { q.x += q.vx * dt; q.y += q.vy * dt; q.age += dt; }
  photons = photons.filter(q => q.age < q.life); waves = waves.filter(q => q.age < q.life);
  if (P.rsub === "cube") {
    // waves leave each face in random directions (more of them straight out than at a glancing angle),
    // at a rate proportional to the net power the face radiates
    const M100 = netM(1, 100);
    FACES.forEach((f, i) => {
      const rate = 30 * Math.max(0, netM(SURF[f].eIR, P.Tw)) / M100;
      let nNew = rate * dt; while (nNew > 0) { if (rnd() < Math.min(1, nNew)) { const nx = [0, 1, 0, -1][i], ny = [-1, 0, 1, 0][i], along = (rnd() - 0.5) * CUBE.s, ang = Math.asin(2 * rnd() - 1), sp = 0.06; const dxn = nx * Math.cos(ang) - ny * Math.sin(ang), dyn = ny * Math.cos(ang) + nx * Math.sin(ang); waves.push({ x: nx * CUBE.s / 2 + (nx ? 0 : along), y: ny * CUBE.s / 2 + (ny ? 0 : along), vx: dxn * sp, vy: dyn * sp, age: 0, life: 3.6, f }); } nNew -= 1; }
    });
    detShown += (detReading(P.face, P.Tw, P.dist) - detShown) * Math.min(1, 3 * dt);   // the meter needle settles smoothly
  } else {
    // light rays from the lamp: one stream per can; and infrared waves out of the sides of each warm can
    const M80 = netM(1, 80);
    SKEYS.forEach((k, i) => {
      if (P.lamp) { let nNew = 9 * P.I / 1000 * dt; while (nNew > 0) { if (rnd() < Math.min(1, nNew)) photons.push({ can: i, x: (rnd() - 0.5) * 0.7, y: 0, vx: 0, vy: 1, age: 0, life: 4, hit: false }); nNew -= 1; } }
      const rate = 10 * Math.max(0, netM(SURF[k].eIR, cans.T[k])) / M80;
      let nNew = rate * dt; while (nNew > 0) { if (rnd() < Math.min(1, nNew)) { const side = rnd() < 0.5 ? -1 : 1; waves.push({ can: i, x: side * 0.5, y: 0.15 + 0.8 * rnd(), vx: side * 0.6, vy: (rnd() - 0.5) * 0.2, age: 0, life: 1.4 }); } nNew -= 1; }
    });
    // a ray reaching the top of its can is absorbed (fraction a) or reflected: a shiny can reflects it like a mirror
    // (straight back up, at the mirror angle), a matte can scatters it in a random direction
    for (const q of photons) {
      if (!q.hit && q.y >= 1) {
        q.hit = true; const S = SURF[SKEYS[q.can]], a = P.lampType === "sun" ? S.aSun : S.eIR;
        if (rnd() < a) { q.life = q.age + 0.25; q.absorbed = true; q.vy = 0; }
        else if (rnd() < S.shine) { q.vy = -1; q.vx = 0.25 * Math.sign(q.x || 1); q.life = q.age + 0.7; }
        else { const ang = (rnd() - 0.5) * Math.PI * 0.9; q.vx = Math.sin(ang) * 0.8; q.vy = -Math.cos(ang) * 0.8; q.life = q.age + 0.8; }
      }
    }
  }
}

// ---------------- Drawing ----------------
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
const chA = K.chart(ui.dock, {}), chB = K.chart(ui.dock, {});
const TX = (c, s, x, y, col = "#aab6cc", al = "left", f = "12px") => { c.fillStyle = col; c.font = f + " Segoe UI,sans-serif"; c.textAlign = al; sharp.text(c, s, x, y); };
// colour for a temperature T compared with T0: dark neutral at T0, rising through yellow and orange to red
// (and deep crimson) at T0 + hot, falling through blue to icy pale blue at T0 − cold
const HOT_STOPS = [[0, 30, 38, 60], [0.08, 92, 74, 48], [0.2, 228, 192, 62], [0.38, 247, 146, 44], [0.6, 238, 86, 34], [0.8, 214, 40, 32], [1, 186, 18, 42]];
const COLD_STOPS = [[0, 30, 38, 60], [0.3, 36, 84, 168], [0.65, 64, 150, 236], [1, 196, 232, 255]];
function ramp(stops, f) {
  f = Math.min(1, Math.max(0, f));
  for (let i = 1; i < stops.length; i++) if (f <= stops[i][0]) { const a = stops[i - 1], b = stops[i], u = (f - a[0]) / (b[0] - a[0]); return [0, 1, 2].map(c => Math.round(a[c + 1] + (b[c + 1] - a[c + 1]) * u)); }
  return stops[stops.length - 1].slice(1);
}
function tCol(T, T0 = 20, hot = 30, cold = 15) { const d = T - T0; return d >= 0 ? ramp(HOT_STOPS, hot > 0 ? d / hot : 0) : ramp(COLD_STOPS, cold > 0 ? -d / cold : 0); }
// the colour range chosen for the room: fixed around the starting temperature, or stretched to fit the air
// in the room now (ignoring the hottest and coldest 2 % of cells, so the heater and cooler surfaces do not set it).
// mid = the temperature drawn dark neutral; above it runs to red at mid + hot, below it to pale blue at mid − cold.
function roomRange(R) {
  if (P.crange !== "fit") { const h = +P.crange; return { mid: R.T0, hot: h, cold: h === 30 ? 15 : h }; }
  const a = Array.from(R.T).sort((x, y) => x - y), lo = a[Math.floor(0.02 * a.length)], hi = Math.max(lo + 1, a[Math.ceil(0.98 * a.length) - 1]);
  // keep the starting temperature as the neutral colour if it lies inside the range; if the whole room is warmer
  // (or cooler) than it started, use the whole hot (or cold) ramp across the room's own range
  const mid = R.T0 > lo && R.T0 < hi ? R.T0 : R.T0 <= lo ? lo : hi;
  return { mid, hot: hi - mid, cold: mid - lo };   // one of these may be 0: that side is not used
}
const rimg = document.createElement("canvas");
let geo = { x: 0, y: 0, w: 1, h: 1, s: 1 };
const toX = m => geo.x + m * geo.s, toY = m => geo.y + geo.h - m * geo.s;   // metres → pixels
function drawRoom(c, w, h) {
  const s = Math.min((w - 60) / ROOM.W, (h - 90) / ROOM.H);
  geo = { s, w: ROOM.W * s, h: ROOM.H * s, x: (w - ROOM.W * s) / 2, y: 62 + (h - 90 - ROOM.H * s) / 2 };
  const R = room, cr = roomRange(R); rimg.width = R.nx; rimg.height = R.ny;
  const ic = rimg.getContext("2d"), im = ic.createImageData(R.nx, R.ny);
  // blend the colours between the last two model steps (a = how far through the next step the clock is)
  const a = Math.min(1, acc / DT), TT = Tprev && Tprev.length === R.T.length && P.speed > 0 ? Tprev.map((v, k) => v + (R.T[k] - v) * a) : R.T;
  for (let j = 0; j < R.ny; j++) for (let i = 0; i < R.nx; i++) { const k = i + j * R.nx, col = tCol(TT[k], cr.mid, cr.hot, cr.cold), o = 4 * (i + (R.ny - 1 - j) * R.nx); im.data[o] = col[0]; im.data[o + 1] = col[1]; im.data[o + 2] = col[2]; im.data[o + 3] = 255; }
  ic.putImageData(im, 0, 0);
  c.imageSmoothingEnabled = true; c.drawImage(rimg, geo.x, geo.y, geo.w, geo.h);
  c.strokeStyle = "#cfd8ea"; c.lineWidth = 3; c.strokeRect(geo.x, geo.y, geo.w, geo.h); c.lineWidth = 1;
  // smoke
  if (P.smoke) { const ds = smoke.length > 2000 ? 1.6 : 2.2; c.fillStyle = "rgba(240,246,255,.55)"; for (const q of smoke) { const a = Math.min(1, q.a / 4, (LIFE - q.a) / 20); c.globalAlpha = Math.max(0, a) * 0.8; c.fillRect(toX(q.x) - ds / 2, toY(q.y) - ds / 2, ds, ds); } c.globalAlpha = 1; }
  // heater and air conditioner icons (drag them)
  if (P.hOn) { c.fillStyle = "#ff6b3d"; c.fillRect(toX(P.hx - HSIZE[0] / 2), toY(P.hy + HSIZE[1] / 2), HSIZE[0] * s, HSIZE[1] * s); c.strokeStyle = "#fff"; c.strokeRect(toX(P.hx - HSIZE[0] / 2), toY(P.hy + HSIZE[1] / 2), HSIZE[0] * s, HSIZE[1] * s); TX(c, `heater ${P.hT} °C`, toX(P.hx), toY(P.hy - HSIZE[1] / 2) + (P.hy < 0.6 ? -(HSIZE[1] * s) - 14 : 16), "#ffd1b8", "center", "600 12px"); }
  if (P.cOn) { c.fillStyle = "#3aa0ff"; c.fillRect(toX(P.cx - CSIZE[0] / 2), toY(P.cy + CSIZE[1] / 2), CSIZE[0] * s, CSIZE[1] * s); c.strokeStyle = "#fff"; c.strokeRect(toX(P.cx - CSIZE[0] / 2), toY(P.cy + CSIZE[1] / 2), CSIZE[0] * s, CSIZE[1] * s); TX(c, `air conditioner ${P.cT} °C`, toX(P.cx), toY(P.cy - CSIZE[1] / 2) + (P.cy > ROOM.H - 0.6 ? 18 + CSIZE[1] * s : -(CSIZE[1] * s) - 6), "#d6ebff", "center", "600 12px"); }
  // window (click it to open or shut it)
  if (P.win) {
    const wx = P.wSide === "L" ? geo.x : geo.x + geo.w, y0 = toY(P.wy + WIN_H / 2), y1 = toY(P.wy - WIN_H / 2);
    if (P.wOpen) { c.fillStyle = "rgba(255,255,255,.9)"; c.fillRect(wx - 5, y0 - 3, 10, 6); c.fillRect(wx - 5, y1 - 3, 10, 6); c.strokeStyle = "rgba(255,255,255,.5)"; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(wx, y0); c.lineTo(wx, y1); c.stroke(); c.setLineDash([]); }
    else { c.fillStyle = "rgba(150,210,255,.6)"; c.fillRect(wx - 5, y0, 10, y1 - y0); c.strokeStyle = "#fff"; c.lineWidth = 2; c.strokeRect(wx - 5, y0, 10, y1 - y0); c.lineWidth = 1; }
    TX(c, `window ${P.wOpen ? "OPEN" : "shut"} · outside ${P.Tout} °C`, P.wSide === "L" ? wx + 12 : wx - 12, y0 - 8, "#eef2f8", P.wSide === "L" ? "left" : "right", "600 12px");
  }
  // thermometer scale
  // thermometer scale: bottom = coldest colour, top = hottest
  const lx = geo.x + geo.w + 14, span = cr.hot + cr.cold, nb = 60, lo = cr.mid - cr.cold, fT = v => (v - lo) / span;
  for (let i = 0; i < nb; i++) { const T = lo + (i + 0.5) * span / nb, col = tCol(T, cr.mid, cr.hot, cr.cold); c.fillStyle = `rgb(${col})`; c.fillRect(lx, geo.y + geo.h - (i + 1) * geo.h / nb, 12, geo.h / nb + 1); }
  const lab = v => (Math.abs(v - Math.round(v)) < 0.05 ? Math.round(v) : v.toFixed(1));
  TX(c, `${lab(cr.mid + cr.hot)} °C`, lx + 16, geo.y + 10, "#cfd8ea"); TX(c, `${lab(lo)}`, lx + 16, geo.y + geo.h, "#cfd8ea");
  const f0 = fT(R.T0); if (f0 > 0.06 && f0 < 0.94) TX(c, `${lab(R.T0)} start`, lx + 16, geo.y + geo.h * (1 - f0) + 4, "#cfd8ea");
  TX(c, `${(room.t / 60).toFixed(1)} min · start ${R.T0} °C · ${P.air ? "convection ON: air can move" : "conduction only: air cannot move"} · click to place a ${P.tool === "heat" ? "heater" : "cooler"}, drag to move`, 20, 28, "#eef2f8", "left", "600 14px");
}
function drawRod(c, w, h) {
  const rr = rod.rr || rodRun(P.mat, P.Th, P.Tc, P.lagged, 0.5), m = MAT[P.mat];
  const x0 = 100, x1 = w - 100, y = h * 0.45, th = 34, sx = (x1 - x0) / ROD.L;
  // flame at the hot end, ice at the far end
  c.fillStyle = "#ff7b2d"; c.beginPath(); c.moveTo(x0 - 70, y + 40); c.quadraticCurveTo(x0 - 50, y - 20, x0 - 30, y + 10); c.quadraticCurveTo(x0 - 15, y - 25, x0 - 5, y + 40); c.fill(); TX(c, `${P.Th} °C`, x0 - 38, y + 70, "#ffb089", "center", "600 12px");
  c.fillStyle = "#9ad4ff"; c.fillRect(x1 + 6, y - 26, 38, 52); TX(c, `${P.Tc} °C`, x1 + 25, y + 70, "#bfe3ff", "center", "600 12px");
  // the rod, coloured by local temperature (hot end up to 200 °C)
  for (let i = 0; i < ROD.N - 1; i++) { const T = rr.T[i], col = tCol(T, 20, Math.max(80, P.Th - 20), 20); c.fillStyle = `rgb(${col})`; c.fillRect(x0 + i * (x1 - x0) / (ROD.N - 1), y - th / 2, (x1 - x0) / (ROD.N - 1) + 1, th); }
  c.strokeStyle = m.col; c.lineWidth = 3; c.strokeRect(x0, y - th / 2, x1 - x0, th); c.lineWidth = 1;
  if (P.lagged) { c.strokeStyle = "#e8d080"; c.lineWidth = 8; c.strokeRect(x0 - 3, y - th / 2 - 8, x1 - x0 + 6, th + 16); c.lineWidth = 1; }
  TX(c, `${m.name}${P.lagged ? " (lagged)" : ""} · ${(rodT / 60).toFixed(1)} min · k = ${m.k} W m⁻¹ K⁻¹`, 20, 28, "#eef2f8", "left", "600 14px");
  // ball bearings stuck with wax
  ROD.pins.forEach((p, i) => {
    const px = x0 + p * sx, T = rr.T[Math.round(p / rr.dx)], dropped = !isNaN(rodDrops[i]);
    c.fillStyle = "#6a7388"; c.fillRect(px - 1, y + th / 2, 2, 10);
    c.fillStyle = "#d4a24a"; c.fillRect(px - 6, y + th / 2 + 8, 12, 6);   // wax
    const by = dropped ? y + th / 2 + 190 : y + th / 2 + 26; c.fillStyle = dropped ? "#9aa3b2" : "#cfd4de"; c.beginPath(); c.arc(px, by, 9, 0, 7); c.fill();
    TX(c, `${(p * 100).toFixed(0)} cm`, px, y - th / 2 - 22, "#cfd8ea", "center", "11px");
    TX(c, `${T.toFixed(0)} °C`, px, y - th / 2 - 8, "#ffd166", "center", "600 11.5px");
    TX(c, dropped ? `fell at ${rodDrops[i].toFixed(0)} s` : T >= ROD.melt ? "wax melting" : "wax solid", px, y + th / 2 + 52, dropped ? "#7ee787" : "#8793ad", "center", "11px");
  });
  TX(c, "wax melts at 60 °C and drops the ball", w / 2, h - 18, "#8793ad", "center", "12px");
}
// a short wavy line (an infrared wave) from (x, y) in direction (dx, dy), length L pixels
function squiggle(c, x, y, dx, dy, L, phase) {
  const n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n;
  c.beginPath();
  for (let t = 0; t <= L; t += 2) { const a = 3 * Math.sin(t * 0.55 + phase); const px = x + ux * t - uy * a, py = y + uy * t + ux * a; t ? c.lineTo(px, py) : c.moveTo(px, py); }
  c.stroke();
  c.beginPath(); c.moveTo(x + ux * (L + 4), y + uy * (L + 4)); c.lineTo(x + ux * L - uy * 3.5, y + uy * L + ux * 3.5); c.lineTo(x + ux * L + uy * 3.5, y + uy * L - ux * 3.5); c.closePath(); c.fill();
}
// paint a rectangle with a surface's finish: matte = flat; shiny = a bright reflected streak (strongest for metal)
function paintSurf(c, k, x, y, w, h, vertical, colOverride) {
  const S = SURF[k];
  if (colOverride) { c.fillStyle = colOverride; c.fillRect(x, y, w, h); return; }
  if (k === "silver") {
    const g = vertical ? c.createLinearGradient(x, 0, x + w, 0) : c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, "#7d8592"); g.addColorStop(0.28, "#f4f7fb"); g.addColorStop(0.42, "#aeb6c2"); g.addColorStop(0.75, "#dfe4ea"); g.addColorStop(1, "#6f7783");
    c.fillStyle = g;
  } else c.fillStyle = S.paint;
  c.fillRect(x, y, w, h);
  if (S.shine > 0 && k !== "silver") {
    // a glossy highlight: a soft white streak
    const g = vertical ? c.createLinearGradient(x, 0, x + w, 0) : c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.22, "rgba(255,255,255,0)"); g.addColorStop(0.3, `rgba(255,255,255,${k === "gblack" ? 0.55 : 0.9})`); g.addColorStop(0.4, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g; c.fillRect(x, y, w, h);
  }
  if (S.shine === 0) { c.fillStyle = k === "mblack" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.05)"; for (let i = 0; i < 18; i++) c.fillRect(x + ((i * 37) % 97) / 97 * w, y + ((i * 53) % 89) / 89 * h, 2, 2); }   // dull, slightly rough look
}
let cubeGeo = null;
function drawCube(c, w, h) {
  const top = 50, avail = Math.min(w * 0.62, h - top - 30);
  const sc = (avail / 2 - 10) / (CUBE.s / 2 + 0.20 + 0.035);   // pixels per metre
  const cx = w * 0.36, cy = top + (h - top - 20) / 2, half = CUBE.s / 2 * sc, tw = Math.max(9, 0.012 * sc);   // faces drawn a little thicker than real so you can see them
  cubeGeo = { cx, cy, half, sc };
  // waves (behind the cube)
  c.lineWidth = 1.6;
  for (const q of waves) { const a = Math.min(1, q.age / 0.3, (q.life - q.age) / 0.6); c.globalAlpha = Math.max(0, a) * 0.85; c.strokeStyle = c.fillStyle = "#ff5a6e"; squiggle(c, cx + q.x * sc, cy + q.y * sc, q.vx, q.vy, 16, q.age * 12); }
  c.globalAlpha = 1; c.lineWidth = 1;
  // water
  const wc = tCol(P.Tw, 20, 80, 15); c.fillStyle = `rgb(${wc})`; c.fillRect(cx - half, cy - half, 2 * half, 2 * half);
  TX(c, "Leslie cube, seen from above", cx, cy + half + tw + 44, "#8793ad", "center", "12px");
  TX(c, "hot water", cx, cy - 6, "#fff", "center", "600 13px"); TX(c, `${P.Tw} °C`, cx, cy + 14, "#fff", "center", "700 15px");
  // the four faces (seen from above): top, right, bottom, left
  const rects = [[cx - half, cy - half - tw, 2 * half, tw, false], [cx + half, cy - half, tw, 2 * half, true], [cx - half, cy + half, 2 * half, tw, false], [cx - half - tw, cy - half, tw, 2 * half, true]];
  FACES.forEach((f, i) => {
    const [x, y, ww, hh, vert] = rects[i], at = appT(SURF[f].eIR, P.Tw);
    paintSurf(c, f, x, y, ww, hh, !vert, P.irCam ? `rgb(${tCol(at, 20, 80, 15)})` : null);
    if (f === P.face) { c.strokeStyle = "#ffd166"; c.lineWidth = 2; c.strokeRect(x - 2, y - 2, ww + 4, hh + 4); c.lineWidth = 1; }
    // name tag at the corner of the face (out of the way of the detector, which sits on the centre line)
    const lab = P.irCam ? `${SURF[f].name}: camera says ${at.toFixed(0)} °C` : `${SURF[f].name}  ε = ${SURF[f].eIR}`;
    const pos = [[cx + half + tw + 8, cy - half - tw - 8, "left"], [cx + half + tw + 8, cy + half + 18, "left"], [cx - half - tw - 8, cy + half + tw + 18, "right"], [cx - half - tw - 8, cy - half - 10, "right"]][i];
    TX(c, lab, pos[0], pos[1], f === P.face ? "#ffd166" : "#cfd8ea", pos[2], "600 12px");
  });
  c.strokeStyle = "#556"; c.strokeRect(cx - half - tw, cy - half - tw, 2 * (half + tw), 2 * (half + tw));
  // the infrared detector (a thermopile in a cone), on the centre line of the chosen face
  const i = FACES.indexOf(P.face), nx = [0, 1, 0, -1][i], ny = [-1, 0, 1, 0][i], dd = (CUBE.s / 2 + P.dist) * sc + tw;
  const dx = cx + nx * dd, dy = cy + ny * dd;
  c.save(); c.translate(dx, dy); c.rotate(Math.atan2(ny, nx));
  c.fillStyle = "#39445e"; c.beginPath(); c.moveTo(0, -12); c.lineTo(14, -7); c.lineTo(14, 7); c.lineTo(0, 12); c.closePath(); c.fill();
  c.fillStyle = "#1c2233"; c.fillRect(14, -9, 26, 18); c.fillStyle = "#222"; c.fillRect(0, -10, 3, 20);
  c.restore();
  c.strokeStyle = "rgba(255,209,102,.35)"; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(dx, dy); c.lineTo(cx + nx * (half + tw), cy + ny * (half + tw)); c.stroke(); c.setLineDash([]);
  // the meter
  const mx = w * 0.72, my = top + 40, mw = Math.min(250, w - mx - 20), mh = 130;
  c.fillStyle = "#151c2e"; c.fillRect(mx, my, mw, mh); c.strokeStyle = "#3a4a6b"; c.strokeRect(mx, my, mw, mh);
  TX(c, "infrared detector", mx + 12, my + 22, "#aab6cc", "left", "600 12px");
  TX(c, `${detShown.toFixed(1)} W/m²`, mx + 12, my + 58, "#ffd166", "left", "700 26px");
  TX(c, `facing ${SURF[P.face].name.toLowerCase()} · ${(P.dist * 100).toFixed(1)} cm`, mx + 12, my + 84, "#cfd8ea", "left", "12px");
  const full = detReading("mblack", 100, 0.03), f = Math.max(0, Math.min(1, detShown / full));
  c.fillStyle = "#2a3550"; c.fillRect(mx + 12, my + 100, mw - 24, 12); c.fillStyle = "#ff5a6e"; c.fillRect(mx + 12, my + 100, (mw - 24) * f, 12);
  TX(c, "Click a face to point the detector at it. Every face is at the same temperature.", 20, 28, "#eef2f8", "left", "600 14px");
  if (P.irCam) TX(c, "Infrared camera view: colours show the temperature a thermal camera would read (it assumes ε = 1)", 20, h - 14, "#8793ad", "left", "12px");
  else TX(c, "Wavy arrows: infrared radiation. More arrows = more power emitted.", 20, h - 14, "#8793ad", "left", "12px");
}
let canGeo = null;
function drawCans(c, w, h) {
  const n = SKEYS.length, gap = w / (n + 0.4), cw = Math.min(70, gap * 0.42), ch = cw * 1.6;
  const lampY = 70, topY = Math.max(lampY + 120, h * 0.5 - ch / 2), x0 = w / 2 - gap * (n - 1) / 2;
  canGeo = { gap, cw, ch, lampY, topY, x0 };
  const drop = topY - lampY - 14;
  // the lamp: a long panel, so every can gets the same radiation
  const lampCol = P.lampType === "sun" ? "#ffe27a" : "#ff6a4a";
  c.fillStyle = P.lamp ? lampCol : "#3a4256"; c.fillRect(x0 - gap * 0.5, lampY - 10, gap * n, 12);
  if (P.lamp) { c.globalAlpha = 0.18; c.fillStyle = lampCol; c.fillRect(x0 - gap * 0.5, lampY + 2, gap * n, 10); c.globalAlpha = 1; }
  TX(c, P.lamp ? (P.lampType === "sun" ? `bright lamp (like sunlight) · ${P.I} W/m²` : `infrared heater · ${P.I} W/m²`) : "lamp off", w / 2, lampY - 18, P.lamp ? lampCol : "#8793ad", "center", "600 12px");
  // light rays
  for (const q of photons) {
    const X = x0 + q.can * gap + q.x * cw, Y = lampY + 4 + q.y * drop, a = Math.min(1, q.age / 0.2, (q.life - q.age) / 0.4);
    c.globalAlpha = Math.max(0, a); c.strokeStyle = c.fillStyle = lampCol;
    if (q.absorbed) { c.beginPath(); c.arc(X, Y, 4 * (1 - (q.life - q.age) / 0.25) + 1, 0, 7); c.fill(); }
    else if (P.lampType === "sun") { c.lineWidth = 2; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - q.vx * 14, Y - q.vy * 14); c.stroke(); c.lineWidth = 1; }
    else { c.lineWidth = 1.5; squiggle(c, X - q.vx * 14, Y - q.vy * 14, q.vx, q.vy, 12, q.age * 14); c.lineWidth = 1; }
  }
  c.globalAlpha = 1;
  // infrared waves from the cans
  c.lineWidth = 1.5;
  for (const q of waves) { const X = x0 + q.can * gap + q.x * cw, Y = topY + q.y * ch, a = Math.min(1, q.age / 0.2, (q.life - q.age) / 0.5); c.globalAlpha = Math.max(0, a) * 0.85; c.strokeStyle = c.fillStyle = "#ff5a6e"; squiggle(c, X, Y, q.vx, q.vy, 12, q.age * 14); }
  c.globalAlpha = 1; c.lineWidth = 1;
  if (P.vac) { c.strokeStyle = "rgba(150,180,255,.35)"; c.setLineDash([6, 5]); c.strokeRect(x0 - gap * 0.5, topY - 40, gap * n, ch + 70); c.setLineDash([]); TX(c, "vacuum: no air, so no convection", x0 - gap * 0.5 + 8, topY + ch + 24, "#9fb6ff", "left", "12px"); }
  SKEYS.forEach((k, i) => {
    const X = x0 + i * gap, T = cans.T[k];
    // the can
    paintSurf(c, k, X - cw / 2, topY, cw, ch, true);
    c.strokeStyle = "rgba(255,255,255,.25)"; c.strokeRect(X - cw / 2, topY, cw, ch);
    // thermometer standing in the water
    const th = 70, ty = topY - 8, f = Math.max(0, Math.min(1, (T - 0) / 100));
    c.fillStyle = "#e8eef8"; c.fillRect(X - 3, ty - th, 6, th + 16); c.fillStyle = "#e5484d"; c.fillRect(X - 1.5, ty + 16 - (th + 10) * f - 6, 3, (th + 10) * f + 6);
    TX(c, `${T.toFixed(1)} °C`, X, topY + ch + 22, "#ffd166", "center", "700 14px");
    TX(c, SURF[k].name, X, topY + ch + 42, "#eef2f8", "center", "600 12px");
    c.fillStyle = SURF[k].cc; c.fillRect(X - 14, topY + ch + 50, 28, 3);   // colour key for the graphs
  });
  TX(c, `${(cans.t / 60).toFixed(1)} min · room ${RTA} °C · ${P.lamp ? "the lamp shines on every can equally" : "the cans cool down"}`, 20, 28, "#eef2f8", "left", "600 14px");
  TX(c, P.lamp ? "Rays that reach a can are absorbed (flash) or reflected: mirror-like off shiny cans, scattered off matte ones." : "Wavy arrows: infrared radiation given out (more than the room sends back).", 20, h - 14, "#8793ad", "left", "12px");
}
function drawRad(c, w, h) { (P.rsub === "cube" ? drawCube : drawCans)(c, w, h); }
function draw() { const c = cv.ctx, w = cv.w, h = cv.h; c.fillStyle = "#0b1020"; c.fillRect(0, 0, w, h); (P.view === "room" ? drawRoom : P.view === "rad" ? drawRad : drawRod)(c, w, h); }

// ---------------- Place and drag the heater and air conditioner ----------------
let dragging = null;
const inRoom = p => p.x >= geo.x - 12 && p.x <= geo.x + geo.w + 12 && p.y >= geo.y && p.y <= geo.y + geo.h;
const toM = p => ({ x: K.clamp((p.x - geo.x) / geo.s, 0.1, ROOM.W - 0.1), y: K.clamp((geo.y + geo.h - p.y) / geo.s, 0.08, ROOM.H - 0.08) });
function moveSource(kind, m) {
  if (kind === "heat") { P.hx = m.x; P.hy = Math.min(Math.max(m.y, HSIZE[1] / 2 + 0.02), ROOM.H - HSIZE[1] / 2 - 0.02); P.hOn = true; ctl.hOn.set(true); }
  else { P.cx = m.x; P.cy = Math.min(Math.max(m.y, CSIZE[1] / 2 + 0.02), ROOM.H - CSIZE[1] / 2 - 0.02); P.cOn = true; ctl.cOn.set(true); }
}
K.pointer(cv.el, {
  down(p) {
    if (P.view === "rad" && P.rsub === "cube" && cubeGeo) {   // click near a face of the Leslie cube to aim the detector at it
      const { cx, cy, half } = cubeGeo, dx = p.x - cx, dy = p.y - cy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < half * 2.2) { const i = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0); P.face = FACES[i]; ctl.face.set(P.face); }
      return;
    }
    if (P.view !== "room" || !inRoom(p)) return;
    if (P.win && Math.abs(p.x - (P.wSide === "L" ? geo.x : geo.x + geo.w)) < 16 && p.y >= toY(P.wy + WIN_H / 2) && p.y <= toY(P.wy - WIN_H / 2)) { P.wOpen = !P.wOpen; ctl.wOpen.set(P.wOpen ? "open" : "shut"); return; }   // click the window to open or shut it
    const m = toM(p), dh = P.hOn ? Math.hypot(p.x - toX(P.hx), p.y - toY(P.hy)) : 1e9, dc = P.cOn ? Math.hypot(p.x - toX(P.cx), p.y - toY(P.cy)) : 1e9;
    dragging = Math.min(dh, dc) < 50 ? (dh < dc ? "heat" : "cool") : P.tool;   // grab the nearest source, else place the chosen one here
    moveSource(dragging, m);
  },
  drag(p) { if (dragging && P.view === "room") moveSource(dragging, toM(p)); },
  up() { if (dragging) { hist = [[room.t, room.meanBand(0, 0.2), room.meanBand(1.1, 1.4), room.meanBand(ROOM.H - 0.2, ROOM.H)]]; } dragging = null; }
});

// ---------------- Charts and readings ----------------
function charts() {
  if (P.view === "rad") return chartsRad();
  if (P.view === "room") {
    const prof = []; for (let j = 0; j < room.ny; j++) prof.push([room.rowMean(j), (j + 0.5) * room.dy]);
    chA.opts.title = "Temperature at each height (average across the room)"; chA.opts.xLabel = "temperature (°C)"; chA.opts.yLabel = "height (m)";
    chA.draw([{ pts: [[room.T0, 0], [room.T0, ROOM.H]], color: "#3a4a6b", dash: [4, 3], label: `start ${room.T0} °C` }, { pts: prof, color: "#ff8a70", label: "now" }], { yMin: 0, yMax: ROOM.H });
    chB.opts.title = "Temperature against time"; chB.opts.xLabel = "time (s)"; chB.opts.yLabel = "°C";
    chB.draw([{ pts: hist.map(q => [q[0], q[3]]), color: "#ff8a70", label: "ceiling layer" }, { pts: hist.map(q => [q[0], q[2]]), color: "#ffd166", label: "head height" }, { pts: hist.map(q => [q[0], q[1]]), color: "#6ab0ff", label: "floor layer" }]);
    let vmax = 0; for (let k = 0; k < room.N; k++) vmax = Math.max(vmax, room.speedAt(k));
    relabel(["ceiling layer", "head height (1.1–1.4 m)", "floor layer", "ceiling − floor", "fastest air"]);
    const cl = room.meanBand(ROOM.H - 0.2, ROOM.H), hd = room.meanBand(1.1, 1.4), fl = room.meanBand(0, 0.2);
    read.set("a", cl.toFixed(1) + " °C"); read.set("b", hd.toFixed(1) + " °C"); read.set("c", fl.toFixed(1) + " °C"); read.set("d", (cl - fl).toFixed(1) + " K"); read.set("e", P.air ? vmax.toFixed(2) + " m/s" : "none (no convection)");
    ui.hud(P.air ? "Warm air rises, cool air sinks: a convection current" : "Air is a poor conductor: heat hardly spreads");
  } else {
    const rr = rod.rr || rodRun(P.mat, P.Th, P.Tc, P.lagged, 0.5), m = MAT[P.mat];
    const prof = []; for (let i = 0; i < ROD.N; i += 2) prof.push([i * rr.dx * 100, rr.T[i]]);
    chA.opts.title = "Temperature along the rod"; chA.opts.xLabel = "distance from the hot end (cm)"; chA.opts.yLabel = "°C";
    const ser = [{ pts: prof, color: "#ff8a70", label: "now" }, { pts: [[0, ROD.melt], [25, ROD.melt]], color: "#d4a24a", dash: [4, 3], label: "wax melts 60 °C" }];
    if (P.lagged && ui.level === "adv") ser.push({ pts: [[0, P.Th], [25, P.Tc]], color: "#7ee787", dash: [5, 3], label: "straight line (steady)" });
    chA.draw(ser, { xMin: 0, xMax: 25, yMin: 0 });
    if (ui.level === "adv") {
      chB.opts.title = "Heat flow along the rod against time"; chB.opts.xLabel = "time (s)"; chB.opts.yLabel = "P (W)";
      const steady = m.k * ROD_A * (P.Th - P.Tc) / ROD.L;
      chB.draw([{ pts: [[0, steady], [1800, steady]], color: "#7ee787", dash: [5, 3], label: "kAΔT/L" }, { pts: [[rodT, rr.flux(50)]], type: "dots", r: 5, color: "#fff", label: "midpoint now" }], { xMin: 0, xMax: 1800, yMin: 0 });
    } else {
      chB.opts.title = "Pin temperatures against time"; chB.opts.xLabel = "time (s)"; chB.opts.yLabel = "°C";
      const cols = ["#ff8a70", "#ffd166", "#7ee787", "#6ab0ff"];
      chB.draw(ROD.pins.map((p, i) => ({ pts: rodHistLive.map(q => [q[0], q[1][i]]), color: cols[i], label: `${(p * 100).toFixed(0)} cm` })).concat([{ pts: [[0, ROD.melt], [1800, ROD.melt]], color: "#d4a24a", dash: [4, 3], label: "melts" }]), { xMin: 0, xMax: 1800, yMin: 0 });
    }
    const mid = rr.flux(50), nd = rodDrops.filter(d => !isNaN(d)).length;
    relabel(["time", "pins dropped", "heat flow (midpoint)", "kAΔT/L (steady, lagged)", "thermal diffusivity k/ρc"]);
    read.set("a", (rodT / 60).toFixed(1) + " min"); read.set("b", nd + " of 4"); read.set("c", mid.toFixed(2) + " W"); read.set("d", (m.k * ROD_A * (P.Th - P.Tc) / ROD.L).toFixed(2) + " W"); read.set("e", (m.k / m.rc).toExponential(1) + " m²/s");
    ui.hud(m.k > 20 ? "Metals conduct best: free electrons carry the energy" : "Insulators: very poor conductors");
  }
}
function chartsRad() {
  if (P.rsub === "cube") {
    chA.opts.title = "Reading per face"; chA.opts.xLabel = "face (0 matte black · 1 shiny black · 2 matte white · 3 shiny silver)"; chA.opts.yLabel = "W/m²";
    chA.draw(FACES.map((f, i) => ({ type: "bars", w: 0.7, pts: [[i, detReading(f, P.Tw, P.dist)]], color: SURF[f].cc, label: SURF[f].name })), { xMin: -0.5, xMax: 3.5, yMin: 0 });
    if (ui.level === "adv") {
      // A level: the spectrum (Planck / Stefan–Boltzmann) of each face: intensity against wavelength
      chB.opts.title = `Spectrum, ${P.Tw} °C`; chB.opts.xLabel = "wavelength λ (µm)"; chB.opts.yLabel = "intensity (W m⁻² µm⁻¹)";
      const lams = Array.from({ length: 120 }, (_, j) => 1 + j * 49 / 119), bb = lams.map(l => planck(l, P.Tw)), peak = wienUm(P.Tw), top = planck(peak, P.Tw);
      const ser = [{ pts: lams.map((l, j) => [l, bb[j]]), color: "#8793ad", dash: [5, 4], label: "black body" }]
        .concat(FACES.map(f => ({ pts: lams.map((l, j) => [l, SURF[f].eIR * bb[j]]), color: SURF[f].cc })))   // faces: same colours as the bar chart
        .concat([{ pts: lams.map(l => [l, planck(l, RTA)]), color: "#4a5a7a", dash: [2, 3], label: "room" }, { pts: [[peak, 0], [peak, top]], color: "#ffd166", dash: [3, 3], label: `peak ${peak.toFixed(1)} µm` }]);
      chB.draw(ser, { xMin: 0, xMax: 50, yMin: 0 });
    } else {
      chB.opts.title = "Reading vs water temp."; chB.opts.xLabel = "water temperature (°C)"; chB.opts.yLabel = "W/m²";
      const ser = FACES.map(f => ({ pts: Array.from({ length: 17 }, (_, j) => { const T = 20 + 5 * j; return [T, detReading(f, T, P.dist)]; }), color: SURF[f].cc, label: SURF[f].name }));
      ser.push({ pts: [[P.Tw, detReading(P.face, P.Tw, P.dist)]], type: "dots", r: 5, color: "#ffd166", label: "now" });
      chB.draw(ser, { xMin: 20, xMax: 100, yMin: 0 });
    }
    const S = SURF[P.face];
    relabel(["detector faces", "detector reading", "face emits (net)", "emissivity ε", "thermal camera reads"]);
    read.set("a", S.name); read.set("b", detReading(P.face, P.Tw, P.dist).toFixed(1) + " W/m²"); read.set("c", netM(S.eIR, P.Tw).toFixed(0) + " W/m²"); read.set("d", S.eIR.toFixed(2)); read.set("e", appT(S.eIR, P.Tw).toFixed(1) + " °C");
    ui.hud(S.eIR > 0.9 ? "Matte black: the best emitter" : S.eIR < 0.2 ? "Shiny silver: a very poor emitter" : "Same temperature, different surface, different emission");
  } else {
    chA.opts.title = "Water temp. vs time"; chA.opts.xLabel = "time (min)"; chA.opts.yLabel = "°C";
    chA.draw(SKEYS.map((k, i) => ({ pts: cans.hist.map(q => [q[0] / 60, q[1][i]]), color: SURF[k].cc, label: SURF[k].name })));
    chB.opts.title = "Power now: + in, − out"; chB.opts.xLabel = "can (0 matte black · 1 shiny black · 2 matte white · 3 shiny white · 4 shiny silver)"; chB.opts.yLabel = "power (W)";
    const pw = SKEYS.map(k => canPowers(k, cans.T[k], P));
    chB.draw([
      { type: "bars", w: 0.24, pts: pw.map((q, i) => [i - 0.26, q.absorbed]), color: "#ffd166", label: "absorbed from lamp" },
      { type: "bars", w: 0.24, pts: pw.map((q, i) => [i, -q.rad]), color: "#ff5a6e", label: "radiated (net)" },
      { type: "bars", w: 0.24, pts: pw.map((q, i) => [i + 0.26, -q.conv]), color: "#6ab0ff", label: "convection" }
    ], { xMin: -0.5, xMax: 4.5 });
    const Tb = cans.T.mblack, Ts = cans.T.silver;
    relabel(["time", "matte black", "shiny silver", "black − silver", "change since start (black / silver)"]);
    read.set("a", (cans.t / 60).toFixed(1) + " min"); read.set("b", Tb.toFixed(1) + " °C"); read.set("c", Ts.toFixed(1) + " °C"); read.set("d", (Tb - Ts).toFixed(1) + " K"); read.set("e", `${(Tb - P.Tcan0 >= 0 ? "+" : "") + (Tb - P.Tcan0).toFixed(1)} / ${(Ts - P.Tcan0 >= 0 ? "+" : "") + (Ts - P.Tcan0).toFixed(1)} K`);
    ui.hud(P.lamp ? (P.lampType === "sun" ? "Dark surfaces absorb light; white and shiny ones reflect it" : "Infrared heater: paint of any colour absorbs; shiny metal reflects") : "Good absorbers are good emitters: matte black cools fastest");
  }
}
let frame = 0;
ui.run(dt => { if (dt > 0) tick(dt); }, () => { draw(); if (frame++ % 6 === 0) charts(); });
ui.onLevel = () => { };
set({});
ui.tip("Click the room to place a heater, or drag it. Try it on the floor, then the ceiling.", 6000);
