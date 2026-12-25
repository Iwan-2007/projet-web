// Moteur de style : règles de couleurs, météo et occasions. Pas d'IA ici, des règles vérifiables.
const OCCASIONS = {
  quotidien: { nom: 'Au quotidien', s: { casual: 3, preppy: 2, chic: 1.5, sport: 1, soiree: -2 } },
  travail: { nom: 'Cours ou travail', s: { chic: 3, preppy: 3, casual: 1.5, soiree: -2, sport: -2 } },
  sortie: { nom: 'Sortie en ville', s: { chic: 3, preppy: 2.5, soiree: 1.5, casual: 1.5, sport: -2 } },
  soiree: { nom: 'Soirée', s: { soiree: 3.5, chic: 2, preppy: 0, casual: -2, sport: -4 } },
  sport: { nom: 'Sport', s: { sport: 4, casual: 1, preppy: -3, chic: -3, soiree: -4 } }
};
const FAMILLES = { noir: '#1d1719', blanc: '#fffdf8', gris: '#97928f', beige: '#d9c3a0', marron: '#75492d', rouge: '#c22a35', bordeaux: '#6b1228', rose: '#e39bab', orange: '#dd7a35', jaune: '#ecc244', vert: '#4d8058', kaki: '#77774c', turquoise: '#3f9c9c', bleu: '#3f6fb5', marine: '#22304f', violet: '#7d5a9e' };
const Style = (() => {
  function famille([h, s, l]) {
    if (l < .13 || (l < .2 && s < .22)) return 'noir';
    if (l > .93 || (l > .86 && s < .22)) return 'blanc';
    if (s < .1) return 'gris';
    if (h >= 18 && h < 52 && (s < .5 || l > .78) && l > .56) return 'beige';
    if (h >= 12 && h < 46 && l < .45 && s < .8) return 'marron';
    if (h >= 46 && h < 95 && s < .45) return l > .6 ? 'beige' : 'kaki';
    if (h >= 190 && h < 262 && l < .24) return 'marine';
    if (h >= 318 || h < 14) { if (l > .6 || (h >= 310 && h < 338 && l > .4)) return 'rose'; return l < .36 ? 'bordeaux' : 'rouge'; }
    if (h < 38) return 'orange'; if (h < 66) return 'jaune'; if (h < 165) return 'vert'; if (h < 196) return 'turquoise'; if (h < 255) return 'bleu';
    return 'violet';
  }
  const le = (c, M) => c === 'orange' ? (M ? 'L\'orange' : 'l\'orange') : (M ? 'Le ' : 'le ') + c;
  const jean = ([h, s, l]) => h > 195 && h < 235 && s < .5 && l < .6;
  const neutre = c => ['noir', 'blanc', 'gris', 'beige', 'marine'].includes(famille(c)) || jean(c);
  const ecart = (a, b) => { const d = Math.abs(a - b); return Math.min(d, 360 - d); };
  const proche = (a, b) => ecart(a[0], b[0]) < 14 && Math.abs(a[1] - b[1]) < .2 && Math.abs(a[2] - b[2]) < .12;

  /* Accord de deux pièces : note et raison. */
  function paire(a, b) {
    if (a.motif && b.motif) return proche(a.color, b.color) ? [3, 'ensemble'] : [-3, 'motifs'];
    const A = a.color, B = b.color, na = neutre(A), nb = neutre(B);
    if (na && nb) return [Math.abs(A[2] - B[2]) > .35 ? 1.4 : 1, 'neutres'];
    if (na || nb) return [1.5, 'neutre'];
    const d = ecart(A[0], B[0]);
    if (d < 22) return [2, 'ton']; if (d < 45) return [.8, 'voisines'];
    const doux = Math.min(A[1], B[1]) < .4 || Math.max(A[2], B[2]) > .8;
    if (d > 150) return [doux ? 1 : .2, 'opposees'];
    return [doux ? -.4 : -2, 'dispute'];
  }
  const POIDS = { haut: 3, bas: 3, robe: 3.5, veste: 2, chaussures: 1.5, sac: 1, accessoire: .8 };
  const cible = t => t >= 25 ? 0 : t >= 18 ? .6 : t >= 11 ? 1.3 : 2;

  function seul(v, ctx) {
    let n = 0;
    if (ctx.occ) n += (v.styles.length ? Math.max(...v.styles.map(s => OCCASIONS[ctx.occ].s[s])) : 0) * (POIDS[v.cat] > 2.5 ? 1 : .7);
    if (ctx.meteo) {
      const e = v.chaud - cible(ctx.meteo.t);
      if (v.cat === 'veste') n += ctx.meteo.t >= 25 ? -6 : ctx.meteo.t >= 20 && !ctx.meteo.pluie ? -1.5 : 2 - Math.abs(e) * 1.6;
      else if (v.cat !== 'sac') n -= Math.abs(e) * (v.cat === 'accessoire' ? .8 : 1.6);
      if (ctx.meteo.pluie && (v.cat === 'veste' || v.cat === 'chaussures')) n += v.pluie ? 2.2 : -2.5;
      if (ctx.meteo.t >= 25 && v.chaud === 2 && v.cat !== 'sac') n -= 3;
    }
    if (v.favori) n += .5;
    return n - (ctx.vus?.get(v.id) || 0);
  }
  function noter(p, ctx) {
    let n = 0; const teintes = [];
    for (let i = 0; i < p.length; i++) {
      n += seul(p[i], ctx);
      if (!neutre(p[i].color) && !teintes.some(h => ecart(h, p[i].color[0]) < 26)) teintes.push(p[i].color[0]);
      for (let j = i + 1; j < p.length; j++) n += paire(p[i], p[j])[0] * Math.sqrt(POIDS[p[i].cat] * POIDS[p[j].cat]) * .62;
    }
    if (teintes.length > 2) n -= (teintes.length - 2) * 3;
    const s = p.flatMap(v => v.styles.length === 1 ? v.styles : []); if (s.includes('sport') && (s.includes('soiree') || s.includes('chic'))) n -= 4;
    return n;
  }

  /* Compose la tenue : on garde les meilleures bases, puis on ajoute pièce par pièce. */
  function composer(vets, ctx, fixe = {}) {
    const de = c => c in fixe ? (fixe[c] ? [fixe[c]] : []) : vets.filter(v => v.cat === c);
    const robes = de('robe'), hauts = de('haut'), bas = de('bas'), deux = hauts.length && bas.length;
    // Robe ou haut et bas : une pièce gardée décide ; sinon on tire au sort, selon ce qui convient à l'occasion.
    const envie = robes.length && ctx.occ ? Math.max(...robes.flatMap(r => r.styles.map(s => OCCASIONS[ctx.occ].s[s])), -9) : 1;
    const robe = fixe.robe ? true : fixe.haut || fixe.bas || !robes.length ? false : !deux || Math.random() < (envie >= 2 ? .4 : envie > 0 ? .2 : 0);
    const bases = robe ? robes.map(r => [r]) : hauts.flatMap(h => bas.map(b => [h, b]));
    if (!bases.length) return null;
    const trier = (l, n) => l.map(p => ({ p, n: noter(p, ctx) })).sort((a, b) => b.n - a.n).slice(0, n);
    let l = trier(bases, 50);
    for (const c of ['chaussures', 'veste', 'sac', 'accessoire']) {
      const o = de(c); if (!o.length) continue;
      const sans = !(c in fixe) && (c === 'accessoire' || c === 'veste'); // pièces facultatives
      if (c === 'veste' && !(c in fixe) && (!ctx.meteo || ctx.meteo.t >= 20 && !ctx.meteo.pluie)) continue;
      l = trier(l.flatMap(({ p }) => [...(sans ? [p] : []), ...o.map(v => [...p, v])]), 50);
    }
    const enDict = p => Object.fromEntries(p.map(v => [v.cat, v])), justes = l.filter(x => juger(enDict(x.p), ctx)?.ok); if (justes.length) l = justes;
    const max = l[0].n, bons = l.filter(x => x.n > max - 3.5).slice(0, 14);
    let t = bons.reduce((s, x) => s + Math.exp((x.n - max) / 1.6), 0) * Math.random();
    const choix = bons.find(x => (t -= Math.exp((x.n - max) / 1.6)) <= 0) || bons[0];
    return enDict(choix.p);
  }

  /* Verdict lisible : chaque phrase vient d'un calcul ci-dessus. */
  function juger(p, ctx) {
    const v = Object.values(p).filter(Boolean), gros = v.filter(x => POIDS[x.cat] >= 1.5), dits = [];
    if (!p.robe && !(p.haut && p.bas)) return null;
    let pire = null, somme = 0, n = 0;
    for (let i = 0; i < gros.length; i++) for (let j = i + 1; j < gros.length; j++) { const [s, r] = paire(gros[i], gros[j]); somme += s; n++; if (s < 0 && (!pire || s < pire.s)) pire = { s, r, a: gros[i], b: gros[j] }; }
    const f = x => famille(x.color), noms = [...new Set(gros.map(f))], moy = n ? somme / n : 1, coul = noms.filter(x => !['noir', 'blanc', 'gris', 'beige', 'marine'].includes(x));
    let alerte = 0;
    if (pire?.r === 'motifs') { dits.push(`Deux motifs différents : ${pire.a.nom} et ${pire.b.nom}.`); alerte = 2; }
    else if (pire && pire.s <= -1) { dits.push(`${le(f(pire.a), 1)} et ${le(f(pire.b))} se disputent la vedette.`); alerte = 2; }
    else if (p.haut && p.bas && paire(p.haut, p.bas)[1] === 'ensemble') dits.push('Un vrai ensemble assorti, comme Cher.');
    else if (coul.length === 1 && noms.length > 1) dits.push(`${le(coul[0], 1)} ressort avec ${le(noms.filter(x => x !== coul[0])[0])}.`);
    else if (coul.length === 1) dits.push(`Total look ${coul[0]}.`);
    else if (!coul.length) dits.push('Des tons neutres, toujours justes.');
    else dits.push(`${coul.slice(0, 2).join(' et ').replace(/^./, c => c.toUpperCase())} : des couleurs qui vont ensemble.`);
    if (ctx.meteo) {
      const { t, pluie } = ctx.meteo, corps = v.filter(x => ['haut', 'bas', 'robe', 'veste'].includes(x.cat)), max = Math.max(...corps.map(x => x.chaud));
      if (t < 15 && !p.veste && max < 2) { dits.push(`${t}° dehors : ajoute une veste.`); alerte = Math.max(alerte, 1); }
      else if (t >= 25 && (p.veste || max === 2)) { dits.push(`${t}° dehors : ça risque d'être trop chaud.`); alerte = Math.max(alerte, 1); }
      else if (pluie && p.chaussures && !p.chaussures.pluie) { dits.push('Il pleut : attention aux chaussures.'); alerte = Math.max(alerte, 1); }
      else dits.push(pluie ? 'Prête pour la pluie.' : `Bien pour ${t}°.`);
    }
    if (ctx.occ) {
      const base = v.filter(x => ['haut', 'bas', 'robe', 'chaussures'].includes(x.cat)), hors = base.filter(x => x.styles.length && Math.max(...x.styles.map(s => OCCASIONS[ctx.occ].s[s])) < 0);
      if (hors.length) { dits.push(`Pas vraiment l'occasion : ${hors[0].nom}.`); alerte = Math.max(alerte, 1); } else dits.push(`Dans le ton : ${OCCASIONS[ctx.occ].nom.toLowerCase()}.`);
    }
    return { titre: alerte === 2 ? 'As if!' : alerte ? 'Presque' : moy >= 1.4 ? 'Totally!' : 'Ça marche', ok: !alerte, dits };
  }
  return { famille, neutre, paire, noter, composer, juger };
})();

