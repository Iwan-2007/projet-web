// Traitement des photos, entièrement sur l'appareil.
const Img = (() => {
  const MAX = 900;

  async function load(blob) {
    const url = URL.createObjectURL(blob);
    try {
      const im = new Image(); im.src = url; await im.decode();
      const k = Math.min(1, MAX / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(im, 0, 0, c.width, c.height);
      return x.getImageData(0, 0, c.width, c.height);
    } finally { URL.revokeObjectURL(url); }
  }

  // Vrai si l'iPad a déjà enlevé le fond.
  function hasAlpha(d) {
    let n = 0;
    for (let i = 3; i < d.data.length; i += 4) if (d.data[i] < 20) n++;
    return n > d.width * d.height * .02;
  }

  // Enlève un fond uni en partant des bords. tol : 0 à 100.
  function cutout(src, tol) {
    const { width: w, height: h } = src, p = new Uint8ClampedArray(src.data);
    const border = [];
    for (let x = 0; x < w; x += 3) border.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y += 3) border.push(y * w, y * w + w - 1);
    const med = c => { const v = border.map(i => p[i * 4 + c]).sort((a, b) => a - b); return v[v.length >> 1]; };
    const bg = [med(0), med(1), med(2)], lim = (8 + tol * 1.3) ** 2;
    const near = i => (p[i * 4] - bg[0]) ** 2 + (p[i * 4 + 1] - bg[1]) ** 2 + (p[i * 4 + 2] - bg[2]) ** 2 < lim;
    const seen = new Uint8Array(w * h), stack = [];
    const push = i => { if (!seen[i] && near(i)) { seen[i] = 1; stack.push(i); } };
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
    while (stack.length) {
      const i = stack.pop(), x = i % w;
      if (x) push(i - 1); if (x < w - 1) push(i + 1);
      if (i >= w) push(i - w); if (i < w * (h - 1)) push(i + w);
    }
    for (let i = 0; i < w * h; i++) {
      if (seen[i]) { p[i * 4 + 3] = 0; continue; }
      const x = i % w; // bord adouci
      const n = (x && seen[i - 1]) + (x < w - 1 && seen[i + 1]) + (i >= w && seen[i - w]) + (i < w * (h - 1) && seen[i + w]);
      if (n) p[i * 4 + 3] = Math.round(p[i * 4 + 3] * (1 - n * .22));
    }
    return new ImageData(p, w, h);
  }

  // Moyenne locale limitée au vêtement (image intégrale).
  function box(v, m, w, h, r) {
    const W = w + 1, S = new Float64Array(W * (h + 1)), N = new Float64Array(W * (h + 1)), out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      let s = 0, n = 0;
      for (let x = 0; x < w; x++) {
        const i = y * w + x, j = (y + 1) * W + x + 1;
        if (m[i]) { s += v[i]; n++; }
        S[j] = S[j - W] + s; N[j] = N[j - W] + n;
      }
    }
    for (let y = 0; y < h; y++) {
      const a = Math.max(0, y - r) * W, b = Math.min(h, y + r + 1) * W;
      for (let x = 0; x < w; x++) {
        const i = y * w + x; if (!m[i]) continue;
        const l = Math.max(0, x - r), q = Math.min(w, x + r + 1);
        out[i] = (S[b + q] - S[a + q] - S[b + l] + S[a + l]) / (N[b + q] - N[a + q] - N[b + l] + N[a + l]);
      }
    }
    return out;
  }

  // Atténue les ombres des plis, garde les contours francs et le grain du tissu. force : 0 à 100.
  function smooth(src, force) {
    if (!force) return src;
    const { width: w, height: h } = src, n = w * h, p = new Uint8ClampedArray(src.data);
    const L = new Float32Array(n), m = new Uint8Array(n), L2 = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      m[i] = p[i * 4 + 3] > 100 ? 1 : 0;
      L[i] = (p[i * 4] * .299 + p[i * 4 + 1] * .587 + p[i * 4 + 2] * .114) / 255; L2[i] = L[i] * L[i];
    }
    const r = Math.max(4, Math.round(Math.max(w, h) * .035)), eps = .012;
    const mean = box(L, m, w, h, r), sq = box(L2, m, w, h, r), A = new Float32Array(n), B = new Float32Array(n);
    for (let i = 0; i < n; i++) { const v = Math.max(0, sq[i] - mean[i] * mean[i]); A[i] = v / (v + eps); B[i] = mean[i] * (1 - A[i]); }
    const a = box(A, m, w, h, r), b = box(B, m, w, h, r), d = new Float32Array(n);
    for (let i = 0; i < n; i++) d[i] = L[i] - (a[i] * L[i] + b[i]);
    const folds = box(d, m, w, h, 1), s = force / 100;
    for (let i = 0; i < n; i++) if (m[i]) {
      const k = Math.min(2, Math.max(.5, (L[i] - s * folds[i] + .02) / (L[i] + .02)));
      for (let c = 0; c < 3; c++) p[i * 4 + c] *= k;
    }
    return new ImageData(p, w, h);
  }

  // Recadre au plus près et renvoie { url, color } ; null si l'image est vide.
  function finish(d) {
    const { width: w, height: h, data: p } = d;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (p[(y * w + x) * 4 + 3] > 40) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 < 0) return null;
    const c = document.createElement('canvas'); c.width = x1 - x0 + 1; c.height = y1 - y0 + 1;
    c.getContext('2d').putImageData(d, -x0, -y0);
    return { url: c.toDataURL('image/png'), color: dominant(d) };
  }

  function hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m;
    if (!d) return [0, 0, l];
    const h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, d / (1 - Math.abs(2 * l - 1)), l];
  }

  function dominant(d) {
    const bins = {}, p = d.data;
    for (let i = 0; i < p.length; i += 28) if (p[i + 3] > 200) {
      const k = (p[i] >> 5) + ',' + (p[i + 1] >> 5) + ',' + (p[i + 2] >> 5), b = bins[k] ||= [0, 0, 0, 0];
      b[0] += p[i]; b[1] += p[i + 1]; b[2] += p[i + 2]; b[3]++;
    }
    const t = Object.values(bins).sort((a, b) => b[3] - a[3])[0];
    return t ? hsl(t[0] / t[3], t[1] / t[3], t[2] / t[3]).map(v => +v.toFixed(3)) : [0, 0, .5];
  }

  return { load, hasAlpha, cutout, smooth, finish };
})();
