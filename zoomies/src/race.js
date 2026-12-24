import { RAMP_HALF_WIDTH, RAMP_HEIGHT, RAMP_LENGTH, PAD_HALF_WIDTH, courseFor } from './course.js';
import { CLEARANCE, moveHazards, near, rollItem, separate, tally, useItem } from './items.js';
import { IDLE, stepVehicle } from './physics.js';
import { angleDiff, locate, pointAt, wrap, wrapDelta } from './track.js';

export const COUNTDOWN = 3;
const PICKUP_RADIUS = 2.8;
const BOOST_TOP_SPEED = 1.5;
const BOOST_THRUST = 2;
const CATCH_UP = 0.1;
const BOX_RESPAWN = 1.5;
const STRAGGLER_GRACE = 30;
// A racer against the wall turns to face along the track at this rate, per second.
const WALL_TURN = 3;
// Hitting the wall faster than this, in metres per second, makes a bump sound.
const BUMP_SPEED = 8;

// Jumps are floaty. Speeds are metres per second, and gravity is metres per second squared.
const GRAVITY = 18;
const RAMP_LAUNCH = 9;
const AIR_STEERING = 0.4;
const LANDING_BOOST = 0.6;
// A racer rises onto a ramp no faster than this, even from the side.
const RAMP_CLIMB = 20;
// Stepping off a ramp from higher than this, in metres, is a jump.
const STEP_DOWN = 0.3;

export const COINS_PER_BOOST = 10;
const COIN_BOOST = 1.8;
const COIN_RESPAWN = 6;
const COIN_REACH = 2;

const CRITTER_RADIUS = 2.4;
const CRITTER_RESPAWN = 7;
const CRITTER_LAUNCH = 9;
// Relative to the speed of the racer who knocks it.
const CRITTER_SPEED = 1.3;
const KNOCK_SLOWDOWN = 0.93;
export const CRITTER_SWAY_RATE = 0.8;

const PAD_REACH = 3;
const PAD_BOOST = 1.2;

// A guided racer grips and turns well enough to follow a finger.
const GUIDED_GRIP = 12;
const GUIDED_TURN = 1.5;

const HONK_GAP = 0.5;
const GIANT_TOP_SPEED = 1.1;
const TINY_TOP_SPEED = 0.7;

// Returns where racer `id` lines up on the grid. `s` counts from the lap that ends at the start line.
export function gridSpot(track, level, id) {
  return { s: track.n - 6 - Math.floor(id / 2) * 5, lane: (id % 2 ? -1 : 1) * level.halfWidth * 0.45 };
}

export function createRace({ track, level, entrants, laps = 3, rng = Math.random }) {
  const racers = entrants.map((entrant, id) => {
    const { s, lane } = gridSpot(track, level, id);
    const start = pointAt(track, s, lane);
    return {
      id,
      skill: 1,
      ...entrant,
      x: start.x,
      z: start.z,
      heading: start.heading,
      slide: start.heading,
      speed: 0,
      throttle: 0,
      index: wrap(s, track.n),
      s: wrap(s, track.n),
      // `dist` counts samples travelled since the start line. It is negative on the grid.
      dist: s - track.n,
      offset: lane,
      lane: entrant.guided ? lane : lane + (rng() - 0.5) * 4,
      offroad: false,
      wall: false,
      place: id + 1,
      finished: false,
      finishTime: null,
      item: null,
      itemHeld: 0,
      // A press waits here while the racer spins.
      usePressed: false,
      useDelay: 1 + rng() * 3,
      // These count down, in seconds.
      boost: 0,
      shield: 0,
      giant: 0,
      tiny: 0,
      splat: 0,
      spin: 0,
      safe: 0,
      honk: 0,
      // `air` is the height above the ground, and `rise` the speed upwards.
      air: 0,
      rise: 0,
      flying: false,
      coins: 0,
      stats: { coins: 0, hits: 0, airtime: 0, knocks: 0, honks: 0, pickups: 0, spins: 0 },
    };
  });

  const course = courseFor(track, level);
  return {
    track,
    level,
    laps,
    rng,
    racers,
    pads: course.pads,
    ramps: course.ramps,
    // A box serves a racer again once they have driven away from it.
    boxes: course.boxes.map((box) => ({ ...box, respawn: 0, served: new Set() })),
    coins: course.coins.map((coin) => ({ ...coin, respawn: 0 })),
    // `away` counts down while a critter that was knocked flying is gone.
    critters: course.critters.map((critter) => ({ ...critter, home: critter.offset, height: 0, away: 0 })),
    goo: [],
    balls: [],
    bees: [],
    phase: 'countdown',
    countdown: COUNTDOWN,
    time: 0,
    firstHumanFinish: null,
    events: [],
  };
}

export const lapOf = (race, racer) => Math.min(race.laps, Math.max(1, Math.floor(racer.dist / race.track.n) + 1));

