import { describe, expect, test } from 'vitest';
import { CAMERAS, slopeAt } from '../src/cameras.js';
import { statesAt } from '../src/states.js';
import { marksFor } from '../src/marks.js';
import { DOWN, LEFT, RIGHT, UP, poseAt } from '../src/motion.js';
import { SCENES, sceneOf } from '../src/scenes/index.js';
import { AT_LINE, FAR_LANE, LEFT_LANE, MIDDLE, NEAR_LANE, RIGHT_LANE, RING, ROAD_EDGES, STOP_LINE } from '../src/road.js';
import { SIZES } from './sizes.js';

const STEP = 0.05;
const CLOSE = 14;
// The child jumps back from the car.
const NEAR_MISSES = ['past', 'go'];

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

// The driver of the red car is in it, or works at its wheels.
const isThere = ({ states }, name, time) => name !== 'driver' || statesAt(states?.driver, time, 0).includes('outside');

function closest(scene, option, time) {
  const names = Object.keys(scene.actors).filter((name) => isThere(option, name, time));
  const feet = names.map((name) => footprint(scene, option, name, time));
  let least = Infinity;
  for (let i = 0; i < names.length; i++) {
    for (let j = 0; j < i; j++) if (names[i] !== 'driver' || names[j] !== 'red') least = Math.min(least, distance(feet[i], feet[j]));
  }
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
        if (isOutOfSight || !isThere(option, name, 0)) continue;
        expect(at(scene, option, name, 0)).toMatchObject({ x, y });
      }
    }
  });

  test('nothing jumps from one place to another', () => {
    for (const { moves = {} } of [scene.intro, ...scene.options]) {
      for (const legs of Object.values(moves)) {
        legs.slice(1).forEach(({ path }, i) => {
          const [from, to] = [legs[i].path(1), path(0)];
          expect(to.x).toBeCloseTo(from.x);
          expect(to.y).toBeCloseTo(from.y);
        });
      }
    }
  });

  test('nothing touches when the right choice plays', () => {
    const option = scene.options.find(({ right }) => right);
    for (const time of times(option.end)) expect(closest(scene, option, time), `at ${time}`).toBeGreaterThan(0);
  });

  test('a wrong choice ends just as things get too close', () => {
    for (const option of scene.options.filter(({ right }) => !right)) {
      if (option.moves.kid && NEAR_MISSES.includes(option.id)) continue;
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
    const drawn = scene.options.map(({ marks, line }) => marks(draw) + (line ?? ''));
    expect(new Set(drawn).size).toBe(scene.options.length);
    for (const marks of drawn) expect(marks).not.toMatch(/NaN|undefined/);
  });

  test('a picture does not go on for longer than its scene', () => {
    for (const { preview, end = Infinity } of scene.options) if (preview) expect(preview).toBeLessThanOrEqual(end);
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
  const [, off] = option.states.bus.flash;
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
  const option = optionOf('walk', 'before');
  const across = times(option.end).find((time) => ['kid', 'farmer'].every((name) => at(scene, option, name, time).x < ROAD_EDGES.left));
  for (const time of times(across)) expect(front('before', time)).toBeGreaterThan(stripes);
  expect(front('before', option.end)).toBeLessThan(ROAD_EDGES.far);
  expect(front('on', optionOf('walk', 'on').rest)).toBeLessThan(stripes);

  const { oops } = optionOf('walk', 'go');
  const kid = (time) => at(scene, optionOf('walk', 'go'), 'kid', time).x;
  expect(front('go', oops.time)).toBeLessThan(stripes);
  expect(kid(0.6)).toBeLessThan(kid(0));
  expect(kid(oops.time)).toBeGreaterThan(kid(0.6));
});

test('everyone stands on the right side of the road until the ambulance is past', () => {
  const scene = sceneOf('siren');
  const option = optionOf('siren', 'right');
  const place = (name, time) => at(scene, option, name, time);
  const [halfLength, halfWidth] = SIZES.car;
  const front = (time) => place('ambulance', time).x + SIZES.ambulance[0];
  const meets = times(option.end).filter((time) => front(time) > place('blue', time).x - halfLength);
  expect(meets.length).toBeGreaterThan(5);
  for (const time of meets) {
    expect(place('red', time).moving).toBe(false);
    expect(place('red', time).y - halfWidth).toBeGreaterThan(ROAD_EDGES.near);
    expect(place('blue', time).y + halfWidth).toBeLessThan(ROAD_EDGES.far);
  }
  expect(place('red', option.end).heading).toBeCloseTo(RIGHT, -1);
  expect(place('blue', option.end).heading).toBeCloseTo(LEFT, -1);
  expect(front(option.end)).toBeGreaterThan(1300);
});

test('the red car waits behind the gate until the train is gone, the gate is up, and the lights are off', () => {
  const scene = sceneOf('train');
  const option = optionOf('train', 'wait');
  const [, gateLine] = scene.actors.gate.at;
  const front = (time) => at(scene, option, 'red', time).y - SIZES.car[0];
  const trainEnd = (time) => at(scene, option, 'train', time).x + SIZES.train[0];
  const starts = option.moves.red[1].begin;
  for (const time of times(starts)) expect(front(time)).toBeGreaterThan(gateLine);
  for (const gate of ['gate', 'farGate']) {
    const raised = (time) => at(scene, option, gate, time).raised;
    const arrives = (time) => poseAt(scene.actors[gate].at, scene.intro.moves[gate], time).raised;
    const [on, off] = option.states[gate].flash;
    expect([arrives(0), arrives(scene.intro.time)]).toEqual([1, 0]);
    expect(trainEnd(times(off).find((time) => raised(time) > 0))).toBeLessThan(ROAD_EDGES.left);
    expect([on, raised(off)]).toEqual([0, 1]);
    expect(off).toBeLessThan(starts);
  }
  expect(front(option.end)).toBeLessThan(ROAD_EDGES.far);
  const around = optionOf('train', 'around');
  expect(at(scene, around, 'red', around.oops.time).x).toBeLessThan(MIDDLE);
});

test('the red car gets its chains beside the road, and only then drives on', () => {
  const scene = sceneOf('chains');
  const has = (id, name, what, time) => statesAt(optionOf('chains', id).states[name], time, 0).includes(what);
  const { end } = optionOf('chains', 'side');
  const red = (time) => at(scene, optionOf('chains', 'side'), 'red', time);
  const works = times(end).filter((time) => has('side', 'driver', 'outside', time));
  expect(works.length).toBeGreaterThan(20);
  for (const time of works) {
    expect(red(time).moving).toBe(false);
    expect(red(time).y - SIZES.car[1]).toBeGreaterThan(ROAD_EDGES.near);
  }
  expect([works[0], works.at(-1), end].map((time) => has('side', 'red', 'chains', time))).toEqual([false, true, true]);
  expect(red(end).y).toBeCloseTo(NEAR_LANE, 0);
  // The car works its way up the mountain, but gets its chains on level ground.
  expect(slopeAt('mountain', red(works[0]).x)).toBe(0);
  expect(slopeAt('mountain', red(end).x)).toBeGreaterThan(0);
  expect(scene.camera).toBe('mountain');

  const inLane = optionOf('chains', 'lane');
  expect(has('lane', 'driver', 'outside', inLane.oops.time)).toBe(true);
  expect(at(scene, inLane, 'red', inLane.oops.time).y).toBe(NEAR_LANE);
  const slides = optionOf('chains', 'on');
  expect(has('on', 'red', 'chains', slides.oops.time)).toBe(false);
  expect(Math.abs(at(scene, slides, 'red', slides.oops.time).heading - RIGHT)).toBeGreaterThan(20);
});

describe('in the roundabout', () => {
  const scene = sceneOf('circle');
  const { end } = optionOf('circle', 'wait');
  const fromMiddle = (id, name, time) => {
    const { x, y } = at(scene, optionOf('circle', id), name, time);
    return { right: x - RING.x, up: RING.y - y, away: Math.hypot(x - RING.x, y - RING.y) };
  };
  // How far counterclockwise something goes around the middle, in degrees.
  const goesAround = (id, name, until) => {
    const angles = times(until)
      .map((time) => fromMiddle(id, name, time))
      .filter(({ away }) => away < RING.outer)
      .map(({ right, up }) => (Math.atan2(up, right) * 180) / Math.PI);
    return angles.slice(1).reduce((sum, angle, i) => sum + ((angle - angles[i] + 540) % 360) - 180, 0);
  };

  test('only the wrong way is clockwise', () => {
    expect(goesAround('wait', 'red', end)).toBeGreaterThan(90);
    expect(goesAround('wait', 'blue', end)).toBeGreaterThan(90);
    expect(goesAround('left', 'red', optionOf('circle', 'left').oops.time)).toBeLessThan(0);
  });

  test('the car inside goes first', () => {
    const isInside = (id, time) => fromMiddle(id, 'red', time).away < RING.outer + SIZES.car[0];
    const bluePasses = times(end).find((time) => fromMiddle('wait', 'blue', time).right > RING.inner);
    for (const time of times(bluePasses)) expect(isInside('wait', time)).toBe(false);
    expect(isInside('push', optionOf('circle', 'push').oops.time)).toBe(true);
  });

  test('cars signal to the right before they leave', () => {
    for (const name of ['red', 'blue']) {
      const inside = times(end).filter((time) => fromMiddle('wait', name, time).away < RING.outer);
      const leaves = inside.at(-1);
      const [on, off] = optionOf('circle', 'wait').states[name].blinkRight;
      expect(on).toBeGreaterThan(inside[0]);
      expect(on).toBeLessThan(leaves - 0.4);
      expect(off).toBeGreaterThanOrEqual(leaves);
    }
  });
});

test.each(['light', 'walk', 'bus', 'siren', 'train', 'circle', 'street', 'oncoming'])('%s: the red car shows its brakes while it waits', (id) => {
  const scene = sceneOf(id);
  const option = scene.options.find(({ right }) => right);
  const [stops, starts = { begin: option.end }] = option.moves.red;
  for (const time of times(starts.begin - 0.3)) if (time > stops.end) expect(statesAt(option.states.red, time, 0), `at ${time}`).toContain('brake');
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

test('on green, the red car turns left only after the blue car is past', () => {
  const scene = sceneOf('oncoming');
  const front = (id, time) => at(scene, optionOf('oncoming', id), 'red', time).y - SIZES.car[0];
  const option = optionOf('oncoming', 'wait');
  const past = times(option.end).find((time) => at(scene, option, 'blue', time).y - SIZES.car[0] > ROAD_EDGES.near);
  for (const time of times(past)) expect(front('wait', time)).toBeGreaterThan(STOP_LINE);
  expect(at(scene, option, 'red', option.end)).toMatchObject({ y: FAR_LANE });
  expect(at(scene, option, 'red', option.end).x).toBeLessThan(ROAD_EDGES.left);
  expect(front('turn', optionOf('oncoming', 'turn').oops.time)).toBeLessThan(ROAD_EDGES.near);
  for (const { green } of [scene.intro, ...scene.options]) expect(green).toBe(0);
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

  test('the lesson links to the driver manual', () => {
    expect(scene.lesson.source.href).toMatch(/^https:\/\/www\.oregon\.gov\/odot\/dmv\//);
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

// The times when a lamp of the red car is on.
const lampOf = (option, name) => option.states.red[name] ?? [Infinity, -Infinity];
// When the red car leaves its place across the road, in the direction of `axis`, and when it is there for good.
function leavesAndArrives(scene, option, axis, until = option.end) {
  const place = (time) => at(scene, option, 'red', time)[axis];
  const all = times(until);
  return [all.find((time) => Math.abs(place(time) - place(0)) > 4), all.findLast((time) => Math.abs(place(time) - place(until)) > 4)];
}

describe('past a slow car', () => {
  const scene = sceneOf('half');
  const option = optionOf('half', 'mine');
  const y = (name, time) => at(scene, option, name, time).y;
  const x = (time) => at(scene, option, 'red', time).x;

  test('the broken line has to be on the side of the red car', () => {
    expect(scene.options.map(({ line, right = false }) => [line, right])).toEqual([['theirs', false], ['double', false], ['mine', true]]);
  });

  test('the pictures differ only by their lines until the red car moves', () => {
    const still = scene.options.map((each) => [each.rest, statesAt(each.states.red, each.rest, 0), ...Object.keys(scene.actors).map((name) => at(scene, each, name, each.rest))]);
    expect(still[0]).toEqual(still[2]);
    expect(still[1]).toEqual(still[2]);
  });

  test('the red car passes on the left with a clear view, and returns far ahead of the slow car', () => {
    const { crest } = CAMERAS[scene.camera];
    expect(Math.min(...times(option.end).map(x))).toBeLessThan(LEFT_LANE + 1);
    expect(at(scene, option, 'red', option.end)).toMatchObject({ x: RIGHT_LANE });
    expect(at(scene, option, 'red', option.end).heading).toBeCloseTo(UP, -1);
    const back = times(option.end).findLast((time) => x(time) < LEFT_LANE + 5);
    expect(y('red', back) + 2 * SIZES.car[0]).toBeLessThan(y('yellow', back) - SIZES.car[0]);
    for (const time of times(option.end)) {
      expect(y('truck', time)).toBeLessThan(crest);
      expect(y('red', time)).toBeGreaterThan(crest / 2);
    }
  });

  test('the red car signals both times before it moves over', () => {
    const [leaves] = leavesAndArrives(scene, option, 'x');
    const back = times(option.end).findLast((time) => x(time) < LEFT_LANE + 5);
    expect(lampOf(option, 'blinkLeft')[0]).toBeLessThan(leaves - 0.4);
    expect(lampOf(option, 'blinkRight')[0]).toBeLessThan(back - 0.4);
    expect(lampOf(option, 'blinkRight')[0]).toBeGreaterThan(lampOf(option, 'blinkLeft')[1]);
  });
});

test('the red car is on the right side of the gravel road before the blue car is near', () => {
  const scene = sceneOf('gravel');
  const draw = { arrow: ([[lane]]) => lane };
  expect(scene.options.map(({ id }) => at(scene, optionOf('gravel', id), 'red', 1).x)).toEqual([LEFT_LANE, MIDDLE, RIGHT_LANE]);
  expect(scene.options.map(({ marks }) => marks(draw))).toEqual([LEFT_LANE, MIDDLE, RIGHT_LANE]);
  const option = optionOf('gravel', 'right');
  const meets = times(option.end).find((time) => at(scene, option, 'blue', time).y > at(scene, option, 'red', time).y);
  expect(meets).toBeGreaterThan(1);
  expect(at(scene, option, 'blue', meets).x).toBe(LEFT_LANE);
});

describe('onto the freeway', () => {
  const scene = sceneOf('merge');
  const option = optionOf('merge', 'left');
  const y = (name, time) => at(scene, option, name, time).y;
  const [leaves, arrives] = leavesAndArrives(scene, option, 'x');

  test('only the lamp on the left is right, and each picture shows its lamp', () => {
    const lamps = scene.options.map(({ states }) => Object.keys(states?.red ?? {}));
    expect(lamps).toEqual([[], ['blinkRight'], ['blinkLeft']]);
    const draw = { ...marksFor('freeway'), blinker: (x, y, radius, side) => `the ${side} lamp` };
    expect(scene.options.map(({ marks }) => marks(draw).match(/the (\w+) lamp/)[1])).toEqual(['undefined', 'right', 'left']);
  });

  test('the red car signals before it moves over, until it is in the lane', () => {
    expect(lampOf(option, 'blinkLeft')[0]).toBeLessThan(leaves - 0.4);
    expect(lampOf(option, 'blinkLeft')[1]).toBeGreaterThanOrEqual(arrives);
  });

  test('the red car speeds up into the gap ahead of the blue car, which does not have to stop', () => {
    const speed = (name, time) => y(name, time) - y(name, time + STEP);
    expect(speed('red', arrives)).toBeGreaterThan(2 * speed('red', 0.5));
    for (const time of times(option.end - 0.2)) expect(speed('blue', time)).toBeGreaterThan(1);
    expect(y('red', arrives) + SIZES.car[0]).toBeLessThan(y('blue', arrives) - 2 * SIZES.car[0]);
    expect(y('truck', arrives)).toBeLessThan(y('red', arrives));
  });
});

describe('past a parked car', () => {
  const scene = sceneOf('street');
  const option = optionOf('street', 'wait');
  const [, near] = scene.actors.red.at;
  const red = (time) => at(scene, option, 'red', time);
  const past = times(option.end).find((time) => at(scene, option, 'blue', time).x + SIZES.car[0] < red(time).x - SIZES.car[0]);

  test('the red car waits on its own side until the blue car is past', () => {
    for (const time of times(past)) expect(red(time).y).toBe(near);
    expect(red(option.end)).toMatchObject({ y: near });
    expect(red(option.end).x).toBeGreaterThan(scene.actors.yellow.at[0]);
    const { oops } = optionOf('street', 'go');
    expect(at(scene, optionOf('street', 'go'), 'red', oops.time).y).toBeLessThan(near - 10);
  });

  test('the red car signals to the left before it goes around, and then to the right', () => {
    const [leaves] = leavesAndArrives(scene, option, 'y');
    const back = times(option.end).findLast((time) => red(time).y < FAR_LANE + 4);
    expect(lampOf(option, 'blinkLeft')[0]).toBeLessThan(leaves - 0.4);
    expect(lampOf(option, 'blinkRight')[0]).toBeLessThan(back);
    expect(lampOf(option, 'blinkRight')[1]).toBeGreaterThan(back + 0.4);
  });

  test('the yellow car is parked at the curb, and the red car drives further from it', () => {
    const [, y] = scene.actors.yellow.at;
    expect(y).toBeGreaterThan(near + 20);
    expect(y + SIZES.car[1]).toBeLessThan(ROAD_EDGES.near + 8);
  });
});

describe('parked on a hill', () => {
  const scene = sceneOf('hill');
  const red = (id, time) => at(scene, optionOf('hill', id), 'red', time);
  const draw = { wheels: (x, y, radius, steer) => steer };

  test('the front wheels turn first, as the picture shows, and only the wheels that point away from the curb hold the car', () => {
    const wheels = scene.options.map(({ id }) => [id, Math.sign(red(id, 0.6).steer), scene.actors.red.at[0] - red(id, 9).x > 40]);
    expect(wheels).toEqual([['straight', 0, true], ['curb', 1, true], ['street', -1, false]]);
    for (const { id, marks } of scene.options) {
      expect(red(id, 0.6)).toMatchObject({ x: scene.actors.red.at[0], steer: marks(draw) });
    }
  });

  test('the red car rolls back until its nose is at the curb', () => {
    const { x, heading, steer } = red('street', 9);
    expect(x).toBeLessThan(scene.actors.red.at[0] - 10);
    expect(heading).toBeGreaterThan(RIGHT);
    expect(scene.actors.yellow.steer).toBe(steer);
  });

  test('the driver gets out when the car stands still', () => {
    const { states, end } = optionOf('hill', 'street');
    const [out] = states.driver.outside;
    expect(out).toBeLessThan(end - 1);
    for (const time of times(end)) if (time >= out) expect(red('street', time).moving).toBe(false);
  });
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
  const brakes = ({ id }) => optionOf('sign', id).states.red.brake[0];
  const deerSteps = ({ id }) => optionOf('sign', id).moves.deer[0].begin;
  for (const option of scene.options) expect(brakes(option) < deerSteps(option), option.id).toBe(Boolean(option.right));
});
