import { describe, expect, test } from 'vitest';
import { STOPS, mapLayout } from '../src/land.js';
import { license } from '../src/license.js';
import { SCENES } from '../src/scenes/index.js';
import { YELLOW } from '../src/svg.js';

test('the road goes through the stops in the order of the trip', () => {
  const { stops } = mapLayout({ width: 1280, height: 700 });
  expect(Object.keys(stops)).toEqual(SCENES.map(({ id }) => id));
});

// The part of each screen that the map fills.
const FRAMES = { iPhone: [373, 490], 'iPhone SE': [351, 390], 'iPhone on its side': [716, 236], iPad: [790, 930], 'Steam Deck': [1246, 660] };

describe.each(Object.entries(FRAMES))('on the map of an %s', (_, [width, height]) => {
  const { at, stops, stop } = mapLayout({ width, height });
  const distance = ([ax, ay], [bx, by]) => Math.hypot(ax - bx, ay - by);
  // The corners of the state are at 124.6 and 116.45 degrees west, and at 46.3 and 41.95 degrees north.
  const truth = ([longitude, latitude]) => at([(longitude + 124.6) / 8.15, (46.3 - latitude) / 4.35]);

  test('the stops are large enough for small fingers, and do not touch', () => {
    expect(stop).toBeGreaterThanOrEqual(44);
    const places = Object.values(stops);
    places.forEach((a, i) => places.slice(0, i).forEach((b) => expect(distance(a, b)).toBeGreaterThan(stop)));
    for (const [x, y] of places) {
      expect(Math.min(x, width - x)).toBeGreaterThan(stop / 2);
      expect(Math.min(y, height - y)).toBeGreaterThan(stop / 2);
    }
  });

  test('every stop is near its real place, and the bridge is in Portland', () => {
    for (const [id, spot] of Object.entries(stops)) expect(distance(spot, truth(STOPS[id])), id).toBeLessThan(stop);
    expect(distance(stops.left, truth([-122.77, 45.59]))).toBeLessThan(1);
  });
});

test('the license has a star for each stop, and fills those that are finished', () => {
  const stars = [...license(12, 4).matchAll(/translate\(([\d.]+) ([\d.]+)\)[^>]*><path[^>]*fill="(#\w+)"/g)].map(([, x, y, color]) => ({ x: Number(x), y: Number(y), color }));
  expect(stars.map(({ color }) => color === YELLOW)).toEqual(Array.from({ length: 12 }, (_, i) => i < 4));
  expect(new Set(stars.map(({ x, y }) => `${x} ${y}`)).size).toBe(12);
  for (const { x, y } of stars) {
    expect(x).toBeGreaterThan(44);
    expect(x).toBeLessThan(94);
    expect(y).toBeGreaterThan(22);
    expect(y).toBeLessThan(60);
  }
});
