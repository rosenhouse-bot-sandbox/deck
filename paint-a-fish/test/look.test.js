import { beforeEach, expect, test } from 'vitest';
import { createLook } from '../src/look.js';

const REACH = 0.8;
const STEP = 1 / 30;

let look;
beforeEach(() => {
  look = createLook();
  look.resize(REACH);
});

const run = (seconds, each = () => {}) => {
  for (let time = 0; time < seconds; time += STEP) each(look.step(STEP), look.x);
};

test('the view starts at the end with the pipe', () => {
  expect(look.x).toBe(REACH);
});

test('the view drifts slowly from end to end, and never past them', () => {
  const xs = [REACH];
  run(120, () => xs.push(look.x));
  for (let i = 1; i < xs.length; i++) expect(Math.abs(xs[i] - xs[i - 1])).toBeLessThan(0.1 * STEP);
  expect(Math.min(...xs)).toBe(-REACH);
  expect(Math.max(...xs.slice(1500))).toBe(REACH);
});

test('the view does not move where the whole tank shows', () => {
  look.resize(0);
  look.grab();
  look.drag(-0.5);
  run(1);
  look.letGo();
  run(5);
  expect(look.x).toBeCloseTo(0);
});

test('the view follows a finger, and rests while the finger does', () => {
  look.grab();
  look.drag(-0.5);
  look.step(STEP);
  expect(look.x).toBeCloseTo(REACH - 0.5);
  run(2);
  expect(look.x).toBeCloseTo(REACH - 0.5);
});

test('the view glides on after a swipe, and then drifts the same way', () => {
  look.grab();
  for (let i = 0; i < 6; i++) {
    look.drag(-0.04);
    look.step(STEP);
  }
  const swiped = look.x;
  look.letGo();
  run(0.5);
  expect(look.x).toBeLessThan(swiped - 0.1);
  look.grab();
  look.drag(-0.5 - look.x);
  run(1);
  for (let i = 0; i < 6; i++) {
    look.drag(0.04);
    look.step(STEP);
  }
  look.letGo();
  run(3);
  const { x } = look;
  run(1);
  expect(look.x).toBeGreaterThan(x);
});

test('the view follows a fish for a while', () => {
  const swimmer = { x: REACH };
  look.follow(swimmer);
  run(4, () => (swimmer.x = Math.max(-0.2, swimmer.x - 0.5 * STEP)));
  expect(look.x).toBeCloseTo(-0.2, 1);
  run(5);
  swimmer.x = REACH;
  const { x } = look;
  run(1);
  expect(Math.abs(look.x - x)).toBeLessThan(0.1);
});

test('a finger ends following', () => {
  look.follow({ x: -REACH });
  look.grab();
  look.letGo();
  run(1);
  expect(look.x).toBeGreaterThan(REACH - 0.1);
});

test('people who prefer less motion move the view themselves', () => {
  look = createLook({ reducedMotion: () => true });
  look.resize(REACH);
  look.follow({ x: -REACH });
  run(5);
  expect(look.x).toBe(REACH);
  look.grab();
  look.drag(-0.5);
  look.step(STEP);
  look.letGo();
  const { x } = look;
  run(2);
  expect(look.x).toBe(x);
});

test('the view stays in the tank when the screen turns', () => {
  look.resize(0.1);
  expect(look.x).toBe(0.1);
});

test('the view goes back to the end with the pipe', () => {
  run(5);
  look.grab();
  look.drag(-0.5);
  look.reset();
  expect(look.x).toBe(REACH);
  look.step(STEP);
  expect(look.x).toBe(REACH);
});
