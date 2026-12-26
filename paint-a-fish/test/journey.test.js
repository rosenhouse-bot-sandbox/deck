import { expect, test } from 'vitest';
import { ARRIVAL, JOURNEY_TIME, PIPE_Y, journeyAt, pipeAt } from '../src/journey.js';
import { GLASS, PLACES, homesAt, viewAt } from '../src/view.js';

const WIDTH = 1.43;
const from = { x: 0.1, y: -0.1, length: 1.6 };
const at = (time) => journeyAt(time, { from, length: 0.6, width: WIDTH });
const times = Array.from({ length: Math.round(JOURNEY_TIME * 100) + 1 }, (_, i) => i / 100);
const { studio } = homesAt(WIDTH);
const inTank = (x) => studio.x + x * studio.size;

test('the fish starts where it was painted, and the view with it', () => {
  expect(at(0)).toMatchObject({ place: PLACES.studio, fish: from });
});

test('the fish ends up in the pipe at the edge of the main tank, at its size there', () => {
  const { place, fish, pipe } = at(ARRIVAL);
  expect(place).toBe(PLACES.tank);
  expect(fish.length).toBeCloseTo(0.6);
  expect(fish.x - 0.3).toBeGreaterThanOrEqual(pipe.from);
  expect(inTank(pipe.from)).toBeLessThan(WIDTH);
});

test('the pipe hides the fish while the view moves', () => {
  for (const time of times.filter((time) => time <= ARRIVAL && at(time).place < 1.8)) {
    const { fish, pipe } = at(time);
    expect(fish.x - fish.length / 2).toBeGreaterThanOrEqual(pipe.from);
    expect(fish.x + fish.length / 2).toBeLessThanOrEqual(pipe.to);
  }
});

test('the pipe bulges where the fish is, but not before it is inside', () => {
  expect(at(1).pipe.bulge).toBe(null);
  expect(at(2).pipe.bulge).toBe(at(2).fish.x);
  expect(at(ARRIVAL + 0.1).pipe.bulge).toBe(null);
});

test('the fish is level with the pipe before it goes in', () => {
  expect(at(0).fish.y).not.toBe(PIPE_Y);
  expect(at(1.45).fish.y).toBeCloseTo(PIPE_Y);
});

test('the ends of the pipe are out of sight before and after', () => {
  for (const time of [0, JOURNEY_TIME]) {
    const { from, to } = at(time).pipe;
    expect({ from, to }).toEqual(pipeAt(WIDTH));
    expect(inTank(from - 0.11)).toBeGreaterThan(WIDTH);
    expect(to + 0.11).toBeLessThan(-WIDTH + 0.04);
  }
});

test('the view shows the fish go through the pipe from room to room', () => {
  for (const width of [0.7, 1.43, 2.2]) {
    const { x: middle, size } = homesAt(width).studio;
    const seen = times.filter((time) => {
      const { place, pipe } = journeyAt(time, { from, length: 0.6, width });
      const x = middle + pipe.bulge * size;
      if (pipe.bulge === null || x < GLASS.tank(width).width || pipe.bulge > -GLASS.studio(width).width) return false;
      const view = viewAt(place, width);
      expect(Math.abs(x - view.x)).toBeLessThan(width * view.size + 0.05);
      return true;
    });
    expect(seen.length).toBeGreaterThan(100);
  }
});

test('nothing jumps', () => {
  for (let i = 1; i < times.length; i++) {
    const [a, b] = [at(times[i - 1]), at(times[i])];
    expect(Math.abs(a.place - b.place)).toBeLessThan(0.02);
    if (times[i] > ARRIVAL) continue;
    expect(a.fish.x - b.fish.x).toBeGreaterThanOrEqual(0);
    expect(a.fish.x - b.fish.x).toBeLessThan(0.08);
  }
});
