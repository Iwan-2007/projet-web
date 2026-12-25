// Copie complète sur l'appareil : ouverture immédiate, même sans Internet.
// À chaque mise à jour de l'appli, changer VERSION. Le détourage (20 Mo) a son propre cache.
const VERSION = 'dressing-v3', IA = 'dressing-ia-1';
const FILES = ['./', 'index.html', 'style.css', 'data.js', 'style-moteur.js', 'samples.js', 'app.js', 'photo.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'lancement-p.png', 'lancement-l.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('dressing') && k !== VERSION && k !== IA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const ia = u.pathname.includes('/vendor/');
  e.respondWith(caches.open(ia ? IA : VERSION).then(async c => {
    const la = await c.match(e.request, { ignoreSearch: true }); if (la) return la;
    const r = await fetch(e.request); if (ia && r.status === 200) await c.put(e.request, r.clone()); return r;
  }));
});
