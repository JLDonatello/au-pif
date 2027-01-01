// Au pif : garde l'appli en cache pour qu'elle s'ouvre sans réseau.
// La page elle-même est redemandée au réseau à chaque ouverture (dernière version),
// avec repli sur le cache au bout de 3 secondes ou hors ligne.
// Les autres fichiers sortent du cache et sont rafraîchis en arrière-plan.
const CACHE = 'au-pif-v2';
const FICHIERS = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'mqtt.min.js'];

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

function garder(cache, requete, rep) {
  if (rep && (rep.ok || rep.type === 'opaque')) cache.put(requete, rep.clone());
  return rep;
}

self.addEventListener('fetch', e => {
  const requete = e.request;
  if (requete.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const enCache = await cache.match(requete, { ignoreSearch: requete.mode === 'navigate' });
    if (requete.mode === 'navigate') { // la page : réseau d'abord
      const reseau = fetch(requete, { cache: 'no-cache' }).then(rep => garder(cache, requete, rep));
      if (!enCache) return reseau;
      const attente = new Promise(ok => setTimeout(() => ok(enCache), 3000));
      return Promise.race([reseau.catch(() => enCache), attente]);
    }
    const reseau = fetch(requete).then(rep => garder(cache, requete, rep));
    if (enCache) { reseau.catch(() => {}); return enCache; }
    return reseau;
  }));
});
