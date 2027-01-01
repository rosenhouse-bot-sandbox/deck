import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { SCENES } from '../src/scenes/index.js';
import { launch } from './browser.js';
import { IPHONE, finishAll, finishedStops, goOn, mapIs, open, pick, readOn, rightOf, sceneIs, wrongs } from './player.js';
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
const opacityOf = (page, selector) => page.locator(selector).evaluate((element) => getComputedStyle(element).opacity);
const goTo = (page, id) => page.evaluate((id) => (location.hash = id), id);

test('a player makes the whole trip, tries every wrong choice, and the map remembers it', async () => {
  const { page, errors, context } = await open(browser);
  assert.equal(await finishedStops(page), `0 of ${SCENES.length} stops finished`);
  await page.getByRole('link', { name: 'Next: Red light' }).click();
  for (const scene of SCENES) {
    for (const { label, why, id } of wrongs(scene)) {
      await sceneIs(page, scene.id, 'choose');
      assert.equal(await heading(page), scene.title);
      await pick(page, label);
      await sceneIs(page, scene.id, 'oops');
      assert.equal(await heading(page), why, `${scene.id} ${id}`);
      if (scene.id === 'corner') assert.equal(await opacityOf(page, '.chosen .look'), '1');
      await readOn(page);
    }
    await sceneIs(page, scene.id, 'choose');
    for (const { label } of wrongs(scene)) {
      const button = page.getByRole('button', { name: label, exact: true });
      assert.equal(await button.isEnabled(), false, `${label} is not to be tried again`);
      assert.equal(await button.evaluate((element) => getComputedStyle(element, '::after').opacity), '1', `${label} is faded`);
    }
    await pick(page, rightOf(scene).label);
    await sceneIs(page, scene.id, 'done');
    assert.equal(await page.getByRole('status').textContent(), scene.lesson.text);
    const { source } = scene.lesson;
    assert.deepEqual(await page.locator('.source a').evaluateAll((links) => links.map(({ href, target }) => [href, target])), source ? [[source.href, '_blank']] : []);
    await page.waitForFunction(() => {
      const pictures = [...document.querySelectorAll('.pictograms :is(img, svg)')];
      return pictures.length && pictures.every((each) => each.matches('svg') || each.naturalWidth);
    });
    await goOn(page);
  }
  await mapIs(page);
  assert.equal(await finishedStops(page), `${SCENES.length} of ${SCENES.length} stops finished`);
  await page.waitForSelector('.prize');
  assert.equal(await page.locator('.badge').count(), SCENES.length);
  assert.equal(await page.getByRole('link', { name: 'Play again' }).getAttribute('href'), '#light');
  await page.reload();
  await mapIs(page);
  assert.equal(await finishedStops(page), `${SCENES.length} of ${SCENES.length} stops finished`);
  assert.equal(await page.locator('.prize').count(), 0);
  assert.deepEqual(errors, []);
  await context.close();
});

test('the scene plays, shows what each picture means, and drives on to the next stop by itself', async () => {
  const { page, errors, context } = await open(browser, { device: IPHONE, calm: false });
  // The button never stands still.
  await page.getByRole('link', { name: 'Next: Red light' }).tap({ force: true });
  await sceneIs(page, 'light', 'intro');
  await sceneIs(page, 'light', 'choose');
  for (const label of ['Drive on', 'Stop at the line']) {
    await page.waitForFunction((label) => document.querySelector('.choices button:not(.still)')?.ariaLabel === label, label, { timeout: 60000 });
  }
  await pick(page, 'Drive on');
  await sceneIs(page, 'light', 'oops');
  await page.waitForFunction(() => {
    const visible = [...document.querySelectorAll('.choices button')].filter((button) => button.checkVisibility({ visibilityProperty: true }));
    return document.querySelector('#scene').dataset.phase === 'choose' && visible.length === 1 && visible[0].ariaLabel === 'Drive on';
  });
  await sceneIs(page, 'light', 'choose');
  const mapButton = page.getByRole('link', { name: 'Map' });
  const place = await mapButton.boundingBox();
  await pick(page, 'Stop at the line');
  await sceneIs(page, 'light', 'done');
  await page.waitForSelector('.lesson:not([inert])');
  assert.deepEqual(await mapButton.boundingBox(), place);
  await goOn(page, { force: true });
  await mapIs(page);
  await sceneIs(page, SCENES[1].id, 'intro');
  await page.goBack();
  await sceneIs(page, 'light', 'intro');
  assert.deepEqual(errors, []);
  await context.close();
});

