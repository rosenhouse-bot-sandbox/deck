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

export async function pick(page, name = 'Rainbow Parrotfish') {
  await tap(page, name);
  await screenIs(page, 'easel');
  await page.locator('.fish').evaluate((fish) => Promise.all(fish.getAnimations().map(({ finished }) => finished)));
}

// Drags fingers over the fish, each along points given as fractions of the fish's box.
export const drag = (page, ...paths) =>
  page.locator('.board').evaluate((board, paths) => {
    const box = document.querySelector('.fish').getBoundingClientRect();
    const send = (type, i) => ([x, y], pointerId) => {
      const event = new PointerEvent(type, { pointerId: pointerId + 5, pointerType: 'touch', bubbles: true, clientX: box.x + x * box.width, clientY: box.y + y * box.height });
      event.getCoalescedEvents = () => [event];
      board.dispatchEvent(event);
    };
    // Made-up fingers cannot be captured.
    board.setPointerCapture = () => {};
    const steps = Math.max(...paths.map((path) => path.length));
    paths.map((path) => path[0]).forEach(send('pointerdown'));
    for (let i = 1; i < steps; i++) paths.map((path) => path[i] ?? path.at(-1)).forEach(send('pointermove'));
    paths.map((path) => path.at(-1)).forEach(send('pointerup'));
  }, paths);

export async function paintAndRelease(page, name) {
  await pick(page, name);
  await drag(page, PAINT_ALL);
  await tap(page, RELEASE);
  await screenIs(page, 'tank');
}

// The fish in the browser's storage, once there are as many as `count`.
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
