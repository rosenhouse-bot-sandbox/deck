import { describe, expect, test } from 'vitest';
import { CAMERAS } from '../src/cameras.js';
import { marksFor } from '../src/marks.js';
import { DOWN, LEFT, RIGHT, UP, poseAt } from '../src/motion.js';
import { SCENES, sceneOf } from '../src/scenes/index.js';
import { AT_LINE, FAR_LANE, LEFT_LANE, MIDDLE, NEAR_LANE, RING, ROAD_EDGES, STOP_LINE } from '../src/road.js';
import { SIZES } from './sizes.js';

const STEP = 0.05;
const CLOSE = 14;
// The child jumps back from the car that drives past the bus.
const NEAR_MISSES = ['bus'];

const optionOf = (sceneId, id) => sceneOf(sceneId).options.find((option) => option.id === id);
const at = (scene, option, name, time) => poseAt(scene.actors[name].at, option.moves?.[name], time);
const times = (end) => Array.from({ length: Math.round(end / STEP) + 1 }, (_, i) => i * STEP);

// The corners and the axes of a thing on the plan.
function footprint(scene, option, name, time) {
  const { x, y, heading } = at(scene, option, name, time);
  const [length, width] = SIZES[scene.actors[name].model];
  const angle = (heading * Math.PI) / 180;
  const ahead = [Math.sin(angle), -Math.cos(angle)];
  const aside = [Math.cos(angle), Math.sin(angle)];
  const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [0, 1].map((i) => [x, y][i] + a * length * ahead[i] + b * width * aside[i]));
  return { corners, axes: [ahead, aside] };
}

// The distance between two things along the axis that separates them best. It is negative when they touch.
function distance(a, b) {
  const gaps = [...a.axes, ...b.axes].map((axis) => {
    const [[aLow, aHigh], [bLow, bHigh]] = [a, b].map(({ corners }) => {
      const along = corners.map((corner) => corner[0] * axis[0] + corner[1] * axis[1]);
      return [Math.min(...along), Math.max(...along)];
    });
    return Math.max(bLow - aHigh, aLow - bHigh);
  });
  return Math.max(...gaps);
}

function closest(scene, option, time) {
  const names = Object.keys(scene.actors);
  const feet = names.map((name) => footprint(scene, option, name, time));
  let least = Infinity;
  for (let i = 0; i < names.length; i++) for (let j = 0; j < i; j++) least = Math.min(least, distance(feet[i], feet[j]));
  return least;
}

describe.each(SCENES.map((scene) => [scene.id, scene]))('%s', (_, scene) => {
  test('one of two to four options is right', () => {
    expect(scene.options.length).toBeGreaterThanOrEqual(2);
    expect(scene.options.length).toBeLessThanOrEqual(4);
    expect(scene.options.filter(({ right }) => right)).toHaveLength(1);
  });

  test('every option has its own name', () => {
    expect(new Set(scene.options.map(({ label }) => label)).size).toBe(scene.options.length);
  });

  test('the introduction ends where every option starts', () => {
    for (const option of scene.options) {
      for (const name of Object.keys(scene.actors)) {
        const { x, y } = at(scene, scene.intro, name, scene.intro.time);
        const isOutOfSight = Math.abs(x - MIDDLE) > 500 || y > 850;
        if (isOutOfSight) continue;
        expect(at(scene, option, name, 0)).toMatchObject({ x, y });
      }
    }
  });

  test('nothing touches when the right choice plays', () => {
    const option = scene.options.find(({ right }) => right);
    for (const time of times(option.end)) expect(closest(scene, option, time), `at ${time}`).toBeGreaterThan(0);
  });

  test('a wrong choice ends just as things get too close', () => {
    if (NEAR_MISSES.includes(scene.id)) return;
    for (const option of scene.options.filter(({ right }) => !right)) {
      expect(closest(scene, option, option.oops.time), option.id).toBeLessThan(CLOSE);
      expect(closest(scene, option, option.oops.time), option.id).toBeGreaterThan(-CLOSE);
      expect(closest(scene, option, option.oops.time / 2), option.id).toBeGreaterThan(CLOSE);
    }
  });

  test('every wrong choice says why', () => {
    for (const { right, why } of scene.options) expect(Boolean(why)).toBe(!right);
  });

  test('pictures can be told apart while they are still', () => {
    if (!scene.options[0].marks) return;
    const draw = marksFor(scene.camera);
    const drawn = scene.options.map(({ marks }) => marks(draw));
    expect(new Set(drawn).size).toBe(scene.options.length);
    for (const marks of drawn) expect(marks).not.toMatch(/NaN|undefined/);
  });

  test('nothing gets behind the camera', () => {
    const { distance } = CAMERAS[scene.camera];
    for (const option of [scene.intro, ...scene.options]) {
      for (const name of Object.keys(scene.actors)) {
        for (const time of times(option.time ?? option.end ?? option.preview)) expect(at(scene, option, name, time).y).toBeLessThan(distance - 50);
      }
    }
  });
});