test('a tap on the introduction skips it, and chooses nothing', async () => {
  const { page, context } = await open(browser, { device: IPHONE, calm: false, at: '#light' });
  await sceneIs(page, 'light', 'intro');
  await page.waitForTimeout(900);
  await page.touchscreen.tap(200, 500);
  await sceneIs(page, 'light', 'choose');
  assert.equal(await page.locator('.chosen').count(), 0);
  await context.close();
});

// Taps at once, without waiting until the page is ready for it.
const tapNow = (page, selector) =>
  page.locator(selector).evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    document.elementFromPoint(x + width / 2, y + height / 2).click();
  });

test('a tap on the finished license puts it back on the map', async () => {
  const { page, context } = await open(browser, { device: IPHONE, init: finishAll(SCENES.slice(1).map(({ id }) => id)), at: '#light' });
  await sceneIs(page, 'light', 'choose');
  await pick(page, 'Stop at the line');
  await goOn(page);
  await page.waitForSelector('.prize');
  await tapNow(page, '.prize');
  assert.equal(await page.locator('.prize').count(), 1, 'the second tap of a double tap does nothing');
  await page.locator('.prize').tap();
  await page.waitForSelector('.prize', { state: 'detached' });
  await page.getByRole('link', { name: `Next: ${SCENES[1].name}` }).waitFor();
  await context.close();
});

test('the buttons of the lesson show only when they work', async () => {
  const { page, context } = await open(browser, { at: '#light' });
  await sceneIs(page, 'light', 'choose');
  await pick(page, 'Stop at the line');
  await sceneIs(page, 'light', 'done');
  await page.waitForSelector('.lesson:not([inert])');
  const scales = await page.evaluate(() => {
    const lesson = document.querySelector('.lesson');
    const scale = () => getComputedStyle(lesson.querySelector('.next')).scale;
    const shown = scale();
    lesson.inert = true;
    return [shown, scale()];
  });
  assert.deepEqual(scales, ['none', '0']);
  await context.close();
});

test('every stop is open from the start, and the way back leads to the map', async () => {
  const { page, context } = await open(browser);
  await page.getByRole('link', { name: 'Left turn on red', exact: true }).click();
  await sceneIs(page, 'left', 'choose');
  await page.goBack();
  await mapIs(page);
  await page.route(HUB, (route) => route.fulfill({ body: 'hub' }));
  await page.getByRole('link', { name: '‹ Games' }).click();
  await page.waitForURL(HUB);
  await context.close();
});

test('a double tap on the map button stays in the game, and the way back in the browser skips the scene that was left', async () => {
  const { page, context } = await open(browser);
  await page.getByRole('link', { name: 'Left turn on red', exact: true }).click();
  await sceneIs(page, 'left', 'choose');
  await page.getByRole('link', { name: 'Map' }).click();
  await mapIs(page);
  await tapNow(page, '.hub');
  await page.waitForTimeout(500);
  assert.equal(page.url(), `${GAME}#`);
  await page.goBack();
  await page.waitForTimeout(500);
  assert.equal(await page.locator('body').getAttribute('data-screen'), 'map');
  await context.close();
});

for (const [kind, file] of [['landscape', 'places/lake'], ['card', 'things/sign-deer'], ['picture that scenes share', 'things/deer']]) {
  test(`a lost ${kind} brings the map back, and the stop can be tried again`, async () => {
    const lose = (route) => route.abort();
    const { page, context } = await open(browser);
    const id = kind === 'landscape' ? 'corner' : 'sign';
    await page.route(`**/${file}*`, lose);
    await page.reload();
    await mapIs(page);
    const stop = page.locator(`li [data-id=${id}]`);
    await stop.click({ force: true });
    await page.waitForURL(`${GAME}#`);
    await page.waitForSelector(`li [data-id=${id}]:not(.loading)`);
    await page.unroute(`**/${file}*`, lose);
    await stop.click({ force: true });
    await sceneIs(page, id, 'choose');
    await context.close();
  });
}

