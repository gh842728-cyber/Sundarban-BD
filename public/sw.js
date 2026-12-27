// SUNDARBAN BD Service Worker — Network-only (zero stale cache) + Background Notifications

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (event.request.cache === 'only-if-cached' && event.request.mode !== 'same-origin') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/api/')
  ) {
    return;
  }
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request).then((r) => r || Response.error()))
  );
});

self.addEventListener('push', (event) => {
  try {
    const data = event.data ? event.data.json() : {};
    const title = data.title || '🔔 নতুন অর্ডার এসেছে — SUNDARBAN BD';
    const body = data.body || 'অ্যাডমিন প্যানেলে নতুন অর্ডার চেক করুন।';
    event.waitUntil(
      self.registration.showNotification(title, {
        body,
        icon: '/pwa-192x192.png?v=20261227',
        badge: '/pwa-192x192.png?v=20261227',
        tag: data.tag || 'sundarban-order-alert',
        renotify: true,
        requireInteraction: true,
        vibrate: [300, 120, 300, 120, 500],
        data: { url: data.url || '/#admin' },
      })
    );
  } catch {
    // ignore malformed push
  }
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SHOW_NOTIFICATION') {
    const { title, options } = event.data;
    event.waitUntil(
      self.registration.showNotification(title || 'SUNDARBAN BD', {
        icon: '/pwa-192x192.png?v=20261227',
        badge: '/pwa-192x192.png?v=20261227',
        renotify: true,
        ...(options || {}),
      })
    );
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/#admin';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          client.postMessage({ type: 'OPEN_ADMIN_ORDERS' });
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