test('at a red light, the red car waits behind the line until the light is green', () => {
  const scene = sceneOf('light');
  const { green } = optionOf('light', 'wait');
  const front = (option, time) => at(scene, option, 'red', time).y - SIZES.car[0];
  for (const time of times(green)) expect(front(optionOf('light', 'wait'), time)).toBeGreaterThan(STOP_LINE);
  expect(front(optionOf('light', 'wait'), 4.6)).toBeLessThan(ROAD_EDGES.far);
  expect(front(optionOf('light', 'go'), 1)).toBeLessThan(STOP_LINE);
  expect(optionOf('light', 'go').green).toBeUndefined();
});

test('the red car stays before the bus while the bus flashes and the child crosses', () => {
  const scene = sceneOf('bus');
  const option = optionOf('bus', 'before');
  const [, off] = option.lights.bus.flash;
  const busFront = scene.actors.bus.at[0] - SIZES.bus[0];
  for (const time of times(off)) {
    expect(at(scene, option, 'red', time).x + SIZES.car[0]).toBeLessThan(busFront - 50);
    expect(at(scene, option, 'bus', time).moving).toBe(false);
  }
  expect(at(scene, option, 'kid', off).y).toBeGreaterThan(ROAD_EDGES.near);
  expect(at(scene, option, 'red', option.end).x).toBeGreaterThan(busFront);

  const past = optionOf('bus', 'past');
  expect(at(scene, past, 'red', past.oops.time).x).toBeGreaterThan(busFront);
  expect(at(scene, past, 'kid', 0.5).y).toBeGreaterThan(at(scene, past, 'kid', past.oops.time).y);
});

test('the red car waits before the stripes until the people are across', () => {
  const scene = sceneOf('walk');
  const stripes = 438;
  const front = (id, time) => at(scene, optionOf('walk', id), 'red', time).y - SIZES.car[0];
  const { end } = optionOf('walk', 'before');
  const across = times(end).find((time) => ['kid', 'farmer'].every((name) => at(scene, optionOf('walk', 'before'), name, time).x < MIDDLE));
  for (const time of times(across)) expect(front('before', time)).toBeGreaterThan(stripes);
  expect(front('before', end)).toBeLessThan(ROAD_EDGES.far);
  expect(front('on', optionOf('walk', 'on').rest)).toBeLessThan(stripes);
});

test('everyone stands on the right side of the road until the ambulance is past', () => {
  const scene = sceneOf('siren');
  const option = optionOf('siren', 'right');
  const place = (name, time) => at(scene, option, name, time);
  const [, halfCar] = SIZES.car;
  const meets = times(option.end).filter((time) => place('ambulance', time).x + SIZES.ambulance[0] > place('blue', time).x - SIZES.car[0]);
  const isPast = (time) => place('ambulance', time).x - SIZES.ambulance[0] > place('red', time).x + SIZES.car[0];
  const passing = meets.filter((time) => !isPast(time));
  expect(passing.length).toBeGreaterThan(5);
  for (const time of passing) {
    expect(place('red', time)).toMatchObject({ moving: false });
    expect(place('red', time).y - halfCar).toBeGreaterThan(ROAD_EDGES.near);
    expect(place('blue', time).y + halfCar).toBeLessThan(ROAD_EDGES.far);
  }
  expect(isPast(option.end)).toBe(true);
  expect(place('red', option.end).moving).toBe(true);
});

test('the red car waits behind the gate until the train is gone, the lights are off and the gate is up', () => {
  const scene = sceneOf('train');
  const option = optionOf('train', 'wait');
  const gateLine = scene.actors.gate.at[1];
  const front = ({ id }, time) => at(scene, optionOf('train', id), 'red', time).y - SIZES.car[0];
  const starts = option.moves.red[1].begin;
  for (const time of times(starts)) expect(front(option, time)).toBeGreaterThan(gateLine);
  expect(at(scene, option, 'train', starts).x + SIZES.train[0]).toBeLessThan(ROAD_EDGES.left);
  for (const gate of ['gate', 'farGate']) {
    expect(option.lights[gate].flash[1]).toBeLessThan(starts);
    expect(poseAt(scene.actors[gate].at, scene.intro.moves[gate], 0).raised).toBe(1);
    expect(poseAt(scene.actors[gate].at, scene.intro.moves[gate], scene.intro.time).raised).toBe(0);
    expect(at(scene, option, gate, option.lights[gate].flash[1] - 0.1).raised).toBe(0);
    expect(at(scene, option, gate, starts).raised).toBe(1);
  }
  expect(front(option, option.end)).toBeLessThan(ROAD_EDGES.far);
  const around = optionOf('train', 'around');
  expect(at(scene, around, 'red', around.oops.time).x).toBeLessThan(MIDDLE);
});

