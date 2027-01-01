import { describe, expect, test } from 'vitest';
import { drawLand, mapLayout } from '../src/land.js';
import { license } from '../src/license.js';
import { SCENES } from '../src/scenes/index.js';
import { YELLOW } from '../src/svg.js';

test('the road goes through the stops in the order of the trip', () => {
  const { stops } = mapLayout({ width: 1280, height: 700 });
  expect(Object.keys(stops)).toEqual(SCENES.map(({ id }) => id));
});

// The part of each screen that the map fills.
const FRAMES = { iPhone: [373, 490], 'iPhone SE': [351, 390], 'iPhone on its side': [716, 236], iPad: [790, 930], 'iPad on its side': [1150, 610], 'Steam Deck': [1246, 660] };
const PLACES = {
  light: [-123.97, 45.88], // Cannon Beach
  walk: [-122.85, 45.14], // Woodburn
  bus: [-122.12, 45.58], // Multnomah Falls
  sign: [-121.7, 45.37], // Mount Hood
  train: [-117.3, 45.35], // Wallowa Mountains
  line: [-120.27, 44.66], // Painted Hills
  gravel: [-117.3, 43.3], // Leslie Gulch
  half: [-118.58, 42.64], // Steens Mountain
  circle: [-121.14, 44.37], // Smith Rock
  chains: [-121.77, 44.1], // Three Sisters
  corner: [-122.11, 42.94], // Crater Lake
  merge: [-122.87, 42.33], // Medford
  siren: [-123.35, 43.21], // Umpqua Valley
  street: [-123.09, 44.05], // Eugene
  oncoming: [-124.08, 44.68], // Yaquina Head
  hill: [-123.83, 46.19], // Astoria
  left: [-122.77, 45.59], // Portland
};

describe.each(Object.entries(FRAMES))('on the map of an %s', (_, [width, height]) => {
  const layout = mapLayout({ width, height });
  const { land, at, stops, stop, size } = layout;
  const distance = ([ax, ay], [bx, by]) => Math.hypot(ax - bx, ay - by);
  // The corners of the state are at 124.6 and 116.45 degrees west, and at 46.3 and 41.95 degrees north.
  const truth = ([longitude, latitude]) => at([(longitude + 124.6) / 8.15, (46.3 - latitude) / 4.35]);

  test('the stops are large enough for small fingers, and do not touch', () => {
    expect(stop).toBeGreaterThanOrEqual(44);
    const places = Object.values(stops);
    places.forEach((a, i) => places.slice(0, i).forEach((b) => expect(distance(a, b)).toBeGreaterThan(stop)));
    for (const [x, y] of places) {
      expect(Math.min(x, size.width - x)).toBeGreaterThan(stop / 2);
      expect(Math.min(y, size.height - y)).toBeGreaterThan(stop / 2);
    }
  });

  test.runIf(height > width)('no stop is under the way back to the other games, and the map scrolls until none is under the green button', () => {
    for (const [x, y] of Object.values(stops)) {
      expect(x - stop / 2 > 130 || y - stop / 2 > 58).toBe(true);
      expect(y + stop / 2).toBeLessThan(size.height - 84);
    }
  });

  test('the map fills the frame, and the state has its real shape', () => {
    expect(size.width).toBeGreaterThanOrEqual(width);
    expect(size.height).toBeGreaterThanOrEqual(height);
    // A degree of longitude is shorter than a degree of latitude.
    const shape = (8.15 * Math.cos((44.1 * Math.PI) / 180)) / 4.35;
    expect(land.width / land.height).toBeCloseTo(shape, 1);
    expect(land.x + land.width).toBeLessThan(size.width);
    expect(land.y + land.height).toBeLessThan(size.height);
  });

  test('every stop is near its real place, and the bridge is in Portland', () => {
    for (const [id, spot] of Object.entries(stops)) expect(distance(spot, truth(PLACES[id])), id).toBeLessThan(stop);
    expect(distance(stops.left, truth(PLACES.left))).toBeLessThan(1);
  });

  test('Multnomah Falls is on the south side of the Columbia', () => {
    const [x, y] = stops.bus;
    const [[x0, y0], [x1, y1]] = [[-122.1, 45.59], [-121.8, 45.7]].map(truth);
    expect(y).toBeGreaterThanOrEqual(y0 + (y1 - y0) * Math.min(1, Math.max(0, (x - x0) / (x1 - x0))) - 1);
  });

  test('all mountains, rivers and lakes are drawn on the map', () => {
    const drawing = drawLand(layout);
    for (const [color, count, form] of [['#5c5480', 13, 'path'], ['#3f7f92', 3, 'polyline'], ['#2d6ba8', 5, 'ellipse']]) {
      expect([...drawing.matchAll(new RegExp(`<${form}[^>]*${color}`, 'g'))]).toHaveLength(count);
    }
    expect(drawing).toContain(`translate(${truth(PLACES.sign).join(' ')})`);
  });
});

test('the license has a star for each stop, and fills those that are finished', () => {
  const count = SCENES.length;
  const stars = [...license(count, 4).matchAll(/translate\(([\d.]+) ([\d.]+)\)[^>]*><path[^>]*fill="(#\w+)"/g)].map(([, x, y, color]) => ({ x: Number(x), y: Number(y), color }));
  expect(stars.map(({ color }) => color === YELLOW)).toEqual(Array.from({ length: count }, (_, i) => i < 4));
  expect(new Set(stars.map(({ x, y }) => `${x} ${y}`)).size).toBe(count);
  for (const { x, y } of stars) {
    expect(x).toBeGreaterThan(44);
    expect(x).toBeLessThan(94);
    expect(y).toBeGreaterThan(22);
    expect(y).toBeLessThan(60);
    // The seal of a finished license is here.
    expect(Math.hypot(x - 37, y - 56)).toBeGreaterThan(14);
  }
});
