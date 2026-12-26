import { devices } from 'playwright';
import { collectErrors } from './browser.js';
import { GAME } from './preview.js';

const { defaultBrowserType, ...ipad } = devices['iPad Pro 11 landscape'];
// Software rendering is too slow for the iPad's many pixels, and for waiting for the pipe in every test.
export const IPAD = { ...ipad, deviceScaleFactor: 0.4, reducedMotion: 'reduce' };
export const RELEASE = 'Release into the tank';
export const PAINT_ALL = Array.from({ length: 12 }, (_, i) => [i % 2 ? 1.05 : -0.05, i / 11]);

export async function open(browser, { device = IPAD, init = () => {}, referer } = {}) {
  const context = await browser.newContext(device);
  const page = await context.newPage();
  await page.addInitScript(init);
  const errors = collectErrors(page);
  await page.goto(GAME, { referer });
  await page.waitForSelector('body[data-screen]');
  return { page, errors, context };
}

export const screenIs = (page, name) => page.waitForSelector(`body[data-screen=${name}]`, { timeout: 60000 });
export const tap = (page, name, role = 'button') => page.getByRole(role, { name, exact: true }).tap();
export const choose = (page, name) => tap(page, name, 'radio');
export const fishInTank = (page) => page.getByRole('status').textContent();

export async function openPicker(page) {
  await screenIs(page, 'tank');
  await tap(page, 'Add a fish');
  await screenIs(page, 'picker');
}

// Picks a fish, from the tank or from the picker.
export async function pick(page, name = 'Rainbow Parrotfish') {
  if ((await page.evaluate(() => document.body.dataset.screen)) !== 'picker') await openPicker(page);
  await tap(page, name);
  await screenIs(page, 'easel');
  await page.locator('.fish').evaluate((fish) => Promise.all(fish.getAnimations().map(({ finished }) => finished)));
}

// Sends made-up touches, each `[type, finger, ...path]`. The path has fractions of the fish's box, and a move may have
// several, as when the browser is slower than the finger.
export const touch = (page, ...touches) =>
  page.locator('.board').evaluate((board, touches) => {
    const box = document.querySelector('.fish').getBoundingClientRect();
    // Made-up fingers cannot be captured.
    board.setPointerCapture = () => {};
    for (const [type, finger, ...path] of touches) {
      const events = path.map(([x, y]) => new PointerEvent(type, { pointerId: finger + 5, pointerType: 'touch', bubbles: true, clientX: box.x + x * box.width, clientY: box.y + y * box.height }));
      const last = events.at(-1);
      last.getCoalescedEvents = () => events;
      board.dispatchEvent(last);
    }
  }, touches);

// Drags fingers over the fish, all at once.
export function drag(page, ...paths) {
  const all = (type, i) => paths.map((path, finger) => [type, finger, path.at(i) ?? path.at(-1)]);
  const longest = Math.max(...paths.map(({ length }) => length));
  return touch(page, ...all('pointerdown', 0), ...Array.from({ length: longest - 1 }, (_, i) => all('pointermove', i + 1)).flat(), ...all('pointerup', -1));
}

export async function paintAndRelease(page, name) {
  await pick(page, name);
  await drag(page, PAINT_ALL);
  await tap(page, RELEASE);
  await screenIs(page, 'tank');
}

// Returns the fish in the browser's storage, once there are as many as `count`.
export const savedFish = (page, count) =>
  page.evaluateHandle(async (count) => {
    const result = (request) => new Promise((resolve) => (request.onsuccess = () => resolve(request.result)));
    const database = await result(indexedDB.open('paint-a-fish'));
    for (;;) {
      const all = await result(database.transaction('fish').objectStore('fish').getAll());
      if (all.length === count) return all;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }, count);

// Returns how much of a part of the page is green, from 0 to 1.
export async function greenPart(page, clip) {
  const picture = await page.screenshot({ clip });
  const eye = await page.context().newPage();
  const part = await eye.evaluate(async (base64) => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
    const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    const { data } = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
    let count = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i + 1] > data[i] + 30 && data[i + 1] > data[i + 2] + 8) count++;
    return (count * 4) / data.length;
  }, picture.toString('base64'));
  await eye.close();
  return part;
}
