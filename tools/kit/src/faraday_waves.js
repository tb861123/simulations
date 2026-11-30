/* =====================================================================
   FARADAY WAVES
   Put a tray of liquid on a loudspeaker or shaker and move it up and
   down at frequency f. Gently, nothing happens: the surface rides up and
   down with the tray and stays flat. Shake a little harder and, suddenly,
   the flat surface breaks into a lattice of standing waves: stripes,
   squares or hexagons. Michael Faraday saw this in 1831 and noticed
   something odd: the waves go up and down at HALF the frequency of the
   shaking.

   Why? In the tray's frame, shaking makes gravity itself go up and down:
          g(t) = g (1 − Γ cos 2πft),     Γ = A(2πf)² / g
   (A is the tray's amplitude; Γ is its peak acceleration in g's). A
   surface wave is pulled flat by gravity and by surface tension, so it is
   a spring whose stiffness is being pumped up and down. Like a child on a
   swing pumping twice per swing, this pumps energy in fastest when the
   wave swings at half the pumping frequency: PARAMETRIC RESONANCE.
   Waves with that frequency (f/2) grow if the pumping beats the damping.

   Which wavelength? The one whose natural frequency is f/2, from the
   dispersion relation of waves on a liquid layer of depth h:
          ω² = (g k + σ k³ / ρ) tanh(k h)       (ω = 2π × f/2,  k = 2π/λ)
   g k is gravity's pull, σk³/ρ is surface tension's (σ = surface
   tension, ρ = density). Higher f means shorter waves.

   How the model works:
     • the surface height is split into Fourier modes (a 128 × 128 grid of
       wave vectors over a 10 cm square). Each mode's growth rate comes
       from the exact damped Mathieu equation for that wavelength:
          ä + 2γ ȧ + (g(t) k + σk³/ρ) tanh(kh) a = 0
       solved over one shaking period (Floquet theory). γ is the damping:
       viscosity in the bulk (2νk²), at the bottom, and (for everyday,
       slightly greasy water) in the surface film.
     • once waves are big, nonlinear terms stop them growing and decide the
       pattern. These terms are NOT derived from the equations of fluid
       flow: they are the simplest ones that give the patterns seen in
       real experiments (stripes in sticky liquids, squares in runny ones,
       hexagons with a two-frequency drive). See "The model".
   ===================================================================== */
"use strict";
const L_BOX = 0.10;            // the square we look at (m): 10 cm, repeating across its edges
const NG = 128;                // grid points along each side (a power of two, for the FFT)
const G_EARTH = 9.81;
// liquids: kinematic viscosity ν (m²/s), surface tension σ (N/m), density ρ (kg/m³), refractive index, colour, whether its surface carries a film
const LIQ = {
  water: { name: "Water", nu: 1.0e-6, sigma: 0.072, rho: 1000, n: 1.333, tint: [0.80, 0.93, 1.0], film: true },
  ethanol: { name: "Ethanol", nu: 1.5e-6, sigma: 0.022, rho: 789, n: 1.361, tint: [0.92, 0.96, 1.0], film: false },
  oil10: { name: "Silicone oil (10 cSt)", nu: 1.0e-5, sigma: 0.020, rho: 935, n: 1.399, tint: [1.0, 0.96, 0.80], film: false },
  oil100: { name: "Silicone oil (100 cSt)", nu: 1.0e-4, sigma: 0.021, rho: 965, n: 1.403, tint: [1.0, 0.92, 0.70], film: false }
};
const PLANETS = { earth: ["Earth", 9.81], moon: ["Moon", 1.62], mars: ["Mars", 3.71], jupiter: ["Jupiter", 24.8] };

// ---------------- Waves on a liquid layer ----------------
// ω² for wavenumber k (rad/m) with gravity gg (m/s²)
const omega2 = (k, p, gg = p.g) => (gg * k + p.sigma / p.rho * k * k * k) * Math.tanh(k * p.h);
// damping rate γ (per second) of a wave of wavenumber k: viscosity in the bulk, the boundary layer at the bottom, and a surface film (Lamb; Miles)
function damping(k, p) {
  const w = Math.sqrt(omega2(k, p)), bl = k * Math.sqrt(p.nu * w / 2);
  return 2 * p.nu * k * k + bl / Math.sinh(Math.min(40, 2 * k * p.h)) + (p.film ? bl / 2 : 0);
}
// the wavenumber whose natural angular frequency is w (solves the dispersion relation by halving)
function kFromOmega(w, p) { let lo = 0.1, hi = 1e5; for (let i = 0; i < 80; i++) { const m = Math.sqrt(lo * hi); if (omega2(m, p) < w * w) lo = m; else hi = m; } return Math.sqrt(lo * hi); }
const lambdaTheory = p => 2 * Math.PI / kFromOmega(Math.PI * p.f, p);   // wavelength (m) of waves at f/2
/* Floquet growth rate (per second) of a wave of wavenumber k: solve the damped Mathieu equation over one shaking period for two starting
   conditions, then the growth per period is the biggest eigenvalue μ of the result (the "monodromy matrix"). μ < 0 means the wave
   swings at f/2 (subharmonic); μ > 0 at f (harmonic). */
function floquet(k, p) {
  const Om = 2 * Math.PI * p.f, T = 2 * Math.PI / Om, gam = damping(k, p), w0 = Math.sqrt(omega2(k, p));
  if (w0 > 2.6 * Om || p.G === 0) return { lam: -gam, sub: true };   // far from resonance (or no shaking): it just dies away
  const th = Math.tanh(k * p.h), cap = p.sigma / p.rho * k * k * k, n = Math.min(1200, Math.max(80, Math.ceil(w0 / Om * 60))), dt = T / n;
  const acc = (t, a, v) => -2 * gam * v - (p.g * (1 - p.G * Math.cos(Om * t)) * k + cap) * th * a;
  const sol = [[1, 0], [0, 1]];
  for (const s of sol) { let a = s[0], v = s[1], t = 0;
    for (let i = 0; i < n; i++) {   // fourth-order Runge–Kutta
      const k1a = v, k1v = acc(t, a, v), k2a = v + 0.5 * dt * k1v, k2v = acc(t + dt / 2, a + 0.5 * dt * k1a, v + 0.5 * dt * k1v);
      const k3a = v + 0.5 * dt * k2v, k3v = acc(t + dt / 2, a + 0.5 * dt * k2a, v + 0.5 * dt * k2v), k4a = v + dt * k3v, k4v = acc(t + dt, a + dt * k3a, v + dt * k3v);
      a += dt / 6 * (k1a + 2 * k2a + 2 * k3a + k4a); v += dt / 6 * (k1v + 2 * k2v + 2 * k3v + k4v); t += dt; }
    s[0] = a; s[1] = v; }
  const tr = sol[0][0] + sol[1][1], det = sol[0][0] * sol[1][1] - sol[1][0] * sol[0][1], disc = tr * tr - 4 * det;
  if (disc < 0) return { lam: Math.log(Math.sqrt(Math.abs(det))) / T, sub: true, complex: true };
  const m1 = (tr + Math.sqrt(disc)) / 2, m2 = (tr - Math.sqrt(disc)) / 2, m = Math.abs(m1) > Math.abs(m2) ? m1 : m2;
  return { lam: Math.log(Math.abs(m)) / T, sub: m < 0 };
}
// growth rate against wavenumber, tabulated so every mode can look its rate up quickly: 240 points over the whole range, and 400 more
// across the resonance (0.6–1.6 × the resonant k), where the growth band can be very narrow
function growthTable(p, kMax) { const k0 = kFromOmega(Math.PI * p.f, p), set = [];
  for (let i = 0; i < 240; i++) set.push(kMax * (i + 0.5) / 240); for (let i = 0; i <= 400; i++) set.push(k0 * (0.6 + i / 400));
  const ks = Float64Array.from(set.filter(k => k < kMax).sort((x, y) => x - y)), n = ks.length, lam = new Float64Array(n), sub = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const r = floquet(ks[i], p); lam[i] = r.lam; sub[i] = r.sub ? 1 : 0; } return { ks, lam, sub, kMax, n }; }
function lookup(tab, k) { const ks = tab.ks; if (k <= ks[0]) return tab.lam[0]; if (k >= ks[tab.n - 1]) return tab.lam[tab.n - 1];
  let lo = 0, hi = tab.n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ks[m] > k) hi = m; else lo = m; }
  const f = (k - ks[lo]) / (ks[hi] - ks[lo]); return tab.lam[lo] * (1 - f) + tab.lam[hi] * f; }
// small-damping estimate of the threshold (Landau & Lifshitz): the drive must beat the damping, Γc ≈ (4γ/ω) × (total stiffness ÷ gravity's share)
function thresholdApprox(p) { const w = Math.PI * p.f, k = kFromOmega(w, p); return 4 * damping(k, p) / w * (p.g * k + p.sigma / p.rho * k ** 3) / (p.g * k); }
// the threshold Γ for the allowed wavelengths of the 10 cm box, by halving: the smallest Γ at which some mode grows
function thresholdModel(p0, Lx = L_BOX, Ly = Lx) { const k0 = kFromOmega(Math.PI * p0.f, p0), ks = [];
  for (let nx = 0; nx <= 64; nx++) for (let ny = 0; ny <= 64; ny++) { const k = 2 * Math.PI * Math.hypot(nx / Lx, ny / Ly); if (k > 0.75 * k0 && k < 1.3 * k0) ks.push(k); }
  const uniq = [...new Set(ks.map(k => k.toFixed(3)))].map(Number);
  const grows = G => { const p = Object.assign({}, p0, { G }); return uniq.some(k => floquet(k, p).lam > 0); };
  let lo = 0, hi = 12; if (!grows(hi)) return NaN; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (grows(m)) hi = m; else lo = m; } return (lo + hi) / 2; }

