import { describe, expect, it } from 'vitest';
import { ITEMS, rollItem } from '../src/items.js';
import { stepRace } from '../src/race.js';
import { DT, USE, bots, level, place, seeded, start, steps, track } from './driving.js';

const PLAYERS = (count) => Array(count).fill({ human: true });
const ofType = (events, type) => events.filter((event) => event.type === type);

// Puts `count` racers 30 samples apart, with racer 0 at the back unless `order` says otherwise.
function spread(count) {
  const race = start(PLAYERS(count));
  race.racers.forEach((racer, i) => {
    place(racer, 200 + i * 30);
    racer.dist = racer.s;
  });
  stepRace(race, {}, DT);
  expect(race.racers.map((r) => r.place)).toEqual(race.racers.map((_, i) => count - i));
  return race;
}

const use = (race, racer, item) => {
  racer.item = item;
  stepRace(race, { [racer.id]: USE }, DT);
  return race.events;
};

describe('rolling for an item', () => {
  const rolls = (behind) => {
    const rng = seeded();
    return Array.from({ length: 2000 }, () => rollItem(rng, behind));
  };

  it('can hand out every item to the racer in last place', () => {
    expect(new Set(rolls(1))).toEqual(new Set(Object.keys(ITEMS)));
  });

  it('gives the leader only items that help a leader', () => {
    expect(new Set(rolls(0))).toEqual(new Set(['turbo', 'ball', 'shield', 'goo', 'spring']));
  });
});

describe('using an item', () => {
  it.each([
    ['turbo', 'boost', 2.5],
    ['shield', 'shield', 6],
    ['giant', 'giant', 6],
    ['spring', 'boost', 1],
  ])('%s sets %s for %s seconds', (item, timer, seconds) => {
    const race = start();
    use(race, race.racers[0], item);
    expect(race.racers[0][timer]).toBe(seconds);
    expect(race.racers[0].item).toBeNull();
  });

  it.each([
    ['zap', 'tiny', 4],
    ['splat', 'splat', 4],
  ])('%s sets %s on others for %s seconds', (item, timer, seconds) => {
    const race = spread(2);
    use(race, race.racers[0], item);
    expect(race.racers[1][timer]).toBeCloseTo(seconds, 1);
  });

  it('spares a racer who is still safe from the last hit', () => {
    for (const item of ['zap', 'splat']) {
      const race = spread(2);
      race.racers[1].safe = 1;
      use(race, race.racers[0], item);
      expect(race.racers[1]).toMatchObject({ tiny: 0, splat: 0 });
    }
  });
});

describe('ball', () => {
  const onRoad = (...places) => {
    const race = start(PLAYERS(places.length));
    race.racers.forEach((racer, i) => place(racer, ...places[i]));
    return race;
  };

  it('starts ahead of its owner, and never hits them', () => {
    const race = onRoad([200]);
    const [racer] = race.racers;
    use(race, racer, 'ball');
    expect(race.balls[0].s - racer.s).toBeGreaterThan(2);
    place(racer, race.balls[0].s + 1);
    expect(ofType(steps(race, 0.5), 'hit')).toEqual([]);
  });

  it('chases the nearest racer ahead', () => {
    const race = onRoad([200], [240, -8], [215, 8]);
    use(race, race.racers[0], 'ball');
    expect(ofType(steps(race, 2), 'hit').map((e) => e.racer)).toEqual([race.racers[2]]);
  });

  it('does not see racers half a lap away', () => {
    const race = onRoad([200], [300, 8]);
    use(race, race.racers[0], 'ball');
    steps(race, 0.2);
    expect(race.balls[0].offset).toBeCloseTo(0, 1);
  });
});

describe('spring', () => {
  it('keeps a longer boost', () => {
    const race = start();
    race.racers[0].boost = 2;
    use(race, race.racers[0], 'spring');
    expect(race.racers[0].boost).toBeCloseTo(2 - DT);
  });

  it('clears about five metres', () => {
    const race = start();
    const [racer] = race.racers;
    use(race, racer, 'spring');
    let peak = 0;
    steps(race, 2, () => {
      peak = Math.max(peak, racer.air);
      return {};
    });
    expect(peak).toBeGreaterThan(4);
    expect(peak).toBeLessThan(6);
  });

  it('leaps over goo and other racers', () => {
    const race = start(PLAYERS(2));
    const [jumper, other] = race.racers;
    place(jumper, 200);
    use(race, jumper, 'spring');
    steps(race, 0.3);
    expect(jumper.air).toBeGreaterThan(2);
    race.goo.push({ owner: other.id, x: jumper.x, z: jumper.z, s: jumper.s, ttl: 25 });
    Object.assign(other, { x: jumper.x + 0.5, z: jumper.z, index: jumper.index, s: jumper.s, safe: 9 });
    stepRace(race, {}, DT);
    expect(jumper.spin).toBe(0);
    expect(other.x).toBeCloseTo(jumper.x + 0.5);
  });
});

