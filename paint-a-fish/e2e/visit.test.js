import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { SPECIES } from '../src/species/index.js';
import { engine, launch } from './browser.js';
import { IPAD, PAINT_ALL, drag, fishInTank, greenPart, open, openPicker, paintAndRelease, pick, savedFish, screenIs, tap } from './player.js';
import { HUB, startPreview } from './preview.js';

let stopPreview;
let browser;

before(async () => {
  stopPreview = await startPreview();
  browser = await launch();
});
after(async () => {
  await browser?.close();
  stopPreview?.();
});

test('a child picks a fish, paints it, and finds it in the tank on every visit', async () => {
  const { page, errors, context } = await open(browser, { device: { ...IPAD, reducedMotion: 'no-preference' } });
  assert.equal(await fishInTank(page), '0 fish in the tank');
  await openPicker(page);
  assert.equal(await page.locator('#picker li').count(), SPECIES.length);
  await paintAndRelease(page);
  assert.equal(await fishInTank(page), '1 fish in the tank');

  await savedFish(page, 1);
  await page.reload();
  await screenIs(page, 'tank');
  assert.equal(await fishInTank(page), '1 fish in the tank');
  await openPicker(page);
  await tap(page, '‹ Tank');
  await paintAndRelease(page, 'Tiger Shark');
  await savedFish(page, 2);
  await page.reload();
  await screenIs(page, 'tank');
  assert.equal(await fishInTank(page), '2 fish in the tank');
  assert.deepEqual(errors, []);
  await context.close();
});

test('the game goes on when nothing can be saved, and says so', async () => {
  const { page, context } = await open(browser, {
    init: () => {
      IDBFactory.prototype.open = () => {
        throw new DOMException('blocked', 'SecurityError');
      };
    },
  });
  const notice = page.locator('#notice');
  assert.match(await notice.textContent(), /cannot be saved/);
  assert.equal(await notice.isVisible(), true);
  await paintAndRelease(page);
  assert.equal(await fishInTank(page), '1 fish in the tank');
  await notice.filter({ hasText: 'could not be saved' }).waitFor();
  await context.close();
});

test('the game says so when a fish does not fit in the storage, and stops saying it after a while', async () => {
  const { page, context } = await open(browser, {
    init: () => {
      const { add } = IDBObjectStore.prototype;
      IDBObjectStore.prototype.add = function (...args) {
        add.apply(this, args);
        this.transaction.abort();
      };
    },
  });
  await page.clock.install();
  await paintAndRelease(page);
  const notice = page.locator('#notice');
  await notice.filter({ hasText: 'could not be saved' }).waitFor();
  await page.clock.fastForward(8000);
  assert.equal(await notice.isVisible(), false);
  await context.close();
});

test('fish that the game does not know or cannot read do not keep it from starting', async () => {
  const { page, errors, context } = await open(browser);
  await paintAndRelease(page);
  await savedFish(page, 1);
  await page.evaluate(async () => {
    const request = indexedDB.open('paint-a-fish');
    await new Promise((resolve) => (request.onsuccess = resolve));
    const fish = request.result.transaction('fish', 'readwrite').objectStore('fish');
    fish.add({ species: 'unicornfish', image: new ArrayBuffer(8) });
    fish.add({ species: 'drum', image: new ArrayBuffer(8) });
    await new Promise((resolve) => (fish.transaction.oncomplete = resolve));
  });
  const warned = page.waitForEvent('console', (message) => message.type() === 'warning');
  await page.reload();
  await screenIs(page, 'tank');
  assert.equal(await fishInTank(page), '2 fish in the tank');
  await warned;
  assert.deepEqual(errors, []);
  await context.close();
});

test('the plus calls for attention only while the tank is empty', async () => {
  const { page, context } = await open(browser);
  const ring = () => page.locator('.new').evaluate((button) => getComputedStyle(button, '::after').content);
  assert.equal(await ring(), '""');
  await paintAndRelease(page);
  assert.equal(await ring(), 'none');
  await context.close();
});

test('a double tap goes only one screen on', async () => {
  const { page, context } = await open(browser);
  const doubleTap = async (selector) => {
    const { x, y, width, height } = await page.locator(selector).boundingBox();
    for (let i = 0; i < 2; i++) await page.touchscreen.tap(x + width / 2, y + height / 2);
  };
  const settled = (name) => page.waitForFunction((name) => document.body.dataset.screen === name && !document.getElementById(name).inert, name);
  await settled('tank');
  await doubleTap('.new');
  await settled('picker');
  await doubleTap('li:nth-child(6)');
  await settled('easel');
  assert.equal(await page.locator('.release').evaluate(({ inert }) => inert), true, 'nothing is painted yet');
  await drag(page, PAINT_ALL);
  await doubleTap('#easel .back');
  await screenIs(page, 'picker');
  await context.close();
});

