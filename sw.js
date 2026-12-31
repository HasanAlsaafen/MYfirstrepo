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
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    // Opening never waits more than three seconds for a slow network: the phone's own copy opens, and the new one is kept for next time.
    if (hit && e.request.mode === 'navigate') {
      e.waitUntil(net.catch(() => {}));
      const slow = new Promise(ok => setTimeout(ok, 3000, hit));
      return Promise.race([net, slow]).catch(() => hit);
    }
    try { return await net; } catch { return hit || c.match('index.html'); }
  }));
});
