import { describe, expect, it } from 'vitest';
import { assisted, botInput } from '../src/ai.js';
import { LEVELS, trackFor } from '../src/levels.js';
import { RAMP_LENGTH } from '../src/course.js';
import { ITEMS } from '../src/items.js';
import { COUNTDOWN, createRace, lapOf, stepRace } from '../src/race.js';
import { angleDiff, pointAt } from '../src/track.js';
import { DT, GO, USE, bots, level, place, seeded, start, steps, track } from './driving.js';

describe('countdown', () => {
  it('holds racers on the grid and ticks once a second', () => {
    const race = createRace({ track, level, entrants: [{ human: true }], rng: seeded() });
    const { x, z } = race.racers[0];
    const events = steps(race, COUNTDOWN - 0.5, () => ({ 0: GO }));
    expect(race.racers[0]).toMatchObject({ x, z, speed: 0 });
    expect(events.map((e) => e.type)).toEqual(['tick', 'tick']);
    expect(steps(race, 1).map((e) => e.type)).toContain('go');
  });

  it('lets racers rev on the grid', () => {
    const race = createRace({ track, level, entrants: [{ human: true }, { human: true }], rng: seeded() });
    stepRace(race, { 0: { ...GO, throttle: 0.6 } }, DT);
    expect(race.racers.map((r) => r.throttle)).toEqual([0.6, 0]);
  });
});

