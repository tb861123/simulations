/* =====================================================================
   STRUCTURE AND TEXTURE
   STRUCTURE (form) is how a piece is built from sections. Sections that
   return get the same letter: BINARY AB, TERNARY ABA, RONDO ABACA,
   THEME AND VARIATIONS A A¹ A², 32-BAR SONG AABA, VERSE–CHORUS, the
   12-BAR BLUES, and SONATA FORM (exposition: first subject in the tonic,
   second subject in the dominant; development; recapitulation with both
   subjects in the tonic), the form of first movements of symphonies.
   TEXTURE is how the parts fit together at one moment:
     MONOPHONIC      one melody line alone
     HOMOPHONIC      chords moving together with the tune (like a hymn)
     MELODY AND ACCOMPANIMENT   a tune over a pattern (an Alberti bass)
     POLYPHONIC      two or more independent melodies (counterpoint)
     CANON (imitation) the same tune starting later in another part
     HETEROPHONIC    two versions of the same tune at once, one decorated
   Every piece here is composed by the computer from themes, following
   the chosen form, and played in the chosen texture. A SELF-SIMILARITY
   map compares every section with every other: repeats show as bright
   squares, which is how music software finds the structure of a song.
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
const freq = m => 440 * Math.pow(2, (m - 69) / 12);
async function soundOn() { if (!K.sound.on) await K.sound.enable(true); }
const tone = (m, at, dur, vol, type = "triangle") => K.sound.tone(freq(m), { at, dur, vol, type, attack: 0.02 });
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 11];
// keys used by sections: semitones above C and the scale
const AREAS = { I: [0, MAJ, "tonic (C major)"], V: [7, MAJ, "dominant (G major)"], vi: [9, MIN, "relative minor (A minor)"], IV: [5, MAJ, "subdominant (F major)"], dev: [2, MIN, "moving through keys"] };
/* The forms: each section is [letter, key area, variation level, label] */
const FORMS = {
  binary: { name: "Binary (AB)", secs: [["A", "I", 0, "A (ends in the dominant)"], ["B", "V", 0, "B (returns home)"]] },
  ternary: { name: "Ternary (ABA)", secs: [["A", "I", 0, "A"], ["B", "vi", 0, "B (contrast)"], ["A", "I", 0, "A (again)"]] },
  rondo: { name: "Rondo (ABACA)", secs: [["A", "I", 0, "A"], ["B", "V", 0, "B (episode 1)"], ["A", "I", 0, "A"], ["C", "vi", 0, "C (episode 2)"], ["A", "I", 0, "A"]] },
  variations: { name: "Theme and variations", secs: [["A", "I", 0, "Theme"], ["A", "I", 1, "Variation 1 (decorated)"], ["A", "vi", 2, "Variation 2 (minor)"], ["A", "I", 3, "Variation 3 (new rhythm feel)"]] },
  aaba: { name: "32-bar song (AABA)", secs: [["A", "I", 0, "A"], ["A", "I", 0, "A"], ["B", "IV", 0, "B (middle eight)"], ["A", "I", 0, "A"]] },
  pop: { name: "Verse–chorus", secs: [["V", "vi", 0, "Verse"], ["C", "I", 0, "Chorus"], ["V", "vi", 1, "Verse 2"], ["C", "I", 0, "Chorus"], ["B", "IV", 0, "Bridge"], ["C", "I", 0, "Chorus"]] },
  sonata: { name: "Sonata form", secs: [["P", "I", 0, "Exposition: 1st subject (tonic)"], ["S", "V", 0, "Exposition: 2nd subject (dominant)"], ["D", "dev", 0, "Development"], ["P", "I", 0, "Recapitulation: 1st subject"], ["S", "I", 0, "Recapitulation: 2nd subject (now in the tonic)"]] }
};
const TEXTURES = { mono: "Monophonic", homo: "Homophonic", acc: "Melody and accompaniment", poly: "Polyphonic", canon: "Canon (imitation)", hetero: "Heterophonic" };
const BEATS = 8;   // each section: 8 beats (two bars of 4/4)
// a theme for each letter: scale degrees for 8 beats (made once from a seed); contrasting letters use different shapes
function theme(letter, r) { const out = []; let d = letter === "B" || letter === "S" || letter === "C" ? 4 : 0; for (let i = 0; i < BEATS; i++) { if (i === BEATS - 1) d = d > 3 ? 4 : 0; out.push(d); const u = r(); d += u < 0.4 ? 1 : u < 0.8 ? -1 : u < 0.9 ? 2 : -2; d = Math.max(-2, Math.min(9, d)); } return out; }
// turn a section into notes: melody (scale degrees → MIDI in the section's key) with variation, plus accompaniment by texture
function compose(formKey, texture, varAmt, seed) {
  const r = K.rng(seed), themes = {}, F = FORMS[formKey], notes = [], meta = [];
  for (const s of F.secs) if (!themes[s[0]]) themes[s[0]] = theme(s[0], r);
  F.secs.forEach(([L, area, v, lab], si) => {
    const [t, sc] = AREAS[area], t0 = si * BEATS, vr = K.rng(seed * 31 + si * 7), mel = themes[L].map((d, i) => {
      let dd = d; if (L === "D") dd = d + (i % 4 === 0 ? 2 : 0) * (vr() < 0.5 ? 1 : -1);                               // development: fragments shifted around
      if (v + (vr() < varAmt ? 1 : 0) > 0 && i % 2 === 1 && vr() < 0.35 + 0.3 * varAmt) dd += vr() < 0.5 ? 1 : -1;            // variation: some notes changed
      const oct = Math.floor(dd / 7), k = ((dd % 7) + 7) % 7; return 72 + t + 12 * oct + sc[k] - (t > 6 ? 12 : 0); });
    const chordRoot = i => [0, 3, 4, 0][Math.floor(i / 2) % 4];                                                          // I IV V I in the section's key, two beats each
    const triad = i => [0, 2, 4].map(q => { const dd = chordRoot(i) + q, k = dd % 7; return 48 + t + sc[k] + 12 * Math.floor(dd / 7) - (t > 6 ? 12 : 0); });
    mel.forEach((m, i) => { const beat = t0 + i; notes.push({ t: beat, d: 1, m, v: 0 });
      if (v === 1 && i < BEATS - 1) notes.push({ t: beat + 0.5, d: 0.5, m: m + (mel[i + 1] > m ? 2 : -1), v: 0 });     // decorated: passing notes
      if (texture === "homo") triad(i).forEach(q => notes.push({ t: beat, d: 1, m: q + 12, v: 1 }));
      if (texture === "acc") { const tr = triad(i); [tr[0], tr[2], tr[1], tr[2]].forEach((q, j) => notes.push({ t: beat + j * 0.25, d: 0.25, m: q, v: 1 })); }
      if (texture === "poly") { const cm = 60 + t + sc[((6 - i * 2 + 70) % 7)] - (t > 6 ? 12 : 0) + (i % 3 === 0 ? 0 : 0); notes.push({ t: beat + (i % 2 ? 0.5 : 0), d: i % 2 ? 0.5 : 1.5, m: cm, v: 2 }); }
      if (texture === "hetero") { notes.push({ t: beat, d: 0.5, m, v: 2 }); notes.push({ t: beat + 0.5, d: 0.5, m: m + (i % 2 ? 2 : -1), v: 2 }); }
    });
    if (texture === "canon") mel.forEach((m, i) => { if (i + 2 < BEATS) notes.push({ t: t0 + i + 2, d: 1, m: m - 12, v: 2 }); });               // the same tune two beats later, an octave lower
    meta.push({ L, area, v, lab, t0, mel, deg: themes[L] });
  });
  return { notes, meta, len: F.secs.length * BEATS };
}
// similarity of two sections: share of beats with the same scale degree (so a repeat in another key still counts)
function similar(a, b) { let s = 0; const da = degs(a), db = degs(b); for (let i = 0; i < BEATS; i++) if (da[i] === db[i]) s++; return s / BEATS; }
const degs = sec => { const [t, sc] = AREAS[sec.area]; return sec.mel.map(m => { const pc = ((m - t) % 12 + 12) % 12; let best = 0; sc.forEach((q, k) => { if (Math.abs(q - pc) < Math.abs(sc[best] - pc)) best = k; }); return best; }); };
// automatic structure finding: give a new letter to a section unless it is similar enough to an earlier one
function autoLabel(meta, thr = 0.6) { const lab = []; meta.forEach((s, i) => { let L = null; for (let j = 0; j < i; j++) if (similar(s, meta[j]) >= thr) { L = lab[j]; break; } lab.push(L || String.fromCharCode(65 + new Set(lab).size)); }); return lab; }
const trueLabels = meta => { const map = {}; return meta.map(s => map[s.L] || (map[s.L] = String.fromCharCode(65 + Object.keys(map).length))); };
// share of beats where two voices make a dissonance (2nd, 7th or tritone)
function clashes(notes) { const by = {}; for (const n of notes) { const b = Math.floor(n.t); (by[b] = by[b] || {})[n.v] = n.m; } let d = 0, k = 0; for (const b in by) if (by[b][0] != null && by[b][2] != null) { k++; const iv = Math.abs(by[b][0] - by[b][2]) % 12; if ([1, 2, 6, 10, 11].includes(iv)) d++; } return k ? d / k : 0; }
const density = (notes, len) => { let s = 0; for (let t = 0; t < len; t += 0.25) s += notes.filter(n => n.t <= t + 1e-9 && n.t + n.d > t + 1e-9).length; return s / (len * 4); };

