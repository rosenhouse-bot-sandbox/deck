import { expect, test } from 'vitest';
import { ARRIVAL, JOURNEY_TIME, PIPE_Y, journeyAt, openPipeAt, pipeAt } from '../src/journey.js';
import { studioAt } from '../src/view.js';

const WIDTH = 1.43;
const from = { x: studioAt(WIDTH) + 0.1, y: -0.1, length: 1.6 };
const at = (time) => journeyAt(time, { from, length: 0.6, width: WIDTH });
const times = Array.from({ length: 571 }, (_, i) => i / 100);

test('the fish starts where it was painted, and the view with it', () => {
  expect(at(0)).toMatchObject({ view: { x: studioAt(WIDTH), zoom: 1 }, fish: from });
});

test('the fish ends up in the pipe at the edge of the tank, at its size there', () => {
  const { view, fish, pipe } = at(ARRIVAL);
  expect(view).toEqual({ x: 0, zoom: 1 });
  expect(fish.length).toBeCloseTo(0.6);
  expect(fish.x - 0.3).toBeGreaterThanOrEqual(pipe.from);
  expect(pipe.from).toBeLessThan(WIDTH);
});

test('the pipe hides the fish while the view moves', () => {
  for (const time of times.filter((time) => time <= ARRIVAL && at(time).view.x < studioAt(WIDTH) - 0.4)) {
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
    expect(from - 0.11).toBeGreaterThan(WIDTH);
    expect(to + 0.11).toBeLessThan(studioAt(WIDTH) - WIDTH + 0.04);
  }
});

test('the fish crosses the room between the tanks in the pipe', () => {
  const { from, to } = openPipeAt(WIDTH);
  expect(to - from).toBeGreaterThan(1);
  const crossing = times.filter((time) => at(time).pipe.bulge > from && at(time).pipe.bulge < to);
  expect(crossing.length).toBeGreaterThan(50);
  expect(at(crossing[Math.floor(crossing.length / 2)]).view.zoom).toBeLessThan(0.5);
});

test('nothing jumps', () => {
  for (let i = 1; i < times.length; i++) {
    const [a, b] = [at(times[i - 1]), at(times[i])];
    expect(Math.abs(a.view.x - b.view.x)).toBeLessThan(0.08);
    if (times[i] > ARRIVAL) continue;
    expect(a.fish.x - b.fish.x).toBeGreaterThanOrEqual(0);
    expect(a.fish.x - b.fish.x).toBeLessThan(0.08);
  }
});
