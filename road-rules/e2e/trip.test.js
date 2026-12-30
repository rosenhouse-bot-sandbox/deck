import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { SCENES } from '../src/scenes/index.js';
import { launch } from './browser.js';
import { IPHONE, finishedStops, goOn, mapIs, open, pick, rightOf, sceneIs, wrongs } from './player.js';
import { GAME, HUB, startPreview } from './preview.js';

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

const heading = (page) => page.locator('#scene h1').textContent();

test('a player makes the whole trip, tries every wrong choice, and the map remembers it', async () => {
  const { page, errors, context } = await open(browser);
  assert.equal(await finishedStops(page), '0 of 6 stops finished');
  await page.getByRole('link', { name: 'Next: Red light' }).click();
  for (const scene of SCENES) {
    for (const { label, why, id } of wrongs(scene)) {
      await sceneIs(page, scene.id, 'choose');
      assert.equal(await heading(page), scene.title);
      await pick(page, label);
      await sceneIs(page, scene.id, 'oops');
      assert.equal(await heading(page), why ?? scene.title, `${scene.id} ${id}`);
    }
    await sceneIs(page, scene.id, 'choose');
    for (const { label } of wrongs(scene)) assert.equal(await page.getByRole('button', { name: label, exact: true }).isEnabled(), false, `${label} is not to be tried again`);
    await pick(page, rightOf(scene).label);
    await sceneIs(page, scene.id, 'done');
    assert.equal(await page.getByRole('status').textContent(), scene.lesson.text);
    if (scene !== SCENES.at(-1)) await goOn(page);
  }
  await page.getByRole('link', { name: 'Map' }).click();
  await mapIs(page);
  assert.equal(await finishedStops(page), '6 of 6 stops finished');
  await page.reload();
  await mapIs(page);
  assert.equal(await finishedStops(page), '6 of 6 stops finished');
  assert.deepEqual(errors, []);
  await context.close();
});

test('the scene plays, shows what each picture means, and drives on to the next stop by itself', async () => {
  const { page, errors, context } = await open(browser, { device: IPHONE, calm: false });
  // The button never stands still.
  await page.getByRole('link', { name: 'Next: Red light' }).tap({ force: true });
  await sceneIs(page, 'light', 'intro');
  await sceneIs(page, 'light', 'choose');
  const playing = () => page.waitForFunction(() => document.querySelector('.playing')?.ariaLabel);
  const first = await (await playing()).jsonValue();
  await page.waitForFunction((first) => (document.querySelector('.playing')?.ariaLabel ?? first) !== first, first, { timeout: 60000 });
  await pick(page, 'Drive on');
  await sceneIs(page, 'light', 'oops');
  await page.waitForSelector('.mistake');
  await sceneIs(page, 'light', 'choose');
  await pick(page, 'Stop at the line');
  await sceneIs(page, 'light', 'done');
  await goOn(page, { force: true });
  await mapIs(page);
  await sceneIs(page, 'bus', 'intro');
  assert.deepEqual(errors, []);
  await context.close();
});

test('a tap on the introduction skips it, and chooses nothing', async () => {
  const { page, context } = await open(browser, { device: IPHONE, calm: false, at: '#light' });
  await sceneIs(page, 'light', 'intro');
  await page.touchscreen.tap(200, 500);
  await sceneIs(page, 'light', 'choose');
  assert.equal(await page.locator('.chosen').count(), 0);
  await context.close();
});

test('every stop is open from the start, and the way back leads to the map', async () => {
  const { page, context } = await open(browser);
  await page.getByRole('link', { name: 'Left turn', exact: true }).click();
  await sceneIs(page, 'left', 'choose');
  await page.goBack();
  await mapIs(page);
  await page.route(HUB, (route) => route.fulfill({ body: 'hub' }));
  await page.getByRole('link', { name: '‹ Games' }).click();
  await page.waitForURL(HUB);
  await context.close();
});

test('a lost picture brings the map back, and the stop can be tried again', async () => {
  const { page, context } = await open(browser);
  await page.route('**/places/lake*', (route) => route.abort());
  const stop = page.getByRole('link', { name: 'Corner without signs', exact: true });
  await stop.click();
  await page.waitForURL(`${GAME}#`);
  await page.unroute('**/places/lake*');
  await stop.click();
  await sceneIs(page, 'corner', 'choose');
  await context.close();
});

test('the game plays on when nothing can be saved', async () => {
  const { page, context } = await open(browser, {
    init: () => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }),
    at: '#light',
  });
  await sceneIs(page, 'light', 'choose');
  await pick(page, 'Stop at the line');
  await sceneIs(page, 'light', 'done');
  await goOn(page);
  await sceneIs(page, 'bus', 'choose');
  await context.close();
});
