import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import playwright, { devices } from 'playwright';
import { BUTTON, hold, installGamepads } from './gamepad.js';
import { GAME, startPreview } from './preview.js';

// CI also runs this file in WebKit, the engine of every iPad browser.
const engine = process.env.E2E_BROWSER ?? 'chromium';
const { defaultBrowserType, ...ipad } = devices['iPad Pro 11 landscape'];
// Software rendering at the iPad's real pixel density is too slow to catch a short press.
const IPAD = { ...ipad, deviceScaleFactor: 1 };
let stopPreview;
let browser;

before(async () => {
  stopPreview = await startPreview();
  browser = await playwright[engine].launch(engine === 'chromium' ? { args: ['--enable-unsafe-swiftshader'] } : {});
});

after(async () => {
  await browser?.close();
  stopPreview?.();
});

async function open(device = IPAD, init = () => {}) {
  const context = await browser.newContext(device);
  const page = await context.newPage();
  await page.addInitScript(init);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await installGamepads(page);
  await page.goto(GAME);
  await page.waitForSelector('body[data-screen=join]');
  return { page, errors, context };
}

const screenIs = (page, name) => page.waitForSelector(`body[data-screen=${name}]`);
const inputIs = (page, mode) => page.waitForSelector(`body[data-input=${mode}]`);
const text = (page, selector) => page.locator(selector).first().textContent();
const tap = (page, selector) => page.locator(selector).filter({ visible: true }).first().tap();

// Like a Steam Deck, whose trackpads hover.
const touchScreenAndMouse = () => {
  const matchMedia = window.matchMedia;
  window.matchMedia = (query) => (query === '(any-pointer: coarse)' ? { matches: true } : matchMedia(query));
};

// Puts a finger on `selector`, `dx` pixels right of its centre, and keeps it there.
async function touch(page, selector, dx = 0) {
  await page.locator(selector).evaluate((node, dx) => {
    const box = node.getBoundingClientRect();
    const at = { clientX: box.x + box.width / 2 + dx, clientY: box.y + box.height / 2 };
    const finger = { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, ...at };
    node.dispatchEvent(new PointerEvent('pointerdown', { ...finger, clientX: box.x + box.width / 2 }));
    node.dispatchEvent(new PointerEvent('pointermove', finger));
  }, dx);
}

// The level select ignores input for its first moments of game time, and software rendering
// makes game time run slower than the clock, so this taps until `done` shows.
async function tapUntil(page, selector, done) {
  for (let i = 0; i < 50 && !(await page.locator(done).count()); i++) {
    await tap(page, selector);
    await page.waitForTimeout(300);
  }
  await page.waitForSelector(done);
}

// Like `tapUntil`, for a gamepad button.
async function pressUntil(page, index, button, done) {
  for (let i = 0; i < 50 && !(await page.locator(done).count()); i++) {
    await hold(page, index, [button]);
    await page.waitForTimeout(300);
    await hold(page, index, []);
    await page.waitForTimeout(300);
  }
  await page.waitForSelector(done);
}

