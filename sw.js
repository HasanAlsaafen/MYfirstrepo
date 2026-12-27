// Raise V whenever fonts/ or icons/ change.
const V = 'durba-3';
// Python runtime: about 13 MB, cached on first use and kept across V bumps.
const PY = 'py-0.26.4';
const FILES = [
  "./",
  "index.html",
  "app.js",
  "content.js",
  "content-en.js",
  "pyworker.js",
  "manifest.webmanifest",
  "fonts/fonts.css",
  "fonts/mono-400.woff2",
  "fonts/mono-600.woff2",
  "fonts/sans-arabic-400.woff2",
  "fonts/sans-arabic-500.woff2",
  "fonts/sans-arabic-600.woff2",
  "fonts/sans-arabic-700.woff2",
  "fonts/sans-latin-400.woff2",
  "fonts/sans-latin-500.woff2",
  "fonts/sans-latin-600.woff2",
  "fonts/sans-latin-700.woff2",
  "icons/180.png",
  "icons/192.png",
  "icons/512.png",
  "icons/mask.png"
];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => /^(durba|py)-/.test(x) && x !== V && x !== PY).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.startsWith('/py/')) return e.respondWith(caches.open(PY).then(async c => await c.match(e.request) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()).catch(() => {}); return r; })));
  const fixed = /\/(fonts|icons)\//.test(u.pathname);
  const net = () => fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(V).then(c => c.put(e.request, k)); } return r; });
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    if (fixed && hit) return hit;
    return net().catch(() => hit || c.match('index.html'));
  }));
});
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(m.title || 'حان وقت التدريب', { body: m.body || '', icon: 'icons/192.png', badge: 'icons/192.png', lang: m.lang || 'ar', dir: m.lang === 'en' ? 'ltr' : 'rtl', tag: 'durba' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(w => w[0] ? w[0].focus() : self.clients.openWindow('./')));
});
