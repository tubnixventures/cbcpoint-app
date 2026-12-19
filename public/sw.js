/* CBCPoint PWA service worker (hand-rolled, no build plugin).
 * - App shell + icons precached for instant, offline-capable startup.
 * - Same-origin assets cached first; API reads are network-first with cache
 *   fallback so previously loaded screens keep working offline.
 * - Writes are never cached here — the IndexedDB outbox replays them.
 */
const VERSION = 'cbcpoint-sw-v1';
const SHELL_CACHE = `${VERSION}-shell`;
const RUNTIME_CACHE = `${VERSION}-runtime`;
const API_CACHE = `${VERSION}-api`;

const SHELL_URLS = ['/', '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_URLS))
      .then(() => self.skipWaiting())
      .catch(() => undefined),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith('cbcpoint-sw-') && ![SHELL_CACHE, RUNTIME_CACHE, API_CACHE].includes(k)).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  if (res && res.status === 200) {
    const cache = await caches.open(cacheName);
    cache.put(request, res.clone());
  }
  return res;
}

async function networkFirst(request, cacheName, fallbackUrl) {
  try {
    const res = await fetch(request);
    if (res && res.status === 200) {
      const cache = await caches.open(cacheName);
      cache.put(request, res.clone());
    }
    return res;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    if (fallbackUrl) {
      const fallback = await caches.match(fallbackUrl);
      if (fallback) return fallback;
    }
    throw new Error('offline');
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  const isApiPath = url.pathname.startsWith('/v1/') || url.pathname.startsWith('/api/');

  // SPA navigations: network first, fall back to the cached shell.
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, SHELL_CACHE, '/'));
    return;
  }

  // Bundled assets: cache first (hashed filenames make this safe).
  if (sameOrigin && (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/'))) {
    event.respondWith(cacheFirst(request, RUNTIME_CACHE));
    return;
  }

  // API reads (same-origin proxies and absolute worker URLs): network first,
  // cached fallback so rosters and lists survive short outages.
  if (isApiPath) {
    event.respondWith(networkFirst(request, API_CACHE, null));
    return;
  }
});

self.addEventListener('sync', (event) => {
  if (event.tag === 'cbcpoint-outbox') {
    event.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
        for (const client of clients) client.postMessage({ type: 'CBC_OUTBOX_FLUSH' });
      }),
    );
  }
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CBC_SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Web Push: incoming-call wake + alerts. This fires even when the app is
// closed, which is what makes calls behave like WhatsApp.
self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: 'CBCPoint', body: event.data ? event.data.text() : '' };
  }
  const kind = payload?.data?.kind || '';
  const isCall = kind === 'incoming_call';
  const options = {
    body: payload.body || 'You have a new update.',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: payload.tag || (isCall ? `call:${Date.now()}` : `cbc:${Date.now()}`),
    renotify: true,
    vibrate: isCall ? [400, 300, 400, 300, 800] : [200],
    data: { url: (payload.data && payload.data.url) || '/notifications', callId: payload?.data?.callId || null },
    actions: isCall
      ? [
          { action: 'answer', title: 'Answer' },
          { action: 'decline', title: 'Decline' },
        ]
      : [{ action: 'open', title: 'Open' }],
    // Incoming calls must demand attention; alerts can wait quietly.
    silent: !isCall,
    requireInteraction: isCall,
  };
  event.waitUntil(self.registration.showNotification(payload.title || 'CBCPoint', options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/notifications';
  const fullUrl = new URL(targetUrl, self.location.origin).href;
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clients) => {
        for (const client of clients) {
          if ('focus' in client) {
            client.postMessage({ type: 'CBC_PUSH_OPEN', url: targetUrl, action: event.action });
            if (client.url === fullUrl) return client.focus();
          }
        }
        if (self.clients.openWindow) return self.clients.openWindow(fullUrl);
        return undefined;
      })
      .then((client) => {
        if (client && 'focus' in client && client.url !== fullUrl && 'navigate' in client) {
          return client.navigate(fullUrl).then((c) => c.focus());
        }
        return client && 'focus' in client ? client.focus() : undefined;
      }),
  );
});
