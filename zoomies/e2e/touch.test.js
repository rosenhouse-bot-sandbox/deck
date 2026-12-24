import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import playwright, { devices } from 'playwright';
import { BUTTON, hold, installGamepads } from './gamepad.js';
import { GAME, HUB, startPreview } from './preview.js';
import { tapSpeakers } from './speakers.js';
import { LEVELS } from '../src/levels.js';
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

// Puts fingers down one after the other, and lifts none. Only Chromium lets a test do this.
async function pressTogether(page, ...points) {
  const phone = await page.context().newCDPSession(page);
  for (let i = 1; i <= points.length; i++) {
    await phone.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points.slice(0, i).map(([x, y], id) => ({ x, y, id })) });
  }
}

// Records whether the page ignored taps when each screen appeared.
const recordHolds = () => {
  window.held = {};
  new MutationObserver(() => (window.held[document.body.dataset.screen] ??= document.querySelector('#ui').inert)).observe(document, {
    subtree: true,
    attributeFilter: ['data-screen'],
  });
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
  assert.equal(await page.locator('button.track').count(), LEVELS.length);
  await tap(page, 'button.suggested');
  await screenIs(page, 'race');
  await page.waitForFunction(() => parseInt(document.querySelector('.speed').textContent) > 40, null, { timeout: 30000 });

  assert.ok(await page.locator('.drag-hint').isVisible());
  await drag(page, 60);
  await page.locator('.drag-hint').waitFor({ state: 'hidden' });

  await page.waitForFunction((help) => help.includes(document.querySelector('.toast-text')?.textContent), Object.values(ITEM_HELP), { timeout: 120000 });
  await page.waitForSelector('.use:not([data-item=horn])', { timeout: 120000 });
  await page.touchscreen.tap(300, 400);
  await page.waitForSelector('.use[data-item=horn]');

  await page.waitForSelector('.use:not([data-item=horn])', { timeout: 120000 });
  await page.locator('.use').dispatchEvent('pointerdown', { pointerId: 9, pointerType: 'touch' });
  await page.waitForSelector('.use[data-item=horn]');
  assert.deepEqual(errors, []);
  await context.close();
});

test('a touch player pauses, resumes and quits', async () => {
  const { page, errors, context } = await open();
  await tap(page, 'button.suggested');
  await screenIs(page, 'race');
  await page.getByRole('button', { name: 'Pause' }).tap();
  await screenIs(page, 'pause');
  await tap(page, '.primary');
  await screenIs(page, 'race');
  await tap(page, '.pause-button');
  await page.waitForTimeout(100);
  const quit = await page.locator('button:not(.primary)').boundingBox();
  for (let i = 0; i < 2; i++) await page.touchscreen.tap(quit.x + quit.width / 2, quit.y + quit.height / 2);
  await screenIs(page, 'home');
  await page.waitForTimeout(300);
  await screenIs(page, 'home');
  await tap(page, 'button.suggested');
  await screenIs(page, 'race');
  assert.deepEqual(errors, []);
  await context.close();
});

test('the pause button works while another finger steers', { skip: engine !== 'chromium' }, async () => {
  const { page, context } = await open();
  await tap(page, 'button.suggested');
  await screenIs(page, 'race');
  const { x, y, width, height } = await page.locator('.pause-button').boundingBox();
  await pressTogether(page, [300, 500], [x + width / 2, y + height / 2]);
  await screenIs(page, 'pause');
  await context.close();
});

test('a finger that the system takes away stops steering', async () => {
  const { page, context } = await open();
  await tap(page, 'button.suggested');
  await screenIs(page, 'race');
  await page.locator('.touch-surface').evaluate((node) => {
    const send = (type, clientX) => node.dispatchEvent(new PointerEvent(type, { pointerId: 7, bubbles: true, clientX, clientY: 300 }));
    send('pointerdown', 300);
    send('pointercancel', 300);
    send('pointermove', 400);
  });
  await page.waitForTimeout(500);
  assert.ok(await page.locator('.drag-hint').isVisible());
  await context.close();
});