const behindness = (race, racer) => (race.racers.length > 1 ? (racer.place - 1) / (race.racers.length - 1) : 0);

const TIMERS = ['boost', 'shield', 'giant', 'tiny', 'splat', 'spin', 'safe', 'honk'];
const ANNOUNCED = ['shield', 'giant'];

function runTimers(race, racer, dt) {
  const running = ANNOUNCED.filter((timer) => racer[timer] > 0);
  for (const timer of TIMERS) racer[timer] = Math.max(0, racer[timer] - dt);
  for (const item of running) if (racer[item] === 0) race.events.push({ type: 'expire', racer, item });
}

// The height of the ramp under a racer, or 0.
function rampHeight(race, racer) {
  for (const ramp of race.ramps) {
    const along = wrapDelta(racer.s - ramp.s, race.track.n) / RAMP_LENGTH;
    if (along >= 0 && along <= 1 && Math.abs(racer.offset - ramp.offset) < RAMP_HALF_WIDTH) return along * RAMP_HEIGHT;
  }
  return 0;
}

function moveUpAndDown(race, racer, dt) {
  const floor = rampHeight(race, racer);
  if (racer.flying) {
    tally(racer, 'airtime', dt);
    racer.rise -= GRAVITY * dt;
    racer.air += racer.rise * dt;
    if (racer.air > floor) return;
    Object.assign(racer, { flying: false, air: floor });
    racer.boost = Math.max(racer.boost, LANDING_BOOST);
    race.events.push({ type: 'land', racer });
  }
  if (floor === 0 && racer.air > STEP_DOWN) {
    racer.flying = true;
    race.events.push({ type: 'jump', racer });
    return;
  }
  racer.air = Math.min(floor, racer.air + RAMP_CLIMB * dt);
  racer.rise = floor > 0 ? RAMP_LAUNCH * Math.max(0, racer.speed / race.level.handling.maxSpeed) : 0;
}

function moveRacer(race, racer, input, dt) {
  const { track, level } = race;
  runTimers(race, racer, dt);

  if (input.reset && !racer.finished) {
    const centre = pointAt(track, racer.s);
    const { x, z, heading } = centre;
    Object.assign(racer, { x, z, heading, slide: heading, speed: 0, air: 0, rise: 0, flying: false });
  }

  const boosting = racer.boost > 0;
  const topSpeed =
    racer.skill *
    (1 + CATCH_UP * behindness(race, racer)) *
    (boosting ? BOOST_TOP_SPEED : 1) *
    (racer.giant > 0 ? GIANT_TOP_SPEED : 1) *
    (racer.tiny > 0 ? TINY_TOP_SPEED : 1) *
    (racer.offroad ? level.offroad : 1);
  const steer = input.steer * (racer.flying ? AIR_STEERING : 1);
  const controls = racer.spin > 0 ? IDLE : { ...input, steer };
  const handling = racer.guided ? { ...level.handling, grip: GUIDED_GRIP, turnRate: level.handling.turnRate * GUIDED_TURN } : level.handling;
  stepVehicle(racer, controls, handling, dt, { topSpeed, thrust: boosting ? BOOST_THRUST : 1 });

  let spot = locate(track, racer.x, racer.z, racer.index);
  const limit = level.halfWidth + level.shoulder;
  const wasAtWall = racer.wall;
  racer.wall = Math.abs(spot.offset) > limit;
  if (racer.wall && !wasAtWall && Math.abs(racer.speed) > BUMP_SPEED) race.events.push({ type: 'bump', racer });
  if (racer.wall) {
    const excess = spot.offset - Math.sign(spot.offset) * limit;
    const t = track.tan[spot.index];
    racer.x -= t.z * excess;
    racer.z += t.x * excess;
    racer.speed *= 1 - Math.min(1, 1.5 * dt);
    const along = Math.atan2(t.x, t.z);
    racer.heading += angleDiff(along, racer.heading) * Math.min(1, WALL_TURN * dt);
    racer.slide += angleDiff(along, racer.slide) * Math.min(1, WALL_TURN * dt);
    spot = locate(track, racer.x, racer.z, spot.index);
  }
  racer.dist += wrapDelta(spot.s - racer.s, track.n);
  racer.index = spot.index;
  racer.s = spot.s;
  racer.offset = spot.offset;
  moveUpAndDown(race, racer, dt);
  racer.offroad = Math.abs(spot.offset) > level.halfWidth && !racer.flying && racer.giant <= 0;
}

