// Serves from the network when it can, and from the cache when offline.
// `offline.mjs` puts FILES above this code: the address of each file in the folder, and its hash.
const SCOPE = registration.scope;
const CACHE = new URL(SCOPE).pathname.split('/').at(-2);
// Some WiFi, as on a plane, takes requests and never answers them.
const PATIENCE = 3000;

// The hash in the address keeps files of different builds apart.
const keyOf = (path) => `${SCOPE}${path}?${encodeURIComponent(FILES[path])}`;

async function save() {
  const cache = await caches.open(CACHE);
  await Promise.all(
    Object.entries(FILES).map(async ([path, integrity]) => {
      const key = keyOf(path);
      if (await cache.match(key)) return;
      await cache.put(key, await fetch(SCOPE + path, { integrity, cache: 'no-cache' }));
    }),
  );
}

async function dropOldBuilds() {
  const cache = await caches.open(CACHE);
  const keys = new Set(Object.keys(FILES).map(keyOf));
  for (const request of await cache.keys()) if (!keys.has(request.url)) await cache.delete(request);
}

// A page from the cache gets all its files from there, so that it never mixes two builds.
const pagesFromCache = new Set();

async function respond({ request, clientId, resultingClientId }, path) {
  const navigation = request.mode === 'navigate';
  if (navigation || !pagesFromCache.has(clientId)) {
    const silence = new Promise((resolve) => setTimeout(resolve, PATIENCE));
    // The browser may keep an older page than the one saved here.
    const answer = fetch(request, navigation ? { cache: 'no-cache' } : {});
    const response = await Promise.race([answer, silence]).catch(() => {});
    if (response?.ok) return response;
    if (navigation) pagesFromCache.add(resultingClientId);
  }
  const cache = await caches.open(CACHE);
  return cache.match(keyOf(path));
}

const startPage = () => Response.redirect(`${SCOPE}#unsaved`);

self.addEventListener('install', (event) => event.waitUntil(save().then(() => self.skipWaiting())));
self.addEventListener('activate', (event) => event.waitUntil(dropOldBuilds()));
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  const address = origin + pathname;
  const path = address.slice(SCOPE.length);
  if (address.startsWith(SCOPE) && path in FILES) event.respondWith(respond(event, path));
  // An installed app shows no way back from the browser's own offline page.
  else if (request.mode === 'navigate') event.respondWith(fetch(request).catch(startPage));
});
