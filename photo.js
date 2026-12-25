// Moteur photo : tourne dans un Worker, tout reste sur l'appareil.
// Détourage par le réseau U²-Net (Apache 2.0) exécuté avec onnxruntime-web (MIT).
importScripts('vendor/ort.wasm.min.js');
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL('vendor/', location.href).href;
const MODELE = new URLSearchParams(location.search).get('modele') || 'vendor/detourage.onnx';
const N = 320;
let session, S = null; // S : photo en cours

const pret = () => session ||= ort.InferenceSession.create(MODELE, { executionProviders: ['wasm'] }).catch(e => { session = null; throw e; });
const borne = (v, a, b) => v < a ? a : v > b ? b : v;
const rampe = (x, a, b) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* Moyenne locale, en deux passes glissantes. */
function flou(v, w, h, r) {
  const t = new Float32Array(w * h), o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const k = y * w; let s = 0, n = 0;
    for (let x = 0; x < Math.min(r, w); x++) { s += v[k + x]; n++; }
    for (let x = 0; x < w; x++) {
      if (x + r < w) { s += v[k + x + r]; n++; }
      if (x - r - 1 >= 0) { s -= v[k + x - r - 1]; n--; }
      t[k + x] = s / n;
    }
  }
  const s = new Float64Array(w); let n = 0;
  for (let y = 0; y < Math.min(r, h); y++) { for (let x = 0; x < w; x++) s[x] += t[y * w + x]; n++; }
  for (let y = 0; y < h; y++) {
    if (y + r < h) { const k = (y + r) * w; for (let x = 0; x < w; x++) s[x] += t[k + x]; n++; }
    if (y - r - 1 >= 0) { const k = (y - r - 1) * w; for (let x = 0; x < w; x++) s[x] -= t[k + x]; n--; }
    const k = y * w; for (let x = 0; x < w; x++) o[k + x] = s[x] / n;
  }
  return o;
}

/* Réduction par moyenne de surface d'une zone vers N x N. */
function reduire(p, w, zx, zy, zw, zh) {
  const o = new Float32Array(3 * N * N); let max = 1;
  for (let j = 0; j < N; j++) {
    const y0 = Math.floor(zy + j * zh / N), y1 = Math.max(y0 + 1, Math.floor(zy + (j + 1) * zh / N));
    for (let i = 0; i < N; i++) {
      const x0 = Math.floor(zx + i * zw / N), x1 = Math.max(x0 + 1, Math.floor(zx + (i + 1) * zw / N));
      let r = 0, g = 0, b = 0, n = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const k = (y * w + x) * 4; r += p[k]; g += p[k + 1]; b += p[k + 2]; n++; }
      const q = j * N + i; o[q] = r / n; o[q + N * N] = g / n; o[q + 2 * N * N] = b / n;
      max = Math.max(max, o[q], o[q + N * N], o[q + 2 * N * N]);
    }
  }
  const m = [.485, .456, .406], e = [.229, .224, .225];
  for (let c = 0; c < 3; c++) for (let q = 0; q < N * N; q++) o[c * N * N + q] = (o[c * N * N + q] / max - m[c]) / e[c];
  return o;
}

async function reseau(p, w, h, zx, zy, zw, zh) {
  const s = await pret(), t = new ort.Tensor('float32', reduire(p, w, zx, zy, zw, zh), [1, 3, N, N]);
  const r = await s.run({ [s.inputNames[0]]: t }), d = r[s.outputNames[0]].data;
  let a = Infinity, b = -Infinity; for (const v of d) { if (v < a) a = v; if (v > b) b = v; }
  const o = new Float32Array(w * h);
  for (let y = zy; y < zy + zh; y++) {
    const fy = borne((y - zy + .5) * N / zh - .5, 0, N - 1.001), j = fy | 0, v = fy - j;
    for (let x = zx; x < zx + zw; x++) {
      const fx = borne((x - zx + .5) * N / zw - .5, 0, N - 1.001), i = fx | 0, u = fx - i, q = j * N + i;
      o[y * w + x] = ((d[q] * (1 - u) + d[q + 1] * u) * (1 - v) + (d[q + N] * (1 - u) + d[q + N + 1] * u) * v - a) / (b - a || 1);
    }
  }
  return o;
}