const lift = (page, selector) =>
  page.locator(selector).evaluate((node) => node.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', bubbles: true })));

async function startRace(page) {
  await tap(page, '.slot button');
  await tap(page, 'button[data-press=start]');
  await screenIs(page, 'select');
  await tapUntil(page, 'button[data-press=a]', 'body[data-screen=race]');
}

test('an iPad player joins, races and quits by touch', async () => {
  const { page, errors, context } = await open();
  await inputIs(page, 'touch');
  assert.match(await text(page, '.slot button'), /Tap to join/);
  await tap(page, '.slot button');
  await page.waitForSelector('.slot.joined');
  await tap(page, '.slot .help');
  await page.locator('.slot .help', { hasText: 'ON' }).waitFor();
  await tap(page, '.slot .help');
  await tap(page, 'button[data-press=start]');
  await screenIs(page, 'select');
  await tapUntil(page, '.laps button[data-press=down]', '.laps:has-text("2 laps")');
  await tap(page, '.arrows button[data-press=right]');
  await page.waitForSelector('.title[data-level=dunes]');
  await tap(page, 'button[data-press=a]');
  await screenIs(page, 'race');

  assert.ok(await page.locator('.touch-controls .go').isVisible(), 'the race controls show');
  await touch(page, '.touch-controls .go');
  await page.waitForFunction(() => parseInt(document.querySelector('.speed').textContent) > 40, null, { timeout: 30000 });
  await touch(page, '.touch-controls .stick', 100);
  assert.notEqual(await page.locator('.knob').evaluate((node) => node.style.translate), '');
  await lift(page, '.touch-controls .stick');

  await touch(page, '.touch-controls .pause');
  await screenIs(page, 'pause');
  await tap(page, 'button[data-press=b]');
  await screenIs(page, 'select');
  assert.deepEqual(errors, []);
  await context.close();
});

test('a finger left on GO lets go when the screen changes', async () => {
  const { page, errors, context } = await open();
  await startRace(page);
  await touch(page, '.touch-controls .go');
  await touch(page, '.touch-controls .pause');
  await screenIs(page, 'pause');
  await tap(page, 'button[data-press=a]');
  await screenIs(page, 'race');
  await page.waitForFunction(() => document.querySelector('.banner').textContent === '');
  await page.waitForTimeout(1000);
  assert.equal(await text(page, '.speed'), '0 km/h');
  assert.deepEqual(errors, []);
  await context.close();
});

test('the labels follow the last thing touched or pressed', async () => {
  const { page, context } = await open();
  await inputIs(page, 'touch');
  await pressUntil(page, 0, BUTTON.a, 'body[data-input=pad]');
  assert.ok(await page.locator('.footer .pad-only').first().isVisible(), 'the pad labels show');
  await tap(page, '.slot:not(.joined) button');
  await inputIs(page, 'touch');
  await page.waitForFunction(() => document.querySelectorAll('.slot.joined').length === 2);
  await context.close();
});

test('a touch screen with a pointer that hovers starts with pad labels', async () => {
  const { page, context } = await open({ viewport: { width: 1280, height: 800 } }, touchScreenAndMouse);
  assert.ok(await page.evaluate(() => matchMedia('(any-pointer: coarse)').matches));
  await inputIs(page, 'pad');
  await context.close();
});

test('the game installs to the Home Screen', async () => {
  const { page, errors, context } = await open();
  const manifest = await page.evaluate(async () => {
    const link = document.querySelector('link[rel=manifest]');
    const json = await (await fetch(link.href)).json();
    const icons = await Promise.all(json.icons.map((icon) => fetch(new URL(icon.src, link.href)).then((r) => r.ok)));
    return { ...json, iconsLoad: icons.every(Boolean) };
  });
  assert.equal(manifest.display, 'fullscreen');
  assert.ok(manifest.iconsLoad, 'the icons load');
  assert.ok(await page.evaluate(() => fetch(document.querySelector('link[rel=apple-touch-icon]').href).then((r) => r.ok)));
  assert.deepEqual(errors, []);
  await context.close();
});

// Playwright drives service workers only in Chromium.
test('the game plays offline, without keeping old builds', { skip: engine !== 'chromium' }, async () => {
  const { page, errors, context } = await open();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.evaluate(async () => (await caches.open('zoomies')).put('assets/old-build.js', new Response('')));
  await page.reload();
  await page.waitForFunction(async () => !(await (await caches.open('zoomies')).match('assets/old-build.js')));
  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector('body[data-screen=join]');
  assert.deepEqual(errors, []);
  await context.close();
});

test('the installed game has no way back to the hub', async () => {
  const installed = () => {
    const matchMedia = window.matchMedia;
    window.matchMedia = (query) => (query.includes('display-mode') ? { matches: true } : matchMedia(query));
  };
  const { page, context } = await open(IPAD, installed);
  assert.doesNotMatch(await page.locator('.footer').textContent(), /hub/);
  await hold(page, 0, [BUTTON.y]);
  await page.waitForTimeout(1000);
  assert.equal(page.url(), GAME);
  await context.close();
});

test('a gamepad player does not take the touch controls away from a touch player', async () => {
  const { page, errors, context } = await open();
  await tap(page, '.slot button');
  await pressUntil(page, 0, BUTTON.a, '.slot.joined + .slot.joined');
  await tap(page, 'button[data-press=start]');
  await screenIs(page, 'select');
  await tapUntil(page, 'button[data-press=a]', 'body[data-screen=race]');
  await touch(page, '.touch-controls .stick', 100);
  await pressUntil(page, 0, BUTTON.a, 'body[data-input=pad]');
  assert.ok(await page.locator('.touch-controls .go').isVisible(), 'the touch controls stay');
  await lift(page, '.touch-controls .stick');
  await page.waitForTimeout(500);
  assert.deepEqual(errors, []);
  await context.close();
});

test('only a touch player who paused gets buttons to resume or quit', async () => {
  const { page, context } = await open();
  await tap(page, '.slot button');
  await pressUntil(page, 0, BUTTON.a, '.slot.joined + .slot.joined');
  await tap(page, 'button[data-press=start]');
  await screenIs(page, 'select');
  await pressUntil(page, 0, BUTTON.a, 'body[data-screen=race]');
  await pressUntil(page, 0, BUTTON.start, 'body[data-screen=pause]');
  assert.equal(await page.locator('.footer button').count(), 0);
  await context.close();
});

test('a mouse click does not switch to touch or join a player', async () => {
  const { page, context } = await open({ viewport: { width: 1280, height: 800 } });
  await page.locator('.slot button').first().click();
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => document.body.dataset.input), 'pad');
  assert.equal(await page.locator('.slot.joined').count(), 0);
  await context.close();
});
