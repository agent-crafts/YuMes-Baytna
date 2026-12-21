/* Only public, non-personal assets are cached. Bump the version when changing them. */
const CACHE = 'yumes-baytna-offline-v2';
const PUBLIC_ASSETS = [
  '/offline.html',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PUBLIC_ASSETS)));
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

  // Always use the network for application pages and OAuth navigation.
  event.respondWith(fetch(request).catch(async () => {
    const offline = await caches.match('/offline.html', { cacheName: CACHE });
    return offline || new Response('Offline', { status: 503 });
  }));
});