function cadre(m, w, h, s) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x] > s) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : [x0, y0, x1 + 1, y1 + 1];
}

/* Filtre guidé : colle le masque aux vrais contours de la photo. */
function guide(L, m, w, h, r, eps) {
  const n = w * h, a = new Float32Array(n), b = new Float32Array(n), LL = new Float32Array(n), Lm = new Float32Array(n);
  for (let i = 0; i < n; i++) { LL[i] = L[i] * L[i]; Lm[i] = L[i] * m[i]; }
  const mL = flou(L, w, h, r), mm = flou(m, w, h, r), mLL = flou(LL, w, h, r), mLm = flou(Lm, w, h, r);
  for (let i = 0; i < n; i++) { a[i] = (mLm[i] - mL[i] * mm[i]) / (mLL[i] - mL[i] * mL[i] + eps); b[i] = mm[i] - a[i] * mL[i]; }
  const A = flou(a, w, h, r), B = flou(b, w, h, r), o = new Float32Array(n);
  for (let i = 0; i < n; i++) o[i] = A[i] * L[i] + B[i];
  return o;
}

/* Fond uni : on le reconnaît sur les bords et on le suit au pixel près. */
function fondUni(p, w, h) {
  const bord = []; for (let x = 0; x < w; x += 2) bord.push(x, (h - 1) * w + x); for (let y = 0; y < h; y += 2) bord.push(y * w, y * w + w - 1);
  const c = [0, 1, 2].map(k => { const v = bord.map(i => p[i * 4 + k]).sort((a, b) => a - b); return v[v.length >> 1]; });
  const e = i => Math.hypot(p[i * 4] - c[0], p[i * 4 + 1] - c[1], p[i * 4 + 2] - c[2]);
  if (bord.filter(i => e(i) < 16).length < bord.length * .8) return null;
  const vu = new Uint8Array(w * h), pile = [], va = i => { if (!vu[i] && e(i) < 20) { vu[i] = 1; pile.push(i); } };
  bord.forEach(va);
  while (pile.length) { const i = pile.pop(), x = i % w; if (x) va(i - 1); if (x < w - 1) va(i + 1); if (i >= w) va(i - w); if (i < w * (h - 1)) va(i + w); }
  const o = new Float32Array(w * h); for (let i = 0; i < o.length; i++) o[i] = vu[i] ? 0 : 1;
  return flou(o, w, h, 1);
}

/* Retire les petits morceaux isolés. */
function nettoyer(a, w, h) {
  const id = new Int32Array(w * h), aire = [0], pile = [];
  for (let s = 0; s < id.length; s++) if (!id[s] && a[s] > .4) {
    const k = aire.length; let n = 0; id[s] = k; pile.push(s);
    while (pile.length) {
      const i = pile.pop(), x = i % w; n++;
      for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < id.length && !id[j] && a[j] > .4) { id[j] = k; pile.push(j); }
    }
    aire.push(n);
  }
  const seuil = Math.max(...aire) * .06, garde = new Float32Array(w * h);
  for (let i = 0; i < id.length; i++) garde[i] = id[i] && aire[id[i]] >= seuil ? 1 : 0;
  const large = flou(garde, w, h, 3);
  for (let i = 0; i < id.length; i++) if (!garde[i] && !(large[i] > 0)) a[i] = 0; else if (id[i] && !garde[i]) a[i] = 0;
}

