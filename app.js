const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const CATS = { haut: 'Hauts', bas: 'Bas', robe: 'Robes', chaussures: 'Chaussures', sac: 'Sacs' };
const UN = { haut: 'Haut', bas: 'Bas', robe: 'Robe', chaussures: 'Chaussures', sac: 'Sac' };
const OCC = { jour: 'Tous les jours', sortie: 'Sortie', soiree: 'Soirée' };
const PART = { haut: 34, bas: 43, robe: 77, chaussures: 20 };
const DEFAUT = {
  prenom: '',
  message: 'Bienvenue dans ton dressing.',
  musique: 'https://open.spotify.com/artist/1Xyo4u8uXC1ZmMpatF05PJ'
};

/* ---------- Stockage sur l'appareil ---------- */
const db = new Promise((ok, ko) => {
  const r = indexedDB.open('dressing', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('vetements', { keyPath: 'id' }); r.result.createObjectStore('looks', { keyPath: 'id' }); r.result.createObjectStore('divers'); };
  r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
});
async function tx(store, mode, fn) {
  const d = await db;
  return new Promise((ok, ko) => { const t = d.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => ko(t.error); });
}
const tout = s => tx(s, 'readonly', o => o.getAll());
const mettre = (s, v, k) => tx(s, 'readwrite', o => o.put(v, k));
const oter = (s, k) => tx(s, 'readwrite', o => o.delete(k));

/* ---------- État ---------- */
let vetements = [], looks = [], reglages = { ...DEFAUT }, mode = 'deux', occasion = '', filtre = '';
const choisi = {}; // catégorie -> id
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const liste = c => vetements.filter(v => v.cat === c && (!occasion || v.occ === occasion));
const trouve = id => vetements.find(v => v.id === id);
const actifs = () => mode === 'robe' ? ['robe', 'chaussures', 'sac'] : ['haut', 'bas', 'chaussures', 'sac'];
const courant = c => { const l = liste(c); return l.find(v => v.id === choisi[c]) || l[0]; };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const mod = (a, n) => ((a % n) + n) % n;

let tT; function toast(m) { const t = $('#toast'); ($('dialog[open]') || document.body).append(t); t.textContent = m; t.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('on'), 2600); }
const echec = e => { console.error(e); toast("Ça n'a pas marché. Réessaie."); };

/* ---------- Accord des couleurs ---------- */
function accord(a, b) {
  if (!a || !b) return 0;
  if (a.motif && b.motif) return a.motif === b.motif ? 3 : -3;
  const neutre = ([, s, l]) => s < .2 || l < .16 || l > .92;
  if (neutre(a.color) || neutre(b.color)) return 1;
  const d = Math.abs(a.color[0] - b.color[0]), h = Math.min(d, 360 - d);
  if (h < 28) return 2;
  if (h > 150) return 1;
  return h < 105 ? -1 : 0;
}
function note(p) {
  let n = 0; const v = Object.values(p).filter(Boolean);
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) n += accord(v[i], v[j]) * (v[i].cat === 'haut' && v[j].cat === 'bas' ? 2 : 1);
  return n;
}
const pieces = () => Object.fromEntries(actifs().map(c => [c, courant(c)]));
function verdict() {
  const p = pieces(), v = $('#verdict'), base = mode === 'robe' ? p.robe : p.haut && p.bas;
  if (!base) { v.textContent = ''; return; }
  const n = note(p), choc = p.haut && p.bas && accord(p.haut, p.bas) < 0;
  const ok = n >= 3 && !choc;
  v.textContent = ok ? (n >= 8 ? 'Match parfait\u00a0!' : 'Ça matche\u00a0!') : choc ? 'Pas un match…' : 'Audacieux, ça se tente';
  v.classList.toggle('non', !ok);
}

