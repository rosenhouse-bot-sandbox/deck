import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { CAMERAS, project } from '../src/cameras.js';
import { statesAt } from '../src/states.js';
import { poseAt } from '../src/motion.js';
import { FAR_LANE, MIDDLE, NEAR_LANE, RIGHT_LANE } from '../src/road.js';
import { SCENES, sceneOf } from '../src/scenes/index.js';
import { partAt } from '../src/stance.js';
import { launch } from './browser.js';
import { open, pick, rightOf, sceneIs, wrongs } from './player.js';
import { startPreview } from './preview.js';

const YELLOW = '#f2b12e';
const CREAM = '#fbf0d9';
const LIT_LANE = '#7fcdd6';
// The main color of everything that can be on the road.
const COLORS = { red: '#cf3a2b', blue: '#2b7299', yellow: '#e6a329', white: '#fbf3e0', truck: '#ead8b4', bus: '#efaa22', kid: '#35a093', farmer: '#fbf3e0', tractor: '#1b2338', deer: '#c26a3a', ambulance: '#e6dbc4', gate: '#1b2338', driver: '#e6a329' };
// The middle of what is narrow is up here.
const NARROW = { kid: 30, farmer: 50, driver: 40, gate: 72 };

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

// Returns the part of each circle on the page that has its color, without the dark around a mistake.
async function countColors(page, circles) {
  const picture = await page.screenshot({ style: '.wrong { display: none }' });
  const eye = await page.context().newPage();
  const parts = await eye.evaluate(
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
  return parts;
}

// The pictures on the page, with the part of the world that each one shows.
const picturesOn = (page) =>
  page.locator('.frame:has(> svg)').evaluateAll((frames) =>
    frames.map((frame) => ({ label: frame.ariaLabel, box: frame.getBoundingClientRect().toJSON(), view: frame.querySelector('svg').getAttribute('viewBox').split(' ').map(Number) })),
  );

// A circle on the page around a place in the world. `radius` is in units of the plan.
function circleOn({ box, view }, place, radius, color) {
  const scale = box.width / view[2];
  return { x: box.x + (place.x - view[0]) * scale, y: box.y + (place.y - view[1]) * scale, radius: radius * place.scale * scale, color };
}
const circleAt = ({ camera }, picture, place, radius, color) => circleOn(picture, project(camera, ...place), radius, color);
const circleOnPart = ({ camera }, picture, pose, part, radius, color) => circleOn(picture, partAt(camera, pose, part), radius, color);

// Without an option, the introduction is over.
function circleOf(scene, name, picture, option = scene.intro) {
  const { model, coat, color = coat, at } = scene.actors[name];
  const pose = poseAt(at, option.moves?.[name], option.rest ?? Infinity);
  const { box } = picture;
  const up = NARROW[model];
  const circle = circleOnPart(scene, picture, pose, [0, 0, up ?? 25], up ? 24 : 34, COLORS[color ?? model]);
  const isInside = (middle, start, size) => middle > start + circle.radius && middle < start + size - circle.radius;
  const isInCar = model === 'driver' && !statesAt(option.states?.driver, option.rest ?? 0, 0).includes('outside');
  const isShown = !isInCar && pose.y > (CAMERAS[scene.camera].crest ?? -Infinity) && isInside(circle.x, box.x, box.width) && isInside(circle.y, box.y, box.height);
  return isShown && { ...circle, name };
}

for (const scene of SCENES) {
  test(`every car is where its picture needs it: ${scene.id}`, async () => {
    const { page, context } = await open(browser, { at: `#${scene.id}` });
    await sceneIs(page, scene.id, 'choose');
    const pictures = await picturesOn(page);
    const circles = pictures.flatMap((picture) => {
      const option = scene.options.find(({ label }) => label === picture.label);
      return Object.keys(scene.actors).map((name) => circleOf(scene, name, picture, option)).filter(Boolean);
    });
    assert.ok(circles.length >= pictures.length, 'every picture shows something');
    const parts = await countColors(page, circles);
    circles.forEach(({ name, x, y }, i) => assert.ok(parts[i] > 0.05, `${name} fills ${parts[i]} of its place at ${x}, ${y}`));
    await context.close();
  });
}

test('the light turns green when the red car may go', async () => {
  const { page, context } = await open(browser, { at: '#light' });
  const scene = sceneOf('light');
  const { x, y, size } = scene.signal;
  const lamps = async () => {
    const picture = (await picturesOn(page)).find(({ label }) => label === rightOf(scene).label);
    const { scale } = project(scene.camera, x, y);
    const lamp = (up, color) => circleAt(scene, picture, [x, y, (up * size) / scale], (12 * size) / scale, color);
    return (await countColors(page, [lamp(155, '#ff4b33'), lamp(81, '#3fd98a')])).map((part) => part > 0.3);
  };
  await sceneIs(page, 'light', 'choose');
  assert.deepEqual(await lamps(), [true, false]);
  await pick(page, rightOf(scene).label);
  await sceneIs(page, 'light', 'done');
  assert.deepEqual(await lamps(), [false, true]);
  await context.close();
});

test('the school bus flashes, and the car that stops for it lights its brakes', async () => {
  const { page, context } = await open(browser, { at: '#bus' });
  const scene = sceneOf('bus');
  await sceneIs(page, 'bus', 'choose');
  const [past, before] = scene.options.map(({ label }) => label);
  const pictures = await picturesOn(page);
  const see = (name, part, radius, color) => (label) => {
    const option = scene.options.find((each) => each.label === label);
    const pose = poseAt(scene.actors[name].at, option.moves[name], option.rest);
    return circleOnPart(scene, pictures.find((picture) => picture.label === label), pose, part, radius, color);
  };
  const sign = see('bus', [-44, 33, 34], 20, '#b3202c');
  const flash = see('bus', [-60, 20, 64], 14, '#ff4b33');
  const brakes = see('red', [-41, 21, 17], 5, '#ff5b3a');
  const parts = await countColors(page, [sign(past), sign(before), flash(past), flash(before), brakes(before), brakes(past)]);
  const least = [0.3, 0.3, 0.05, 0.05, 0.25, 0.25];
  assert.deepEqual(parts.map((part, i) => part > least[i]), [true, true, true, true, true, false], parts.join(' '));
  await context.close();
});

test('the ambulance flashes in every picture', async () => {
  const { page, context } = await open(browser, { at: '#siren' });
  const scene = sceneOf('siren');
  await sceneIs(page, 'siren', 'choose');
  const flashes = (await picturesOn(page)).map((picture) => {
    const { moves, rest } = scene.options.find(({ label }) => label === picture.label);
    return circleOnPart(scene, picture, poseAt(scene.actors.ambulance.at, moves.ambulance, rest), [14, 0, 65], 14, '#ff4b33');
  });
  const parts = await countColors(page, flashes);
  assert.ok(parts.every((part) => part > 0.05), parts.join(' '));
  await context.close();
});

test('the train comes, the gate is down while its lights flash, and goes up after the train', async () => {
  const { page, context } = await open(browser, { at: '#train' });
  const scene = sceneOf('train');
  const gate = poseAt(scene.actors.gate.at, [], 0);
  const pictureOf = async (option) => (await picturesOn(page)).find(({ label }) => label === option.label);
  const look = async () => {
    const picture = await pictureOf(rightOf(scene));
    return (await countColors(page, [circleOnPart(scene, picture, gate, [-40, 0, 27], 14, CREAM), circleOnPart(scene, picture, gate, [0, 0, 60], 24, '#ff4b33')])).map((part) => part > 0.02);
  };
  await sceneIs(page, 'train', 'choose');
  assert.deepEqual(await look(), [true, true]);
  const [around] = wrongs(scene);
  await pick(page, around.label);
  await sceneIs(page, 'train', 'oops');
  const picture = await pictureOf(around);
  const train = poseAt(scene.actors.train.at, around.moves.train, around.oops.time);
  const [engine, coach] = await countColors(page, [-380, -70].map((along) => circleOnPart(scene, picture, train, [along, 0, 51], 14, '#e8802e')));
  assert.ok(engine > 0.2 && coach > 0.2, `${engine} ${coach}`);
  await sceneIs(page, 'train', 'choose');
  await pick(page, rightOf(scene).label);
  await sceneIs(page, 'train', 'done');
  assert.deepEqual(await look(), [false, false]);
  await context.close();
});

test('the lane that a picture turns into is lit up', async () => {
  const { page, context } = await open(browser, { at: '#left' });
  const scene = sceneOf('left');
  await sceneIs(page, 'left', 'choose');
  const pictures = await picturesOn(page);
  const parts = await countColors(
    page,
    pictures.flatMap((picture) => [FAR_LANE, NEAR_LANE].map((lane) => circleAt(scene, picture, [410, lane], 4, LIT_LANE))),
  );
  const lit = pictures.map((_, i) => [FAR_LANE, NEAR_LANE].filter((_, j) => parts[2 * i + j] > 0.8));
  assert.deepEqual(lit, pictures.map(({ label }) => [scene.options.find((option) => option.label === label).lane]));
  await context.close();
});

test('the line that the player picks is painted on the road, as far as the hill', async () => {
  const { page, context } = await open(browser, { at: '#line' });
  const scene = sceneOf('line');
  // Whether the middle of the road is yellow or cream at both ends, and whether the right lane has an arrow.
  const look = async (far = 142) => {
    const ends = [far, 646];
    const [picture] = await picturesOn(page);
    const parts = await countColors(page, [
      ...[YELLOW, CREAM].flatMap((color) => ends.map((y) => circleAt(scene, picture, [MIDDLE, y], 6, color))),
      circleAt(scene, picture, [RIGHT_LANE, 660], 22, CREAM),
    ]);
    return parts.map((part, i) => part > (i < 4 ? 0.01 : 0.04));
  };
  const [none, both] = [[false, false], [true, true]];
  await sceneIs(page, 'line', 'choose');
  assert.deepEqual(await look(), [...none, ...none, false]);
  await pick(page, 'Broken yellow line');
  await sceneIs(page, 'line', 'oops');
  assert.deepEqual(await look(), [...both, ...none, false]);
  await sceneIs(page, 'line', 'choose');
  await pick(page, 'Broken white line');
  await sceneIs(page, 'line', 'oops');
  assert.deepEqual(await look(), [...none, ...both, true]);
  await sceneIs(page, 'line', 'choose');
  await pick(page, 'Two solid yellow lines');
  await sceneIs(page, 'line', 'done');
  assert.deepEqual(await look(CAMERAS.highway.crest + 50), [...both, ...none, false]);
  await context.close();
});

test('every picture paints its two lines on the road', async () => {
  const { page, context } = await open(browser, { at: '#half' });
  const scene = sceneOf('half');
  await sceneIs(page, 'half', 'choose');
  const pictures = await picturesOn(page);
  const places = Array.from({ length: 18 }, (_, i) => -150 + i * 20);
  const parts = await countColors(
    page,
    pictures.flatMap((picture) => [-8, 8].flatMap((across) => places.map((y) => circleAt(scene, picture, [MIDDLE + across, y], 4, YELLOW)))),
  );
  const looks = pictures.map(({ label }, i) => {
    const lines = [0, 1].map((j) => parts.slice((2 * i + j) * places.length, (2 * i + j + 1) * places.length).filter((part) => part > 0.2).length / places.length);
    return [scene.options.find((option) => option.label === label).line, ...lines.map((painted) => (painted > 0.95 ? 'solid' : painted > 0.3 ? 'broken' : 'none'))];
  });
  assert.deepEqual(looks.toSorted(), [
    ['double', 'solid', 'solid'],
    ['mine', 'solid', 'broken'],
    ['theirs', 'broken', 'solid'],
  ]);
  await context.close();
});

test('the player puts the picked sign on the post', async () => {
  const { page, context } = await open(browser, { at: '#sign' });
  const scene = sceneOf('sign');
  const sign = page.locator('.sign');
  await sceneIs(page, 'sign', 'choose');
  assert.equal(await sign.count(), 0);
  await pick(page, wrongs(scene)[0].label);
  await sceneIs(page, 'sign', 'oops');
  const [box, [picture]] = [await sign.boundingBox(), await picturesOn(page)];
  const foot = circleAt(scene, picture, [...scene.signSpot], 1);
  assert.ok(Math.abs(box.x + box.width / 2 - foot.x) < 3, 'the sign is above the foot of the post');
  assert.ok(box.y + box.height < foot.y && box.y + box.height > foot.y - box.height, 'the sign is on the post');
  await sceneIs(page, 'sign', 'choose');
  await sign.waitFor({ state: 'detached' });
  await context.close();
});

test('the pictures come back when the graphics card does', async () => {
  const { page, context } = await open(browser, { at: '#light' });
  const scene = sceneOf('light');
  await sceneIs(page, 'light', 'choose');
  const carsAreDrawn = async () => {
    const circles = (await picturesOn(page)).map((picture) => circleOf(scene, 'red', picture, scene.options.find(({ label }) => label === picture.label)));
    const paper = { x: page.viewportSize().width / 2, y: 4, radius: 3, color: CREAM };
    return (await countColors(page, [...circles.filter(Boolean), paper])).map((part) => part > 0.05);
  };
  const drawn = await carsAreDrawn();
  assert.ok(drawn.length > 1 && drawn.every(Boolean));
  await page.evaluate(async () => {
    const canvas = document.querySelector('#stage');
    const card = canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
    const next = (type) => new Promise((resolve) => canvas.addEventListener(type, resolve, { once: true }));
    const lost = next('webglcontextlost');
    card.loseContext();
    await lost;
    await new Promise((resolve) => setTimeout(resolve));
    const back = next('webglcontextrestored');
    card.restoreContext();
    await back;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  assert.deepEqual(await carsAreDrawn(), drawn);
  await context.close();
});

test('the memory of old scenes is freed', async () => {
  const countGraphics = () => {
    window.graphics = 0;
    const { prototype } = WebGL2RenderingContext;
    for (const kind of ['Buffer', 'Texture', 'VertexArray']) {
      for (const [verb, change] of [['create', 1], ['delete', -1]]) {
        const real = prototype[verb + kind];
        prototype[verb + kind] = function (...args) {
          window.graphics += change;
          return real.apply(this, args);
        };
      }
    }
  };
  const { page, context } = await open(browser, { init: countGraphics });
  const ids = ['light', 'bus', 'sign', 'line'];
  const visitAll = async () => {
    for (const id of ids) {
      await page.evaluate((id) => (location.hash = id), id);
      await sceneIs(page, id, 'choose');
    }
    return page.evaluate(() => window.graphics);
  };
  const first = await visitAll();
  assert.ok(first > 0);
  assert.equal(await visitAll(), first);
  await context.close();
});