describe('giant', () => {
  it('squashes the racers it touches, and nobody twice in a row', () => {
    const race = start(PLAYERS(2));
    const [giant, other] = race.racers;
    place(giant, 200);
    place(other, 200, 4);
    const events = [...use(race, giant, 'giant'), ...steps(race, 1.5)];
    expect(ofType(events, 'hit')).toEqual([{ type: 'hit', racer: other, item: 'giant', by: giant }]);
    expect(giant.spin).toBe(0);
  });

  it('squashes racers who line up ahead of it on the grid too', () => {
    const race = start(PLAYERS(2));
    const [other, giant] = race.racers;
    place(giant, 200);
    place(other, 200, 4);
    expect(ofType(use(race, giant, 'giant'), 'hit')).toEqual([{ type: 'hit', racer: other, item: 'giant', by: giant }]);
  });

  it('grows back from tiny', () => {
    const race = start();
    race.racers[0].tiny = 3;
    use(race, race.racers[0], 'giant');
    expect(race.racers[0].tiny).toBe(0);
  });

  it('is faster than others', () => {
    const race = start();
    const [racer] = race.racers;
    racer.giant = 10;
    steps(race, 5, bots);
    expect(racer.speed).toBeCloseTo(level.handling.maxSpeed * 1.1, 0);
  });

  it('ignores hazards and rough ground, then shrinks back', () => {
    const race = start(PLAYERS(2));
    const [giant, other] = race.racers;
    place(giant, 200, level.halfWidth + 3);
    use(race, giant, 'giant');
    stepRace(race, {}, DT);
    expect(giant.offroad).toBe(false);
    race.goo.push({ owner: other.id, x: giant.x, z: giant.z, s: giant.s, ttl: 25 });
    expect(steps(race, 5.5)).toEqual([]);
    expect(steps(race, 1)[0]).toEqual({ type: 'expire', racer: giant, item: 'giant' });
    expect(giant.offroad).toBe(true);
    expect(giant.spin).toBeGreaterThan(0);
  });

  it('meets its match in another giant', () => {
    const race = start(PLAYERS(2));
    const [a, b] = race.racers;
    place(a, 200);
    place(b, 200, 3);
    a.giant = b.giant = 5;
    expect(ofType(steps(race, 0.5), 'hit')).toEqual([]);
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(5);
  });
});

describe('zap', () => {
  it('shrinks and slows everyone else, but not through a shield', () => {
    const race = spread(3);
    const [user, victim, shielded] = race.racers;
    shielded.shield = 5;
    const events = use(race, user, 'zap');
    expect(ofType(events, 'hit')).toEqual([{ type: 'hit', racer: victim, item: 'zap', by: user }]);
    expect(ofType(events, 'block')).toEqual([{ type: 'block', racer: shielded, item: 'zap', by: user }]);
    expect([user.tiny, shielded.tiny]).toEqual([0, 0]);
    expect(victim).toMatchObject({ spin: 0 });
    steps(race, 1.5, bots);
    expect(victim.offroad).toBe(false);
    expect(victim.speed).toBeLessThan(level.handling.maxSpeed * 0.75);
    steps(race, 3);
    expect(victim.tiny).toBe(0);
  });

  it('cuts a giant down to size', () => {
    const race = spread(2);
    race.racers[1].giant = 5;
    use(race, race.racers[0], 'zap');
    expect(race.racers[1].giant).toBe(0);
    expect(race.racers[1].tiny).toBeGreaterThan(0);
  });
});

describe('splat', () => {
  it('paints everyone ahead who is still racing', () => {
    const race = spread(4);
    const [behind, user, ahead, finished] = race.racers;
    Object.assign(finished, { finished: true, finishTime: 1 });
    use(race, user, 'splat');
    expect(race.racers.map((r) => r.splat > 0)).toEqual([false, false, true, false]);
    expect(ahead.spin).toBe(0);
    expect(behind.splat).toBe(0);
    steps(race, 5);
    expect(ahead.splat).toBe(0);
  });
});

