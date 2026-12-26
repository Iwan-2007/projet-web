const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const { aria = {}, data = {}, ...p } = props, e = Object.assign(document.createElement(tag), p); for (const k in aria) e.setAttribute('aria-' + k, aria[k]); Object.assign(e.dataset, data); e.append(...kids); return e; };
const mod = (a, n) => ((a % n) + n) % n, pause = ms => new Promise(r => setTimeout(r, ms));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const calme = matchMedia('(prefers-reduced-motion:reduce)');
const svg = d => `<svg viewBox="0 0 24 24">${d}</svg>`;
const COEUR = svg('<path d="M12 20S3.5 14.8 3.5 8.9A4.6 4.6 0 0 1 12 6.4a4.6 4.6 0 0 1 8.5 2.5C20.500 14.800 12 20 12 20Z"/>');
const ICONE = Object.fromEntries(Object.entries({
  haut: 'M9 4 4 6.500 5.500 11 8 10v10h8V10l2.500 1L20 6.500 15 4c-1 2-5 2-6 0Z', bas: 'M7 4h10l1.500 16h-4.500L12 10l-2 10H5.500Z', robe: 'M9 3v4l1 4-4 10h12l-4-10 1-4V3M9 7c2 1.500 4 1.500 6 0',
  chaussures: 'M4 7c2 1 3 0 4-1 1 6 6 7 11 8 1.500.500 1.500 2 1.500 3H8l-1-3v3H4Z', veste: 'M9 4 5 6 3 17l3 .500L7 12v8h10v-8l1 5.500 3-.500L19 6l-4-2-3 6ZM12 10v10', sac: 'M5 10h14l1 10H4ZM8 10c0-7 8-7 8 0', accessoire: 'M4 10c0-3 6-3 7 0 0 5-7 5-7 0Zm9 0c1-3 7-3 7 0 0 5-7 5-7 0Zm-2 0h2'
}).map(([k, d]) => [k, svg(`<path d="${d}"/>`)]));
const VERROU = svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path class="anse" d="M8 11V8a4 4 0 0 1 8 0v3"/>');

let tT; function toast(m, action, faire) {
  const t = $('#toast'); ($$('dialog[open]').pop() || document.body).append(t); t.replaceChildren(m);
  if (action) t.append(el('button', { type: 'button', textContent: action, onclick: () => { t.classList.remove('on'); faire(); } }));
  t.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('on'), action ? 5500 : 2800);
}
const echec = e => { console.error(e); toast(e?.name === 'QuotaExceededError' ? 'L\'iPad n\'a plus assez de place.' : 'Ça n\'a pas marché. Réessaie.'); };

/* ---------- État ---------- */
const PART = { haut: 33, bas: 43, robe: 76, chaussures: 21 }, CASES = ['veste', 'sac', 'accessoire'];
let vets = [], looks = [], regl = { ...DEFAUT }, meteo = null, mode = 'deux', occ = 'quotidien';
const choix = { veste: null, accessoire: null }, fixes = new Set(), vus = new Map(), filtre = { cat: '', teinte: '', style: '', q: '' };
const trouve = id => vets.find(v => v.id === id), de = c => vets.filter(v => v.cat === c);
const rangees = () => mode === 'robe' ? ['robe', 'chaussures'] : ['haut', 'bas', 'chaussures'], actifs = () => [...rangees(), ...CASES];
const liste = c => CASES.includes(c) && de(c).length ? [null, ...de(c)] : de(c);
const rangDe = c => { const l = liste(c), i = l.findIndex(v => (v ? v.id : null) === choix[c]); return i < 0 ? 0 : i; };
const courant = c => liste(c)[rangDe(c)] || null;
const tenue = () => Object.fromEntries(actifs().map(c => [c, courant(c)]).filter(([, v]) => v));
const ctx = () => ({ occ, meteo, vus });