describe.each(LEVELS)('bots on $name', (level) => {
  it('finish three laps without leaving the road much', () => {
    const track = trackFor(level);
    const race = createRace({ track, level, entrants: Array(6).fill({ human: false }), rng: seeded() });
    let offroadSteps = 0;
    let total = 0;
    while (!race.racers.every((r) => r.finished) && race.time < 300) {
      stepRace(race, Object.fromEntries(race.racers.map((r) => [r.id, botInput(r, track)])), DT);
      for (const r of race.racers) {
        total++;
        if (r.offroad) offroadSteps++;
      }
    }
    expect(race.racers.every((r) => r.finished)).toBe(true);
    expect(offroadSteps / total).toBeLessThan(0.05);
    expect(race.racers.map((r) => r.place).sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });
});

describe('laps', () => {
  it('counts a lap only for driving the whole way round', () => {
    const race = start();
    const racer = race.racers[0];
    expect(lapOf(race, racer)).toBe(1);
    steps(race, 2, () => ({ 0: GO }));
    expect(racer.dist).toBeGreaterThan(0);
    expect(lapOf(race, racer)).toBe(1);
    racer.heading = racer.slide += Math.PI;
    steps(race, 4, () => ({ 0: GO }));
    expect(racer.dist).toBeLessThan(0);
    expect(lapOf(race, racer)).toBe(1);
  });

  it('shows the lap being driven, up to the last one', () => {
    const race = start();
    const racer = race.racers[0];
    racer.dist = track.n + 5;
    expect(lapOf(race, racer)).toBe(2);
    racer.dist = 3 * track.n + 5;
    expect(lapOf(race, racer)).toBe(3);
  });

  it('announces each new lap, but not the finish', () => {
    const race = start();
    const racer = race.racers[0];
    const crossLine = (lap) => {
      place(racer, track.n - 3);
      racer.slide = racer.heading;
      racer.dist = lap * track.n - 3;
      return steps(race, 1, () => ({ 0: GO })).filter((e) => e.racer === racer);
    };
    expect(crossLine(1)).toEqual([{ type: 'lap', racer, lap: 2 }]);
    expect(crossLine(2)).toEqual([{ type: 'lap', racer, lap: 3 }]);
    expect(crossLine(3)).toEqual([{ type: 'finish', racer }]);
  });
});

describe('finishing', () => {
  const nearFinish = (race, racer, samplesToGo) => {
    racer.dist = race.laps * track.n - samplesToGo;
    place(racer, track.n - samplesToGo);
  };

  it('ranks finishers by finish time, ahead of everyone still racing', () => {
    const race = start([{ human: true }, { human: true }, { human: true }], { laps: 1 });
    const [late, early, never] = race.racers;
    nearFinish(race, early, 5);
    nearFinish(race, late, 40);
    steps(race, 4, (r) => ({ 0: botInput(late, track), 1: botInput(early, track) }));
    expect(early.finishTime).toBeLessThan(late.finishTime);
    expect([early.place, late.place, never.place]).toEqual([1, 2, 3]);
  });

  it('does not start the stragglers clock when a bot finishes', () => {
    const race = start([{ human: true }, { human: false }], { laps: 1 });
    nearFinish(race, race.racers[1], 5);
    steps(race, 32, (r) => ({ 1: botInput(r.racers[1], track) }));
    expect(race.racers[1].finished).toBe(true);
    expect(race.phase).toBe('racing');
  });

  it('ends a race without humans when every bot has finished', () => {
    const race = start([{ human: false }, { human: false }], { laps: 1 });
    nearFinish(race, race.racers[0], 5);
    steps(race, 2, bots);
    expect(race.phase).toBe('racing');
    nearFinish(race, race.racers[1], 5);
    steps(race, 2, bots);
    expect(race.phase).toBe('finished');
  });

  it('finishes the race when every human has finished', () => {
    const race = start([{ human: true }, { human: false }], { laps: 1 });
    race.racers[0].dist = track.n - 5;
    place(race.racers[0], track.n - 5);
    const events = steps(race, 2, bots);
    expect(events.find((e) => e.type === 'finish').racer.id).toBe(0);
    expect(race.racers[0]).toMatchObject({ finished: true, place: 1 });
    expect(race.phase).toBe('finished');
  });

  it('gives stragglers 30 seconds after the first human finishes', () => {
    const race = start([{ human: true }, { human: true }], { laps: 1 });
    race.racers[0].dist = track.n - 5;
    place(race.racers[0], track.n - 5);
    steps(race, 29, () => ({ 0: GO }));
    expect(race.phase).toBe('racing');
    steps(race, 3, () => ({ 0: GO }));
    expect(race.phase).toBe('finished');
    expect(race.racers[1]).toMatchObject({ finished: false, place: 2 });
  });
});

describe('road', () => {
  it('slows racers off the road and walls them in at the shoulder', () => {
    const race = start();
    const racer = race.racers[0];
    racer.heading = racer.slide += Math.PI / 2;
    steps(race, 6, () => ({ 0: GO }));
    expect(racer.offroad).toBe(true);
    expect(Math.abs(racer.offset)).toBeLessThanOrEqual(level.halfWidth + level.shoulder + 0.01);
    // Scraping the wall costs more speed than the rough ground alone.
    expect(racer.speed).toBeLessThan(level.handling.maxSpeed * level.offroad * 0.8);
  });

  it('bumps once on hitting the wall, and knows while it is against it', () => {
    const race = start();
    const racer = race.racers[0];
    racer.heading = racer.slide += Math.PI / 2;
    const events = steps(race, 3, () => ({ 0: GO }));
    expect(events.filter((e) => e.type === 'bump')).toEqual([{ type: 'bump', racer }]);
    expect(racer.wall).toBe(true);
    place(racer, racer.s);
    stepRace(race, {}, DT);
    expect(racer.wall).toBe(false);
  });

  it('does not bump when creeping into the wall', () => {
    const race = start();
    const racer = race.racers[0];
    place(racer, 100, level.halfWidth + level.shoulder - 0.2);
    racer.heading = racer.slide = racer.heading + Math.PI / 2;
    racer.speed = 3;
    const events = steps(race, 1);
    expect(racer.wall).toBe(true);
    expect(events).toEqual([]);
  });

  it('turns a racer who hits the wall along the track, so nobody gets stuck', () => {
    const race = start();
    const racer = race.racers[0];
    racer.heading = racer.slide += Math.PI / 2;
    steps(race, 4, () => ({ 0: GO }));
    const { dist } = racer;
    steps(race, 4, () => ({ 0: GO }));
    expect(racer.dist - dist).toBeGreaterThan(20);
    expect(Math.abs(angleDiff(racer.heading, pointAt(track, racer.s).heading))).toBeLessThan(0.3);
  });

  it('slows racers on the shoulder to the off-road top speed', () => {
    const race = start();
    const racer = race.racers[0];
    place(racer, 100, level.halfWidth + 3);
    Object.assign(racer, { slide: racer.heading, speed: level.handling.maxSpeed * level.offroad + 10 });
    steps(race, 0.5, () => ({ 0: GO }));
    expect(Math.abs(racer.offset)).toBeLessThan(level.halfWidth + level.shoulder - 1);
    expect(racer.speed).toBeCloseTo(level.handling.maxSpeed * level.offroad, 0);
  });

  it('leaves a racer without input to coast to a stop', () => {
    const race = start();
    race.racers[0].speed = 5;
    steps(race, 1);
    expect(race.racers[0].speed).toBe(0);
  });

  it('puts a racer back on the centre line on reset', () => {
    const race = start();
    const racer = race.racers[0];
    place(racer, 100, level.halfWidth + 5);
    racer.heading = 1;
    racer.speed = 20;
    const reset = { 0: { steer: 0, throttle: 0, brake: 0, reset: true } };
    stepRace(race, reset, DT);
    expect(racer.offset).toBeCloseTo(0, 1);
    expect(racer.heading).toBeCloseTo(pointAt(track, racer.s).heading, 1);
    expect(racer.speed).toBe(0);

    place(racer, 100, 5);
    racer.finished = true;
    stepRace(race, reset, DT);
    expect(racer.offset).toBeCloseTo(5, 1);
  });

  it('pushes overlapping racers apart', () => {
    const race = start([{ human: true }, { human: true }]);
    place(race.racers[0], 100, 0);
    place(race.racers[1], 100, 1);
    stepRace(race, {}, DT);
    const [a, b] = race.racers;
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeCloseTo(3.2);
  });

  it('lets the racer in last place go faster than the leader', () => {
    const race = start([{ human: true }, { human: true }]);
    place(race.racers[0], 60);
    race.racers[0].dist = 60;
    place(race.racers[1], 20);
    race.racers[1].dist = 20;
    steps(race, 4, bots);
    expect(race.racers[0].speed).toBeCloseTo(level.handling.maxSpeed, 1);
    expect(race.racers[1].speed).toBeCloseTo(level.handling.maxSpeed * 1.1, 1);
  });
});

describe('power-ups', () => {
  const onBox = (race, racer) => {
    const box = race.boxes[0];
    Object.assign(racer, { x: box.x, z: box.z, index: Math.round(box.s), s: box.s });
    return box;
  };

  it('hands out an item from a box, which comes back in time for a racer two seconds behind', () => {
    const race = start([{ human: true }, { human: true }]);
    const [first, second] = race.racers;
    const reachBox = (racer) => {
      onBox(race, racer);
      stepRace(race, {}, DT);
    };
    reachBox(first);
    expect(race.events).toEqual([{ type: 'pickup', racer: first, item: first.item }]);
    expect(Object.keys(ITEMS)).toContain(first.item);
    const held = first.item;
    place(first, 300);
    steps(race, 0.9);
    reachBox(second);
    expect(second.item).toBeNull();
    steps(race, 1);
    reachBox(second);
    expect(second.item).not.toBeNull();
    expect(first.item).toBe(held);
  });

  it('gives one item each time a racer drives through a box, however long they stay', () => {
    const race = start([{ human: true }, { human: true }]);
    const [parked, passing] = race.racers;
    const stay = (racer, seconds) => {
      onBox(race, racer);
      steps(race, seconds);
      const { item } = racer;
      racer.item = null;
      return item;
    };
    expect(stay(parked, 0.1)).not.toBeNull();
    expect(stay(parked, 4)).toBeNull();
    expect(stay(passing, 0.1)).not.toBeNull();
    place(passing, 300);
    expect(stay(parked, 4)).toBeNull();
    place(parked, 300);
    steps(race, 0.1);
    expect(stay(parked, 0.1)).not.toBeNull();
  });

  it('leaves boxes alone while carrying an item', () => {
    const race = start();
    const [racer] = race.racers;
    const box = onBox(race, racer);
    racer.item = 'shield';
    stepRace(race, {}, DT);
    expect(box.respawn).toBeLessThanOrEqual(0);
    expect(racer).toMatchObject({ item: 'shield', stats: { pickups: 0 } });
  });

  it('starts a new count of how long an item has been held', () => {
    const race = start();
    const [racer] = race.racers;
    racer.itemHeld = 9;
    onBox(race, racer);
    stepRace(race, {}, DT);
    expect(racer.itemHeld).toBeLessThan(0.1);
    expect(racer.stats.pickups).toBe(1);
  });

  it('hands out items only to racers who reach a box', () => {
    const race = start();
    const [racer] = race.racers;
    place(racer, race.boxes[0].s + 1.6, race.boxes[0].offset);
    stepRace(race, {}, DT);
    expect(racer.item).toBeNull();
  });

  it('boosts on turbo', () => {
    const race = start();
    const racer = race.racers[0];
    racer.item = 'turbo';
    steps(race, 2, (r) => ({ 0: { ...bots(r)[0], use: true } }));
    expect(racer.item).toBeNull();
    expect(racer.speed).toBeGreaterThan(level.handling.maxSpeed * 1.2);
    steps(race, 3, bots);
    expect(racer.speed).toBeCloseTo(level.handling.maxSpeed);
  });

  it('boosts on a boost pad', () => {
    const race = start();
    const racer = race.racers[0];
    place(racer, race.pads[0].s, race.pads[0].offset);
    stepRace(race, {}, DT);
    expect(racer.boost).toBeGreaterThan(1);
    expect(race.events).toEqual([{ type: 'pad', racer }]);
    stepRace(race, {}, DT);
    expect(race.events).toEqual([]);
    racer.boost = 2;
    stepRace(race, {}, DT);
    expect(racer.boost).toBeCloseTo(2 - DT);
  });

  it('misses a boost pad beside or below a racer', () => {
    for (const [across, air] of [
      [4, 0],
      [0, 3],
    ]) {
      const race = start();
      const [racer] = race.racers;
      place(racer, race.pads[0].s, race.pads[0].offset + across);
      Object.assign(racer, { air, flying: air > 0 });
      stepRace(race, {}, DT);
      expect(racer.boost).toBe(0);
    }
  });

  it('cannot use an item while spinning out', () => {
    const race = start();
    const racer = race.racers[0];
    Object.assign(racer, { item: 'turbo', spin: 1 });
    steps(race, 0.5, () => ({ 0: USE }));
    expect(racer.item).toBe('turbo');
    steps(race, 1, () => ({ 0: USE }));
    expect(racer.item).toBeNull();
  });

  it('uses an item after the spin when the button was pressed during it', () => {
    const race = start();
    const racer = race.racers[0];
    Object.assign(racer, { item: 'shield', spin: 0.2 });
    stepRace(race, { 0: USE }, DT);
    expect(racer.item).toBe('shield');
    const events = steps(race, 1);
    expect(events.filter(({ type }) => ['use', 'honk'].includes(type)).map(({ type }) => type)).toEqual(['use']);
  });

  it('wears a shield for six seconds', () => {
    const race = start();
    const racer = race.racers[0];
    racer.item = 'shield';
    stepRace(race, { 0: USE }, DT);
    expect(race.events).toEqual([{ type: 'use', racer, item: 'shield' }]);
    expect(steps(race, 5.5)).toEqual([]);
    expect(racer.shield).toBeGreaterThan(0);
    expect(steps(race, 1)).toEqual([{ type: 'expire', racer, item: 'shield' }]);
    expect(racer.shield).toBe(0);
  });

  it('dries up goo after 25 seconds', () => {
    const race = start();
    const racer = race.racers[0];
    place(racer, 100);
    racer.item = 'goo';
    stepRace(race, { 0: USE }, DT);
    place(racer, 300);
    steps(race, 24);
    expect(race.goo).toHaveLength(1);
    steps(race, 2);
    expect(race.goo).toHaveLength(0);
  });

  it('lets a ball that finds nobody roll away after six seconds, sparing its thrower', () => {
    const race = start();
    const racer = race.racers[0];
    place(racer, 100);
    racer.item = 'ball';
    stepRace(race, { 0: USE }, DT);
    const launched = race.balls[0].s;
    steps(race, 5);
    expect(race.balls[0].s - launched).toBeCloseTo((level.handling.maxSpeed * 1.8 * 5) / track.spacing, 0);
    steps(race, 1.5);
    expect(race.balls).toHaveLength(0);
    expect(racer.spin).toBe(0);
  });

  it('spins out whoever drives into goo, but not through a shield', () => {
    const race = start([{ human: true }, { human: true }, { human: true }]);
    const [dropper, victim, shielded] = race.racers;
    place(dropper, 100);
    dropper.item = 'goo';
    stepRace(race, { 0: USE }, DT);
    expect(race.goo).toHaveLength(1);
    expect(dropper.spin).toBe(0);

    Object.assign(victim, { x: race.goo[0].x, z: race.goo[0].z, index: 100, speed: 20 });
    stepRace(race, {}, DT);
    expect(race.events).toEqual([{ type: 'hit', racer: victim, item: 'goo', by: dropper }]);
    expect(victim.spin).toBeGreaterThan(1.1);
    expect(race.goo).toHaveLength(0);
    const { heading } = victim;
    steps(race, 0.5, () => ({ 1: { ...GO, steer: 1 } }));
    expect(victim.heading).toBe(heading);

    place(dropper, 200);
    dropper.item = 'goo';
    stepRace(race, { 0: USE }, DT);
    shielded.item = 'shield';
    stepRace(race, { 2: USE }, DT);
    Object.assign(shielded, { x: race.goo[0].x, z: race.goo[0].z, index: 200 });
    stepRace(race, {}, DT);
    expect(race.events).toEqual([{ type: 'block', racer: shielded, item: 'goo', by: dropper }]);
    expect(shielded).toMatchObject({ spin: 0, shield: 0 });
    expect(race.goo).toHaveLength(0);
  });

  it('rolls a ball up the track into the racer ahead', () => {
    const race = start([{ human: true }, { human: true }]);
    const [thrower, target] = race.racers;
    place(thrower, 100, -5);
    place(target, 130, 6);
    thrower.item = 'ball';
    stepRace(race, { 0: USE }, DT);
    expect(race.balls).toHaveLength(1);
    const events = steps(race, 3);
    expect(events.find((e) => e.type === 'hit')).toEqual({ type: 'hit', racer: target, item: 'ball', by: thrower });
    expect(thrower.spin).toBe(0);
    expect(race.balls).toHaveLength(0);
  });

  it('aims a ball only at racers ahead of it', () => {
    const race = start([{ human: true }, { human: true }]);
    const [thrower, behind] = race.racers;
    place(thrower, 100, 0);
    place(behind, 90, 8);
    thrower.item = 'ball';
    stepRace(race, { 0: USE }, DT);
    stepRace(race, {}, DT);
    expect(race.balls[0].offset).toBeCloseTo(0, 1);
  });

  it('favours turbo for racers at the back', () => {
    const count = (placeOf) => {
      const race = start(Array(6).fill({ human: true }));
      let turbos = 0;
      for (let i = 0; i < 300; i++) {
        const racer = race.racers[0];
        racer.item = null;
        const box = onBox(race, racer);
        box.respawn = 0;
        box.served.clear();
        // Ranking runs after collection, so pin the place the roll will see.
        racer.place = placeOf;
        racer.dist = placeOf === 1 ? 1e6 : -1e6;
        stepRace(race, {}, DT);
        if (racer.item === 'turbo') turbos++;
      }
      return turbos;
    };
    expect(count(6)).toBeGreaterThan(count(1) * 1.5);
  });
});

describe('ramps and jumps', () => {
  const approach = (race, speed = level.handling.maxSpeed) => {
    const racer = race.racers[0];
    place(racer, race.ramps[0].s - 4, race.ramps[0].offset);
    return Object.assign(racer, { slide: racer.heading, speed });
  };

  it('throws a racer into the air, who lands with a boost', () => {
    const race = start();
    const racer = approach(race);
    const events = [];
    let peak = 0;
    let boostInFlight = 0;
    for (let i = 0; i < 120 && !events.some((e) => e.type === 'land'); i++) {
      events.push(...steps(race, DT, () => ({ 0: GO })));
      peak = Math.max(peak, racer.air);
      if (racer.flying) boostInFlight = Math.max(boostInFlight, racer.boost);
    }
    expect(events.filter((e) => ['jump', 'land'].includes(e.type))).toEqual([
      { type: 'jump', racer },
      { type: 'land', racer },
    ]);
    expect(peak).toBeGreaterThan(3);
    expect(boostInFlight).toBe(0);
    expect(racer.boost).toBeCloseTo(0.6);
    expect(racer.stats.airtime).toBeGreaterThan(0.7);
    expect(racer).toMatchObject({ air: 0, flying: false });
  });

  it('jumps higher at higher speed', () => {
    const peak = (speed) => {
      const race = start();
      const racer = approach(race, speed);
      let highest = 0;
      steps(race, 1.5, () => {
        highest = Math.max(highest, racer.air);
        return {};
      });
      return highest;
    };
    expect(peak(40)).toBeGreaterThan(peak(20) + 1);
  });

  it('holds up a racer who stops on a ramp', () => {
    const race = start();
    const racer = race.racers[0];
    place(racer, race.ramps[0].s + 1.5, race.ramps[0].offset);
    steps(race, 1);
    expect(racer.air).toBeGreaterThan(0.5);
    expect(racer.flying).toBe(false);
  });

  it('lifts a racer smoothly, from whichever side they come', () => {
    for (const [along, across, turn] of [
      [-2, 0, 0],
      [RAMP_LENGTH + 2, 0, Math.PI],
      [2, 5.5, -Math.PI / 2],
    ]) {
      const race = start();
      const [racer] = race.racers;
      const [ramp] = race.ramps;
      place(racer, ramp.s + along, ramp.offset + across);
      racer.heading += turn;
      Object.assign(racer, { slide: racer.heading, speed: 30 });
      let before = 0;
      let peak = 0;
      steps(race, 0.5, () => {
        expect(Math.abs(racer.air - before)).toBeLessThan(0.5);
        before = racer.air;
        peak = Math.max(peak, racer.air);
        return {};
      });
      expect(peak).toBeGreaterThan(0.5);
    }
  });

  it('launches nobody who drives down a ramp', () => {
    const race = start();
    const [racer] = race.racers;
    place(racer, race.ramps[0].s + RAMP_LENGTH + 2, race.ramps[0].offset);
    racer.heading += Math.PI;
    Object.assign(racer, { slide: racer.heading, speed: 30 });
    expect(steps(race, 1).map((e) => e.type)).not.toContain('jump');
  });

  it('drops a racer who creeps off the high end', () => {
    const race = start();
    const [racer] = race.racers;
    place(racer, race.ramps[0].s + RAMP_LENGTH - 0.2, race.ramps[0].offset);
    steps(race, 0.5);
    Object.assign(racer, { slide: racer.heading, speed: 3 });
    const events = steps(race, 1, () => ({ 0: GO }));
    expect(events.map((e) => e.type)).toEqual(['jump', 'land']);
  });

  it('puts a racer who resets on a ramp on the ground', () => {
    const race = start();
    const [racer] = race.racers;
    place(racer, race.ramps[0].s + 2, race.ramps[0].offset);
    Object.assign(racer, { slide: racer.heading, speed: 30, air: 1, rise: 8 });
    stepRace(race, { 0: { ...GO, reset: true } }, DT);
    expect(racer).toMatchObject({ air: 0, rise: 0, flying: false });
  });

  it('lands a racer who comes down on a ramp', () => {
    const race = start();
    const [racer] = race.racers;
    place(racer, race.ramps[0].s + 2, race.ramps[0].offset);
    Object.assign(racer, { air: 1, rise: 0, flying: true });
    stepRace(race, {}, DT);
    expect(race.events).toEqual([{ type: 'land', racer }]);
    expect(racer.air).toBeGreaterThan(1);
  });

  it('keeps a longer boost through a landing', () => {
    const race = start();
    const [racer] = race.racers;
    place(racer, 200);
    Object.assign(racer, { air: 0.1, rise: -7, flying: true, boost: 2 });
    stepRace(race, {}, DT);
    expect(racer.flying).toBe(false);
    expect(racer.boost).toBeCloseTo(2 - DT);
  });

  it('leaves racers beside a ramp on the ground', () => {
    const race = start();
    const racer = approach(race);
    place(racer, racer.s, -race.ramps[0].offset);
    expect(steps(race, 0.5, () => ({ 0: GO })).map((e) => e.type)).not.toContain('jump');
  });

  it('steers less in the air, and does not feel the rough ground', () => {
    const turned = (air) => {
      const race = start();
      const racer = race.racers[0];
      place(racer, 200, level.halfWidth + 3);
      Object.assign(racer, { slide: racer.heading, speed: 20, air, flying: air > 0 });
      const { heading } = racer;
      steps(race, 0.1, () => ({ 0: { ...GO, steer: 1 } }));
      expect(racer.offroad).toBe(air === 0);
      return Math.abs(racer.heading - heading);
    };
    expect(turned(5)).toBeGreaterThan(0);
    expect(turned(5)).toBeLessThan(turned(0) * 0.6);
  });
});

describe('coins', () => {
  const onCoin = (race, racer, coin) => {
    place(racer, coin.s, coin.offset);
    Object.assign(racer, { air: coin.height, flying: coin.height > 0 });
  };
  const low = (race) => race.coins.filter((coin) => coin.height === 0);

  it('collects a coin, which comes back later', () => {
    const race = start();
    const racer = race.racers[0];
    const [coin] = low(race);
    onCoin(race, racer, coin);
    stepRace(race, {}, DT);
    expect(race.events).toEqual([{ type: 'coin', racer, coin }]);
    expect(racer.coins).toBe(1);
    expect(steps(race, 5)).toEqual([]);
    expect(steps(race, 2)).toEqual([{ type: 'coin', racer, coin }]);
  });

  it('boosts on every tenth coin', () => {
    const race = start();
    const racer = race.racers[0];
    const events = [];
    for (const coin of low(race).slice(0, 11)) {
      onCoin(race, racer, coin);
      racer.boost = 0;
      stepRace(race, {}, DT);
      events.push(...race.events);
      expect(racer.boost).toBe(events.length === 10 ? 1.8 : 0);
    }
    expect(events.map((e) => e.type)).toEqual([...Array(9).fill('coin'), 'jackpot', 'coin']);
    expect(racer.coins).toBe(1);
    expect(racer.stats.coins).toBe(11);
  });

  it('leaves coins that are out of reach', () => {
    const race = start();
    const [racer] = race.racers;
    onCoin(race, racer, low(race)[0]);
    Object.assign(racer, { air: 2.6, flying: true });
    stepRace(race, {}, DT);
    expect(racer.coins).toBe(0);
  });

  it('keeps a longer boost through a coin boost', () => {
    const race = start();
    const [racer] = race.racers;
    onCoin(race, racer, low(race)[0]);
    Object.assign(racer, { coins: 9, boost: 2.4 });
    stepRace(race, {}, DT);
    expect(racer.boost).toBeCloseTo(2.4 - DT);
  });

  it('hangs coins where a jump at full speed flies through them', () => {
    const race = start();
    const [racer] = race.racers;
    const [ramp] = race.ramps;
    place(racer, ramp.s - 4, ramp.offset);
    Object.assign(racer, { slide: racer.heading, speed: level.handling.maxSpeed, lane: ramp.offset });
    const caught = steps(race, 1.5, bots).filter((e) => e.type === 'coin' && e.coin.height > 0);
    expect(caught).toHaveLength(3);
  });

  it('hangs coins over ramps out of reach of racers on the ground', () => {
    const race = start();
    const racer = race.racers[0];
    const coin = race.coins.find((c) => c.height > 0);
    place(racer, coin.s, coin.offset);
    stepRace(race, {}, DT);
    expect(race.events).toEqual([]);
    onCoin(race, racer, coin);
    stepRace(race, {}, DT);
    expect(racer.coins).toBe(1);
  });
});

describe('critters', () => {
  it('fly away when a racer bumps them, then come back', () => {
    const race = start();
    const racer = race.racers[0];
    const [critter] = race.critters;
    place(racer, critter.s - 1, critter.offset);
    Object.assign(racer, { slide: racer.heading, speed: 30 });
    stepRace(race, {}, DT);
    expect(race.events).toEqual([{ type: 'knock', racer, kind: level.critter.kind }]);
    expect(racer.spin).toBe(0);
    expect(racer.speed).toBeGreaterThan(25);
    expect(racer.speed).toBeLessThan(29);
    const { x, z } = critter;
    const { slide } = racer;
    place(racer, 300);
    steps(race, 0.4);
    expect(critter.height).toBeGreaterThan(1);
    expect(Math.hypot(critter.x - x, critter.z - z)).toBeGreaterThan(5);
    expect(angleDiff(Math.atan2(critter.x - x, critter.z - z), slide)).toBeCloseTo(0);
    steps(race, 0.8);
    expect(critter.height).toBeLessThan(0);
    steps(race, 7);
    expect(critter).toMatchObject({ away: 0, height: 0 });
    expect(Math.hypot(critter.x - x, critter.z - z)).toBeLessThan(1);
  });

  it('mind only racers who touch them', () => {
    const race = start();
    const [critter] = race.critters;
    place(race.racers[0], critter.s + 1.4, critter.offset);
    stepRace(race, {}, DT);
    expect(race.events).toEqual([]);
  });

  it('are safe from a racer who jumps over them', () => {
    const race = start();
    const [critter] = race.critters;
    place(race.racers[0], critter.s, critter.offset);
    Object.assign(race.racers[0], { air: 4, flying: true });
    stepRace(race, {}, DT);
    expect(race.events).toEqual([]);
  });

  it('wander across the road where the level says so', () => {
    const level = LEVELS.find((l) => l.critter.sway > 0);
    const race = createRace({ track: trackFor(level), level, entrants: [{ human: true }], rng: seeded() });
    const [critter] = race.critters;
    steps(race, COUNTDOWN + 0.1);
    expect(new Set(race.critters.map((c) => (c.offset - c.home).toFixed(2))).size).toBeGreaterThan(5);
    const before = critter.offset;
    steps(race, 1);
    expect(Math.abs(critter.offset - before)).toBeGreaterThan(0.2);
    expect(critter.x).toBeCloseTo(pointAt(trackFor(level), critter.s, critter.offset).x);
  });
});

describe('the horn', () => {
  it('honks when a racer without an item presses the button, but not too often', () => {
    const race = start();
    const racer = race.racers[0];
    const honks = steps(race, 0.4, () => ({ 0: USE }));
    expect(honks).toEqual([{ type: 'honk', racer, kind: level.vehicle }]);
    expect(steps(race, 0.4, () => ({ 0: USE }))).toHaveLength(1);
    expect(steps(race, 1)).toEqual([]);
  });

  it('stays quiet when the press uses an item', () => {
    const race = start();
    race.racers[0].item = 'turbo';
    stepRace(race, { 0: USE }, DT);
    expect(race.events.map((e) => e.type)).toEqual(['use']);
  });
});

describe('statistics', () => {
  it('count what racers do, until they finish', () => {
    const race = start([{ human: true }, { human: true }]);
    const [one, two] = race.racers;
    const everything = () => {
      place(two, 200);
      two.safe = 0;
      race.balls.push({ owner: one.id, s: 199.5, offset: 0, ttl: 1 });
      onCritter(one);
      stepRace(race, { 0: USE }, DT);
      two.safe = 0;
      race.goo.push({ owner: two.id, x: two.x, z: two.z, s: two.s, ttl: 1 });
      steps(race, 6);
    };
    const onCritter = (racer) => place(racer, race.critters[0].s, race.critters[0].offset);
    everything();
    expect(one.stats).toMatchObject({ hits: 1, knocks: 1, honks: 1, spins: 0 });
    // Driving into your own goo is no achievement.
    expect(two.stats).toMatchObject({ hits: 0, spins: 2 });
    one.finished = two.finished = true;
    everything();
    expect(one.stats).toMatchObject({ hits: 1, knocks: 1, honks: 1 });
    expect(two.stats).toMatchObject({ spins: 2 });
  });
});

describe('bots', () => {
  it('wobble while they have paint in their eyes', () => {
    const race = start([{ human: false }]);
    const [racer] = race.racers;
    const clear = botInput(racer, track).steer;
    const steers = [3, 2.7, 2.4, 2.1].map((splat) => botInput({ ...racer, splat }, track).steer);
    expect(Math.max(...steers) - Math.min(...steers)).toBeGreaterThan(0.4);
    expect(botInput({ ...racer, splat: 0 }, track).steer).toBe(clear);
  });

  it('can still steer with paint in their eyes', () => {
    const [racer] = start([{ human: false }]).racers;
    const clear = botInput(racer, track).steer;
    for (let splat = 4; splat > 0; splat -= 0.1) expect(Math.abs(botInput({ ...racer, splat }, track).steer - clear)).toBeLessThan(0.6);
  });

  it('ease off when they face the wrong way', () => {
    const [racer] = start([{ human: false }]).racers;
    expect(botInput(racer, track).throttle).toBe(1);
    expect(botInput({ ...racer, slide: racer.slide + 1 }, track).throttle).toBeLessThan(0.5);
  });

  it('leave items and the horn alone once a racer has finished', () => {
    const race = start();
    const [racer] = race.racers;
    Object.assign(racer, { finished: true, finishTime: 1, item: 'zap' });
    expect(steps(race, 0.2, () => ({ 0: USE }))).toEqual([]);
    expect(racer.item).toBe('zap');
    racer.item = null;
    expect(steps(race, 0.2, () => ({ 0: USE }))).toEqual([]);
  });

  it('use an item after holding it a while', () => {
    const race = start([{ human: false }]);
    const racer = race.racers[0];
    racer.item = 'shield';
    steps(race, racer.useDelay - 0.2, bots);
    expect(racer.item).toBe('shield');
    steps(race, 0.5, bots);
    expect(racer.item).toBeNull();
  });

  it('keep to their own lanes', () => {
    const race = start([{ human: false }, { human: false }]);
    const [left, right] = race.racers;
    left.lane = 6;
    right.lane = -6;
    steps(race, 8, bots);
    expect(left.offset).toBeGreaterThan(3);
    expect(right.offset).toBeLessThan(-3);
  });
});

describe('steering help', () => {
  const bot = { steer: -0.8 };
  it('follows the bot when the stick is centred', () => {
    expect(assisted({ steer: 0, throttle: 1 }, bot)).toEqual({ steer: -0.8, throttle: 1 });
  });
  it('yields to a player who steers hard', () => {
    expect(assisted({ steer: 1 }, bot).steer).toBe(1);
    expect(assisted({ steer: 0.7 }, bot).steer).toBe(0.7);
  });
  it('blends with a player who steers gently', () => {
    expect(assisted({ steer: 0.4 }, bot).steer).toBeCloseTo(0.4 * 0.6 - 0.8 * 0.4);
  });
});
