const PREFIX = 'lsong-arcade-bird-';
const CACHE = PREFIX + '4';
const ENTRY = './index.html';
const FILES = [ENTRY, './style.css?v=2', './game.js?v=2', './engine.js',
  './manifest.webmanifest?art=cba81df7605f', './icons/icon.svg?art=8be28225dc6b', './icons/icon-180.png?art=ee17b3430319', './icons/icon-192.png?art=81ffb1ee8ef6', './icons/icon-512.png?art=c1d06abd48ef', './icons/icon-maskable-512.png?art=95dd5f374f15'];
const scope = new URL(self.registration.scope);
const allowed = new Set(FILES.map(path => new URL(path, scope).href));

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const page = e.request.mode === 'navigate' && url.origin === scope.origin &&
    (url.pathname === scope.pathname || url.pathname === new URL(ENTRY, scope).pathname);
  if (!page && !allowed.has(url.href)) return;
  e.respondWith(fetch(e.request).catch(async () => (await (await caches.open(CACHE)).match(page ? ENTRY : e.request)) || Response.error()));
});
