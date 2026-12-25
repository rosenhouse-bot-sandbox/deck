import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import { launch } from './browser.js';
import { openStage, startStage } from './stage.js';

const SIZE = { width: 400, height: 280 };
let stopStage;
let browser;
let page;
let errors;

before(async () => {
  stopStage = await startStage();
  browser = await launch();
});
after(async () => {
  await browser?.close();
  await stopStage?.();
});
beforeEach(async () => ({ page, errors } = await openStage(browser, SIZE)));
afterEach(async () => {
  assert.deepEqual(errors, []);
  await page.close();
});

// Puts one magenta fish in the tank.
const addFish = () =>
  page.evaluate(async () => {
    setSea();
    sea.add(magentaFish().fish);
    run(0.04);
    await Promise.resolve();
    return findMagenta();
  });

test('a fish swims in the tank, and not in the studio', async () => {
  const start = await addFish();
  assert.ok(start.count > 150, `${start.count} pixels of fish`);
  const later = await page.evaluate(() => (run(3), findMagenta()));
  assert.ok(Math.hypot(later.x - start.x, later.y - start.y) > 25, 'it moved');
  assert.equal(await page.evaluate(() => (sea.lookAt('studio'), run(1.5), findMagenta().count)), 0);
  assert.ok(await page.evaluate(() => (sea.lookAt('tank'), run(1.5), findMagenta().count > 150)));
});

test('the view glides between the tank and the studio, or cuts for people who prefer less motion', async () => {
  await addFish();
  const after = (options) =>
    page.evaluate((options) => {
      setSea(options && { reducedMotion: () => true });
      const { fish, picture } = magentaFish();
      sea.release(fish, picture, { x: 0, y: 0, width: 100, height: 54 }, () => {});
      run(5.5);
      sea.lookAt('studio');
      return findMagenta().count > 0;
    }, options);
  assert.equal(await after(false), true);
  assert.equal(await after(true), false);
});

test('a painted fish starts where it was, goes through the pipe and lands in the tank', async () => {
  const seen = await page.evaluate(() => {
    setSea();
    sea.lookAt('studio', true);
    const { fish, picture } = magentaFish();
    window.arrivals = 0;
    sea.release(fish, picture, { x: 130, y: 80, width: 200, height: 108 }, () => window.arrivals++);
    const frames = [{ ...findMagenta(), arrivals: 0 }];
    for (let i = 0; i < 50; i++) frames.push((run(0.12), { ...findMagenta(), arrivals: window.arrivals }));
    return frames;
  });
  assert.ok(Math.abs(seen[0].x - 230) < 20 && Math.abs(seen[0].y - 134) < 10, JSON.stringify(seen[0]));
  const hidden = seen.findIndex(({ count }) => count === 0);
  assert.ok(hidden > 0, 'the pipe hides it');
  assert.equal(seen[hidden].arrivals, 0);
  assert.ok(seen.slice(1, hidden).some(({ x }) => x < 130), 'it swims to the left');
  const back = seen.findIndex(({ count }, i) => i > hidden && count > 0);
  assert.ok(back > hidden, 'it comes out');
  assert.ok(seen[back].x > 230, 'the pipe ends at the right of the tank');
  assert.equal(seen.at(-1).arrivals, 1);
  assert.ok(seen.at(-1).x < 270, 'it swims on');
});

test('with less motion, a painted fish is in the tank at once', async () => {
  const [arrivals, count] = await page.evaluate(() => {
    setSea({ reducedMotion: () => true });
    sea.lookAt('studio');
    const { fish, picture } = magentaFish();
    window.arrivals = 0;
    sea.release(fish, picture, { x: 130, y: 80, width: 200, height: 108 }, () => window.arrivals++);
    return [window.arrivals, findMagenta().count];
  });
  assert.equal(arrivals, 1);
  assert.ok(count > 150);
});

test('a touch on a fish makes it loop, and one on the water feeds the fish', async () => {
  const { x, y } = await addFish();
  assert.equal(await page.evaluate(([x, y]) => sea.touch(x, y), [x, y]), 'fish');
  assert.equal(await page.evaluate(([x, y]) => sea.touch(x, y), [x < 200 ? 330 : 70, y]), 'food');
  assert.ok(await page.evaluate(() => (run(12), window.eaten)) > 0);
});

test('only the fish in the tank load their pictures, and they load them again when they come back', async () => {
  await page.setViewportSize({ width: 150, height: 105 });
  const loads = await page.evaluate(async () => {
    setSea();
    const all = Array.from({ length: 19 }, () => magentaFish('seahorse').fish);
    for (const fish of all) sea.add(fish);
    run(0.04);
    const first = all.map((fish) => fish.loads);
    run(60);
    return { first, later: all.map((fish) => fish.loads) };
  });
  assert.deepEqual(loads.first, [...Array(17).fill(1), 0, 0]);
  assert.equal(Math.min(...loads.later), 1);
  assert.equal(Math.max(...loads.later), 2);
});

test('the sea comes back after the system takes the graphics away', async () => {
  await addFish();
  const count = await page.evaluate(async () => {
    const gl = document.querySelector('canvas').getContext('webgl2');
    const canvas = gl.canvas;
    const happens = (type) => new Promise((resolve) => canvas.addEventListener(type, resolve, { once: true }));
    const extension = gl.getExtension('WEBGL_lose_context');
    const lost = happens('webglcontextlost');
    extension.loseContext();
    await lost;
    run(0.04);
    // The browser gives the graphics back only after it has told everyone.
    await new Promise((resolve) => setTimeout(resolve, 100));
    const restored = happens('webglcontextrestored');
    extension.restoreContext();
    await restored;
    return findMagenta().count;
  });
  assert.ok(count > 150, `${count} pixels of fish`);
});

test('the sea fits a screen that turns', async () => {
  await addFish();
  await page.setViewportSize({ width: 280, height: 400 });
  await page.waitForFunction(() => document.querySelector('canvas').width === 280);
  assert.ok(await page.evaluate(() => (run(10), findMagenta().count > 150)));
});
