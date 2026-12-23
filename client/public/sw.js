const CACHE = 'krikbuzz-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api')) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      const copy = res.clone();
      self.caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => self.caches.match(e.request).then((r) => r || self.caches.match('/')))
  );
});