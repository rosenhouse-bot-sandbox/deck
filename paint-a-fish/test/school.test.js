import { beforeEach, expect, test } from 'vitest';
import { LOOP_TIME, createSchool, lengthOf } from '../src/school.js';
import { SPECIES } from '../src/species/index.js';

const WIDTH = 1.43;
const STEP = 1 / 30;
const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const fishes = (count) => Array.from({ length: count }, (_, i) => ({ id: i, species: SPECIES[i % SPECIES.length] }));

let school;
beforeEach(() => {
  school = createSchool(seeded(7));
  school.resize(WIDTH);
});

const run = (seconds, each = () => {}) => {
  for (let time = 0; time < seconds; time += STEP) each(school.step(STEP));
};

test('fish swim all over the tank, and stay in it', () => {
  for (const fish of fishes(8)) school.add(fish);
  const xs = [];
  const ys = [];
  run(120, () => {
    for (const { x, y, z } of school.swimmers) {
      xs.push(x);
      ys.push(y);
      expect(z).toBeGreaterThanOrEqual(0);
      expect(z).toBeLessThanOrEqual(1);
    }
  });
  expect(Math.min(...xs)).toBeLessThan(-WIDTH * 0.8);
  expect(Math.max(...xs)).toBeGreaterThan(WIDTH * 0.8);
  expect(Math.max(...xs.map(Math.abs))).toBeLessThan(WIDTH * 1.5);
  expect(Math.max(...ys)).toBeGreaterThan(0.4);
  expect(Math.min(...ys)).toBeLessThan(-0.3);
  expect(Math.max(...ys.map(Math.abs))).toBeLessThan(0.8);
});

test('a fish only swims the way it faces', () => {
  for (const fish of fishes(8)) school.add(fish);
  let turns = 0;
  let before = new Map();
  run(60, () => {
    for (const swimmer of school.swimmers) {
      const last = before.get(swimmer);
      if (last) {
        const facing = -Math.cos((last.yaw + swimmer.yaw) / 2);
        if (Math.abs(facing) > 0.2) expect(Math.sign(swimmer.x - last.x)).toBe(Math.sign(facing));
        if (Math.abs(facing) < 0.2) turns++;
      }
    }
    before = new Map(school.swimmers.map((swimmer) => [swimmer, { ...swimmer }]));
  });
  expect(turns).toBeGreaterThan(10);
});

test('a crowd takes turns, so that every fish gets seen', () => {
  const all = fishes(40);
  for (const fish of all) school.add(fish);
  const most = school.swimmers.length;
  expect(most).toBe(Math.round(12 * WIDTH));
  const seen = new Set();
  run(400, () => {
    expect(school.swimmers.length).toBeLessThanOrEqual(most + 2);
    for (const { fish, x } of school.swimmers) if (Math.abs(x) < WIDTH) seen.add(fish.id);
  });
  expect(seen.size).toBe(40);
});

test('a fish leaves and enters out of sight', () => {
  for (const fish of fishes(40)) school.add(fish);
  let before = new Map();
  run(60, () => {
    const now = new Map(school.swimmers.map((swimmer) => [swimmer, swimmer.x]));
    const inView = ({ fish }, x) => Math.abs(x) - fish.species.length / 2 < WIDTH;
    for (const [swimmer, x] of before) if (!now.has(swimmer)) expect(inView(swimmer, x)).toBe(false);
    if (before.size) for (const [swimmer, x] of now) if (!before.has(swimmer)) expect(inView(swimmer, x)).toBe(false);
    before = now;
  });
});

test('few fish never leave', () => {
  for (const fish of fishes(5)) school.add(fish);
  run(60, () => expect(school.swimmers).toHaveLength(5));
});

test('a narrower tank holds fewer fish', () => {
  for (const fish of fishes(17)) school.add(fish);
  school.resize(0.7);
  run(60);
  expect(school.swimmers.length).toBeLessThanOrEqual(9);
});

test('a painted fish goes into a full tank where it was let go', () => {
  for (const fish of fishes(30)) school.add(fish);
  const [fish] = fishes(1);
  const swimmer = school.add(fish, { x: 1, y: 0.2, z: 1, target: { x: -1 } });
  expect(school.swimmers).toContain(swimmer);
  expect(swimmer).toMatchObject({ fish, x: 1, y: 0.2, z: 1 });
  expect(swimmer.target.x).toBe(-1);
});

test('a fish swims to food and eats it', () => {
  const swimmer = school.add(fishes(1)[0], { x: -1, y: 0.4, z: 0.5, yaw: 0 });
  school.feed(0.8, 0.1);
  expect(school.flakes).toHaveLength(3);
  let eaten = 0;
  run(8, (flakes) => (eaten += flakes.length));
  expect(eaten).toBe(3);
  expect(school.flakes).toHaveLength(0);
  expect(swimmer.x).toBeGreaterThan(0);
});

test('food sinks to the sand and stays there', () => {
  school.feed(0, 0.9);
  run(2);
  expect(school.flakes[0].y).toBeLessThan(0.7);
  run(20);
  expect(school.flakes.map(({ y }) => y)).toEqual([-0.67, -0.67, -0.67]);
});

test('there is only so much food', () => {
  for (let i = 0; i < 50; i++) school.feed(0, 0);
  expect(school.flakes).toHaveLength(30);
});

test('a touch finds the fish in front, or none', () => {
  const [fish, other] = fishes(2);
  const front = school.add(fish, { x: 0, y: 0, z: 0.9 });
  school.add(other, { x: 0.05, y: 0, z: 0.2 });
  expect(school.at(0.02, 0.01)).toBe(front);
  expect(school.at(lengthOf(front) * 0.45, 0)).toBe(front);
  expect(school.at(0, 0.5)).toBe(null);
  expect(school.at(0.8, 0)).toBe(null);
});

test('a loop ends, and a second touch does not start it over', () => {
  const swimmer = school.add(fishes(1)[0]);
  school.loop(swimmer);
  run(LOOP_TIME / 2);
  const half = swimmer.loop;
  expect(half).toBeGreaterThan(0.4);
  school.loop(swimmer);
  expect(swimmer.loop).toBe(half);
  run(LOOP_TIME * 0.6);
  expect(swimmer.loop).toBe(null);
});