async function detourer(p, w, h) {
  const n = w * h, L = new Float32Array(n);
  for (let i = 0; i < n; i++) L[i] = (p[i * 4] * .299 + p[i * 4 + 1] * .587 + p[i * 4 + 2] * .114) / 255;
  let m = await reseau(p, w, h, 0, 0, w, h);
  const c = cadre(m, w, h, .5);
  if (c) { // second passage, zoomé sur le vêtement, pour plus de finesse
    const mx = (c[2] - c[0]) * .1 + 8, my = (c[3] - c[1]) * .1 + 8;
    const x0 = Math.floor(borne(c[0] - mx, 0, w)), y0 = Math.floor(borne(c[1] - my, 0, h)), x1 = Math.ceil(borne(c[2] + mx, 0, w)), y1 = Math.ceil(borne(c[3] + my, 0, h));
    if ((x1 - x0) * (y1 - y0) < n * .85) { const z = await reseau(p, w, h, x0, y0, x1 - x0, y1 - y0); for (let i = 0; i < n; i++) m[i] = z[i] * .7 + m[i] * .3 * (z[i] > .02 ? 1 : 0); }
  }
  const g = guide(L, m, w, h, Math.max(3, Math.round(Math.max(w, h) / 130)), 4e-4), uni = fondUni(p, w, h), a = new Float32Array(n);
  let accord = 0, tot = 0;
  if (uni) for (let i = 0; i < n; i += 7) if (m[i] > .5 || uni[i] > .5) { tot++; if (m[i] > .5 && uni[i] > .5) accord++; }
  const fiable = uni && accord > tot * .6; // les deux méthodes voient le même objet
  for (let i = 0; i < n; i++) {
    let v = rampe(g[i], .3, .7);
    if (fiable) { v = uni[i]; if (m[i] > .9) v = 1; else if (m[i] < .03) v = 0; }
    a[i] = v;
  }
  nettoyer(a, w, h);
  return a;
}

/* Angle qui rend la silhouette la plus symétrique (hauts, robes, pantalons posés un peu de travers). */
function penche(a, w, h) {
  const T = 120, k = T / Math.max(w, h), W = Math.round(w * k), H = Math.round(h * k), pts = []; let mx = 0, my = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (a[Math.min(h - 1, (y + .5) / k | 0) * w + Math.min(w - 1, (x + .5) / k | 0)] > .5) { pts.push(x, y); mx += x; my += y; }
  const n = pts.length / 2; if (n < 200) return 0; mx /= n; my /= n;
  const D = 2 * T, note = g => {
    const c = Math.cos(g), s = Math.sin(g), m = new Uint8Array(D * D); let ok = 0;
    for (let i = 0; i < pts.length; i += 2) { const x = pts[i] - mx, y = pts[i + 1] - my, u = Math.round(x * c - y * s) + T, v = Math.round(x * s + y * c) + T; m[v * D + u] = 1; }
    for (let i = 0; i < pts.length; i += 2) { const x = pts[i] - mx, y = pts[i + 1] - my, u = T - Math.round(x * c - y * s), v = Math.round(x * s + y * c) + T; if (m[v * D + u]) ok++; }
    return ok / n;
  };
  const zero = note(0); let best = zero, g = 0; for (let d = -14; d <= 14; d += .5) { const q = note(d * Math.PI / 180); if (q > best + .001) { best = q; g = d; } }
  return best > .86 && best - zero > .02 && Math.abs(g) >= 1.5 ? g : 0;
}

/* Remplace la couleur du fond qui déborde sur les contours. */
function decontaminer(p, a, w, h) {
  const n = w * h, m = new Float32Array(n), r = 4, o = new Uint8ClampedArray(p);
  for (let i = 0; i < n; i++) m[i] = a[i] > .97 ? 1 : 0;
  // On écarte aussi le tout premier pixel opaque, souvent teinté.
  const e = flou(m, w, h, 1); for (let i = 0; i < n; i++) m[i] = e[i] > .99 ? 1 : 0;
  const d = flou(m, w, h, r), c = [0, 1, 2].map(k => { const v = new Float32Array(n); for (let i = 0; i < n; i++) v[i] = p[i * 4 + k] * m[i]; return flou(v, w, h, r); });
  for (let i = 0; i < n; i++) if (a[i] > 0 && !m[i] && d[i] > .01) { const f = a[i] > .97 ? .5 : 1; for (let k = 0; k < 3; k++) o[i * 4 + k] = p[i * 4 + k] * (1 - f) + c[k][i] / d[i] * f; }
  return o;
}

