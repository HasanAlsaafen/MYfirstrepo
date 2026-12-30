// Raise V whenever vendor/, fonts/ or icons/ change.
const V = 'shareet-2';
const FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "vendor/mediabunny.min.mjs",
  "vendor/lamejs.js",
  "fonts/fonts.css",
  "fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2",
  "fonts/ibm-plex-sans-arabic-arabic-500-normal.woff2",
  "fonts/ibm-plex-sans-arabic-arabic-600-normal.woff2",
  "fonts/ibm-plex-sans-arabic-latin-400-normal.woff2",
  "fonts/ibm-plex-sans-arabic-latin-500-normal.woff2",
  "fonts/ibm-plex-sans-arabic-latin-600-normal.woff2",
  "fonts/lalezar-arabic-400-normal.woff2",
  "fonts/lalezar-latin-400-normal.woff2",
  "icons/180.png",
  "icons/192.png",
  "icons/512.png"
];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const fixed = /\/(vendor|fonts|icons)\//.test(u.pathname);
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    if (fixed && hit) return hit;
    try {
      const r = await fetch(e.request);
      if (r.ok) c.put(e.request, r.clone());
      return r;
    } catch { return hit || c.match('index.html'); }
  }));
});
