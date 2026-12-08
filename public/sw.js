/* PitiFutari Enterprise PWA Service Worker — Network-First Strategy */
const CACHE_NAME = 'pitifutari-pwa-v1';
const CORE_SHELL_ASSETS = [
  '/manifest.webmanifest',
  '/favicon.png',
  '/apple-touch-icon.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_SHELL_ASSETS))
      .catch(() => undefined)
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Only handle standard GET requests
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Never intercept cross-origin requests (Supabase, OSM, Google APIs), blob: downloads, or backend /api/* routes
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname === '/sw.js') return;

  // 1. HTML Navigation requests -> strict Network-First with no-cache so Vercel pushes load immediately
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-cache' })
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/', copy));
          }
          return networkRes;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || caches.match('/'))
        )
    );
    return;
  }

  // 2. Same-origin static assets (JS, CSS, icons, fonts) -> Network-First with cache fallback
  event.respondWith(
    fetch(request)
      .then((networkRes) => {
        if (networkRes && networkRes.status === 200 && networkRes.type === 'basic') {
          const copy = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return networkRes;
      })
      .catch(() => caches.match(request))
  );
});

// 3. Web Push Notification Handler (Mobile & Desktop PWA, Zero Email)
self.addEventListener('push', (event) => {
  let payload = {
    title: 'PitiFutari — Notifikasi Operasional',
    body: 'Ada pembaruan status absensi, izin, atau booking kendaraan.',
    icon: '/pwa-192x192.png',
    badge: '/favicon.png',
    tag: 'pitifutari-general',
    tab: 'home',
    url: '/',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      try {
        const text = event.data.text();
        if (text) payload.body = text;
      } catch {
        // Ignore parse error
      }
    }
  }

  const notificationOptions = {
    body: payload.body,
    icon: payload.icon || '/pwa-192x192.png',
    badge: payload.badge || '/favicon.png',
    tag: payload.tag || 'pitifutari-general',
    vibrate: [200, 100, 200],
    data: {
      url: payload.url || '/',
      tab: payload.tab || 'home',
      action: payload.action || '',
    },
  };

  if (Array.isArray(payload.actions) && payload.actions.length > 0) {
    notificationOptions.actions = payload.actions;
  } else if (
    typeof payload.tag === 'string' &&
    (payload.tag.includes('overtime') || payload.tag.includes('checkout'))
  ) {
    notificationOptions.actions = [
      { action: 'clock_out', title: 'Clock Out Sekarang' },
    ];
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, notificationOptions)
  );
});

// 4. Notification Click Handler -> Focuses existing PWA window or opens target page
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const clickedAction = event.action || data.action || '';
  const targetTab =
    clickedAction === 'clock_out' ? 'attendance' : data.tab || 'home';
  const targetUrl =
    clickedAction === 'clock_out'
      ? '/?tab=attendance&action=clock_out'
      : data.url ||
        (targetTab && targetTab !== 'home'
          ? `/?tab=${encodeURIComponent(targetTab)}`
          : '/');

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            client.postMessage({
              type: 'OPEN_PORTAL_TAB',
              tab: targetTab,
              action: clickedAction,
              url: targetUrl,
            });
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});
