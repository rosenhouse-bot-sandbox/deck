// Opens the folder's page from files saved on the device. The network is only asked for a newer build.
// `offline.mjs` puts FILES above this code: the address of each file in the folder, and its hash.
const SCOPE = registration.scope;

// The hash in the address keeps files of different builds apart.
const keyOf = (path, files) => `${SCOPE}${path}?${files[path]}`;

async function fresh(path, options) {
  const response = await fetch(SCOPE + path, { ...options, cache: 'no-cache' });
  // GitHub Pages lets browsers keep a file for 10 minutes, and they would mix it into a newer build.
  const headers = new Headers(response.headers);
  headers.set('cache-control', 'no-cache');
  return new Response(response.body, { headers });
}

async function save(files) {
  const cache = await caches.open(SCOPE);
  await Promise.all(
    Object.entries(files).map(async ([path, integrity]) => {
      const key = keyOf(path, files);
      if (await cache.match(key)) return;
      await cache.put(key, await fresh(path, { integrity }));
    }),
  );
}

async function dropOldBuilds() {
  // The next build has saved some of its files already, and will drop the rest itself.
  if (registration.installing) return;
  const cache = await caches.open(SCOPE);
  const keys = new Set(Object.keys(FILES).map((path) => keyOf(path, FILES)));
  for (const request of await cache.keys()) if (!keys.has(request.url)) await cache.delete(request);
}

async function latestFiles() {
  const worker = await (await fresh('sw.js')).text();
  return JSON.parse(worker.match(/^const FILES = (.*);$/m)[1]);
}

// Some WiFi, as on a plane, takes requests and never answers them.
const within = (seconds, answer) => Promise.race([answer, new Promise((_, reject) => setTimeout(reject, seconds * 1000))]);

// The files of the build that each open page is from.
const builds = new Map();

async function saved(request, path, files) {
  const cache = await caches.open(SCOPE);
  return (await cache.match(keyOf(path, files))) ?? fetch(request);
}

async function openPage({ request, resultingClientId }, path) {
  let files = FILES;
  try {
    const latest = await within(1.5, latestFiles());
    await within(5, save(latest));
    files = latest;
  } catch {}
  builds.set(resultingClientId, files);
  return saved(request, path, files);
}

self.addEventListener('install', (event) => event.waitUntil(save(FILES)));
self.addEventListener('activate', (event) => event.waitUntil(dropOldBuilds()));
self.addEventListener('fetch', (event) => {
  const { request, clientId } = event;
  const path = request.url.replace(/[?#].*/, '').replace(SCOPE, '');
  if (request.mode !== 'navigate') event.respondWith(saved(request, path, builds.get(clientId) ?? FILES));
  else if (path in FILES) event.respondWith(openPage(event, path));
  // An installed app shows no way back from the browser's own offline page.
  else event.respondWith(within(10, fetch(request)).catch(() => Response.redirect(SCOPE)));
});
