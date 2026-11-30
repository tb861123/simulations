/* =====================================================================
   NEURAL NETWORKS AND MACHINE LEARNING
   SUPERVISED LEARNING: the computer is shown examples WITH the right
   answers (labelled data) and adjusts itself to reduce its errors.
   An artificial NEURON adds up its inputs × WEIGHTS, adds a BIAS, and
   passes the total through an ACTIVATION function:
       output = σ(w₁x + w₂y + b),   σ(z) = 1/(1 + e^(−z))  (0 to 1)
   One neuron can only draw a straight dividing line. A NETWORK with a
   HIDDEN LAYER of neurons can draw curved boundaries (it can solve XOR).
   TRAINING by gradient descent: for each example, measure the error,
   then BACK-PROPAGATE it: nudge every weight a little in the direction
   that reduces the error (the size of the nudge is the LEARNING RATE).
   One pass through all the training data is an EPOCH.
   Data is split into a TRAINING set and a TEST set: a network that is
   perfect on training data but poor on new data has OVERFITTED.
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
// ---------------- 1. Data sets (points in −1 … 1, label 0 or 1) ----------------
function makeData(kind, n, r, noise) {
  const out = []; const g = () => r.gauss() * noise;
  for (let i = 0; i < n; i++) {
    let x = 2 * r() - 1, y = 2 * r() - 1, c;
    if (kind === "line") c = +(y > 0.6 * x + 0.1);
    else if (kind === "xor") c = +((x > 0) !== (y > 0));
    else if (kind === "circle") c = +(x * x + y * y < 0.42);
    else { const t = r() * 3 * Math.PI, k = i % 2, rr = t / (3 * Math.PI) * 0.9 + 0.08; x = rr * Math.cos(t + k * Math.PI); y = rr * Math.sin(t + k * Math.PI); c = k; }
    out.push([Math.max(-1, Math.min(1, x + g())), Math.max(-1, Math.min(1, y + g())), c]);   // noise can't push a point off the picture
  }
  return out;
}
// ---------------- 2. A small network: 2 inputs → H hidden (tanh) → 1 output (sigmoid). H = 0 means a single neuron. ----------------
const sig = z => 1 / (1 + Math.exp(-z));
function newNet(H, r) { const w = () => (r() * 2 - 1) * 1; return H === 0 ? { H, w: [w(), w()], b: 0 } : { H, W1: Array.from({ length: H }, () => [w(), w()]), b1: Array.from({ length: H }, () => 0), w2: Array.from({ length: H }, () => w()), b2: 0 }; }
function forward(N, x, y) { if (N.H === 0) return { o: sig(N.w[0] * x + N.w[1] * y + N.b) }; const h = N.W1.map((wv, j) => Math.tanh(wv[0] * x + wv[1] * y + N.b1[j])); let z = N.b2; for (let j = 0; j < N.H; j++) z += N.w2[j] * h[j]; return { o: sig(z), h }; }
// one step of gradient descent on one example (cross-entropy loss): back-propagation
function train1(N, x, y, t, lr) {
  const f = forward(N, x, y), d = f.o - t;                     // error signal at the output
  if (N.H === 0) { N.w[0] -= lr * d * x; N.w[1] -= lr * d * y; N.b -= lr * d; return; }
  for (let j = 0; j < N.H; j++) { const dh = d * N.w2[j] * (1 - f.h[j] * f.h[j]); N.w2[j] -= lr * d * f.h[j]; N.W1[j][0] -= lr * dh * x; N.W1[j][1] -= lr * dh * y; N.b1[j] -= lr * dh; }
  N.b2 -= lr * d;
}
function epoch(N, data, lr, r) { const idx = data.map((_, i) => i); for (let i = idx.length - 1; i > 0; i--) { const j = r.int(i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; } for (const i of idx) train1(N, data[i][0], data[i][1], data[i][2], lr); }
function evalSet(N, data) { let loss = 0, ok = 0; for (const [x, y, t] of data) { const o = Math.min(1 - 1e-9, Math.max(1e-9, forward(N, x, y).o)); loss -= t * Math.log(o) + (1 - t) * Math.log(1 - o); if ((o > 0.5) === (t === 1)) ok++; } return { loss: loss / data.length, acc: ok / data.length }; }
function trainFor(kind, H, epochs, lr, r, nTrain = 100, noise = 0.05) { const tr = makeData(kind, nTrain, r, noise), te = makeData(kind, 300, r, noise), N = newNet(H, r); for (let e = 0; e < epochs; e++) epoch(N, tr, lr, r); return { N, tr: evalSet(N, tr), te: evalSet(N, te) }; }

// ---------------- 3. State ----------------
const DEF = { data: "line", H: 0, lr: 0.3, n: 120, noise: 0.05, speed: 4, testFrac: 0.3 };
const P = Object.assign({}, DEF);
let rand = K.rng(Date.now() % 1e6), train = [], test = [], net = null, ep = 0, hist = [], acc = 0;
function restart(newData = true) { if (newData) { const all = makeData(P.data, P.n, rand, P.noise), k = Math.round(P.n * (1 - P.testFrac)); train = all.slice(0, k); test = all.slice(k); } net = newNet(P.H, rand); ep = 0; hist = []; record(); }
function record() { const a = evalSet(net, train), b = test.length ? evalSet(net, test) : a; hist.push([ep, a.loss, b.loss, a.acc, b.acc]); if (hist.length > 600) hist.shift(); }

// ---------------- 4. The page ----------------
const ui = K.app({
  title: "Neural Networks and Machine Learning", subject: "Computer Science",
  blurb: "Train a neuron, then a small network, to sort coloured points: weights, activation, back-propagation, learning rate, epochs, and overfitting",
  reset: () => restart(false), step: () => { epoch(net, train, P.lr, rand); ep++; record(); },
  levels: { std: "AI concepts", adv: "A Level (9618)", specs: {
    std: "Cambridge International AS & A Level Computer Science 9618: an introduction to how machine learning works, using labelled data to train a single artificial neuron to separate two groups of points. (AI and machine learning are examined at A Level, topic 18.)",
    adv: "Cambridge International AS & A Level Computer Science 9618 (A Level) topic 18.1 Artificial Intelligence: machine learning (supervised, unsupervised, reinforcement), deep learning, artificial neural networks with input, hidden and output layers, weights, activation and back propagation of errors; regression methods. Training and test data and overfitting." } },
  missions: [
    { title: "One neuron, one straight line", q: "Press ▶ and let one neuron train on data that a straight line can split. Watch the boundary move. How many epochs until it is (nearly) all correct?", hint: "A single neuron's output is σ(w₁x + w₂y + b), so its boundary (output = 0.5) is the straight line w₁x + w₂y + b = 0. Gradient descent nudges the weights after each example until the line separates the classes, usually within a few epochs.", setup: () => set({ data: "line", H: 0 }) },
    { title: "Learning rate", q: "Try a learning rate of 0.02, then 3. What happens to the loss curve in each case?", hint: "Too small: steady but very slow progress. Too large: the weights overshoot, so the loss jumps about. A good learning rate is a compromise.", setup: () => set({ data: "line", H: 0, lr: 0.02 }) },
    { title: "XOR defeats one neuron", q: "XOR data: the top-left and bottom-right are one class, the other corners the other. Can one neuron learn it? What is the best accuracy it can reach?", hint: "No straight line can separate XOR, so a single neuron gets stuck around 50–75% accuracy, however long it trains. This (Minsky and Papert, 1969) is why hidden layers are needed.", setup: () => set({ data: "xor", H: 0 }) },
    { lvl: "adv", title: "A hidden layer solves XOR", q: "Give the network 4 hidden neurons and train on XOR. What shape is the boundary now? How many epochs does it take?", hint: "Each hidden neuron draws its own line; the output neuron combines them into a bent boundary that separates XOR completely (usually within a couple of hundred epochs).", setup: () => set({ data: "xor", H: 4, lr: 0.3 }) },
    { lvl: "adv", title: "Circles and spirals", q: "Try the circle data with 2, 4 and 8 hidden neurons. Then the spiral. Which needs more neurons? Why?", hint: "A circle needs at least 3 straight pieces (a triangle-ish boundary), so 2 hidden neurons is not enough. The spiral twists several times and needs many neurons and many epochs: a deeper or wider network can represent more complicated boundaries.", setup: () => set({ data: "circle", H: 2 }) },
    { lvl: "adv", title: "Overfitting", q: "Spiral, few points (40), lots of noise, 16 hidden neurons. Compare the training and test accuracy as it trains. What goes wrong?", hint: "Training accuracy keeps rising, but test accuracy stalls or falls: the network learns the noise in the few training points (overfitting). More data, fewer neurons or stopping early all help.", setup: () => set({ data: "spiral", H: 16, n: 40, noise: 0.15, lr: 0.3 }) },
  ],
  batch: [
    { title: "How fast does one neuron learn a straight line?", question: "Training a single neuron on 100 linearly separable points, what is its test accuracy after 20 epochs?", how: "Each run: new data and random starting weights.", yLabel: "test accuracy", reps: 60, bins: 20, lo: 0.5, hi: 1, run: (x, r) => trainFor("line", 0, 20, 0.3, r).te.acc, note: "Nearly always above 95%: a straight boundary is exactly what one neuron can represent. The few errors are points close to the line." },
    { title: "Single neuron against XOR", question: "What test accuracy can a single neuron reach on XOR data, after 100 epochs?", how: "Each run: new data and starting weights.", yLabel: "test accuracy", reps: 60, bins: 20, lo: 0.2, hi: 1, theory: 0.5, theoryLabel: "chance: the loss is lowest with every output ≈ 0.5", run: (x, r) => trainFor("xor", 0, 100, 0.3, r).te.acc, note: "Around 50%. The best any straight line could do is 75% (it must get one quadrant wrong), but gradient descent doesn't even find that: for XOR the error (cross-entropy) is smallest when the weights shrink towards zero and every output is about 0.5, a coin toss. A hidden layer is needed." },
    { title: "Hidden neurons and the circle (A level)", question: "How does test accuracy on the circle data depend on the number of hidden neurons (200 epochs)?", how: "Each point: one training run.", xLabel: "hidden neurons", yLabel: "test accuracy", xs: [0, 1, 2, 3, 4, 6, 8], reps: 4, yMin: 0.4, yMax: 1, run: (H, r) => trainFor("circle", H, 200, 0.3, r).te.acc, note: "One neuron is no better than guessing well; accuracy climbs as hidden neurons are added (at least 3 straight pieces are needed to wrap round a circle) and levels off around 4–6. Single runs vary because the starting weights are random." },
    { title: "Overfitting and training-set size (A level)", question: "Spiral data, 16 hidden neurons, 300 epochs. How big is the gap between training and test accuracy for different amounts of training data?", how: "Each point: one training run; records training accuracy − test accuracy.", xLabel: "training points", yLabel: "train − test accuracy", xs: [20, 40, 80, 160, 320], reps: 3, yMin: -0.1, yMax: 0.6, run: (n, r) => { const t = trainFor("spiral", 16, 300, 0.3, r, n, 0.1); return t.tr.acc - t.te.acc; }, note: "With little data the network memorises the training points and does worse on new ones (a big gap). More data shrinks the gap." },
  ],
  revise: {
    ideas: [
      { lvl: "std", tag: "18.1", text: "Machine learning: a program improves its performance on a task from data rather than being explicitly programmed. Supervised learning uses labelled examples; unsupervised finds patterns in unlabelled data; reinforcement learns by trial, error and rewards." },
      { lvl: "std", tag: "18.1", text: "An artificial neuron: weighted sum of inputs plus a bias, passed through an activation function (e.g. sigmoid). Training adjusts the weights to reduce the error." },
      { lvl: "adv", tag: "18.1", text: "An artificial neural network has an input layer, one or more hidden layers and an output layer. Deep learning uses many hidden layers. Hidden layers let it learn non-linear boundaries (one neuron alone only gives a straight line)." },
      { lvl: "adv", tag: "18.1", text: "Back propagation: work out the error at the output, pass it backwards through the network to find how much each weight contributed, and adjust each weight against its gradient × learning rate. Repeat for many epochs." },
      { lvl: "adv", tag: "18.1", text: "Training data is used to adjust the weights; separate test data checks the model on unseen examples. Overfitting: excellent on training data, poor on test data." },
    ],
    questions: [
      { lvl: "std", marks: 3, q: () => net && net.H === 0 ? `A neuron has weights ${net.w[0].toFixed(2)} and ${net.w[1].toFixed(2)} and bias ${net.b.toFixed(2)}, with a sigmoid activation. Calculate its output for the input (0.5, −0.5).` : "A neuron has weights 2 and −1 and bias 0.5, with a sigmoid activation. Calculate its output for the input (0.5, −0.5).", ans: () => { const w = net && net.H === 0 ? net.w : [2, -1], b = net && net.H === 0 ? net.b : 0.5, z = w[0] * 0.5 - w[1] * 0.5 + b; return `<ul><li>z = ${w[0].toFixed(2)} × 0.5 + ${w[1].toFixed(2)} × (−0.5) + ${b.toFixed(2)} = ${z.toFixed(3)}</li><li>output = 1/(1 + e^(−z)) = ${sig(z).toFixed(3)}</li><li>${sig(z) > 0.5 ? "above 0.5: class 1" : "below 0.5: class 0"}</li></ul>`; } },
      { lvl: "std", marks: 3, q: "State the difference between supervised, unsupervised and reinforcement learning, with an example of each.", ans: "<ul><li>Supervised: trained on labelled examples with the right answers, e.g. classifying emails as spam using emails already marked spam/not spam (1)</li><li>Unsupervised: finds patterns or groups in unlabelled data, e.g. clustering customers by shopping habits (1)</li><li>Reinforcement: learns by trial and error from rewards and penalties, e.g. a program learning to play a game (1)</li></ul>" },
      { lvl: "std", marks: 2, q: "Explain why the labelled data is split into a training set and a test set.", ans: "<ul><li>the training set is used to adjust the weights (1)</li><li>the test set is unseen during training, so it shows how well the model works on new data and reveals overfitting (1)</li></ul>" },
      { lvl: "adv", marks: 3, q: "Explain why a neural network with a hidden layer can classify XOR data but a single neuron cannot.", ans: "<ul><li>a single neuron's decision boundary is a straight line</li><li>XOR's classes cannot be separated by one straight line</li><li>hidden neurons each make a boundary that the output neuron combines into a non-linear (bent) boundary</li></ul>" },
      { lvl: "adv", marks: 3, q: "Describe how back propagation is used to train a neural network.", ans: "<ul><li>inputs are passed forward and the output is compared with the correct (labelled) answer to find the error</li><li>the error is propagated backwards to find each weight's contribution (gradient)</li><li>each weight is adjusted by a small amount (learning rate) to reduce the error; repeated over many epochs</li></ul>" },
      { lvl: "adv", marks: 2, q: "State what is meant by overfitting and one way to reduce it.", ans: "<ul><li>the model fits the training data (including its noise) too closely and performs poorly on new data</li><li>e.g. use more training data, a simpler network, or stop training when test error starts to rise</li></ul>" },
    ]
  },
  notes: `<h3>What the page does</h3><ul><li>Points are labelled orange (class 1) or blue (class 0). Filled points train the network; ringed points are kept back as test data. The background shows the network's output everywhere: its decision boundary is where the colour changes (output 0.5).</li><li>Each epoch shows every training point once in a random order; after each point every weight is updated by back-propagation of the cross-entropy error (stochastic gradient descent).</li><li>Hidden neurons use tanh; the output neuron uses the sigmoid function.</li></ul>
<h3>Simplifications</h3><ul><li>Real networks have thousands to billions of weights, many layers, and are trained on huge data sets with more advanced optimisers.</li><li>Starting weights are random, so two runs can end differently.</li><li>Only two inputs (x, y), so the boundary can be drawn.</li></ul>`,
});

// ---------------- 5. Controls ----------------
const C = {};
let g = ui.group("Data");
C.data = K.seg(g, { value: "line", options: [["line", "straight line"], ["xor", "XOR"], ["circle", "circle"], ["spiral", "spiral"]], on: v => { P.data = v; restart(); } });
C.n = K.slider(g, { label: "Number of points", min: 20, max: 300, step: 10, value: 120, on: v => { P.n = v; restart(); } });
C.noise = K.slider(g, { label: "Noise", min: 0, max: 0.3, step: 0.01, value: 0.05, on: v => { P.noise = v; restart(); } });
g = ui.group("Network");
C.H = K.slider(g, { label: "Hidden neurons", min: 0, max: 16, step: 1, value: 0, fmt: v => v ? String(v) : "none (one neuron)", on: v => { P.H = v; restart(false); } });
C.lr = K.slider(g, { label: "Learning rate", min: 0.01, max: 3, step: 0.01, value: 0.3, on: v => P.lr = v });
C.speed = K.slider(g, { label: "Epochs per second", min: 0.5, max: 60, step: 0.5, value: 4, on: v => P.speed = v });
ui.headerSpeed(C.speed);   // playback speed lives in the header, beside Pause and Reset
let rw = K.row(g); K.btn(rw, "🎲 New data", () => restart(), "primary"); K.btn(rw, "Reset the weights", () => restart(false));
const read = K.readout(ui.group("Training"), [["ep", "Epoch"], ["tr", "Training accuracy"], ["te", "Test accuracy"], ["w", "Weights"]]);
function showCtl() { C.H.el.style.display = ui.level === "adv" ? "" : "none"; }
function set(o) { Object.assign(P, DEF, o); if (P.H > 0 && ui.setLevel && ui.level !== "adv") ui.setLevel("adv"); for (const k of ["data", "n", "noise", "H", "lr", "speed"]) C[k].set(P[k]); showCtl(); restart(); }

// ---------------- 6. Drawing ----------------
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
const chA = K.chart(ui.dock, { title: "Loss (error) during training", xLabel: "epoch", yLabel: "loss", yMin: 0 });
const chB = K.chart(ui.dock, { title: "Accuracy", xLabel: "epoch", yLabel: "accuracy", yMin: 0.3, yMax: 1 });
const TX = (c, s, x, y, col = "#c9d4ea", al = "left", f = "12px") => { c.fillStyle = col; c.font = f + " Segoe UI,system-ui,sans-serif"; c.textAlign = al; c.fillText(s, x, y); };
let img = null;
function draw() {
  const c = cv.ctx, w = cv.w, h = cv.h; c.fillStyle = "#0b1222"; c.fillRect(0, 0, w, h); if (!net) return;
  const S = Math.min(h - 30, w * 0.6), x0 = 15, y0 = (h - S) / 2, X = v => x0 + (v + 1) / 2 * S, Y = v => y0 + (1 - v) / 2 * S, G = 60, cs = S / G;
  for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) { const o = forward(net, -1 + (i + 0.5) * 2 / G, 1 - (j + 0.5) * 2 / G).o; const mix = (v, bg) => Math.round(bg + 0.35 * (v - bg)); c.fillStyle = `rgb(${mix(60 + 195 * o, 11)},${mix(110 + 60 * (1 - Math.abs(o - 0.5) * 2), 18)},${mix(255 - 200 * o, 34)})`; c.fillRect(Math.floor(x0 + i * cs), Math.floor(y0 + j * cs), Math.ceil(cs) + 1, Math.ceil(cs) + 1); }
  // the boundary (output = 0.5), traced by marching over the grid
  c.fillStyle = "#fff"; for (let i = 0; i < 120; i++) for (let j = 0; j < 120; j++) { const a = forward(net, -1 + i / 60, 1 - j / 60).o - 0.5, b = forward(net, -1 + (i + 1) / 60, 1 - j / 60).o - 0.5, d = forward(net, -1 + i / 60, 1 - (j + 1) / 60).o - 0.5; if (a * b < 0 || a * d < 0) c.fillRect(x0 + i / 120 * S, y0 + j / 120 * S, 2, 2); }
  c.strokeStyle = "#3a4a6e"; c.strokeRect(x0, y0, S, S);
  for (const [x, y, t] of train) LOOK.ball(c, X(x), Y(y), 4.8, t ? "#ffb454" : "#5ad1ff");
  for (const [x, y, t] of test) { c.strokeStyle = t ? "#ffb454" : "#5ad1ff"; c.lineWidth = 2; c.beginPath(); c.arc(X(x), Y(y), 5, 0, 6.3); c.stroke(); c.lineWidth = 1; }
  // the network diagram, weights shown by line thickness and colour
  const nx = x0 + S + 40, nw = w - nx - 20; if (nw > 120) {
    const L0 = [[nx + 20, h * 0.35], [nx + 20, h * 0.65]], hidden = net.H ? Array.from({ length: net.H }, (_, j) => [nx + nw / 2, h * (0.1 + 0.8 * (net.H === 1 ? 0.5 : j / (net.H - 1)))]) : [], out = [nx + nw - 20, h * 0.5];
    const line = (a, b, wt) => { c.strokeStyle = wt > 0 ? "rgba(255,180,84,.8)" : "rgba(90,209,255,.8)"; c.lineWidth = Math.min(6, 0.5 + Math.abs(wt) * 1.2); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.lineWidth = 1; };
    if (net.H === 0) { line(L0[0], out, net.w[0]); line(L0[1], out, net.w[1]); } else { hidden.forEach((hh, j) => { line(L0[0], hh, net.W1[j][0]); line(L0[1], hh, net.W1[j][1]); line(hh, out, net.w2[j]); }); }
    const node = (p, lab) => { LOOK.disc(c, p[0], p[1], 14, "#1c2742", { stroke: "#c9d4ea", lw: 1 }); TX(c, lab, p[0], p[1] + 4, "#fff", "center", "600 11px"); };
    node(L0[0], "x"); node(L0[1], "y"); hidden.forEach(hh => node(hh, "h")); node(out, "out");
    TX(c, "input", nx + 20, h - 14, "#8fa0bf", "center", "11px"); if (net.H) TX(c, "hidden layer", nx + nw / 2, h - 14, "#8fa0bf", "center", "11px"); TX(c, "output", nx + nw - 20, h - 14, "#8fa0bf", "center", "11px");
    TX(c, "orange line: positive weight · blue: negative", nx, 18, "#8fa0bf", "left", "11px"); TX(c, "thicker line: bigger weight", nx, 32, "#8fa0bf", "left", "11px");
  }
  const last = hist[hist.length - 1]; ui.hud(`epoch ${ep}<br>train ${(100 * last[3]).toFixed(0)}% · test ${(100 * last[4]).toFixed(0)}%`);
}
function panels() {
  const last = hist[hist.length - 1]; read.set("ep", ep); read.set("tr", (100 * last[3]).toFixed(1) + "%"); read.set("te", test.length ? (100 * last[4]).toFixed(1) + "%" : "–");
  read.set("w", net.H === 0 ? `w₁ ${net.w[0].toFixed(2)}, w₂ ${net.w[1].toFixed(2)}, b ${net.b.toFixed(2)}` : `${net.H * 3 + net.H + 1} weights and biases`);
  chA.draw([{ pts: hist.map(q => [q[0], q[1]]), color: K.cssVar("--s1"), label: "training" }, { pts: hist.map(q => [q[0], q[2]]), color: K.cssVar("--s0"), label: "test" }]);
  chB.draw([{ pts: hist.map(q => [q[0], q[3]]), color: K.cssVar("--s1"), label: "training" }, { pts: hist.map(q => [q[0], q[4]]), color: K.cssVar("--s0"), label: "test" }]);
}
let frame = 0;
ui.run(dt => { acc += dt * P.speed; let k = 0; while (acc >= 1 && k++ < 20) { acc--; epoch(net, train, P.lr, rand); ep++; record(); } }, () => { if (frame % 2 === 0) draw(); if (frame++ % 6 === 0) panels(); });
ui.onLevel = v => { if (v === "std" && P.H > 0) set({ data: P.data }); showCtl(); };
set({});
ui.tip("Filled points train the network; ringed points test it. The white line is the decision boundary.", 7000);
