import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { SCENES, sceneOf } from '../src/scenes/index.js';
import { SOUNDS } from '../src/sound.js';
import { engine, launch } from './browser.js';
import { IPHONE, mapIs, open, pick, sceneIs } from './player.js';
import { HUB, startPreview } from './preview.js';

const [A, B, UP, DOWN, RIGHT] = [0, 1, 12, 13, 15];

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

function connectPad() {
  const buttons = Array.from({ length: 17 }, () => ({ pressed: false }));
  const pads = [];
  navigator.getGamepads = () => pads;
  window.plugIn = () => pads.push({ index: 0, connected: true, buttons, axes: [0, 0] });
  window.hold = (button, pressed) => (buttons[button].pressed = pressed);
}

const frames = (page) => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
async function press(page, button) {
  for (const pressed of [true, false]) {
    await page.evaluate(([button, pressed]) => window.hold(button, pressed), [button, pressed]);
    await frames(page);
  }
}
const focused = (page) => page.evaluate(() => document.activeElement.ariaLabel);
const focusIs = (page, label) => page.waitForFunction((label) => document.activeElement.ariaLabel === label, label);
const hasRing = (page) => page.evaluate(() => document.activeElement.matches(':focus-visible'));

// Moves the focus to a choice, whose place is not known.
async function choose(page, label, step) {
  await page.waitForFunction(() => document.activeElement.matches('.choices button'));
  for (let i = 0; i < 3 && (await focused(page)) !== label; i++) await step(i);
  assert.equal(await focused(page), label);
}

test('a controller plays a scene, goes on, and goes back', async () => {
  const { page, errors, context } = await open(browser, { init: connectPad });
  await page.evaluate(() => window.plugIn());
  await page.waitForFunction(() => document.activeElement.matches('.go'));
  assert.equal(await hasRing(page), true);
  await press(page, A);
  await sceneIs(page, 'light', 'choose');
  await choose(page, 'Drive on', () => press(page, RIGHT));
  assert.match(await page.evaluate(() => getComputedStyle(document.activeElement).boxShadow), /^rgb\(255, 255, 255\) 0px 0px 0px 10px/);
  await press(page, A);
  await sceneIs(page, 'light', 'oops');
  await sceneIs(page, 'light', 'choose');
  await choose(page, 'Stop at the line', () => {});
  await press(page, A);
  await sceneIs(page, 'light', 'done');
  await focusIs(page, 'Next road');
  await press(page, A);
  await sceneIs(page, SCENES[1].id, 'choose');
  await press(page, B);
  await mapIs(page);
  await page.waitForFunction(() => document.activeElement.matches('.go'));
  await page.route(HUB, (route) => route.fulfill({ body: 'hub' }));
  await press(page, B).catch(() => {}); // The page may be gone before the button is up.
  await page.waitForURL(HUB);
  assert.deepEqual(errors, []);
  await context.close();
});

test('a controller that keeps pressing A plays on, and never leaves the scene', async () => {
  const { page, context } = await open(browser, { init: connectPad, at: '#light' });
  await sceneIs(page, 'light', 'choose');
  await page.evaluate(() => {
    window.plugIn();
    window.places = new Set();
    let pressed = false;
    window.mash = setInterval(() => {
      window.places.add(document.body.dataset.screen);
      window.hold(0, (pressed = !pressed));
    }, 60);
  });
  await sceneIs(page, 'light', 'done');
  assert.deepEqual(await page.evaluate(() => [...window.places]), ['scene']);
  await context.close();
});

test('a controller skips the introduction, and moves to the map button only when told to', async () => {
  const { page, context } = await open(browser, { init: connectPad, at: '#light', calm: false });
  await page.evaluate(() => window.plugIn());
  await sceneIs(page, 'light', 'intro');
  assert.equal(await focused(page), null);
  await page.waitForTimeout(900);
  await press(page, A);
  await sceneIs(page, 'light', 'choose');
  await page.waitForFunction(() => document.activeElement.matches('.choices button'));
  for (let i = 0; i < 3 && (await focused(page)) !== 'Map'; i++) await press(page, UP);
  assert.equal(await focused(page), 'Map');
  await press(page, A);
  await mapIs(page);
  await context.close();
});

test('a keyboard plays a scene, and Escape goes back', async () => {
  const { page, context } = await open(browser, { at: '#sign' });
  await sceneIs(page, 'sign', 'choose');
  await page.keyboard.press('ArrowDown');
  await choose(page, 'Deer crossing sign', () => page.keyboard.press('ArrowDown'));
  assert.equal(await hasRing(page), true);
  await page.keyboard.press('Enter');
  await sceneIs(page, 'sign', 'done');
  await page.keyboard.press('Escape');
  await mapIs(page);
  await context.close();
});

