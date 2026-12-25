// Vêtements d'exemple, dessinés en SVG. Ils disparaissent via Réglages > Retirer les exemples.
(() => {
  const plaid = (id, base, a, b) => `<pattern id="${id}" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="44" height="44" fill="${base}"/><path d="M0 11H44M11 0V44" stroke="${a}" stroke-width="9" opacity=".55"/><path d="M0 32H44M32 0V44" stroke="${b}" stroke-width="3"/></pattern>`;
  const svg = (w, h, body, defs = '') => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`);
  const dark = 'rgba(30,5,12,.28)', light = 'rgba(255,255,255,.28)';

  const blazer = (fill, defs, btn) => svg(300, 280, `
    <path d="M104 22L150 44L196 22L240 46L276 200L236 212L214 122L222 268H78L86 122L64 212L24 200L60 46Z" fill="${fill}"/>
    <path d="M104 22L150 150L196 22L150 44Z" fill="#fff"/>
    <path d="M104 22L84 74L108 82L100 96L150 168V150ZM196 22L216 74L192 82L200 96L150 168V150Z" fill="${fill}"/>
    <path d="M104 22L84 74L108 82L100 96L150 168V268M196 22L216 74L192 82L200 96L150 168M86 122L80 80M214 122L220 80M96 210H130M170 210H204" fill="none" stroke="${dark}" stroke-width="2.5"/>
    <circle cx="158" cy="188" r="5" fill="${btn}"/><circle cx="158" cy="222" r="5" fill="${btn}"/>`, defs);
  const tee = (c, extra = '') => svg(300, 280, `
    <path d="M106 26Q150 66 194 26L248 52L276 122L232 140L216 112L220 262H80L84 112L68 140L24 122L52 52Z" fill="${c}"/>
    <path d="M106 26Q150 66 194 26M100 30Q150 80 200 30" fill="none" stroke="${dark}" stroke-width="2.5"/>
    <path d="M84 112L82 82M216 112L218 82" stroke="${dark}" stroke-width="2.5"/>${extra}`);
  const pull = c => svg(300, 280, `
    <path d="M108 26Q150 44 192 26L238 48L280 214L240 226L214 126L218 262H82L86 126L60 226L20 214L62 48Z" fill="${c}"/>
    <path d="M108 26Q150 60 192 26L186 14Q150 34 114 14Z" fill="${c}"/><path d="M108 26Q150 60 192 26" stroke="${dark}" fill="none" stroke-width="3"/>
    <path d="M82 244H218M22 206L62 218M278 206L238 218M86 126L82 90M214 126L218 90" stroke="${dark}" stroke-width="3"/>
    <path d="M112 70V240M131 74V240M150 76V240M169 74V240M188 70V240" stroke="${light}" stroke-width="5" stroke-dasharray="9 5"/>`);
  const corset = c => svg(300, 270, `
    <path d="M98 92L106 18M202 92L194 18" stroke="${c}" stroke-width="7"/>
    <path d="M88 96Q116 62 150 98Q184 62 212 96L212 140Q200 184 218 238L150 258L82 238Q100 184 88 140Z" fill="${c}"/>
    <path d="M150 98V258M118 84Q128 160 112 246M182 84Q172 160 188 246" stroke="${dark}" fill="none" stroke-width="2.5"/>
    <path d="M100 100Q116 82 132 94" stroke="${light}" fill="none" stroke-width="5" stroke-linecap="round"/>`);
  const jupe = (fill, defs) => svg(300, 230, `
    <path d="M98 14H202L252 214H48Z" fill="${fill}"/><path d="M98 14H202L207 36H93Z" fill="${dark}"/>
    <path d="M112 36L82 214M131 36L116 214M150 36V214M169 36L184 214M188 36L218 214" stroke="${dark}" stroke-width="3"/>`, defs);
  const satin = c => svg(300, 360, `
    <path d="M106 14H194Q234 150 242 344Q150 356 58 344Q66 150 106 14Z" fill="${c}"/><path d="M106 14H194L198 28H102Z" fill="${dark}"/>
    <path d="M126 50Q96 190 100 340M176 50Q204 190 196 340" stroke="${light}" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M150 60Q140 200 148 346" stroke="${dark}" stroke-width="4" fill="none"/>`);
  const pantalon = (c, st) => svg(300, 400, `
    <path d="M96 14H204L228 386H164L150 132L136 386H72Z" fill="${c}"/><path d="M96 14H204L206 36H94Z" fill="${dark}"/>
    <path d="M150 36V132M100 44Q104 74 128 76M200 44Q196 74 172 76M108 90L98 380M192 90L202 380" stroke="${st}" stroke-width="2.5" fill="none"/>`);
  const paire = (h, shoe) => svg(300, h, `<g transform="translate(34 0) scale(.88)" opacity=".82">${shoe}</g><g transform="translate(-6 16) scale(.92)">${shoe}</g>`);
  const escarpin = c => paire(175, `<path d="M36 30Q50 20 62 34Q104 104 188 100Q256 104 268 138V148H178Q116 144 78 92L62 148H50Z" fill="${c}"/><path d="M62 34Q104 104 188 100" stroke="${light}" stroke-width="4" fill="none"/>`);
  const babies = c => paire(165, `<path d="M42 52Q56 42 72 54Q84 86 128 84Q176 74 226 90Q262 102 264 132H40Z" fill="${c}"/><path d="M36 130H268V144H98V154H36Z" fill="#2a1015"/><path d="M76 60Q112 34 146 80" stroke="${c}" stroke-width="11" fill="none"/><circle cx="142" cy="72" r="6" fill="#e8c25a"/><path d="M196 92Q240 96 250 116" stroke="${light}" stroke-width="6" fill="none" stroke-linecap="round"/>`);
  const basket = c => paire(170, `<path d="M44 40Q74 54 104 34L168 84Q248 88 262 124H40Z" fill="${c}"/><path d="M36 122H268Q272 148 254 148H46Q32 146 36 122Z" fill="#fff" stroke="#d9c5c9" stroke-width="2"/><path d="M118 60L134 48M134 72L150 60M150 84L166 72" stroke="#7c1830" stroke-width="5" stroke-linecap="round"/><path d="M48 66Q86 100 122 118" stroke="#7c1830" stroke-width="9" fill="none"/>`);
  const sac = (c, m) => svg(300, 260, `
    <path d="M70 122Q84 14 150 14Q216 14 230 122" stroke="${c}" stroke-width="11" fill="none"/>
    <path d="M50 112H250L264 226Q264 246 244 246H56Q36 246 36 226Z" fill="${c}"/>
    <path d="M50 112H250L256 164Q150 206 44 164Z" fill="${dark}"/><rect x="134" y="166" width="32" height="28" rx="6" fill="${m}"/><rect x="143" y="175" width="14" height="10" rx="2" fill="${c}"/>`);
  const robe = c => svg(300, 440, `
    <path d="M104 84L112 14M196 84L188 14" stroke="${c}" stroke-width="6"/>
    <path d="M98 88Q124 56 150 92Q176 56 202 88L204 140Q194 172 206 208Q238 320 244 424Q150 438 56 424Q62 320 94 208Q106 172 96 140Z" fill="${c}"/>
    <path d="M122 220Q92 320 98 420M184 220Q212 320 200 422" stroke="${light}" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M98 176Q150 192 202 176M150 200Q142 320 150 430" stroke="${dark}" stroke-width="3" fill="none"/>`);

  const jaune = plaid('j', '#f3c531', '#fff3c0', '#2b2320'), rouge = plaid('r', '#7c1830', '#a83a52', '#f0d9a8');
  const it = (id, cat, nom, occ, img, color, motif = '') => ({ id: 'ex-' + id, cat, nom, occ, img, color, motif, exemple: true });
  window.EXEMPLES = [
    it('h1', 'haut', 'Blazer Cher', 'sortie', blazer('url(#j)', jaune, '#2b2320'), [46, .88, .57], 'jaune'),
    it('h2', 'haut', 'Corset bordeaux', 'soiree', corset('#7c1830'), [346, .67, .29]),
    it('h3', 'haut', 'T-shirt blanc', 'jour', tee('#fffdfb'), [30, .1, .98]),
    it('h4', 'haut', 'Pull rose', 'jour', pull('#e79aac'), [346, .62, .75]),
    it('h5', 'haut', 'Blazer carreaux', 'sortie', blazer('url(#r)', rouge, '#f0d9a8'), [346, .67, .29], 'rouge'),
    it('b1', 'bas', 'Jupe Cher', 'sortie', jupe('url(#j)', jaune), [46, .88, .57], 'jaune'),
    it('b2', 'bas', 'Jean brut', 'jour', pantalon('#34507a', '#d9a55a'), [216, .4, .34]),
    it('b3', 'bas', 'Jupe satin', 'soiree', satin('#6b1228'), [345, .71, .25]),
    it('b4', 'bas', 'Pantalon noir', 'soiree', pantalon('#221a1d', '#5d4c52'), [337, .13, .12]),
    it('b5', 'bas', 'Jupe carreaux', 'sortie', jupe('url(#r)', rouge), [346, .67, .29], 'rouge'),
    it('r1', 'robe', 'Robe bordeaux', 'soiree', robe('#7c1830'), [346, .67, .29]),
    it('r2', 'robe', 'Robe noire', 'soiree', robe('#221a1d'), [337, .13, .12]),
    it('c1', 'chaussures', 'Babies noires', 'sortie', babies('#2b2024'), [338, .15, .15]),
    it('c2', 'chaussures', 'Escarpins bordeaux', 'soiree', escarpin('#7c1830'), [346, .67, .29]),
    it('c3', 'chaussures', 'Baskets blanches', 'jour', basket('#f6eeee'), [0, .1, .95]),
    it('s1', 'sac', 'Sac bordeaux', 'soiree', sac('#7c1830', '#e8c25a'), [346, .67, .29]),
    it('s2', 'sac', 'Sac noir', 'jour', sac('#2b2024', '#e8c25a'), [338, .15, .15]),
    it('s3', 'sac', 'Sac jaune', 'sortie', sac('#eebf35', '#fff3c0'), [45, .84, .57])
  ];
})();
