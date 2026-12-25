import { expect, test } from 'vitest';
import { fishRibbon, flatRibbon, pipeRibbon, plantRibbon, swimmerRibbon } from '../src/ribbons.js';

const LEFT = 0;
const RIGHT = Math.PI;
const fish = (state) => fishRibbon({ x: 1, y: 2, yaw: LEFT, beat: 0, ...state }, 0.6, 0.5);
const head = (points) => points.find(({ u }) => u === 0);
const tail = (points) => points.find(({ u }) => u === 1);

test('a fish faces the way of its yaw', () => {
  const [left, right] = [fish({ yaw: LEFT }), fish({ yaw: RIGHT })];
  expect(head(left).x).toBeLessThan(1);
  expect(tail(left).x - head(left).x).toBeGreaterThan(0.5);
  expect(head(right).x - tail(right).x).toBeGreaterThan(0.5);
  for (const { ny } of [...left, ...right]) expect(ny).toBeGreaterThan(0.1);
});

test('a fish at the back of the tank looks less than half as large as one at the glass', () => {
  const lengthAt = (z) => {
    const points = swimmerRibbon({ fish: { species: { width: 1000, height: 500, length: 1 } }, x: 0, y: 0, z, yaw: LEFT, beat: 0 });
    return tail(points).x - head(points).x;
  };
  expect(lengthAt(0)).toBeGreaterThan(0.3);
  expect(lengthAt(0)).toBeLessThan(lengthAt(1) / 2);
});

test('a fish that climbs has its head up, whichever way it faces', () => {
  for (const yaw of [LEFT, RIGHT]) {
    const points = fish({ yaw, pitch: 0.4 });
    expect(head(points).y).toBeGreaterThan(tail(points).y + 0.1);
    expect(head(points).ny).toBeGreaterThan(0);
  }
});

test('halfway through a loop, a fish is upside down', () => {
  for (const yaw of [LEFT, RIGHT]) {
    expect(head(fish({ yaw, loop: 0.5 })).ny).toBeLessThan(0);
    expect(head(fish({ yaw, loop: 0.2 })).y).toBeGreaterThan(2.05);
  }
});

test('the tail beats, and the head hardly moves', () => {
  const spread = (end) => {
    const widths = Array.from({ length: 20 }, (_, i) => end(fish({ beat: i / 3 })).shade);
    return Math.max(...widths) - Math.min(...widths);
  };
  expect(spread(tail)).toBeGreaterThan(spread(head) * 4);
});

test('the end of a fish that is nearer is larger, and covers the other', () => {
  for (const side of [1, -1]) {
    const points = fish({ yaw: Math.PI / 2, side });
    const nearer = points.at(-1);
    expect(nearer.ny).toBeGreaterThan(points[0].ny);
    expect(nearer.u).toBe(side > 0 ? 0 : 1);
  }
});

test('in a turn, the tail follows the head', () => {
  const straight = fish({ yaw: 1 });
  const turning = fish({ yaw: 1, turning: 2.8 });
  expect(tail(turning).x - head(turning).x).toBeGreaterThan(tail(straight).x - head(straight).x);
});

test('a plant sways at the top, and its root stays', () => {
  const plant = { x: 1, y: -1, width: 0.4, height: 0.5, sway: 0.1 };
  const [early, late] = [plantRibbon(plant, 0), plantRibbon(plant, 1.5)];
  expect(early[0]).toMatchObject({ x: 1, y: -1, u: 1 });
  expect(late[0].x).toBe(1);
  expect(early.at(-1)).toMatchObject({ y: -0.5, u: 0 });
  expect(Math.abs(late.at(-1).x - early.at(-1).x)).toBeGreaterThan(0.02);
  expect(plantRibbon({ ...plant, sway: undefined }, 1).map(({ x }) => x)).toEqual([1, 1]);
});

test('a flat ribbon is centered', () => {
  expect(flatRibbon({ x: 1, y: 2, width: 0.4, height: 0.2 })).toMatchObject([
    { x: 0.8, y: 2, ny: 0.1, u: 0 },
    { x: 1.2, y: 2, ny: 0.1, u: 1 },
  ]);
});

test('only the part of a pipe in view is drawn, and it bulges around a fish', () => {
  const pipe = { from: 0, to: 10, y: 0, radius: 0.3, bulge: 5 };
  const points = pipeRibbon(pipe, 4, 6);
  expect(points[0].x).toBe(4);
  expect(points.at(-1).x).toBe(6);
  const widest = points.reduce((a, b) => (a.ny > b.ny ? a : b));
  expect(widest.x).toBeCloseTo(5, 1);
  expect(widest.ny).toBeGreaterThan(points[0].ny * 1.2);
  expect(pipeRibbon({ ...pipe, bulge: null }, 4, 6).every(({ ny }) => ny === 0.3)).toBe(true);
  expect(pipeRibbon(pipe, 11, 12)).toEqual([]);
});
