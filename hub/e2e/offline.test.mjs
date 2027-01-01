import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { addHub } from '../catalog.mjs';
import { saveOffline } from '../offline.mjs';
import { createDevice, saved, serve } from './device.mjs';

const HUB = fileURLToPath(new URL('../site', import.meta.url));

// Builds the hub with one game, whose page shows the names of its files.
function build(files) {
  const root = mkdtempSync(join(tmpdir(), 'site-'));
  const game = join(root, 'maze');
  mkdirSync(game);
  const scripts = Object.keys(files).map((name) => `<script src="./${name}"></script>`);
  writeFileSync(join(game, 'index.html'), `<!doctype html><title>Maze</title><script>navigator.serviceWorker.register('./sw.js')</script><body>${scripts.join('')}`);
  writeFileSync(join(game, 'game.json'), '{ "title": "Maze" }');
  for (const [name, text] of Object.entries(files)) writeFileSync(join(game, name), `document.body.append('${text} ')`);
  saveOffline(game);
  cpSync(HUB, root, { recursive: true });
  addHub(root);
  return root;
}

let site;
let launch;
let context;

beforeEach(async () => {
  site = await serve(build({ 'walls.js': 'walls', 'floor.js': 'floor' }));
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

// Makes the browser look for a new build. Returns whether it saved one.
const update = (page) =>
  page.evaluate(async () => {
    const { installing } = await (await navigator.serviceWorker.ready).update();
    return new Promise((resolve) => {
      installing.addEventListener('statechange', () => {
        if (['activated', 'redundant'].includes(installing.state)) resolve(installing.state === 'activated');
      });
    });
  });

const savedFiles = (page) =>
  page.evaluate(async () => {
    const keys = await (await caches.open('maze')).keys();
    return keys.map(({ url }) => new URL(url).pathname.replace('/deck/maze/', '')).sort();
  });

test('after one visit to the hub, it and its games open offline', async () => {
  await saved(await open(), 2);
  await site.stop();
  await relaunch();
  const page = await open();
  await page.click('text=Maze');
  await page.waitForURL('**/maze/');
  assert.equal(await text(page), 'walls floor');
});

test('a visit to the hub saves new builds of its games', async () => {
  const page = await open();
  await saved(page, 2);
  assert.equal(site.requests.filter((path) => path === 'maze/sw.js').length, 1);
  site.root = build({ 'hedges.js': 'hedges', 'floor.js': 'floor' });
  await page.reload();
  while (!(await savedFiles(page)).includes('hedges.js')) await page.waitForTimeout(50);
  await saved(page, 2);
  await site.stop();
  await relaunch();
  assert.equal(await text(await open('maze/')), 'hedges floor');
});

test('the hub offline says so when a game is not saved', async () => {
  writeFileSync(join(site.root, 'games.json'), JSON.stringify([{ title: 'Maze', url: 'maze/' }]));
  saveOffline(site.root, ['index.html', 'hub.css', 'hub.js', 'nav.js', 'games.json']);
  await saved(await open(), 1);
  await site.stop();
  await relaunch();
  const page = await open();
  await page.click('text=Maze');
  const message = page.getByText('That game is not saved on this device yet.');
  await message.waitFor();
  const { y, height } = await message.boundingBox();
  assert.ok(y + height <= page.viewportSize().height, 'the message is on the screen');
  assert.equal(await page.locator('#games a').count(), 1);
});

test('a new build shows at once, and only what changed is loaded to save it', async () => {
  const page = await open('maze/');
  await saved(page, 1);
  await page.evaluate(async () => (await caches.open('maze')).put('from-an-older-worker.js', new Response()));
  site.root = build({ 'hedges.js': 'hedges', 'floor.js': 'floor' });
  site.requests = [];
  assert.equal(await update(page), true);
  assert.deepEqual(site.requests.sort(), ['maze/hedges.js', 'maze/index.html', 'maze/sw.js']);
  assert.deepEqual(await savedFiles(page), ['', 'floor.js', 'game.json', 'hedges.js']);
  await page.reload();
  assert.equal(await text(page), 'hedges floor');
  await site.stop();
  await relaunch();
  assert.equal(await text(await open('maze/')), 'hedges floor');
});

test('an old copy of a file is not saved as part of a new build', async () => {
  const page = await open('maze/');
  await saved(page, 1);
  const old = site.root;
  site.root = build({ 'walls.js': 'hedges', 'floor.js': 'floor' });
  site.stale = { 'maze/walls.js': old };
  assert.equal(await update(page), false);
  site.stale = {};
  assert.equal(await update(page), true);
});

test('a WiFi that never answers is asked only for the page, and a better one shows the new build', async () => {
  site.maxAge = 0;
  await saved(await open('maze/'), 1);
  await relaunch();
  site.silent = true;
  site.requests = [];
  const page = await open('maze/');
  assert.equal(await text(page), 'walls floor');
  assert.ok(!site.requests.some((path) => /walls|floor/.test(path)), `the browser asked for ${site.requests}`);
  site.silent = false;
  site.root = build({ 'walls.js': 'hedges', 'floor.js': 'floor' });
  await page.reload();
  assert.equal(await text(page), 'hedges floor');
});
