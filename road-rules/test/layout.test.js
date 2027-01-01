import { describe, expect, test } from 'vitest';
import { WORLD, project } from '../src/cameras.js';
import { between, crop, layout, placeOn } from '../src/layout.js';
import { poseAt } from '../src/motion.js';
import { SCENES, sceneOf } from '../src/scenes/index.js';
import { partAt } from '../src/stance.js';
import { SIGNAL } from '../src/world.js';
import { nameBox } from '../tools/art/names.js';
import { SCREENS } from './screens.js';

// The place in the picture, as [x, y, width, height].
const LANDMARKS = { coast: [398, 72, 206, 198], gorge: [484, 112, 52, 240], hood: [455, 122, 292, 234], hills: [440, 270, 300, 80], lake: [460, 172, 220, 90], city: [440, 44, 310, 218], tulips: [420, 166, 126, 216], vines: [496, 116, 130, 180], wheat: [400, 70, 220, 330], canyon: [396, 48, 320, 250], sisters: [362, 84, 440, 170], lighthouse: [541, 112, 85, 150], gulch: [420, 120, 340, 200], steens: [420, 122, 340, 130], orchard: [480, 110, 220, 120], butte: [440, 150, 260, 110], astoria: [420, 110, 340, 160] };
const every = Object.entries(SCREENS).flatMap(([name, screen]) => SCENES.map((scene) => [name, scene.id, screen, scene]));

const right = ({ x, width }) => x + width;
const bottom = ({ y, height }) => y + height;
const apart = (a, b) => right(a) <= b.x || right(b) <= a.x || bottom(a) <= b.y || bottom(b) <= a.y;