test('the buttons of a tank appear when the view is there', async () => {
  const { page, context } = await open(browser, { device: { ...IPAD, reducedMotion: 'no-preference' } });
  await screenIs(page, 'tank');
  const press = (selector) => page.evaluate((selector) => (document.querySelector(selector).click(), document.body.dataset.screen), selector);
  assert.equal(await press('.new'), 'moving');
  assert.equal(await page.locator('button').filter({ visible: true }).count(), 0);
  await screenIs(page, 'picker');
  assert.equal(await press('#picker .back'), 'moving');
  await screenIs(page, 'tank');
  await context.close();
});

test('with less motion, the fish is in the tank as soon as it is done', async () => {
  const { page, context } = await open(browser);
  await pick(page);
  await drag(page, PAINT_ALL);
  assert.equal(await page.evaluate(() => (document.querySelector('.release').click(), document.body.dataset.screen)), 'tank');
  await context.close();
});

// iPads do this to apps in the background.
test('fish are saved after the system drops the connection to the storage', async () => {
  const { page, context } = await open(browser, {
    init: () => {
      window.connections = [];
      const open = IDBFactory.prototype.open;
      IDBFactory.prototype.open = function (...args) {
        const request = open.apply(this, args);
        request.addEventListener('success', () => window.connections.push(request.result));
        return request;
      };
    },
  });
  await screenIs(page, 'tank');
  assert.ok(await page.evaluate(() => window.connections.map((connection) => connection.close()).length) > 0);
  await paintAndRelease(page);
  await savedFish(page, 1);
  assert.equal(await page.locator('#notice').isVisible(), false);
  await context.close();
});

test('the game asks the browser to keep the fish', async () => {
  const { page, errors, context } = await open(browser, {
    init: () => {
      window.asked = 0;
      StorageManager.prototype.persist = async () => {
        window.asked++;
        throw new TypeError('no');
      };
    },
  });
  assert.equal(await page.evaluate(() => window.asked), 0);
  await paintAndRelease(page);
  await page.waitForFunction(() => window.asked === 1);
  assert.equal(await page.locator('#notice').isVisible(), false, 'the fish is saved even if the browser refuses');
  assert.deepEqual(errors, []);
  await context.close();
});

const countTones = () => {
  window.tones = 0;
  const start = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (...args) {
    window.tones++;
    return start.apply(this, args);
  };
};

test('painting and taps in the tank have sounds', async () => {
  const { page, context } = await open(browser, { init: countTones });
  await paintAndRelease(page);
  const before = await page.evaluate(() => window.tones);
  assert.ok(before > 0, 'the picker, the pipe and the splash');
  await page.touchscreen.tap(500, 100);
  const after = await page.evaluate(() => window.tones);
  assert.ok(after > before);
  await page.mouse.move(500, 100);
  await page.mouse.down();
  assert.ok((await page.evaluate(() => window.tones)) > after, 'before the finger lifts');
  await context.close();
});

// Where the kelp is on the screen of a phone at first.
const KELP = 140;
async function kelpIsAt(page, x) {
  const deadline = Date.now() + 30000;
  while ((await greenPart(page, { x: x - 20, y: 250, width: 40, height: 200 })) < 0.15) assert.ok(Date.now() < deadline, `the kelp comes to ${x}`);
}
const PHONE = { ...IPAD, viewport: { width: 390, height: 664 }, screen: { width: 390, height: 664 } };

test('on an upright screen, a finger drags the tank, and a tap still plays with it', async () => {
  const { page, context } = await open(browser, { device: PHONE, init: countTones });
  await screenIs(page, 'tank');
  // The first tap turns the sound on.
  await page.touchscreen.tap(200, 100);
  await page.touchscreen.tap(200, 100);
  const tones = await page.evaluate(() => window.tones);
  assert.ok(tones > 0, 'a tap has a sound');

  await kelpIsAt(page, KELP);
  await page.mouse.move(100, 200);
  await page.mouse.down();
  await page.mouse.move(250, 210, { steps: 5 });
  await kelpIsAt(page, KELP + 150);
  await page.mouse.up();
  await page.mouse.down();
  await page.mouse.move(250, 300);
  await page.mouse.up();
  assert.equal(await page.evaluate(() => window.tones), tones, 'a drag is not a tap');
  await context.close();
});

