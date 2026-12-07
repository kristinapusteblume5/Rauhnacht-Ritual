/* Offline-Speicher: Die App funktioniert auch ohne Netz, wenn sie einmal geöffnet wurde. */
const CACHE = 'rauhnaechte-v3';
const FILES = ["./", "index.html", "styles.css", "app.js", "content.js", "manifest.webmanifest", "img/danke.jpg", "img/favicon-32.png", "img/herz.jpg", "img/huette.jpg", "img/icon-180.png", "img/icon-192.png", "img/icon-512.png", "img/kerzen.jpg", "img/klangschale.jpg", "img/kraeuterschale.jpg", "img/notizbuch.jpg", "img/raeucherbuendel.jpg", "img/raeucherschale.jpg", "img/schneeflocke.jpg", "img/schreiben.jpg", "img/spiegel.jpg", "img/tasse.jpg", "img/winterwald.jpg", "img/wunschzettel.jpg", "fonts/italiana-400.woff2", "fonts/jost-300.woff2", "fonts/jost-400.woff2", "fonts/jost-500.woff2", "fonts/jost-600.woff2"];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin === location.origin) {
    // Netz zuerst, damit neue Texte sofort ankommen; ohne Netz aus dem Speicher
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
  }
});
