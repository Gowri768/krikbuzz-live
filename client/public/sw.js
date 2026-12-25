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
self.addEventListener('push', (e) => {
  let d = { title: 'Krikbuzz Live', body: 'Wicket!' };
  try {
    if (e.data) d = e.data.json();
  } catch {
    d.body = e.data.text();
  }
     e.waitUntil(self.registration.showNotification(d.title, {
    body: d.body,
    icon: '/icon.svg',
    tag: 'wicket',
    renotify: true
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.openWindow('/'));
});