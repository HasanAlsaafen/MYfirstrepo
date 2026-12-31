// Raise V whenever vendor/, fonts/, icons/ or quran.json change.
const V = 'raff-10';
const FILES = [
  "./",
  "index.html",
  "app.js",
  "texts.js",
  "manifest.webmanifest",
  "quran.json",
  "vendor/enar.json",
  "vendor/french.js",
  "vendor/tajwid.js",
  "vendor/tajwid-notes.json",
  "vendor/jszip.min.js",
  "vendor/pdf.min.js",
  "vendor/pdf.worker.min.js",
  "fonts/alexandria-arabic-400-normal.woff2",
  "fonts/alexandria-arabic-500-normal.woff2",
  "fonts/alexandria-arabic-700-normal.woff2",
  "fonts/alexandria-latin-400-normal.woff2",
  "fonts/alexandria-latin-500-normal.woff2",
  "fonts/alexandria-latin-700-normal.woff2",
  "fonts/amiri-quran-arabic-400-normal.woff2",
  "fonts/fonts.css",
  "fonts/literata-latin-400-normal.woff2",
  "fonts/literata-latin-600-normal.woff2",
  "fonts/noto-naskh-arabic-arabic-400-normal.woff2",
  "fonts/noto-naskh-arabic-arabic-600-normal.woff2",
  "icons/180.png",
  "icons/192.png",
  "icons/512.png"
];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('raff-') && x !== V && x !== 'raff-ocr').map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const fixed = /\/(vendor|fonts|icons)\/|quran\.json$/.test(u.pathname);
  const net = () => fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(/\/vendor\/(ocr|mt)\//.test(u.pathname) ? 'raff-ocr' : V).then(c => c.put(e.request, k)); } return r; });
  e.respondWith(caches.open(/\/vendor\/(ocr|mt)\//.test(u.pathname) ? 'raff-ocr' : V).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    if (fixed && hit) return hit;
    return net().catch(() => hit || c.match('index.html'));
  }));
});
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(m.title || 'حان وقت القراءة', { body: m.body || '', icon: 'icons/192.png', badge: 'icons/192.png', lang: 'ar', dir: 'rtl', tag: 'raff' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(w => w[0] ? w[0].focus() : self.clients.openWindow('./')));
});
