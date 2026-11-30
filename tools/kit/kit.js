"use strict";
/* =====================================================================
   K: the small shared toolkit behind the ★ enhanced simulations.
   It builds the page frame (header, stage, chart dock, side panel),
   the sliders and buttons, the live charts, the Investigations cards
   and the Batch run window. Each simulation's own code (below this
   script in the page) holds the science.
   ===================================================================== */
const K = (() => {
  const $ = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const col = i => cssVar("--s" + (i % 6));
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---- Repeatable random numbers: the same seed always gives the same run ----
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    const r = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    r.gauss = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307179586 * r()); };
    r.int = n => Math.floor(r() * n);
    r.pick = arr => arr[Math.floor(r() * arr.length)];
    return r;
  }
  // ---- Simple statistics ----
  const mean = a => a.reduce((s, v) => s + v, 0) / (a.length || 1);
  const sd = a => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) * (v - m), 0) / (a.length - 1)); };
  const se = a => sd(a) / Math.sqrt(a.length || 1);
  function linfit(pts) { // least-squares straight line through [x,y] points
    const n = pts.length, mx = mean(pts.map(p => p[0])), my = mean(pts.map(p => p[1]));
    let sxy = 0, sxx = 0, syy = 0; for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }
    const m = sxy / (sxx || 1); return { m, c: my - m * mx, r: sxy / Math.sqrt((sxx * syy) || 1), n };
  }
  function download(name, text) { const a = $("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
  const sig = (v, n = 3) => { if (v == null || !isFinite(v)) return "–"; if (v === 0) return "0"; const a = Math.abs(v); if (a >= 1e5 || a < 1e-3) return v.toExponential(n - 1); return String(+v.toPrecision(n)); };

  // ---- Controls ----
  /* Typing a value into a slider: read a displayed value ("2.2 mF", "4.7 × 10⁵ Pa", "£30,000", "−12 °C") as a number,
     then search the slider's positions for the one whose display matches (copes with log scales and unit prefixes). */
  const PRE = { p: 1e-12, n: 1e-9, "μ": 1e-6, "µ": 1e-6, u: 1e-6, m: 1e-3, k: 1e3, M: 1e6, G: 1e9 }, SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  function parseVal(text) {
    const t = String(text).replace(/[−–]/g, "-").replace(/[   ]/g, " ");
    const m = t.match(/-?(?:\d{1,3}(?:[, ]\d{3})+|\d+)(?:\.\d+)?|-?\.\d+/);
    if (!m) return null;
    let v = parseFloat(m[0].replace(/[, ]/g, "")), rest = t.slice(m.index + m[0].length);
    const pw = m[0] === "10" && rest.match(/^(?:\^\s*(-?\d+(?:\.\d+)?)|(⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+))/);         // a bare power of ten: 10⁻⁹ or 10^6.5
    if (pw) { v = Math.pow(10, pw[1] != null ? +pw[1] : (pw[2][0] === "⁻" ? -1 : 1) * +[...pw[2].replace("⁻", "")].map(c => SUP.indexOf(c)).join("")); rest = rest.slice(pw[0].length); }
    const ex = rest.match(/^\s*(?:[×x*]\s*10\s*(?:\^\s*(-?\d+)|(⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+))|[eE]([-+]?\d+))/);
    if (ex) { const p = ex[1] != null ? +ex[1] : ex[3] != null ? +ex[3] : (ex[2][0] === "⁻" ? -1 : 1) * +[...ex[2].replace("⁻", "")].map(c => SUP.indexOf(c)).join(""); v *= Math.pow(10, p); rest = rest.slice(ex[0].length); }
    const wd = rest.match(/^\s*(thousand|million|billion|trillion)\b/i);    // "1 million K"
    if (wd) { v *= { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12 }[wd[1].toLowerCase()]; rest = rest.slice(wd[0].length); }
    const pm = !wd && rest.match(/^\s*([pnμµumkMG])(?=[A-Za-zΩ°])/);
    if (pm) v *= PRE[pm[1]];
    return isFinite(v) ? { v, unit: rest } : null;
  }
  // what was typed, in the units on display unless a unit was typed too ("2.2", "2.2 mF" and "1e-6" all work)
  function typedVal(raw, shown) {
    const q = parseVal(raw); if (!q) return null;
    if (/[A-Za-zμµΩ°%£$€]/.test(q.unit)) return q;
    const s = parseVal(shown); return parseVal(raw + (s ? " " + s.unit.trim() : ""));
  }
  function invertSlider(lo, hi, st, g, target) {
    const n = Math.max(1, Math.round((hi - lo) / st)), pos = i => +(lo + i * st).toFixed(10);
    let e0 = 0, e1 = n;                                                       // ends may show words ("off"): step in to the first numbers
    while (e0 < n && g(pos(e0)) == null && e0 < 60) e0++;
    while (e1 > e0 && g(pos(e1)) == null && n - e1 < 60) e1--;
    const a = g(pos(e0)), b = g(pos(e1));
    if (a == null || b == null || a === b) return null;
    const up = b > a;
    if (up ? target < a : target > a) return pos(e0 > 0 ? 0 : e0);
    if (up ? target > b : target < b) return pos(e1 < n ? n : e1);
    let i0 = e0, i1 = e1, v0 = a, v1 = b;
    while (i1 - i0 > 1) { const im = (i0 + i1) >> 1, vm = g(pos(im)); if (vm == null) break; if ((vm < target) === up) { i0 = im; v0 = vm; } else { i1 = im; v1 = vm; } }
    return Math.abs(v0 - target) <= Math.abs(v1 - target) ? pos(i0) : pos(i1);
  }
  // try every position (cheap here: only the format function runs) and take the closest display; ties go to the one nearest the current setting
  function nearestSlider(lo, hi, st, g, target, cur) {
    const n = Math.max(1, Math.round((hi - lo) / st)); if (n > 20000) return invertSlider(lo, hi, st, g, target);
    let best = null, be = Infinity, bd = Infinity;
    for (let i = 0; i <= n; i++) { const p = +(lo + i * st).toFixed(10), v = g(p); if (v == null) continue; const e = Math.abs(v - target), d = Math.abs(p - cur); if (e < be - 1e-12 * Math.abs(target) || (Math.abs(e - be) <= 1e-12 * Math.abs(target) && d < bd)) { best = p; be = e; bd = d; } }
    return best;
  }
  const scratch = document.createElement("div");
  const textOf = html => { scratch.innerHTML = html; scratch.querySelectorAll("sup").forEach(x => x.replaceWith("^" + x.textContent)); return scratch.textContent; };
  function slider(parent, o) {
    const w = $("div", "k-ctl"), lab = $("label"), name = $("span", "", o.label), val = $("b", "k-typein"), inp = $("input");
    inp.type = "range"; inp.min = o.min; inp.max = o.max; inp.step = o.step || 1; inp.value = o.value;
    const fmt = o.fmt || (v => sig(v, 4) + (o.unit ? " " + o.unit : ""));
    const show = () => val.innerHTML = fmt(+inp.value);
    lab.append(name, val); w.append(lab, inp); if (o.tip) w.append($("small", "", o.tip)); parent.append(w); show();
    inp.addEventListener("input", () => { show(); o.on && o.on(+inp.value); });
    // click the value (or Tab to it and press Enter) to type one
    const g = p => { let q = null; try { q = parseVal(textOf(fmt(p))); } catch (e) { } return q ? q.v : null; };
    let numeric = true; try { const ends = [+o.min, (+o.min + +o.max) / 2, +o.max].map(g).filter(v => v != null); numeric = new Set(ends).size > 1; } catch (e) { }
    if (!numeric) val.classList.remove("k-typein"); else { val.tabIndex = 0; val.title = "Click to type a value"; }
    function edit() {
      if (w.querySelector(".k-typebox")) return;
      const shown = textOf(val.innerHTML), box = $("input", "k-typebox"); box.type = "text"; box.value = shown.trim(); box.setAttribute("aria-label", "Type a value for " + o.label);
      val.style.display = "none"; val.after(box); box.focus(); box.select(); let done = false;
      const finish = ok => {
        if (done) return; done = true; const raw = box.value.trim(); box.remove(); val.style.display = "";
        if (!ok || !raw || raw === shown.trim()) return; const t = typedVal(raw, shown); if (!t) return;
        const p = nearestSlider(+o.min, +o.max, +(o.step || 1), g, t.v, +inp.value); if (p == null) return;
        inp.value = p; show(); o.on && o.on(+inp.value);
      };
      box.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Enter") finish(true); if (e.key === "Escape") finish(false); });
      box.addEventListener("blur", () => finish(true)); box.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); });
    }
    if (numeric) val.addEventListener("click", e => { e.preventDefault(); edit(); });
    if (numeric) val.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); edit(); } });
    return { el: w, get value() { return +inp.value; }, set(v, fire) { inp.value = v; show(); if (fire) o.on && o.on(+inp.value); } };
  }
  function seg(parent, o) {
    const w = $("div", "k-ctl"); if (o.label) w.append($("label", "", `<span>${o.label}</span>`));
    const row = $("div", "k-seg"); w.append(row); if (o.tip) w.append($("small", "", o.tip)); parent.append(w);
    let value = o.value; const btns = [];
    const paint = () => btns.forEach(([v, b]) => b.classList.toggle("on", v === value));
    for (const [v, label, title] of o.options) { const b = $("button", "k-btn", label); if (title) b.title = title; b.onclick = () => { value = v; paint(); o.on && o.on(v); }; row.append(b); btns.push([v, b]); }
    paint();
    return { el: w, get value() { return value; }, set(v, fire) { value = v; paint(); if (fire) o.on && o.on(v); } };
  }
  function toggle(parent, o) {
    const w = $("div", "k-toggle" + (o.value ? " on" : ""), `<i></i><span>${o.label}</span>`); parent.append(w); let value = !!o.value;
    w.onclick = () => { value = !value; w.classList.toggle("on", value); o.on && o.on(value); };
    return { el: w, get value() { return value; }, set(v, fire) { value = !!v; w.classList.toggle("on", value); if (fire) o.on && o.on(value); } };
  }
  function btn(parent, label, on, cls) { const b = $("button", "k-btn " + (cls || ""), label); b.onclick = on; parent.append(b); return b; }
  function row(parent) { const r = $("div", "k-row"); parent.append(r); return r; }
  function readout(parent, items) { // small tiles of live numbers
    const g = $("div", "k-read"), map = {}; parent.append(g);
    for (const [id, label] of items) { const d = $("div", "", `<span>${label}</span><b>–</b>`); g.append(d); map[id] = d.lastChild; }
    return { el: g, set(id, v) { if (map[id].textContent !== String(v)) map[id].innerHTML = v; } };
  }
  function note(parent, html) { const s = $("small", "", html); s.style.cssText = "display:block;color:var(--muted);margin:-2px 0 10px;font-size:12px;line-height:1.35"; parent.append(s); return s; }

  // ---- A canvas that stays sharp on high-DPI screens and follows its container's size ----
  function canvas(parent, onresize) {
    const cv = $("canvas"); parent.append(cv); const c = { el: cv, ctx: cv.getContext("2d"), w: 1, h: 1, dpr: 1 };
    const fit = () => {
      const w = parent.clientWidth, h = parent.clientHeight; if (!w || !h) return;
      c.dpr = Math.min(window.devicePixelRatio || 1, 2); c.w = w; c.h = h; cv.width = Math.round(w * c.dpr); cv.height = Math.round(h * c.dpr);
      c.ctx.setTransform(c.dpr, 0, 0, c.dpr, 0, 0); onresize && onresize(c);
    };
    new ResizeObserver(fit).observe(parent); fit(); return c;
  }
  // Pointer handling in the element's own pixel coordinates
  function pointer(el, h) {
    const pos = e => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, e }; };
    let down = false;
    el.addEventListener("pointerdown", e => { down = true; el.setPointerCapture(e.pointerId); h.down && h.down(pos(e)); });
    el.addEventListener("pointermove", e => { const p = pos(e); if (down) h.drag && h.drag(p); else h.hover && h.hover(p); });
    const up = e => { if (down) { down = false; h.up && h.up(pos(e)); } };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", e => h.leave && h.leave(pos(e)));
    el.addEventListener("contextmenu", e => e.preventDefault());
  }

  // ---- Charts ----
  const charts = new Set();
  function niceTicks(a, b, n) {
    const span = (b - a) || 1, raw = span / n, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    const step = (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p, t = [];
    for (let v = Math.ceil(a / step - 1e-9) * step; v <= b + step * 1e-6; v += step) t.push(Math.abs(v) < step * 1e-9 ? 0 : v);
    return { t, step };
  }
  // tick labels: very big or very small numbers in standard form, with enough digits that neighbouring ticks differ (2.4e+5, 2.6e+5…)
  const tickFmt = (v, step) => { const a = Math.abs(v); if (a >= 1e5 || (a > 0 && a < 1e-3)) return v.toExponential(clamp(Math.floor(Math.log10(a) + 1e-9) - Math.floor(Math.log10(step) + 1e-9), 0, 4)); return v.toFixed(clamp(-Math.floor(Math.log10(step) + 1e-9), 0, 4)); };
  /* chart(parent,{title,xLabel,yLabel,xMin,xMax,yMin,yMax,yZero})  then  .draw(series, extra)
     series: [{pts:[[x,y(,err)]...], type:"line"|"dots"|"bars"|"area"|"err", color, label, dash, width, r, alpha, fillAlpha (area fill, default .22; 1 for solid stacked areas)}]
     extra:  {xMin..yMax overrides, vlines:[{x,color,label,dash}], hlines:[{y,color,label,dash,at: "right"|"mid"|"left"}], bands:[{x0,x1,color}]} */
  function chart(parent, o = {}) {
    const wrap = $("div", "k-chart"), cv = $("canvas"); wrap.append(cv); parent.append(wrap);
    const ctx = cv.getContext("2d"); let last = [[], {}];
    const api = { el: wrap, opts: o, draw(series, extra) { last = [series || [], extra || {}]; render(); }, redraw: () => render(), map: null };
    function render() {
      const W = wrap.clientWidth, H = wrap.clientHeight; if (W < 40 || H < 40) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      const [series, ex] = last, q = Object.assign({}, o, ex);
      const text = cssVar("--text"), muted = cssVar("--muted"), grid = cssVar("--grid");
      // work out the axis ranges from the data unless they are fixed
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const s of series) for (const p of s.pts) { if (p[1] == null || !isFinite(p[1]) || !isFinite(p[0])) continue; const e = p[2] || 0, hw = s.type === "bars" ? (s.w || 0) / 2 : 0; if (p[0] - hw < x0) x0 = p[0] - hw; if (p[0] + hw > x1) x1 = p[0] + hw; if (p[1] - e < y0) y0 = p[1] - e; if (p[1] + e > y1) y1 = p[1] + e; }
      for (const l of q.hlines || []) { if (l.y < y0) y0 = l.y; if (l.y > y1) y1 = l.y; }
      if (!isFinite(x0)) { x0 = 0; x1 = 1; } if (!isFinite(y0)) { y0 = 0; y1 = 1; }
      if (q.yZero || series.some(s => s.type === "bars")) { y0 = Math.min(0, y0); y1 = Math.max(0, y1); }
      const py = (y1 - y0) * 0.08 || Math.abs(y1) * 0.1 || 1; if (q.yMin == null && y0 !== 0) y0 -= py; if (q.yMax == null) y1 += py;
      if (x1 === x0) { x0 -= 0.5; x1 += 0.5; }
      if (q.xMin != null) x0 = q.xMin; if (q.xMax != null) x1 = q.xMax; if (q.yMin != null) y0 = q.yMin; if (q.yMax != null) y1 = q.yMax;
      const R = 12, T = 24, B = q.xLabel ? 34 : 22, ph = H - T - B, yt = niceTicks(y0, y1, Math.max(2, Math.floor(ph / 28)));
      ctx.font = "11px Segoe UI,system-ui,sans-serif"; let yw = 0; for (const v of yt.t) yw = Math.max(yw, ctx.measureText(q.yFmt ? q.yFmt(v) : tickFmt(v, yt.step)).width);
      const L = Math.max(54, Math.ceil(yw) + 26), pw = W - L - R;   // the left margin widens if the tick labels are long, so they never cover the axis title
      const X = x => L + (x - x0) / (x1 - x0) * pw, Y = y => T + ph - (y - y0) / (y1 - y0) * ph;
      api.map = { X, Y, x0, x1, y0, y1, L, T, pw, ph };
      ctx.font = "11px Segoe UI,system-ui,sans-serif"; ctx.lineWidth = 1;
      for (const b of q.bands || []) { ctx.fillStyle = b.color; ctx.fillRect(X(Math.max(x0, b.x0)), T, X(Math.min(x1, b.x1)) - X(Math.max(x0, b.x0)), ph); }
      const xt = niceTicks(x0, x1, Math.max(2, Math.floor(pw / 70)));
      ctx.strokeStyle = grid; ctx.fillStyle = muted; ctx.beginPath();
      ctx.textAlign = "center"; ctx.textBaseline = "top";
      for (const v of xt.t) { const x = Math.round(X(v)) + .5; ctx.moveTo(x, T); ctx.lineTo(x, T + ph); ctx.fillText(q.xFmt ? q.xFmt(v) : tickFmt(v, xt.step), x, T + ph + 4); }
      ctx.textAlign = "right"; ctx.textBaseline = "middle";
      for (const v of yt.t) { const y = Math.round(Y(v)) + .5; ctx.moveTo(L, y); ctx.lineTo(L + pw, y); ctx.fillText(q.yFmt ? q.yFmt(v) : tickFmt(v, yt.step), L - 5, y); }
      ctx.stroke(); ctx.strokeStyle = muted; ctx.strokeRect(L + .5, T + .5, pw, ph);
      if (q.xLabel) { ctx.textAlign = "center"; ctx.textBaseline = "bottom"; ctx.fillText(q.xLabel, L + pw / 2, H - 3); }
      if (q.yLabel) { ctx.save(); ctx.translate(11, T + ph / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(q.yLabel, 0, 0); ctx.restore(); }
      ctx.save(); ctx.beginPath(); ctx.rect(L, T, pw, ph); ctx.clip();
      series.forEach((s, i) => {
        const c = s.color || col(i); ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = s.width || 1.8; ctx.setLineDash(s.dash || []); ctx.globalAlpha = s.alpha == null ? 1 : s.alpha;
        const P = s.pts;
        if (s.type === "bars") { const w = Math.max(1, Math.abs(X(s.w || 1) - X(0)) - 1); for (const p of P) { const yy = Y(p[1]); ctx.fillRect(X(p[0]) - w / 2, Math.min(yy, Y(0)), w, Math.abs(Y(0) - yy)); } }
        else if (s.type === "dots" || s.type === "err") {
          const r = s.r || 3;
          for (const p of P) { if (p[1] == null || !isFinite(p[1])) continue; const x = X(p[0]), y = Y(p[1]); if (s.type === "err" && p[2]) { const e = Math.abs(Y(p[1] + p[2]) - y); ctx.beginPath(); ctx.moveTo(x, y - e); ctx.lineTo(x, y + e); ctx.moveTo(x - 4, y - e); ctx.lineTo(x + 4, y - e); ctx.moveTo(x - 4, y + e); ctx.lineTo(x + 4, y + e); ctx.stroke(); } ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); }
        } else {
          ctx.beginPath(); let pen = false;   // a missing value (null, NaN) leaves a gap in the line
          for (const p of P) { if (p[1] == null || !isFinite(p[1])) { pen = false; continue; } const x = X(p[0]), y = Y(p[1]); pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true; }
          if (s.type === "area" && P.length) { ctx.stroke(); ctx.lineTo(X(P[P.length - 1][0]), Y(Math.max(y0, 0))); ctx.lineTo(X(P[0][0]), Y(Math.max(y0, 0))); ctx.globalAlpha *= s.fillAlpha == null ? .22 : s.fillAlpha; ctx.fill(); } else ctx.stroke();
        }
        ctx.setLineDash([]); ctx.globalAlpha = 1;
      });
      for (const l of q.vlines || []) { ctx.strokeStyle = l.color || muted; ctx.setLineDash(l.dash || [5, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X(l.x), T); ctx.lineTo(X(l.x), T + ph); ctx.stroke(); ctx.setLineDash([]); if (l.label) { ctx.fillStyle = l.color || muted; ctx.textAlign = X(l.x) > L + pw * .7 ? "right" : "left"; ctx.textBaseline = "top"; ctx.fillText(l.label, X(l.x) + (ctx.textAlign === "right" ? -5 : 5), T + 4 + (l.row || 0) * 13); } }
      for (const l of q.hlines || []) { ctx.strokeStyle = l.color || muted; ctx.setLineDash(l.dash || [5, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(L, Y(l.y)); ctx.lineTo(L + pw, Y(l.y)); ctx.stroke(); ctx.setLineDash([]); if (l.label) { /* at: "right" (default), "mid" or "left" along the line, so labels of close lines don't overlap; a label too near the top goes under its line */ const at = l.at || "right", lx = at === "left" ? L + 5 : at === "mid" ? L + pw / 2 : L + pw - 5, low = Y(l.y) - 13 < T; ctx.fillStyle = l.color || muted; ctx.textAlign = at === "left" ? "left" : at === "mid" ? "center" : "right"; ctx.textBaseline = low ? "top" : "bottom"; ctx.fillText(l.label, lx, Y(l.y) + (low ? 2 : -2)); } }
      ctx.restore();
      // title on the left, legend on the right
      ctx.textBaseline = "middle"; ctx.textAlign = "left"; ctx.fillStyle = text; ctx.font = "11px Segoe UI,system-ui,sans-serif"; let lx = W - R;
      for (let i = series.length - 1; i >= 0; i--) { const s = series[i]; if (!s.label) continue; const w = ctx.measureText(s.label).width; lx -= w; ctx.fillStyle = muted; ctx.fillText(s.label, lx, 12); lx -= 12; ctx.fillStyle = s.color || col(i); ctx.fillRect(lx, 8, 8, 8); lx -= 10; }
      if (q.title) { // the title gives way (with an ellipsis) if the legend needs the room
        ctx.font = "600 12px Segoe UI,system-ui,sans-serif"; ctx.fillStyle = text; let t = q.title; const room = lx - L - 8;
        if (ctx.measureText(t).width > room) { while (t.length > 3 && ctx.measureText(t + "…").width > room) t = t.slice(0, -1); t = t.length > 3 ? t + "…" : ""; }
        ctx.fillText(t, L, 12);
      }
    }
    new ResizeObserver(render).observe(wrap); charts.add(api); return api;
  }
  function histogram(vals, bins, lo, hi) { // returns bar points [centre, count] and the bin width
    if (lo == null) lo = Math.min(...vals); if (hi == null) hi = Math.max(...vals); if (hi === lo) { hi += .5; lo -= .5; }
    const w = (hi - lo) / bins, c = new Array(bins).fill(0);
    for (const v of vals) { const i = Math.floor((v - lo) / w); if (i >= 0 && i <= bins) c[Math.min(i, bins - 1)]++; }
    return { pts: c.map((n, i) => [lo + (i + .5) * w, n]), w };
  }

  // ---- The page frame ----

  let K_last = null;
  /* ---- Worksheets ----
     worksheetDoc(o, picks, opt) returns a printable HTML page: one A4 sheet per investigation card (o.missions) and per batch
     experiment (o.batch), then teacher notes. picks = [{ kind: "m" | "b", item }]. opt = { file, teacher, results: { [batch title]: summary } } */
  const wsCSS = `body{font:14px/1.45 "Segoe UI",system-ui,sans-serif;color:#111;margin:0;background:#eee}.sheet{background:#fff;width:186mm;min-height:270mm;margin:12px auto;padding:12mm;box-sizing:border-box;page-break-after:always}
  .top{display:flex;justify-content:space-between;color:#555;font-size:12px;border-bottom:1px solid #999;padding-bottom:4px}h1{font-size:20px;margin:10px 0 4px}h2{font-size:15px;margin:16px 0 6px;color:#14467a}.tag{font-size:11px;border:1px solid #14467a;border-radius:9px;padding:0 6px;color:#14467a;vertical-align:middle}
  .q{background:#eef4fb;border-left:4px solid #14467a;padding:8px 10px}.lines div{border-bottom:1px solid #aaa;height:26px}.box{border:1px solid #aaa;height:110px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #888;padding:4px 6px;height:24px;text-align:center;font-size:13px}th{background:#f2f2f2}
  ol{margin:4px 0 4px 20px;padding:0}.bar{position:sticky;top:0;background:#14467a;color:#fff;padding:8px 16px;display:flex;gap:12px;align-items:center}.bar button{font:inherit;padding:4px 12px;cursor:pointer}.note{background:#fafafa;border:1px solid #ccc;padding:8px 10px;margin:8px 0}
  .grid{height:200px;border:1px solid #888;background-image:linear-gradient(#ddd 1px,transparent 1px),linear-gradient(90deg,#ddd 1px,transparent 1px);background-size:20px 20px;position:relative}
  @media print{body{background:#fff}.bar{display:none}.sheet{margin:0;width:auto;min-height:0}}`;
  const wsLines = n => `<div class="lines">${"<div></div>".repeat(n)}</div>`;
  function worksheetDoc(o, picks, opt = {}) {
    const file = opt.file || (location.pathname.split("/").pop() || "the simulation"), nM = (o.missions || []).length, nB = (o.batch || []).length;
    const tagA = x => x.lvl === "adv" ? ' <span class="tag">A level</span>' : "", head = (k, n, of) => `<div class="top"><span>${o.title} · ${k} ${n} of ${of}</span><span>Name ____________________ &nbsp; Date __________</span></div>`;
    const sheets = picks.map(({ kind, item: x }) => {
      if (kind === "m") {
        const n = o.missions.indexOf(x) + 1;
        return `<div class="sheet">${head("Investigation", n, nM)}<h1>${x.title}${tagA(x)}</h1>
<h2>1 · Set it up</h2><ol><li>Open <b>${file}</b>${x.lvl === "adv" ? " and choose <b>Advanced (A level)</b> in the Controls tab" : ""}.</li><li>Open the <b>Investigate</b> tab and press <b>Set it up ▸</b> on “${x.title}”. It sets everything up for you.</li><li>You can still change the controls afterwards to test your ideas.</li></ol>
<h2>2 · The question</h2><div class="q">${x.q}</div>
<h2>3 · Predict</h2><p>Before you watch, write what you think will happen, and why.</p>${wsLines(3)}
<h2>4 · Observe and record</h2><p>Watch the simulation and try the controls. Record what you changed, what you saw and any readings (from the Readings panel or the graphs).</p>
<table><tr><th style="width:30%">What I changed</th><th>What I saw or measured</th><th style="width:22%">Reading</th></tr>${"<tr><td></td><td></td><td></td></tr>".repeat(5)}</table>
<h2>5 · Answer the question</h2>${wsLines(4)}
<h2>6 · Explain</h2><p>Use the science to explain your answer. Open <b>The model</b> tab: which rule or assumption in the model causes what you saw? Would the real world behave the same way?</p>${wsLines(4)}</div>`;
      }
      const n = o.batch.indexOf(x) + 1, reps = x.reps || (x.xs ? 6 : 200);
      const rec = x.xs ? `<table><tr><th>${x.xLabel}</th><th>mean</th><th>SD</th><th>SE</th>${x.theory ? "<th>theory</th>" : ""}<th>difference from theory, in SEs</th></tr>${x.xs.map(v => `<tr><td>${v}</td><td></td><td></td><td></td>${x.theory ? "<td></td>" : ""}<td></td></tr>`).join("")}</table>`
        : `<table><tr><th>runs</th><th>mean</th><th>SD</th><th>SE</th><th>min</th><th>max</th>${x.theory != null ? "<th>theory</th>" : ""}</tr><tr><td></td><td></td><td></td><td></td><td></td><td></td>${x.theory != null ? "<td></td>" : ""}</tr></table><p>Sketch the histogram:</p><div class="grid"></div>`;
      return `<div class="sheet">${head("Batch experiment", n, nB)}<h1>${x.title}</h1>
<h2>1 · Set it up</h2><ol><li>Open <b>${file}</b> and press <b>📊 Batch run</b>.</li><li>Click the experiment “${x.title}”. It sets everything up for you.</li><li>Press <b>▶ Run</b> and wait for it to finish (${x.xs ? `${x.xs.length} settings × ${reps} runs` : `${reps} runs`}).</li></ol>
<div class="q"><b>${x.question}</b>${x.how ? `<br><small>${x.how}</small>` : ""}</div>
<h2>2 · Predict before you run it</h2><p>${x.xs ? `How do you think <b>${x.yLabel}</b> will change as <b>${x.xLabel}</b> goes from ${x.xs[0]} to ${x.xs[x.xs.length - 1]}? Sketch your prediction, then give your reason.` : `What average do you expect for <b>${x.yLabel}</b>? Will every run give the same answer? Give your reason.`}</p>${x.xs ? `<div class="grid" style="height:150px"></div>` : ""}${wsLines(2)}
<h2>3 · Record the results</h2><p>Copy the numbers from the table under the graph${x.theory != null ? " (theory: " + (x.theoryLabel || "the theory line") + ")" : ""}.</p>${rec}
<h2>4 · Think about it</h2><ol><li>Does the simulation agree with the theory${x.theory == null ? " (or with your prediction)" : ""}? Use the difference in standard errors (or how close the points are to the line) to say how well.${wsLines(2)}</li>
<li>Why don't all the runs give the same answer? What would happen to the standard error with four times as many runs?${wsLines(2)}</li>
<li>Open <b>The model</b> tab. Name one simplification that could make the model differ from real life.${wsLines(2)}</li></ol></div>`;
    });
    let notes = "";
    if (opt.teacher !== false) {
      notes = `<div class="sheet"><div class="top"><span>${o.title} · Teacher notes</span><span>${file}</span></div><h1>Teacher notes</h1>` + picks.map(({ kind, item: x }) => {
        if (kind === "m") return `<h2>Investigation ${o.missions.indexOf(x) + 1}: ${x.title}${tagA(x)}</h2><div class="note"><b>What to look for:</b> ${x.hint || "–"}</div>`;
        const r = opt.results && opt.results[x.title], th = x.theory == null ? "" : x.xs ? x.xs.map(v => `${v}: ${sig(x.theory(v))}`).join(" · ") : sig(+x.theory);
        return `<h2>Batch experiment ${o.batch.indexOf(x) + 1}: ${x.title}</h2><div class="note">${x.note || ""}${th ? `<br><b>Theory (${x.theoryLabel || "theory"}):</b> ${th}` : ""}${r ? `<br><b>Result from a test run:</b> ${r}` : ""}</div>`;
      }).join("") + `</div>`;
    }
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${o.title} – worksheets</title><style>${wsCSS}</style></head><body><div class="bar"><b>${o.title} – worksheets</b><span>${picks.length} sheet${picks.length > 1 ? "s" : ""}${opt.teacher !== false ? ", then teacher notes" : ""}. Print, or save as PDF.</span><button onclick="print()">🖨 Print</button></div>${sheets.join("")}${notes}</body></html>`;
  }
  // run one batch experiment straight through (fixed seeds) and summarise it, for teacher notes
  function batchSummary(e, seed0 = 12345) {
    const rows = []; let i = 0;
    if (e.xs) { for (let r = 0; r < (e.reps || 6); r++) for (const x of e.xs) { const y = e.run(x, rng(seed0 + (i++) * 101), rng(seed0 + 7919 * (r + 1))); if (y != null && isFinite(y)) rows.push([x, +y]); } return e.xs.map(x => { const g = rows.filter(q => q[0] === x).map(q => q[1]); return g.length ? `${x}: ${sig(mean(g))} ± ${sig(se(g))}` : `${x}: –`; }).join(" · ") + ` (mean ± SE, ${e.reps || 6} runs each)`; }
    for (let r = 0; r < (e.reps || 200); r++) { const y = e.run(0, rng(seed0 + (i++) * 101)); if (y != null && isFinite(y)) rows.push(+y); }
    return `mean ${sig(mean(rows))}, SD ${sig(sd(rows))}, SE ${sig(se(rows))} from ${rows.length} runs`;
  }
  function openDoc(html, name) { const w = window.open("", "_blank"); if (w) { w.document.open(); w.document.write(html); w.document.close(); } else download(name, html); }
  // ---- Sound (Web Audio). Pages that ask for it (app option `sound`) get a 🔇/🔊 button in the header.
  //      It is OFF until someone presses it, so a room full of laptops stays quiet; nothing plays while it is off.
  //      tone(f, {dur, vol, type, at, glide}) plays a note; noise({dur, vol, filter, freq, at}) a hiss, thump or rumble;
  //      click() a Geiger-style tick; hum() a continuous tone you retune every frame (it fades out if not updated). ----
  const sound = (() => {
    let ctx = null, master = null, on = false, buf = null; const live = new Set(), hums = [], fns = [];
    const ready = () => on && ctx && ctx.state === "running";
    async function enable(v) {
      on = !!v;
      if (on) { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (!master) { master = ctx.createGain(); master.gain.value = 0.7; master.connect(ctx.destination); } await ctx.resume(); } catch (e) { on = false; } }
      else stop();
      fns.forEach(f => f(on));
    }
    const track = n => { live.add(n); n.onended = () => live.delete(n); };
    function tone(f, o = {}) {
      if (!ready() || !(f > 15) || f > ctx.sampleRate / 2) return;
      const t = ctx.currentTime + 0.01 + (o.at || 0), dur = o.dur || 0.3, vol = o.vol == null ? 0.3 : o.vol, a = Math.min(o.attack || 0.008, dur / 2);
      const osc = ctx.createOscillator(), g = ctx.createGain(); osc.type = o.type || "sine"; osc.frequency.setValueAtTime(f, t); if (o.glide) osc.frequency.exponentialRampToValueAtTime(Math.max(16, o.glide), t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      osc.connect(g); g.connect(master); osc.start(t); osc.stop(t + dur + 0.02); track(osc);
    }
    function noise(o = {}) {
      if (!ready()) return;
      if (!buf) { buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const t = ctx.currentTime + 0.01 + (o.at || 0), dur = o.dur || 0.2, vol = o.vol == null ? 0.3 : o.vol, a = Math.min(o.attack || 0.004, dur / 2);
      const src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = buf; src.loop = true;
      fl.type = o.filter || "lowpass"; fl.frequency.value = o.freq || 1000; if (o.sweep) fl.frequency.exponentialRampToValueAtTime(o.sweep, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      src.connect(fl); fl.connect(g); g.connect(master); src.start(t, Math.random()); src.stop(t + dur + 0.02); track(src);
    }
    const click = (o = {}) => noise({ dur: 0.012, vol: o.vol == null ? 0.5 : o.vol, filter: "highpass", freq: 1800, at: o.at });
    function hum(type = "sine") {
      let osc = null, g = null, last = 0;
      const h = {
        set(f, vol = 0.15) { if (!ready()) { h.kill(); return; } if (!osc) { osc = ctx.createOscillator(); g = ctx.createGain(); osc.type = type; g.gain.value = 0; osc.connect(g); g.connect(master); osc.start(); } const t = ctx.currentTime; osc.frequency.setTargetAtTime(Math.max(16, f), t, 0.02); g.gain.setTargetAtTime(vol, t, 0.04); last = performance.now(); },
        kill() { if (osc) { try { g.gain.setTargetAtTime(0, ctx.currentTime, 0.03); osc.stop(ctx.currentTime + 0.25); } catch (e) { } osc = null; } },
        stale() { return osc && performance.now() - last > 250; }
      };
      hums.push(h); return h;
    }
    function stop() { for (const n of live) { try { n.stop(); } catch (e) { } } live.clear(); hums.forEach(h => h.kill()); }
    setInterval(() => hums.forEach(h => { if (h.stale()) h.kill(); }), 200);    // a hum nobody is updating (paused, other view) fades away
    document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
    return { enable, ready, tone, noise, click, hum, stop, get on() { return on; }, onChange: f => fns.push(f) };
  })();
  /* ---- WebGL helper (K.gl) ----
     A small, stable toolkit so that simulations can draw with the graphics card without re-writing the same boilerplate.
     Shaders are written in GLSL ES 1.00 ("precision mediump float; attribute/varying/gl_FragColor"), which runs on both
     WebGL2 and WebGL1. Everything is documented in tools/kit/README.md ("WebGL").
       K.gl.create(parent, { dprMax, alpha, antialias, onResize, message, fallback, onLost })  → view { el, gl, gl2, w, h, dpr, ok }  (or ok: false + a message)
       K.gl.program(gl, vertexSrc, fragmentSrc)   → program with .use() and .set({ uName: value, uTex: texture })
       K.gl.quad(gl)                              → full-screen quad: q.draw(program)  (vertex shader: K.gl.QUAD_VS, gives vUv)
       K.gl.floatType(gl, { blend })              → the best renderable float format: { type, internal, format, kind: "float"|"half"|"byte" }
       K.gl.target(gl, w, h, { float, blend, filter, wrap, data }) → one texture + framebuffer
       K.gl.pingpong(gl, w, h, opts)              → { read, write, swap(), w, h, kind }  (step a grid simulation on the GPU)
       K.gl.points(gl, { aName: size, ... })      → geometry: g.set("aName", Float32Array), g.draw(program, count, mode)
       K.gl.screenshot(name, canvases…)           → saves the canvases, layered in order, as one PNG file */
  const glKit = (() => {
    const QUAD_VS = `attribute vec2 aPos; varying vec2 vUv; void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;
    function noGL(parent, msg) {
      const d = $("div", "k-nogl", msg || "<b>This view needs WebGL</b>, which this browser or computer has switched off.<br>Try Chrome or Edge, and check that “Use graphics acceleration” is on in the browser's settings. The Batch run still works.");
      d.style.cssText = "position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:30px;color:var(--muted);font-size:14px;line-height:1.5;z-index:1";
      parent.append(d); return d;
    }
    // a small note in the corner of the stage (not blocking it), e.g. when a page falls back to its 2D drawing; "" hides it
    function notice(parent, html) {
      let n = parent.querySelector(":scope > .k-glnote");
      if (!n) { n = $("div", "k-glnote"); n.style.cssText = "position:absolute;left:10px;bottom:10px;z-index:3;max-width:55%;padding:4px 9px;border-radius:6px;background:rgba(8,12,24,.8);color:#ffcf8a;font-size:11.5px;line-height:1.35;pointer-events:none"; parent.append(n); }
      n.innerHTML = html || ""; n.style.display = html ? "" : "none"; return n;
    }
    // a WebGL canvas that fills its parent, follows its size and stays sharp (up to dprMax device pixels per CSS pixel)
    function create(parent, o = {}) {
      const el = $("canvas"); parent.append(el);
      const attrs = { alpha: !!o.alpha, antialias: o.antialias !== false, preserveDrawingBuffer: true, premultipliedAlpha: false, powerPreference: "high-performance" };
      let gl = null, gl2 = false;
      if (!o.webgl1) { try { gl = el.getContext("webgl2", attrs); gl2 = !!gl; } catch (e) { } }
      if (!gl) { try { gl = el.getContext("webgl", attrs) || el.getContext("experimental-webgl", attrs); } catch (e) { } }
      const v = { el, gl, gl2, ok: !!gl, w: 1, h: 1, dpr: 1, message: null };
      // o.fallback (html): the page can still draw without WebGL, so say so in a small corner note instead of covering the stage
      if (!gl) { el.style.display = "none"; v.message = o.fallback ? notice(parent, o.fallback) : noGL(parent, o.message); return v; }
      const fit = () => {
        const w = parent.clientWidth, h = parent.clientHeight; if (!w || !h) return;
        v.dpr = Math.min(window.devicePixelRatio || 1, o.dprMax || 1.5); v.w = w; v.h = h;
        const W = Math.round(w * v.dpr), H = Math.round(h * v.dpr); if (el.width !== W || el.height !== H) { el.width = W; el.height = H; }
        o.onResize && o.onResize(v);
      };
      v.resize = fit; new ResizeObserver(fit).observe(parent); fit();
      el.addEventListener("webglcontextlost", e => {
        e.preventDefault(); v.ok = false;
        if (o.fallback) { el.style.display = "none"; v.message = notice(parent, o.lostText || "The graphics card stopped (WebGL context lost): carrying on with the simpler drawing. Reload the page to get it back."); }
        else if (!v.message) v.message = noGL(parent, "<b>The graphics card stopped drawing this view.</b><br>Reload the page to start it again.");
        o.onLost && o.onLost(v);   // a page with a 2D fallback switches to it here
      });
      return v;
    }
    // compile and link, with readable errors (the offending line is printed with the message)
    function compile(gl, type, src) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(s) || "", m = /ERROR: \d+:(\d+)/.exec(log), lines = src.split("\n");
        const where = m ? `\n  line ${m[1]}: ${(lines[+m[1] - 1] || "").trim()}` : "";
        throw new Error(`K.gl: ${type === gl.VERTEX_SHADER ? "vertex" : "fragment"} shader did not compile: ${log.trim()}${where}`);
      }
      return s;
    }
    function program(gl, vs, fs) {
      const p = gl.createProgram(); gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
      gl.bindAttribLocation(p, 0, "aPos"); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("K.gl: shader program did not link: " + gl.getProgramInfoLog(p));
      // find every uniform and how to set it, so .set({ uTime: 1.5, uRes: [w, h], uTex: texture }) just works
      const U = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const info = gl.getActiveUniform(p, i), name = info.name.replace(/\[0\]$/, ""), loc = gl.getUniformLocation(p, info.name), t = info.type, arr = info.size > 1;
        const f = { [gl.FLOAT]: arr ? "1fv" : "1f", [gl.FLOAT_VEC2]: "2fv", [gl.FLOAT_VEC3]: "3fv", [gl.FLOAT_VEC4]: "4fv", [gl.INT]: arr ? "1iv" : "1i", [gl.BOOL]: "1i", [gl.INT_VEC2]: "2iv", [gl.FLOAT_MAT2]: "m2", [gl.FLOAT_MAT3]: "m3", [gl.FLOAT_MAT4]: "m4", [gl.SAMPLER_2D]: "tex" }[t] || "1f";
        U[name] = { loc, f };
      }
      const api = { prog: p, uniforms: U, gl };
      api.use = () => { gl.useProgram(p); return api; };
      api.set = vals => {
        gl.useProgram(p); let unit = 0;
        for (const k in U) if (U[k].f === "tex") U[k].unit = unit++;   // fixed texture units, in declaration order
        for (const k in vals) {
          const u = U[k]; if (!u) continue; const v = vals[k];          // a uniform the shader optimised away is quietly ignored
          if (u.f === "tex") { gl.activeTexture(gl.TEXTURE0 + u.unit); gl.bindTexture(gl.TEXTURE_2D, v && v.tex ? v.tex : v); gl.uniform1i(u.loc, u.unit); }
          else if (u.f === "m2" || u.f === "m3" || u.f === "m4") gl["uniformMatrix" + u.f[1] + "fv"](u.loc, false, v);
          else if (u.f === "1f") gl.uniform1f(u.loc, +v); else if (u.f === "1i") gl.uniform1i(u.loc, v === true ? 1 : v === false ? 0 : v | 0);
          else gl["uniform" + u.f](u.loc, v);
        }
        return api;
      };
      return api;
    }
    // two triangles covering the screen: every pixel runs the fragment shader once (grids, fractals, ray tracing)
    function quad(gl) {
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      return {
        draw(pr, target) {
          if (target !== undefined) bindTarget(gl, target);
          pr.use(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      };
    }
    // which floating-point textures can this card draw into? Checked once per context by actually trying.
    const fcache = new WeakMap();
    function floatType(gl, o = {}) {
      // o.blend: the target will be drawn into with blending (e.g. adding up particle deposits). 32-bit floats only blend
      // with EXT_float_blend, so without it the half-float format is chosen instead.
      const key = o.blend ? "b" : "n", c = fcache.get(gl) || {}; fcache.set(gl, c); if (c[key]) return c[key];
      const gl2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext, tries = [];
      if (gl2) {
        if (gl.getExtension("EXT_color_buffer_float")) tries.push({ type: gl.FLOAT, internal: gl.RGBA32F, format: gl.RGBA, kind: "float", linear: !!gl.getExtension("OES_texture_float_linear") }, { type: gl.HALF_FLOAT, internal: gl.RGBA16F, format: gl.RGBA, kind: "half", linear: true });
        else if (gl.getExtension("EXT_color_buffer_half_float")) tries.push({ type: gl.HALF_FLOAT, internal: gl.RGBA16F, format: gl.RGBA, kind: "half", linear: true });
      } else {
        if (gl.getExtension("OES_texture_float")) { gl.getExtension("WEBGL_color_buffer_float"); tries.push({ type: gl.FLOAT, internal: gl.RGBA, format: gl.RGBA, kind: "float", linear: !!gl.getExtension("OES_texture_float_linear") }); }
        const h = gl.getExtension("OES_texture_half_float"); if (h) { gl.getExtension("EXT_color_buffer_half_float"); tries.push({ type: h.HALF_FLOAT_OES, internal: gl.RGBA, format: gl.RGBA, kind: "half", linear: !!gl.getExtension("OES_texture_half_float_linear") }); }
      }
      let pick = { type: gl.UNSIGNED_BYTE, internal: gl.RGBA, format: gl.RGBA, kind: "byte", linear: true };
      for (const t of tries) {
        const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, t.internal, 4, 4, 0, t.format, t.type, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0);
        const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteTexture(tx);
        if (ok && (!o.blend || t.kind !== "float" || gl.getExtension("EXT_float_blend"))) { pick = t; break; }
      }
      c[key] = pick; return pick;
    }
    // a texture you can draw into (a framebuffer). opts: float (true = best float type), filter "nearest"|"linear", wrap "clamp"|"repeat", data (typed array to start from)
    function target(gl, w, h, o = {}) {
      const ft = o.float ? floatType(gl, o) : { type: gl.UNSIGNED_BYTE, internal: gl.RGBA, format: gl.RGBA, kind: "byte", linear: true };
      const tex = gl.createTexture(), fb = gl.createFramebuffer(), lin = o.filter === "linear" && ft.linear;
      const t = { tex, fb, w, h, kind: ft.kind, type: ft.type };
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, lin ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST);
      const wr = o.wrap === "repeat" ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr);
      t.upload = data => {   // data: Float32Array (float targets) or Uint8Array, 4 numbers per texel; half floats are converted for you
        gl.bindTexture(gl.TEXTURE_2D, tex);
        let d = data || null;
        if (d && ft.kind === "half") { gl.texImage2D(gl.TEXTURE_2D, 0, ft.internal, w, h, 0, ft.format, ft.type, toHalf(d)); return t; }
        if (d && ft.kind === "byte" && d instanceof Float32Array) { const b = new Uint8Array(d.length); for (let i = 0; i < d.length; i++) b[i] = Math.max(0, Math.min(255, Math.round(d[i] * 255))); d = b; }
        gl.texImage2D(gl.TEXTURE_2D, 0, ft.internal, w, h, 0, ft.format, ft.type, d); return t;
      };
      t.upload(o.data);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      t.read = (x = 0, y = 0, rw = w, rh = h) => {   // copy all of it (or a rectangle) back to the CPU. Slow: tests and occasional measurements only. Floats 0–1 for byte targets.
        bindTarget(gl, t); let out;
        if (ft.kind === "byte") { const b = new Uint8Array(4 * rw * rh); gl.readPixels(x, y, rw, rh, gl.RGBA, gl.UNSIGNED_BYTE, b); out = Float32Array.from(b, q => q / 255); }
        else { out = new Float32Array(4 * rw * rh); gl.readPixels(x, y, rw, rh, gl.RGBA, gl.FLOAT, out); }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); return out;
      };
      t.dispose = () => { gl.deleteTexture(tex); gl.deleteFramebuffer(fb); };
      return t;
    }
    function toHalf(f) {   // Float32Array → Uint16Array of half floats (used only when uploading starting data)
      const out = new Uint16Array(f.length), fv = new Float32Array(1), iv = new Uint32Array(fv.buffer);
      for (let i = 0; i < f.length; i++) { fv[0] = f[i]; const x = iv[0], s = (x >> 16) & 0x8000, e = ((x >> 23) & 0xff) - 112, m = x & 0x7fffff; out[i] = e <= 0 ? s : e >= 31 ? s | 0x7c00 : s | (e << 10) | (m >> 13); }
      return out;
    }
    // draw into a target (or null = the screen), with the viewport set to match
    function bindTarget(gl, t) { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null); if (t) gl.viewport(0, 0, t.w, t.h); else gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); }
    // two targets: read the old state from .read, draw the new state into .write, then swap()
    function pingpong(gl, w, h, o = {}) {
      const a = target(gl, w, h, o), b = target(gl, w, h, o);
      const pp = { read: a, write: b, w, h, kind: a.kind, swap() { const t = pp.read; pp.read = pp.write; pp.write = t; return pp; }, upload(d) { pp.read.upload(d); pp.write.upload(d); return pp; }, dispose() { a.dispose(); b.dispose(); } };
      return pp;
    }
    // points (or lines, triangles): one buffer per attribute, e.g. points(gl, { aPos: 3, aCol: 4 }); g.set("aPos", positions); g.draw(prog, n)
    function points(gl, layout) {
      const bufs = {};
      for (const k in layout) bufs[k] = { buf: gl.createBuffer(), size: typeof layout[k] === "number" ? layout[k] : layout[k].size, type: (layout[k].type) || gl.FLOAT, norm: !!layout[k].normalized, n: 0 };
      const g = {
        set(name, data, usage) { const b = bufs[name]; gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.bufferData(gl.ARRAY_BUFFER, data, usage || gl.DYNAMIC_DRAW); b.n = data.length / b.size; return g; },
        draw(pr, count, mode) {
          pr.use(); const used = [];
          for (const k in bufs) { const loc = gl.getAttribLocation(pr.prog, k); if (loc < 0) continue; const b = bufs[k]; gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, b.size, b.type, b.norm, 0, 0); used.push(loc); }
          const n = count == null ? Math.min(...Object.values(bufs).map(b => b.n)) : count;
          if (n > 0) gl.drawArrays(mode == null ? gl.POINTS : mode, 0, n);
          for (const loc of used) if (loc !== 0) gl.disableVertexAttribArray(loc);
          return g;
        }
      };
      return g;
    }
    // layer the canvases (WebGL first, then 2D labels on top) into one PNG and download it
    function screenshot(name, ...cvs) {
      cvs = cvs.flat().filter(Boolean).map(c => c.el || c); if (!cvs.length) return null;
      const W = cvs[0].width, H = cvs[0].height, out = document.createElement("canvas"); out.width = W; out.height = H; const x = out.getContext("2d");
      x.fillStyle = getComputedStyle(cvs[0].parentNode || document.body).backgroundColor || "#000"; x.fillRect(0, 0, W, H);
      for (const c of cvs) x.drawImage(c, 0, 0, W, H);
      if (cvs[0].clientWidth) labels.paintAll(x, cvs[0], W / cvs[0].clientWidth);   // sharp text labels (K.labels) are web text over the canvas: paint them in too
      const url = out.toDataURL("image/png");
      if (name !== false) { const a = $("a"); a.href = url; a.download = (name || "screenshot").replace(/\.png$/i, "") + ".png"; document.body.append(a); a.click(); a.remove(); }
      return url;
    }
    /* GLSL you can paste into a fragment shader (before main) to read a grid texture smoothly:
         vec4 bicubic(sampler2D t, vec2 n, vec2 p)   n = grid size in cells, p = position in cells (cell centres at 0, 1, 2…)
       Catmull-Rom interpolation of all four channels between cell centres (edges clamped), limited to the range
       of the four nearest cells so a sharp spike does not get dark or bright rings round it. */
    const BICUBIC = `vec4 kCell(sampler2D t, vec2 n, vec2 i) { return texture2D(t, (clamp(i, vec2(0.0), n - 1.0) + 0.5) / n); }
vec4 kCR(float t) { float t2 = t * t, t3 = t2 * t; return vec4(-0.5 * t3 + t2 - 0.5 * t, 1.5 * t3 - 2.5 * t2 + 1.0, -1.5 * t3 + 2.0 * t2 + 0.5 * t, 0.5 * t3 - 0.5 * t2); }
vec4 bicubic(sampler2D t, vec2 n, vec2 p) {
  vec2 i = floor(p), f = p - i; vec4 wx = kCR(f.x), wy = kCR(f.y), s = vec4(0.0);
  for (int y = 0; y < 4; y++) { vec4 row = vec4(0.0); for (int x = 0; x < 4; x++) row += wx[x] * kCell(t, n, i + vec2(float(x) - 1.0, float(y) - 1.0)); s += wy[y] * row; }
  vec4 a = kCell(t, n, i), b = kCell(t, n, i + vec2(1.0, 0.0)), c = kCell(t, n, i + vec2(0.0, 1.0)), d = kCell(t, n, i + 1.0);
  return clamp(s, min(min(a, b), min(c, d)), max(max(a, b), max(c, d)));
}
`;
    // draw into part of the screen: a rectangle in CSS pixels measured from the top left (as on a 2D canvas), e.g. a letterboxed picture
    function viewportRect(view, x, y, w, h) { const d = view.dpr, gl = view.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(Math.round(x * d), Math.round((view.h - y - h) * d), Math.round(w * d), Math.round(h * d)); }
    return { create, program, quad, floatType, target, pingpong, points, screenshot, bindTarget, viewportRect, noGL, notice, QUAD_VS, BICUBIC };
  })();
  // ---- K.fx: shared "look" helpers for 2D canvas pictures (no WebGL needed) ----
  /* Graphics cards are fast at copying a ready-made picture and slow at blurring, so the rule is: draw
     anything fancy (a glow, a shaded ball) ONCE into a small offscreen canvas, then stamp it with drawImage.
       K.fx.glow(colour, r)          a glowing dot sprite: bright core of radius r, soft halo about 3r
       K.fx.ball(colour, r)          a shaded sphere sprite, lit from the top left, with a soft contact shadow
       K.fx.stamp(ctx, sprite, x, y[, alpha, scale])   draw a sprite centred on (x, y)
       K.fx.sprite(key, w, h, paint) cache any picture you draw yourself: paint(ctx, w, h) runs once per key
       K.fx.layer(cv)                an offscreen canvas the same size as a K.canvas, for bloom or trails
       K.fx.bloom(ctx, layer, {blur, strength, w, h})   add a blurred copy of the layer on top ("light spill")
       K.fx.fade(layer, keep)        fade what is on a layer so moving things leave trails (keep 0.85 = long)
       K.fx.fadePath(ctx, pts, colour, {width, from, glow})  a trail that fades from its tail to its head
       K.fx.colormap(name)           a 256-step colour scale: "viridis", "magma", "inferno", "coolwarm", "ice"
       K.fx.ramp(stops)              your own colour scale from [[r,g,b], ...] stops
       K.fx.field(img, values, lo, hi, map[, alpha])   colour an ImageData from a grid of numbers
       K.fx.snap(v, lineWidth, dpr)  move a coordinate onto the pixel grid so thin lines stay crisp
       K.fx.vignette(ctx, w, h[, strength])  gently darken the corners to pull the eye to the middle
     Colours may be a CSS colour string or an [r, g, b] array. */
  const fx = (() => {
    const cache = new Map(), MAXC = 1200;
    const mk = (w, h) => { const cv = document.createElement("canvas"); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
    const dprNow = () => Math.min(window.devicePixelRatio || 1, 2);
    // turn any colour into [r, g, b] by letting the browser read it (cached, so this is cheap)
    const rgbCache = new Map(); let probe = null;
    function rgb(c) {
      if (Array.isArray(c)) return c; let v = rgbCache.get(c); if (v) return v;
      probe = probe || mk(1, 1).getContext("2d", { willReadFrequently: true }); probe.clearRect(0, 0, 1, 1); probe.fillStyle = "#000"; probe.fillStyle = c; probe.fillRect(0, 0, 1, 1);
      const d = probe.getImageData(0, 0, 1, 1).data; v = [d[0], d[1], d[2]]; rgbCache.set(c, v); return v;
    }
    const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
    // sprites are drawn at the screen's pixel density so they stay sharp; .half is the offset to the centre in CSS pixels
    function sprite(key, w, h, paint) {
      let s = cache.get(key); if (s) return s; const d = dprNow(); s = mk(w * d, h * d); const c = s.getContext("2d"); c.scale(d, d); paint(c, w, h);
      s.cw = w; s.ch = h; s.half = w / 2; s.halfY = h / 2; if (cache.size > MAXC) cache.clear(); cache.set(key, s); return s;
    }
    // sizes are rounded to quarter pixels so a slowly changing radius doesn't make thousands of sprites
    const q4 = r => Math.max(0.25, Math.round(r * 4) / 4);
    function glow(col, r, o = {}) {
      const c0 = rgb(col); r = q4(r); const halo = o.halo || 3, core = o.core == null ? 0.9 : o.core, R = Math.ceil(r * halo) + 1;
      return sprite("g|" + c0 + "|" + r + "|" + halo + "|" + core, 2 * R, 2 * R, c => {
        const hot = c0.map(v => Math.min(255, v + 90)), g = c.createRadialGradient(R, R, 0, R, R, R), e = r / R;
        // a white-hot middle, the true colour at the edge of the core, then a halo that fades as roughly 1/distance²
        g.addColorStop(0, css(hot, 1)); g.addColorStop(e * 0.5, css(c0, core)); g.addColorStop(Math.min(0.97, e * 0.95), css(c0, core * 0.85));
        g.addColorStop(Math.min(0.98, e * 1.3), css(c0, 0.24)); g.addColorStop(Math.min(0.99, e * 2), css(c0, 0.08)); g.addColorStop(1, css(c0, 0));
        c.fillStyle = g; c.fillRect(0, 0, 2 * R, 2 * R);
      });
    }
    function ball(col, r, o = {}) {
      const c0 = rgb(col); r = q4(r); const sh = o.shadow == null ? 0.35 : o.shadow, R = Math.ceil(r * 1.35) + 2;
      return sprite("b|" + c0 + "|" + r + "|" + sh, 2 * R, 2 * R, c => {
        if (sh > 0) { const g = c.createRadialGradient(R + r * .18, R + r * .28, r * .6, R + r * .18, R + r * .28, r * 1.3); g.addColorStop(0, `rgba(0,0,0,${sh})`); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, 2 * R, 2 * R); }
        // light from the top left: a bright spot, the colour itself, then a darker rim (that is what makes it look round)
        const g = c.createRadialGradient(R - r * .38, R - r * .42, r * .05, R, R, r);
        g.addColorStop(0, css(c0.map(v => v + (255 - v) * .75))); g.addColorStop(.35, css(c0)); g.addColorStop(1, css(c0.map(v => v * .42)));
        c.fillStyle = g; c.beginPath(); c.arc(R, R, r, 0, 6.2832); c.fill();
      });
    }
    function stamp(ctx, s, x, y, a = 1, k = 1) {
      if (a !== 1) { const o = ctx.globalAlpha; ctx.globalAlpha = o * a; ctx.drawImage(s, x - s.half * k, y - s.halfY * k, s.cw * k, s.ch * k); ctx.globalAlpha = o; }
      else ctx.drawImage(s, x - s.half * k, y - s.halfY * k, s.cw * k, s.ch * k);
    }
    // an offscreen layer that follows the size of a K.canvas (or of a {w, h, dpr} you give it)
    function layer(cv) {
      const L = { el: mk(1, 1), w: 0, h: 0, dpr: 1 }; L.ctx = L.el.getContext("2d");
      L.fit = () => { const w = cv.w, h = cv.h, d = cv.dpr || dprNow(); if (w !== L.w || h !== L.h || d !== L.dpr) { L.w = w; L.h = h; L.dpr = d; L.el.width = Math.round(w * d); L.el.height = Math.round(h * d); } L.ctx.setTransform(d, 0, 0, d, 0, 0); return L; };
      L.clear = () => { L.fit(); L.ctx.save(); L.ctx.setTransform(1, 0, 0, 1, 0, 0); L.ctx.clearRect(0, 0, L.el.width, L.el.height); L.ctx.restore(); return L.ctx; };
      return L.fit();
    }
    // bloom: shrink the layer to a quarter size and blur it there (16 times less work), then add it back on top.
    // ctx.filter works in Chrome and Edge; where it doesn't, the shrink-and-stretch alone still gives a soft glow.
    let small = null; const hasFilter = typeof CanvasRenderingContext2D !== "undefined" && "filter" in CanvasRenderingContext2D.prototype;
    function bloom(ctx, L, o = {}) {
      const w = o.w || L.w, h = o.h || L.h, blur = o.blur || 10, k = 4, sw = Math.max(1, Math.ceil(w / k)), sh = Math.max(1, Math.ceil(h / k));
      if (!small) small = mk(sw, sh); if (small.width !== sw || small.height !== sh) { small.width = sw; small.height = sh; }
      const s = small.getContext("2d"); s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, sw, sh); s.imageSmoothingEnabled = true;
      if (hasFilter) s.filter = `blur(${(blur / k).toFixed(2)}px)`; s.drawImage(L.el, 0, 0, sw, sh); if (hasFilter) s.filter = "none";
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
      if (o.layer !== false) ctx.drawImage(L.el, 0, 0, w, h);                 // the sharp picture itself
      const st = o.strength == null ? 1 : o.strength; for (let a = st; a > 0; a -= 1) { ctx.globalAlpha = Math.min(1, a); ctx.drawImage(small, 0, 0, w, h); }
      ctx.restore();
    }
    // fade a layer towards transparent. keep = how much of last frame survives (0.9 = long trails, 0.6 = short)
    function fade(L, keep = 0.85) {
      L.fit(); const c = L.ctx; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "destination-out";
      c.fillStyle = `rgba(0,0,0,${(1 - keep).toFixed(3)})`; c.fillRect(0, 0, L.el.width, L.el.height); c.restore(); return c;
    }
    // a path (array of [x, y] points, oldest first) drawn in a few pieces that get brighter towards the newest point
    function fadePath(ctx, pts, col, o = {}) {
      const n = pts.length; if (n < 2) return; const c0 = rgb(col), parts = Math.min(o.parts || 12, n - 1), from = o.from == null ? 0.05 : o.from, to = o.to == null ? 1 : o.to;
      ctx.save(); ctx.lineCap = ctx.lineJoin = "round";
      if (o.glow) { ctx.globalCompositeOperation = "lighter"; }
      for (let p = 0; p < parts; p++) {
        const i0 = Math.floor(p * (n - 1) / parts), i1 = Math.floor((p + 1) * (n - 1) / parts), t = (p + 1) / parts; if (i1 <= i0) continue;
        ctx.strokeStyle = css(c0, from + (to - from) * t * t); ctx.lineWidth = (o.width || 1.5) * (o.taper === false ? 1 : 0.45 + 0.55 * t);
        ctx.beginPath(); ctx.moveTo(pts[i0][0], pts[i0][1]); for (let i = i0 + 1; i <= i1; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
      }
      ctx.restore();
    }
    // ---- colour scales. viridis, magma and inferno are "perceptually uniform": equal steps in value look like equal
    // steps in colour, and they still read correctly in greyscale and for most colour-blind students. Six-term
    // polynomial fits to the published scales (after Matt Zucker, CC0). Rainbow scales are left out on purpose: their
    // bright yellow and cyan bands make students see edges in smooth data.
    const POLY = {
      viridis: [[.2777273272, .0054073445, .3340998053], [.1050930431, 1.4046135299, 1.3845901626], [-.3308618287, .2148475595, .0950951630], [-4.6342304990, -5.7991009734, -19.3324409563], [6.2282699363, 14.1799333668, 56.6905526007], [4.7763849977, -13.7451453777, -65.3530326334], [-5.4354558559, 4.6458526122, 26.3124352496]],
      magma: [[-.0021364851, -.0007496551, -.0053861279], [.2516605407, .6775232437, 2.4940265993], [8.3537172792, -3.5777195150, .3144679030], [-27.6687330858, 14.2647307810, -13.6492131881], [52.1761398123, -27.9436060717, 12.9441694424], [-50.7685253647, 29.0465828213, 4.2341529938], [18.6557050659, -11.4897735200, -5.6019615087]],
      inferno: [[.0002189404, .0016510046, -.0194808984], [.1065134195, .5639564368, 3.9327123889], [11.6024930825, -3.9728539657, -15.9423941063], [-41.7039961314, 17.4363988821, 44.3541451987], [77.1629356994, -33.4023589421, -81.8073092574], [-71.3194282450, 32.6260642640, 73.2095198580], [25.1311262248, -12.2426689524, -23.0703250029]],
    };
    const STOPS = {
      coolwarm: [[59, 76, 192], [124, 159, 249], [192, 212, 245], [242, 203, 183], [238, 132, 104], [180, 4, 38]],   // diverging: blue below, red above, pale in the middle
      ice: [[8, 12, 28], [22, 52, 110], [40, 120, 190], [120, 200, 235], [235, 250, 255]]                           // dark navy to white, for one-sided quantities on a dark page
    };
    function ramp(stops) {
      const lut = new Uint8ClampedArray(256 * 3), m = stops.length - 1;
      for (let i = 0; i < 256; i++) { const t = i / 255 * m, j = Math.min(m - 1, t | 0), f = t - j; for (let k = 0; k < 3; k++) lut[3 * i + k] = stops[j][k] + (stops[j + 1][k] - stops[j][k]) * f; }
      lut.at01 = t => { const i = 3 * Math.round(clamp(t, 0, 1) * 255); return [lut[i], lut[i + 1], lut[i + 2]]; }; lut.css = (t, a = 1) => css(lut.at01(t), a); return lut;
    }
    const maps = {};
    function colormap(name = "viridis") {
      if (maps[name]) return maps[name]; if (STOPS[name]) return maps[name] = ramp(STOPS[name]);
      const P = POLY[name]; if (!P) throw new Error("K.fx.colormap: no colour scale called " + name);
      const st = []; for (let i = 0; i < 256; i++) { const t = i / 255, v = [0, 0, 0]; for (let k = 0; k < 3; k++) { let s = 0; for (let p = 6; p >= 0; p--) s = s * t + P[p][k]; v[k] = clamp(s, 0, 1) * 255; } st.push(v); }
      return maps[name] = ramp(st);   // 256 stops, so ramp just copies them across
    }
    // colour every cell of an ImageData from a grid of numbers: lo maps to the bottom of the scale, hi to the top
    function field(img, vals, lo, hi, map, alpha = 255) {
      const d = img.data, n = Math.min(vals.length, d.length >> 2), sc = 255 / ((hi - lo) || 1);
      for (let i = 0; i < n; i++) { let t = (vals[i] - lo) * sc; t = t < 0 ? 0 : t > 255 ? 255 : t | 0; const o = i << 2, m = 3 * t; d[o] = map[m]; d[o + 1] = map[m + 1]; d[o + 2] = map[m + 2]; d[o + 3] = alpha; }
      return img;
    }
    // a line of odd width (in screen pixels) is only sharp if it sits on the middle of a pixel
    function snap(v, lw = 1, dpr = dprNow()) { const p = lw * dpr, off = Math.round(p) % 2 ? 0.5 : 0; return (Math.round(v * dpr - off) + off) / dpr; }
    function vignette(ctx, w, h, k = 0.35) {
      const s = sprite("v|" + Math.round(w) + "|" + Math.round(h) + "|" + k, w, h, c => {
        const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) / 2);
        g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, `rgba(0,0,0,${k})`); c.fillStyle = g; c.fillRect(0, 0, w, h);
      });
      ctx.drawImage(s, 0, 0, w, h);
    }
    return { rgb, css, sprite, glow, ball, stamp, layer, bloom, fade, fadePath, colormap, ramp, field, snap, vignette, cacheSize: () => cache.size };
  })();

  /* ---- Sharp text labels over a stage canvas: K.labels(cv) ----
     Text drawn into a canvas is a picture of text: it goes soft when the page is zoomed or shown on a projector.
     K.labels puts real web text in a layer over a K.canvas instead, so it stays crisp at any zoom. Positions are in
     the canvas's own coordinates (the same numbers you would give fillText), and the labels are refreshed each frame:
         const lab = K.labels(cv);                       // once, after ui.canvas(...)
         lab.begin();                                    // at the start of draw()
         lab.put(x, y, "Demand", { color: "#5ad1ff", align: "left", size: 12, weight: 600 });
         lab.end();                                      // at the end of draw(): labels not put this frame fade out
     put(x, y, html, o) options (all optional):
         align  "left" (default, like fillText) | "center" | "right"
         base   "alphabetic" (default, like fillText) | "middle" | "top" | "bottom"
         color, size (px), weight, font (a whole CSS font), italic
         bg     a background colour for a small pill behind the text (good over busy pictures)
         key    a name for the label, so it keeps its element (and its fade) while the text changes; without one,
                labels are matched by the order they are put in each frame
         avoid  "fade" (default): a label that would sit under the heads-up box or the investigation question fades out;
                "move": it drops just below the box instead (for labels not tied to one spot); false: ignore the boxes
         fade   false: appear and vanish at once (no CSS fade)
         cls    extra CSS classes; title: a tooltip (the layer ignores the pointer unless o.title is set)
     lab.map = (x, y) => [sx, sy] turns world coordinates into canvas ones for every label (or pass o.map to one).
     lab.paint(ctx, scale) draws the visible labels into a 2D context (K.gl.screenshot does this, so labels appear in
     saved pictures); K.labels.paintAll(ctx, canvasEl, scale) paints every label layer that sits over that canvas.
     Labels are only a picture: nothing the model calculates reads them. */
  const labelSets = new Set();
  function labels(cv, defaults = {}) {
    const el = cv.el || cv, host = el.parentNode, layer = $("div", "k-labels"); host.append(layer);
    const live = new Map(); let n = 0, frameNo = 0;
    const BASE = { alphabetic: 0.8, middle: 0.5, top: 0, bottom: 1 }, ALIGN = { left: 0, start: 0, center: 0.5, right: 1, end: 1 };
    const L = {
      layer, map: null,
      begin() { n = 0; frameNo++; return L; },
      put(x, y, text, o = {}) {
        o = Object.assign({}, defaults, o);
        const key = o.key != null ? "k:" + o.key : "#" + n++; let e = live.get(key);
        if (!e) { e = { el: $("div", "k-lab"), text: null, sig: null, fresh: true }; layer.append(e.el); live.set(key, e); }
        text = String(text);
        if (e.text !== text) { e.el.innerHTML = text; e.text = text; e.dirty = true; }
        const sig = [o.color, o.size, o.weight, o.font, o.italic, o.bg, o.cls, o.fade, o.title].join("|");
        if (e.sig !== sig) {
          const s = e.el.style; s.color = o.color || ""; s.font = o.font || ""; if (!o.font) { s.fontSize = o.size ? o.size + "px" : ""; s.fontWeight = o.weight || ""; s.fontStyle = o.italic ? "italic" : ""; }
          s.background = o.bg || ""; e.el.className = "k-lab" + (o.bg ? " k-lab-bg" : "") + (o.fade === false ? " k-lab-now" : "") + (o.cls ? " " + o.cls : "") + (e.el.classList.contains("on") ? " on" : "");
          e.el.title = o.title || ""; e.el.style.pointerEvents = o.title ? "auto" : ""; e.sig = sig; e.dirty = true;
        }
        const m = o.map || L.map, p = m ? m(x, y) : [x, y];
        e.x = p[0]; e.y = p[1]; e.ax = ALIGN[o.align || "left"] ?? 0; e.ay = BASE[o.base || "alphabetic"] ?? 0.8; e.avoid = o.avoid == null ? "fade" : o.avoid; e.seen = frameNo; e.t = performance.now();
        return e.el;
      },
      end() {
        if (!layer.isConnected) return;
        // 1. read: the boxes to keep clear of, and the size of any label whose text or style changed (one layout for all)
        const lr = layer.getBoundingClientRect(), boxes = [];
        for (const b of host.querySelectorAll(":scope > .k-hud, :scope > .k-banner")) if (b.style.display !== "none" && b.innerHTML) { const r = b.getBoundingClientRect(); if (r.width) boxes.push({ l: r.left - lr.left - 4, t: r.top - lr.top - 4, r: r.right - lr.left + 4, b: r.bottom - lr.top + 4 }); }
        for (const e of live.values()) if (e.dirty && e.seen === frameNo) { e.w = e.el.offsetWidth; e.h = e.el.offsetHeight; e.fs = parseFloat(getComputedStyle(e.el).fontSize) || 12; e.dirty = false; }
        // 2. write: positions, and the class that fades each label in or out
        const now = performance.now();
        for (const [k, e] of live) {
          if (e.seen !== frameNo) { e.el.classList.remove("on"); if (now - e.t > 450) { e.el.remove(); live.delete(k); } continue; }
          // "alphabetic" (like fillText): y is the baseline, which sits about 0.8 of the font size below the top of the letters
          let x = e.x - e.ax * e.w, y = e.ay === 0.8 ? e.y - (e.h - e.fs) / 2 - 0.8 * e.fs : e.y - e.ay * e.h, hide = false;
          if (e.avoid) for (const b of boxes) if (x < b.r && x + e.w > b.l && y < b.b && y + e.h > b.t) { if (e.avoid === "move" && b.b + e.h < lr.height) y = b.b; else hide = true; }
          const tf = `translate(${Math.round(x)}px,${Math.round(y)}px)`; if (e.tf !== tf) { e.el.style.transform = tf; e.tf = tf; }
          e.px = Math.round(x); e.py = Math.round(y);
          e.el.classList.toggle("k-lab-off", hide); if (!e.el.classList.contains("on")) e.el.classList.add("on");
        }
      },
      clear() { L.begin(); L.end(); },
      // draw the labels that are showing into a 2D context (for saved pictures); scale = canvas pixels per CSS pixel
      paint(ctx, scale = 1, ox = 0, oy = 0) {
        ctx.save(); ctx.scale(scale, scale); ctx.translate(ox, oy);
        for (const e of live.values()) {
          const cs = getComputedStyle(e.el), a = +cs.opacity; if (!(a > 0.05) || e.seen !== frameNo || cs.display === "none") continue;
          ctx.globalAlpha = a; const pl = parseFloat(cs.paddingLeft) || 0, pt = parseFloat(cs.paddingTop) || 0;
          if (e.el.classList.contains("k-lab-bg")) { ctx.fillStyle = cs.backgroundColor; ctx.beginPath(); ctx.roundRect(e.px, e.py, e.w, e.h, parseFloat(cs.borderTopLeftRadius) || 0); ctx.fill(); }
          ctx.font = cs.font; ctx.fillStyle = cs.color; ctx.textBaseline = "middle"; ctx.textAlign = "left";
          const lines = e.el.innerText.split("\n"), lh = (e.h - 2 * pt) / lines.length;
          if (cs.textShadow && cs.textShadow !== "none") { ctx.shadowColor = "rgba(0,0,0,.85)"; ctx.shadowBlur = 3 * scale; }
          lines.forEach((t, i) => ctx.fillText(t, e.px + pl, e.py + pt + lh * (i + 0.5)));
          ctx.shadowBlur = 0;
        }
        ctx.restore();
      },
      host, canvasEl: el
    };
    labelSets.add(L); return L;
  }
  labels.paintAll = (ctx, canvasEl, scale = 1) => { for (const L of labelSets) if (L.layer.isConnected && (L.canvasEl === canvasEl || L.host === canvasEl.parentNode)) L.paint(ctx, scale, L.layer.offsetLeft - canvasEl.offsetLeft, L.layer.offsetTop - canvasEl.offsetTop); };

  /* ---- Smoother motion: a fixed physics step, drawn at screen rate ----
     A model that moves in fixed steps (one hour of a storm, one generation, 1/120 s of a pendulum) looks jerky when the
     screen draws faster than the model steps. K.fixed keeps the model on its fixed step (so its results never depend on
     the frame rate) and tells the drawing how far it is between the last step and the next:
         const clock = K.fixed(1, h => model.step(h), { save: () => storms.forEach(s => { s.px = s.x; s.py = s.y; }) });
         ui.run(dt => clock.advance(rate * dt), () => { const x = clock.mix(s.px, s.x); ... });
     advance(dt) adds dt to the clock and takes as many whole steps of size h as fit (save() runs just before each
     step, to keep the positions it starts from); clock.alpha (0 to 1) is the fraction of the next step already
     waited, and clock.mix(prev, now) blends between them, so the picture runs one step behind the model, smoothly.
     o.maxSteps caps the steps per frame (the rest of the time is dropped, so a slow computer slows the model down
     rather than freezing); without it every step is taken, exactly as a plain "while (acc >= h)" loop would.
     clock.mixArr(prev, now, out) blends whole arrays; clock.reset() empties the clock (after a jump, so nothing blends
     across it). The batch runs never use this: they call the model's own step directly. */
  function fixed(h, step, o = {}) {
    const max = o.maxSteps == null ? Infinity : o.maxSteps;
    const c = {
      h, acc: 0, alpha: 0, steps: 0,
      advance(dt) {
        c.acc += dt; let k = 0;
        while (c.acc >= c.h && k < max) { if (o.save) o.save(); c.acc -= c.h; step(c.h); k++; c.steps++; }
        if (c.acc >= c.h) c.acc = 0;   // hit maxSteps: drop the backlog instead of piling it up
        c.alpha = c.h > 0 ? clamp(c.acc / c.h, 0, 1) : 1; return k;
      },
      mix: (a, b) => a + (b - a) * c.alpha,
      mixArr(a, b, out = new Float64Array(b.length)) { const t = c.alpha; for (let i = 0; i < b.length; i++) out[i] = a[i] + (b[i] - a[i]) * t; return out; },
      reset() { c.acc = 0; c.alpha = 1; if (o.save) o.save(); }
    };
    return c;
  }

  /* ---- Easing: for the camera, zoom and numbers shown on screen (never for the model itself) ----
     K.ease.inOut(t), .out(t), .in(t), .smooth(t), .linear(t): shapes for t from 0 to 1.
     K.ease.follow(now, target, dt, time = 0.25): glide towards a moving target (a camera following a planet, a zoom
       fitting a new flight): about 95% of the way there after `time` seconds, the same at any frame rate.
     K.tween(start, { time: 0.4, ease: K.ease.inOut }): a value that glides when you give it a new target.
         const zoom = K.tween(1);  zoom.to(3);   ...  each frame: draw with zoom.value
       .to(target) starts a glide from wherever it is now; .set(v) jumps; .value reads it; .done says it has arrived;
       .target is where it is going. The value can be a number, an array of numbers, or an object of numbers
       ({ x, y, scale }), so a whole camera can glide together. It runs on the wall clock, not the model's clock,
       so pausing the model does not freeze the camera. */
  const ease = {
    linear: t => t, in: t => t * t * t, out: t => 1 - (1 - t) ** 3,
    inOut: t => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, smooth: t => t * t * (3 - 2 * t),
    follow(now, target, dt, time = 0.25) { if (!(time > 0) || !(dt >= 0)) return target; const k = Math.exp(-3 * dt / time), v = target + (now - target) * k; return Math.abs(v - target) < 1e-9 * (1 + Math.abs(target)) ? target : v; }
  };
  function tween(start, o = {}) {
    const blend = (a, b, t) => typeof b === "number" ? a + (b - a) * t : Array.isArray(b) ? b.map((v, i) => blend(a[i], v, t)) : Object.fromEntries(Object.keys(b).map(k => [k, blend(a[k], b[k], t)]));
    const copy = v => typeof v === "number" ? v : JSON.parse(JSON.stringify(v));
    let from = copy(start), target = copy(start), t0 = 0, dur = 0;
    const tw = {
      get value() { const t = dur > 0 ? clamp((performance.now() - t0) / dur, 0, 1) : 1; return t >= 1 ? target : blend(from, target, (o.ease || ease.inOut)(t)); },
      get done() { return dur <= 0 || performance.now() - t0 >= dur; },
      get target() { return target; },
      to(v, time) { if (JSON.stringify(v) === JSON.stringify(target)) return tw; from = copy(tw.value); target = copy(v); t0 = performance.now(); dur = 1000 * (time != null ? time : o.time != null ? o.time : 0.4); return tw; },
      set(v) { from = copy(v); target = copy(v); dur = 0; return tw; }
    };
    return tw;
  }

  function app(o) {
    document.title = o.title + " · Science Simulations";
    const saved = (() => { try { return localStorage.getItem("k-theme"); } catch (e) { return null; } })();
    if (saved) document.documentElement.dataset.theme = saved;
    const top = $("header", "k-top"), main = $("main", "k-main");
    top.innerHTML = `<a class="k-home" href="${o.home || "../../index.html"}" title="Back to the list of simulations">◂ All simulations</a>
      <div class="k-title"><span class="k-chip">${o.subject}</span><h1 title="${o.title}">${o.title}</h1><span class="k-blurb">${o.blurb || ""}</span></div><div class="k-actions"></div>`;
    const act = top.querySelector(".k-actions");
    const left = $("section", "k-left"), stage = $("div", "k-stage"), dock = $("div", "k-dock"), side = $("aside", "k-side");
    left.append(stage, dock); main.append(left, side); document.body.append(top, main);
    const ui = { stage, dock, side, playing: true, speed: 1, canvas: fn => canvas(stage, fn), config: o };
    const wsName = o.title.replace(/\W+/g, "-").toLowerCase() + "-worksheet.html";
    ui.worksheet = (picks, teacher) => openDoc(worksheetDoc(o, picks, { teacher }), wsName);
    ui.allPicks = () => (o.missions || []).map(item => ({ kind: "m", item })).concat((o.batch || []).map(item => ({ kind: "b", item })));
    // header buttons
    const bPlay = btn(act, "⏸ Pause", () => ui.setPlaying(!ui.playing)); bPlay.title = "Space bar";
    ui.setPlaying = p => { ui.playing = p; bPlay.innerHTML = p ? "⏸ Pause" : "▶ Play"; bPlay.classList.toggle("primary", !p); };
    if (o.step) btn(act, "⏭ Step", () => { ui.setPlaying(false); o.step(); }).title = "Advance one step while paused";
    if (o.reset) btn(act, "↺ Reset", () => o.reset());
    // the simulation's playback-speed control sits here, beside Pause / Step / Reset (see ui.headerSpeed below)
    const hSpeed = $("div", "k-hspeed"); hSpeed.style.display = "none"; act.append(hSpeed);
    if (o.batch) btn(act, "📊 Batch run", () => openBatch(), "").title = "Run the model many times and plot the results against theory";
    if (o.sound) { const bS = btn(act, "🔇 Sound", () => sound.enable(!sound.on)); bS.title = typeof o.sound === "string" ? o.sound : "Turn sound on or off (off to start with)"; sound.onChange(v => { bS.innerHTML = v ? "🔊 Sound" : "🔇 Sound"; bS.classList.toggle("primary", v); }); }
    btn(act, "◐", () => { const t = document.documentElement.dataset.theme === "light" ? "" : "light"; document.documentElement.dataset.theme = t; try { localStorage.setItem("k-theme", t); } catch (e) { } charts.forEach(c => c.redraw()); ui.onTheme && ui.onTheme(); }).title = "Light / dark";
    btn(act, "⛶", () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).title = "Full screen";
    addEventListener("keydown", e => { if (e.code === "Space" && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { e.preventDefault(); ui.setPlaying(!ui.playing); } if (e.key === "Escape") ov.classList.remove("on"); });
    // side panel tabs
    const tabs = $("nav", "k-tabs"), panes = {}; side.append(tabs);
    const names = [["controls", "Controls"], ["missions", "Investigate"]].concat(o.revise ? [["revise", "Revise"]] : [], [["notes", "The model"]]);
    const show = id => { if (id === "revise" && ui.renderRevise) ui.renderRevise(); for (const [k] of names) { panes[k].classList.toggle("on", k === id); panes[k]._tab.classList.toggle("on", k === id); } };
    for (const [k, label] of names) { const b = $("button", "", label); b.onclick = () => show(k); tabs.append(b); panes[k] = $("div", "k-pane" + (k === "notes" ? " k-notes" : "")); panes[k]._tab = b; side.append(panes[k]); }
    show("controls"); ui.controls = panes.controls; ui.showTab = show;
    ui.group = title => { const g = $("div", "k-group", title ? `<h3>${title}</h3>` : ""); panes.controls.append(g); return g; };
    panes.notes.innerHTML = o.notes || "";
    // investigations: each card sets the simulation up and pins its question over the stage
    let banner = null;
    ui.mission = m => {
      if (banner) banner.remove(); banner = null; if (!m) return;
      // the question box: ✕ closes it; – folds it down to its title line so it stops covering the picture (click the title to open it again)
      banner = $("div", "k-banner", `<button class="x" title="Close">✕</button><button class="fold" title="Fold away (click the title to open again)">–</button><b class="k-btitle">${m.title}</b><div class="k-bbody">${m.q}${m.hint ? `<details><summary>What to look for</summary>${m.hint}</details>` : ""}</div>`);
      const fold = on => { banner.classList.toggle("folded", on); banner.querySelector(".fold").textContent = on ? "+" : "–"; banner.querySelector(".fold").title = on ? "Show the question" : "Fold away (click the title to open again)"; placeHud(); };
      banner.querySelector(".x").onclick = () => { banner.remove(); banner = null; placeHud(); };
      banner.querySelector(".fold").onclick = () => fold(!banner.classList.contains("folded"));
      banner.querySelector(".k-btitle").onclick = () => banner.classList.contains("folded") && fold(false);
      stage.append(banner); placeHud();
    };
    if ((o.missions || []).length || (o.batch || []).length) { const wr = $("div", "k-wsrow", "<span>Worksheets:</span>"); panes.missions.append(wr); btn(wr, "📄 Every investigation", () => ui.worksheet(ui.allPicks(), true), "small").title = "One printable sheet per investigation and batch experiment, then teacher notes"; btn(wr, "📄 Without teacher notes", () => ui.worksheet(ui.allPicks(), false), "small"); }
    const mcards = (o.missions || []).map(m => {
      const c = $("div", "k-mcard", `<h4><em></em>${m.title}${m.lvl === "adv" ? ' <span class="k-tag adv">A level</span>' : ""}</h4><p>${m.q}</p>`);
      btn(c, "Set it up ▸", () => { c.classList.add("done"); c.querySelector("em").textContent = "✓"; ui.hideTip && ui.hideTip(); m.setup && m.setup(); ui.mission(m); ui.setPlaying(true); show("controls"); }, "small primary");
      btn(c, "📄 Worksheet", () => ui.worksheet([{ kind: "m", item: m }], true), "small").title = "A printable worksheet for this investigation";
      panes.missions.append(c); return [m, c];
    });
    /* ---- Level (Standard / Advanced) and the Revise tab ----
       o.levels = { std: "Standard (iGCSE)", adv: "Advanced (A level)", specs: { std: "...", adv: "..." } }
       o.revise = { ideas: [{ lvl: "std"|"adv"|"beyond", tag, text }], questions: [{ lvl, q, marks, ans }] }   (q and ans may be functions, so they can use the numbers on screen)
       Advanced shows everything; Standard hides anything marked "adv". */
    ui.level = "std"; try { const l = localStorage.getItem("k-level"); if (l === "adv" || l === "std") ui.level = l; } catch (e) { }
    if (!o.levels) ui.level = "adv";
    const val = v => typeof v === "function" ? v() : v;
    function renderLevel() {
      let k = 0; for (const [m, c] of mcards) { const on = m.lvl !== "adv" || ui.level === "adv"; c.style.display = on ? "" : "none"; if (on) { k++; if (!c.classList.contains("done")) c.querySelector("em").textContent = k; } }
      if (!o.revise) return; const P = panes.revise, see = x => x.lvl !== "adv" || ui.level === "adv", tagName = { std: "std", adv: "adv", beyond: "beyond" };
      P.innerHTML = (o.levels ? `<p class="k-spec">${o.levels.specs[ui.level]}</p>` : "") + `<h3>Key ideas</h3>` + o.revise.ideas.filter(see).map(x => `<div class="k-idea"><span class="k-tag ${tagName[x.lvl]}">${x.tag}</span> ${val(x.text)}</div>`).join("") +
        `<h3>Exam practice</h3>` + o.revise.questions.filter(see).map((x, i) => `<div class="k-mcard k-q"><h4><em>${i + 1}</em><span class="k-tag ${tagName[x.lvl]}">${x.lvl === "adv" ? "A level" : x.lvl === "beyond" ? "Beyond the spec" : "GCSE"}</span><span class="k-marks">[${x.marks} mark${x.marks > 1 ? "s" : ""}]</span></h4><p>${val(x.q)}</p><details><summary>Mark scheme</summary>${val(x.ans)}</details></div>`).join("");
      if (o.revise.questions.some(x => typeof x.q === "function")) btn(P, "↻ Use the numbers on screen now", renderLevel, "small");
    }
    if (o.levels) { const lg = $("div", "k-group k-level"); panes.controls.append(lg); const sg = seg(lg, { value: ui.level, options: [["std", o.levels.std], ["adv", o.levels.adv]], on: v => { ui.level = v; try { localStorage.setItem("k-level", v); } catch (e) { } hint.textContent = o.levels.specs[v]; renderLevel(); ui.onLevel && ui.onLevel(v); } }); const hint = $("small", "", o.levels.specs[ui.level]); hint.style.cssText = "display:block;color:var(--muted);font-size:11.5px;margin-top:-4px"; lg.append(hint); ui.setLevel = v => sg.set(v, true); }
    try { renderLevel(); } catch (e) { setTimeout(renderLevel, 0); }   // questions may use values the simulation has not set up yet
    ui.renderRevise = renderLevel;
    /* ui.headerSpeed(control, { label }) moves a speed slider (or Slow/Fast buttons) made with K.slider / K.seg
       from the Controls tab up into the header bar. It is the same control, so the simulation's own code
       (ctl.speed.set(...), investigations, mode switches) keeps working. If the group it came from is hidden
       (for example a mode that does not use it), the header copy is hidden too; a group left with only its
       heading is hidden. A label like "Speed (minutes per second)" shows as "Speed" with the bracket after the value. */
    const hsList = [];
    ui.headerSpeed = (c, opt = {}) => {
      const el = c.el, from = el.parentNode, name = el.querySelector("label > span"), tip = el.querySelector(":scope > small");
      const full = name ? name.textContent : "", m = /^(.*?)\s*\((.+)\)$/.exec(full);
      el.title = full + (tip ? " · " + tip.textContent : "");
      if (name) name.textContent = opt.label || (m ? m[1] : full);
      if (m && !opt.label) { const u = $("i", "k-hunit", m[2]); (el.querySelector("label") || el).append(u); }
      el.classList.add("k-hctl"); hSpeed.append(el); hSpeed.style.display = ""; hsList.push({ el, from }); syncSpeed();
      return c;
    };
    function syncSpeed() {
      let any = false;
      for (const { el, from } of hsList) {
        if (from.classList.contains("k-group") && ![...from.children].some(x => x.tagName !== "H3")) from.classList.add("k-emptied");
        let hide = false; for (let x = from; x && x !== panes.controls && x !== document.body; x = x.parentNode) if (x.style.display === "none" || x.hidden) { hide = true; break; }
        el.classList.toggle("k-hoff", hide); if (!hide && el.style.display !== "none") any = true;
      }
      hSpeed.style.display = any ? "" : "none";
    }
    setInterval(() => { hsList.length && syncSpeed(); placeHud(); }, 250);
    // an investigation's question (top left) and the heads-up box (top right) must not overlap. First the question narrows to fit
    // beside the box (if it can stay at least 330 px wide); only if it can't does the box move down below the question, where it
    // would cover part of the picture. The stage also carries --k-banner-h (the question's height plus a gap, 0px when there is
    // none) so that HTML panels over the stage can start below it.
    ui.bannerH = () => parseFloat(stage.style.getPropertyValue("--k-banner-h")) || 0;   // the same in pixels, for canvas drawing
    function placeHud() {
      if (hudEl) hudEl.style.top = "";
      if (banner) {
        const st = stage.getBoundingClientRect(), hb = hudEl && hudEl.style.display !== "none" && hudEl.innerHTML ? hudEl.getBoundingClientRect() : null;
        const room = hb ? hb.left - st.left - 12 - 10 : Infinity, mw = room >= 330 && room < 520 ? Math.floor(room) + "px" : "";
        if (banner.style.maxWidth !== mw) banner.style.maxWidth = mw;
      }
      const bh = banner ? Math.ceil(banner.getBoundingClientRect().bottom - stage.getBoundingClientRect().top) + "px" : "0px";
      if (stage.style.getPropertyValue("--k-banner-h") !== bh) stage.style.setProperty("--k-banner-h", bh);
      if (!hudEl || !banner || hudEl.style.display === "none") return;
      const a = banner.getBoundingClientRect(), b = hudEl.getBoundingClientRect();
      if (a.right > b.left - 6 && a.bottom > b.top && a.top < b.bottom) hudEl.style.top = (a.bottom - stage.getBoundingClientRect().top + 8) + "px";
    }
    // floating hint and heads-up text over the stage
    let tipEl = null, tipT = 0;
    ui.tip = (text, ms = 6000) => { if (!tipEl) { tipEl = $("div", "k-tip"); stage.append(tipEl); stage.addEventListener("pointerdown", () => { tipEl.style.opacity = 0; }); /* the hint gets out of the way as soon as you start working on the picture */ } tipEl.innerHTML = text; tipEl.style.opacity = 1; clearTimeout(tipT); tipT = setTimeout(() => tipEl.style.opacity = 0, ms); };
    // ui.belowQuestion(ctx, w, h, draw): call draw(ctx, w, h) shrunk (towards the bottom right) into the part of the stage below a
    // pinned investigation question, so a picture laid out at fixed positions is not hidden by it. Without a question it draws as normal.
    // ui.unshrink(x, y) turns a pointer position on the stage back into the drawing's own coordinates (for clickable pictures).
    let bq = { k: 1, ox: 0, oy: 0 };
    ui.belowQuestion = (c, w, h, draw) => { const b0 = Math.min(h * 0.35, parseFloat(stage.style.getPropertyValue("--k-banner-h")) || 0), k = (h - b0) / h; bq = { k, ox: w * (1 - k), oy: b0 }; c.save(); if (b0 > 0) { c.translate(bq.ox, bq.oy); c.scale(k, k); } try { draw(c, w, h); } finally { c.restore(); } };
    ui.unshrink = (x, y) => ({ x: (x - bq.ox) / bq.k, y: (y - bq.oy) / bq.k });
    ui.hideTip = () => { if (tipEl) { clearTimeout(tipT); tipEl.style.opacity = 0; } };
    let hudEl = null; ui.hud = html => { if (!hudEl) { hudEl = $("div", "k-hud"); stage.append(hudEl); } if (hudEl._h !== html) { hudEl.innerHTML = html; hudEl._h = html; if (banner) placeHud(); } hudEl.style.display = html ? "" : "none"; };
    // animation loop: step(dt) only while playing, draw() every frame
    ui.run = (step, draw) => { let t0 = performance.now(); const f = t => { const dt = Math.min(0.05, (t - t0) / 1000); t0 = t; if (ui.playing && !ov.classList.contains("on")) step(dt); draw(dt); requestAnimationFrame(f); }; requestAnimationFrame(f); };

    // ---- Batch run window ----
    const ov = $("div", "k-overlay"); document.body.append(ov);
    let bstate = null;
    function openBatch() {
      ov.classList.add("on"); if (bstate) return;
      const modal = $("div", "k-modal"), list = $("div", "k-blist", `<h2>📊 Batch run</h2><p>Runs the model many times without drawing it, then compares the results with theory. Pick a question:</p>`), mainB = $("div", "k-bmain");
      modal.append(list, mainB); ov.append(modal); ov.addEventListener("pointerdown", e => { if (e.target === ov) ov.classList.remove("on"); });
      mainB.innerHTML = `<div class="k-bhead"><h3></h3></div><div class="k-bbar"></div><div class="k-bchart"></div><div class="k-bfoot"><div class="k-btable"></div><div class="k-bnote"></div></div>`;
      const head = mainB.querySelector("h3"), bar = mainB.querySelector(".k-bbar"), tbl = mainB.querySelector(".k-btable"), noteEl = mainB.querySelector(".k-bnote");
      btn(mainB.querySelector(".k-bhead"), "✕ Close", () => ov.classList.remove("on"));
      const ch = chart(mainB.querySelector(".k-bchart"), {});
      const bRun = btn(bar, "▶ Run", () => runExp(), "primary"), prog = $("div", "k-prog", "<i></i>"), status = $("span", "", ""); status.style.cssText = "color:var(--muted);font-size:12.5px;min-width:110px";
      const bCsv = btn(bar, "⬇ CSV", () => bstate.rows.length && download(o.title.replace(/\W+/g, "-").toLowerCase() + "-batch.csv", bstate.csv()));
      bar.insertBefore(prog, bCsv); bar.insertBefore(status, bCsv);
      btn(bar, "📄 Worksheet", () => ui.worksheet([{ kind: "b", item: bstate.exp }], true)).title = "A printable worksheet for this experiment";
      bstate = { exp: null, rows: [], token: 0, csv() { const e = this.exp; return [(e.xs ? e.xLabel + "," : "") + "repeat,seed," + e.yLabel].concat(this.rows.map(r => (e.xs ? r[0] + "," : "") + r[1] + "," + r[2] + "," + r[3])).join("\n"); } };
      const items = o.batch.map(e => { const b = $("button", "k-bitem", `<b>${e.title}</b><span>${e.question}</span>`); b.onclick = () => pick(e); list.append(b); return [e, b]; });
      function pick(e) { bstate.token++; bstate.exp = e; e._thMemo = null; e._thSlow = false;   /* theory values are remembered only within one run */ bRun.textContent = "▶ Run"; bRun.onclick = () => runExp(); bstate.rows = []; items.forEach(([x, b]) => b.classList.toggle("on", x === e)); head.innerHTML = `${e.title}<p>${e.question} ${e.how || ""}</p>`; noteEl.innerHTML = `<b>Why do the points scatter?</b> ${e.note || "Each run starts from different random numbers, so results vary. The mean of several runs is more trustworthy than any single run, and the standard error says how trustworthy."}`; tbl.innerHTML = ""; status.textContent = e.xs ? `${e.xs.length} settings × ${e.reps || 6} runs` : `${e.reps || 200} runs`; prog.firstChild.style.width = 0; paint(); }
      function paint() {
        const e = bstate.exp, rows = bstate.rows, series = [], extra = { title: "", xLabel: e.xs ? e.xLabel : e.yLabel, yLabel: e.xs ? e.yLabel : "number of runs" };
        if (e.xs) {
          // Each theory value is worked out once and remembered: some theories are themselves a full run of the model
          // (seconds each), and the window repaints after every slice of runs. A theory that takes more than 15 ms
          // per value is only drawn through the experiment's own settings, not sampled 81 times along the axis.
          const memo = e._thMemo || (e._thMemo = new Map());
          const th = x => { if (memo.has(x)) return memo.get(x); let y; const t0 = performance.now(); try { y = e.theory(x); y = y == null || !isFinite(y) ? null : +y; } catch (er) { y = null; } if (performance.now() - t0 > 15) e._thSlow = true; memo.set(x, y); return y; };
          const groups = e.xs.map(x => rows.filter(r => r[0] === x).map(r => r[3])), done = e.xs.map((x, i) => [x, groups[i]]).filter(g => g[1].length);
          if (e.theory) {
            // the theory curve is drawn smoothly between the settings; a theory that only exists AT the settings (a table, a whole number of things) is drawn through those points instead
            const atXs = [...e.xs].sort((u, v) => u - v).map(x => [x, th(x)]), a = Math.min(...e.xs), b = Math.max(...e.xs); let tp = atXs;
            if (!e._thSlow) { tp = []; for (let i = 0; i <= 80; i++) { const x = a + (b - a) * i / 80; tp.push([x, th(x)]); } if (tp.some(q => q[1] == null) && atXs.every(q => q[1] != null)) tp = atXs; }
            series.push({ pts: tp, color: cssVar("--s1"), label: e.theoryLabel || "theory", dash: [6, 4] }); }
          series.push({ pts: rows.map(r => [r[0], r[3]]), type: "dots", color: cssVar("--s0"), alpha: .3, r: 2.5, label: "single runs" });
          series.push({ pts: done.map(([x, g]) => [x, mean(g), se(g)]), type: "err", color: cssVar("--s0"), r: 4.5, label: "mean ± SE" });
          let fitTxt = "";
          if (e.fit && done.length > 2) { const f = linfit(done.map(([x, g]) => [x, mean(g)])), a = Math.min(...e.xs), b = Math.max(...e.xs); series.push({ pts: [[a, f.m * a + f.c], [b, f.m * b + f.c]], color: cssVar("--s2"), label: "best-fit line" }); fitTxt = `<tr><td colspan="6" style="text-align:left">Best-fit line: gradient <b>${sig(f.m)}</b>, intercept ${sig(f.c)}, r = ${f.r.toFixed(3)}</td></tr>`; }
          extra.xMin = Math.min(...e.xs) - (Math.max(...e.xs) - Math.min(...e.xs)) * .05; extra.xMax = Math.max(...e.xs) + (Math.max(...e.xs) - Math.min(...e.xs)) * .05; if (e.yMin != null) extra.yMin = e.yMin; if (e.yMax != null) extra.yMax = e.yMax;
          tbl.innerHTML = `<table><tr><th>${e.xLabel}</th><th>runs</th><th>mean</th><th>SD</th><th>SE</th>${e.theory ? "<th>theory</th>" : ""}</tr>` + done.map(([x, g]) => `<tr><td>${sig(x, 4)}</td><td>${g.length}</td><td>${sig(mean(g))}</td><td>${sig(sd(g))}</td><td>${sig(se(g))}</td>${e.theory ? `<td>${sig(th(x))}</td>` : ""}</tr>`).join("") + fitTxt + "</table>";
        } else {
          const v = rows.map(r => r[3]);
          if (v.length) { const h = histogram(v, e.bins || 24, e.lo, e.hi); series.push({ pts: h.pts, w: h.w, type: "bars", color: cssVar("--s0"), alpha: .8 }); extra.vlines = [{ x: mean(v), color: cssVar("--s2"), label: "mean " + sig(mean(v)) }]; if (e.theory != null) { extra.vlines.push({ x: +e.theory, color: cssVar("--s1"), label: (e.theoryLabel || "theory") + " " + sig(+e.theory), row: 1 }); series.push({ pts: [[+e.theory, 0]], type: "dots", r: 0.01, alpha: 0 }); } }   // an invisible point keeps the theory line on the chart even if every run misses it
          tbl.innerHTML = v.length ? `<table><tr><th>runs</th><th>mean</th><th>SD</th><th>SE</th><th>min</th><th>max</th>${e.theory != null ? "<th>theory</th>" : ""}</tr><tr><td>${v.length}</td><td>${sig(mean(v))}</td><td>${sig(sd(v))}</td><td>${sig(se(v))}</td><td>${sig(Math.min(...v))}</td><td>${sig(Math.max(...v))}</td>${e.theory != null ? `<td>${sig(+e.theory)}</td>` : ""}</tr></table>` : "";
        }
        ch.opts.xFmt = null; ch.draw(series, extra);
      }
      function runExp() {
        const e = bstate.exp, token = ++bstate.token; bstate.rows = []; e._thMemo = null; const tasks = [];
        if (e.xs) { for (let r = 0; r < (e.reps || 6); r++) for (const x of e.xs) tasks.push([x, r]); } else for (let r = 0; r < (e.reps || 200); r++) tasks.push([0, r]);
        let i = 0; const seed0 = (Date.now() % 100000) * 7 + 1; bRun.textContent = "■ Stop"; bRun.onclick = () => { bstate.token++; fin(); };
        const fin = () => { bRun.textContent = "▶ Run again"; bRun.onclick = () => runExp(); paint(); };
        (function slice() {
          if (token !== bstate.token) return; const t = performance.now();
          while (i < tasks.length && performance.now() - t < 40) { const [x, r] = tasks[i], seed = seed0 + i * 101; const y = e.run(x, rng(seed), rng(seed0 + 7919 * (r + 1))); /* 3rd argument: the same random numbers for every x within one repeat */ if (y != null && isFinite(y)) bstate.rows.push([x, r + 1, seed, +(+y).toPrecision(6)]); i++; }
          prog.firstChild.style.width = (100 * i / tasks.length) + "%"; status.textContent = `${i} / ${tasks.length} runs`; paint();
          if (i < tasks.length) setTimeout(slice, 0); else fin();
        })();
      }
      pick(o.batch[0]);
    }
    ui.openBatch = openBatch;
    K_last = ui;
    return ui;
  }
  return { gl: glKit, sound, fx, $, cssVar, col, clamp, lerp, rng, mean, sd, se, linfit, download, sig, slider, seg, toggle, btn, row, readout, note, canvas, pointer, chart, histogram, labels, fixed, ease, tween, app, worksheetDoc, batchSummary, get ui() { return K_last; } };
})();