/* ---------- Carrousels ---------- */
const FL = { p: svg('<path d="M15 4l-8 8 8 8"/>'), n: svg('<path d="M9 4l8 8-8 8"/>') };
function carrousel(c) {
  const r = el('div', { className: 'rang', data: { cat: c } });
  const f = (k, d) => el('button', { className: 'fleche ' + k, innerHTML: FL[k], onclick: () => bouger(c, d), aria: { label: `${UN[c]} : ${d < 0 ? 'précédent' : 'suivant'}` } });
  const v = el('button', { className: 'verrou', innerHTML: VERROU, title: 'Garder cette pièce', onclick: () => { fixes.has(c) ? fixes.delete(c) : fixes.add(c); dessinerRang(c); if (fixes.has(c)) toast('Pièce gardée : le prochain look se fera autour.'); }, aria: { label: `Garder : ${UN[c]}` } });
  let x0 = null, y0 = 0, t0 = 0, w = 1;
  r.onpointerdown = e => { if (enCours || !e.isPrimary || e.target.closest('button')) return; x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; w = r.querySelector('.piece')?.offsetWidth || 200; r.setPointerCapture(e.pointerId); };
  r.onpointermove = e => { if (x0 === null || liste(c).length < 2) return; r.classList.add('glisse'); r.style.setProperty('--g', Math.max(-1.1, Math.min(1.1, (e.clientX - x0) / (w * .84)))); };
  const fin = e => {
    if (x0 === null) return; const dx = e.clientX - x0, vite = Math.abs(dx) / Math.max(1, e.timeStamp - t0) > .45 && Math.abs(dx) > 18; x0 = null;
    r.classList.remove('glisse'); r.style.setProperty('--g', 0);
    if (e.type === 'pointerup' && Math.hypot(dx, e.clientY - y0) < 9) return toucher(c, e, r);
    if (e.type === 'pointerup' && liste(c).length > 1 && (vite || Math.abs(dx) > w * .32)) bouger(c, dx < 0 ? 1 : -1);
  };
  r.onpointerup = r.onpointercancel = fin;
  r.append(el('div', { className: 'piste' }), f('p', -1), f('n', 1), v); return r;
}
function scene() {
  $('#rangs').replaceChildren(...rangees().map(c => { const r = carrousel(c); r.style.setProperty('--part', PART[c]); return r; }));
  $$('#mode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode)); dessiner();
}
function dessiner(avis = true) { actifs().forEach(dessinerRang); if (avis) donnerAvis(); }
function dessinerRang(c) {
  const r = $(`.rang[data-cat=${c}]`); if (!r) return;
  const l = liste(c), n = l.length, i = rangDe(c), piste = r.firstChild, petit = CASES.includes(c);
  r.querySelectorAll('.fleche').forEach(b => b.hidden = n < 2);
  const v = r.querySelector('.verrou'); v.hidden = !n; v.setAttribute('aria-pressed', fixes.has(c));
  r.querySelector('.vide')?.remove();
  if (!n) r.append(el('p', { className: 'vide', textContent: petit ? 'Rien ici' : `Ajoute ${{ haut: 'un haut', bas: 'un bas', robe: 'une robe', chaussures: 'des chaussures' }[c]}` }));
  else choix[c] = l[i] ? l[i].id : null;
  const la = new Map([...piste.children].map(e => [e.dataset.id, e])), pris = new Set();
  for (const d of [0, 1, -1, 2, -2]) { // seules cinq pièces existent à l'écran, même avec 300 vêtements
    const k = mod(i + d, n || 1); if (!n || pris.has(k)) continue; pris.add(k);
    const x = l[k], id = x ? x.id : 'sans'; let e = la.get(id); la.delete(id);
    const neuf = !e; if (neuf) { e = el('div', { className: 'piece', data: { id } }, x ? el('img', { alt: x.nom, draggable: false, decoding: 'async' }) : el('span', { className: 'sans', textContent: 'Sans' })); }
    const saut = neuf || Math.abs(e._d - d) > 1.5;
    if (saut) { e.style.transition = 'none'; e.style.setProperty('--o', 0); }
    e._d = d; e.style.setProperty('--d', d); e.style.setProperty('--e', d ? .55 : 1);
    if (x) { const u = d || petit ? Vue.mini(x) : Vue.grand(x), im = e.firstChild; if (im.getAttribute('src') !== u) im.src = u; im.alt = x.nom; }
    if (neuf) piste.append(e); if (saut) { e.offsetWidth; e.style.transition = ''; }
    e.style.setProperty('--o', d === 0 ? 1 : Math.abs(d) === 1 && !petit ? .42 : 0); e.classList.toggle('la', !d); e.setAttribute('aria-hidden', !!d);
  }
  la.forEach(e => e.remove());
  if (petit) r.nextSibling.textContent = l[i]?.nom || UN[c];
}
function toucher(c, e, r) { // au centre : tout voir ; sur les côtés : amener la pièce voisine
  const b = r.getBoundingClientRect(), x = (e.clientX - b.left) / b.width; if (!CASES.includes(c) && (x < .24 || x > .76)) return bouger(c, x < .5 ? -1 : 1); choisir(c);
}
function choisir(c) {
  const l = liste(c); if (!l.length) { vue('garde'); filtre.cat = c; lister(); return editer(); }
  $('#chTitre').textContent = CATS[c];
  $('#chGrille').replaceChildren(...l.map(v => el('button', { type: 'button', className: 'carte fiche', aria: { pressed: (v ? v.id : null) === choix[c] }, onclick: () => { memoriser(); choix[c] = v ? v.id : null; $('#choisir').close(); dessinerRang(c); donnerAvis(); } }, v ? el('img', { src: Vue.mini(v), alt: '', loading: 'lazy', decoding: 'async' }) : el('span', { className: 'sans', textContent: 'Sans' }), el('strong', { textContent: v ? v.nom : 'Rien' }))));
  $('#choisir').showModal(); $('#chGrille [aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
}
/* Retour en arrière : chaque changement de tenue est mémorisé. */
const passe = [];
function memoriser() { const s = JSON.stringify([mode, choix]); if (passe.at(-1) !== s) passe.push(s); if (passe.length > 40) passe.shift(); $('#precedent').disabled = false; }
function precedent() {
  if (enCours) return; const ici = JSON.stringify([mode, choix]); let s; do s = passe.pop(); while (s === ici); $('#precedent').disabled = !passe.length; if (!s) return;
  const [m, c] = JSON.parse(s), autre = m !== mode; mode = m; for (const k in c) if (c[k] === null || trouve(c[k])) choix[k] = c[k]; autre ? scene() : dessiner();
}
function bouger(c, d) { const l = liste(c); if (l.length < 2 || enCours) return; memoriser(); signal('glisse'); const x = l[mod(rangDe(c) + d, l.length)]; choix[c] = x ? x.id : null; dessinerRang(c); donnerAvis(); }

function donnerAvis() {
  const a = Style.juger(tenue(), ctx()), v = $('#verdict'), t = a ? a.titre : 'À toi de jouer';
  if (v.textContent !== t) { v.classList.remove('neuf'); v.offsetWidth; v.classList.add('neuf'); }
  v.textContent = t; v.classList.toggle('non', !a?.ok);
  if (a?.ok && !enCours && v._ok !== undefined && !v._ok) briller(); v._ok = !!a?.ok; majGarder();
  $('#dits').replaceChildren(...(a ? a.dits : ['Ajoute au moins un haut et un bas, ou une robe.']).map(s => el('li', { textContent: s })));
}

const briller = () => { const m = $('#miroir'); m.classList.remove('brille'); m.offsetWidth; m.classList.add('brille'); };
let enCours = false; const derniers = [];
async function composer() {
  if (enCours) return;
  const fixe = {}; for (const c of fixes) if (actifs().includes(c)) fixe[c] = courant(c);
  // Jamais deux fois la même tenue parmi les douze dernières, tant que le dressing le permet.
  const cle = p => Object.values(p).filter(v => v.cat !== 'accessoire').map(v => v.id).join(); let p = null;
  for (let k = 0; k < 12; k++) { p = Style.composer(vets, ctx(), fixe); if (!p || !derniers.includes(cle(p))) break; }
  if (!p) return toast('Il me faut au moins un haut et un bas, ou une robe.');
  memoriser(); derniers.push(cle(p)); if (derniers.length > 12) derniers.shift();
  enCours = true; $('#tenue').classList.add('cherche');
  for (const [k, n] of vus) n < .6 ? vus.delete(k) : vus.set(k, n * .55);
  Object.values(p).forEach(v => { if (!fixes.has(v.cat)) vus.set(v.id, (vus.get(v.id) || 0) + 1.5); });
  const m = p.robe ? 'robe' : 'deux'; if (m !== mode) { mode = m; scene(); }
  const cs = actifs().filter(c => !fixes.has(c));
  if (!calme.matches) {
    document.body.classList.add('rapide');
    for (let k = 0; k < 7; k++) { for (const c of cs) { const l = liste(c); if (l.length > 1) { const x = l[mod(rangDe(c) + 1, l.length)]; choix[c] = x ? x.id : null; dessinerRang(c); } } await pause(85 + k * 9); }
    document.body.classList.remove('rapide');
  }
  cs.forEach(c => { choix[c] = p[c]?.id ?? null; }); enCours = false; $('#tenue').classList.remove('cherche'); dessiner(); briller(); signal('compose');
}

/* ---------- Looks ---------- */
let ouvert = null; // look en cours de modification
const memes = (x, y) => x.length === y.length && x.every(i => y.includes(i)), idsTenue = () => Object.values(tenue()).map(v => v.id);
function majGarder() {
  const ids = idsTenue(), la = looks.some(k => memes(k.ids, ids)), b = $('#garder'); if (ouvert && !looks.includes(ouvert)) ouvert = null;
  b.disabled = la; b.textContent = la ? 'Look gardé' : ouvert ? 'Mettre à jour' : 'Garder';
}
async function garder() {
  const p = tenue(); if (!p.robe && !(p.haut && p.bas)) return toast('Compose d\'abord une tenue.');
  const ids = idsTenue();
  if (ouvert) {
    const k = ouvert, avant = { ...k }; await Base.mettre('looks', { ...k, mode, ids, occ }); Object.assign(k, { mode, ids, occ }); ouvert = null; listerLooks(); majGarder();
    return toast('Look mis à jour.', 'Garder aussi l\'ancien', async () => { try { const v = { ...avant, id: uid(), quand: Date.now() }; await Base.mettre('looks', v); looks.push(v); listerLooks(); } catch (e) { echec(e); } });
  }
  const k = { id: uid(), mode, ids, occ, nom: '', quand: Date.now() }; await Base.mettre('looks', k); looks.push(k); listerLooks(); majGarder(); toast('Look gardé.', 'Voir', () => vue('looks'));
}
const rien = (bouton, faire, texte) => el('div', { className: 'rien' }, el('p', { textContent: texte }), el('button', { className: 'btn', textContent: bouton, onclick: faire }));
const ORDRE = ['haut', 'robe', 'bas', 'chaussures'];
function listerLooks() {
  const g = $('#listeLooks'); if (!looks.length) return g.replaceChildren(rien('Composer une tenue', () => vue('tenue'), 'Tes looks préférés t\'attendront ici. Compose une tenue, puis touche « Garder ».'));
  g.replaceChildren(...[...looks].reverse().map(k => {
    const vs = k.ids.map(trouve).filter(Boolean), im = v => el('img', { src: Vue.mini(v), alt: '', className: v.cat, loading: 'lazy', decoding: 'async' });
    const b = el('button', { className: 'mini', aria: { label: 'Porter ce look : ' + vs.map(v => v.nom).join(', ') }, onclick: () => porter(k, vs) },
      el('span', { className: 'corps' }, ...ORDRE.flatMap(c => vs.filter(v => v.cat === c)).map(im)), el('span', { className: 'autour' }, ...vs.filter(v => CASES.includes(v.cat)).map(im)));
    return el('div', { className: 'carte look' }, b, el('div', { className: 'bas-carte' }, el('input', { value: k.nom || '', placeholder: OCCASIONS[k.occ]?.nom || 'Nommer ce look', maxLength: 30, enterKeyHint: 'done', aria: { label: 'Nom du look' }, onkeydown: e => { if (e.key === 'Enter') e.target.blur(); }, onchange: async e => { k.nom = e.target.value.trim(); try { await Base.mettre('looks', k); } catch (x) { echec(x); } } }), el('button', { className: 'lien', textContent: 'Retirer', onclick: async () => {
      try { await Base.oter('looks', k.id); looks = looks.filter(x => x !== k); listerLooks(); majGarder(); toast('Look retiré.', 'Annuler', async () => { try { await Base.mettre('looks', k); looks.push(k); looks.sort((a, b) => (a.quand || 0) - (b.quand || 0)); listerLooks(); majGarder(); } catch (e) { echec(e); } }); } catch (e) { echec(e); }
    } })));
  }));
}
function porter(k, vs) { memoriser(); ouvert = k; mode = k.mode; if (OCCASIONS[k.occ]) { occ = k.occ; $('#occasion').value = occ; } fixes.clear(); CASES.forEach(c => choix[c] = null); vs.forEach(v => choix[v.cat] = v.id); scene(); vue('tenue'); }

/* ---------- Garde-robe ---------- */
const simple = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function rappeler() { // un seul rappel à la fois, seulement quand il est utile
  const n = $('#note'), miens = vets.filter(v => !v.exemple).length, ex = vets.some(v => v.exemple); let r = null;
  if (ex && miens >= 6 && !regl.exVus) r = ['Tu as déjà de quoi t\'habiller. Retirer les vêtements d\'exemple ?', 'Retirer', retirerExemples, () => ({ exVus: true })];
  else if (miens - (regl.sauves || 0) >= 12 && Date.now() > (regl.plusTard || 0)) r = [`${miens - (regl.sauves || 0)} nouveaux vêtements ne sont pas encore sauvegardés.`, 'Sauvegarder', ouvrirOptions, () => ({ plusTard: Date.now() + 6048e5 })];
  n.hidden = !r; if (!r) return; n.children[0].textContent = r[0]; n.children[1].textContent = r[1]; n.children[1].onclick = r[2]; n.children[2].onclick = async () => { regl = { ...regl, ...r[3]() }; rappeler(); await Base.noter('reglages', regl).catch(echec); };
}
const retirerExemples = async () => { try { await retirer(vets.filter(v => v.exemple).map(v => v.id), 'Exemples retirés.'); } catch (e) { echec(e); } };
function lister() {
  $('#filtres').replaceChildren(...Object.entries({ '': 'Tout', favoris: 'Favoris', ...CATS }).map(([k, t]) => el('button', { textContent: t, aria: { pressed: filtre.cat === k }, onclick: () => { filtre.cat = k; lister(); } })));
  const pres = new Set(vets.map(v => Style.famille(v.color))); if (filtre.teinte && !pres.has(filtre.teinte)) filtre.teinte = '';
  $('#teintes').replaceChildren(...Object.keys(FAMILLES).filter(f => pres.has(f)).map(f => { const i = el('i'); i.style.background = FAMILLES[f]; return el('button', { title: f, aria: { label: f, pressed: filtre.teinte === f }, onclick: () => { filtre.teinte = filtre.teinte === f ? '' : f; lister(); } }, i); }));
  const mots = simple(filtre.q).split(/\s+/).filter(Boolean), l = vets.filter(v => (!filtre.cat || (filtre.cat === 'favoris' ? v.favori : v.cat === filtre.cat)) && (!filtre.teinte || Style.famille(v.color) === filtre.teinte) && (!filtre.style || v.styles.includes(filtre.style)) && mots.every(m => simple([v.nom, UN[v.cat], CATS[v.cat], Style.famille(v.color), ...v.styles.map(s => STYLES[s])].join(' ')).includes(m))).reverse(); rappeler();
  $('#grille').replaceChildren(...(l.length ? l.map(v => {
    const h = el('button', { className: 'coeur', innerHTML: COEUR, aria: { label: 'Favori : ' + v.nom, pressed: v.favori === true }, onclick: async () => { v.favori = !v.favori; h.setAttribute('aria-pressed', v.favori); try { await Base.mettre('vetements', v); if (filtre.cat === 'favoris') lister(); } catch (e) { echec(e); } } });
    return el('div', { className: 'carte' }, el('button', { className: 'fiche', onclick: () => editer(v) }, el('img', { src: Vue.mini(v), alt: '', loading: 'lazy', decoding: 'async' }), el('span', {}, el('strong', { textContent: v.nom }), el('small', { textContent: [Style.famille(v.color), ...v.styles.map(s => STYLES[s].toLowerCase())].join(', ') }))), h);
  }) : [vets.length && (filtre.teinte || filtre.style || filtre.q || filtre.cat === 'favoris') ? rien('Tout afficher', () => { Object.assign(filtre, { cat: '', teinte: '', style: '', q: '' }); $('#q').value = $('#fStyle').value = ''; lister(); }, filtre.cat === 'favoris' && !vets.some(v => v.favori) ? 'Touche le cœur d\'un vêtement pour le retrouver ici.' : 'Rien ne correspond à ta recherche.') : rien('Ajouter un vêtement', () => editer(), 'Cette partie de ton dressing est vide.')]));
}
function rafraichir() { lister(); listerLooks(); dessiner(); }

/* ---------- Moteur photo ---------- */
const Photo = (() => {
  let w, k = 0; const att = new Map();
  const lancer = () => { w = new Worker('photo.js'); w.onmessage = ({ data: d }) => { const a = att.get(d.id); att.delete(d.id); a && (d.e ? a[1](new Error(d.e)) : a[0](d.r)); }; w.onerror = e => { att.forEach(a => a[1](new Error(e.message || 'photo'))); att.clear(); w = null; }; };
  let repos; const dormir = () => { clearTimeout(repos); repos = setTimeout(() => { if (w && !att.size && !$('#editeur').open) { w.terminate(); w = null; } else dormir(); }, 9e4); };
  return (op, args, t = []) => new Promise((ok, ko) => { if (!w) lancer(); dormir(); const id = ++k; att.set(id, [ok, ko]); w.postMessage({ id, op, args }, t); });
})();

/* ---------- Ajout et modification ---------- */
let ed = {}, garde = null; // garde : réglages repris d'une photo à l'autre dans une série
const puces = (s, o, multi) => { const b = $(s); b.replaceChildren(...Object.entries(o).map(([k, t]) => el('button', { type: 'button', textContent: t, data: { k }, aria: { pressed: false }, onclick: e => { const x = e.currentTarget; if (multi) x.setAttribute('aria-pressed', x.getAttribute('aria-pressed') !== 'true'); else poser(s, [k]); b.dispatchEvent(new Event('change')); } }))); };
const poser = (s, ks) => $$(s + ' button').forEach(b => b.setAttribute('aria-pressed', ks.map(String).includes(b.dataset.k)));
const lues = s => $$(s + ' button[aria-pressed=true]').map(b => b.dataset.k);
const nomAuto = () => `${UN[lues('#edCat')[0]] || 'Vêtement'} ${$('#edCouleur').value}`;

function editer(v, file = []) {
  ed = { v, file, n: 1, tot: file.length, jeton: {} }; const m = !v && garde;
  $('#edTitre').textContent = v ? 'Modifier' : 'Nouveau vêtement'; $('#supprimer').hidden = !v;
  $('#edImg').hidden = !v; if (v) $('#edImg').src = Vue.grand(v);
  ['#cadre', '#retouche', '#attente'].forEach(s => $(s).hidden = true); $('#retouche').open = false; $('#invite').hidden = !!v; $('#porter').hidden = !v; $('#passer').hidden = true; $('#editeur').classList.toggle('attend', !v);
  poser('#edCat', [v?.cat || m?.cat || (CATS[filtre.cat] ? filtre.cat : '')]); poser('#edStyle', v?.styles || m?.styles || ['casual']); poser('#edChaud', [v?.chaud ?? m?.chaud ?? 1]); $('#chCat').classList.remove('manque');
  $('#edPluie').checked = !!v?.pluie; $('#edNom').value = v?.nom || ''; ed.nomLibre = !!v; ed.couleur = v ? { color: v.color, color2: v.color2, motif: v.motif } : null;
  montrerCouleur(); majPluie(); $('#enregistrer').disabled = !v; compter();
  if (!$('#editeur').open) $('#editeur').showModal(); $('#editeur').scrollTop = 0;
  if (file.length) suivante();
}
const compter = () => { $('#edFile').textContent = ed.tot > 1 ? `${ed.n} sur ${ed.tot}` : ''; $('#passer').hidden = !ed.file.length; $('#enregistrer').textContent = ed.file.length ? 'Ajouter, puis suivant' : ed.v ? 'Enregistrer' : 'Ajouter'; };
const majPluie = () => { $('#lPluie').hidden = !['veste', 'chaussures'].includes(lues('#edCat')[0]); };
function montrerCouleur() { const c = ed.couleur?.color; $('#edCouleur').value = c ? Style.famille(c) : 'noir'; $('#edPastille').style.background = c ? `hsl(${c[0]} ${c[1] * 100}% ${c[2] * 100}%)` : 'none'; if (!ed.nomLibre) $('#edNom').value = c ? nomAuto() : ''; }
function suivante() { const f = ed.file.shift(); compter(); if (f) recevoir(f); }
function attendre(t, s = '') { $('#attente').hidden = !t; if (t) { $('#attente b').textContent = t; $('#attente span').textContent = s; } }

async function recevoir(blob) {
  const jeton = ed.jeton = {}; $('#editeur').classList.remove('attend'); $('#invite').hidden = true; $('#edImg').hidden = true; $('#cadre').hidden = true; $('#enregistrer').disabled = true;
  attendre('Je détoure ton vêtement', ed.chaude ? '' : 'Quelques secondes la première fois');
  try {
    const u = URL.createObjectURL(blob), im = new Image(); im.src = u; try { await im.decode(); } finally { URL.revokeObjectURL(u); }
    const k = Math.min(1, 1100 / Math.max(im.naturalWidth, im.naturalHeight)), t = $('#toile'), w = t.width = Math.max(1, Math.round(im.naturalWidth * k)), h = t.height = Math.max(1, Math.round(im.naturalHeight * k)), x = t.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h);
    ed.src = new ImageData(new Uint8ClampedArray(d.data), w, h);
    const o = await Photo('ouvrir', { rgba: d.data.buffer, w, h }, [d.data.buffer]); if (ed.jeton !== jeton) return;
    ed.chaude = true; ed.w = w; ed.h = h; ed.q = 0; $('#fond').checked = !o.erreur && !o.vide; $('#lFond').hidden = o.deja; $('#lumiere').checked = true; $('#plis').value = 30; $('#angle').value = 0; outil('');
    if (o.erreur) { console.error(o.erreur); toast('Le détourage n\'a pas pu se charger. Vérifie Internet, puis réessaie.'); } else if (o.vide) toast('Je ne trouve pas le vêtement. Essaie sur un fond plus uni.');
    await rendu(true); if (ed.jeton !== jeton) return;
    ['#cadre', '#retouche'].forEach(s => $(s).hidden = false); $('#angle').value = o.penche || 0; cadrer(); attendre('');
  } catch (e) { if (ed.jeton !== jeton) return; console.error(e); attendre(''); $('#invite').hidden = false; toast('Cette image ne s\'ouvre pas. Essaie une autre photo.'); if (ed.file.length) { ed.n++; suivante(); } }
}
/* Un seul calcul à la fois ; le dernier réglage gagne toujours. */
let calcul = null, encore = false;
function rendu(couleur) { if (couleur) ed.lireCouleur = true; if (calcul) { encore = true; return calcul; } return calcul = (async () => { try { do { encore = false; await unRendu(); } while (encore); } finally { calcul = null; } })(); }
async function unRendu() {
  const jeton = ed.jeton, r = await Photo('rendre', { fond: $('#fond').checked, lumiere: $('#lumiere').checked, plis: +$('#plis').value }); if (ed.jeton !== jeton) return;
  ed.rendu = new ImageData(new Uint8ClampedArray(r.rgba.buffer), r.w, r.h); $('#toile').getContext('2d').putImageData(ed.rendu, 0, 0);
  if (ed.lireCouleur) { ed.lireCouleur = false; ed.couleur = { color: r.color, color2: r.color2, motif: r.motif }; montrerCouleur(); }
  $('#enregistrer').disabled = false;
}
const revoir = c => rendu(c).catch(echec);
function cadrer() {
  const a = $('#apercu'), W = a.clientWidth - 36, H = a.clientHeight - 36, plat = !!ed.outil, g = plat ? 0 : ed.q * 90 + +$('#angle').value, t = g * Math.PI / 180, c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t));
  const k = Math.min(W / (ed.w * c + ed.h * s), H / (ed.w * s + ed.h * c)), e = $('#cadre');
  e.style.width = ed.w * k + 'px'; e.style.height = ed.h * k + 'px'; e.style.transform = g ? `rotate(${g}deg)` : ''; ed.k = k;
}
function outil(o) {
  ed.outil = o; $$('#outil button').forEach(b => b.setAttribute('aria-pressed', b.dataset.o === o)); $('#ligneTaille').hidden = !o; $('#cadre').classList.toggle('retouche', !!o); $('#pinceau').hidden = !o;
  if (o) { const p = $('#pinceau'); p.width = ed.w; p.height = ed.h; if (!$('#fond').checked) { $('#fond').checked = true; revoir(); } }
  if (ed.w) cadrer();
}
function pinceau() {
  const p = $('#pinceau'); let pts = null;
  const pt = e => { const b = p.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * ed.w, (e.clientY - b.top) / b.height * ed.h]; };
  const trace = () => { const x = p.getContext('2d'), r = +$('#taille').value / ed.k; x.clearRect(0, 0, p.width, p.height); x.lineCap = x.lineJoin = 'round'; x.lineWidth = r * 2; x.strokeStyle = ed.outil === 'gomme' ? 'rgba(156,18,48,.45)' : 'rgba(198,160,99,.6)'; x.beginPath(); x.moveTo(...pts[0]); pts.forEach(q => x.lineTo(q[0] + .01, q[1])); x.stroke(); };
  p.onpointerdown = e => { p.setPointerCapture(e.pointerId); pts = [pt(e)]; trace(); };
  p.onpointermove = e => { if (pts) { const l = e.getCoalescedEvents?.() || []; pts.push(...(l.length ? l : [e]).map(pt)); trace(); } };
  p.onpointercancel = () => { pts = null; p.getContext('2d').clearRect(0, 0, p.width, p.height); };
  p.onpointerup = async () => { if (!pts) return; const q = pts; pts = null; try { await Photo('trait', { pts: q, r: +$('#taille').value / ed.k, effacer: ed.outil === 'gomme' }); await rendu(true); } catch (e) { echec(e); } if (!pts) p.getContext('2d').clearRect(0, 0, p.width, p.height); };
}
/* Redresse, recadre au plus près et range en deux tailles. */
async function finaliser() {
  const g = (ed.q * 90 + +$('#angle').value) * Math.PI / 180, c = Math.abs(Math.cos(g)), s = Math.abs(Math.sin(g)), W = Math.ceil(ed.w * c + ed.h * s), H = Math.ceil(ed.w * s + ed.h * c);
  const a = el('canvas', { width: W, height: H }), x = a.getContext('2d', { willReadFrequently: true }), b = el('canvas', { width: ed.w, height: ed.h });
  b.getContext('2d').putImageData(ed.rendu, 0, 0); x.imageSmoothingQuality = 'high'; x.translate(W / 2, H / 2); x.rotate(g); x.drawImage(b, -ed.w / 2, -ed.h / 2);
  const p = x.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (p[(j * W + i) * 4 + 3] > 24) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
  if (x1 < 0) return null;
  const o = el('canvas', { width: x1 - x0 + 1, height: y1 - y0 + 1 }); o.getContext('2d').drawImage(a, -x0, -y0);
  return { img: await emballer(reduireToile(o, 820)), mini: await emballer(reduireToile(o, 300)) };
}
function serie(f) { ed.file = f; ed.n = 1; ed.tot = f.length; suivante(); }
function poursuivre() { const f = ed.file, n = ed.n + 1, t = ed.tot; editer(null, []); Object.assign(ed, { file: f, n, tot: t, chaude: true }); suivante(); }
function essayer(v) { memoriser(); ouvert = null; if (v.cat === 'robe') mode = 'robe'; else if (v.cat === 'haut' || v.cat === 'bas') mode = 'deux'; choix[v.cat] = v.id; fixes.clear(); fixes.add(v.cat); scene(); vue('tenue'); toast('Pièce gardée. Je compose autour ?', 'Oui', () => composer().catch(echec)); }
async function enregistrer() {
  const b = $('#enregistrer'); if (!lues('#edCat').length) { const c = $('#chCat'); c.classList.remove('manque'); c.offsetWidth; c.classList.add('manque'); c.scrollIntoView({ block: 'center' }); return toast('Dis-moi d\'abord ce que c\'est.'); }
  b.disabled = true;
  try {
    if (calcul) await calcul;
    let im = {}; if (ed.rendu) { im = await finaliser(); if (!im) { b.disabled = false; return toast('Il ne reste rien sur la photo. Restaure une partie du vêtement.'); } } else if (!ed.v) return;
    const cat = lues('#edCat')[0], st = lues('#edStyle');
    const v = { ...(ed.v || { id: uid(), favori: false, exemple: false }), ...ed.couleur, cat, styles: st.length ? st : ['casual'], chaud: +lues('#edChaud')[0], pluie: ['veste', 'chaussures'].includes(cat) && $('#edPluie').checked, nom: $('#edNom').value.trim() || nomAuto(), ...im };
    await Base.mettre('vetements', v);
    const i = vets.findIndex(x => x.id === v.id); if (i < 0) vets.push(v); else vets[i] = v;
    if (ed.v && ed.v.cat !== cat) fixes.delete(ed.v.cat); choix[cat] = v.id; rafraichir();
    if (ed.file.length) { garde = { cat, styles: v.styles, chaud: v.chaud }; poursuivre(); toast('Ajouté. Au suivant.'); }
    else { $('#editeur').close(); ed.v ? toast('C\'est enregistré.') : toast('Ajouté à ton dressing.', 'Le porter', () => essayer(v)); }
  } catch (e) { b.disabled = false; echec(e); }
}
async function retirer(ids, dire) {
  const s = new Set(ids), va = vets.filter(v => s.has(v.id)), ko = looks.filter(k => k.ids.some(i => s.has(i))); await Base.oter('vetements', ...ids); await Base.oter('looks', ...ko.map(k => k.id));
  const ordre = vets.map(v => v.id); vets = vets.filter(v => !s.has(v.id)); looks = looks.filter(k => !ko.includes(k)); rafraichir();
  if (dire) toast(ko.length ? `${dire} ${ko.length} look${ko.length > 1 ? 's' : ''} aussi.` : dire, 'Annuler', async () => { try { await Base.mettre('vetements', ...va); await Base.mettre('looks', ...ko); vets.push(...va); vets.sort((a, b) => ordre.indexOf(a.id) - ordre.indexOf(b.id)); looks.push(...ko); looks.sort((a, b) => (a.quand || 0) - (b.quand || 0)); rafraichir(); } catch (e) { echec(e); } });
}
async function coller() {
  try { for (const i of await navigator.clipboard.read()) { const t = i.types.find(t => t.startsWith('image/')); if (t) return recevoir(await i.getType(t)); } toast('Aucune image copiée. Dans Photos, garde le doigt sur le vêtement, puis touche Copier.'); }
  catch (e) { toast('Le collage n\'est pas autorisé ici. Choisis plutôt une photo.'); }
}

