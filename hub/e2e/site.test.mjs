// Tests the whole built site, with the real games, in `../_site`.
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createDevice, saved, serve } from './device.mjs';

const SITE = fileURLToPath(new URL('../../_site', import.meta.url));
const games = JSON.parse(readFileSync(join(SITE, 'games.json'), 'utf8')).filter(({ worker }) => worker);
const filesOf = (game) => globSync('**/*.*', { cwd: join(SITE, game.url), exclude: (name) => ['sw.js', 'index.html'].includes(name) });

// Visits an address, and returns the browser without a network, as it is when it starts again.
async function visitThenGoOffline(t, path, workers) {
  const site = await serve(SITE);
  // The browser's own cache would hide files that the worker did not save.
  site.maxAge = 0;
  const launch = createDevice();
  const visit = await launch();
  const page = await visit.newPage();
  await page.goto(site.address + path);
  await saved(page, workers);
  await visit.close();
  await site.stop();
  const context = await launch();
  t.after(() => context.close());
  return { address: site.address, context };
}

async function playsOffline(context, address, game) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(address + game.url);
  const missing = await page.evaluate(async (paths) => {
    const loads = (path) => fetch(path).then(({ ok }) => ok, () => false);
    const loaded = await Promise.all(paths.map(loads));
    return paths.filter((_, i) => !loaded[i]);
  }, filesOf(game));
  assert.deepEqual(missing, []);
  assert.deepEqual(errors, []);
  await page.close();
}

for (const game of games) {
  test(`${game.title} opens offline once it was opened`, async (t) => {
    const { address, context } = await visitThenGoOffline(t, game.url, 1);
    await playsOffline(context, address, game);
  });
}

test('the hub and every game open offline once the hub was opened', async (t) => {
  const { address, context } = await visitThenGoOffline(t, '', 1 + games.length);
  const page = await context.newPage();
  await page.goto(address);
  await page.waitForFunction((count) => document.querySelectorAll('#games a').length === count, games.length);
  for (const game of games) await playsOffline(context, address, game);
});
