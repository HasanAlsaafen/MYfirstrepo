// V holds the big files that rarely change. Raise it whenever vendor/, fonts/, icons/ or quran.json change.
const V = 'raff-11';
const FILES = [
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
// The app itself. SUM is the digest of these files together; tools/stamp.py writes it, so run that before every commit.
const SHELL = ['index.html', 'app.js', 'texts.js', 'manifest.webmanifest'], SUM = 'aa0168d451c0', S = 'raff-s-' + SUM;
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(V); await Promise.all(FILES.map(async f => { if (!await c.match(f)) await c.add(f); }));
  const r = await Promise.all(SHELL.map(f => fetch(f, { cache: 'reload' }))), b = await Promise.all(r.map(x => { if (!x.ok) throw Error(x.status); return x.clone().arrayBuffer(); }));
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', await new Blob(b).arrayBuffer())), sum = [...d].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 12);
  if (sum !== SUM) throw Error('The files are from another version'); // never a mix of two versions; the browser tries again later
  const s = await caches.open(S); await Promise.all(SHELL.map((f, i) => s.put(f, r[i]))); await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('raff-') && ![V, S, 'raff-ocr'].includes(x)).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// Everything saved on the phone is answered from the phone: opening the app never waits for the network. New versions arrive whole, in the background.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), base = new URL('./', location).pathname;
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const f = u.pathname.slice(base.length), app = e.request.mode === 'navigate' && (!f || f === 'index.html') ? 'index.html' : SHELL.includes(f) ? f : '', name = app ? S : /^vendor\/(ocr|mt)\//.test(f) ? 'raff-ocr' : V;
  e.respondWith((async () => {
    const c = await caches.open(name).catch(() => null), hit = c && await c.match(app || e.request, { ignoreSearch: true }).catch(() => null); if (hit) return hit;
    const r = await fetch(e.request); if (r.ok && c && (app || /^(vendor|fonts|icons)\/|^quran\.json$/.test(f))) { const k = r.clone(); e.waitUntil(c.put(app || e.request, k).catch(() => {})); } return r;
  })());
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
