import { describe, expect, test } from 'vitest';
import { crop, layout, placeOn } from '../src/layout.js';
import { circleAround, wordsBeside } from '../src/mistake.js';
import { clamp, poseAt } from '../src/motion.js';
import { SCENES, sceneOf } from '../src/scenes/index.js';
import { signAt } from '../src/signpost.js';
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

  const isLit = ({ x, y, scale }, radius) => expect(fromMiddle(onPage({ x, y })) + radius * scale * onPage({ x, y }).scale).toBeLessThan(circle.radius);

  test('the light is on the mistake, and on the cars that it is about', () => {
    isLit({ x: option.oops.at[0], y: option.oops.at[1] - 36, scale: 1 }, 36);
    for (const name of ['red', ...(option.oops.with ?? [])]) isLit(partAt(scene.camera, poseAt(scene.actors[name].at, option.moves[name], option.oops.time), [0, 0, 15]), 35);
    if (scene.signSpot) isLit({ ...signAt(scene.camera, scene.signSpot), scale: 1 }, 40);
  });

  test('the words are on the picture, beside the light', () => {
    const letter = clamp(Math.min(screen.width, screen.height) * 0.095, 30, 62);
    const width = picture.width * 0.88;
    const words = { width, height: Math.ceil((option.why.length * letter * 0.52) / width) * letter * 1.02 };
    const { x, y } = wordsBeside(circle, picture, words);
    expect(x).toBeGreaterThanOrEqual(picture.x);
    expect(x + words.width).toBeLessThanOrEqual(picture.x + picture.width);
    expect(y).toBeGreaterThanOrEqual(picture.y);
    expect(y + words.height).toBeLessThanOrEqual(picture.y + picture.height);
    expect(y + words.height < circle.y - circle.radius || y > circle.y + circle.radius).toBe(true);
  });
});

test('the light is on the car that the driver did not look at', () => {
  const named = (scene, id) => sceneOf(scene).options.find((option) => option.id === id).oops.with;
  expect(named('corner', 'red')).toEqual(['blue']);
  expect(named('left', 'far')).toEqual(['white']);
});

test('the light goes no further than a badge that covers the car', () => {
  const scene = { camera: 'crossing', actors: { red: { at: [590, 500, 0] } } };
  const { x, y, scale } = partAt('crossing', { x: 590, y: 500 }, [0, 0, 15]);
  const circle = circleAround(scene, { oops: { time: 0, at: [x + 1, y + 36] }, moves: {} }, (place) => ({ ...place, scale: 1 }));
  expect(Math.hypot(circle.x - x, circle.y - y)).toBeLessThan(2);
  expect(circle.radius).toBeLessThan(60 * Math.max(1, scale));
});
