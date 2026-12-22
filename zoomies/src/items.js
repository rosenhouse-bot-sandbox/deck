import { pointAt, wrapDelta } from './track.js';

const TURBO_TIME = 2.5;
const SHIELD_TIME = 6;
const GIANT_TIME = 6;
const TINY_TIME = 4;
const SPLAT_TIME = 4;
const SPIN_TIME = 1.2;
// Nothing can hit a racer again until this long after a spin or a block.
const SAFE_TIME = 1;
const SPRING_LAUNCH = 13;
const SPRING_BOOST = 1;
const HIT_RADIUS = 2.6;
// A racer this high, in metres, passes over whatever is on the road.
export const CLEARANCE = 1;
// Speeds are relative to the level's top speed.
const BALL_SPEED = 1.8;
const BEE_SPEED = 2.2;
const HOMING = 20;
// Along the track, in samples.
const BALL_SIGHT = 60;
// How long things stay on the road, in seconds.
export const GOO_TIME = 25;
const BALL_TIME = 6;
const BEE_TIME = 10;

// `weight(behind)` is an item's share of the rolls, where `behind` runs from 0 for the leader
// to 1 for the racer in last place. `hits` marks items that can hit somebody.
export const ITEMS = {
  turbo: { weight: (behind) => 0.7 + 2.8 * behind },
  ball: { weight: (behind) => 0.5 + 1.5 * behind, hits: true },
  shield: { weight: () => 1 },
  goo: { weight: (behind) => 1.5 - behind, hits: true },
  spring: { weight: () => 0.8 },
  giant: { weight: (behind) => 1.5 * behind, hits: true },
  splat: { weight: (behind) => 1.2 * behind, hits: true },
  bees: { weight: (behind) => behind, hits: true },
  zap: { weight: (behind) => 0.8 * behind, hits: true },
};

export function rollItem(rng, behind) {
  const weights = Object.entries(ITEMS).map(([item, { weight }]) => [item, weight(behind)]);
  let roll = rng() * weights.reduce((total, [, weight]) => total + weight, 0);
  return weights.find(([, weight]) => (roll -= weight) < 0)[0];
}

export const near = (a, b, radius) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < radius ** 2;

// Adds to one of a racer's statistics. A bot drives a racer who has finished, so that does not count.
export function tally(racer, stat, amount = 1) {
  if (!racer.finished) racer.stats[stat] += amount;
}

const spinOut = (racer) => {
  racer.spin = SPIN_TIME;
  racer.speed *= 0.4;
  tally(racer, 'spins');
};

const HIT_EFFECTS = {
  goo: spinOut,
  ball: spinOut,
  bees: spinOut,
  giant: spinOut,
  splat: (racer) => (racer.splat = SPLAT_TIME),
  zap: (racer) => Object.assign(racer, { tiny: TINY_TIME, giant: 0 }),
};

const exposed = (racer) => racer.safe <= 0 && racer.giant <= 0;

function hit(race, racer, item, by) {
  if (racer.shield > 0) {
    Object.assign(racer, { shield: 0, safe: SAFE_TIME });
    race.events.push({ type: 'block', racer, item, by });
    return;
  }
  HIT_EFFECTS[item](racer);
  racer.safe = racer.spin + SAFE_TIME;
  if (by !== racer) tally(by, 'hits');
  race.events.push({ type: 'hit', racer, item, by });
}

const rivals = (race, racer) => race.racers.filter((other) => other !== racer && !other.finished);
const beesTarget = (race, owner) => rivals(race, owner).sort((a, b) => a.place - b.place)[0];

