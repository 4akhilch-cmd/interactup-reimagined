/* Hand-written service worker for InteractUp (Paper + Poster PWA, no Workbox). */
const CACHE_NAME = 'interactup-shell-v3';
const PRECACHE_URLS = [
  '/',
  '/offline',
  '/offline.css',
  '/partners',
  '/partners.css',
  '/partners.js',
  '/manifest.webmanifest',
  '/favicon.svg',
];

async function precacheClean(cache) {
  await Promise.allSettled(
    PRECACHE_URLS.map(async (u) => {
      const res = await fetch(u, { redirect: 'follow' });
      if (res.ok && !res.redirected) {
        await cache.put(u, res);
      }
    }),
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => precacheClean(cache))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept the service worker script itself.
  if (url.pathname === '/sw.js') return;

  // Network-first for /api/*
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(JSON.stringify({ ok: false, error: 'Offline' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
          }),
      ),
    );
    return;
  }

  // Navigation: network-first, fall back to cached shell or /offline
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok && !res.redirected) {
            const copy = res.clone();
            void caches.open(CACHE_NAME).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          const shell = await caches.match('/');
          return shell ?? (await caches.match('/offline')) ?? Response.error();
        }),
    );
    return;
  }

  // Static assets (JS, CSS, fonts, images): cache-first with runtime populate
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((res) => {
          if (res.ok && !res.redirected) {
            const copy = res.clone();
            void caches.open(CACHE_NAME).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(() => Response.error());
    }),
  );
});