describe('bees', () => {
  it('fly past everyone else to sting the leader', () => {
    const race = spread(3);
    const [user, middle, leader] = race.racers;
    expect(use(race, user, 'bees')).toContainEqual({ type: 'use', racer: user, item: 'bees', target: leader });
    const hits = ofType(steps(race, 4), 'hit');
    expect(hits).toEqual([{ type: 'hit', racer: leader, item: 'bees', by: user }]);
    expect(middle.spin).toBe(0);
    expect(race.bees).toEqual([]);
  });

  it('turn back for the runner-up when the leader sends them', () => {
    const race = spread(3);
    const [, middle, leader] = race.racers;
    use(race, leader, 'bees');
    expect(ofType(steps(race, 4), 'hit').map((e) => e.racer)).toEqual([middle]);
  });

  it('catch a leader on turbo', () => {
    const race = spread(2);
    const [user, leader] = race.racers;
    use(race, user, 'bees');
    const events = steps(race, 6, (r) => {
      leader.boost = 1;
      return { 1: bots(r)[1] };
    });
    expect(ofType(events, 'hit').map((e) => e.racer)).toEqual([leader]);
  });

  it('switch to whoever takes the lead', () => {
    const race = spread(3);
    const [user, middle] = race.racers;
    use(race, user, 'bees');
    middle.dist += track.n;
    expect(ofType(steps(race, 4), 'hit').map((e) => e.racer)).toEqual([middle]);
  });

  it('circle a leader who was just hit, and give up in the end', () => {
    const race = spread(2);
    const [user, leader] = race.racers;
    leader.safe = 100;
    use(race, user, 'bees');
    steps(race, 5);
    expect(race.bees).toHaveLength(1);
    expect(Math.hypot(race.bees[0].x - leader.x, race.bees[0].z - leader.z)).toBeLessThan(5);
    steps(race, 6);
    expect(race.bees).toEqual([]);
  });

  it('fly off when nobody else is racing', () => {
    const race = start();
    use(race, race.racers[0], 'bees');
    expect(race.events).toEqual([{ type: 'use', racer: race.racers[0], item: 'bees', target: undefined }]);
    expect(ofType(steps(race, 11), 'hit')).toEqual([]);
    expect(race.bees).toEqual([]);
  });
});

describe('racers in the same spot', () => {
  it('stay on the track', () => {
    const race = start(PLAYERS(2));
    for (const racer of race.racers) place(racer, 200);
    stepRace(race, {}, DT);
    for (const { x, z } of race.racers) expect(Number.isFinite(x + z)).toBe(true);
  });
});

describe('a low hop', () => {
  it('does not clear goo', () => {
    const race = start(PLAYERS(2));
    const [racer] = race.racers;
    place(racer, 200);
    Object.assign(racer, { air: 0.6, flying: true });
    race.goo.push({ owner: 1, x: racer.x, z: racer.z, s: racer.s, ttl: 25 });
    expect(ofType((stepRace(race, {}, DT), race.events), 'hit')).toHaveLength(1);
  });
});

describe('after a hit', () => {
  it('loses most of the speed', () => {
    const race = start(PLAYERS(2));
    const [racer] = race.racers;
    place(racer, 200);
    racer.speed = 40;
    dropGooOn(race, racer);
    stepRace(race, {}, DT);
    expect(racer.speed).toBeLessThan(17);
    expect(racer.speed).toBeGreaterThan(14);
  });

  const dropGooOn = (race, racer) => race.goo.push({ owner: 1, x: racer.x, z: racer.z, s: racer.s, ttl: 25 });

  it('spares a racer from a second hit at the same moment', () => {
    const race = start(PLAYERS(2));
    const [racer, other] = race.racers;
    place(racer, 200);
    for (let i = 0; i < 2; i++) {
      dropGooOn(race, racer);
      race.balls.push({ owner: other.id, s: racer.s, offset: 0, ttl: 1 });
    }
    stepRace(race, {}, DT);
    expect(ofType(race.events, 'hit')).toHaveLength(1);
  });

  it('keeps a racer safe until a second after the spin', () => {
    const race = start(PLAYERS(2));
    const [racer] = race.racers;
    place(racer, 200);
    dropGooOn(race, racer);
    stepRace(race, {}, DT);
    expect(racer.spin).toBeGreaterThan(0);
    dropGooOn(race, racer);
    expect(steps(race, 2.1)).toEqual([]);
    expect(steps(race, 0.3).map((e) => e.type)).toEqual(['hit']);
  });

  it('keeps a racer safe for a second after a block', () => {
    const race = start(PLAYERS(2));
    const [racer] = race.racers;
    place(racer, 200);
    racer.shield = 5;
    dropGooOn(race, racer);
    stepRace(race, {}, DT);
    dropGooOn(race, racer);
    expect(steps(race, 0.9)).toEqual([]);
    expect(steps(race, 0.3).map((e) => e.type)).toEqual(['hit']);
  });
});