test('a slow scene does not replace the one that was picked after it', async () => {
  const { page, context } = await open(browser);
  let arrive;
  const arrived = new Promise((resolve) => (arrive = resolve));
  await page.route('**/places/lake*', async (route) => {
    await arrived;
    await route.continue();
  });
  await page.locator('li [data-id=corner]').click();
  await page.waitForSelector('[data-id=corner].loading');
  await page.locator('li [data-id=left]').click();
  await sceneIs(page, 'left', 'choose');
  const landed = page.waitForResponse('**/places/lake*');
  arrive();
  await (await landed).finished();
  await page.waitForTimeout(500);
  await sceneIs(page, 'left', 'choose');
  await context.close();
});

test('the map fetches the landscape of the stop that its button leads to', async () => {
  const { page, context } = await open(browser);
  const fetched = new Set();
  page.on('request', (request) => fetched.add(request.url().match(/places\/(\w+)/)?.[1]));
  await goTo(page, 'bus');
  await sceneIs(page, 'bus', 'choose');
  await page.goBack();
  await mapIs(page);
  assert.equal(await page.getByRole('link', { name: 'Next: School bus' }).count(), 1);
  await page.waitForTimeout(300);
  assert.deepEqual([...fetched].filter((place) => place && !['coast', 'gorge'].includes(place)), []);
  await context.close();
});

test('the car still finds its stop when the screen turns while it drives', async () => {
  const { page, context } = await open(browser, { device: IPHONE, calm: false, init: finishAll(['light']) });
  await page.route('**/places/vines*', () => {}); // Never arrives, so that the map stays.
  const carAt = () => page.locator('.car').evaluate(({ style }) => style.translate);
  const { width, height } = page.viewportSize();
  await goTo(page, 'bus');
  await sceneIs(page, 'bus', 'intro');
  await goTo(page, 'drive');
  await mapIs(page);
  await page.setViewportSize({ width: height, height: width });
  await page.waitForTimeout(2500);
  const arrived = await carAt();
  await page.setViewportSize({ width, height });
  await page.setViewportSize({ width: height, height: width });
  await page.waitForTimeout(300);
  assert.equal(await carAt(), arrived);
  await context.close();
});

test('the map of a phone shows the car and its stop, however far east they are', async () => {
  const { page, context } = await open(browser, { device: IPHONE, init: finishAll(SCENES.slice(0, 4).map(({ id }) => id)) });
  const [land, ...shown] = await page.locator('.land, [data-id=train], .car').evaluateAll((all) => all.map((element) => element.getBoundingClientRect().toJSON()));
  assert.equal(shown.length, 2);
  for (const { left, right } of shown) assert.ok(left > land.left && right < land.right);
  await context.close();
});

test('the map of a phone first slides from its far side to the car', async () => {
  const { page, context } = await open(browser, {
    device: IPHONE,
    calm: false,
    init: () => addEventListener('scroll', ({ target }) => (window.farthest = Math.max(window.farthest ?? 0, target.scrollLeft)), true),
  });
  await page.waitForFunction(() => window.farthest > 40 && document.querySelector('.ground').scrollLeft === 0);
  await context.close();
});

test('a stop that is picked during the drive is not passed by', async () => {
  const { page, context } = await open(browser, { calm: false, at: '#drive' });
  await page.locator('li [data-id=left]').click({ force: true });
  await sceneIs(page, 'left', 'intro');
  await sceneIs(page, 'left', 'choose');
  await context.close();
});

test('the car faces along the road', async () => {
  const { page, context } = await open(browser);
  const direction = () => page.locator('.car').evaluate(({ style }) => style.scale);
  assert.equal(await direction(), '1');
  await goTo(page, 'line');
  await sceneIs(page, 'line', 'choose');
  await page.goBack();
  await mapIs(page);
  assert.equal(await direction(), '-1 1');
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
  await sceneIs(page, SCENES[1].id, 'choose');
  await context.close();
});
