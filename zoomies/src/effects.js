import { SHAPE, createParticles } from './particles.js';
import { angleDiff } from './track.js';
import { createTrails } from './trails.js';

const PARTY = [0xff4d4d, 0xffd23d, 0x4ddb6a, 0x3d8bff, 0xff7ac8, 0xb06bff];
const PAINT = [0xff3da5, 0xffd23d, 0x35d6ff, 0x7be03a];
const GOLD = [0xffe14d, 0xffc400, 0xfff3b0];
const FIRE = [0xff7a1a, 0xffb020, 0xffe14d];

const TWO_WHEELS = [
  { across: -1.1, width: 0.45 },
  { across: 1.1, width: 0.45 },
];

// What each vehicle throws up behind it, and the marks it leaves.
// `always`, `sliding` and `offroad` are particles per second at top speed.
const SURFACES = {
  car: {
    puff: { tint: [0xd6dae0, 0xc3c8d0], life: 0.8, size: 0.7, grow: 3.5, lift: 1.5 },
    offroadTint: [0x9a7b4f, 0x7da35a],
    rate: { always: 3, sliding: 45, offroad: 50 },
    trail: { lines: TWO_WHEELS, opacity: 0.45, tint: 0x16181c, onlySliding: true },
  },
  atv: {
    puff: { tint: [0xe8c88e, 0xd9b06a, 0xf2dcae], life: 1, size: 0.9, grow: 3.6, lift: 2 },
    rate: { always: 28, sliding: 30, offroad: 30 },
    trail: { lines: TWO_WHEELS, opacity: 0.35, tint: 0x6b4420 },
  },
  boat: {
    puff: { tint: [0xffffff, 0xd9f7ff], life: 0.7, size: 0.55, grow: 2, lift: 5, gravity: -14, spread: 3.5 },
    rate: { always: 55, sliding: 40, offroad: 10 },
    trail: {
      lines: [
        { across: -1.3, width: 0.7 },
        { across: 0, width: 1 },
        { across: 1.3, width: 0.7 },
      ],
      opacity: 0.3,
      tint: 0xffffff,
    },
  },
  sled: {
    puff: { tint: [0xffffff, 0xe3f1ff], life: 0.9, size: 0.7, grow: 2.8, lift: 3, gravity: -5, spread: 2 },
    rate: { always: 34, sliding: 45, offroad: 30 },
    trail: {
      lines: [
        { across: -0.85, width: 0.35 },
        { across: 0.85, width: 0.35 },
        { across: 0, width: 0.9 },
      ],
      opacity: 0.28,
      tint: 0x4f7fb0,
    },
  },
  ship: {
    puff: { tint: [0x7df9ff, 0x4aa8ff], life: 0.5, size: 0.7, grow: 0.2, lift: 0, shape: SHAPE.spark },
    rate: { always: 45, sliding: 0, offroad: 0 },
    height: 1.9,
    trail: { lines: [{ across: -2.5, width: 0.3 }, { across: 2.5, width: 0.3 }], opacity: 0.4, glow: 0.8, height: 1.6 },
  },
  cupcake: {
    puff: { tint: PARTY, life: 0.9, size: 0.38, grow: 0, lift: 6, gravity: -12, spread: 2, shape: SHAPE.confetti },
    rate: { always: 26, sliding: 40, offroad: 30 },
    trail: { lines: TWO_WHEELS, opacity: 0.6, tint: 0xffc9e6 },
  },
  truck: {
    puff: { tint: [0x7a5230, 0x5f3f24, 0x946a42], life: 0.9, size: 0.6, grow: 1.6, lift: 6, gravity: -14, spread: 3 },
    rate: { always: 26, sliding: 40, offroad: 40 },
    trail: {
      lines: [
        { across: -1.7, width: 0.9 },
        { across: 1.7, width: 0.9 },
      ],
      opacity: 0.45,
      tint: 0x3f2a18,
    },
  },
  sub: {
    puff: { tint: [0xe8fbff, 0xbff0ff], life: 1.3, size: 0.45, grow: 0.5, lift: 3, gravity: 3, spread: 1.5, shape: SHAPE.ring },
    rate: { always: 40, sliding: 30, offroad: 15 },
    height: 1.8,
    trail: { lines: [{ across: 0, width: 1.6 }], opacity: 0.3, tint: 0xffffff },
  },
  broom: {
    puff: { tint: [0xc6ff7a, 0xffd23d, 0xd9a6ff], life: 0.8, size: 0.7, grow: 0.1, lift: 1.5, spread: 1.4, shape: SHAPE.spark },
    rate: { always: 42, sliding: 20, offroad: 10 },
    height: 2,
    trail: { lines: [{ across: 0, width: 0.5 }], opacity: 0.5, glow: 0.8, height: 2, tint: 0xb06bff },
  },
  plane: {
    puff: { tint: [0xffffff, 0xeaf6ff], life: 1, size: 0.6, grow: 2.2, lift: 0.5 },
    rate: { always: 30, sliding: 20, offroad: 0 },
    height: 1.9,
    trail: { lines: [{ across: -3, width: 0.35 }, { across: 3, width: 0.35 }], opacity: 0.7, height: 1.9, tint: 0xffffff },
  },
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const spread = (size) => (Math.random() - 0.5) * 2 * size;

// Shows what happens in a race with particles and trails. `heightAt(racer)` is the ground under a racer.
export function createEffects(parent, race, heightAt) {
  const particles = createParticles(parent);
  const surface = SURFACES[race.level.vehicle];
  const trails = createTrails(parent, surface.trail);

  // Throws `count` particles out from a spot that may be moving. `out` and `up` are speeds.
  function burst({ x, y, z, vx = 0, vz = 0 }, count, { tint, out = 5, up = 6, life = 0.7, size = 0.6, ...more }) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = out * (0.4 + 0.6 * Math.random());
      particles.spawn({
        x,
        y,
        z,
        vx: vx + Math.sin(a) * speed,
        vy: up * (0.3 + 0.7 * Math.random()),
        vz: vz + Math.cos(a) * speed,
        tint: pick(tint),
        life: life * (0.7 + 0.6 * Math.random()),
        size,
        ...more,
      });
    }
  }

  // Bursts travel with their racer, or they would be out of sight at once.
  const at = (racer, height = 1.2) => ({
    x: racer.x,
    y: heightAt(racer) + racer.air + height,
    z: racer.z,
    vx: Math.sin(racer.slide) * racer.speed * 0.9,
    vz: Math.cos(racer.slide) * racer.speed * 0.9,
  });
  const sparks = (racer, tint, count = 18, more = {}) => burst(at(racer), count, { tint, shape: SHAPE.spark, gravity: -10, out: 7, up: 8, ...more });
  const shockwave = (racer, tint, size = 9) => particles.spawn({ ...at(racer, 0.8), tint, life: 0.6, size: 1, grow: size, shape: SHAPE.ring });
  const confetti = (racer) => burst(at(racer, 3), 140, { tint: PARTY, shape: SHAPE.confetti, out: 11, up: 17, gravity: -11, life: 2.6, size: 0.55 });
  const blobs = (racer, tint) => burst(at(racer), 26, { tint, out: 7, up: 8, gravity: -16, life: 0.8, size: 0.8, grow: 0.6 });

  const HITS = {
    goo: (racer) => blobs(racer, [0x7be03a, 0x4fae1f, 0xb6f06a]),
    ball: (racer) => (sparks(racer, [0xff4fa3, 0xffffff], 26), shockwave(racer, 0xff9ecb)),
    bees: (racer) => sparks(racer, [0xffd23d, 0x33261a], 26, { shape: SHAPE.puff, size: 0.4 }),
    giant: (racer) => (shockwave(racer, 0xffd23d, 14), burst(at(racer, 0.3), 24, { tint: surface.puff.tint, out: 9, up: 3, size: 1, grow: 3 })),
    splat: (racer) => blobs(racer, PAINT),
    zap: (racer) => (sparks(racer, [0x9be8ff, 0xffffff, 0xffe14d], 30), shockwave(racer, 0x9be8ff)),
  };
  const USES = {
    turbo: (racer) => sparks(racer, FIRE, 24),
    shield: (racer) => shockwave(racer, 0x66e0ff),
    spring: (racer) => (shockwave(racer, 0xffffff), burst(at(racer, 0), 18, { tint: [0xffffff], out: 7, up: 1, grow: 3 })),
    giant: (racer) => (shockwave(racer, 0xb06bff, 14), sparks(racer, [0xb06bff, 0xffd23d], 24)),
    splat: (racer) => blobs(racer, PAINT),
    zap: (racer) => (shockwave(racer, 0xffe14d, 30), sparks(racer, [0x9be8ff, 0xffe14d], 30, { out: 16 })),
    bees: (racer) => sparks(racer, [0xffd23d], 10),
  };
  const SHOWS = {
    hit: ({ racer, item }) => HITS[item](racer),
    block: ({ racer }) => (shockwave(racer, 0x66e0ff, 10), sparks(racer, [0x66e0ff, 0xffffff], 24)),
    use: ({ racer, item }) => USES[item]?.(racer),
    pickup: ({ racer }) => sparks(racer, PARTY, 20),
    pad: ({ racer }) => sparks(racer, FIRE, 12),
    coin: ({ racer }) => sparks(racer, GOLD, 9, { size: 0.7, out: 5 }),
    jackpot: ({ racer }) => (sparks(racer, GOLD, 40, { out: 10, up: 12 }), shockwave(racer, 0xffe14d, 12)),
    bump: ({ racer }) => sparks(racer, FIRE, 12, { size: 0.35 }),
    land: ({ racer }) => burst(at(racer, 0.3), 16, { tint: surface.puff.tint, out: 8, up: 2, size: 0.8, grow: 3, shape: surface.puff.shape }),
    knock: ({ racer }) => (sparks(racer, [0xffffff, 0xffe14d], 10), shockwave(racer, 0xffffff, 6)),
    honk: ({ racer }) => shockwave(racer, 0xffe14d, 7),
    finish: ({ racer }) => confetti(racer),
  };

  function throwUp(racer, dt) {
    const pace = Math.min(1.3, Math.abs(racer.speed) / race.level.handling.maxSpeed);
    const slip = Math.abs(angleDiff(racer.heading, racer.slide));
    const sliding = pace > 0.25 && (slip > 0.13 || racer.spin > 0 || racer.wall);
    const { always, sliding: whenSliding, offroad } = surface.rate;
    const [ahead, across] = [
      [Math.sin(racer.heading), Math.cos(racer.heading)],
      [Math.cos(racer.heading), -Math.sin(racer.heading)],
    ];
    const ground = heightAt(racer) + 0.3;

    if (!racer.flying && racer.air === 0) {
      const { trail } = surface;
      if (trail.onlySliding && !sliding) trails.lift(racer.id);
      else trails.mark(racer.id, { ...racer, y: ground + (trail.height ?? 0.08) }, trail.tint ?? racer.color);
    } else trails.lift(racer.id);

    const behind = (tint, more) => {
      const side = spread(1.1);
      const { life, size, grow, lift, gravity, shape, spread: out = 1 } = surface.puff;
      particles.spawn({
        x: racer.x - ahead[0] * 1.9 + across[0] * side,
        y: ground + racer.air + (surface.height ?? 0.7),
        z: racer.z - ahead[1] * 1.9 + across[1] * side,
        vx: across[0] * side * out + spread(0.6),
        vy: lift * (0.4 + 0.6 * Math.random()),
        vz: across[1] * side * out + spread(0.6),
        tint: pick(tint),
        life: life * (0.7 + 0.6 * Math.random()),
        size,
        grow,
        gravity,
        shape,
        ...more,
      });
    };
    const often = (rate, make) => {
      for (let expected = rate * dt; expected > Math.random(); expected--) make();
    };
    const grounded = !racer.flying || race.level.floating;
    const rate = always + (sliding ? whenSliding : 0) + (racer.offroad ? offroad : 0);
    if (grounded) often(rate * pace, () => behind(racer.offroad ? (surface.offroadTint ?? surface.puff.tint) : surface.puff.tint));
    if (racer.boost > 0) often(50, () => behind(FIRE, { shape: SHAPE.spark, size: 0.9, grow: 0.2, life: 0.4, gravity: 0, y: ground + racer.air + 0.8 }));
  }

  return {
    show(events) {
      for (const event of events) SHOWS[event.type]?.(event);
    },
    // Particles keep flying after the race, but racers throw up nothing while it is paused.
    // `raced` is how much race time passed.
    update(dt, raced) {
      particles.advance(dt);
      trails.advance(dt);
      if (raced > 0) for (const racer of race.racers) throwUp(racer, raced);
    },
    aim: particles.aim,
  };
}
