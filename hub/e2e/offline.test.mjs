import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { addHub } from '../catalog.mjs';
import { writeWorker } from '../offline.mjs';
import { createDevice, saved, serve } from './device.mjs';

const HUB = fileURLToPath(new URL('../site', import.meta.url));
const PAGE = `<!doctype html><title>Maze</title>
<script>navigator.serviceWorker.register('./sw.js')</script>`;
const COVER = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="10"/>';

// Builds the hub with a game here, whose page and walls name the build, and a game elsewhere.
function build(name) {
  const root = mkdtempSync(join(tmpdir(), 'site-'));
  const files = {
    'maze/index.html': `${PAGE}<body>${name} page <script src="./walls.js"></script><script src="./floor.js"></script>`,
    'maze/walls.js': `document.body.append('${name} walls ')`,
    'maze/floor.js': `document.body.append('floor')`,
    'maze/cover.svg': COVER,
    'maze/game.json': '{ "title": "Maze", "cover": "cover.svg" }',
    'viz/game.json': '{ "title": "Viz", "url": "https://viz.example/" }',
  };
  for (const folder of ['maze', 'viz']) mkdirSync(join(root, folder));
  for (const [path, text] of Object.entries(files)) writeFileSync(join(root, path), text);
  writeWorker(join(root, 'maze'));
  cpSync(HUB, root, { recursive: true });
  addHub(root);
  return root;
}

let site;
let launch;
let context;

beforeEach(async () => {
  site = await serve(build('old'));
  launch = createDevice();
  context = await launch();
});

afterEach(async () => {
  await context.close();
  await site.stop();
});

async function open(path = '') {
  const page = await context.newPage();
  await page.goto(site.address + path);
  return page;
}

async function relaunch() {
  await context.close();
  context = await launch();
}

const text = (page) => page.evaluate(() => document.body.textContent.trim());
const OLD = 'old page old walls floor';
const NEW = 'new page new walls floor';

// Makes the browser look for a new build. Returns whether it saved one.
const update = (page) =>
  page.evaluate(async () => {
    const { installing } = await (await navigator.serviceWorker.ready).update();
    return new Promise((resolve) => {
      installing.addEventListener('statechange', () => resolve(installing.state !== 'redundant'), { once: true });
    });
  });

const card = (page, title) => page.locator('#games a', { hasText: title });
const words = (page, title) => card(page, title).innerText();

test('after one visit to the hub, it and its games open offline', async () => {
  site.maxAge = 0;
  await saved(await open(), 2);
  await site.stop();
  await relaunch();
  const page = await open();
  await page.waitForFunction(() => document.querySelector('#games img')?.naturalWidth);
  await card(page, 'Maze').click();
  await page.waitForURL('**/maze/');
  assert.equal(await text(page), OLD);
  assert.equal(await page.evaluate(() => fetch('missing.js').then(() => 'answered', () => 'failed')), 'failed');
});

test('a card shows that its game is being saved, or could not be', async () => {
  site.silent = (path) => path === 'maze/walls.js';
  const page = await open();
  await card(page, 'Saving…').waitFor();
  assert.equal(await words(page, 'Viz'), 'V\nViz');
  site.broken = (path) => path === 'maze/walls.js';
  site.speak();
  await card(page, 'Needs internet').waitFor();
  site.broken = () => false;
  await page.reload();
  await saved(page, 2);
  assert.equal(await words(page, 'Maze'), 'Maze');
  await page.reload();
  await card(page, 'Maze').waitFor();
  assert.equal(await words(page, 'Maze'), 'Maze');
});

for (const [network, lose] of [
  ['offline', () => site.stop()],
  ['on a WiFi that never answers', () => (site.silent = () => true)],
]) {
  test(`${network}, a game that is not saved leads back to the hub`, async () => {
    site.broken = (path) => path === 'maze/walls.js';
    site.maxAge = 0;
    await saved(await open(), 1);
    await relaunch();
    await lose();
    const page = await open();
    await page.evaluate(() => (window.left = false));
    await card(page, 'Maze').click();
    await page.waitForFunction(() => window.left === undefined);
    assert.equal(page.url(), site.address);
    await card(page, 'Maze').waitFor();
  });
}