// Sends made-up touches to the tank, each `[type, finger, x, y]`. Returns how many tones have played.
const touchTank = (page, ...touches) =>
  page.evaluate((touches) => {
    for (const [type, pointerId, clientX, clientY = 200] of touches) {
      document.querySelector('#sea').dispatchEvent(new PointerEvent(type, { pointerId, clientX, clientY, bubbles: true }));
    }
    return window.tones;
  }, touches);

test('on an upright screen, fingers share the tank', async () => {
  const { page, context } = await open(browser, { device: PHONE, init: countTones });
  await screenIs(page, 'tank');
  await page.touchscreen.tap(200, 100);
  const silent = await touchTank(page, ['pointerdown', 5, 100], ['pointerdown', 6, 200], ['pointermove', 5, 250], ['pointermove', 6, 350]);
  await kelpIsAt(page, KELP + 150);
  await touchTank(page, ['pointerup', 5, 250], ['pointermove', 6, 200]);
  await kelpIsAt(page, KELP);
  await touchTank(page, ['pointercancel', 6, 200], ['pointerdown', 7, 100], ['pointercancel', 7, 100]);
  assert.equal(await touchTank(page, ['pointerdown', 8, 100], ['pointermove', 8, 250]), silent, 'no finger has tapped');
  await kelpIsAt(page, KELP + 150);

  const tapped = await touchTank(page, ['pointerup', 8, 250], ['pointerdown', 9, 100], ['pointermove', 9, 106, 206], ['pointerup', 9, 106, 206]);
  assert.ok(tapped > silent, 'a finger that hardly moves taps');
  await touchTank(page, ['pointerdown', 10, 100]);
  await tap(page, 'Add a fish');
  await screenIs(page, 'picker');
  const picking = await touchTank(page);
  assert.equal(await touchTank(page, ['pointerup', 10, 100]), picking, 'the tank is out of reach');
  await context.close();
});

test('on an upright screen, the view drifts on after the last finger lifts', async () => {
  const { page, context } = await open(browser, { device: { ...PHONE, reducedMotion: 'no-preference' } });
  await screenIs(page, 'tank');
  await touchTank(page, ['pointerdown', 5, 380], ['pointermove', 5, 0], ['pointerdown', 6, 200]);
  await kelpIsAt(page, KELP);
  await touchTank(page, ['pointerup', 5, 0]);
  await page.waitForTimeout(4000);
  await kelpIsAt(page, KELP);
  await touchTank(page, ['pointerup', 6, 200]);
  await kelpIsAt(page, KELP + 80);
  await context.close();
});

test('the way back to Games is a tap away', async () => {
  const { page, context } = await open(browser);
  await page.route(HUB, (route) => route.fulfill({ body: 'hub' }));
  await page.getByRole('link', { name: '‹ Games' }).tap();
  await page.waitForURL(HUB);
  await context.close();
});

const installed = () => {
  const matchMedia = window.matchMedia;
  window.matchMedia = (query) => (query.includes('display-mode') ? { matches: true } : matchMedia.call(window, query));
};

test('the installed game links to Games only when it was opened from there', async () => {
  for (const [referer, links] of [[undefined, 0], [`${HUB}elsewhere/`, 0], [HUB, 1]]) {
    const { page, context } = await open(browser, { init: installed, referer });
    assert.equal(await page.getByRole('link', { name: '‹ Games' }).count(), links);
    await context.close();
  }
});

test('the game installs to the Home Screen', async () => {
  const { page, errors, context } = await open(browser);
  const manifest = await page.evaluate(async () => {
    const link = document.querySelector('link[rel=manifest]');
    const json = await (await fetch(link.href)).json();
    const pictures = [...json.icons.map(({ src }) => new URL(src, link.href)), document.querySelector('link[rel=apple-touch-icon]').href];
    return { ...json, picturesLoad: (await Promise.all(pictures.map((url) => fetch(url)))).every(({ ok }) => ok) };
  });
  assert.equal(manifest.display, 'fullscreen');
  assert.ok(manifest.picturesLoad);
  assert.deepEqual(errors, []);
  await context.close();
});

// Playwright drives service workers only in Chromium.
test('the game plays offline, and has its fish', { skip: engine !== 'chromium' }, async () => {
  const { page, errors, context } = await open(browser);
  await paintAndRelease(page);
  await savedFish(page, 1);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await screenIs(page, 'tank');
  assert.equal(await fishInTank(page), '1 fish in the tank');
  assert.deepEqual(errors, []);
  await context.close();
});
