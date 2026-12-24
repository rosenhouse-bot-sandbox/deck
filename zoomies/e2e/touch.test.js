import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import playwright, { devices } from 'playwright';
import { BUTTON, hold, installGamepads } from './gamepad.js';
import { GAME, startPreview } from './preview.js';
import { ITEM_HELP } from '../src/messages.js';

// CI also runs this file in WebKit, the engine of every iPad and iPhone browser.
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
  await page.waitForSelector('body[data-screen]');
  return { page, errors, context };
}

const screenIs = (page, name) => page.waitForSelector(`body[data-screen=${name}]`);
const inputIs = (page, mode) => page.waitForSelector(`body[data-input=${mode}]`);
const tap = (page, selector) => page.locator(selector).filter({ visible: true }).first().tap();

// Like a Steam Deck, whose trackpads hover.
const touchScreenAndMouse = () => {
  const matchMedia = window.matchMedia;
  window.matchMedia = (query) => (query === '(any-pointer: coarse)' ? { matches: true } : matchMedia(query));
};

const trackIs = (page, id) => page.waitForSelector(`button.suggested[data-level=${id}]`);

// Drags a finger across the middle of the screen.
const drag = (page, dx) =>
  page.locator('.touch-surface').evaluate((node, dx) => {
    const x = innerWidth / 2;
    const send = (type, clientX) => node.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', bubbles: true, clientX, clientY: 300 }));
    send('pointerdown', x);
    send('pointermove', x + dx);
    send('pointerup', x + dx);
  }, dx);

// Software rendering makes game time run slower than the clock, so this presses a gamepad button until `done` shows.
async function pressUntil(page, index, button, done) {
  for (let i = 0; i < 50 && !(await page.locator(done).count()); i++) {
    await hold(page, index, [button]);
    await page.waitForTimeout(300);
    await hold(page, index, []);
    await page.waitForTimeout(300);
  }
  await page.waitForSelector(done);
}

test('one tap starts a race, which plays by touch', async () => {
  const { page, errors, context } = await open();
  await screenIs(page, 'home');
  assert.equal(await page.locator('button.track').count(), 5);
  await tap(page, 'button.suggested');
  await screenIs(page, 'race');
  await page.waitForFunction(() => parseInt(document.querySelector('.speed').textContent) > 40, null, { timeout: 30000 });

  assert.ok(await page.locator('.drag-hint').isVisible());
  await drag(page, 60);
  await page.locator('.drag-hint').waitFor({ state: 'hidden' });

  await page.waitForSelector('.use:not([data-item=horn])', { timeout: 60000 });
  await page.waitForFunction((help) => help.includes(document.querySelector('.toast-text')?.textContent), Object.values(ITEM_HELP));
  await page.touchscreen.tap(300, 400);
  await page.waitForSelector('.use[data-item=horn]');
  assert.deepEqual(errors, []);
  await context.close();
});

test('a touch player pauses, resumes and quits', async () => {
  const { page, errors, context } = await open();
  await tap(page, 'button.suggested');
  await screenIs(page, 'race');
  await tap(page, '.pause-button');
  await screenIs(page, 'pause');
  await tap(page, '.primary');
  await screenIs(page, 'race');
  await tap(page, '.pause-button');
  await tap(page, 'button:not(.primary)');
  await screenIs(page, 'home');
  assert.deepEqual(errors, []);
  await context.close();
});

test('a race pauses when the game goes out of sight', async () => {
  const { page, context } = await open();
  await tap(page, 'button.suggested');
  await screenIs(page, 'race');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await screenIs(page, 'pause');
  await context.close();
});

test('the results lead to the next track, the same track or all tracks', async () => {
  const { page, errors, context } = await open();
  const raceOneLap = async () => {
    await screenIs(page, 'race');
    await page.waitForSelector('body[data-screen=results] .choices[inert]', { timeout: 120000 });
    await page.waitForSelector('.choices:not([inert])');
  };
  for (const laps of [4, 5, 1]) {
    await tap(page, '.laps');
    assert.equal(await page.locator('.laps').textContent(), `Laps: ${laps}`);
  }
  await tap(page, 'button.suggested');
  await raceOneLap();
  assert.equal(await page.locator('.place.human .name').textContent(), 'You');
  await trackIs(page, 'dunes');
  await tap(page, '.choices button:has-text("Race again")');
  await raceOneLap();
  await trackIs(page, 'dunes');
  await tap(page, 'button.suggested');
  await raceOneLap();
  await trackIs(page, 'lagoon');
  await tap(page, '.choices button:has-text("All tracks")');
  await screenIs(page, 'home');
  await trackIs(page, 'lagoon');
  assert.deepEqual(errors, []);
  await context.close();
});

test('the game remembers the last track and the laps', async () => {
  const { page, context } = await open();
  await tap(page, '.laps');
  await tap(page, 'button[data-level=peaks]');
  await screenIs(page, 'race');
  await page.reload();
  await trackIs(page, 'peaks');
  assert.equal(await page.locator('.laps').textContent(), 'Laps: 4');
  await context.close();
});

test('a gamepad press opens the join screen, and a touch goes back', async () => {
  const { page, errors, context } = await open();
  await screenIs(page, 'home');
  await pressUntil(page, 0, BUTTON.b, 'body[data-screen=join]');
  await inputIs(page, 'pad');
  await tap(page, '.title');
  await screenIs(page, 'home');
  await inputIs(page, 'touch');
  await page.waitForTimeout(500);
  await screenIs(page, 'home');

  await pressUntil(page, 0, BUTTON.a, '.slot.joined');
  await tap(page, '.title');
  await page.waitForTimeout(500);
  await screenIs(page, 'join');
  assert.deepEqual(errors, []);
  await context.close();
});

test('a gamepad press does not end a touch race', async () => {
  const { page, context } = await open();
  await tap(page, 'button.suggested');
  await screenIs(page, 'race');
  await hold(page, 0, [BUTTON.a]);
  await page.waitForTimeout(1000);
  await screenIs(page, 'race');
  await context.close();
});

test('a touch screen with a pointer that hovers starts with gamepads', async () => {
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
  assert.equal(manifest.orientation, 'any');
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
  await screenIs(page, 'home');
  const pictures = await page.evaluate(() =>
    Promise.all([...document.querySelectorAll('.track')].map(({ dataset }) => fetch(`./tracks/${dataset.level}.webp`).then((response) => response.ok))),
  );
  assert.deepEqual(pictures, Array(5).fill(true));
  assert.deepEqual(errors, []);
  await context.close();
});

test('the installed game has no way back to the hub', async () => {
  const installed = () => {
    const matchMedia = window.matchMedia;
    window.matchMedia = (query) => (query.includes('display-mode') ? { matches: true } : matchMedia(query));
  };
  const { page, context } = await open(IPAD, installed);
  await screenIs(page, 'home');
  assert.equal(await page.locator('.hub').count(), 0);
  await pressUntil(page, 0, BUTTON.b, 'body[data-screen=join]');
  assert.doesNotMatch(await page.locator('.footer').textContent(), /hub/);
  await hold(page, 0, [BUTTON.y]);
  await page.waitForTimeout(1000);
  assert.equal(page.url(), GAME);
  await context.close();
});

test('a mouse click does not switch to touch', async () => {
  const { page, context } = await open({ viewport: { width: 1280, height: 800 } });
  await page.locator('.title').click();
  await page.waitForTimeout(300);
  await screenIs(page, 'join');
  await inputIs(page, 'pad');
  await context.close();
});
