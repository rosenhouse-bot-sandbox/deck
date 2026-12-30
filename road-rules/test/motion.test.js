import { expect, test } from 'vitest';
import { LEFT, RIGHT, UP, leg, part, poseAt, straight, turn } from '../src/motion.js';

const HOME = [10, 20, RIGHT];

test('something without legs waits at home', () => {
  expect(poseAt(HOME, undefined, 3)).toEqual({ x: 10, y: 20, heading: RIGHT, moving: false });
});

test('a leg moves between its times, and waits outside of them', () => {
  const legs = [leg(1, 3, straight([0, 0], [100, 40]), 'steady')];
  expect(poseAt(HOME, legs, 0)).toMatchObject({ x: 0, y: 0, heading: RIGHT, moving: false });
  expect(poseAt(HOME, legs, 2)).toMatchObject({ x: 50, y: 20, moving: true });
  expect(poseAt(HOME, legs, 9)).toMatchObject({ x: 100, y: 40, moving: false });
});

test('legs follow each other', () => {
  const legs = [leg(0, 1, straight([0, 0], [10, 0])), leg(2, 3, straight([10, 0], [10, 50]))];
  expect(poseAt(HOME, legs, 1.5)).toMatchObject({ x: 10, y: 0, moving: false });
  expect(poseAt(HOME, legs, 3)).toMatchObject({ x: 10, y: 50 });
});

test('a stopping leg is fast first, and a starting leg is fast last', () => {
  const half = (pace) => poseAt(HOME, [leg(0, 1, straight([0, 0], [100, 0]), pace)], 0.5).x;
  expect(half('stop')).toBeCloseTo(75);
  expect(half('start')).toBeCloseTo(25);
});

test('a turn rounds its corner, and points where it goes', () => {
  const path = turn([100, 200], [100, 100], [0, 100]);
  expect(path(0)).toMatchObject({ x: 100, y: 200 });
  expect(path(0).heading).toBeCloseTo(UP);
  expect(path(1)).toMatchObject({ x: 0, y: 100 });
  expect(path(1).heading).toBeCloseTo(LEFT);
  const middle = path(0.5);
  expect(middle.heading).toBeCloseTo(-45, 0);
  expect(Math.hypot(middle.x - 100, middle.y - 100)).toBeGreaterThan(15);
});

test('a part of a path starts and ends inside it', () => {
  const path = part(straight([0, 0], [100, 0]), 0.2, 0.6);
  expect(path(0).x).toBeCloseTo(20);
  expect(path(1).x).toBeCloseTo(60);
});