test('a touch race has sound, and a pause is silent', async () => {
  const { page, context } = await open(IPAD, tapSpeakers);
  const loudness = () => page.evaluate(() => window.loudness());
  await tap(page, 'button.suggested');
  await screenIs(page, 'race');
  await page.waitForFunction(() => window.loudness() > 0.01);
  await tap(page, '.pause-button');
  await screenIs(page, 'pause');
  await page.waitForTimeout(800);
  assert.ok((await loudness()) < 0.001);
  await context.close();
});

test('the home screen leads back to the other games', async () => {
  const { page, context } = await open();
  await page.route(HUB, (route) => route.fulfill({ body: 'hub' }));
  await tap(page, '.hub');
  await page.waitForURL(HUB);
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
  const { page, errors, context } = await open(IPAD, recordHolds);
  const raceOneLap = async () => {
    await screenIs(page, 'race');
    await page.waitForSelector('body[data-screen=results]', { timeout: 120000 });
  };
  for (const laps of [4, 5, 1]) {
    await tap(page, '.laps');
    assert.equal(await page.locator('.laps').textContent(), `Laps: ${laps}`);
  }
  await tap(page, 'button.suggested');
  await raceOneLap();
  assert.equal(await page.evaluate(() => window.held.results), true, 'a tap meant for the race presses nothing');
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
  await page.reload();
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
  await pressUntil(page, 0, BUTTON.y, 'body[data-screen=join]');
  await inputIs(page, 'pad');
  assert.equal(page.url(), GAME);
  assert.match(await page.locator('.footer').textContent(), /touch the screen/);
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

test('a touch takes over from a gamepad that is gone', async () => {
  const { page, context } = await open();
  await pressUntil(page, 0, BUTTON.a, '.slot.joined');
  await hold(page, 0, [BUTTON.start]);
  await screenIs(page, 'select');
  await hold(page, 0, []);
  await pressUntil(page, 0, BUTTON.a, 'body[data-screen=race]');
  await page.touchscreen.tap(300, 400);
  await page.waitForTimeout(300);
  await screenIs(page, 'race');
  await page.evaluate(() => navigator.getGamepads().fill(null));
  await page.waitForTimeout(300);
  await page.touchscreen.tap(300, 400);
  await screenIs(page, 'home');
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

// WebKit leaves pictures blank when a worker takes over a page while they load.
test('the worker leaves the first visit alone', async () => {
  const { page, context } = await open();
  await page.evaluate(async () => {
    const { active } = await navigator.serviceWorker.ready;
    await new Promise((done) => {
      const check = () => active.state === 'activated' && done();
      active.addEventListener('statechange', check);
      check();
    });
  });
  assert.equal(await page.evaluate(() => navigator.serviceWorker.controller), null);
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
  const pictures = await page.evaluate(() => {
    const urls = [...document.querySelectorAll('.track')].map((track) => getComputedStyle(track).backgroundImage.match(/url\("(.*)"\)/)[1]);
    return Promise.all(urls.map((url) => fetch(url).then((response) => response.ok)));
  });
  assert.deepEqual(pictures, LEVELS.map(() => true));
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
  assert.doesNotMatch(await page.locator('.footer').textContent(), /Games/);
  await hold(page, 0, [BUTTON.y]);
  await page.waitForTimeout(1000);
  assert.equal(page.url(), GAME);
  // Arriving from a page that is not the hub changes nothing.
  await page.goto(GAME, { referer: `${HUB}elsewhere/` });
  await screenIs(page, 'home');
  assert.equal(await page.locator('.hub').count(), 0);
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

test('the way back to Games is at the top left, and stays when the app is installed from there', async () => {
  const installed = () => {
    const matchMedia = window.matchMedia;
    window.matchMedia = (query) => (query.includes('display-mode') ? { matches: true } : matchMedia(query));
  };
  const context = await browser.newContext(IPAD);
  const page = await context.newPage();
  await page.addInitScript(installed);
  await page.goto(GAME, { referer: HUB });
  await screenIs(page, 'home');
  const games = page.getByRole('button', { name: '‹ Games' });
  const { x } = await games.boundingBox();
  assert.ok(x < (await page.locator('.title').boundingBox()).x);
  await context.close();
});

// An iPad calls itself a Mac, and only its touch points give it away.
const AS_IPAD = { ...IPAD, userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.6 Safari/605.1.15' };
const touchPoints = () => Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 });
const trackpad = () => {
  const matchMedia = window.matchMedia;
  window.matchMedia = (query) => (query.startsWith('(any-') ? { matches: true } : matchMedia(query));
};

test('an iPad with a trackpad starts on the home screen', async () => {
  const { page, context } = await open(AS_IPAD, `(${trackpad})(); (${touchPoints})();`);
  await inputIs(page, 'touch');
  await screenIs(page, 'home');
  await context.close();
});

test('iPhones and iPads show no controller buttons, even with a controller', async () => {
  const { page, errors, context } = await open(AS_IPAD, touchPoints);
  const shown = () => page.locator('#ui kbd').filter({ visible: true }).count();
  await pressUntil(page, 0, BUTTON.a, '.slot.joined');
  assert.equal(await shown(), 0);
  assert.equal((await page.locator('.slot.joined .help').innerText()).trim(), 'Steering help: OFF');
  await hold(page, 0, [BUTTON.start]);
  await screenIs(page, 'select');
  await hold(page, 0, []);
  assert.equal(await shown(), 0);
  assert.equal(await page.locator('.controls').isVisible(), false);
  await pressUntil(page, 0, BUTTON.a, 'body[data-screen=race]');
  await hold(page, 0, [BUTTON.start]);
  await screenIs(page, 'pause');
  assert.equal(await shown(), 0);
  assert.deepEqual(errors, []);
  await context.close();
});

// The home screen holds taps for a moment, and the join screen must not inherit that.
test('the join screen takes taps even when it follows the home screen at once', async () => {
  const { page, context } = await open();
  await pressUntil(page, 0, BUTTON.y, 'body[data-screen=join]');
  await tap(page, '.title');
  await screenIs(page, 'home');
  await hold(page, 0, [BUTTON.y]);
  await screenIs(page, 'join');
  assert.equal(await page.locator('#ui').evaluate((ui) => ui.inert), false);
  await context.close();
});

test('an iPad player with a controller taps the footer to move on', async () => {
  const { page, errors, context } = await open(AS_IPAD, touchPoints);
  await pressUntil(page, 0, BUTTON.y, 'body[data-screen=join]');
  assert.equal((await page.locator('.slot .hint').first().innerText()).trim(), 'Join with your controller');
  await pressUntil(page, 0, BUTTON.a, '.slot.joined');
  assert.deepEqual(await page.getByRole('button').allInnerTexts().then((texts) => texts.map((text) => text.trim())), ['Pick a race', 'Games']);
  assert.equal(await page.getByText('Leave').isVisible(), false);
  const choose = (name) => page.getByRole('button', { name, exact: true }).tap({ timeout: 5000 });
  await choose('Pick a race');
  await screenIs(page, 'select');
  await choose('Back');
  await screenIs(page, 'join');
  await choose('Pick a race');
  await choose('3 laps');
  await choose('4 laps');
  await choose('Race!');
  await screenIs(page, 'race');
  await pressUntil(page, 0, BUTTON.start, 'body[data-screen=pause]');
  await choose('Keep racing');
  await screenIs(page, 'race');
  await pressUntil(page, 0, BUTTON.start, 'body[data-screen=pause]');
  await choose('Quit race');
  await screenIs(page, 'select');
  assert.deepEqual(errors, []);
  await context.close();
});

test('Games can be tapped before anyone joins', async () => {
  const { page, context } = await open(AS_IPAD, touchPoints);
  await page.route(HUB, (route) => route.fulfill({ body: 'hub' }));
  await pressUntil(page, 0, BUTTON.y, 'body[data-screen=join]');
  await page.getByRole('button', { name: 'Games' }).tap({ timeout: 5000 });
  await page.waitForURL(HUB, { timeout: 5000 });
  await context.close();
});