test('a visit to the hub saves new builds of its games', async () => {
  const page = await open();
  await saved(page, 2);
  assert.equal(site.requests.filter((path) => path === 'maze/sw.js').length, 1);
  site.root = build('new');
  site.requests = [];
  await page.reload();
  while (!site.requests.includes('maze/walls.js')) await page.waitForTimeout(50);
  await saved(page, 2);
  await site.stop();
  await relaunch();
  assert.equal(await text(await open('maze/')), NEW);
});

test('a new build shows at once, also to a browser that keeps old files', async () => {
  await saved(await open('maze/'), 1);
  site.root = build('new');
  await relaunch();
  const page = await open('maze/');
  assert.equal(await text(page), NEW);
  site.root = build('newest');
  await page.reload();
  assert.equal(await text(page), 'newest page newest walls floor');
});

test('a page keeps its build while a newer one is saved', async () => {
  await saved(await open('maze/'), 1);
  await relaunch();
  const page = await open('maze/');
  site.root = build('new');
  site.requests = [];
  assert.equal(await update(page), true);
  assert.deepEqual(site.requests.sort(), ['maze/index.html', 'maze/sw.js', 'maze/walls.js'], 'loads only what changed');
  assert.match(await page.evaluate(async () => (await fetch('walls.js')).text()), /old walls/);
  await site.stop();
  await relaunch();
  const next = await open('maze/');
  assert.equal(await text(next), NEW);
  const copies = await next.evaluate(async () => {
    const [name] = await caches.keys();
    return (await (await caches.open(name)).keys()).filter(({ url }) => url.includes('walls.js')).length;
  });
  assert.equal(copies, 1);
});

test('an old copy of a file is not saved as part of a new build', async () => {
  const page = await open('maze/');
  await saved(page, 1);
  const old = site.root;
  site.root = build('new');
  site.stale = { 'maze/walls.js': old };
  assert.equal(await update(page), false);
  site.stale = {};
  assert.equal(await update(page), true);
});

test('a WiFi that never answers delays a saved game only a little', async () => {
  site.maxAge = 0;
  await saved(await open('maze/'), 1);
  await relaunch();
  site.silent = () => true;
  const start = Date.now();
  const page = await open('maze/');
  assert.ok(Date.now() - start < 8000);
  assert.equal(await text(page), OLD);
});

test('a new build shows only once all of it has arrived', async () => {
  site.maxAge = 0;
  await saved(await open('maze/'), 1);
  await relaunch();
  site.root = build('new');
  site.silent = (path) => path === 'maze/walls.js';
  const page = await open('maze/');
  assert.equal(await text(page), OLD);
  site.speak();
  await page.reload();
  assert.equal(await text(page), NEW);
});

// Both builds wait for the open page to close.
test('a build does not drop the files of the next one', async () => {
  site.maxAge = 0;
  await saved(await open('maze/'), 1);
  await relaunch();
  const page = await open('maze/');
  site.root = build('new');
  await update(page);
  site.root = build('newest');
  site.silent = (path) => path === 'maze/index.html';
  site.requests = [];
  await page.evaluate(async () => void (await navigator.serviceWorker.ready).update());
  while (!site.requests.includes('maze/index.html')) await page.waitForTimeout(50);
  // The walls are saved by then.
  await page.waitForTimeout(500);
  const hub = await open('games.json');
  await page.close();
  await hub.waitForTimeout(500);
  site.speak();
  await saved(hub, 1);
  await site.stop();
  await relaunch();
  assert.equal(await text(await open('maze/')), 'newest page newest walls floor');
});

test('a saved game opens when the site is broken', async () => {
  await saved(await open('maze/'), 1);
  await relaunch();
  site.broken = (path) => path === 'maze/sw.js';
  assert.equal(await text(await open('maze/')), OLD);
  site.root = build('new');
  site.broken = (path) => path === 'maze/index.html';
  assert.equal(await text(await open('maze/')), OLD);
});

test('a game that lost its files saves them again', async () => {
  site.maxAge = 0;
  const page = await open('maze/');
  await saved(page, 1);
  await page.evaluate(async () => Promise.all((await caches.keys()).map((name) => caches.delete(name))));
  await relaunch();
  site.broken = (path) => path === 'maze/sw.js';
  assert.equal(await text(await open('maze/')), OLD);
  site.broken = () => false;
  await open('maze/');
  await site.stop();
  await relaunch();
  assert.equal(await text(await open('maze/')), OLD);
});