// ---------------- Fast Fourier transform (radix 2, in place) ----------------
function makeFFT(n) {
  const cs = new Float64Array(n / 2), sn = new Float64Array(n / 2), rev = new Uint32Array(n), bits = Math.round(Math.log2(n));
  for (let i = 0; i < n / 2; i++) { cs[i] = Math.cos(2 * Math.PI * i / n); sn[i] = Math.sin(2 * Math.PI * i / n); }
  for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; }
  const f1 = (re, im, inv) => {
    for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let size = 2; size <= n; size <<= 1) { const half = size >> 1, step = n / size;
      for (let i = 0; i < n; i += size) for (let j = i, k = 0; j < i + half; j++, k += step) {
        const l = j + half, c = cs[k], s = inv ? sn[k] : -sn[k], tr = re[l] * c - im[l] * s, ti = re[l] * s + im[l] * c;
        re[l] = re[j] - tr; im[l] = im[j] - ti; re[j] += tr; im[j] += ti; } } };
  const cr = new Float64Array(n), ci = new Float64Array(n);
  // 2D transform: every row, then every column. The inverse divides by n² so that inverse(forward(x)) = x.
  return function fft2(re, im, inv) {
    for (let y = 0; y < n; y++) f1(re.subarray(y * n, y * n + n), im.subarray(y * n, y * n + n), inv);
    for (let x = 0; x < n; x++) { for (let y = 0; y < n; y++) { cr[y] = re[y * n + x]; ci[y] = im[y * n + x]; } f1(cr, ci, inv); for (let y = 0; y < n; y++) { re[y * n + x] = cr[y]; im[y * n + x] = ci[y]; } }
    if (inv) { const s = 1 / (n * n); for (let i = 0; i < n * n; i++) { re[i] *= s; im[i] *= s; } }
  };
}

/* ---------------- The surface model ----------------
   u(x, y) is the height (mm) of the standing wave at the top of its swing; the surface itself is u cos(πft).
   Each step: every Fourier mode grows or decays at its own Floquet rate (exactly), and the nonlinear terms
      N(u) = − c(1 − q) u³ + c q ∇·(|∇u|² ∇u) / kc⁴ − c₅ u⁵ + α u²
   are added. With q small, stripes win; with q large (above ¾), squares win; α > 0 (two-frequency drive) favours hexagons. */
function Model(N = NG, L = L_BOX, fixedBox = false) {
  const n2 = N * N, fft2 = makeFFT(N), m = this;
  m.N = N;
  const kx = new Float64Array(n2), ky = new Float64Array(n2), kk = new Float64Array(n2), neg = new Uint32Array(n2), keep = new Uint8Array(n2);
  // the box: Lx by Ly (m). Wave vectors (per mm) are whole numbers of waves across it.
  const setBox = (Lx, Ly) => { m.Lx = Lx; m.Ly = Ly;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = i < N / 2 ? i : i - N, b = j < N / 2 ? j : j - N, id = j * N + i;
      kx[id] = 2 * Math.PI * a / (Lx * 1000); ky[id] = 2 * Math.PI * b / (Ly * 1000); kk[id] = Math.hypot(kx[id], ky[id]);
      neg[id] = ((N - j) % N) * N + (N - i) % N; keep[id] = Math.abs(a) < N / 3 && Math.abs(b) < N / 3 ? 1 : 0; } };   // the top third is removed (de-aliasing)
  setBox(L, L);
  const ur = new Float64Array(n2), ui = new Float64Array(n2), ar = new Float64Array(n2), ai = new Float64Array(n2), br = new Float64Array(n2), bi = new Float64Array(n2), LAM = new Float64Array(n2);
  m.u = new Float64Array(n2); m.t = 0; m.kx = kx; m.ky = ky; m.kk = kk; m.keep = keep; m.ur = ur; m.ui = ui;
  m.setParams = (p, r) => {
    m.p = p;
    /* Size the box (about 10 cm) to hold a whole number n of resonant waves, so the pattern is not squeezed. With the two-frequency
       drive, hexagons need three waves at 60°: (n, 0) and (−n/2, ±b) waves across the box fit exactly when Ly = Lx × 2b/(n√3). */
    const lr = 2 * Math.PI / kFromOmega(Math.PI * p.f, p); let n = Math.max(3, Math.round(L / lr)), Lx = L, Ly = L;
    if (!fixedBox) { if (p.two) { n = Math.max(4, 2 * Math.round(L / lr / 2)); const b = Math.round(n * Math.sqrt(3) / 2); Lx = n * lr; Ly = Lx * 2 * b / (n * Math.sqrt(3)); } else { Lx = Ly = n * lr; } }
    if (Lx !== m.Lx || Ly !== m.Ly) setBox(Lx, Ly);
    m.tab = growthTable(p, Math.PI * N / Math.min(Lx, Ly) * Math.SQRT2 * 1.01);
    let lmax = -Infinity, kc = 1; for (let id = 1; id < n2; id++) if (keep[id]) { const l = lookup(m.tab, kk[id] * 1000); if (l > lmax) { lmax = l; kc = kk[id]; } }
    if (lmax < 0) kc = kFromOmega(Math.PI * p.f, p) / 1000;   // nothing grows: use the resonant wavelength for the scales below
    m.lmax = lmax; m.kc = kc;
    const w0 = Math.PI * p.f, d = damping(kc * 1000, p) / w0;
    m.q = p.two ? 0.35 : 1 / (1 + (d / 0.05) ** 4);   // weak damping (γ/ω small) → squares, strong → stripes, as in Kudrolli & Gollub's experiments
    m.c = 0.45 * w0 * kc * kc; m.c5 = m.c * kc * kc * 0.5; m.alpha = p.two ? 6 * Math.sqrt(m.c * Math.max(lmax, 0.3)) : 0;
    m.dt = Math.min(0.05, 0.4 / Math.max(1, lmax));
    // waves much longer than the resonant ones (sloshing of the whole tray) are damped strongly, as a real tray's walls and meniscus do
    const kr = kFromOmega(w0, p) / 1000; m.kr = kr;
    for (let id = 0; id < n2; id++) LAM[id] = keep[id] && id ? (kk[id] < 0.55 * kr ? Math.min(-15, lookup(m.tab, kk[id] * 1000)) : lookup(m.tab, kk[id] * 1000)) : -50;
    m.r = r || m.r;
  };
  m.flatten = () => { ur.fill(0); ui.fill(0); m.u.fill(0); m.t = 0; };
  // one time step (exponential time differencing: exact for the linear part)
  m.step = () => {
    const c = m.c, q = m.q, kc4 = m.kc ** 4, al = m.alpha, c5 = m.c5, r = m.r, u = m.u, eta = 2e-3 / Math.sqrt(m.dt), dt = m.dt; let g2 = 0, u2 = 0;
    for (let id = 0; id < n2; id++) { ar[id] = ur[id]; ai[id] = ui[id]; br[id] = -kx[id] * ui[id] - ky[id] * ur[id]; bi[id] = kx[id] * ur[id] - ky[id] * ui[id]; }   // û, and (i kx û) + i (i ky û)
    fft2(ar, ai, true); fft2(br, bi, true);   // u, and ux + i uy
    for (let id = 0; id < n2; id++) { const v = ar[id], gx = br[id], gy = bi[id], G = c * q / kc4 * (gx * gx + gy * gy); u[id] = v; if (gx * gx + gy * gy > g2) g2 = gx * gx + gy * gy; if (v * v > u2) u2 = v * v;
      ar[id] = -c * (1 - q) * v * v * v - c5 * v * v * v * v * v + al * v * v + eta * r.gauss(); ai[id] = 0; br[id] = G * gx; bi[id] = G * gy; }
    fft2(ar, ai, false); fft2(br, bi, false);
    // the gradient term acts like diffusion, which is stiff for short waves: move a matching diffusion D₀∇²u into the exactly-solved linear part, and add it back explicitly
    // (likewise S₀ for the cubic, quintic and quadratic terms, which are stiff where the waves are tall)
    const D0 = 4.5 * c * q / kc4 * g2 + 1e-9, S0 = 3 * c * (1 - q) * u2 + 5 * c5 * u2 * u2 + 2 * Math.abs(al) * Math.sqrt(u2);
    for (let id = 0; id < n2; id++) { if (!keep[id]) { ur[id] = ui[id] = 0; continue; }
      const mm = neg[id], fxr = (br[id] + br[mm]) / 2, fxi = (bi[id] - bi[mm]) / 2, fyr = (bi[id] + bi[mm]) / 2, fyi = -(br[id] - br[mm]) / 2;   // split the packed transform of Fx + iFy
      const k2 = kk[id] * kk[id], l = LAM[id] - D0 * k2 - S0, e = Math.exp(l * dt), ph = Math.abs(l) < 1e-9 ? dt : (e - 1) / l;
      const r0 = ur[id], i0 = ui[id], nr = ar[id] - kx[id] * fxi - ky[id] * fyi + (D0 * k2 + S0) * r0, ni = ai[id] + kx[id] * fxr + ky[id] * fyr + (D0 * k2 + S0) * i0;   // N̂ = n̂₁ + i k·F̂ (+ the diffusion added back)
      ur[id] = e * r0 + ph * nr; ui[id] = e * i0 + ph * ni; }
    // the surface height is real, so û(−k) must equal û(k)*; rounding errors break this slowly, and the broken part would grow unchecked
    for (let id = 1; id < n2; id++) { const j = neg[id]; if (j <= id) continue; const xr = (ur[id] + ur[j]) / 2, xi = (ui[id] - ui[j]) / 2; ur[id] = xr; ui[id] = xi; ur[j] = xr; ui[j] = -xi; }
    ui[0] = 0;
    m.t += m.dt;
  };
  m.rms = () => { let s = 0; for (let i = 0; i < n2; i++) s += m.u[i] * m.u[i]; return Math.sqrt(s / n2); };
  m.maxAbs = () => { let s = 0; for (let i = 0; i < n2; i++) s = Math.max(s, Math.abs(m.u[i])); return s; };
  // the fields the picture needs: u, ∂u/∂x, ∂u/∂y (for the slope and reflections) and the curvatures (for the light focused on the floor)
  const t1 = new Float32Array(n2 * 4), t2 = new Float32Array(n2 * 4), cr = new Float64Array(n2), ci = new Float64Array(n2);
  m.fields = () => {
    for (let id = 0; id < n2; id++) { const a = kx[id], b = ky[id]; ar[id] = ur[id] + a * b * ui[id]; ai[id] = ui[id] - a * b * ur[id];   // u + i uxy
      br[id] = -a * ui[id] - b * ur[id]; bi[id] = a * ur[id] - b * ui[id];                                                           // ux + i uy
      cr[id] = -a * a * ur[id] + b * b * ui[id]; ci[id] = -a * a * ui[id] - b * b * ur[id]; }                                          // uxx + i uyy
    fft2(ar, ai, true); fft2(br, bi, true); fft2(cr, ci, true);
    for (let id = 0; id < n2; id++) { t1[4 * id] = ar[id]; t1[4 * id + 1] = br[id]; t1[4 * id + 2] = bi[id]; t2[4 * id] = cr[id]; t2[4 * id + 1] = ci[id]; t2[4 * id + 2] = ai[id]; }
    return [t1, t2];
  };
  // what is the pattern? The strongest Fourier mode gives the wavelength; how many directions share the top modes gives the shape
  m.analyse = () => {
    let best = 0, bid = 0; for (let id = 1; id < n2; id++) if (keep[id] && kk[id] > 0.6 * m.kr && kk[id] < 1.6 * m.kr) { const pw = ur[id] * ur[id] + ui[id] * ui[id]; if (pw > best) { best = pw; bid = id; } }
    const rms = m.rms(); if (!best || rms < 0.02) return { wl: NaN, type: rms < 0.02 ? "flat" : "–", rms };
    // group the strong modes near the ring by direction (mod 180°)
    const k0 = kk[bid], groups = [], gap = (x, y) => { const d = Math.abs(x - y); return Math.min(d, 180 - d); };
    for (let id = 1; id < n2; id++) { if (!keep[id]) continue; const pw = ur[id] * ur[id] + ui[id] * ui[id]; if (pw < 0.3 * best || Math.abs(kk[id] - k0) > 0.15 * k0) continue;
      let a = Math.atan2(ky[id], kx[id]) * 180 / Math.PI; a = ((a % 180) + 180) % 180; let g = groups.find(q => gap(q.a, a) < 12); if (!g) { g = { a, pw: 0, ids: [] }; groups.push(g); } g.pw += pw; g.ids.push(id); }
    groups.sort((x, y) => y.pw - x.pw); const dirs = groups.map(q => q.a);
    // do two sets of waves overlap everywhere (squares, hexagons) or sit in separate patches (domains of stripes)?
    // Make each set's wave field, square it, smooth it, and compare: overlap = mean(e₁e₂) / (mean e₁ × mean e₂), about 1 if they overlap, near 0 if not
    const overlap = (g1, g2) => { ar.fill(0); ai.fill(0);
      const put = (g, im) => { for (const id of g.ids) for (const j of [id, neg[id]]) { if (im) { ar[j] -= ui[j]; ai[j] += ur[j]; } else { ar[j] += ur[j]; ai[j] += ui[j]; } } };
      put(g1, false); put(g2, true); fft2(ar, ai, true);
      for (let i = 0; i < n2; i++) { ar[i] = ar[i] * ar[i]; ai[i] = ai[i] * ai[i]; } fft2(ar, ai, false);
      for (let i = 0; i < n2; i++) if (kk[i] > k0 / 3) { ar[i] = 0; ai[i] = 0; } fft2(ar, ai, true);
      let s1 = 0, s2 = 0, s12 = 0; for (let i = 0; i < n2; i++) { s1 += ar[i]; s2 += ai[i]; s12 += ar[i] * ai[i]; } return s12 * n2 / (s1 * s2 || 1); };
    let type = "stripes";
    if (groups.length >= 2) { const o12 = overlap(groups[0], groups[1]), ang = gap(dirs[0], dirs[1]);
      if (o12 < 0.6) type = "patches of stripes";
      else if (groups.length >= 3 && m.alpha > 0 && overlap(groups[0], groups[2]) > 0.6 && gap(dirs[0], dirs[2]) > 40 && gap(dirs[1], dirs[2]) > 40) type = "hexagons";
      else type = ang > 75 ? "squares" : "rhombs"; }
    return { wl: 2 * Math.PI / k0, type, rms, dirs };   // wavelength in mm
  };
}
// the wavelength (mm) that wins from random ripples in the linear stage (no nonlinear terms needed): each mode grows as e^(λt) for 3 s
function winningWavelength(p, r, N = NG) { const tab = growthTable(p, Math.PI * N / L_BOX * Math.SQRT2 * 1.01), dk = 2 * Math.PI / L_BOX, kr = kFromOmega(Math.PI * p.f, p); let best = -Infinity, wl = NaN;   // looks near the resonance, as the Fourier spectrum's ring does
  for (let a = -N / 3; a < N / 3; a++) for (let b = 0; b < N / 3; b++) { if (!a && !b) continue; const k = dk * Math.hypot(a, b); if (k < 0.6 * kr || k > 1.6 * kr) continue; const l = lookup(tab, k), z = Math.hypot(r.gauss(), r.gauss()), s = Math.log(z + 1e-12) + l * 3; if (s > best) { best = s; wl = 2 * Math.PI / k * 1000; } }
  return wl; }
