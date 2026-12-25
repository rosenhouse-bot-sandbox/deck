import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { SPECIES } from '../src/species/index.js';
import { engine, launch } from './browser.js';
import { IPAD, fishInTank, open, paintAndRelease, savedFish, screenIs, tap } from './player.js';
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
  await screenIs(page, 'picker');
  assert.equal(await page.locator('#picker li').count(), SPECIES.length);
  await paintAndRelease(page);
  assert.equal(await fishInTank(page), '1 fish in the tank');

  await savedFish(page, 1);
  await page.reload();
  await screenIs(page, 'tank');
  assert.equal(await fishInTank(page), '1 fish in the tank');
  await tap(page, 'Paint a fish');
  await screenIs(page, 'picker');
  await tap(page, '‹ Tank');
  await screenIs(page, 'tank');
  await tap(page, 'Paint a fish');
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
  await screenIs(page, 'picker');
  assert.ok(await page.evaluate(() => window.connections.map((connection) => connection.close()).length) > 0);
  await paintAndRelease(page);
  await savedFish(page, 1);
  assert.equal(await page.locator('#notice').isVisible(), false);
  await context.close();
});

test('the game asks the browser to keep the fish', async () => {
  const { page, context } = await open(browser, {
    init: () => {
      window.asked = 0;
      StorageManager.prototype.persist = async () => (window.asked++, true);
    },
  });
  assert.equal(await page.evaluate(() => window.asked), 0);
  await paintAndRelease(page);
  await page.waitForFunction(() => window.asked === 1);
  await context.close();
});

test('taps in the tank reach the fish and the water, and have sounds', async () => {
  const { page, context } = await open(browser, {
    init: () => {
      window.tones = 0;
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) {
        window.tones++;
        return start.apply(this, args);
      };
    },
  });
  await paintAndRelease(page);
  const before = await page.evaluate(() => window.tones);
  assert.ok(before > 0, 'the picker, the pipe and the splash');
  await page.touchscreen.tap(500, 100);
  assert.ok((await page.evaluate(() => window.tones)) > before);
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
