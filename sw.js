// Raise V whenever vendor/, fonts/, icons/ or quran.json change.
const V = 'raff-11';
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
// The server says only which kind of reminder is due. The app has left the wording for each kind and day in a cache.
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
self.addEventListener('push', e => e.waitUntil((async () => {
  let m = {}, s = null; try { m = e.data.json(); } catch {}
  try { s = m.k && await (await (await caches.open('day-raff')).match('/__day'))?.json(); } catch {}
  const d = s?.d?.[today()], x = d?.[m.k];
  if (d && s.badge) try { await self.navigator.setAppBadge?.(d.n); } catch {}
  const n = { at: Date.now(), t: x?.t || m.title || 'خطة اليوم', b: x?.b || m.body || '', go: x?.go || m.go || '' };
  try { await (await caches.open('day-raff')).put('/__n/' + n.at, new Response(JSON.stringify(n))); } catch {} // kept for the bell inside the app
  (await self.clients.matchAll({ type: 'window' })).forEach(w => w.postMessage({}));
  await self.registration.showNotification(n.t, { body: n.b, icon: 'icons/192.png', badge: 'icons/192.png', lang: 'ar', dir: 'rtl', tag: 'raff', renotify: true, data: { go: n.go, at: n.at } });
})()));
self.addEventListener('notificationclick', e => {
  e.notification.close(); const { go = '', at } = e.notification.data || {};
  const read = async () => { try { const c = await caches.open('day-raff'), k = '/__n/' + at, n = await (await c.match(k))?.json(); if (n) await c.put(k, new Response(JSON.stringify({ ...n, read: 1 }))); } catch {} };
  e.waitUntil(read().then(() => self.clients.matchAll({ type: 'window', includeUncontrolled: true })).then(async w => { if (!w[0]) return self.clients.openWindow('./?go=' + go); await w[0].focus().catch(() => {}); w[0].postMessage({ go }); }));
});