// ---------------- The page ----------------
const DEF = { form: "ternary", texture: "acc", varAmt: 0.2, tempo: 110 };
const P = Object.assign({}, DEF); let piece = null, seed = 4, play0 = 0, playing = false, guessMode = false, guess = "";
const ui = K.app({
  title: "Structure and Texture", subject: "Music",
  blurb: "Pieces composed in binary, ternary, rondo, variation, song, verse–chorus and sonata forms, played in six textures, with a map that finds the repeats",
  sound: "Play the piece (the ▶ Play button switches sound on)",
  reset: () => set({}),
  levels: { std: "Standard (GCSE)", adv: "Advanced (A level)", specs: { std: "Eduqas GCSE Music (C660): structure (binary, ternary, rondo, theme and variations, strophic, verse–chorus, 12-bar blues) and texture (monophonic, homophonic, melody and accompaniment, polyphonic, imitation and canon, unison).", adv: "Eduqas A level Music (A660QS) Component 3, musical elements (structure and texture): sonata form in the development of the symphony (exposition with contrasting key areas, development, recapitulation), rondo and variation forms, song forms (AABA) and verse–chorus in popular music; contrapuntal, imitative, homophonic and heterophonic textures." } },
  missions: [
    { title: "Ternary form", q: "Play the ternary piece. Which section comes back? How does the middle section contrast with it?", hint: "A B A: the first section returns at the end. B is in a contrasting key (here the relative minor) with a different tune. The self-similarity map shows A matching A as a bright square.", setup() { set({ form: "ternary" }); } },
    { title: "Rondo", q: "Play the rondo. How many times does A return? What separates the returns?", hint: "A B A C A: the main theme (refrain) returns three times, with contrasting episodes (B, C) in between, like a chorus.", setup() { set({ form: "rondo" }); } },
    { title: "Textures", q: "Play the same piece as monophonic, homophonic, melody and accompaniment, and polyphonic. Describe each texture.", hint: "Monophonic: one line. Homophonic: chords moving with the tune. Melody and accompaniment: a tune over a broken-chord pattern (Alberti bass). Polyphonic: two independent lines.", setup() { set({ form: "ternary", texture: "mono" }); } },
    { title: "Canon", q: "Choose canon. How far apart do the two parts start? Can you hear the tune twice?", hint: "The second part plays the same tune two beats later, an octave lower: imitation. A canon at a distance sounds busy where the parts overlap.", setup() { set({ form: "binary", texture: "canon" }); } },
    { lvl: "adv", title: "Sonata form", q: "Play the sonata form. In which keys are the first and second subjects in the exposition? What changes in the recapitulation?", hint: "Exposition: first subject in the tonic, second in the dominant (a key contrast). Development: themes broken up and moved through keys. Recapitulation: both subjects return in the tonic, resolving the contrast.", setup() { set({ form: "sonata", texture: "acc" }); } },
    { lvl: "adv", title: "Can a computer find the form?", q: "Theme and variations with more and more variation. When does the automatic labelling stop recognising the variations as the theme?", hint: "The map compares scale degrees beat by beat. Light decoration keeps the similarity high; heavier variation drops it below the threshold and the computer calls it a new section, though a listener still hears the theme.", setup() { set({ form: "variations", varAmt: 0.2 }); } },
    { title: "Name that form", q: "Switch on 'Hide the form', press 🎲 for a mystery piece and play it. Which form is it?", hint: "Listen for what comes back and how often: AB, ABA, ABACA, AABA, verse–chorus. Check with the map, then reveal.", setup() { set({}); guessMode = true; ctl.hide.set(true); } }
  ],
  batch: [
    { lvl: "adv", title: "Variation and automatic form-finding", question: "How often does automatic labelling get every section of a theme and variations right, for different amounts of variation?", how: "Random themes; four sections; similarity threshold 60%.", xLabel: "amount of variation", yLabel: "% of pieces labelled correctly", xs: [0, 0.2, 0.4, 0.6, 0.8, 1], reps: 30, yMin: 0, yMax: 100, run: (v, r) => { const p = compose("variations", "mono", v, 1 + r.int(1e6)), a = autoLabel(p.meta).join(""); return a === "AAAA" ? 100 : 0; }, note: "As more notes change, a note-by-note comparison stops recognising the theme. (The minor-key variation is still found, because it is compared in its own key.) Listeners use rhythm, harmony and contour too." },
    { title: "Canon: when do the parts clash?", question: "In a canon, how often do the two parts form a dissonance (2nd, 7th or tritone)?", how: "Random tunes in C major, the second part an octave lower; delay in beats.", xLabel: "delay before the second part (beats)", yLabel: "% of beats dissonant", xs: [1, 2, 3, 4, 6], reps: 20, yMin: 0, run: (d, r) => { const p = compose("binary", "mono", 0, 1 + r.int(1e6)), mel = p.notes.filter(n => n.v === 0 && Number.isInteger(n.t)), two = mel.map(n => ({ t: n.t + d, d: 1, m: n.m - 12, v: 2 })); return 100 * clashes(mel.concat(two)); }, note: "A one-beat delay clashes most: a tune that moves by step puts neighbouring notes a second apart. Longer delays still clash a quarter to two-fifths of the time: composers write tunes that fit against themselves, which is the skill of writing a canon." },
    { title: "How thick is each texture?", question: "How many notes sound at once, on average, in each texture?", how: "Ternary pieces with random themes. 1 monophonic, 2 homophonic, 3 melody and accompaniment, 4 polyphonic, 5 canon, 6 heterophonic.", xLabel: "texture", yLabel: "notes sounding at once", xs: [1, 2, 3, 4, 5, 6], reps: 6, yMin: 0, run: (i, r) => { const p = compose("ternary", Object.keys(TEXTURES)[i - 1], 0, 1 + r.int(1e6)); return density(p.notes, p.len); }, note: "Homophony is thickest (four notes at once); monophony thinnest. Texture is about how parts relate, not only how many there are." }
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "GCSE", text: "Binary AB; ternary ABA; rondo ABACA (a refrain with episodes); theme and variations A A¹ A²; strophic (same music each verse); verse–chorus; 12-bar blues (I I I I IV IV I I V IV I I)." },
      { lvl: "std", tag: "GCSE", text: "Textures: monophonic (one line), homophonic (chordal), melody and accompaniment, polyphonic or contrapuntal (independent lines), imitation and canon, unison and octaves." },
      { lvl: "adv", tag: "A660 structure", text: "Sonata form: exposition (first subject in the tonic, transition, second subject in the dominant or relative major), development (fragmentation, modulation), recapitulation (both subjects in the tonic), often a coda." },
      { lvl: "adv", tag: "A660 structure", text: "In popular music: intro, verse, pre-chorus, chorus, bridge (middle eight), outro; 32-bar song form AABA in jazz standards and musicals." },
      { lvl: "adv", tag: "A660 texture", text: "Heterophony: simultaneous variants of one melody (common in folk and non-Western music). Contrapuntal devices: imitation, canon, fugue, inversion, augmentation." }
    ],
    questions: [
      { lvl: "std", marks: 2, q: "What is the difference between binary and ternary form?", ans: "<ul><li>binary: two sections, AB (often each repeated)</li><li>ternary: three sections, ABA: the first section returns after a contrast</li></ul>" },
      { lvl: "std", marks: 2, q: "Describe rondo form.", ans: "<ul><li>ABACA (and so on)</li><li>a main theme (the refrain) keeps returning between contrasting episodes</li></ul>" },
      { lvl: "std", marks: 2, q: "Give the chord pattern of a 12-bar blues.", ans: "<ul><li>I I I I | IV IV I I | V IV I I</li><li>(the last bar is often V, the turnaround, to lead back to the start)</li></ul>" },
      { lvl: "std", marks: 2, q: "What is a canon?", ans: "<ul><li>strict imitation: one part copies another exactly, starting a little later</li><li>e.g. a round such as 'London's Burning', or Pachelbel's Canon</li></ul>" },
      { lvl: "std", marks: 2, q: () => `Describe the structure of this piece: ${piece ? piece.meta.map(s => s.L).join(" ") : ""}.`, ans: () => `<ul><li>${FORMS[P.form].name}</li><li>${piece ? piece.meta.map(s => s.lab).join("; ") : ""}</li></ul>` },
      { lvl: "std", marks: 2, q: "What is the difference between a homophonic and a polyphonic texture?", ans: "<ul><li>homophonic: parts move together in chords with the melody</li><li>polyphonic: two or more independent melodies at once</li></ul>" },
      { lvl: "adv", marks: 3, q: "Describe what happens in the development section of a sonata-form movement.", ans: "<ul><li>themes from the exposition are broken into fragments, sequenced and combined</li><li>the music modulates through several keys, often remote ones, building tension</li><li>it usually ends on a dominant pedal, preparing the return of the tonic in the recapitulation</li></ul>" },
      { lvl: "adv", marks: 4, q: "Describe the key relationships in sonata form and explain why the recapitulation is in the tonic.", ans: "<ul><li>first subject in the tonic, second subject in a contrasting key (dominant, or relative major in minor keys)</li><li>development moves through other keys</li><li>recapitulation: both subjects in the tonic</li><li>this resolves the tension of the key contrast and ends the movement in the home key</li></ul>" }
    ]
  },
  notes: `<h3>How it works</h3>
<ul><li>Each letter of the form gets its own 8-beat theme: a random walk on scale degrees, ending on the tonic or the dominant. Sections are placed in key areas (tonic, dominant, relative minor, subdominant, or wandering for a development).</li>
<li>Variations change some notes (more with the variation slider); variation 1 adds passing notes, variation 2 is in the minor.</li>
<li>Textures are added beat by beat: block chords (I–IV–V–I, two beats each) for homophony; a broken-chord (Alberti) pattern for melody and accompaniment; an independent counter-melody for polyphony; the tune two beats later an octave lower for canon; a decorated copy for heterophony.</li>
<li>The self-similarity map compares the scale degrees of every pair of sections beat by beat. Automatic labelling gives a section an earlier letter if at least 60% of its beats match.</li></ul>
<h3>Simplifications</h3><ul><li>Every section is 8 beats; real sections are much longer and their rhythms vary.</li><li>The computer's tunes and counterpoint are simple and break some rules.</li></ul>`
});

