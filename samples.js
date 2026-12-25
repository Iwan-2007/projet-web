// Vêtements d'exemple, dessinés en SVG. Ils disparaissent via Réglages > Retirer les exemples.
(() => {
  const plaid = (id, base, a, b) => `<pattern id="${id}" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="44" height="44" fill="${base}"/><path d="M0 11H44M11 0V44" stroke="${a}" stroke-width="9" opacity=".55"/><path d="M0 32H44M32 0V44" stroke="${b}" stroke-width="3"/></pattern>`;
  const svg = (w, h, body, defs = '') => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}"><defs>${defs}<filter id="v" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="9" result="b"/><feDiffuseLighting in="b" surfaceScale="9" diffuseConstant="1.12" lighting-color="#fff" result="l"><feDistantLight azimuth="235" elevation="62"/></feDiffuseLighting><feComposite in="SourceGraphic" in2="l" operator="arithmetic" k1=".78" k2=".24" result="c"/><feComposite in="c" in2="SourceAlpha" operator="in"/></filter></defs><g filter="url(#v)">${body}</g></svg>`);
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

  const manteau = c => svg(300, 330, `
    <path d="M108 20L150 40L192 20L240 44L276 236L238 244L216 128L232 318H68L84 128L62 244L24 236L60 44Z" fill="${c}"/>
    <path d="M108 20L88 84L112 90L104 104L150 170L196 104L188 90L212 84L192 20L150 40Z" fill="${c}" stroke="${dark}" stroke-width="2.5"/>
    <path d="M150 170V318M76 196H224M76 212H224M94 240H124M176 240H206" stroke="${dark}" stroke-width="3" fill="none"/>
    <rect x="138" y="191" width="26" height="26" rx="3" fill="none" stroke="#c9a15a" stroke-width="4"/><circle cx="128" cy="150" r="5" fill="${dark}"/><circle cx="172" cy="150" r="5" fill="${dark}"/>`);
  const botte = c => svg(300, 250, `<g transform="translate(66 0) scale(.86)" opacity=".85"><path id="p" d="M60 14H140V140Q200 150 232 182Q242 200 236 212H128L120 194L104 194V222H64V170Q54 120 60 14Z" fill="${c}"/></g><g transform="translate(-14 22) scale(.96)"><path d="M60 14H140V140Q200 150 232 182Q242 200 236 212H128L120 194L104 194V222H64V170Q54 120 60 14Z" fill="${c}"/><path d="M132 30V136" stroke="#c9a15a" stroke-width="4"/></g>`);
  const perles = () => svg(260, 220, Array.from({ length: 25 }, (_, i) => { const t = Math.PI * (i / 24), x = 130 - 96 * Math.cos(t), y = 24 + 160 * Math.sin(t); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(6 + 3.6 * Math.sin(t)).toFixed(1)}" fill="#fbf3e4" stroke="#d8c6a4"/>`; }).join(''));
  const lunettes = c => svg(300, 130, `<path d="M22 40Q76 18 134 42Q136 104 88 108Q34 108 22 40ZM166 42Q224 18 278 40Q266 108 212 108Q164 104 166 42Z" fill="#43202a" stroke="${c}" stroke-width="10"/><path d="M134 50Q150 38 166 50" stroke="${c}" stroke-width="9" fill="none"/><path d="M48 48Q72 40 92 44M190 48Q214 40 236 44" stroke="rgba(255,255,255,.4)" stroke-width="6" stroke-linecap="round" fill="none"/>`);
  const beret = c => svg(300, 180, `<path d="M36 112Q18 40 146 30Q288 26 270 108Q250 146 152 146Q60 148 36 112Z" fill="${c}"/><path d="M62 130Q150 156 246 128L240 152Q150 172 70 152Z" fill="${dark}"/><path d="M148 32L154 12" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`);

  const jaune = plaid('j', '#e9bd3b', '#fbf0c8', '#2b2320'), rouge = plaid('r', '#7c1830', '#a83a52', '#f0d9a8');
  const J = [46, .8, .57], B = [346, .67, .29], N = [337, .13, .13];
  const it = (id, cat, nom, styles, chaud, img, color, plus = {}) => ({ id: 'ex-' + id, cat, nom, styles, chaud, img, color, color2: null, motif: false, exemple: true, ...plus });
  window.EXEMPLES = [
    it('h1', 'haut', 'Blazer Cher', ['preppy', 'chic'], 1, blazer('url(#j)', jaune, '#2b2320'), J, { motif: true }),
    it('h2', 'haut', 'Corset bordeaux', ['soiree'], 0, corset('#7c1830'), B),
    it('h3', 'haut', 'T-shirt blanc', ['casual', 'sport'], 0, tee('#fdfaf5'), [38, .1, .97]),
    it('h4', 'haut', 'Pull rose', ['casual', 'preppy'], 2, pull('#dfa0ac'), [349, .5, .75]),
    it('b1', 'bas', 'Jupe Cher', ['preppy', 'chic'], 1, jupe('url(#j)', jaune), J, { motif: true }),
    it('b2', 'bas', 'Jean brut', ['casual'], 1, pantalon('#34507a', '#d9a55a'), [216, .4, .34]),
    it('b3', 'bas', 'Jupe satin', ['soiree', 'chic'], 0, satin('#6b1228'), [345, .71, .25]),
    it('b4', 'bas', 'Pantalon noir', ['chic', 'soiree'], 1, pantalon('#2a2024', '#5d4c52'), N),
    it('r1', 'robe', 'Robe bordeaux', ['soiree', 'chic'], 0, robe('#7c1830'), B),
    it('r2', 'robe', 'Robe noire', ['soiree', 'chic'], 0, robe('#2a2024'), N),
    it('c1', 'chaussures', 'Babies noires', ['preppy', 'chic'], 1, babies('#2b2024'), N),
    it('c2', 'chaussures', 'Escarpins bordeaux', ['soiree', 'chic'], 0, escarpin('#7c1830'), B),
    it('c3', 'chaussures', 'Baskets blanches', ['casual', 'sport'], 1, basket('#f6f0ea'), [30, .1, .95]),
    it('c4', 'chaussures', 'Bottes noires', ['casual', 'chic'], 2, botte('#2b2024'), N, { pluie: true }),
    it('v1', 'veste', 'Trench camel', ['chic', 'casual', 'preppy'], 1, manteau('#c39a68'), [33, .43, .59], { pluie: true }),
    it('v2', 'veste', 'Manteau bordeaux', ['chic', 'soiree', 'preppy'], 2, manteau('#6b1228'), [345, .71, .25]),
    it('s1', 'sac', 'Sac bordeaux', ['soiree', 'chic', 'preppy'], 1, sac('#7c1830', '#d9b26a'), B),
    it('s2', 'sac', 'Sac noir', ['casual', 'chic'], 1, sac('#2b2024', '#d9b26a'), N),
    it('a1', 'accessoire', 'Collier de perles', ['chic', 'soiree', 'preppy'], 1, perles(), [40, .3, .94]),
    it('a2', 'accessoire', 'Lunettes noires', ['casual', 'chic'], 0, lunettes('#2b2024'), N),
    it('a3', 'accessoire', 'Béret noir', ['preppy', 'casual'], 2, beret('#2b2024'), N)
  ];
})();
