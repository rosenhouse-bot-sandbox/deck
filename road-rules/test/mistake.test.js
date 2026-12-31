import { describe, expect, test } from 'vitest';
import { crop, layout, placeOn } from '../src/layout.js';
import { circleAround, wordsBeside } from '../src/mistake.js';
import { poseAt } from '../src/motion.js';
import { SCENES } from '../src/scenes/index.js';
import { partAt } from '../src/stance.js';
import { SCREENS } from './screens.js';

const mistakes = Object.entries(SCREENS).flatMap(([name, screen]) =>
  SCENES.flatMap((scene) => scene.options.filter(({ oops }) => oops).map((option) => [name, scene.id, option.id, screen, scene, option])),
);

describe.each(mistakes)('%s, %s, %s', (_, __, ___, screen, scene, option) => {
  const { picture } = layout(scene, screen);
  const onPage = placeOn(picture, crop(picture, scene, { whole: true }));
  const circle = circleAround(scene, option, onPage);
  const fromMiddle = ({ x, y }) => Math.hypot(x - circle.x, y - circle.y);

  test('the light is on the red car and on the mistake', () => {
    const [x, y] = option.oops.at;
    const badge = onPage({ x, y: y - 36 });
    expect(fromMiddle(badge) + 36 * badge.scale).toBeLessThan(circle.radius);
    const car = partAt(scene.camera, poseAt(scene.actors.red.at, option.moves.red, option.oops.time), [0, 0, 15]);
    expect(fromMiddle(onPage(car)) + 35 * car.scale * onPage(car).scale).toBeLessThan(circle.radius);
  });

  test('the words are on the picture, beside the light', () => {
    const lines = screen.height > screen.width ? 2 : 1;
    const words = { width: picture.width * 0.88, height: lines * Math.min(screen.width, screen.height) * 0.1 };
    const { x, y } = wordsBeside(circle, picture, words);
    expect(x).toBeGreaterThanOrEqual(picture.x);
    expect(x + words.width).toBeLessThanOrEqual(picture.x + picture.width);
    expect(y).toBeGreaterThanOrEqual(picture.y);
    expect(y + words.height).toBeLessThanOrEqual(picture.y + picture.height);
    expect(y + words.height < circle.y - circle.radius || y > circle.y + circle.radius).toBe(true);
  });
});
