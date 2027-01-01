import { mkdtempSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { chromium, webkit } from 'playwright';

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.webmanifest': 'application/manifest+json',
};

// Serves a site under /deck/, as Pages does.
export async function serve(root) {
  const nothing = () => false;
  const site = { root, maxAge: 600, requests: [], silent: nothing, broken: nothing, stale: {} };
  const unanswered = [];
  function answer(path, response) {
    if (site.silent(path)) return unanswered.push(() => answer(path, response));
    if (site.broken(path)) return response.writeHead(503).end();
    try {
      const body = readFileSync(join(site.stale[path] ?? site.root, path));
      response.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', 'cache-control': `max-age=${site.maxAge}` }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  }
  const server = createServer((request, response) => {
    const path = new URL(request.url, 'http://x').pathname.replace('/deck/', '').replace(/(^|\/)$/, '$1index.html');
    site.requests.push(path);
    answer(path, response);
  });
  await new Promise((resolve) => server.listen(0, resolve));
  site.address = `http://localhost:${server.address().port}/deck/`;
  site.speak = () => {
    site.silent = nothing;
    unanswered.splice(0).forEach((late) => late());
  };
  // Playwright's own offline mode does not reach service workers in WebKit.
  site.stop = () => {
    server.closeAllConnections();
    return new Promise((resolve) => server.close(resolve));
  };
  return site;
}

// Opens the browser with the storage it had when it last closed, as a device does.
export function createDevice() {
  const storage = mkdtempSync(join(tmpdir(), 'device-'));
  const engine = process.env.E2E_BROWSER === 'webkit' ? webkit : chromium;
  return () => engine.launchPersistentContext(storage, { viewport: { width: 1180, height: 820 } });
}

// Waits until `count` workers have saved their files.
export async function saved(page, count) {
  await page.evaluate(async (count) => {
    const done = ({ active, installing }) => active?.state === 'activated' && !installing;
    const workers = () => navigator.serviceWorker.getRegistrations();
    for (const start = Date.now(); (await workers()).filter(done).length < count; ) {
      if (Date.now() - start > 15_000) throw new Error('The files were not saved.');
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }, count);
  // The browsers tell the page a little before they write to the disk.
  await page.waitForTimeout(1000);
}
