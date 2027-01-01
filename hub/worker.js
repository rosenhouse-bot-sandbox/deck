// Opens the folder's page from the files saved on the device, unless the network has a newer build.
// `offline.mjs` puts FILES above this code: the address of each file in the folder, and its hash.
const SCOPE = registration.scope;

// The hash in the address keeps files of different builds apart.
const keyOf = (path) => `${SCOPE}${path}?${FILES[path]}`;

async function fresh(path, options) {
  const response = await fetch(SCOPE + path, { ...options, cache: 'no-cache' });
  if (!response.ok) throw new Error(`The network answered ${response.status}.`);
  // GitHub Pages lets browsers keep a file for 10 minutes, and they would mix it into a newer build.
  const headers = new Headers(response.headers);
  headers.set('cache-control', 'no-cache');
  return new Response(response.body, { headers });
}

async function save() {
  const cache = await caches.open(SCOPE);
  await Promise.all(
    Object.entries(FILES).map(async ([path, integrity]) => {
      const key = keyOf(path);
      if (await cache.match(key)) return;
      await cache.put(key, await fresh(path, { integrity }));
    }),
  );
}

async function dropOldBuilds() {
  const cache = await caches.open(SCOPE);
  const keys = new Set(Object.keys(FILES).map(keyOf));
  for (const request of await cache.keys()) if (!keys.has(request.url)) await cache.delete(request);
}

async function saved(request, path) {
  const cache = await caches.open(SCOPE);
  return (await cache.match(keyOf(path))) ?? fetch(request);
}

// Some WiFi, as on a plane, takes requests and never answers them.
const within = (seconds, answer) => Promise.race([answer, new Promise((_, reject) => setTimeout(reject, seconds * 1000))]);

async function hasNewerBuild() {
  const worker = await (await fresh('sw.js')).text();
  return !worker.startsWith(`const FILES = ${JSON.stringify(FILES)};`);
}

// Pages of a newer build, which get their files from the network too.
const newerPages = new Set();

async function openPage({ request, resultingClientId }, path) {
  try {
    if (await within(1.5, hasNewerBuild())) {
      const page = await within(3, fresh(path));
      newerPages.add(resultingClientId);
      return page;
    }
  } catch {}
  return saved(request, path);
}

async function load({ request, clientId }, path) {
  if (!newerPages.has(clientId)) return saved(request, path);
  return within(3, fresh(path)).catch(() => saved(request, path));
}

self.addEventListener('install', (event) => event.waitUntil(save()));
self.addEventListener('activate', (event) => event.waitUntil(dropOldBuilds()));
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const path = request.url.replace(/[?#].*/, '').replace(SCOPE, '');
  const isPage = request.mode === 'navigate';
  if (path in FILES) event.respondWith(isPage ? openPage(event, path) : load(event, path));
  // An installed app shows no way back from the browser's own offline page.
  else if (isPage) event.respondWith(within(10, fetch(request)).catch(() => Response.redirect(SCOPE)));
});