describe.each(every)('%s, %s', (_, __, screen, scene) => {
  const { insets = { top: 0, right: 0, bottom: 0, left: 0 } } = screen;
  const { back, heading, picture, choices, finale, board } = layout(scene, screen);
  const isCards = Boolean(scene.options[0].card);

  test('everything is on the screen, and clear of the notch', () => {
    for (const box of [back, heading, picture, ...choices, finale, board]) {
      expect(box.x).toBeGreaterThanOrEqual(insets.left + 10);
      expect(box.y).toBeGreaterThanOrEqual(insets.top + 4);
      expect(right(box)).toBeLessThanOrEqual(screen.width - insets.right - 10 + 1e-6);
      expect(bottom(box)).toBeLessThanOrEqual(screen.height - insets.bottom - 10 + 1e-6);
    }
  });

  const expectApart = (boxes) => boxes.forEach((a, i) => boxes.slice(0, i).forEach((b) => expect(apart(a, b)).toBe(true)));
  test('the choices do not touch each other, the question, the way back, or the picture that they belong to', () => {
    expectApart([...choices, heading, back]);
    if (isCards) expectApart([...choices, picture]);
  });

  test('the lesson does not cover the picture', () => {
    expectApart([finale, board]);
    expect(finale.width * finale.height).toBeGreaterThan(board.width * board.height * 1.5);
  });

  test('the choices are large enough for small fingers', () => {
    for (const { width, height } of choices) expect(Math.min(width, height)).toBeGreaterThan(65);
  });

  test('every picture shows what it asks about', () => {
    const [x, y, width, height] = scene.near;
    const shows = (view) => {
      expect(view.x).toBeLessThanOrEqual(x + 1e-6);
      expect(view.y).toBeLessThanOrEqual(y + 1e-6);
      expect(right(view)).toBeGreaterThanOrEqual(x + width - 1e-6);
      expect(bottom(view)).toBeGreaterThanOrEqual(y + height - 1e-6);
    };
    for (const box of [picture, finale]) shows(crop(box, scene, { whole: true }));
    if (!isCards) for (const choice of choices) shows(crop(choice, scene));
  });

  test.runIf(scene.signal)('every picture shows the whole traffic light', () => {
    const { x, y, size } = scene.signal;
    const foot = project(scene.camera, x, y);
    for (const choice of choices) {
      const view = crop(choice, scene);
      expect(foot.y - SIGNAL.height * size).toBeGreaterThan(view.y);
      expect(foot.x + (SIGNAL.width / 2) * size).toBeLessThan(right(view));
    }
  });

  test('the red car is still in the picture at the end', () => {
    const option = scene.options.find(({ right }) => right);
    const view = crop(finale, scene, { whole: true });
    const { x, scale } = partAt(scene.camera, poseAt(scene.actors.red.at, option.moves?.red, option.end), [0, 0, 15]);
    expect(x - 40 * scale).toBeGreaterThan(view.x);
    expect(x + 40 * scale).toBeLessThan(right(view));
  });

  test('the landmark is in the picture', () => {
    const [x, y, width, height] = LANDMARKS[scene.picture];
    const view = crop(picture, scene, { whole: true });
    expect(view.x).toBeLessThanOrEqual(x);
    expect(right(view)).toBeGreaterThanOrEqual(x + width);
    expect((y + height - Math.max(y, view.y)) / height).toBeGreaterThan(0.35);
  });

  test('the sign with the name of the place is in the picture, and clear of the question and the way back', () => {
    const view = crop(picture, scene, { whole: true });
    const sign = nameBox(scene.picture);
    const { x, y, scale } = placeOn(picture, view)(sign);
    const box = { x, y, width: sign.width * scale, height: sign.height * scale };
    expect(sign.x).toBeGreaterThan(view.x);
    expect(right(sign)).toBeLessThan(right(view));
    expect(sign.y).toBeGreaterThan(view.y);
    expect(bottom(sign)).toBeLessThan(bottom(view));
    expect(apart(box, heading)).toBe(true);
    expect(apart(box, back)).toBe(true);
  });

  test('no picture shows more than the world, or stretches it, even while it grows', () => {
    const whole = [picture, crop(picture, scene, { whole: true })];
    const parts = choices.map((choice) => [choice, crop(choice, scene)]);
    const views = [whole, ...parts, ...parts.flatMap((part) => [0.1, 0.5, 0.8].map((k) => between(part, whole, k)))];
    for (const [box, view] of views) {
      expect(view.x).toBeGreaterThanOrEqual(-1e-6);
      expect(view.y).toBeGreaterThanOrEqual(-1e-6);
      expect(right(view)).toBeLessThanOrEqual(WORLD.width + 1e-6);
      expect(bottom(view)).toBeLessThanOrEqual(WORLD.height + 1e-6);
      expect(view.width / view.height).toBeCloseTo(box.width / box.height);
    }
  });
});

test('pictures stand side by side on a wide screen, and above each other on an upright one', () => {
  const columns = (screen) => new Set(layout(sceneOf('left'), SCREENS[screen]).choices.map(({ x }) => x)).size;
  expect(columns('Steam Deck')).toBe(3);
  expect(columns('iPhone sideways')).toBe(3);
  expect(columns('iPhone upright')).toBe(1);
});

test('two pictures on a phone have room for the landscape, and three come closer to the cars', () => {
  const shown = (id) => crop(layout(sceneOf(id), SCREENS['iPhone upright']).choices[0], sceneOf(id));
  const [, top, , height] = sceneOf('light').wide;
  expect(shown('light').y).toBeLessThanOrEqual(top);
  expect(shown('light').height).toBeGreaterThanOrEqual(height - 1e-6);
  expect(shown('left').height).toBeLessThan(400);
});

test('a picture grows from one place to the other', () => {
  const scene = sceneOf('walk');
  const { picture, choices } = layout(scene, SCREENS['iPhone upright']);
  const [part, whole] = [[choices[2], crop(choices[2], scene)], [picture, crop(picture, scene, { whole: true })]];
  for (const [k, expected] of [[0, part], [1, whole]]) {
    between(part, whole, k).forEach((box, i) => {
      for (const side of ['x', 'y', 'width', 'height']) expect(box[side]).toBeCloseTo(expected[i][side]);
    });
  }
});
