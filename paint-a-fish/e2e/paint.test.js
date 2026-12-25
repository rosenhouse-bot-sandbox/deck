import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launch } from './browser.js';
import { PAINT_ALL, RELEASE, choose, drag, open, pick, savedFish, screenIs, tap } from './player.js';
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

// The color of the fish at a place, with or without the lines on top, as [red, green, blue, alpha].
const colorOf = (page, [x, y], layer = 0) =>
  page.locator('.fish canvas').nth(layer).evaluate(
    (canvas, [x, y]) => [...canvas.getContext('2d').getImageData(Math.round(x * canvas.width), Math.round(y * canvas.height), 1, 1).data],
    [x, y],
  );
// Browsers round colors a little differently.
const isRed = ([red, green, blue]) => Math.abs(red - 240) + Math.abs(green - 50) + Math.abs(blue - 60) < 6;
const CHIN = [0.45, 0.72];
const BACK = [0.45, 0.28];

test('a fish starts in its own colors, and paint covers them but never leaves the fish', async () => {
  const { page, context } = await open(browser);
  await pick(page);
  const [chin, back] = [await colorOf(page, CHIN), await colorOf(page, BACK)];
  assert.equal(chin[3], 255);
  await choose(page, 'Red');
  await drag(page, [[-0.05, CHIN[1]], [0.7, CHIN[1]]]);
  assert.ok(isRed(await colorOf(page, CHIN)));
  assert.deepEqual(await colorOf(page, BACK), back);
  assert.equal((await colorOf(page, [0.01, CHIN[1]]))[3], 0, 'the water stays clean');
  assert.ok((await colorOf(page, [0.175, 0.41], 1))[3] > 200, 'the eye stays on top');
  await context.close();
});

test('the brushes differ in width, and patterns let older paint show', async () => {
  const { page, context } = await open(browser);
  await pick(page, 'Nurse Shark');
  const redArea = () =>
    page.locator('.fish canvas').first().evaluate((canvas) => {
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      let count = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i] > 230 && data[i + 1] < 60 && data[i + 2] < 70 && data[i + 3] === 255) count++;
      return count;
    });
  const stroke = [[0.3, 0.45], [0.6, 0.45]];
  const areas = {};
  await choose(page, 'Red');
  for (const brush of ['Big', 'Small', 'Spots', 'Stripes', 'Scales']) {
    await choose(page, `${brush} brush`);
    await drag(page, stroke);
    areas[brush] = await redArea();
    await tap(page, 'Undo');
    assert.equal(await redArea(), 0);
  }
  assert.ok(areas.Small > 0 && areas.Small < areas.Big / 2, JSON.stringify(areas));
  for (const pattern of ['Spots', 'Stripes', 'Scales']) assert.ok(areas[pattern] > areas.Small / 2 && areas[pattern] < areas.Big, JSON.stringify(areas));
  assert.equal(new Set(Object.values(areas)).size, 5);
  await context.close();
});

test('the rainbow has many colors', async () => {
  const { page, context } = await open(browser);
  await pick(page);
  await choose(page, 'Rainbow');
  await drag(page, [[0.4, 0.5], [0.7, 0.5]]);
  const colors = [];
  for (const x of [0.4, 0.48, 0.56, 0.64]) colors.push(String(await colorOf(page, [x, 0.5])));
  assert.equal(new Set(colors).size, 4, colors.join(' '));
  await context.close();
});

test('two fingers paint at once', async () => {
  const { page, context } = await open(browser);
  await pick(page);
  await choose(page, 'Red');
  await drag(page, [[0.4, BACK[1]], [0.5, BACK[1]]], [[0.4, CHIN[1]], [0.5, CHIN[1]]]);
  assert.ok(isRed(await colorOf(page, BACK)) && isRed(await colorOf(page, CHIN)));
  assert.ok(!isRed(await colorOf(page, [0.45, 0.5])), 'each finger has its own stroke');
  await context.close();
});

test('undo takes back one stroke at a time, down to the fish as it was', async () => {
  const { page, context } = await open(browser);
  await pick(page);
  const before = [await colorOf(page, BACK), await colorOf(page, CHIN)];
  await choose(page, 'Red');
  await drag(page, [[0.4, BACK[1]], [0.5, BACK[1]]]);
  await drag(page, [[0.4, CHIN[1]], [0.5, CHIN[1]]]);
  await tap(page, 'Undo');
  assert.ok(isRed(await colorOf(page, BACK)));
  assert.deepEqual(await colorOf(page, CHIN), before[1]);
  const usable = () => page.locator('.release').evaluate((button) => !button.inert && getComputedStyle(button).opacity === '1');
  assert.equal(await usable(), true);
  await tap(page, 'Undo');
  assert.deepEqual([await colorOf(page, BACK), await colorOf(page, CHIN)], before);
  assert.equal(await usable(), false);
  await context.close();
});

test('going back keeps the painting, and the picker shows it', async () => {
  const { page, context } = await open(browser);
  const thumbnail = () => page.locator('#picker canvas').first().evaluate((canvas) => [...canvas.getContext('2d').getImageData(225, 194, 1, 1).data].slice(0, 3));
  const natural = await thumbnail();
  await pick(page);
  await choose(page, 'Red');
  await drag(page, [[0.4, CHIN[1]], [0.5, CHIN[1]]]);
  await tap(page, 'Pick another fish');
  await screenIs(page, 'picker');
  const [red, green] = await thumbnail();
  assert.ok(red > 200 && green < 80);
  await pick(page, 'Red Drum');
  await tap(page, 'Pick another fish');
  await pick(page);
  assert.ok(isRed(await colorOf(page, CHIN)));
  await tap(page, RELEASE);
  await screenIs(page, 'tank');
  await tap(page, 'Paint a fish');
  assert.deepEqual(await thumbnail(), natural);
  await context.close();
});

test('the tank keeps the picture that the child painted', async () => {
  const { page, context } = await open(browser);
  await pick(page);
  await choose(page, 'Red');
  await drag(page, PAINT_ALL);
  await tap(page, RELEASE);
  await screenIs(page, 'tank');
  const saved = await (await savedFish(page, 1)).evaluate(async ([{ species, image }]) => {
    const bitmap = await createImageBitmap(new Blob([image]));
    const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    const at = (x, y) => [...ctx.getImageData(Math.round(x * bitmap.width), Math.round(y * bitmap.height), 1, 1).data];
    return { species, width: bitmap.width, body: at(0.6, 0.5), eye: at(0.175, 0.41), corner: at(0, 0) };
  });
  assert.equal(saved.species, 'parrotfish');
  assert.equal(saved.width, 900);
  assert.ok(saved.body[0] > 200 && saved.body[1] < 80, `the body is red: ${saved.body}`);
  assert.ok(saved.eye[2] > saved.eye[0], `the eye is dark blue: ${saved.eye}`);
  assert.equal(saved.corner[3], 0, 'nothing is around the fish');
  await context.close();
});