// run the full model from small ripples and return the final r.m.s. height (mm)
function finalHeight(p, r, secs = 25, N = 64) { const m = new Model(N, L_BOX); m.setParams(p, r); while (m.t < secs) m.step(); return m.rms(); }
const baseParams = (o = {}) => Object.assign({ nu: LIQ.water.nu, sigma: LIQ.water.sigma, rho: LIQ.water.rho, film: true, h: 0.005, f: 50, G: 0, g: G_EARTH, two: false }, o);
const liquidParams = (key, film) => ({ nu: LIQ[key].nu, sigma: LIQ[key].sigma, rho: LIQ[key].rho, film: key === "water" ? film : false });

if (typeof module !== "undefined") module.exports = { omega2, damping, kFromOmega, lambdaTheory, floquet, growthTable, lookup, thresholdApprox, thresholdModel, makeFFT, Model, winningWavelength, finalHeight, baseParams, liquidParams, LIQ };
else page();

function page() {
// ---------------- State ----------------
let liq = "water", film = true, depth = 5, freq = 50, Gam = 0.2, planet = "earth", two = false, motion = "strobe", exag = 4, view3d = true, showFFT = true, tool = "look";
const R = K.rng((Math.random() * 1e9) | 0), model = new Model(NG, L_BOX);
let dirty = true, thr = NaN, thrKey = "", hist = [], phase = 0, simAcc = 0, info = { wl: NaN, type: "flat", rms: 0 }, measures = [];
const cam = { yaw: -2.2, pitch: 0.82, dist: 1.45 };
const params = () => Object.assign(baseParams(), liquidParams(liq, film), { h: depth / 1000, f: freq, G: Gam, g: PLANETS[planet][1], two });

const ui = K.app({
  title: "Faraday Waves", subject: "Physics",
  blurb: "Shake a tray of liquid and watch its surface break into stripes, squares and hexagons",
  reset: () => setUp({ liq: "water", film: true, depth: 5, f: 50, G: 0.2, planet: "earth", two: false }),
  levels: { std: "Standard (GCSE)", adv: "Advanced (A level)", specs: { std: "GCSE / iGCSE Physics, waves: frequency, wavelength, amplitude and speed, v = fλ, transverse waves, waves on water, vibrations and resonance.", adv: "A level Physics: stationary waves, resonance and damping, forced oscillations, and (beyond the spec) parametric resonance and the dispersion of waves on a liquid surface." } },
  missions: [
    { title: "Shake it harder", q: "The tray is shaking at 50 Hz with a peak acceleration of 0.2 g. Slowly raise the shaking strength Γ. At what value does the surface suddenly form a pattern? Compare with the threshold readout.", hint: "Below about 0.37 g nothing happens: any ripple dies away faster than the shaking can feed it. Just above the threshold a pattern of standing waves grows from tiny random ripples and settles at a steady height. The tray only moves about 0.04 mm at this point (A = Γg/(2πf)²): a tiny movement, but enough.", setup() { setUp({ liq: "water", film: true, depth: 5, f: 50, G: 0.2 }); } },
    { title: "Half the frequency", q: "Choose Slow motion. Watch the tray (the marker at the bottom left) and one bright crest. How many times does the tray go up and down while the surface goes up and down once?", hint: "Twice. The waves vibrate at f/2: 25 Hz when the tray shakes at 50 Hz. This is parametric resonance, like pumping a swing: you stand up and squat twice in every swing. Faraday noticed this in 1831. In Strobe mode the lamp flashes once per wave cycle, so the surface looks frozen.", setup() { setUp({ liq: "water", film: true, depth: 5, f: 50, G: 0.6, grow: 20 }); setMotion("slow"); } },
    { title: "Measure the wavelength", q: "Choose the top view and 📏 Ruler. Measure across as many wavelengths as you can and divide. Then work out the wave speed with v = fλ. Which frequency must you use?", hint: "At 50 Hz in water about 10 mm. Measuring across ten wavelengths and dividing by ten cuts the uncertainty tenfold. The waves vibrate at 25 Hz (f/2), so v = 25 × 0.010 ≈ 0.25 m/s. Using 50 Hz would give double the true speed. For a square pattern, measure along a row, not across the diagonal (which is √2 times longer per square).", setup() { setUp({ liq: "water", film: true, depth: 5, f: 50, G: 0.6 }); setView(false); setTool("ruler"); } },
    { title: "Higher frequency, shorter waves", q: "Measure the wavelength at 30, 60 and 120 Hz. Plot λ against frequency. Is λ inversely proportional to f, as it would be if the speed were fixed?", hint: "No. Water waves of this size are 'dispersive': their speed depends on their wavelength. At 30 Hz λ ≈ 15 mm, at 120 Hz about 5 mm. Short ripples are pulled flat mostly by surface tension (ω² ≈ σk³/ρ, so λ ∝ f^(−2/3)); long waves by gravity (ω² ≈ gk, so λ ∝ f^(−2)). The batch run 'Wavelength and frequency' plots it against the dispersion relation.", setup() { setUp({ liq: "water", film: true, depth: 5, f: 30, G: 0.6 }); } },
    { title: "Squares or stripes?", q: "Compare water (at 0.6 g) with silicone oil 10 cSt (at 1.4 g), both at 50 Hz. What pattern does each make? Which needs harder shaking, and why?", hint: "Runny water makes squares; the oil, ten times more viscous, makes stripes (parallel rolls, often in patches pointing different ways). The oil needs shaking about three times harder (threshold about 1.15 g against 0.37 g), because viscosity damps its waves strongly: energy is lost to friction inside the liquid. Which pattern forms depends on how the waves interact once they are big, and in experiments that depends on the damping. The 100 cSt oil needs shaking harder still: try it at 20 Hz.", setup() { setUp({ liq: "oil10", film: false, depth: 5, f: 50, G: 1.4 }); } },
    { title: "Hexagons", q: "Turn on the two-frequency drive. What pattern appears now? Look at the Fourier spectrum: how many pairs of bright spots are there?", hint: "Hexagons: three sets of waves at 60° to each other, so three pairs of spots in the spectrum (stripes have one pair, squares two at 90°). Adding a second shaking frequency lets three waves feed each other in a triangle, which favours hexagons. Hexagonal Faraday patterns, and even quasi-crystal patterns with 12-fold symmetry, were found this way in the 1990s.", setup() { setUp({ liq: "water", film: true, depth: 5, f: 50, G: 0.6, two: true }); } },
    { title: "Shallow and deep", q: "At 30 Hz, compare the wavelength in a tray 2 mm deep and 20 mm deep. Which gives longer waves? Why does depth stop mattering for deep trays?", hint: "The shallow tray gives shorter waves (about 13 mm against 15 mm): near the bottom the liquid cannot move freely, which slows the waves, so a shorter wavelength has the right frequency. Once the depth is more than about half a wavelength, the wave's motion has died away before reaching the bottom (tanh(kh) ≈ 1), so the depth no longer matters.", setup() { setUp({ liq: "water", film: true, depth: 2, f: 30, G: 0.6 }); } },
    { title: "Faraday waves on the Moon", q: "At 20 Hz in water, switch gravity from Earth to the Moon. What happens to the wavelength and to the pattern? Try Jupiter.", hint: "On the Moon (g = 1.6 m/s²) gravity pulls the waves back less, so at the same frequency the waves are shorter (about 17 mm against 23 mm); on Jupiter longer (about 39 mm). At high frequencies the change is small, because there surface tension, not gravity, does most of the work. The threshold changes too: Γ is measured in multiples of the local g, and on the Moon the shaking only pumps gravity's small share of the waves' stiffness, so Γ must be about 0.55 rather than 0.09.", setup() { setUp({ liq: "water", film: true, depth: 10, f: 20, G: 1.0, planet: "moon" }); } },
    { lvl: "adv", title: "Which wavelengths grow?", q: "Look at the 'Which wavelengths grow?' graph as you raise Γ from 0 to 1 g. Where does the curve first cross zero? What happens to the range of wavelengths that grow?", hint: "Below threshold every wavelength has a negative growth rate (it decays). At threshold the peak touches zero exactly where the natural frequency is f/2, the parametric resonance. Above it, a band of wavelengths grows, widening as Γ rises; the fastest-growing one wins. Higher up the curve is a second band, at f (harmonic), which needs much harder shaking. The bands are the 'tongues' of the Mathieu equation.", setup() { setUp({ liq: "water", film: true, depth: 5, f: 50, G: 0.1 }); } },
    { lvl: "adv", title: "Clean and dirty water", q: "Find the threshold for everyday water, then tick 'Perfectly clean surface' and find it again. Why does a thin film on the surface make such a difference?", hint: "Everyday water has a film of grease or detergent molecules that resists being stretched. As waves go by, the liquid just under the film has to slide past it, in a thin boundary layer where viscous friction is concentrated: the damping is several times larger. Here the threshold falls from about 0.37 g to about 0.08 g, more than four times lower. Real experiments with very clean water find thresholds closer to the lower value, but the surface is hard to keep clean.", setup() { setUp({ liq: "water", film: true, depth: 5, f: 50, G: 0.3 }); } }
  ],
  batch: [
    { title: "Wavelength and frequency", question: "How does the wavelength of the pattern depend on the shaking frequency?", how: "Each run: water 5 mm deep, shaken at 1.5 times its threshold for that frequency; random ripples grow for 3 s and the wavelength of the strongest one is recorded (as the Fourier spectrum would show it).", xLabel: "shaking frequency f (Hz)", yLabel: "wavelength (mm)", xs: [20, 30, 40, 50, 60, 80, 100, 120], reps: 3, yMin: 0, theory: f => lambdaTheory(baseParams({ f })) * 1000, theoryLabel: "ω² = (gk + σk³/ρ) tanh kh, ω = 2π(f/2)", run: (f, r) => winningWavelength(baseParams({ f, G: 1.5 * thresholdApprox(baseParams({ f })) }), r), note: "The measured wavelengths follow the dispersion relation for waves at f/2. They come in steps because only whole numbers of wavelengths fit across the 10 cm box. λ falls steeply at low frequency (gravity waves, λ ∝ f⁻²) and more slowly at high frequency (capillary ripples, λ ∝ f^(−2/3)). A graph of ln λ against ln f shows the gradient changing from about −2 towards −2/3." },
    { title: "How hard must you shake?", question: "What peak acceleration Γ is needed for waves to appear, at different frequencies?", how: "Each run: for everyday water 5 mm deep, Γ is raised by halving until at least one of the box's allowed waves has a positive growth rate (Floquet theory).", xLabel: "shaking frequency f (Hz)", yLabel: "threshold Γc (g)", xs: [20, 30, 40, 50, 60, 80, 100, 120], reps: 1, yMin: 0, theory: f => thresholdApprox(baseParams({ f })), theoryLabel: "Γc ≈ (4γ/ω)(1 + σk²/ρg)", run: f => thresholdModel(baseParams({ f })), note: "Higher frequencies need harder shaking: the waves are shorter, and short waves are damped faster (damping grows with k), and surface tension (which the shaking does not pump) does more of the work of pulling them back. The exact model sits close to the simple formula, a little above it where only whole numbers of waves fit the box and none is exactly at resonance." },
    { lvl: "adv", title: "Wave height above the threshold", question: "How does the height of the pattern grow as you shake harder than the threshold?", how: "Each run: silicone oil (10 cSt), 5 mm deep, 50 Hz; the full model (64 × 64) runs for 25 s from small ripples and the r.m.s. height is recorded.", xLabel: "Γ (g)", yLabel: "r.m.s. wave height (mm)", xs: [1.0, 1.1, 1.15, 1.2, 1.3, 1.45, 1.6, 1.8], reps: 1, yMin: 0, theory: G => { const p = Object.assign(baseParams(), liquidParams("oil10"), { G }), m = new Model(64, L_BOX); m.setParams(p, K.rng(1)); return m.lmax > 0 ? Math.sqrt(4 * m.lmax / (3 * m.c)) / Math.SQRT2 : 0; }, theoryLabel: "stripes: A = √(4λ/3c)", run: (G, r) => finalHeight(Object.assign(baseParams(), liquidParams("oil10"), { G }), r), note: "Below the threshold (about 1.15 g here) the surface stays flat. Above it the height rises steeply at first and then more slowly: it grows as the square root of how far above threshold you are (a 'supercritical' or 'pitchfork' bifurcation), because the growth rate λ rises in proportion to Γ − Γc while the nonlinear term that stops the growth goes as height cubed. Near threshold the pattern grows very slowly, so 25 s may not be long enough to reach full height." },
    { title: "Shallow trays", question: "How does the depth of the liquid affect the wavelength?", how: "Each run: water shaken at 30 Hz, at 1.5 times its threshold; the wavelength of the strongest ripple after 3 s.", xLabel: "depth (mm)", yLabel: "wavelength (mm)", xs: [1, 1.5, 2, 3, 4, 6, 8, 12, 20], reps: 3, yMin: 0, theory: d => lambdaTheory(baseParams({ f: 30, h: d / 1000 })) * 1000, theoryLabel: "with tanh(kh)", run: (d, r) => winningWavelength(baseParams({ f: 30, h: d / 1000, G: 1.5 * thresholdApprox(baseParams({ f: 30, h: d / 1000 })) }), r), note: "Shallow liquid gives shorter waves, because the bottom gets in the way of the circling motion of the water. Once the depth is more than about a third of a wavelength, tanh(kh) ≈ 1 and the wavelength stops changing. Very shallow layers are also damped strongly by the bottom, which raises the threshold." },
    { title: "Gravity and the wavelength", question: "How would the wavelength change on other worlds, at the same frequency?", how: "Each run: water 10 mm deep shaken at 20 Hz, at 1.5 times its threshold (in local g's); the wavelength of the strongest ripple after 3 s.", xLabel: "gravitational field strength g (N/kg)", yLabel: "wavelength (mm)", xs: [1.62, 3.71, 6, 9.81, 15, 24.8], reps: 3, yMin: 0, theory: g => lambdaTheory(baseParams({ f: 20, h: 0.01, g })) * 1000, theoryLabel: "dispersion relation", run: (g, r) => winningWavelength(baseParams({ f: 20, h: 0.01, g, G: 1.5 * thresholdApprox(baseParams({ f: 20, h: 0.01, g })) }), r), note: "Stronger gravity pulls the waves back harder, so the waves that resonate at 10 Hz are longer. The effect weakens in weak gravity, where surface tension takes over: on the Moon the 10 Hz waves are mostly ripples held by surface tension. At 100 Hz gravity would hardly matter at all." }
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "Waves", text: "Wave speed = frequency × wavelength, v = fλ. Frequency is the number of waves per second (Hz); wavelength is the distance from one crest to the next." },
      { lvl: "std", tag: "Waves", text: "Water-surface waves are transverse: the surface moves up and down while the wave pattern moves (or, in a standing wave, stays put)." },
      { lvl: "std", tag: "Waves", text: "To measure a short wavelength accurately, measure across many wavelengths and divide: the measurement uncertainty is shared out." },
      { lvl: "std", tag: "Resonance", text: "Driving a system at the right frequency makes its oscillations grow: resonance. Faraday waves grow at half the driving frequency, because the shaking changes the wave's 'stiffness' (the pull of gravity) twice per wave." },
      { lvl: "std", tag: "Waves", text: "The speed of water waves depends on their wavelength and the depth: short ripples are pulled flat by surface tension, long waves by gravity, and waves slow down in shallow water." },
      { lvl: "adv", tag: "Stationary waves", text: "Faraday patterns are standing waves: crests and troughs swap places every half cycle, with nodes (lines that do not move) between them. A square pattern is two standing waves at right angles." },
      { lvl: "adv", tag: "Damping", text: "Damping removes energy from an oscillation. A pattern appears only when the energy fed in by the shaking beats the energy lost to viscosity: Γc ≈ 4γ/ω for small damping. More viscous liquids need harder shaking." },
      { lvl: "beyond", tag: "Beyond the spec", text: "Dispersion relation for waves on a liquid of depth h: ω² = (gk + σk³/ρ) tanh(kh), with k = 2π/λ. Parametric resonance happens where ω = π f (half the drive's angular frequency)." },
      { lvl: "beyond", tag: "Beyond the spec", text: "The Mathieu equation ä + 2γȧ + ω₀²(1 − h cos 2ω₀t)a = 0 describes a pumped oscillator. Its solutions grow in 'tongues' around ω₀ = Ω/2, Ω, 3Ω/2, …; the first tongue needs the least pumping." }
    ],
    questions: [
      { lvl: "std", marks: 3, q: () => `A tray is shaken at ${freq} Hz. The waves have a wavelength of ${(lambdaTheory(params()) * 1000).toFixed(1)} mm and vibrate at half the shaking frequency. Calculate their speed.`, ans: () => `<ul><li>Wave frequency = ${freq} ÷ 2 = ${freq / 2} Hz</li><li>v = fλ = ${freq / 2} × ${(lambdaTheory(params())).toFixed(4)} m</li><li>= ${(freq / 2 * lambdaTheory(params())).toFixed(2)} m/s</li></ul>` },
      { lvl: "std", marks: 2, q: "A student measures 11 crests across 10.0 cm of a Faraday pattern. Find the wavelength, and explain why measuring across many crests is better than measuring one.", ans: "<ul><li>11 crests means 10 wavelengths, so λ = 10.0 cm ÷ 10 = 1.0 cm</li><li>The uncertainty of the ruler reading is shared between ten wavelengths, so the percentage uncertainty is ten times smaller</li></ul>" },
      { lvl: "std", marks: 2, q: "Explain why no waves appear when the tray is shaken gently, but a pattern appears suddenly when the shaking is made a little stronger.", ans: "<ul><li>Some energy is always lost from the waves (damping, by friction in the liquid)</li><li>Below the threshold the shaking feeds in less energy than is lost, so ripples die away; above it ripples gain energy faster than they lose it and grow</li></ul>" },
      { lvl: "std", marks: 2, q: "The waves in a Faraday experiment vibrate at 25 Hz. A student uses a strobe lamp to make them look still. Suggest two flash frequencies that would work.", ans: "<ul><li>25 Hz (one flash per cycle)</li><li>or 12.5 Hz, 8.33 Hz… (whole-number fractions of 25 Hz)</li></ul>" },
      { lvl: "adv", marks: 3, q: "Show that the wavelength of 25 Hz waves on deep water is about 1 cm, given ω² = gk + σk³/ρ with σ = 0.072 N/m, ρ = 1000 kg/m³.", ans: "<ul><li>ω = 2π × 25 = 157 rad/s, ω² = 2.47 × 10⁴ s⁻²</li><li>Try λ = 1.0 cm: k = 628 m⁻¹; gk = 6.2 × 10³, σk³/ρ = 1.8 × 10⁴; total 2.4 × 10⁴ s⁻² ✓</li><li>so λ ≈ 1.0 cm (surface tension does three-quarters of the work)</li></ul>" },
      { lvl: "adv", marks: 3, q: () => `The tray is shaken at ${freq} Hz with peak acceleration ${Gam.toFixed(2)} g. Calculate the tray's amplitude of vibration.`, ans: () => `<ul><li>a_max = Aω², so A = Γg/(2πf)²</li><li>= ${Gam.toFixed(2)} × 9.81 ÷ (2π × ${freq})²</li><li>= ${(Gam * 9.81 / (2 * Math.PI * freq) ** 2 * 1000).toFixed(3)} mm</li></ul>` },
      { lvl: "adv", marks: 3, q: "Explain, in terms of energy, why a more viscous liquid needs a larger driving acceleration before a pattern appears.", ans: "<ul><li>Viscosity causes damping: energy is transferred from the waves to heat in the liquid each cycle</li><li>The damping rate is larger for a more viscous liquid (bulk damping ∝ νk²)</li><li>The energy supplied each cycle by the shaking (∝ Γ) must exceed the energy lost, so the threshold Γ is larger</li></ul>" }
    ]
  },
  notes: `<h3>What is being modelled</h3>
<ul><li><b>The view</b> is a square of a large tray, about 10 cm across; the pattern repeats across its edges (periodic boundaries), so the walls drawn are only a frame. The liquid's surface is drawn as it is at the top of its swing (Strobe) or moving at 1/40 of real speed (Slow motion). Heights are exaggerated (× 4 at first) so that millimetre waves are easy to see; the light focused onto the floor uses the same exaggeration.</li>
<li><b>Growth of each wave</b>: the height is split into 128 × 128 Fourier modes. Each mode's growth or decay rate is the Floquet exponent of the damped Mathieu equation ä + 2γȧ + (g(1 − Γcos 2πft)k + σk³/ρ) tanh(kh) a = 0, solved by fourth-order Runge–Kutta over one shaking period. This part is the standard linear theory of Benjamin and Ursell (1954), with damping added.</li>
<li><b>Damping</b> γ = 2νk² (viscosity in the liquid) + k√(νω/2)/sinh(2kh) (the boundary layer at the bottom) + ½k√(νω/2) (the surface film of everyday water; zero for a clean surface and for the other liquids).</li>
<li><b>Saturation and pattern choice</b>: N(u) = −c(1 − q)u³ + c q ∇·(|∇u|²∇u)/k_c⁴ − c₅u⁵ + αu². The first two stop the growth; their mix q decides whether stripes (q < ¾) or squares (q > ¾) win, and q is set from the damping ratio γ/ω so that strongly damped liquids make stripes and weakly damped ones squares, as in experiments (Kudrolli and Gollub 1996). α (two-frequency drive) favours hexagons. c is chosen so that waves saturate at a steepness kA of roughly 0.1–0.4. <b>These nonlinear terms are a modelling choice, not derived from fluid mechanics.</b> The wavelengths, thresholds and growth rates do not depend on them.</li>
<li><b>Time stepping</b>: exponential time differencing (exact for the linear part) with time steps of up to 0.05 s; the waves' height u is the amplitude of the f/2 oscillation, so the fast 25 Hz motion is not stepped, only its slow growth.</li>
<li><b>The picture</b>: the graphics card traces a ray for every pixel through the surface: reflection of the studio lights (Fresnel), refraction into the liquid, and the floor's grid lit by the light focused by the waves (caustics, from the curvature of the surface).</li></ul>
<h3>Assumptions and simplifications</h3>
<ul><li>No walls: a real tray's walls add a meniscus that sends out waves of its own, and pin the pattern to the tray's shape.</li>
<li>The onset here is gradual (supercritical). In many real liquids it is slightly sudden, with hysteresis: once the pattern exists, it survives a little below the threshold.</li>
<li>Very hard shaking makes the real surface break up and fling droplets; here the waves just get steep (a warning shows when kA > 0.6).</li>
<li>The second frequency of the two-frequency drive is not modelled directly; only its effect (the quadratic term) is.</li>
<li>The live view's box is sized (between about 9 and 11 cm) to hold a whole number of resonant waves, and with the two-frequency drive its height is a few per cent different from its width so that a perfect hexagonal pattern fits. The batch runs use a fixed 10 cm box instead, so their wavelengths come in small steps (only whole numbers of waves fit).</li></ul>
<p>See also <a href="../chladni_plates/chladni-plates.html">Sound Made Visible</a> (patterns on vibrating plates: the plate itself resonates), <a href="../waves/waves.html">Ripple Tank</a> and <a href="../simple_harmonic_motion/simple-harmonic-motion.html">Simple Harmonic Motion</a> (resonance and damping).</p>`
});

