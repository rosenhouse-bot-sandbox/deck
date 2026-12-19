// Serves from the network when it can, and from the cache when offline.
// The cache holds the page and what it uses, and nothing from older builds.
const CACHE = 'zoomies';

async function refresh(page) {
  const cache = await caches.open(CACHE);
  const html = await page.clone().text();
  const assets = [...html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)].map((match) => new URL(match[1], registration.scope).href);
  for (const url of assets) if (!(await cache.match(url))) await cache.add(url);
  await cache.put(registration.scope, page);
  const keep = new Set([registration.scope, ...assets]);
  for (const request of await cache.keys()) if (!keep.has(request.url)) await cache.delete(request);
}

// The page loads before this worker runs, so the install caches what it uses.
self.addEventListener('install', (event) => event.waitUntil(fetch(registration.scope).then(refresh).then(() => self.skipWaiting())));
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

async function respond(event) {
  const { request } = event;
  const navigation = request.mode === 'navigate';
  try {
    const response = await fetch(request);
    if (navigation && response.ok) event.waitUntil(refresh(response.clone()));
    return response;
  } catch (error) {
    // The page asks for its scripts with an Origin header, which a Vary header would make miss.
    const cached = await caches.match(navigation ? registration.scope : request, { ignoreVary: true });
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method === 'GET' && new URL(request.url).origin === location.origin) event.respondWith(respond(event));
});