/* ---------- Météo ---------- */
const MAIN = { chaud: { nom: 'Chaud', t: 28 }, doux: { nom: 'Doux', t: 20 }, frais: { nom: 'Frais', t: 13 }, froid: { nom: 'Froid', t: 4 }, pluie: { nom: 'Pluie', t: 13, pluie: true } };
function montrerMeteo() { $('#meteo').textContent = !meteo ? (regl.ville ? `${regl.ville.nom} : indisponible` : 'Choisir ma ville') : meteo.main ? `${MAIN[meteo.main].nom}, choisi à la main` : `${meteo.t}°, ${meteo.pluie && !/pluie|orage|neige/.test(meteo.ciel) ? 'pluie possible' : meteo.ciel}`; poser('#tempsMain', [meteo?.main || '']); $('#meteoAide').textContent = regl.ville ? `Ville choisie : ${regl.ville.nom}. Température ressentie.` : 'Choisis ta ville pour des looks adaptés au temps qu\'il fait.'; }
async function majMeteo(force) {
  if (!regl.ville || (meteo?.main && !force)) return montrerMeteo();
  if (!force && meteo && Date.now() - meteo.quand < 18e5) return montrerMeteo();
  try { meteo = await Meteo.lire(regl.ville); await Base.noter('meteo', meteo); } catch (e) { if (meteo && (meteo.main || Date.now() - meteo.quand > 108e5)) meteo = null; if (force) toast('Météo indisponible. Choisis le temps à la main.'); }
  montrerMeteo(); donnerAvis();
}
async function chercherVille() {
  const q = $('#qVille').value.trim(); if (q.length < 2) return; const z = $('#villes'); z.textContent = 'Je cherche…';
  try { const l = await Meteo.chercher(q); z.replaceChildren(...(l.length ? l.map(v => el('button', { type: 'button', onclick: async () => { regl.ville = v; z.replaceChildren(); $('#qVille').value = ''; try { await Base.noter('reglages', regl); await majMeteo(true); } catch (e) { echec(e); } } }, v.nom, el('small', { textContent: v.pays }))) : ['Aucune ville trouvée.'])); }
  catch (e) { z.textContent = 'Pas de réponse. Vérifie Internet, ou choisis à la main.'; }
}