// ---------------- Controls ----------------
const ctl = {}; let g = ui.group("The liquid");
ctl.liq = K.seg(g, { value: liq, options: Object.entries(LIQ).map(([k, v]) => [k, v.name]), on: v => { liq = v; dirty = true; } });
ctl.film = K.toggle(g, { label: "Perfectly clean surface (water)", value: !film, on: v => { film = !v; dirty = true; } });
ctl.depth = K.slider(g, { label: "Depth", min: 1, max: 30, step: 0.5, value: depth, fmt: v => v + " mm", on: v => { depth = v; dirty = true; } });
ctl.planet = K.seg(g, { label: "Gravity", value: planet, options: Object.entries(PLANETS).map(([k, v]) => [k, v[0]]), on: v => { planet = v; dirty = true; } });
g = ui.group("The shaking");
ctl.f = K.slider(g, { label: "Frequency f", min: 15, max: 150, step: 1, value: freq, fmt: v => v + " Hz", on: v => { freq = v; dirty = true; } });
ctl.G = K.slider(g, { label: "Peak acceleration Γ", min: 0, max: 10, step: 0.01, value: Gam, fmt: v => v.toFixed(2) + " g", on: v => { Gam = v; dirty = true; } });
ctl.two = K.toggle(g, { label: "Two-frequency drive", value: two, on: v => { two = v; dirty = true; } });
let r1 = K.row(g); K.btn(r1, "≋ Flatten", () => { model.flatten(); hist = []; lastFieldT = -1; }, "small"); K.btn(r1, "✦ Disturb", () => { for (let i = 0; i < model.ur.length; i++) if (model.keep[i]) { model.ur[i] += R.gauss() * 40; model.ui[i] += R.gauss() * 40; } }, "small");
const readD = K.readout(g, [["amp", "tray moves ±"], ["thr", "threshold Γc"], ["wf", "waves vibrate at"]]);
g = ui.group("View");
ctl.view = K.seg(g, { value: "3d", options: [["3d", "3D"], ["top", "From above"]], on: v => setView(v === "3d") });
ctl.motion = K.seg(g, { label: "Motion", value: motion, options: [["strobe", "Strobe (frozen)"], ["slow", "Slow motion × 1/40"]], on: v => setMotion(v) });
ctl.exag = K.slider(g, { label: "Height exaggeration", min: 1, max: 12, step: 0.5, value: exag, fmt: v => "× " + v, on: v => exag = v });
ctl.fft = K.toggle(g, { label: "Show the Fourier spectrum", value: showFFT, on: v => showFFT = v });
ctl.tool = K.seg(g, { label: "Measure (from above)", value: tool, options: [["look", "✋ Look"], ["ruler", "📏 Ruler"]], on: v => setTool(v) });
r1 = K.row(g); K.btn(r1, "✕ Clear", () => { measures = []; showMeasures(); }, "small"); K.btn(r1, "📷 Screenshot", () => K.gl.screenshot("faraday-waves", glv, cv), "small");
K.note(g, "In 3D, drag to turn the tray and scroll to zoom. The ruler works in the view from above.");
const read = K.readout(g, [["pat", "pattern"], ["wl", "wavelength: measured · theory"], ["v", "wave speed (f/2) × λ"], ["meas", "your ruler"]]);
function setView(v) { view3d = v; ctl.view.set(v ? "3d" : "top"); if (v && tool === "ruler") setTool("look"); }
function setTool(v) { tool = v; ctl.tool.set(v); if (v === "ruler" && view3d) setView(false); ui.hideTip(); }
function setMotion(v) { motion = v; ctl.motion.set(v); }
function setUp(o) { lastFieldT = -1; liq = o.liq; ctl.liq.set(liq); film = o.film !== false; ctl.film.set(!film); depth = o.depth; ctl.depth.set(depth); freq = o.f; ctl.f.set(freq); Gam = o.G; ctl.G.set(Gam);
  planet = o.planet || "earth"; ctl.planet.set(planet); two = !!o.two; ctl.two.set(two); setMotion("strobe"); setTool("look"); setView(true); dirty = true; model.flatten(); hist = []; ui.setPlaying(true);
  if (o.grow) { rebuild(); while (model.t < o.grow) { model.step(); if (Math.round(model.t / 0.1) !== Math.round((model.t - model.dt) / 0.1)) hist.push([model.t, model.rms()]); } } }   // let the pattern grow first (for the slow-motion investigation)
