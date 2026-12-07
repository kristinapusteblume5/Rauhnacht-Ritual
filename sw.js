/* Offline-Speicher. Immer zuerst das Netz, damit Änderungen sofort ankommen.
   Nur ohne Netz kommt die App aus dem Speicher. */
const CACHE = 'rauhnaechte-v22';
const FILES = ["index.html", "styles.css", "app.js", "content.js", "manifest.webmanifest", "img/danke.jpg", "img/favicon-32.png", "img/herz.jpg", "img/huette.jpg", "img/icon-180.png", "img/icon-192.png", "img/icon-512.png", "img/kerzen.jpg", "img/klangschale.jpg", "img/kraeuterschale.jpg", "img/notizbuch.jpg", "img/raeucherbuendel.jpg", "img/raeucherschale.jpg", "img/schneeflocke.jpg", "img/schreiben.jpg", "img/spiegel.jpg", "img/tasse.jpg", "img/winterwald.jpg", "img/wunschzettel.jpg", "fonts/italiana-400.woff2", "fonts/jost-300.woff2", "fonts/jost-400.woff2", "fonts/jost-500.woff2", "fonts/jost-600.woff2", "fonts/marcellus-400.woff2", "fonts/urbanist-400.woff2"];
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).catch(() => {}));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    const hadOld = keys.some((k) => k !== CACHE);
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
    // Eine ältere Fassung war im Speicher: offene Fenster einmal neu laden
    if (hadOld) (await self.clients.matchAll({ type: 'window' })).forEach((c) => c.navigate(c.url).catch(() => {}));
  })());
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    try {
      const r = await fetch(e.request);
      if (r && r.ok && r.type === 'basic') { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return r;
    } catch (err) {
      return (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error());
    }
  })());
});
