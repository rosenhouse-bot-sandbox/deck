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

const MARGIN = 12;
const SCREENS = {
  'iPad Pro 13': [1366, 1024],
  'iPad Pro 11': [1194, 834],
  'iPad mini': [1133, 744],
  'iPad upright': [834, 1194],
  'Steam Deck': [1280, 800],
  'iPhone sideways': [750, 342],
  'iPhone upright': [390, 664],
};

// Returns the contrast between a button and the ring around it, and how much of the picture behind and beside them is green.
async function looksOf(page, selector) {
  const button = page.locator(selector);
  const { background, ring, thickness } = await button.evaluate((node) => {
    const { backgroundColor, borderColor, borderWidth } = getComputedStyle(node);
    return { background: backgroundColor, ring: borderColor, thickness: parseFloat(borderWidth) };
  });
  const box = await button.boundingBox();
  const { width, height } = page.viewportSize();
  const clip = { x: box.x - MARGIN, y: box.y - MARGIN, width: Math.min(box.width + 2 * MARGIN, width - box.x + MARGIN), height: Math.min(box.height + 2 * MARGIN, height - box.y + MARGIN) };
  await button.evaluate((node) => (node.style.visibility = 'hidden'));
  const picture = await page.screenshot({ clip });
  await button.evaluate((node) => (node.style.visibility = ''));
  const eye = await page.context().newPage();
  const green = await eye.evaluate(async (base64) => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
    const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    const { data } = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
    let count = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i + 1] > data[i] + 30 && data[i + 1] > data[i + 2] + 8) count++;
    return (count * 4) / data.length;
  }, picture.toString('base64'));
  await eye.close();
  const brightness = (color) => {
    const [red, green, blue] = color.match(/\d+/g).map((value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const [dark, light] = [background, ring].map(brightness).sort((a, b) => a - b);
  return { contrast: (light + 0.05) / (dark + 0.05), thickness, green };
}

async function standsOut(page, selector) {
  const { contrast, thickness, green } = await looksOf(page, selector);
  assert.ok(thickness >= 4 && contrast >= 3, `${selector} has a ring of ${thickness} pixels, with a contrast of ${contrast}`);
  assert.ok(green < 0.05, `${green} of what is around ${selector} is green`);
}

for (const [name, [width, height]] of Object.entries(SCREENS)) {
  test(`everything fits on ${name}, and the green buttons stand out`, async () => {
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
    await standsOut(page, '.new');
    await openPicker(page);
    check(await boxes('#picker .button, #picker h1, #picker li button'), 25);
    for (const fish of ['Tiger Shark', 'Lined Seahorse']) {
      await pick(page, fish);
      check(await boxes('#easel button, .colors input, .brushes label, .fish'), 34);
      const [{ left, right, top, bottom }] = await boxes('.fish');
      assert.ok(Math.max((right - left) / width, (bottom - top) / height) > 0.4, 'the fish is large');
      await standsOut(page, '.release');
      await tap(page, 'Pick another fish');
      await screenIs(page, 'picker');
    }
    await context.close();
  });
}