function showMeasures() { const v = measures.map(m => m.v); read.set("meas", v.length ? `${v[v.length - 1].toFixed(1)} mm (mean ${K.mean(v).toFixed(1)} mm, n = ${v.length})` : "–"); }

// ---------------- The graphics card ----------------
const glv = K.gl.create(ui.stage, { dprMax: 1.25 });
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
// ---- Smoother motion: glide(key, v) ----
// Eases a picture-only value (a zoom, a scale, an axis range) towards v with K.tween, so the view slides to its new
// size instead of jumping when a setting changes. Only the drawing uses it: every number shown or judged stays exact.
const glides = {};
const glide = (key, v, time = 0.35) => (glides[key] || (glides[key] = K.tween(v, { time }))).to(v).value;
const gl = glv.gl, ok = glv.ok;
let quad, prSurf, tex1, tex2, enc = { mul: 1, add: 0, s1: [1, 1, 1, 1], s2: [1, 1, 1, 1] }, byteBuf1, byteBuf2;
if (ok) {
  quad = K.gl.quad(gl);
  tex1 = K.gl.target(gl, NG, NG, { float: true, filter: "linear", wrap: "repeat" }); tex2 = K.gl.target(gl, NG, NG, { float: true, filter: "linear", wrap: "repeat" });
  if (tex1.kind === "byte") { enc = { mul: 2, add: -1, s1: [8, 4, 4, 1], s2: [20, 20, 20, 1] }; byteBuf1 = new Float32Array(NG * NG * 4); byteBuf2 = new Float32Array(NG * NG * 4); }
  /* Each pixel: a ray from the camera. If it enters the tray's opening it is marched down until it meets the liquid's surface.
     There: a reflection of the studio (Fresnel's law decides how much), and a refracted ray that crosses the liquid to the floor,
     where the grid is lit by light focused by the waves (brightness = 1 ÷ how much the surface squeezes an area of light). */
  prSurf = K.gl.program(gl, K.gl.QUAD_VS, `precision highp float; varying vec2 vUv;
    uniform sampler2D uT1, uT2; uniform vec4 uS1, uS2; uniform vec2 uEnc;
    uniform vec3 uEye, uFwd, uRight, uUp, uTint; uniform float uF, uAsp, uOrtho, uOrthoH, uAmp, uSlope, uCos, uD, uDmm, uNr, uTrayZ, uMaxH, uLight, uEx, uAy;
    vec4 A(vec2 p) { return (texture2D(uT1, vec2(p.x, p.y / uAy)) * uEnc.x + uEnc.y) * uS1; }
    vec4 B(vec2 p) { return (texture2D(uT2, vec2(p.x, p.y / uAy)) * uEnc.x + uEnc.y) * uS2; }
    float H(vec2 p) { return A(p).x * uAmp; }
    vec2 box(vec3 ro, vec3 rd, vec3 lo, vec3 hi) { vec3 ir = 1.0 / rd, t0 = (lo - ro) * ir, t1 = (hi - ro) * ir, mn = min(t0, t1), mx = max(t0, t1); return vec2(max(max(mn.x, mn.y), mn.z), min(min(mx.x, mx.y), mx.z)); }
    // the studio: dark walls, a big soft light overhead and a ring light, which the waves reflect
    vec3 env(vec3 d) { vec3 c = mix(vec3(0.015, 0.018, 0.024), vec3(0.07, 0.08, 0.10), clamp(d.z * 0.5 + 0.5, 0.0, 1.0));
      if (d.z > 0.05) { vec2 q = d.xy / d.z; float box = smoothstep(0.08, 0.0, max(abs(q.x - 0.15) - 0.55, abs(q.y + 0.1) - 0.4)); c += vec3(1.0, 0.97, 0.92) * box * (1.3 + 0.5 * q.y) * uLight; }
      float a = acos(clamp(d.z, -1.0, 1.0)); c += vec3(0.7, 0.82, 1.0) * exp(-pow((a - 0.95) / 0.06, 2.0)) * 0.9 * uLight; return c; }
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
    vec3 floorCol(vec2 p) { return vec3(0.30, 0.33, 0.37) * (0.85 + 0.15 * vn(p * 40.0)); }
    // light focused by the surface onto the floor: 1 / det(I + m Hessian), with the true (not exaggerated) curvature
    float caustic(vec2 p) { vec4 b = B(p) * uCos; float m = uDmm * uEx * (1.0 - 1.0 / uNr), det = (1.0 + m * b.x) * (1.0 + m * b.y) - m * m * b.z * b.z; return clamp(1.0 / max(abs(det), 0.18), 0.0, 5.0); }
    vec3 metal(vec3 p, vec3 rd, vec3 n) { float dif = max(dot(n, normalize(vec3(0.3, 0.2, 1.0))), 0.0); return vec3(0.05, 0.055, 0.065) + vec3(0.12, 0.13, 0.15) * dif + env(reflect(rd, n)) * 0.12; }
    vec3 bench(vec3 ro, vec3 rd, float D) { if (rd.z >= -1e-4) return env(rd) * 0.6; float t = (-D - 0.04 - ro.z) / rd.z; vec3 p = ro + rd * t; float r = length(p.xy - 0.5);
      return vec3(0.07, 0.072, 0.08) * (0.5 + 0.8 * exp(-r * 1.2)) * (0.85 + 0.15 * fract(sin(dot(floor(p.xy * 60.0), vec2(12.9, 78.2))) * 43758.5)); }
    void main() {
      vec3 ro, rd; vec2 q = (vUv - 0.5) * vec2(uAsp, 1.0) * 2.0;
      if (uOrtho > 0.5) { ro = vec3(vec2(0.5, 0.5 * uAy) + q * uOrthoH, 3.0); rd = vec3(1e-5, 1e-5, -1.0); }
      else { ro = uEye; rd = normalize(uFwd * uF + uRight * q.x + uUp * q.y); }
      rd += vec3(1e-6); ro.z -= uTrayZ;
      float D = uD; vec3 col;
      vec2 ob = box(ro, rd, vec3(-0.06, -0.06, -D - 0.04), vec3(1.06, uAy + 0.06, 0.06));
      if (ob.x > ob.y || ob.y < 0.0) col = bench(ro, rd, D);
      else {
        vec3 p = ro + rd * max(ob.x, 0.0);
        bool well = p.x > 0.0 && p.x < 1.0 && p.y > 0.0 && p.y < uAy && p.z > 0.0599;
        if (!well) { vec3 n = vec3(0.0, 0.0, 1.0); if (abs(p.x + 0.06) < 1e-3) n = vec3(-1.0, 0.0, 0.0); else if (abs(p.x - 1.06) < 1e-3) n = vec3(1.0, 0.0, 0.0); else if (abs(p.y + 0.06) < 1e-3) n = vec3(0.0, -1.0, 0.0); else if (abs(p.y - uAy - 0.06) < 1e-3) n = vec3(0.0, 1.0, 0.0); col = metal(p, rd, n); }
        else {
          vec2 ib = box(ro, rd, vec3(0.0, 0.0, -D), vec3(1.0, uAy, 0.06));
          // only the thin slab where the surface can be needs marching
          float tTop = (uMaxH - ro.z) / rd.z, tBot = (-uMaxH - ro.z) / rd.z, t0 = max(ib.x, tTop), t1 = min(ib.y, tBot), hitT = -1.0, prev = t0;
          if (uOrtho > 0.5) { hitT = (H(p.xy) - ro.z) / rd.z; prev = hitT; }
          else { for (int i = 1; i <= 56; i++) { float tt = mix(t0, t1, float(i) / 56.0); vec3 s = ro + rd * tt; if (s.z < H(s.xy)) { hitT = tt; break; } prev = tt; }
            if (hitT > 0.0) for (int i = 0; i < 6; i++) { float tm = 0.5 * (prev + hitT); vec3 s = ro + rd * tm; if (s.z < H(s.xy)) hitT = tm; else prev = tm; } }
          if (hitT < 0.0) { vec3 s = ro + rd * ib.y; vec3 n = abs(s.x) < 1e-3 ? vec3(1.0, 0.0, 0.0) : abs(s.x - 1.0) < 1e-3 ? vec3(-1.0, 0.0, 0.0) : abs(s.y) < 1e-3 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, -1.0, 0.0); col = metal(s, rd, n) * 0.7; }
          else {
            vec3 S = ro + rd * hitT; vec4 a = A(S.xy); vec3 n = normalize(vec3(-a.y * uSlope, -a.z * uSlope, 1.0));
            float ci = max(dot(-rd, n), 0.0), F0 = pow((uNr - 1.0) / (uNr + 1.0), 2.0), fr = F0 + (1.0 - F0) * pow(1.0 - ci, 5.0);
            vec3 T = refract(rd, n, 1.0 / uNr); float tt = (-D - S.z) / min(T.z, -0.05); vec3 Fp = S + T * tt;
            vec3 fl = floorCol(Fp.xy) * (0.1 + 1.0 * caustic(Fp.xy)) * uLight;
            vec3 trans = fl * pow(uTint, vec3(1.0 + tt * 12.0));
            vec3 refl = env(reflect(rd, n));
            col = mix(trans, refl, fr) + vec3(1.0) * pow(max(dot(reflect(rd, n), normalize(vec3(0.25, 0.15, 1.0))), 0.0), 90.0) * 0.8 * uLight;
          }
        }
      }
      col = 1.0 - exp(-col * 1.4);
      col *= 1.0 - 0.3 * smoothstep(0.6, 1.3, length(vUv - 0.5) * 1.6);
      gl_FragColor = vec4(pow(col, vec3(0.9)), 1.0);
    }`);
}
// the wheel sets cam.dist; the picture glides to it (glide, below) instead of jumping a notch per click
function camera() { const dist = glide("dist", cam.dist, 0.25), cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), c = [0.5, 0.5 * model.Ly / model.Lx, -0.02];
  return { eye: [c[0] + dist * cp * cy, c[1] + dist * cp * sy, c[2] + dist * sp], fwd: [-cp * cy, -cp * sy, -sp], right: [sy, -cy, 0], up: [-sp * cy, -sp * sy, cp] }; }