const USES = {
  turbo: (race, racer) => {
    racer.boost = TURBO_TIME;
  },
  shield: (race, racer) => {
    racer.shield = SHIELD_TIME;
  },
  giant: (race, racer) => {
    Object.assign(racer, { giant: GIANT_TIME, tiny: 0 });
  },
  spring: (race, racer) => {
    Object.assign(racer, { rise: SPRING_LAUNCH, flying: true, boost: Math.max(racer.boost, SPRING_BOOST) });
  },
  goo: (race, racer) => {
    race.goo.push({
      owner: racer.id,
      x: racer.x - Math.sin(racer.heading) * 4,
      z: racer.z - Math.cos(racer.heading) * 4,
      s: racer.s,
      ttl: GOO_TIME,
    });
  },
  ball: (race, racer) => {
    race.balls.push({ owner: racer.id, s: racer.s + 2, offset: racer.offset, ttl: BALL_TIME });
  },
  bees: (race, racer) => {
    race.bees.push({ owner: racer.id, x: racer.x, z: racer.z, s: racer.s, offset: racer.offset, ttl: BEE_TIME });
    return { target: beesTarget(race, racer) };
  },
  splat: (race, racer) => {
    for (const rival of rivals(race, racer)) if (rival.place < racer.place && exposed(rival)) hit(race, rival, 'splat', racer);
  },
  zap: (race, racer) => {
    for (const rival of rivals(race, racer)) if (rival.safe <= 0) hit(race, rival, 'zap', racer);
  },
};

export function useItem(race, racer) {
  const { item } = racer;
  racer.item = null;
  race.events.push({ type: 'use', racer, item, ...USES[item](race, racer) });
}

const steerTo = (thing, offset, dt) => {
  thing.offset += Math.max(-HOMING * dt, Math.min(HOMING * dt, offset - thing.offset));
};

export function moveHazards(race, dt) {
  const { track, level } = race;
  const topSpeed = level.handling.maxSpeed / track.spacing;
  const onRoad = race.racers.filter((racer) => exposed(racer) && racer.air < CLEARANCE);
  // Things that hit a racer are gone, and so are those that run out of time.
  const survivors = (things, item, victimOf) =>
    things.filter((thing) => {
      thing.ttl -= dt;
      const victim = victimOf(thing);
      if (victim) hit(race, victim, item, race.racers[thing.owner]);
      return !victim && thing.ttl > 0;
    });

  race.goo = survivors(race.goo, 'goo', (goo) => onRoad.find((racer) => exposed(racer) && near(racer, goo, HIT_RADIUS)));

  race.balls = survivors(race.balls, 'ball', (ball) => {
    ball.s += BALL_SPEED * topSpeed * dt;
    const others = race.racers.filter((racer) => racer.id !== ball.owner);
    const ahead = (racer) => wrapDelta(racer.s - ball.s, track.n);
    const target = others.filter((r) => ahead(r) > 0 && ahead(r) < BALL_SIGHT).sort((a, b) => ahead(a) - ahead(b))[0];
    if (target) steerTo(ball, target.offset, dt);
    Object.assign(ball, pointAt(track, ball.s, ball.offset));
    return onRoad.find((racer) => racer.id !== ball.owner && exposed(racer) && near(racer, ball, HIT_RADIUS));
  });

  race.bees = survivors(race.bees, 'bees', (bees) => {
    const target = beesTarget(race, race.racers[bees.owner]);
    const reach = BEE_SPEED * topSpeed * dt;
    const gap = target ? wrapDelta(target.s - bees.s, track.n) : Infinity;
    bees.s += Math.max(-reach, Math.min(reach, gap));
    if (target) steerTo(bees, target.offset, dt);
    Object.assign(bees, pointAt(track, bees.s, bees.offset));
    return target && exposed(target) && near(target, bees, HIT_RADIUS) ? target : null;
  });
}

const RACER_RADIUS = 1.6;
const GIANT_RADIUS = 3;
const radius = (racer) => (racer.giant > 0 ? GIANT_RADIUS : RACER_RADIUS);

// Pushes overlapping racers apart. A giant squashes whoever it touches.
export function separate(race) {
  const { racers } = race;
  for (let i = 0; i < racers.length; i++) {
    for (let j = i + 1; j < racers.length; j++) {
      const a = racers[i];
      const b = racers[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      const room = radius(a) + radius(b);
      if (d >= room || d === 0 || Math.abs(a.air - b.air) > CLEARANCE) continue;
      const push = (room - d) / 2 / d;
      a.x -= dx * push;
      a.z -= dz * push;
      b.x += dx * push;
      b.z += dz * push;
      if (a.giant > 0 && exposed(b)) hit(race, b, 'giant', a);
      else if (b.giant > 0 && exposed(a)) hit(race, a, 'giant', b);
    }
  }
}
