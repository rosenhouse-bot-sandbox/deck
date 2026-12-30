import { expect, test } from 'vitest';
import { mapLayout } from '../src/land.js';
import { license } from '../src/license.js';
import { SCENES } from '../src/scenes/index.js';
import { YELLOW } from '../src/svg.js';

test('the road goes through the stops in the order of the trip', () => {
  const { stops } = mapLayout({ width: 1280, height: 700 });
  expect(Object.keys(stops)).toEqual(SCENES.map(({ id }) => id));
});

test('the license has a star for each stop, and fills those that are finished', () => {
  const stars = [...license(10, 4).matchAll(/translate\(([\d.]+) ([\d.]+)\)[^>]*><path[^>]*fill="(#\w+)"/g)].map(([, x, y, color]) => ({ x: Number(x), y: Number(y), color }));
  expect(stars.map(({ color }) => color === YELLOW)).toEqual(Array.from({ length: 10 }, (_, i) => i < 4));
  expect(new Set(stars.map(({ x, y }) => `${x} ${y}`)).size).toBe(10);
  for (const { x, y } of stars) {
    expect(x).toBeGreaterThan(44);
    expect(x).toBeLessThan(94);
    expect(y).toBeGreaterThan(22);
    expect(y).toBeLessThan(60);
  }
});