const ORTHO_H = 0.58;   // half the height of the view from above, in tray widths (1 = 10 cm)
const pxPerUnit = () => (cv.h / 2) / ORTHO_H;
const ay = () => model.Ly / model.Lx;   // the box's height ÷ width (1, or nearly 1 for hexagons)
const toTray = (sx, sy) => [0.5 + (sx - cv.w / 2) / pxPerUnit(), ay() / 2 - (sy - cv.h / 2) / pxPerUnit()];
const toScr = (x, y) => [cv.w / 2 + (x - 0.5) * pxPerUnit(), cv.h / 2 - (y - ay() / 2) * pxPerUnit()];
let grab = null, drag = null;
K.pointer(cv.el, {
  down(p) { if (tool === "ruler" && !view3d) { const w = toTray(p.x, p.y); drag = { a: w, b: w }; } else if (view3d) grab = { x: p.x, y: p.y, yaw: cam.yaw, pitch: cam.pitch }; },
  drag(p) { if (drag) drag.b = toTray(p.x, p.y); else if (grab) { cam.yaw = grab.yaw - (p.x - grab.x) * 0.008; cam.pitch = K.clamp(grab.pitch + (p.y - grab.y) * 0.006, 0.12, 1.5); } },
  up() { if (drag) { const v = Math.hypot(drag.b[0] - drag.a[0], drag.b[1] - drag.a[1]) * model.Lx * 1000; if (v > 0.5) { measures.push({ v, a: drag.a, b: drag.b }); showMeasures(); } } drag = null; grab = null; }
});
cv.el.addEventListener("wheel", e => { if (!view3d) return; e.preventDefault(); cam.dist = K.clamp(cam.dist * Math.exp(e.deltaY * 0.0012), 0.6, 5); }, { passive: false });