/* Lumière : le fond, s'il est clair et neutre, sert de carton blanc. Sinon on ne touche pas aux couleurs. */
function gains(p, a) {
  const v = [[], [], []]; for (let i = 0; i < a.length; i += 11) if (a[i] < .02) for (let k = 0; k < 3; k++) v[k].push(p[i * 4 + k]);
  if (v[0].length < 200) return null;
  const c = v.map(l => l.sort((x, y) => x - y)[l.length >> 1] / 255), M = Math.max(...c), l = c[0] * .299 + c[1] * .587 + c[2] * .114;
  if (l < .4 || (M - Math.min(...c)) / M > .16) return null;
  const k = borne(.93 / l, 1, 1.15); return c.map(x => l / x * k);
}

/* Plis : on atténue les ombres larges et douces, en gardant contours francs et grain du tissu. */
function adoucir(p, a, w, h, force) {
  const n = w * h, L = new Float32Array(n), m = new Float32Array(n);
  for (let i = 0; i < n; i++) { m[i] = a[i] > .5 ? 1 : 0; L[i] = (p[i * 4] * .299 + p[i * 4 + 1] * .587 + p[i * 4 + 2] * .114) / 255; }
  const moy = (v, r) => { const t = new Float32Array(n); for (let i = 0; i < n; i++) t[i] = v[i] * m[i]; const s = flou(t, w, h, r), q = flou(m, w, h, r); for (let i = 0; i < n; i++) s[i] = q[i] > 0 ? s[i] / q[i] : 0; return s; };
  const r = Math.max(4, Math.round(Math.max(w, h) * .035)), L2 = L.map(x => x * x), mu = moy(L, r), sq = moy(L2, r), A = new Float32Array(n), B = new Float32Array(n);
  for (let i = 0; i < n; i++) { const v = Math.max(0, sq[i] - mu[i] * mu[i]); A[i] = v / (v + .012); B[i] = mu[i] * (1 - A[i]); }
  const x = moy(A, r), y = moy(B, r), d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = L[i] - x[i] * L[i] - y[i];
  const plis = moy(d, 2);
  for (let i = 0; i < n; i++) if (a[i] > 0) { const k = borne((L[i] - force * plis[i] + .02) / (L[i] + .02), .6, 1.7); for (let c = 0; c < 3; c++) p[i * 4 + c] *= k; }
}

function nettete(p, w, h, f) {
  const q = new Uint8ClampedArray(p);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = (y * w + x) * 4; if (q[i + 3] < 250) continue; for (let c = 0; c < 3; c++) p[i + c] = q[i + c] * (1 + 4 * f) - f * (q[i + c - 4] + q[i + c + 4] + q[i + c - w * 4] + q[i + c + w * 4]); }
}

function hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; if (!d) return [0, 0, l];
  return [(M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60, d / (1 - Math.abs(2 * l - 1)), l];
}

/* Couleur principale, seconde couleur éventuelle, présence d'un motif. */
function couleurs(p) {
  const g = [];
  { const b = {}; for (let i = 0; i < p.length; i += 20) if (p[i + 3] > 230) { const k = (p[i] >> 4) << 8 | (p[i + 1] >> 4) << 4 | p[i + 2] >> 4, c = b[k] ||= [0, 0, 0, 0]; c[0] += p[i]; c[1] += p[i + 1]; c[2] += p[i + 2]; c[3]++; }
    let tot = 0; const l = Object.values(b).sort((x, y) => y[3] - x[3]); for (const c of l) tot += c[3];
    for (const c of l) { // regroupe les nuances d'une même couleur (ombres comprises)
      const v = [c[0] / c[3], c[1] / c[3], c[2] / c[3]], s = v[0] + v[1] + v[2] + 40;
      const q = g.find(e => { const t = e.v[0] + e.v[1] + e.v[2] + 40, ch = Math.hypot(...[0, 1, 2].map(k => (v[k] + 13) / s - (e.v[k] + 13) / t)); return ch < .07 && Math.abs(s - t) < 230; });
      if (q) { const n = q.n + c[3]; q.v = q.v.map((x, k) => (x * q.n + c[k]) / n); q.n = n; } else g.push({ v, n: c[3] });
    }
    g.forEach(e => e.n /= tot || 1); g.sort((x, y) => y.n - x.n); }
  if (!g.length) return { color: [0, 0, .5], color2: null, motif: false };
  const f = e => hsl(...e.v).map(x => +x.toFixed(3)), deux = g[1] && g[1].n > .16;
  return { color: f(g[0]), color2: deux ? f(g[1]) : null, motif: !!deux };
}

