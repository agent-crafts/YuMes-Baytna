/* The production build replaces the revision with a hash of the client assets. */
const CACHE = 'yumes-baytna-offline-__BUILD_REVISION__';
const PUBLIC_ASSETS = [
  '/offline.html',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) =>
    cache.addAll(PUBLIC_ASSETS.map((url) => new Request(url, { cache: 'reload' })))));
  // Wait for the user to accept an update before activating.
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith('yumes-baytna-offline-') && key !== CACHE)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (PUBLIC_ASSETS.includes(url.pathname) && url.pathname.startsWith('/icons/')) {
    event.respondWith(caches.match(request, { cacheName: CACHE }).then((cached) => cached || fetch(request)));
    return;
  }

  if (url.pathname.startsWith('/api/') || request.mode !== 'navigate') return;

  // Never cache application pages, authentication or personal data.
  event.respondWith(fetch(request, { cache: 'no-cache' }).catch(async () => {
    const offline = await caches.match('/offline.html', { cacheName: CACHE });
    return offline || new Response('Offline', { status: 503 });
  }));
});