// ---------------- Simulation ----------------
let tShake = 0, lastFieldT = -1;   // time on the shaker's clock (s), for the moving picture
function rebuild() { const p = params(); model.setParams(p, R); dirty = false;
  const key = [liq, film, depth, freq, planet, two].join(); if (key !== thrKey) { thrKey = key; thr = thresholdModel(p, model.Lx, model.Ly); } }
function step(dtReal) {
  if (dirty) rebuild();
  const slow = motion === "slow", simDt = slow ? dtReal / 40 : dtReal;
  tShake += simDt; simAcc += simDt; let n = 0;
  while (simAcc >= model.dt && n < 6) { model.step(); simAcc -= model.dt; n++; if (Math.round(model.t / 0.1) !== Math.round((model.t - model.dt) / 0.1)) { hist.push([model.t, model.rms()]); if (hist.length > 600) hist.shift(); } }
  if (n === 6) simAcc = 0;   // the computer could not keep up: let the model run a little slower than real time
}
function draw() {
  const c = cv.ctx; c.clearRect(0, 0, cv.w, cv.h); if (dirty) rebuild();
  const Om = 2 * Math.PI * freq, cosPh = motion === "slow" ? Math.cos(Om * tShake / 2) : 1, trayA = Gam * PLANETS[planet][1] / (Om * Om);   // tray amplitude (m)
  if (ok) {
    if (model.t !== lastFieldT) { lastFieldT = model.t; const [f1, f2] = model.fields();
    if (byteBuf1) { for (let i = 0; i < f1.length; i++) { byteBuf1[i] = K.clamp(f1[i] / enc.s1[i & 3] * 0.5 + 0.5, 0, 1); byteBuf2[i] = K.clamp(f2[i] / enc.s2[i & 3] * 0.5 + 0.5, 0, 1); } tex1.upload(byteBuf1); tex2.upload(byteBuf2); }
    else { tex1.upload(f1); tex2.upload(f2); } }
    const mx = model.maxAbs(), camv = camera(), L = LIQ[liq], amp = exag / 100;
    K.gl.bindTarget(gl, null);
    prSurf.set({ uT1: tex1, uT2: tex2, uS1: enc.s1, uS2: enc.s2, uEnc: [enc.mul, enc.add], uEye: camv.eye, uFwd: camv.fwd, uRight: camv.right, uUp: camv.up, uF: 1.7, uAsp: cv.w / cv.h,
      uOrtho: view3d ? 0 : 1, uOrthoH: ORTHO_H, uAmp: amp * cosPh, uSlope: exag * cosPh, uCos: cosPh, uD: depth / 100, uDmm: depth, uNr: L.n, uTint: L.tint, uEx: exag, uAy: model.Ly / model.Lx,
      uTrayZ: motion === "slow" ? Math.cos(Om * tShake) * Math.min(0.02, trayA * 100 * exag * 30) : 0, uMaxH: mx * amp + 0.002, uLight: 1 });
    quad.draw(prSurf, null);
  }
  overlay(c, cosPh, trayA);
}
function overlay(c, cosPh, trayA) {
  c.font = "12px Segoe UI,system-ui,sans-serif"; const fg = "rgba(225,232,240,.85)";
  // the shaker and the surface against time: the tray goes up and down twice for each up-and-down of the waves
  { const x0 = 14, y0 = cv.h - 92, w = 230, h = 70, Om = 2 * Math.PI * freq; c.fillStyle = "rgba(8,12,20,.55)"; c.fillRect(x0, y0, w, h + 14);
    const per = 2 / freq, tNow = motion === "slow" ? tShake : 0, X = t => x0 + 8 + (t / (2 * per)) * (w - 16);
    c.lineWidth = 1.5; c.strokeStyle = "rgba(200,205,215,.8)"; c.beginPath(); for (let i = 0; i <= 120; i++) { const t = i / 120 * 2 * per, y = y0 + 22 - 12 * Math.cos(Om * t); i ? c.lineTo(X(t), y) : c.moveTo(X(t), y); } c.stroke();
    c.strokeStyle = "#5cc8ff"; c.beginPath(); for (let i = 0; i <= 120; i++) { const t = i / 120 * 2 * per, y = y0 + 56 - 12 * Math.cos(Om * t / 2); i ? c.lineTo(X(t), y) : c.moveTo(X(t), y); } c.stroke();
    const tm = ((tNow % (2 * per)) + 2 * per) % (2 * per); c.fillStyle = "#ffe066"; c.beginPath(); c.arc(X(tm), y0 + 22 - 12 * Math.cos(Om * tm), 3.5, 0, 7); c.arc(X(tm), y0 + 56 - 12 * Math.cos(Om * tm / 2), 3.5, 0, 7); c.fill();
    c.textAlign = "right"; c.textBaseline = "top"; c.font = "11px Segoe UI,system-ui,sans-serif"; c.fillStyle = "rgba(8,12,20,.7)"; c.fillRect(x0 + w - 128, y0 + 1, 126, 13); c.fillRect(x0 + w - 78, y0 + 35, 76, 13);
    c.fillStyle = fg; sharp.text(c, `tray: ${freq} Hz, ±${(trayA * 1000).toFixed(3)} mm`, x0 + w - 4, y0 + 2); c.fillStyle = "#5cc8ff"; sharp.text(c, `a crest: ${freq / 2} Hz`, x0 + w - 4, y0 + 36);
    c.textAlign = "left"; c.fillStyle = "rgba(225,232,240,.6)"; sharp.text(c, motion === "slow" ? "slow motion × 1/40" : "strobe: one flash per wave cycle", x0 + 6, y0 + h + 1); }
  // the Fourier spectrum: bright spots are the waves the pattern is made of
  if (showFFT) { const S = 33, sz = 136, x0 = cv.w - sz - 14, y0 = cv.h - sz - 30, N = NG, img = c.createImageData(2 * S - 1, 2 * S - 1); let mx = 1e-30; const P = [];
    for (let b = -S + 1; b < S; b++) for (let a = -S + 1; a < S; a++) { const id = ((b + N) % N) * N + (a + N) % N, p = model.ur[id] ** 2 + model.ui[id] ** 2; P.push(p); if (p > mx) mx = p; }
    for (let i = 0; i < P.length; i++) { const v = Math.max(0, 1 + Math.log10(P[i] / mx + 1e-12) / 4), j = 4 * i; img.data[j] = 255 * v * v; img.data[j + 1] = 255 * Math.pow(v, 1.3) * 0.85; img.data[j + 2] = 255 * Math.min(1, v * 1.4); img.data[j + 3] = 230; }
    const tmp = overlay.tmp || (overlay.tmp = document.createElement("canvas")); tmp.width = 2 * S - 1; tmp.height = 2 * S - 1; tmp.getContext("2d").putImageData(img, 0, 0);
    c.imageSmoothingEnabled = false; c.save(); c.translate(x0, y0 + sz); c.scale(1, -1); c.drawImage(tmp, 0, 0, sz, sz); c.restore(); c.imageSmoothingEnabled = true;
    c.strokeStyle = "rgba(200,210,225,.5)"; c.strokeRect(x0 + .5, y0 + .5, sz, sz); c.fillStyle = fg; c.textAlign = "left"; c.textBaseline = "top"; sharp.text(c, "Fourier spectrum", x0, y0 + sz + 4); }
  // view from above: scale bar and the ruler
  if (!view3d) { const k = pxPerUnit() / (model.Lx * 100), [bx, by] = toScr(0, -0.035); c.strokeStyle = fg; c.lineWidth = 1.5; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + 5 * k, by); for (let i = 0; i <= 50; i++) { c.moveTo(bx + i * k / 10, by); c.lineTo(bx + i * k / 10, by - (i % 10 ? (i % 5 ? 2 : 4) : 7)); } c.stroke();   // k = pixels per cm; ticks every mm
    c.fillStyle = fg; c.textAlign = "left"; c.textBaseline = "middle"; sharp.text(c, "5 cm", bx + 5 * k + 6, by);
    const ms = measures.slice(-3); if (drag) ms.push(Object.assign({ v: Math.hypot(drag.b[0] - drag.a[0], drag.b[1] - drag.a[1]) * model.Lx * 1000, now: true }, drag));
    for (const m of ms) { const [ax, ay] = toScr(...m.a), [bx2, by2] = toScr(...m.b); c.strokeStyle = c.fillStyle = m.now ? "#ffe066" : "rgba(255,224,102,.6)"; c.lineWidth = 2; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx2, by2); c.stroke(); c.textAlign = "left"; c.textBaseline = "bottom"; sharp.text(c, m.v.toFixed(1) + " mm", bx2 + 6, by2 - 4); } }
  if (info.rms * model.kc * 1.41 > 0.6) { c.fillStyle = "rgba(255,170,120,.95)"; c.textAlign = "center"; c.textBaseline = "top"; c.font = "13px Segoe UI,system-ui,sans-serif"; sharp.text(c, "Very steep waves: a real surface would break up here and fling droplets", cv.w / 2, 12 + ui.bannerH()); }
  cv.el.style.cursor = tool === "ruler" && !view3d ? "crosshair" : view3d ? (grab ? "grabbing" : "grab") : "default";
}