/* ---------- Carrousels ---------- */
const fl = d => `<svg viewBox="0 0 24 24"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
function monter(r) {
  const c = r.dataset.cat;
  r.replaceChildren(el('div', { className: 'piste' }));
  for (const d of [-1, 1]) {
    const b = el('button', { className: 'fleche ' + (d < 0 ? 'p' : 'n'), innerHTML: fl(d), onclick: () => bouger(c, d) });
    b.setAttribute('aria-label', `${UN[c]} : ${d < 0 ? 'précédent' : 'suivant'}`); r.append(b);
  }
  let x0 = null;
  r.onpointerdown = e => { x0 = e.target.closest('.fleche') ? null : e.clientX; };
  r.onpointerup = e => { if (x0 !== null && Math.abs(e.clientX - x0) > 36) bouger(c, e.clientX < x0 ? 1 : -1); x0 = null; };
  r.onpointercancel = () => { x0 = null; };
}
function scene() {
  $('#scene').replaceChildren(...actifs().filter(c => c !== 'sac').map(c => {
    const r = el('div', { className: 'rang' }); r.dataset.cat = c; r.style.setProperty('--part', PART[c]); monter(r); return r;
  }));
  $$('#mode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
  dessiner();
}
function dessiner() { $$('.rang').forEach(rang); verdict(); }
function rang(r) {
  const c = r.dataset.cat, l = liste(c), piste = r.querySelector('.piste'), cur = courant(c), i = l.indexOf(cur);
  r.querySelectorAll('.fleche').forEach(b => b.hidden = l.length < 2);
  r.querySelector('.vide')?.remove();
  if (!l.length) { piste.replaceChildren(); r.append(el('p', { className: 'vide', textContent: `${CATS[c]} : rien pour cette occasion.` })); return; }
  choisi[c] = cur.id;
  const vus = new Map([...piste.children].map(e => [e.dataset.id, e]));
  l.forEach((v, k) => {
    let e = vus.get(v.id); vus.delete(v.id);
    if (!e) { e = el('div', { className: 'piece' }, el('img', { alt: v.nom, draggable: false })); e.dataset.id = v.id; piste.append(e); }
    const im = e.firstChild; if (im.getAttribute('src') !== v.img) im.src = v.img;
    let d = mod(k - i + Math.floor(l.length / 2), l.length) - Math.floor(l.length / 2);
    if (l.length === 2 && d === -1) d = 1;
    e.style.transform = `translateX(${d * 88}%) scale(${d ? .68 : 1})`;
    e.style.opacity = d === 0 ? 1 : Math.abs(d) === 1 && c !== 'sac' ? .38 : 0;
    e.setAttribute('aria-hidden', d !== 0);
  });
  vus.forEach(e => e.remove());
}
function bouger(c, d) {
  const l = liste(c); if (l.length < 2) return;
  choisi[c] = l[mod(l.indexOf(courant(c)) + d, l.length)].id;
  dessiner();
}
const pause = ms => new Promise(r => setTimeout(r, ms));
async function hasard() {
  const b = $('#hasard'), cs = actifs(); b.disabled = true;
  const tirer = () => Object.fromEntries(cs.map(c => { const l = liste(c); return [c, l[Math.floor(Math.random() * l.length)]]; }));
  const avant = cs.map(c => choisi[c]).join();
  // Plusieurs tirages : on garde les bons accords, puis on en prend un au hasard.
  const essais = Array.from({ length: 40 }, tirer).filter(p => cs.map(c => p[c]?.id).join() !== avant).sort((x, y) => note(y) - note(x)).slice(0, 10);
  const p = essais[Math.floor(Math.random() * essais.length)];
  if (!p) { toast('Ajoute d\'autres vêtements pour varier les looks.'); b.disabled = false; return; }
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
    document.body.classList.add('rapide');
    for (let k = 0; k < 8; k++) { cs.forEach(c => bouger(c, 1)); await pause(95); }
    document.body.classList.remove('rapide');
  }
  cs.forEach(c => { if (p[c]) choisi[c] = p[c].id; });
  dessiner(); b.disabled = false;
}

/* ---------- Looks ---------- */
async function garder() {
  const ids = Object.values(pieces()).filter(Boolean).map(v => v.id);
  if (!ids.length) return toast('Choisis d\'abord une tenue.');
  if (looks.some(k => k.ids.join() === ids.join())) return toast('Ce look est déjà gardé.');
  const k = { id: uid(), mode, ids };
  await mettre('looks', k); looks.push(k); afficherLooks(); toast('Look gardé dans Mes looks.');
}
function afficherLooks() {
  const g = $('#looks');
  if (!looks.length) return g.replaceChildren(el('p', { className: 'rien', textContent: 'Aucun look pour l\'instant. Compose une tenue, puis touche « Garder ce look ».' }));
  g.replaceChildren(...[...looks].reverse().map(k => {
    const vs = k.ids.map(trouve).filter(Boolean);
    const b = el('button', { className: 'mini', onclick: () => {
      mode = k.mode; occasion = ''; $('#occasion').value = ''; vs.forEach(v => choisi[v.cat] = v.id); scene(); vue('tenue');
    } }, ...vs.map(v => el('img', { src: v.img, alt: v.nom, className: v.cat })));
    b.setAttribute('aria-label', 'Porter ce look : ' + vs.map(v => v.nom).join(', '));
    return el('div', { className: 'carte' }, b, el('button', { className: 'btn', textContent: 'Retirer', onclick: async () => {
      try { await oter('looks', k.id); looks = looks.filter(x => x !== k); afficherLooks(); } catch (e) { echec(e); }
    } }));
  }));
}

/* ---------- Catalogue ---------- */
function catalogue() {
  $('#filtres').replaceChildren(...Object.entries({ '': 'Tout', ...CATS }).map(([k, t]) => {
    const b = el('button', { textContent: t, onclick: () => { filtre = k; catalogue(); } }); b.setAttribute('aria-pressed', filtre === k); return b;
  }));
  const l = vetements.filter(v => !filtre || v.cat === filtre);
  $('#grille').replaceChildren(...(l.length ? l.map(v => el('button', { className: 'carte', onclick: () => editer(v) },
    el('img', { src: v.img, alt: '' }), el('strong', { textContent: v.nom }, el('small', { textContent: OCC[v.occ] })))) :
    [el('p', { className: 'rien', textContent: 'Rien ici pour l\'instant. Ajoute un premier vêtement.' })]));
}
function rafraichir() { catalogue(); afficherLooks(); dessiner(); }

/* ---------- Ajout et modification ---------- */
let ed = {}, tE;
function editer(v) {
  ed = { v, src: null, rendu: null };
  $('#edTitre').textContent = v ? 'Modifier' : 'Nouveau vêtement';
  $('#edNom').value = v?.nom || ''; $('#edCat').value = v?.cat || filtre || 'haut'; $('#edOcc').value = v?.occ || 'jour';
  $('#retouche').hidden = true; $('#sources').hidden = !!v; $('#supprimer').hidden = !v;
  montrer(v?.img); $('#enregistrer').disabled = !v;
  $('#editeur').showModal();
}
function montrer(u) { $('#edImg').hidden = !u; $('#apercu p').hidden = !!u; if (u) $('#edImg').src = u; }
async function recevoir(blob) {
  try {
    const src = await Img.load(blob); if (!$('#editeur').open) return;
    ed.src = src; ed.coupe = null;
    const deja = Img.hasAlpha(src);
    $('#fond').checked = !deja; $('#fond').parentElement.hidden = deja; $('#tol').value = 22; $('#force').value = 0;
    $('#retouche').hidden = false; traiter();
  } catch (e) { console.error(e); toast('Cette image ne s\'ouvre pas. Essaie une autre photo.'); }
}
function traiter() {
  if (!ed.src) return;
  $('#tolChamp').hidden = !$('#fond').checked;
  const cle = $('#fond').checked ? +$('#tol').value : -1;
  if (!ed.coupe || ed.cle !== cle) { ed.coupe = cle < 0 ? ed.src : Img.cutout(ed.src, cle); ed.cle = cle; ed.avant = Img.finish(ed.coupe); }
  ed.rendu = ed.avant && (+$('#force').value ? Img.finish(Img.smooth(ed.coupe, +$('#force').value)) : ed.avant);
  $('#enregistrer').disabled = !ed.rendu;
  if (ed.rendu) montrer(ed.rendu.url); else { montrer(''); toast('Tout a été effacé. Baisse la précision du fond.'); }
}
const bientot = () => { clearTimeout(tE); tE = setTimeout(traiter, 140); };
async function coller() {
  try {
    for (const i of await navigator.clipboard.read()) { const t = i.types.find(t => t.startsWith('image/')); if (t) return recevoir(await i.getType(t)); }
    toast('Aucune image copiée. Dans Photos, appuie longtemps sur le vêtement, puis Copier.');
  } catch (e) { toast('Collage impossible. Utilise « Choisir une photo ».'); }
}
async function enregistrer() {
  clearTimeout(tE); if (ed.src) traiter();
  if (!ed.v && !ed.rendu) return;
  const cat = $('#edCat').value, v = { ...(ed.v || { id: uid(), motif: '' }), cat, occ: $('#edOcc').value, nom: $('#edNom').value.trim() || UN[cat] };
  if (ed.rendu) { v.img = ed.rendu.url; v.color = ed.rendu.color; }
  try {
    await mettre('vetements', v);
    const i = vetements.findIndex(x => x.id === v.id); if (i < 0) vetements.push(v); else vetements[i] = v;
    choisi[cat] = v.id; $('#editeur').close(); rafraichir(); toast(ed.v ? 'Modifications enregistrées.' : 'Vêtement ajouté.');
  } catch (e) { echec(e); }
}
async function retirer(ids) {
  for (const id of ids) await oter('vetements', id);
  vetements = vetements.filter(v => !ids.includes(v.id));
  for (const k of looks.filter(k => k.ids.some(i => ids.includes(i)))) await oter('looks', k.id);
  looks = looks.filter(k => !k.ids.some(i => ids.includes(i)));
  rafraichir();
}

/* ---------- Réglages et sauvegarde ---------- */
function habiller() {
  const p = reglages.prenom;
  $('#titre').textContent = p ? `Le dressing ${/^[aeiouyhàâéèêëîïôûœ]/i.test(p) ? 'd\'' : 'de '}${p}` : 'Mon dressing';
  $('#hello').textContent = p ? 'Bonjour\n' + p : 'Bonjour'; $('#message').textContent = reglages.message;
  $('#musique').href = reglages.musique; $('#musique').hidden = !reglages.musique;
}
const lienOk = u => /^https:\/\//i.test(u) ? u : '';
async function exporter() {
  const f = new File([JSON.stringify({ app: 'dressing', vetements, looks, reglages })], 'mon-dressing.json', { type: 'application/json' });
  try {
    if (navigator.maxTouchPoints && navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] });
    const a = el('a', { href: URL.createObjectURL(f), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } catch (e) { if (e.name !== 'AbortError') echec(e); }
}
async function importer(f) {
  try {
    const d = JSON.parse(await f.text());
    if (d.app !== 'dressing') throw 0;
    const vs = d.vetements.filter(v => v && v.id && CATS[v.cat] && OCC[v.occ] && /^data:image\//.test(v.img) && Array.isArray(v.color));
    for (const v of vs) await mettre('vetements', v);
    for (const k of d.looks) if (k && k.id && Array.isArray(k.ids)) await mettre('looks', k);
    reglages = { ...DEFAUT, ...d.reglages }; reglages.musique = lienOk(reglages.musique); await mettre('divers', reglages, 'reglages');
    await charger(); habiller(); rafraichir(); $('#options').close(); toast(`${vs.length} vêtements restaurés.`);
  } catch (e) { toast('Ce fichier n\'est pas une sauvegarde du dressing.'); }
}
async function charger() { [vetements, looks] = await Promise.all([tout('vetements'), tout('looks')]); }

/* ---------- Navigation ---------- */
function vue(n) {
  $$('.vue').forEach(v => v.hidden = v.id !== n);
  $$('nav button').forEach(b => b.dataset.vue === n ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}
const options = (s, o) => $(s).append(...Object.entries(o).map(([value, textContent]) => el('option', { value, textContent })));

(async () => {
  options('#occasion', { '': 'Toutes', ...OCC }); options('#edOcc', OCC); options('#edCat', UN);
  try {
    if (!await tx('divers', 'readonly', o => o.get('init'))) {
      for (const v of EXEMPLES) await mettre('vetements', v);
      await mettre('divers', 1, 'init');
    }
    reglages = { ...DEFAUT, ...await tx('divers', 'readonly', o => o.get('reglages')) };
    await charger();
  } catch (e) { console.error(e); vetements = [...EXEMPLES]; toast('Stockage indisponible : rien ne sera gardé.'); }
  habiller(); monter($('.rang.sac')); scene(); catalogue(); afficherLooks();

  $('#open').onclick = () => { $('#splash').classList.add('ouvert'); navigator.storage?.persist?.(); };
  $$('nav button').forEach(b => b.onclick = () => vue(b.dataset.vue));
  $$('#mode button').forEach(b => b.onclick = () => { mode = b.dataset.mode; scene(); });
  $('#occasion').onchange = e => { occasion = e.target.value; dessiner(); };
  $('#hasard').onclick = hasard; $('#garder').onclick = () => garder().catch(echec);
  $('#ajouter').onclick = () => editer();
  $('#fichier').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) recevoir(f); };
  $('#coller').onclick = coller; $('#fond').onchange = traiter; $('#tol').oninput = $('#force').oninput = bientot;
  const av = $('#avant'); av.onpointerdown = () => ed.avant && montrer(ed.avant.url);
  av.onpointerup = av.onpointerleave = av.onpointercancel = () => ed.rendu && montrer(ed.rendu.url); av.oncontextmenu = e => e.preventDefault();
  $('#enregistrer').onclick = enregistrer;
  $('#supprimer').onclick = async () => { if (!confirm(`Supprimer « ${ed.v.nom} » et les looks qui l'utilisent ?`)) return; try { await retirer([ed.v.id]); $('#editeur').close(); } catch (e) { echec(e); } };
  $$('[data-fermer]').forEach(b => b.onclick = () => b.closest('dialog').close());
  $$('dialog form').forEach(f => f.onsubmit = e => e.preventDefault());
  $('#reglages').onclick = () => {
    $('#oPrenom').value = reglages.prenom; $('#oMessage').value = reglages.message; $('#oMusique').value = reglages.musique;
    $('#viderEx').hidden = !vetements.some(v => v.exemple); $('#options').showModal();
  };
  $('#oOk').onclick = async () => {
    const m = $('#oMusique').value.trim(); if (m && !lienOk(m)) return toast('Le lien doit commencer par https://');
    reglages = { prenom: $('#oPrenom').value.trim(), message: $('#oMessage').value.trim(), musique: m };
    try { await mettre('divers', reglages, 'reglages'); habiller(); $('#options').close(); toast('Réglages enregistrés.'); } catch (e) { echec(e); }
  };
  $('#viderEx').onclick = async () => { if (!confirm('Retirer tous les vêtements d\'exemple ?')) return; try { await retirer(vetements.filter(v => v.exemple).map(v => v.id)); $('#options').close(); } catch (e) { echec(e); } };
  $('#exporter').onclick = exporter;
  $('#importer').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) importer(f); };
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.error);
})();
