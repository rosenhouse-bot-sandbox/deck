import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launch } from './browser.js';
import { IPAD, open, openPicker, pick, screenIs, tap } from './player.js';
import { startPreview } from './preview.js';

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

const SCREENS = {
  'iPad Pro 13': [1366, 1024],
  'iPad Pro 11': [1194, 834],
  'iPad mini': [1133, 744],
  'iPad upright': [834, 1194],
  'Steam Deck': [1280, 800],
  'iPhone sideways': [750, 342],
  'iPhone upright': [390, 664],
};
for (const [name, [width, height]] of Object.entries(SCREENS)) {
  test(`everything fits on ${name}`, async () => {
    const { page, context } = await open(browser, { device: { ...IPAD, viewport: { width, height }, screen: { width, height } } });
    const boxes = (selector) =>
      page.locator(selector).filter({ visible: true }).evaluateAll((nodes) =>
        nodes.map((node) => {
          const { left, top, right, bottom } = node.getBoundingClientRect();
          return { name: node.ariaLabel || node.className || node.textContent, left, top, right, bottom };
        }),
      );
    const check = (all, smallest) => {
      for (const a of all) {
        assert.ok(a.left >= 0 && a.top >= 0 && a.right <= width && a.bottom <= height, `${a.name} is on the screen: ${JSON.stringify(a)}`);
        assert.ok(a.right - a.left >= smallest && a.bottom - a.top >= smallest, `${a.name} is large enough: ${JSON.stringify(a)}`);
        for (const b of all) {
          const apart = a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1;
          assert.ok(a === b || apart, `${a.name} is clear of ${b.name}`);
        }
      }
    };
    check(await boxes('#tank .button'), 40);
    await openPicker(page);
    check(await boxes('#picker .button, #picker h1, #picker li button'), 25);
    for (const fish of ['Tiger Shark', 'Lined Seahorse']) {
      await pick(page, fish);
      check(await boxes('#easel button, .colors input, .brushes label, .fish'), 34);
      const [{ left, right, top, bottom }] = await boxes('.fish');
      assert.ok(Math.max((right - left) / width, (bottom - top) / height) > 0.4, 'the fish is large');
      await tap(page, 'Pick another fish');
      await screenIs(page, 'picker');
    }
    await context.close();
  });
}
