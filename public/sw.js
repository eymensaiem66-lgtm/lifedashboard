// Lets the web version open offline. Pages come from the network first; hashed files never change, so they come from the cache.
const C = 'lifedeck-1';
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then((c) => c.addAll(['./', './manifest.webmanifest', './icon-192.png']))); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const keep = async (r) => { if (r.ok) (await caches.open(C)).put(e.request, r.clone()); return r; };
  if (u.pathname.includes('/assets/')) e.respondWith(caches.match(e.request).then((h) => h || fetch(e.request).then(keep)));
  else e.respondWith(fetch(e.request).then(keep).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || caches.match('./')));
});