function rendre(o) {
  const { w, h } = S, a = o.fond ? S.a : S.plein, t = o.fond ? decontaminer(S.p, a, w, h) : new Uint8ClampedArray(S.p);
  const g = o.lumiere && o.fond ? gains(S.p, S.a0) : null;
  if (g) for (let i = 0; i < t.length; i += 4) if (a[i >> 2] > 0) for (let c = 0; c < 3; c++) { const x = t[i + c] / 255 * g[c]; t[i + c] = 255 * (x > .88 ? .88 + .12 * (1 - Math.exp(-(x - .88) / .12)) : x); }
  if (o.plis) adoucir(t, a, w, h, o.plis / 100);
  for (let i = 0; i < a.length; i++) t[i * 4 + 3] = a[i] * 255;
  if (o.lumiere) nettete(t, w, h, .12);
  return { rgba: t, w, h, lumiere: !!g, ...couleurs(t) };
}

const ops = {
  async chauffer() { await pret(); return {}; },
  async ouvrir({ rgba, w, h }) {
    const p = new Uint8ClampedArray(rgba), n = w * h, plein = new Float32Array(n); let vides = 0;
    for (let i = 0; i < n; i++) { plein[i] = p[i * 4 + 3] / 255; if (p[i * 4 + 3] < 20) vides++; }
    const deja = vides > n * .02; let a = plein, erreur = null;
    if (!deja) try { a = await detourer(p, w, h); } catch (e) { erreur = String(e); }
    const reste = a.reduce((s, v) => s + (v > .5 ? 1 : 0), 0) / n;
    S = { p, w, h, plein, a: a.slice(), a0: a, avant: [] };
    return { deja, erreur, vide: reste < .01, penche: erreur || reste < .01 ? 0 : penche(a, w, h) };
  },
  // Retouche au doigt : points dans le repère de la photo.
  trait({ pts, r, effacer }) {
    const { w, h } = S; S.avant.push(S.a.slice()); if (S.avant.length > 8) S.avant.shift();
    const P = pts.length > 1 ? pts : [pts[0], pts[0]];
    for (let k = 1; k < P.length; k++) {
      const [x0, y0] = P[k - 1], [x1, y1] = P[k], dx = x1 - x0, dy = y1 - y0, q = dx * dx + dy * dy || 1;
      for (let y = Math.max(0, Math.floor(Math.min(y0, y1) - r - 1)); y <= Math.min(h - 1, Math.max(y0, y1) + r + 1); y++) for (let x = Math.max(0, Math.floor(Math.min(x0, x1) - r - 1)); x <= Math.min(w - 1, Math.max(x0, x1) + r + 1); x++) {
        const t = borne(((x - x0) * dx + (y - y0) * dy) / q, 0, 1), f = borne(r + .5 - Math.hypot(x - x0 - t * dx, y - y0 - t * dy), 0, 1), i = y * w + x;
        if (f) S.a[i] = effacer ? Math.min(S.a[i], 1 - f) : Math.max(S.a[i], Math.min(f, S.plein[i]));
      }
    }
    return {};
  },
  annuler() { if (S.avant.length) S.a = S.avant.pop(); return { reste: S.avant.length }; },
  rendre
};
let file = Promise.resolve();
onmessage = ({ data: { id, op, args } }) => { file = file.then(async () => {
  try { const r = await ops[op](args || {}); postMessage({ id, r }, r.rgba ? [r.rgba.buffer] : []); } catch (e) { postMessage({ id, e: String(e) }); }
}); };