describe('in the roundabout', () => {
  const scene = sceneOf('circle');
  // How far counterclockwise something goes around the middle, in degrees.
  const goesAround = (id, name, end) => {
    const option = optionOf('circle', id);
    const angles = times(end)
      .map((time) => at(scene, option, name, time))
      .filter(({ x, y }) => Math.hypot(x - RING.x, y - RING.y) < RING.outer)
      .map(({ x, y }) => (Math.atan2(RING.y - y, x - RING.x) * 180) / Math.PI);
    return angles.slice(1).reduce((sum, angle, i) => sum + ((((angle - angles[i]) % 360) + 540) % 360) - 180, 0);
  };
  const { oops: wrongWay } = optionOf('circle', 'left');

  test('only the wrong way is clockwise', () => {
    const { end } = optionOf('circle', 'wait');
    expect(goesAround('wait', 'red', end)).toBeGreaterThan(90);
    expect(goesAround('wait', 'blue', end)).toBeGreaterThan(90);
    expect(goesAround('left', 'red', wrongWay.time)).toBeLessThan(0);
  });

  test('the car inside goes first', () => {
    const isInside = (id, time) => Math.hypot(at(scene, optionOf('circle', id), 'red', time).x - RING.x, at(scene, optionOf('circle', id), 'red', time).y - RING.y) < RING.outer + SIZES.car[0];
    const bluePasses = times(6).find((time) => at(scene, optionOf('circle', 'wait'), 'blue', time).x > RING.x + RING.inner);
    for (const time of times(bluePasses)) expect(isInside('wait', time)).toBe(false);
    expect(isInside('push', optionOf('circle', 'push').oops.time)).toBe(true);
  });
});

test('without signs, the car on the right goes first', () => {
  const scene = sceneOf('corner');
  const right = scene.options.find((option) => option.right);
  const start = (name) => right.moves[name][0].begin;
  // Red has blue on its right, and yellow has red on its right.
  expect(scene.actors.red.at[2]).toBe(UP);
  expect(scene.actors.blue.at.slice(1)).toEqual([FAR_LANE, LEFT]);
  expect(scene.actors.yellow.at.slice(1)).toEqual([NEAR_LANE, RIGHT]);
  expect(start('blue')).toBeLessThan(start('red'));
  expect(start('red')).toBeLessThan(start('yellow'));
});

describe('left on red', () => {
  const scene = sceneOf('left');
  const speedAtLine = (id) => {
    const option = optionOf('left', id);
    return Math.min(...times(option.oops?.time ?? option.end).filter((time) => at(scene, option, 'red', time).y <= AT_LINE + 0.5).map((time) => {
      const [a, b] = [time, time + STEP].map((t) => at(scene, option, 'red', t));
      return Math.hypot(b.x - a.x, b.y - a.y);
    }));
  };
  const laneAfter = (id) => at(scene, optionOf('left', id), 'red', 9).y;

  test('only a full stop at the line is right', () => {
    expect(speedAtLine('near')).toBe(0);
    expect(speedAtLine('far')).toBe(0);
    expect(speedAtLine('roll')).toBeGreaterThan(0);
  });

  test('the nearest lane is right, and the far one is not', () => {
    expect(laneAfter('near')).toBe(NEAR_LANE);
    expect(laneAfter('far')).toBe(FAR_LANE);
    expect(optionOf('left', 'near').lane).toBe(NEAR_LANE);
    expect(optionOf('left', 'far').lane).toBe(FAR_LANE);
  });

  test('everyone on the street drives the same way', () => {
    expect([scene.actors.white.at[2], scene.actors.blue.at[2]]).toEqual([LEFT, LEFT]);
  });
});

test('the red car passes only where the line allows it, and meets a truck there', () => {
  const scene = sceneOf('line');
  const [, halfWidth] = SIZES.car;
  const crosses = (id) => times(3).some((time) => at(scene, optionOf('line', id), 'red', time).x - halfWidth < MIDDLE);
  expect(['broken', 'double', 'white'].map(crosses)).toEqual([true, false, true]);
  expect(scene.actors.truck.at[2]).toBe(DOWN);
  expect(at(scene, optionOf('line', 'double'), 'truck', 4.4).y).toBeGreaterThan(700);
});

test('each card paints its own line', () => {
  for (const { line, card } of sceneOf('line').options) expect(card).toBe(`line-${line}`);
});

test('a truck is on the hill when the player chooses a line', () => {
  const { actors, intro } = sceneOf('line');
  const { crest } = CAMERAS.highway;
  const truck = (time) => poseAt(actors.truck.at, intro.moves.truck, time);
  expect(truck(0).y).toBeLessThan(crest - 500);
  expect(truck(intro.time)).toMatchObject({ x: LEFT_LANE, y: actors.truck.at[1] });
  expect(actors.truck.at[1]).toBeGreaterThan(crest - 100);
  expect(actors.truck.at[1]).toBeLessThan(crest);
});

test('the driver slows down for the deer only with the deer sign', () => {
  const scene = sceneOf('sign');
  const brakes = ({ id }) => optionOf('sign', id).lights.red.brake[0];
  const deerSteps = ({ id }) => optionOf('sign', id).moves.deer[0].begin;
  for (const option of scene.options) expect(brakes(option) < deerSteps(option), option.id).toBe(Boolean(option.right));
});