// ---------------- Controls ----------------
const ctl = {}; let g = ui.group("Piece");
ctl.form = K.seg(g, { label: "Form", value: "ternary", options: Object.entries(FORMS).map(([k, f]) => [k, f.name]), on: v => { P.form = v; recompose(); } });
ctl.texture = K.seg(g, { label: "Texture", value: "acc", options: Object.entries(TEXTURES).map(([k, n]) => [k, n]), on: v => { P.texture = v; recompose(); } });
ctl.varAmt = K.slider(g, { label: "Amount of variation in repeats", min: 0, max: 1, step: 0.1, value: 0.2, on: v => { P.varAmt = v; recompose(); } });
ctl.tempo = K.slider(g, { label: "Tempo", min: 60, max: 180, step: 5, value: 110, unit: "bpm", on: v => P.tempo = v });
let rr = K.row(g); K.btn(rr, "▶ Play", () => play(), "primary"); K.btn(rr, "■ Stop", () => { K.sound.stop(); playing = false; }); K.btn(rr, "🎲 New themes", () => { seed++; if (guessMode) { P.form = Object.keys(FORMS)[K.rng(seed).int(ui.level === "adv" ? 7 : 6)]; } recompose(); });
ctl.hide = K.toggle(g, { label: "Hide the form (mystery piece)", value: false, on: v => { guessMode = v; } });
const read = K.readout(ui.group("Analysis"), [["f", "form"], ["l", "sections"], ["a", "automatic labels"], ["d", "notes at once (average)"]]);
function sync() { ctl.form.set(P.form); ctl.texture.set(P.texture); ctl.varAmt.set(P.varAmt); ctl.tempo.set(P.tempo); const adv = ui.level === "adv"; ctl.form.el.querySelectorAll("button").forEach((b, i) => b.style.display = adv || Object.keys(FORMS)[i] !== "sonata" ? "" : "none"); ctl.texture.el.querySelectorAll("button").forEach((b, i) => b.style.display = adv || Object.keys(TEXTURES)[i] !== "hetero" ? "" : "none"); }
function set(o) { Object.assign(P, DEF, o); guessMode = false; ctl.hide.set(false); sync(); recompose(); }
function recompose() { piece = compose(P.form, P.texture, P.varAmt, seed); playing = false; K.sound.stop && K.sound.stop(); }
async function play() { await soundOn(); K.sound.stop(); const b = 60 / P.tempo; for (const n of piece.notes) tone(n.m, n.t * b, n.d * b * 0.95, n.v === 0 ? 0.13 : 0.06, n.v === 2 ? "sine" : "triangle"); playing = true; play0 = performance.now(); }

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
const TX = (c, s, x, y, col = "#aab6cc", al = "left", f = "12px") => { c.fillStyle = col; c.font = f + " Segoe UI,sans-serif"; c.textAlign = al; c.fillText(s, x, y); };
const LCOL = { A: "#5ad1ff", B: "#ffb454", C: "#7ee787", V: "#c4a1ff", P: "#5ad1ff", S: "#ffb454", D: "#ff7b9c" };
const VCOL = ["#ffd166", "#5ad1ff", "#ff7b9c"];
function draw() {
  const c = cv.ctx, w = cv.w, h = cv.h; c.fillStyle = "#0b1020"; c.fillRect(0, 0, w, h); if (!piece) return;
  const hide = guessMode, b = 60 / P.tempo, now = playing ? (performance.now() - play0) / 1000 / b : -1; if (now > piece.len + 1) playing = false;
  TX(c, hide ? "🕵 Mystery piece: what is its form?" : `${FORMS[P.form].name} · ${TEXTURES[P.texture]}`, 24, 32, "#eef2f8", "left", "600 15px");
  // form timeline
  const x0 = 30, x1 = w - 20, X = t => x0 + (x1 - x0) * t / piece.len;
  piece.meta.forEach((s, i) => { const xa = X(s.t0), xb = X(s.t0 + BEATS); c.globalAlpha = s.v ? 0.65 : 0.9; LOOK.card(c, xa + 1, 48, xb - xa - 2, 34, { r: 6, fill: hide ? "#3a4a6b" : (LCOL[s.L] || "#8fa0bf"), blur: 8, dy: 3 }); c.globalAlpha = 1;
    TX(c, hide ? "?" : s.L + (s.v ? "¹²³"[s.v - 1] : ""), (xa + xb) / 2, 70, "#0b1020", "center", "600 16px"); if (!hide) TX(c, s.lab.length > 26 ? s.lab.slice(0, 26) + "…" : s.lab, (xa + xb) / 2, 98, "#aab6cc", "center", "10.5px"); if (!hide) TX(c, AREAS[s.area][2].split(" (")[0], (xa + xb) / 2, 112, "#8fa0bf", "center", "10px"); });
  // piano roll
  const y0 = 130, y1 = h - 20, lo = Math.min(...piece.notes.map(n => n.m)) - 2, hi = Math.max(...piece.notes.map(n => n.m)) + 2, Y = m => y1 - (m - lo) / (hi - lo) * (y1 - y0), rh = Math.max(3, (y1 - y0) / (hi - lo) - 1);
  c.strokeStyle = "#1f2c47"; for (let m = lo; m <= hi; m++) if (m % 12 === 0) { c.beginPath(); c.moveTo(x0, Y(m)); c.lineTo(x1, Y(m)); c.stroke(); TX(c, "C" + (m / 12 - 1), x0 - 4, Y(m) + 4, "#8fa0bf", "right", "9.5px"); }
  for (const n of piece.notes) { c.fillStyle = VCOL[n.v]; c.globalAlpha = now >= n.t && now < n.t + n.d ? 1 : 0.6; LOOK.rr(c, X(n.t) + 1, Y(n.m) - rh / 2, Math.max(2, X(n.t + n.d) - X(n.t) - 2), rh, Math.min(3, rh / 2)); c.fill(); } c.globalAlpha = 1;   /* notes as rounded blocks */
  if (now >= 0) { c.strokeStyle = "#fff"; c.beginPath(); c.moveTo(X(now), 44); c.lineTo(X(now), y1); c.stroke(); }
  TX(c, "yellow: melody · blue: accompaniment · pink: second part", x1, h - 4, "#8fa0bf", "right", "10.5px");
  ui.hud("");
}
function charts() { if (!piece) return; const n = piece.meta.length, pts = [];
  // self-similarity map, drawn as a grid of squares by brightness (a heat map from bars)
  chA.opts.title = "Self-similarity map (bright = alike)"; chA.opts.xLabel = "section"; chA.opts.yLabel = "section"; chA.opts.xFmt = v => Math.abs(v - Math.round(v)) < 0.01 ? String(Math.round(v)) : ""; chA.opts.yFmt = chA.opts.xFmt;
  const ser = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const s = similar(piece.meta[i], piece.meta[j]); ser.push({ pts: [[i + 1, j + 1]], type: "dots", r: Math.max(2, 22 * s), color: `rgba(255,209,102,${0.15 + 0.85 * s})`, label: "" }); }
  chA.draw(ser, { xMin: 0.4, xMax: n + 0.6, yMin: 0.4, yMax: n + 0.6 });
  const dens = []; for (let t = 0; t < piece.len; t += 0.5) dens.push([t, piece.notes.filter(q => q.t <= t + 1e-9 && q.t + q.d > t + 1e-9).length]);
  chB.opts.title = "Notes sounding at once (texture density)"; chB.opts.xLabel = "beat"; chB.opts.yLabel = "notes"; chB.draw([{ pts: dens, color: "#5ad1ff", label: TEXTURES[P.texture] }], { xMin: 0, xMax: piece.len, yMin: 0 });
  const hide = guessMode; read.set("f", hide ? "?" : FORMS[P.form].name); read.set("l", hide ? "?" : trueLabels(piece.meta).join(" ")); read.set("a", autoLabel(piece.meta).join(" ")); read.set("d", density(piece.notes, piece.len).toFixed(1));
}
let frame = 0;
ui.onLevel = () => sync();
ui.run(() => { }, () => { draw(); if (frame++ % 8 === 0) charts(); });
set({});
ui.tip("Choose a form and a texture, then ▶ Play. Coloured blocks show the sections; the map finds the repeats.", 7000);