test('the choices that are left hop together to ask for a tap, but not for a controller', async () => {
  // Returns the ways in which the choices are above their places, as long as they hop.
  const watchHops = () =>
    page.evaluate(async () => {
      const heights = () => [...document.querySelectorAll('.choices button')].map((button) => button.getBoundingClientRect().y);
      const start = heights();
      const seen = new Set();
      for (const end = performance.now() + 5000; performance.now() < end; ) {
        await new Promise(requestAnimationFrame);
        seen.add(heights().map((y, i) => (start[i] - y > 1 ? 'up' : 'down')).join());
      }
      return [...seen].toSorted();
    });
  const { page, context } = await open(browser, { device: IPHONE, calm: false, init: connectPad, at: '#sign' });
  await sceneIs(page, 'sign', 'choose');
  assert.deepEqual(await watchHops(), ['down,down,down', 'up,up,up']);
  await pick(page, 'Railroad crossing sign');
  await sceneIs(page, 'sign', 'oops');
  await sceneIs(page, 'sign', 'choose');
  const labels = await page.locator('.choices button').evaluateAll((buttons) => buttons.map(({ ariaLabel }) => ariaLabel));
  assert.deepEqual(await watchHops(), ['down,down,down', labels.map((label) => (label === 'Railroad crossing sign' ? 'down' : 'up')).join()].toSorted());
  await page.evaluate(() => window.plugIn());
  await page.waitForFunction(() => document.activeElement.matches('.choices button'));
  assert.deepEqual(await watchHops(), ['down,down,down']);
  await context.close();
});

test('a tap counts while another finger rests on the screen, and when the finger slides', { skip: engine !== 'chromium' && 'only Chromium can press with two fingers here' }, async () => {
  const { page, context } = await open(browser, { device: IPHONE, at: '#light' });
  await sceneIs(page, 'light', 'choose');
  const button = page.getByRole('button', { name: 'Stop at the line' });
  await page.waitForSelector('.choices:not([inert])', { state: 'attached' });
  const { x, y, width, height } = await button.boundingBox();
  const fingers = await context.newCDPSession(page);
  const touch = (type, ...touchPoints) => fingers.send('Input.dispatchTouchEvent', { type, touchPoints });
  const [resting, tapping] = [{ x: 3, y: 300, id: 1 }, { x: x + width / 2, y: y + height / 2, id: 2 }];
  await touch('touchStart', resting);
  await touch('touchStart', resting, tapping);
  const slid = { ...tapping, x: tapping.x + 24 };
  await touch('touchMove', resting, slid);
  await touch('touchEnd', slid);
  await sceneIs(page, 'light', 'done');
  await context.close();
});

const listen = () => {
  window.tones = [];
  window.OscillatorNode = class extends OscillatorNode {
    constructor(context, options) {
      super(context, options);
      window.tones.push(options.frequency);
    }
  };
};

test('a tap turns on the sound', async () => {
  const { page, context } = await open(browser, { init: listen, at: '#light' });
  await sceneIs(page, 'light', 'choose');
  await pick(page, 'Stop at the line');
  await sceneIs(page, 'light', 'done');
  assert.ok((await page.evaluate(() => window.tones.length)) > 0);
  await context.close();
});

for (const id of ['siren', 'train']) {
  test(`a scene starts with its sound: ${id}`, async () => {
    const { page, context } = await open(browser, { init: listen });
    await page.getByRole('link', { name: sceneOf(id).name, exact: true }).click();
    await sceneIs(page, id, 'choose');
    const heard = await page.evaluate(() => window.tones);
    assert.deepEqual(heard.slice(0, SOUNDS[id].length), SOUNDS[id].map(({ from }) => from));
    await context.close();
  });
}

test('the picture that a keyboard points at plays, and the others wait', async () => {
  const { page, context } = await open(browser, { at: '#light', calm: false });
  await sceneIs(page, 'light', 'choose');
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.activeElement.matches('.choices button'));
  const label = await focused(page);
  await page.waitForSelector(`.choices button[aria-label="${label}"]:not(.still)`);
  for (let i = 0; i < 20; i++) {
    assert.equal(await page.locator('.choices button:not(.still)').evaluateAll((buttons, label) => buttons.every(({ ariaLabel }) => ariaLabel === label), label), true);
    await page.waitForTimeout(200);
  }
  await context.close();
});

test('an installed game has no way back to the hub, which is outside of it', async () => {
  const install = () => {
    const real = window.matchMedia.bind(window);
    window.matchMedia = (query) => (query.includes('display-mode') ? { matches: true } : real(query));
  };
  const { page, context } = await open(browser, { init: install });
  await mapIs(page);
  assert.equal(await page.getByRole('link', { name: '‹ Games' }).count(), 0);
  const before = page.url();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  assert.equal(page.url(), before);
  await context.close();
});
