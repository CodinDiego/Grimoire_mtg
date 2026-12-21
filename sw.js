// Service worker minimal : met en cache les fichiers du site pour l'ouvrir hors ligne
// (les decks étant stockés localement, ils restent consultables).
// Stratégie « réseau d'abord » pour recevoir les mises à jour, cache en secours.
// Les requêtes vers Scryfall ne sont pas interceptées.
const CACHE = 'grimoire-v3';
const SHELL = [
  './', './index.html', './manifest.webmanifest', './css/styles.css',
  './js/app.js', './js/api.js', './js/logic.js', './js/store.js', './js/ui.js', './js/components.js',
  './js/glossary.js', './js/importer.js', './js/config.js', './js/local.js', './js/local-search.js',
  './js/views/home.js', './js/views/search.js', './js/views/card.js', './js/views/decks.js',
  './js/views/deck.js', './js/views/sets.js', './js/views/rules.js', './js/views/cr.js',
  './icons/icon.svg', './icons/icon-192.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'))),
  );
});