function collect(race, racer) {
  const { track } = race;
  for (const pad of race.pads) {
    if (Math.abs(wrapDelta(racer.s - pad.s, track.n)) < PAD_REACH && Math.abs(racer.offset - pad.offset) < PAD_HALF_WIDTH && !racer.flying) {
      if (racer.boost < PAD_BOOST / 2) race.events.push({ type: 'pad', racer });
      racer.boost = Math.max(racer.boost, PAD_BOOST);
    }
  }
  for (const box of race.boxes) {
    if (!near(racer, box, PICKUP_RADIUS)) box.served.delete(racer);
    else if (box.respawn <= 0 && racer.item === null && !box.served.has(racer)) {
      box.respawn = BOX_RESPAWN;
      box.served.add(racer);
      racer.item = rollItem(race.rng, behindness(race, racer));
      racer.itemHeld = 0;
      tally(racer, 'pickups');
      race.events.push({ type: 'pickup', racer, item: racer.item });
    }
  }
  for (const coin of race.coins) {
    if (coin.respawn > 0 || Math.abs(racer.air - coin.height) > COIN_REACH || !near(racer, coin, PICKUP_RADIUS)) continue;
    coin.respawn = COIN_RESPAWN;
    racer.coins = (racer.coins + 1) % COINS_PER_BOOST;
    tally(racer, 'coins');
    const jackpot = racer.coins === 0;
    if (jackpot) racer.boost = Math.max(racer.boost, COIN_BOOST);
    race.events.push({ type: jackpot ? 'jackpot' : 'coin', racer, coin });
  }
}

function pressButton(race, racer, input, dt) {
  if (racer.item !== null) racer.itemHeld += dt;
  racer.usePressed ||= Boolean(input.use);
  if (!racer.usePressed || racer.spin > 0 || racer.finished) return;
  racer.usePressed = false;
  if (racer.item !== null) useItem(race, racer);
  else if (racer.honk <= 0) {
    racer.honk = HONK_GAP;
    tally(racer, 'honks');
    race.events.push({ type: 'honk', racer, kind: race.level.vehicle });
  }
}

function moveCritters(race, dt) {
  for (const critter of race.critters) {
    if (critter.away > 0) {
      critter.away = Math.max(0, critter.away - dt);
      critter.rise -= GRAVITY * dt;
      critter.x += critter.vx * dt;
      critter.z += critter.vz * dt;
      critter.height = critter.away > 0 ? critter.height + critter.rise * dt : 0;
      if (critter.away > 0) continue;
    }
    critter.offset = critter.home + critter.sway * Math.sin(race.time * CRITTER_SWAY_RATE + critter.phase);
    const { x, z } = pointAt(race.track, critter.s, critter.offset);
    Object.assign(critter, { x, z });
    const racer = race.racers.find((r) => r.air < CLEARANCE && near(r, critter, CRITTER_RADIUS));
    if (!racer) continue;
    Object.assign(critter, {
      away: CRITTER_RESPAWN,
      rise: CRITTER_LAUNCH,
      vx: Math.sin(racer.slide) * racer.speed * CRITTER_SPEED,
      vz: Math.cos(racer.slide) * racer.speed * CRITTER_SPEED,
    });
    racer.speed *= KNOCK_SLOWDOWN;
    tally(racer, 'knocks');
    race.events.push({ type: 'knock', racer, kind: race.level.critter.kind });
  }
}

function rank(race) {
  const order = race.racers.toSorted((a, b) => {
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    return a.finished ? a.finishTime - b.finishTime : b.dist - a.dist;
  });
  order.forEach((racer, i) => (racer.place = i + 1));
}

// `inputs[id]` is { steer, throttle, brake, use, reset } for each racer.
export function stepRace(race, inputs, dt) {
  race.events = [];
  for (const racer of race.racers) racer.throttle = (inputs[racer.id] ?? IDLE).throttle;
  if (race.phase === 'countdown') {
    const before = Math.ceil(race.countdown);
    race.countdown -= dt;
    if (race.countdown <= 0) {
      race.phase = 'racing';
      race.events.push({ type: 'go' });
    } else if (Math.ceil(race.countdown) < before) {
      race.events.push({ type: 'tick' });
    }
    return;
  }

  race.time += dt;
  for (const thing of [...race.boxes, ...race.coins]) thing.respawn -= dt;
  for (const racer of race.racers) {
    const input = inputs[racer.id] ?? IDLE;
    const lap = lapOf(race, racer);
    moveRacer(race, racer, input, dt);
    const next = lapOf(race, racer);
    if (next > lap) race.events.push({ type: 'lap', racer, lap: next });
    collect(race, racer);
    pressButton(race, racer, input, dt);
  }
  separate(race);
  moveCritters(race, dt);
  moveHazards(race, dt);

  for (const racer of race.racers) {
    if (!racer.finished && racer.dist >= race.laps * race.track.n) {
      racer.finished = true;
      racer.finishTime = race.time;
      race.events.push({ type: 'finish', racer });
      if (racer.human) race.firstHumanFinish ??= race.time;
    }
  }
  rank(race);

  const humans = race.racers.filter((r) => r.human);
  const awaited = humans.length ? humans : race.racers;
  const waitedEnough = race.firstHumanFinish !== null && race.time - race.firstHumanFinish > STRAGGLER_GRACE;
  if (awaited.every((r) => r.finished) || waitedEnough) race.phase = 'finished';
}
