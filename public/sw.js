// Keeps the page itself on the phone, so it opens at once even while the server is waking up.
// Change this name with every release, so phones pick the new page up.
const CACHE = 'shell-v10';
const SHELL = [
  '/', '/manifest.webmanifest', '/tape-192.png',
  '/fonts/lalezar-arabic-400-normal.woff2', '/fonts/lalezar-latin-400-normal.woff2',
  '/fonts/readex-pro-arabic-wght-normal.woff2', '/fonts/readex-pro-latin-wght-normal.woff2',
];
const ours = (reply) => reply.ok && reply.headers.get('X-App') === 'video-downloader';

async function refresh(path) {
  const reply = await fetch(path, { cache: 'no-cache' });
  if (ours(reply)) await (await caches.open(CACHE)).put(path, reply.clone());
  return reply;
}

self.addEventListener('install', (event) => {
  event.waitUntil(Promise.all(SHELL.map(refresh)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin || !SHELL.includes(url.pathname)) return;
  // Saved copy now, newer copy for the next visit. The query (from the share sheet) is read by the page.
  const fresh = refresh(url.pathname);
  event.waitUntil(fresh.catch(() => {}));
  event.respondWith(caches.match(url.pathname).then((saved) => saved || fresh));
});