/* ---------- Réglages, cadeau, sauvegarde ---------- */
const lienOk = u => /^https:\/\/[^\s]+$/i.test(u);
function habiller() {
  const p = regl.prenom, h = new Date().getHours();
  $('#titre').textContent = p ? `Le dressing ${/^[aeiouyàâéèêëîïôûœ]/i.test(p) ? 'd\'' : 'de '}${p}` : 'Mon dressing';
  $('#hello').textContent = (h >= 23 || h < 5 ? 'After hours' : h >= 18 ? 'Bonsoir' : 'Bonjour') + (p ? `\n${p}` : ''); $('#message').textContent = regl.message;
  $('#preparer').hidden = !!p; $('#musique').href = lienOk(regl.musique) ? regl.musique : DEFAUT.musique;
}
async function changer(o) { const m = o.musique; if (m && !lienOk(m)) { toast('Le lien doit commencer par https://'); return false; } regl = { ...regl, ...o, musique: m || DEFAUT.musique }; await Base.noter('reglages', regl); habiller(); return true; }
async function ouvrirOptions() {
  $('#oPrenom').value = regl.prenom; $('#oMusique').value = regl.musique; $('#viderEx').hidden = !vets.some(v => v.exemple); $('#options').showModal(); preteSauvegarde = null; $('#exporter').textContent = 'Préparer une sauvegarde';
  const q = await navigator.storage?.estimate?.().catch(() => null), s = await Base.lire('sauvegarde').catch(() => null), n = vets.length;
  $('#oEspace').textContent = `${n} vêtement${n > 1 ? 's' : ''}${q?.usage ? `, ${Math.max(1, Math.round(q.usage / 1e6))} Mo utilisés` : ''}. ${s ? 'Dernière sauvegarde le ' + new Date(s).toLocaleDateString('fr-FR') + '.' : 'Aucune sauvegarde pour l\'instant.'}`;
}
function ouvrirCadeau() { $('#options').close(); $('#cPrenom').value = regl.prenom; $('#cMessage').value = regl.message; $('#cSecret').value = regl.secret; $('#cSignature').value = regl.signature; $('#cMusique').value = regl.musique; $('#cadeau').showModal(); }
let preteSauvegarde = null;
async function exporter() { // en deux temps : Safari exige un geste juste avant le partage
  const b = $('#exporter');
  if (!preteSauvegarde) {
    b.disabled = true; b.textContent = 'Préparation…';
    try { const m = ['{"app":"dressing","version":2,"reglages":', JSON.stringify(regl), ',"looks":', JSON.stringify(looks), ',"vetements":[']; let k = 0; for (const v of vets) m.push(k++ ? ',' : '', JSON.stringify({ ...v, img: await enTexte(v.img), mini: undefined })); m.push(']}'); preteSauvegarde = new File(m, 'mon-dressing.json', { type: 'application/json' }); b.textContent = 'Enregistrer la sauvegarde'; } catch (e) { b.textContent = 'Préparer une sauvegarde'; echec(e); }
    b.disabled = false; return;
  }
  const f = preteSauvegarde;
  try { if (navigator.maxTouchPoints && navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }); else { const a = el('a', { href: URL.createObjectURL(f), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); } await Base.noter('sauvegarde', Date.now()); regl.sauves = vets.filter(v => !v.exemple).length; await Base.noter('reglages', regl); rappeler(); toast('Sauvegarde faite.'); }
  catch (e) { if (e.name !== 'AbortError') echec(e); }
}
async function importer(f) {
  let d; try { d = JSON.parse(await f.text()); if (d.app !== 'dressing') throw 0; } catch { return toast('Ce fichier ne vient pas du dressing.'); }
  try {
    toast('Restauration en cours…'); let n = 0;
    for (const x of Array.isArray(d.vetements) ? d.vetements : []) { const v = await fiche(x).catch(() => null); if (v) { await Base.mettre('vetements', v); n++; } }
    for (const k of Array.isArray(d.looks) ? d.looks : []) if (k && typeof k.id === 'string' && Array.isArray(k.ids)) await Base.mettre('looks', { id: k.id, mode: k.mode === 'robe' ? 'robe' : 'deux', ids: k.ids.map(String), occ: OCCASIONS[k.occ] ? k.occ : 'quotidien', quand: +k.quand || 0, ...(typeof k.nom === 'string' && k.nom ? { nom: k.nom.slice(0, 60) } : {}) });
    const r = d.reglages || {}, o = {}; for (const c of ['prenom', 'message', 'secret', 'signature', 'musique']) if (typeof r[c] === 'string' && r[c]) o[c] = r[c]; if (o.musique && !lienOk(o.musique)) delete o.musique;
    if (r.ville && typeof r.ville.nom === 'string' && Number.isFinite(r.ville.lat) && Number.isFinite(r.ville.lon)) o.ville = r.ville;
    regl = { ...regl, ...o }; await Base.noter('reglages', regl); await charger(); if (n) { regl.sauves = Math.max(regl.sauves || 0, (d.vetements || []).filter(v => v && !v.exemple).length); await Base.noter('reglages', regl); } habiller(); rafraichir(); majMeteo(!!o.ville && !meteo); $$('dialog[open]').forEach(x => x.close()); if (!n) refermer(); toast(n ? `${n} vêtement${n > 1 ? 's' : ''} restauré${n > 1 ? 's' : ''}.` : 'Le cadeau est prêt.');
  } catch (e) { echec(e); }
}
async function charger() { [vets, looks] = await Promise.all([Base.tout('vetements'), Base.tout('looks')]); looks.sort((a, b) => (a.quand || 0) - (b.quand || 0)); }

