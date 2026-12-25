// Données : tout est gardé sur l'appareil (IndexedDB).
const CATS = { haut: 'Hauts', bas: 'Bas', robe: 'Robes', chaussures: 'Chaussures', veste: 'Vestes', sac: 'Sacs', accessoire: 'Accessoires' };
const UN = { haut: 'Haut', bas: 'Bas', robe: 'Robe', chaussures: 'Chaussures', veste: 'Veste', sac: 'Sac', accessoire: 'Accessoire' };
const STYLES = { casual: 'Casual', chic: 'Chic', preppy: 'Preppy', soiree: 'Soirée', sport: 'Sport' };
const CHALEUR = ['Léger', 'Mi-saison', 'Chaud'];
const DEFAUT = { prenom: '', message: 'Ton dressing t\'attend.', secret: '', signature: '', musique: 'https://music.apple.com/fr/artist/the-weeknd/479756766', ville: null };

const Base = (() => {
  const db = new Promise((ok, ko) => {
    const r = indexedDB.open('dressing', 2);
    r.onupgradeneeded = () => { for (const s of ['vetements', 'looks']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); if (!r.result.objectStoreNames.contains('divers')) r.result.createObjectStore('divers'); };
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); };
    r.onerror = () => ko(r.error); r.onblocked = () => ko(new Error('Appli ouverte ailleurs'));
  });
  async function tx(s, mode, fn) {
    const d = await db;
    return new Promise((ok, ko) => { const t = d.transaction(s, mode), q = fn(t.objectStore(s)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => ko(t.error); });
  }
  return {
    tout: s => tx(s, 'readonly', o => o.getAll()), lire: k => tx('divers', 'readonly', o => o.get(k)), noter: (k, v) => tx('divers', 'readwrite', o => o.put(v, k)),
    mettre: (s, ...v) => tx(s, 'readwrite', o => { v.forEach(x => o.put(x)); }), oter: (s, ...k) => tx(s, 'readwrite', o => { k.forEach(x => o.delete(x)); })
  };
})();

/* Images : gardées en binaire, converties en adresse seulement quand elles s'affichent. */
const Vue = (() => {
  const m = new Map(), LIMITE = 260; // adresses gardées en mémoire
  function url(v, taille) {
    const s = v[taille] || v.img; if (typeof s === 'string') return s;
    const k = v.id + taille; let e = m.get(k);
    if (e && e.s === s) { m.delete(k); m.set(k, e); return e.u; }
    if (e) URL.revokeObjectURL(e.u);
    e = { s, u: URL.createObjectURL(new Blob([s.b], { type: s.t })) }; m.set(k, e);
    if (m.size > LIMITE) { const [a, b] = m.entries().next().value; m.delete(a); setTimeout(() => URL.revokeObjectURL(b.u), 4000); }
    return e.u;
  }
  return { grand: v => url(v, 'img'), mini: v => url(v, 'mini') };
})();

const enBlob = c => new Promise((ok, ko) => c.toBlob(b => b && b.type === 'image/webp' ? ok(b) : c.toBlob(p => p ? ok(p) : ko(new Error('image')), 'image/png'), 'image/webp', .88));
async function emballer(c) { const b = await enBlob(c); return { b: await b.arrayBuffer(), t: b.type }; }
function reduireToile(c, max) {
  const k = Math.min(1, max / Math.max(c.width, c.height)); if (k === 1) return c;
  const o = document.createElement('canvas'); o.width = Math.max(1, Math.round(c.width * k)); o.height = Math.max(1, Math.round(c.height * k));
  const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, o.width, o.height); return o;
}
const enTexte = s => typeof s === 'string' ? s : new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(new Blob([s.b], { type: s.t })); });
async function deTexte(u) { // data:… -> image grande + miniature
  const im = new Image(); im.src = u; await im.decode();
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0);
  return { img: await emballer(reduireToile(c, 820)), mini: await emballer(reduireToile(c, 300)) };
}

/* Vérifie et complète une fiche (ancienne version, ou fichier de sauvegarde). */
async function fiche(v) {
  if (!v || typeof v.id !== 'string' || !CATS[v.cat] || !Array.isArray(v.color) || v.color.length !== 3 || !v.color.every(Number.isFinite)) return null;
  const anc = { jour: ['casual'], sortie: ['chic', 'preppy'], soiree: ['soiree'] };
  const o = { id: v.id, cat: v.cat, nom: String(v.nom || UN[v.cat]).slice(0, 40), color: v.color, color2: Array.isArray(v.color2) && v.color2.length === 3 && v.color2.every(Number.isFinite) ? v.color2 : null, motif: !!v.motif,
    styles: (Array.isArray(v.styles) ? v.styles : anc[v.occ] || ['casual']).filter(s => STYLES[s]), chaud: [0, 1, 2].includes(v.chaud) ? v.chaud : 1, pluie: !!v.pluie, favori: !!v.favori, exemple: !!v.exemple };
  if (typeof v.img === 'string') { if (!/^data:image\//.test(v.img)) return null; if (v.exemple) o.img = v.img; else Object.assign(o, await deTexte(v.img)); }
  else if (v.img?.b) { o.img = v.img; o.mini = v.mini; } else return null;
  return o;
}
