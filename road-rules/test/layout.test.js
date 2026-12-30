import { describe, expect, test } from 'vitest';
import { WORLD, project } from '../src/cameras.js';
import { crop, layout } from '../src/layout.js';
import { SCENES, sceneOf } from '../src/scenes/index.js';
import { SIGNAL } from '../src/world.js';

const NOTCH = { top: 0, right: 47, bottom: 21, left: 47 };
const SCREENS = {
  'iPhone upright': { width: 390, height: 664 },
  'iPhone SE upright': { width: 375, height: 548 },
  'iPhone sideways': { width: 844, height: 340, insets: NOTCH },
  'iPad upright': { width: 834, height: 1194 },
  'iPad sideways': { width: 1194, height: 834 },
  'Steam Deck': { width: 1280, height: 800 },
};
// The place in the picture, as [x, y, width, height].
const LANDMARKS = { coast: [398, 72, 206, 198], gorge: [484, 112, 52, 240], hood: [455, 122, 292, 234], hills: [440, 270, 300, 80], lake: [460, 172, 220, 90], city: [440, 44, 310, 218], tulips: [420, 166, 126, 216], vines: [496, 116, 130, 180], wheat: [400, 70, 220, 330], canyon: [396, 48, 320, 250] };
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

  test('the landmark is in the picture', () => {
    const [x, y, width, height] = LANDMARKS[scene.picture];
    const view = crop(picture, scene, { whole: true });
    expect(view.x).toBeLessThanOrEqual(x);
    expect(right(view)).toBeGreaterThanOrEqual(x + width);
    expect((y + height - Math.max(y, view.y)) / height).toBeGreaterThan(0.35);
  });

  test('no picture shows more than the world, or stretches it', () => {
    const views = [[picture, crop(picture, scene, { whole: true })], ...choices.map((choice) => [choice, crop(choice, scene)])];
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