// ---------------- Charts and readings ----------------
const chH = K.chart(ui.dock, { title: "Wave height (r.m.s.)", xLabel: "time (s)", yLabel: "height (mm)", yMin: 0 });
const chG = K.chart(ui.dock, { title: "Which wavelengths grow?", xLabel: "wavelength (mm)", yLabel: "growth rate (per s)" });
let fr = 0;
function charts() {
  info = model.analyse(); const p = params(), lt = lambdaTheory(p) * 1000, cols = [K.cssVar("--s0"), K.cssVar("--s1"), K.cssVar("--s2")];
  chH.draw([{ pts: hist, color: cols[0] }], {});
  const pts = [], tab = model.tab; for (let i = 0; i < tab.n; i++) { const wl = 2 * Math.PI / tab.ks[i] * 1000; if (wl > 0.35 * lt && wl < 2.6 * lt) pts.push([wl, tab.lam[i]]); } pts.sort((a, b) => a[0] - b[0]);
  const lo = Math.min(...pts.map(q => q[1])), yMin = Math.max(lo, -Math.max(8, 3 * Math.abs(model.lmax)));
  chG.draw([{ pts, color: cols[1] }], { yMin, hlines: [{ y: 0, color: K.cssVar("--muted"), label: "grows above, dies below", at: "right" }], vlines: [{ x: lt, color: cols[0], label: "resonance (f/2)" }].concat(isFinite(info.wl) && Math.abs(info.wl - lt) > 0.06 * lt ? [{ x: info.wl, color: cols[2], dash: [2, 3] }] : []), title: "Which wavelengths grow?" + (isFinite(info.wl) ? ` (pattern: ${info.wl.toFixed(1)} mm)` : "") });
  const A = Gam * p.g / (2 * Math.PI * freq) ** 2 * 1000;
  readD.set("amp", A < 0.01 ? (A * 1000).toFixed(1) + " µm" : A.toFixed(3) + " mm"); readD.set("thr", isFinite(thr) ? thr.toFixed(2) + " g" + (Gam > thr ? " (above)" : " (below)") : "> 12 g"); readD.set("wf", (freq / 2) + " Hz (half of " + freq + " Hz)");
  read.set("pat", info.type + (info.rms > 0.02 ? ` · ${info.rms.toFixed(2)} mm r.m.s.` : ""));
  read.set("wl", `${isFinite(info.wl) ? info.wl.toFixed(1) : "–"} · ${lt.toFixed(1)} mm`); read.set("v", (freq / 2 * lt / 1000).toFixed(3) + " m/s");
  ui.hud(`<b style="font-size:15px">${LIQ[liq].name} · ${freq} Hz · Γ = ${Gam.toFixed(2)} g</b><br>${depth} mm deep${planet !== "earth" ? " · " + PLANETS[planet][0] : ""}${two ? " · two-frequency" : ""}`);
}
ui.run(dt => step(dt), () => { draw(); if (fr++ % 10 === 0) charts(); });
showMeasures();
window.fwTest = { model, setUp, params, step: s => { const n = Math.round(s / 0.05); for (let i = 0; i < n; i++) step(0.05); }, info: () => model.analyse(), thr: () => thr, cam, measures: () => measures, setView, setMotion };
ui.tip("Raise the shaking strength Γ until the surface breaks into a pattern · drag to turn the tray", 8000);
}
