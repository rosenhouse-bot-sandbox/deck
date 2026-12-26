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
  expect(most).toBe(Math.round(16 * WIDTH));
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

test('the fish that has been in the tank longest leaves, by the nearer side and past any food', () => {
  const all = fishes(40);
  school.add(all[0], { x: 0.4, y: 0, yaw: 0 });
  for (const fish of all.slice(1)) school.add(fish);
  const [oldest] = school.swimmers;
  run(10, () => {
    if (!oldest.leaving) oldest.x = 0.4;
  });
  expect(oldest.fish).toBe(all[0]);
  let least = oldest.x;
  run(12, () => {
    school.feed(-0.5, 0);
    least = Math.min(least, oldest.x);
  });
  expect(least).toBeGreaterThan(-0.2);
  expect(school.swimmers).not.toContain(oldest);
});

test('a fish that enters faces into the tank', () => {
  for (const fish of fishes(40)) school.add(fish);
  const present = new Set(school.swimmers);
  let entered = 0;
  run(100, () => {
    for (const swimmer of school.swimmers) {
      if (present.has(swimmer)) continue;
      present.add(swimmer);
      entered++;
      expect(Math.cos(swimmer.yaw)).toBe(Math.sign(swimmer.x));
    }
  });
  expect(entered).toBeGreaterThan(5);
});

test('few fish never leave', () => {
  for (const fish of fishes(5)) school.add(fish);
  run(60, () => expect(school.swimmers).toHaveLength(5));
});

test('a narrower tank holds fewer fish', () => {
  for (const fish of fishes(23)) school.add(fish);
  school.resize(0.7);
  run(90);
  expect(school.swimmers.length).toBeLessThanOrEqual(12);
});

test('a very narrow tank still holds eight fish', () => {
  school.resize(0.4);
  for (const fish of fishes(20)) school.add(fish);
  expect(school.swimmers).toHaveLength(8);
});

test('fish come back into a tank that got narrower', () => {
  school.resize(3);
  const swimmer = school.add(fishes(1)[0], { x: 2.8, target: { x: 3 } });
  swimmer.patience = 60;
  school.resize(1);
  run(12);
  expect(swimmer.x).toBeLessThan(1.3);
});

test('a fish that cannot reach its goal looks for another', () => {
  const swimmer = school.add(fishes(1)[0], { x: 0, y: 0, target: { x: 1, y: 0.5 } });
  const { target } = swimmer;
  school.step(swimmer.patience + 0.01);
  expect(swimmer.target).not.toBe(target);
});

test('a fish that reaches its goal looks for another', () => {
  const swimmer = school.add(fishes(1)[0], { x: 0, y: 0, yaw: 0, target: { x: -0.5, y: 0 } });
  const { target } = swimmer;
  run(0.5);
  expect(swimmer.target).toBe(target);
  run(1.5);
  expect(swimmer.target).not.toBe(target);
});

test('a turn swings away from the nearer wall, the glass or the back', () => {
  for (const [z, away] of [[0.9, -1], [0.1, 1]]) {
    const swimmer = school.add(fishes(1)[0], { x: 0, y: 0, z, yaw: 0, target: { x: 1, z } });
    run(0.6);
    expect(Math.sign(swimmer.z - z)).toBe(away);
  }
});

test('a faster fish beats its tail faster', () => {
  const beats = ['nurse-shark', 'pompano'].map((id) => {
    const swimmer = school.add({ species: SPECIES.find((species) => species.id === id) }, { beat: 0 });
    run(1);
    return swimmer.beat;
  });
  expect(beats[0]).toBeGreaterThan(3);
  expect(beats[1]).toBeGreaterThan(beats[0] * 1.2);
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
  let farthest = -1;
  run(8, (flakes) => {
    eaten += flakes.length;
    farthest = Math.max(farthest, swimmer.x);
  });
  expect(eaten).toBe(3);
  expect(school.flakes).toHaveLength(0);
  expect(farthest).toBeGreaterThan(0.4);
});

test('a fish at the back seems to swim more slowly', () => {
  const [near, far] = [1, 0].map((z) => {
    const swimmer = school.add(fishes(1)[0], { x: 0, y: 0, z, yaw: 0, target: { x: -1, y: 0, z } });
    run(1);
    return Math.abs(swimmer.x);
  });
  expect(far).toBeLessThan(near * 0.6);
});

test('a fish that comes out of the pipe grows to its size', () => {
  const swimmer = school.add(fishes(1)[0], { growth: 0.4 });
  const lengths = [];
  run(1, () => lengths.push(lengthOf(swimmer) / lengthOf({ ...swimmer, growth: 1 })));
  expect(lengths[0]).toBeLessThan(0.5);
  for (let i = 1; i < lengths.length; i++) expect(lengths[i]).toBeGreaterThanOrEqual(lengths[i - 1]);
  expect(lengths.at(-1)).toBe(1);
});

test('a fish does not dither around its food', () => {
  for (const species of SPECIES) {
    for (let seed = 1; seed <= 30; seed++) {
      const rng = seeded(seed * 31);
      school = createSchool(rng);
      school.resize(WIDTH);
      const swimmer = school.add({ species });
      run(2);
      school.feed((rng() - 0.5) * 2.4, rng() * 1.3 - 0.6);
      let turns = 0;
      let { heading } = swimmer;
      run(25, () => {
        if (school.flakes.length && swimmer.heading !== heading) turns++;
        heading = swimmer.heading;
      });
      expect(school.flakes).toHaveLength(0);
      expect(turns).toBeLessThanOrEqual(5);
    }
  }
});

test('a fish goes for the nearest food', () => {
  const swimmer = school.add(fishes(1)[0], { x: 0, y: 0, yaw: 0 });
  school.feed(1.2, 0);
  school.feed(-0.8, 0);
  run(1.5);
  expect(swimmer.x).toBeLessThan(-0.3);
});

test('food sinks to the sand and stays there', () => {
  school.feed(0, 0.9);
  run(2);
  expect(school.flakes[0].y).toBeLessThan(0.7);
  run(20);
  expect(school.flakes.map(({ y }) => y)).toEqual([-0.75, -0.75, -0.75]);
});

test('there is only so much food', () => {
  for (let i = 0; i < 50; i++) school.feed(0, 0);
  expect(school.flakes).toHaveLength(30);
});

test('a touch finds the fish in front, or none', () => {
  const [fish, other] = fishes(2);
  const front = school.add(fish, { x: 0, y: 0, z: 0.9 });
  school.add(other, { x: 0.05, y: 0, z: 0.2 });
  expect(school.at(() => 0.02, 0.01)).toBe(front);
  expect(school.at(() => lengthOf(front) * 0.45, 0)).toBe(front);
  expect(school.at(() => 0, 0.5)).toBe(null);
  expect(school.at(() => 0.8, 0)).toBe(null);
});

test('a touch finds a fish where it shows at its depth', () => {
  const swimmer = school.add(fishes(1)[0], { x: 0.5, y: 0, z: 0 });
  expect(school.at((z) => 0.5 + z, 0)).toBe(swimmer);
  expect(school.at((z) => 1.5 - z, 0)).toBe(null);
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