/* Météo : Open-Meteo, gratuit et sans compte. Seule la position de la ville est envoyée. */
const Meteo = (() => {
  const CIEL = c => c === 0 ? 'ciel clair' : c <= 2 ? 'quelques nuages' : c === 3 ? 'couvert' : c <= 48 ? 'brouillard' : c <= 67 || (c >= 80 && c <= 82) ? 'pluie' : c <= 77 || c === 85 || c === 86 ? 'neige' : 'orage';
  const json = async u => { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); } };
  return {
    async chercher(q) { const d = await json('https://geocoding-api.open-meteo.com/v1/search?count=6&language=fr&name=' + encodeURIComponent(q)); return (d.results || []).map(r => ({ nom: r.name, pays: [r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude })); },
    async lire(v) {
      const d = await json(`https://api.open-meteo.com/v1/forecast?latitude=${v.lat}&longitude=${v.lon}&current=apparent_temperature,weather_code,precipitation&hourly=precipitation_probability&forecast_hours=6&timezone=auto`), c = d.current;
      return { t: Math.round(c.apparent_temperature), pluie: c.precipitation > 0 || Math.max(0, ...(d.hourly?.precipitation_probability || [])) >= 60, ciel: CIEL(c.weather_code), quand: Date.now(), ville: v.nom };
    }
  };
})();
