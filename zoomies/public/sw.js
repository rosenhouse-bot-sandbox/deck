// Serves from the network when it can, and from the cache when offline.
const CACHE = 'zoomies';

// The page loads before this worker runs, so the install caches what the page uses.
async function precache() {
  const cache = await caches.open(CACHE);
  const page = await fetch('./');
  const html = await page.clone().text();
  const assets = [...html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)].map((match) => `./${match[1]}`);
  await cache.put('./', page);
  await cache.addAll(assets);
}

self.addEventListener('install', (event) => event.waitUntil(precache().then(() => self.skipWaiting())));
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

async function respond(request) {
  try {
    const response = await fetch(request);
    if (response.ok) await (await caches.open(CACHE)).put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await caches.match(request, { ignoreSearch: true });
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method === 'GET' && new URL(request.url).origin === location.origin) event.respondWith(respond(request));
});
