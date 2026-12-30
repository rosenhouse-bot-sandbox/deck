import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launch } from './browser.js';
import { IPHONE, mapIs, open, sceneIs } from './player.js';
import { HUB, startPreview } from './preview.js';

const [A, B, DOWN, RIGHT] = [0, 1, 13, 15];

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
  await press(page, A);
  await sceneIs(page, 'light', 'oops');
  await sceneIs(page, 'light', 'choose');
  await choose(page, 'Stop at the line', () => {});
  await press(page, A);
  await sceneIs(page, 'light', 'done');
  assert.equal(await focused(page), 'Next road');
  await press(page, A);
  await sceneIs(page, 'bus', 'choose');
  await press(page, B);
  await mapIs(page);
  await page.route(HUB, (route) => route.fulfill({ body: 'hub' }));
  await press(page, B).catch(() => {}); // The page may be gone before the button is up.
  await page.waitForURL(HUB);
  assert.deepEqual(errors, []);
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

test('the hand shows a finger what to do, but not a controller', async () => {
  const { page, context } = await open(browser, { device: IPHONE, init: connectPad, at: '#sign' });
  const hand = page.locator('.pointer.shown');
  await sceneIs(page, 'sign', 'choose');
  await hand.waitFor();
  await page.evaluate(() => window.plugIn());
  await hand.waitFor({ state: 'detached' });
  await press(page, DOWN);
  assert.equal(await hand.count(), 0);
  await page.locator('#scene h1').tap();
  await hand.waitFor();
  await context.close();
});
