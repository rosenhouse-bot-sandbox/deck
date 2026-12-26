import { beforeEach, expect, test } from 'vitest';
import { createLook } from '../src/look.js';

const REACH = 0.8;
const WIDTH = 0.5;
const STEP = 1 / 30;

let look;
let swimmers;
beforeEach(() => {
  look = createLook();
  look.resize(REACH, WIDTH);
  swimmers = [];
});

const run = (seconds, each = () => {}) => {
  for (let time = 0; time < seconds; time += STEP) {
    look.step(STEP, swimmers);
    each();
  }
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
  look.resize(0, WIDTH);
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

test('the view does not rush to a fish that is far away', () => {
  look.follow({ x: -REACH });
  let { x } = look;
  run(4, () => {
    expect(x - look.x).toBeLessThan(1.01 * STEP);
    ({ x } = look);
  });
  expect(look.x).toBeCloseTo(-REACH, 1);
});

test('the view goes to the nearest fish when none is on the screen', () => {
  swimmers = [{ x: -1.2 }, { x: -0.3 }];
  run(1);
  expect(look.x).toBeGreaterThan(REACH - 0.1);
  run(4);
  expect(look.x).toBeCloseTo(-0.3, 1);
});

test('the view drifts while a fish is on the screen', () => {
  swimmers = [{ x: -1.2 }, { x: REACH - WIDTH + 0.1 }];
  run(4);
  expect(look.x).toBeGreaterThan(REACH - 0.25);
});

test('the view starts to follow and stops at the end of the tank without a jerk', () => {
  look.follow({ x: -REACH - WIDTH });
  let { x } = look;
  let speed = 0;
  run(5, () => {
    const newSpeed = (look.x - x) / STEP;
    expect(Math.abs(newSpeed - speed)).toBeLessThan(0.25);
    [x, speed] = [look.x, newSpeed];
  });
  expect(look.x).toBeCloseTo(-REACH, 1);
});

test('a fish that comes by keeps the view from looking for others', () => {
  for (let i = 0; i < 4; i++) {
    swimmers = [{ x: -0.3 }];
    run(1);
    swimmers = [{ x: look.x }];
    run(0.2);
  }
  expect(look.x).toBeGreaterThan(REACH - 0.25);
});

test('the view waits after a finger lifts before it looks for a fish', () => {
  swimmers = [{ x: -0.3 }];
  run(1.4);
  look.grab();
  look.letGo();
  run(1);
  expect(look.x).toBeGreaterThan(REACH - 0.15);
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
  look.resize(REACH, WIDTH);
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

test('the view comes back to the same place when the screen turns and turns back', () => {
  run(5);
  const { x } = look;
  look.resize(0, WIDTH);
  expect(look.x).toBe(0);
  run(5);
  look.resize(REACH, WIDTH);
  expect(look.x).toBeCloseTo(x);
});

test('the view does not sway where it can hardly move', () => {
  look.resize(0.02, WIDTH);
  run(5, () => expect(look.x).toBeGreaterThan(0));
});

test('a swipe between two frames moves the view', () => {
  look.grab();
  look.drag(-0.3);
  look.letGo();
  look.step(STEP);
  expect(look.x).toBeCloseTo(REACH - 0.3);
});

test('a frame that takes no time changes nothing', () => {
  look.grab();
  look.drag(-0.3);
  look.step(0);
  look.step(STEP);
  look.letGo();
  run(1);
  expect(look.x).toBeLessThan(REACH - 0.3);
});

test('the view goes back to the end with the pipe', () => {
  look.grab();
  look.drag(-0.1);
  look.step(STEP);
  look.letGo();
  look.reset();
  expect(look.x).toBe(REACH);
  run(1);
  expect(look.x).toBeGreaterThan(REACH - 0.1);
});
