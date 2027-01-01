// Au pif : garde l'appli en cache pour qu'elle s'ouvre sans réseau.
// À chaque ouverture avec du réseau, la dernière version est récupérée en arrière-plan
// et s'affiche au lancement suivant.
const CACHE = 'au-pif-v1';
const FICHIERS = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(cles => Promise.all(cles.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const enCache = await cache.match(e.request);
    const reseau = fetch(e.request).then(rep => {
      if (rep && (rep.ok || rep.type === 'opaque')) cache.put(e.request, rep.clone());
      return rep;
    });
    if (enCache) { reseau.catch(() => {}); return enCache; }
    return reseau;
  }));
});