/* Garder le doigt appuyé. */
function tenir(e, ms, faire) {
  let t; const stop = () => { clearTimeout(t); e.classList.remove('tenu'); };
  e.addEventListener('pointerdown', () => { e.classList.add('tenu'); t = setTimeout(() => { stop(); faire(); }, ms); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => e.addEventListener(n, stop)); e.addEventListener('contextmenu', x => x.preventDefault());
  e.addEventListener('keydown', x => { if (x.key === 'Enter') faire(); });
}
/* Referme les portes : l'accueil et la visite seront ceux d'une première ouverture. */
function refermer() { clearTimeout(finEntree); $('#splash').classList.remove('ouvert', 'lent', 'fini'); nPhrase = 0; Base.noter('phrase', 0).catch(echec); vue('tenue'); Base.noter('visite', 0).catch(echec); }
let xoT = 0;
function ouvrirLettre() { if (!regl.secret) return; xoT = Date.now(); $('#lTexte').textContent = regl.secret; $('#lSigne').textContent = regl.signature; $('#lettre').showModal(); $('.papier').scrollTop = 0; }

/* ---------- Visite guidée ---------- */
const ETAPES = [
  { q: '#rangs .rang', t: 'Fais glisser', d: 'Glisse le vêtement vers la gauche ou la droite pour en changer. Essaie.', attend: 'glisse' },
  { q: '#rangs .rang', t: 'Ou choisis d\'un coup', d: 'Touche le vêtement au centre pour voir tous les autres et prendre celui que tu veux.' },
  { q: '#rangs .verrou', t: 'Garde ta pièce préférée', d: 'Avec le cadenas, elle reste en place pendant que je compose le reste autour.' },
  { q: '#composer', t: 'Laisse-toi habiller', d: 'Je tiens compte des couleurs, de l\'occasion et de la météo. Touche le bouton.', attend: 'compose' },
  { q: 'nav [data-vue=garde]', t: 'À toi de jouer', d: 'Dans Ma garde-robe, prends tes vêtements en photo. J\'enlève le fond toute seule.', fin: true }
];
let etape = -1;
const signal = n => { if (etape >= 0 && ETAPES[etape].attend === n) setTimeout(() => montrerEtape(etape + 1), 750); };
function placer() {
  if (etape < 0) return; const e = ETAPES[etape], c = $$(e.q).find(x => x.offsetParent), v = $('#visite'); if (!c) return finVisite();
  const b = c.getBoundingClientRect(), m = 8, x = b.left - m, y = b.top - m, w = b.width + 2 * m, h = b.height + 2 * m, W = innerWidth, H = innerHeight, bu = v.querySelector('.bulle'), hb = v.querySelector('.halo');
  Object.assign(hb.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  v.querySelector('.voile').style.clipPath = e.attend ? `polygon(evenodd,0 0,${W}px 0,${W}px ${H}px,0 ${H}px,0 0,${x}px ${y}px,${x + w}px ${y}px,${x + w}px ${y + h}px,${x}px ${y + h}px,${x}px ${y}px)` : 'none';
  const bw = bu.offsetWidth, bh = bu.offsetHeight, bas = y + h + 16, haut = y - bh - 16, B = (n, a, z) => Math.max(a, Math.min(z, n));
  bu.style.top = B(bas + bh < H - 12 ? bas : haut > 12 ? haut : y + h / 2 - bh / 2, 12, H - bh - 12) + 'px'; bu.style.left = B(x + w / 2 - bw / 2, 16, W - bw - 16) + 'px';
}
function montrerEtape(n) {
  if (n >= ETAPES.length) return finVisite(); etape = n; const e = ETAPES[n], v = $('#visite'); v.hidden = false;
  v.querySelector('.etape').textContent = `${n + 1} sur ${ETAPES.length}`; v.querySelector('h3').textContent = e.t; v.querySelector('.texte').textContent = e.d;
  $('#vStop').textContent = e.fin ? 'Terminer' : 'Passer'; $('#vSuite').textContent = e.fin ? 'Ajouter un vêtement' : 'Suivant'; const bu = v.querySelector('.bulle'); bu.classList.remove('neuf'); bu.offsetWidth; bu.classList.add('neuf'); placer(); v.querySelector('h3').focus({ preventScroll: true });
}
function lancerVisite() { mode = 'deux'; fixes.clear(); scene(); vue('tenue'); if (liste('haut').length < 2 || !de('bas').length) return toast('Ajoute d\'abord quelques hauts et bas, puis relance la visite.'); montrerEtape(0); }
function finVisite() { etape = -1; $('#visite').hidden = true; Base.noter('visite', 1).catch(echec); }
/* La phrase de l'enseigne : toujours la première au premier lancement, puis chacune son tour. */
const PHRASES = ['Rien à te mettre ? As if!', 'Lumière, miroir, *.', 'Cher serait jalouse.', 'Blinding looks.', 'Et la star, c\'est toi.'];
let nPhrase = 0;
/* La tringle derrière les portes : ses vêtements, et ceux d'exemple seulement tant qu'elle en a moins de trois. */
function garnir() {
  const phrases = PHRASES.filter(p => regl.prenom || !p.includes('*')), phrase = phrases[nPhrase % phrases.length].replace('*', regl.prenom);
  const haut = vets.filter(v => ['haut', 'robe', 'veste'].includes(v.cat)), siens = haut.filter(v => !v.exemple), l = (siens.length > 2 ? siens : haut).sort((a, b) => !!a.exemple - !!b.exemple || (b.favori === true) - (a.favori === true)), n = innerWidth < 600 ? 3 : innerWidth < 1000 ? 4 : 6, t = {};
  const pris = l.filter(v => !v.exemple).slice(0, n); for (const v of l) if (pris.length < n && !pris.includes(v) && (t[v.cat] = (t[v.cat] || 0) + 1) < 4) pris.push(v);
  const c = { haut: [], robe: [], veste: [] }; pris.forEach(v => c[v.cat].push(v)); const ordre = []; while (ordre.length < pris.length) for (const k in c) if (c[k].length) ordre.push(c[k].shift());
  const bas = ['chaussures', 'sac', 'chaussures', 'sac', 'chaussures'].slice(0, innerWidth < 600 ? 3 : 5).map((c, i) => vets.filter(v => v.cat === c).sort((a, b) => !!a.exemple - !!b.exemple)[i >> 1]).filter(Boolean);
  $('#dedans').replaceChildren(el('div', { id: 'enseigne', textContent: phrase }), el('div', { className: 'tringle' }), el('div', { className: 'portant' }, ...ordre.map((v, i) => { const d = el('div', { className: 'pendu', innerHTML: '<svg viewBox="0 0 100 52"><path d="M43 12a7 7 0 1 1 10 6q-3 2-3 7L92 48H8L50 25"/></svg>' }, el('img', { src: Vue.mini(v), alt: '' })); d.style.setProperty('--i', i); d.style.setProperty('--s', i % 2 ? -1 : 1); return d; })), el('div', { className: 'sol' }, ...bas.map(v => el('img', { src: Vue.mini(v), alt: '' }))));
}
let finEntree = 0;
function entree() { // fin de l'ouverture : on libère tout, l'appli est dessous
  clearTimeout(finEntree); const s = $('#splash'); if (!s.classList.contains('lent') || s.classList.contains('fini')) return; s.classList.add('fini'); $('#dedans').replaceChildren(); briller();
}
async function ouvrirPortes(complet = false) {
  const s = $('#splash'); if (s.classList.contains('ouvert')) return; complet = complet === true && !matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (complet) { garnir(); await Promise.race([Promise.all($$('#dedans img').map(i => i.decode().catch(() => {}))), pause(400)]); if (s.classList.contains('ouvert')) return; s.classList.add('lent'); finEntree = setTimeout(entree, 3800); Base.noter('phrase', ++nPhrase).catch(() => {}); }
  s.classList.add('ouvert'); navigator.storage?.persist?.().catch(() => {}); Base.noter('ouverture', Date.now()).catch(() => {}); setTimeout(() => Photo('chauffer').catch(console.error), 4000);
  const v = await Base.lire('visite').catch(() => 1); if (v !== 1 && regl.prenom) setTimeout(() => { if (!$('dialog[open]')) $('#bienvenue').showModal(); }, complet ? 4300 : 1500);
}

function vue(n) { if (n === 'looks' || n === 'garde') $('#' + n).scrollTop = 0; $$('.vue').forEach(v => v.hidden = v.id !== n); $$('nav button').forEach(b => b.dataset.vue === n ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); }
const options = (s, o) => $(s).append(...Object.entries(o).map(([value, textContent]) => el('option', { value, textContent })));

(async () => {
  options('#occasion', Object.fromEntries(Object.entries(OCCASIONS).map(([k, o]) => [k, o.nom]))); options('#fStyle', { '': 'Tous les styles', ...STYLES }); options('#edCouleur', Object.fromEntries(Object.keys(FAMILLES).map(f => [f, f])));
  puces('#edCat', UN); $$('#edCat button').forEach(b => { b.innerHTML = ICONE[b.dataset.k] + '<span>' + UN[b.dataset.k] + '</span>'; }); puces('#edStyle', STYLES, true); puces('#edChaud', CHALEUR); puces('#tempsMain', Object.fromEntries(Object.entries(MAIN).map(([k, m]) => [k, m.nom])));
  try {
    if (await Base.lire('version') !== 2) { // première ouverture, ou passage depuis l'ancienne version
      const anc = await Base.tout('vetements'), avait = anc.some(v => String(v.id).startsWith('ex-')), neuf = !(await Base.lire('init'));
      for (const v of anc) { if (v.exemple) { await Base.oter('vetements', v.id); continue; } const f = await fiche(v).catch(() => null); if (f) await Base.mettre('vetements', f); }
      if (avait || neuf) await Base.mettre('vetements', ...EXEMPLES);
      const ids = new Set((await Base.tout('vetements')).map(v => v.id)); for (const k of await Base.tout('looks')) if (!k.ids.every(i => ids.has(i))) await Base.oter('looks', k.id);
      await Base.noter('init', 1); await Base.noter('version', 2);
    }
    regl = { ...DEFAUT, ...await Base.lire('reglages') }; meteo = await Base.lire('meteo') || null; if (meteo && Date.now() - meteo.quand > 432e5) meteo = null; await charger();
  } catch (e) { console.error(e); vets = [...EXEMPLES]; toast('Stockage indisponible : rien ne sera gardé.'); }

  $('#cases').replaceChildren(...CASES.map(c => el('div', { className: 'case' }, carrousel(c), el('p'))));
  choix.sac = de('sac')[0]?.id ?? null; habiller(); scene(); lister(); listerLooks(); montrerMeteo(); pinceau(); $('#occasion').value = occ;

  $('#splash').onclick = e => { if ($('#splash').classList.contains('ouvert')) entree(); else if (!e.target.closest('#preparer')) ouvrirPortes(true); }; $('#preparer').onclick = ouvrirCadeau;
  $('#vOui').onclick = () => { $('#bienvenue').close(); lancerVisite(); }; $('#vNon').onclick = () => $('#bienvenue').close(); $('#vStop').onclick = finVisite; $('#vSuite').onclick = () => { if (ETAPES[etape].fin) { finVisite(); vue('garde'); editer(); } else montrerEtape(etape + 1); }; $('#revoir').onclick = () => { $('#options').close(); lancerVisite(); };
  $('#precedent').onclick = precedent; $('#q').oninput = e => { filtre.q = e.target.value; lister(); }; $('#q').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
  $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d && !['editeur', 'cadeau', 'options'].includes(d.id)) d.close(); }));
  let survol = 0; const images = e => [...(e.dataTransfer?.items || [])].some(i => i.kind === 'file');
  addEventListener('dragenter', e => { if (images(e)) { survol++; $('#depot').hidden = false; } }); addEventListener('dragleave', e => { if (images(e) && --survol <= 0) { survol = 0; $('#depot').hidden = true; } }); addEventListener('dragover', e => e.preventDefault());
  addEventListener('drop', e => { e.preventDefault(); survol = 0; $('#depot').hidden = true; const f = [...(e.dataTransfer?.files || [])].filter(x => x.type.startsWith('image/')); if (!f.length) return; if ($('#editeur').open && (ed.file.length || ed.rendu)) return toast('Termine d\'abord ce vêtement.'); $('#splash').classList.add('ouvert'); vue('garde'); if (!$('#editeur').open) editer(); serie(f); });
  $$('nav button').forEach(b => b.onclick = () => vue(b.dataset.vue)); $$('#mode button').forEach(b => b.onclick = () => { if (enCours || mode === b.dataset.mode) return; memoriser(); mode = b.dataset.mode; scene(); });
  $('#occasion').onchange = e => { occ = e.target.value; donnerAvis(); }; $('#composer').onclick = () => composer().catch(e => { enCours = false; document.body.classList.remove('rapide'); $('#tenue').classList.remove('cherche'); dessiner(); echec(e); }); $('#garder').onclick = () => garder().catch(echec);
  $('#fStyle').onchange = e => { filtre.style = e.target.value; lister(); }; $('#ajouter').onclick = () => editer();
  $('#fichier').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) serie(f); };
  $('#coller').onclick = coller; $('#fond').onchange = () => { if (!$('#fond').checked) outil(''); revoir(true); }; $('#lumiere').onchange = () => revoir(true); $('#plis').oninput = () => revoir(); $('#angle').oninput = cadrer; $('#quart').onclick = () => { ed.q = (ed.q + 1) % 4; if (ed.outil) outil(''); cadrer(); };
  $$('#outil button').forEach(b => b.onclick = () => outil(b.dataset.o)); $('#annulerTrait').onclick = () => Photo('annuler').then(() => rendu(true)).catch(echec);
  const av = $('#avant'), rendre = () => { if (ed.rendu && ed.compare) { ed.compare = false; $('#toile').getContext('2d').putImageData(ed.rendu, 0, 0); } };
  av.onpointerdown = () => { if (ed.src) { ed.compare = true; $('#toile').getContext('2d').putImageData(ed.src, 0, 0); } }; av.onpointerup = av.onpointerleave = av.onpointercancel = rendre; av.oncontextmenu = e => e.preventDefault();
  $('#edCat').addEventListener('change', () => { $('#chCat').classList.remove('manque'); majPluie(); if (!ed.nomLibre && ed.couleur) $('#edNom').value = nomAuto(); }); $('#edNom').oninput = () => { ed.nomLibre = !!$('#edNom').value.trim(); };
  $('#edCouleur').onchange = e => { const x = $('#edPastille'); x.style.background = FAMILLES[e.target.value]; const n = parseInt(FAMILLES[e.target.value].slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; ed.couleur = { ...ed.couleur, color: d ? [(M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60, d / (1 - Math.abs(2 * l - 1)), l] : [0, 0, l] }; if (!ed.nomLibre) $('#edNom').value = nomAuto(); };
  $('#enregistrer').onclick = enregistrer; $('#edAnnuler').onclick = () => $('#editeur').close(); $('#editeur').addEventListener('close', () => { ed.jeton = {}; ed.file = []; ed.src = ed.rendu = null; garde = null; for (const t of ['#toile', '#pinceau']) $(t).width = $(t).height = 1; attendre(''); }); $('#passer').onclick = () => poursuivre(); $('#porter').onclick = () => { const v = ed.v; $('#editeur').close(); essayer(v); };
  $('#supprimer').onclick = async () => { try { const v = ed.v; $('#editeur').close(); await retirer([v.id], `« ${v.nom} » supprimé.`); } catch (e) { echec(e); } };
  $$('[data-fermer]').forEach(b => b.onclick = () => b.closest('dialog').close()); $$('dialog form').forEach(f => f.onsubmit = e => e.preventDefault());
  $('#meteo').onclick = () => { montrerMeteo(); $('#dMeteo').showModal(); }; $('#bVille').onclick = chercherVille;
  $('#tempsMain').addEventListener('change', () => { const k = lues('#tempsMain')[0]; if (!k) return; meteo = { t: MAIN[k].t, pluie: !!MAIN[k].pluie, main: k, quand: Date.now() }; Base.noter('meteo', meteo).catch(echec); montrerMeteo(); donnerAvis(); });
  $('#reglages').onclick = ouvrirOptions; $('#oOk').onclick = async () => { try { if (await changer({ prenom: $('#oPrenom').value.trim(), musique: $('#oMusique').value.trim() })) { $('#options').close(); toast('C\'est enregistré.'); } } catch (e) { echec(e); } };
  $('#cOk').onclick = async () => { try { if (await changer({ prenom: $('#cPrenom').value.trim(), message: $('#cMessage').value.trim(), secret: $('#cSecret').value.trim(), signature: $('#cSignature').value.trim(), musique: $('#cMusique').value.trim() })) { $('#cadeau').close(); refermer(); toast('Le cadeau est prêt.'); } } catch (e) { echec(e); } };
  $('#exporter').onclick = exporter; for (const s of ['#importer', '#cImporter']) $(s).onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) importer(f); };
  $('#viderEx').onclick = async () => { $('#options').close(); await retirerExemples(); };
  tenir($('#xo'), 900, ouvrirLettre); $('#xo').addEventListener('click', () => { if (regl.secret && !$('#lettre').open && Date.now() - xoT > 1500) toast('Garde le doigt appuyé, il y a quelque chose pour toi.'); }); tenir($('#oTitre'), 1200, ouvrirCadeau);
  addEventListener('resize', () => { placer(); if (!$('#cadre').hidden && ed.w) cadrer(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) { habiller(); majMeteo(); } });
  majMeteo();
  nPhrase = await Base.lire('phrase').catch(() => 0) || 0;
  // Déjà ouverte aujourd'hui : les portes s'ouvrent toutes seules.
  Base.lire('ouverture').then(t => { if (t && regl.prenom && new Date(t).toDateString() === new Date().toDateString()) setTimeout(() => ouvrirPortes(true), 600); }).catch(() => {});
  if ('serviceWorker' in navigator && (location.hostname !== 'localhost' || location.search.includes('sw'))) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(console.error);
})();
