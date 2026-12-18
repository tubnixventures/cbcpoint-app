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
