const CACHE = 'ipl-courtside-ad05f72f13e9';
const FILES = ["assets/big-shoulders-display-vietnamese-wght-normal-B-JM5mJH.woff2","assets/big-shoulders-display-latin-ext-wght-normal-EP2r9iG4.woff2","assets/big-shoulders-display-latin-wght-normal-Bn_gnr7w.woff2","assets/jost-cyrillic-wght-normal-CjwCQKo9.woff2","assets/jost-latin-wght-normal-ObQm3Zd1.woff2","assets/jost-latin-ext-wght-normal-BDUtSsKd.woff2","assets/asc-DtOh0JHJ.jpg","assets/aas-CWavZOyW.jpg","assets/blacksteel-BeOcTTJy.jpg","assets/belio-CuAuclKt.jpg","assets/exodia-f-MW95ZU.jpg","assets/dewa-B-fCyfEX.jpg","assets/onic-CABDTJTV.jpg","assets/rosiade-t_u6zkHv.jpg","assets/aubry-DVagChU8.jpg","assets/belio-small-CzW2YzWA.jpg","assets/yasika-BqphajO2.jpg","assets/index-CxOElSXv.css","assets/index-CsOdkXcz.js","icon-180.png","icon-192.png","icon-512.png","manifest.webmanifest","./"];
// Hosts often send "Vary: Origin", which would otherwise hide cached scripts and fonts.
const LOOSE = { ignoreVary: true };
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((k) => k.startsWith('ipl-courtside-') && k !== CACHE)
        .map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    // Newest page when online, cached page when not.
    e.respondWith(fetch(e.request).catch(() => caches.match('./', LOOSE)));
    return;
  }
  e.respondWith(caches.match(e.request, LOOSE).then((hit) => hit || fetch(e.request)));
});
