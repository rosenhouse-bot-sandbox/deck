import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { CAMERAS, project } from '../src/cameras.js';
import { poseAt } from '../src/motion.js';
import { SCENES } from '../src/scenes/index.js';
import { launch } from './browser.js';
import { SCREENS, finishAll, open, pick, rightOf, sceneIs, wrongs } from './player.js';
import { startPreview } from './preview.js';

const SMALLEST_TARGET = 44;
// The main color of everything that can be on the road.
const COLORS = { red: '#cf3a2b', blue: '#2b7299', yellow: '#e6a329', white: '#fbf3e0', truck: '#ead8b4', bus: '#efaa22', kid: '#35a093', tractor: '#1b2338', deer: '#c26a3a' };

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

// Fails if a link or a button is small, or not all on the screen, or if text does not fit.
async function assertFits(page, where) {
  const problems = await page.evaluate((smallest) => {
    // Lines of text may be lower than their letters.
    const LETTER_ROOM = 8;
    const found = [];
    const screen = document.querySelector('section:not([hidden])');
    for (const element of screen.querySelectorAll('a, button, h1:not(.unseen), .board, .license')) {
      if (!element.checkVisibility()) continue;
      const { left, top, right, bottom } = element.getBoundingClientRect();
      const name = element.ariaLabel ?? element.className ?? element.tagName;
      if (left < -1 || top < -1 || right > innerWidth + 1 || bottom > innerHeight + 1) found.push(`${name} is not all on the screen`);
      if (element.matches('a, button') && Math.min(right - left, bottom - top) < smallest) found.push(`${name} is small`);
      if (element.matches('h1, .board, .hub') && (element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + LETTER_ROOM)) found.push(`${name} has more than fits`);
    }
    return found;
  }, SMALLEST_TARGET);
  assert.deepEqual(problems, [], where);
}

for (const [name, device] of Object.entries(SCREENS)) {
  test(`everything fits on the screen: ${name}`, async () => {
    const { page, errors, context } = await open(browser, { device, init: finishAll(['bus']) });
    await assertFits(page, 'map');
    for (const scene of SCENES) {
      await page.goto(`${page.url().split('#')[0]}#${scene.id}`);
      await sceneIs(page, scene.id, 'choose');
      await assertFits(page, `${scene.id} asks`);
      await pick(page, wrongs(scene)[0].label);
      await sceneIs(page, scene.id, 'oops');
      await assertFits(page, `${scene.id} shows a mistake`);
      await sceneIs(page, scene.id, 'choose');
      await pick(page, rightOf(scene).label);
      await sceneIs(page, scene.id, 'done');
      await assertFits(page, `${scene.id} is done`);
    }
    assert.deepEqual(errors, []);
    await context.close();
  });
}

// Returns how many pixels of this color a screenshot has in each circle.
async function countColors(page, circles) {
  const picture = await page.screenshot();
  const eye = await page.context().newPage();
  const counts = await eye.evaluate(
    async ([base64, circles, width]) => {
      const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
      const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
      ctx.drawImage(bitmap, 0, 0);
      const density = bitmap.width / width;
      return circles.map(({ x, y, radius, color }) => {
        const size = Math.ceil(2 * radius * density);
        const { data } = ctx.getImageData((x - radius) * density, (y - radius) * density, size, size);
        const wanted = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
        let count = 0;
        for (let i = 0; i < data.length; i += 4) if (wanted.every((value, j) => Math.abs(data[i + j] - value) < 24)) count++;
        return count / size ** 2;
      });
    },
    [picture.toString('base64'), circles, page.viewportSize().width],
  );
  await eye.close();
  return counts;
}

// Where an actor is on the page, given the part of the world that a picture shows.
function circleOf(scene, name, { box, view }, option = {}) {
  const { model, color, at } = scene.actors[name];
  const { x, y } = poseAt(at, option.moves?.[name], option.rest ?? 0);
  const place = project(scene.camera, x, y, 25);
  const scale = box.width / view[2];
  const middle = { x: box.x + (place.x - view[0]) * scale, y: box.y + (place.y - view[1]) * scale, radius: 34 * place.scale * scale };
  const isHidden = y < CAMERAS[scene.camera].crest;
  const isShown = !isHidden && middle.x > box.x + middle.radius && middle.x < box.x + box.width - middle.radius && middle.y > box.y + middle.radius && middle.y < box.y + box.height - middle.radius;
  return isShown && { ...middle, color: COLORS[color ?? model], name };
}

for (const scene of SCENES) {
  test(`every car is where its picture needs it: ${scene.id}`, async () => {
    const { page, context } = await open(browser, { at: `#${scene.id}` });
    await sceneIs(page, scene.id, 'choose');
    const pictures = await page.locator('.frame:has(> svg)').evaluateAll((frames) =>
      frames.map((frame) => ({ label: frame.ariaLabel, box: frame.getBoundingClientRect().toJSON(), view: frame.querySelector('svg').getAttribute('viewBox').split(' ').map(Number) })),
    );
    const circles = pictures.flatMap((picture) => {
      const option = scene.options.find(({ label }) => label === picture.label);
      return Object.keys(scene.actors).map((name) => circleOf(scene, name, picture, option)).filter(Boolean);
    });
    assert.ok(circles.length >= pictures.length, 'every picture shows something');
    const counts = await countColors(page, circles);
    circles.forEach(({ name, x, y }, i) => assert.ok(counts[i] > 0.05, `${name} fills ${counts[i]} of its place at ${x}, ${y}`));
    await context.close();
  });
}

test('the light turns green when the red car may go', async () => {
  const { page, context } = await open(browser, { at: '#light' });
  await sceneIs(page, 'light', 'choose');
  const { signal } = SCENES.find(({ id }) => id === 'light');
  const lamps = async () => {
    const picture = page.getByRole('button', { name: 'Stop at the line' });
    const [box, view] = [await picture.boundingBox(), (await picture.locator('svg').getAttribute('viewBox')).split(' ').map(Number)];
    const foot = project('crossing', signal.x, signal.y);
    const scale = box.width / view[2];
    const lamp = (up, color) => ({ x: box.x + (foot.x - view[0]) * scale, y: box.y + (foot.y - up * signal.size - view[1]) * scale, radius: 12 * signal.size * scale, color });
    return (await countColors(page, [lamp(155, '#ff4b33'), lamp(81, '#3fd98a')])).map((part) => part > 0.3);
  };
  assert.deepEqual(await lamps(), [true, false]);
  await pick(page, 'Stop at the line');
  await sceneIs(page, 'light', 'done');
  assert.deepEqual(await lamps(), [false, true]);
  await context.close();
});
