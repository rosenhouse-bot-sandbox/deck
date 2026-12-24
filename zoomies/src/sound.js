import { angleDiff } from './track.js';

// What the game sounds like, kept apart from Web Audio so it can be tested.

// `idle` and `top` are the engine's pitch in Hz at rest and at the top of its range.
// A car revs through its `gears`. `cutoff` is the low-pass range in Hz, opened by the throttle.
// `chug` beats the volume at this fraction of the pitch, for a lumpy, slow-firing engine.
// `vibrato` wobbles the pitch, for a sci-fi hum. `surface` is the centre in Hz of the noise
// that rises with speed: tyres, spray, snow or rushing air.
export const ENGINES = {
  car: { wave: 'sawtooth', idle: 50, top: 210, gears: 5, cutoff: [500, 3500], chug: 0, vibrato: 0, surface: 700 },
  atv: { wave: 'square', idle: 34, top: 130, gears: 3, cutoff: [350, 2000], chug: 0.5, vibrato: 0, surface: 500 },
  boat: { wave: 'sawtooth', idle: 40, top: 150, gears: 1, cutoff: [300, 1500], chug: 0.25, vibrato: 0, surface: 1400 },
  sled: { wave: 'square', idle: 75, top: 300, gears: 1, cutoff: [800, 4500], chug: 0, vibrato: 0, surface: 3000 },
  ship: { wave: 'triangle', idle: 110, top: 440, gears: 1, cutoff: [1200, 6000], chug: 0, vibrato: 6, surface: 2000 },
  cupcake: { wave: 'triangle', idle: 95, top: 380, gears: 2, cutoff: [700, 3000], chug: 0.25, vibrato: 0, surface: 900 },
  truck: { wave: 'sawtooth', idle: 28, top: 95, gears: 4, cutoff: [300, 1600], chug: 0.5, vibrato: 0, surface: 350 },
  sub: { wave: 'triangle', idle: 55, top: 165, gears: 1, cutoff: [250, 900], chug: 0.25, vibrato: 3, surface: 600 },
  broom: { wave: 'sine', idle: 180, top: 520, gears: 1, cutoff: [1000, 5000], chug: 0, vibrato: 5, surface: 1800 },
  plane: { wave: 'sawtooth', idle: 48, top: 170, gears: 1, cutoff: [400, 2200], chug: 0.5, vibrato: 0, surface: 2400 },
};

const OFFROAD_RUMBLE = 250;
const WALL_SCREECH = 4500;

// These multiply the engine's pitch.
const GIANT_PITCH = 0.7;
const TINY_PITCH = 1.6;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// How far up its range the engine is, from 0 at idle to 1 flat out in top gear.
function revs(engine, fraction) {
  if (engine.gears === 1) return fraction;
  const geared = Math.min(fraction, 1) * engine.gears;
  const gear = Math.min(engine.gears - 1, Math.floor(geared));
  const inGear = geared - gear;
  // First gear revs from idle. Each later gear starts part way up, where the last one dropped.
  return (gear === 0 ? inGear : 0.45 + 0.55 * inGear) + Math.max(0, fraction - 1);
}

// Returns the engine's settings for this frame: pitch and cutoff in Hz, gains from 0 to 1.
export function engineSound(engine, racer, maxSpeed) {
  const fraction = clamp(Math.abs(racer.speed) / maxSpeed, 0, 1.5);
  // A slow engine revs freely on the throttle, as on the grid.
  const freeRev = 0.6 * racer.throttle * Math.max(0, 1 - fraction);
  const rpm = Math.max(revs(engine, fraction) + 0.1 * racer.throttle, freeRev) * (racer.boost > 0 ? 1.15 : 1);
  const open = clamp(0.3 * rpm + 0.7 * racer.throttle, 0, 1);
  const [low, high] = engine.cutoff;

  const slip = Math.min(1, Math.abs(angleDiff(racer.heading, racer.slide)) * 2);
  const ground = Math.min(fraction, 1);
  const size = (racer.giant > 0 ? GIANT_PITCH : 1) * (racer.tiny > 0 ? TINY_PITCH : 1);
  const noise = racer.flying ? 0 : ground * (0.3 + (racer.offroad ? 0.4 : 0) + 0.5 * slip + (racer.wall ? 0.6 : 0));
  let noiseFrequency = engine.surface;
  if (racer.offroad) noiseFrequency = OFFROAD_RUMBLE;
  if (racer.wall) noiseFrequency = WALL_SCREECH;

  return {
    frequency: size * engine.idle * (engine.top / engine.idle) ** rpm,
    gain: 0.4 + 0.6 * Math.max(racer.throttle, racer.boost > 0 ? 1 : 0),
    cutoff: low * (high / low) ** open,
    noise: Math.min(1, noise),
    noiseFrequency,
  };
}

// The loudness of each engine when `voices` play at once. Engines add up roughly as their powers do.
export const engineLevel = (voices) => 0.13 / Math.sqrt(voices);

// A sound is a list of layers. A layer is an oscillator `wave`, or band-passed `noise`, that
// starts `at` seconds in and glides from one frequency to another over `duration`.
const tone = (wave, from, to, duration, at = 0, gain = 0.25) => ({ wave, from, to, duration, at, gain });
const noise = (from, to, duration, at = 0, gain = 0.3) => ({ wave: 'noise', from, to, duration, at, gain });
const notes = (wave, frequencies, duration, gain = 0.22) =>
  frequencies.map((f, i) => tone(wave, f, f, duration, i * duration, gain));
const chime = (f) => [tone('sine', f, f, 0.4, 0, 0.2), tone('sine', f * 1.5, f * 1.5, 0.3, 0, 0.12)];

export const SOUNDS = {
  menu: [tone('triangle', 700, 700, 0.05)],
  tick: [tone('triangle', 440, 440, 0.15)],
  go: [tone('square', 880, 880, 0.45, 0, 0.18)],
  pickup: notes('triangle', [660, 990, 1320], 0.06),
  pad: [tone('sawtooth', 300, 1200, 0.3, 0, 0.15), noise(600, 4000, 0.35, 0, 0.2)],
  bump: [tone('sine', 110, 40, 0.18, 0, 0.35), noise(400, 120, 0.15, 0, 0.35)],
  lap: notes('triangle', [784, 1047], 0.12),
  'final-lap': notes('square', [784, 988, 1175, 1568], 0.09, 0.15),
  finish: notes('triangle', [523, 659, 784], 0.12).concat(tone('triangle', 1047, 1047, 0.3, 0.36)),
  coin: notes('triangle', [1319, 1760], 0.06, 0.13),
  jackpot: notes('square', [784, 988, 1175, 1568, 1976], 0.06, 0.13).concat(noise(600, 5000, 0.5, 0.2, 0.2)),
  jump: [tone('sine', 260, 780, 0.35, 0, 0.22)],
  land: [tone('sine', 150, 55, 0.18, 0, 0.32), noise(700, 200, 0.15, 0, 0.25)],
  'honk-car': [349, 440].map((f) => tone('square', f, f, 0.35, 0, 0.12)),
  'honk-atv': [0, 0.16].flatMap((at) => [tone('square', 587, 587, 0.12, at, 0.12), tone('square', 740, 740, 0.12, at, 0.1)]),
  'honk-boat': [tone('sawtooth', 116, 110, 0.6, 0, 0.25), tone('sawtooth', 146, 139, 0.6, 0, 0.18)],
  'honk-sled': [2093, 2637, 2093, 2637].map((f, i) => tone('sine', f, f, 0.12, i * 0.1, 0.15)),
  'honk-ship': [tone('sine', 500, 1500, 0.18, 0, 0.18), tone('sine', 1500, 400, 0.25, 0.18, 0.18)],
  'honk-cupcake': notes('triangle', [1047, 1319, 1568, 1319], 0.1, 0.2),
  'honk-truck': [110, 139, 165].map((f) => tone('sawtooth', f, f * 0.97, 0.7, 0, 0.16)),
  'honk-sub': [tone('sine', 1250, 1200, 0.9, 0, 0.22), tone('sine', 1250, 1200, 0.5, 0.45, 0.08)],
  'honk-broom': [900, 780, 860, 700, 620].map((f, i) => tone('square', f, f * 0.75, 0.09, i * 0.11, 0.1)),
  'honk-plane': [tone('sawtooth', 220, 440, 0.22, 0, 0.18), tone('sawtooth', 440, 200, 0.4, 0.22, 0.18)],
  'knock-cone': [tone('triangle', 520, 260, 0.14, 0, 0.3), tone('triangle', 390, 200, 0.12, 0.12, 0.2)],
  'knock-tumbleweed': [noise(2500, 900, 0.12, 0, 0.35), noise(1800, 700, 0.12, 0.1, 0.25)],
  'knock-duck': [tone('sawtooth', 700, 420, 0.1, 0, 0.18), tone('sawtooth', 760, 440, 0.14, 0.12, 0.18)],
  'knock-penguin': [tone('square', 380, 620, 0.1, 0, 0.14), tone('square', 620, 330, 0.2, 0.1, 0.14)],
  'knock-alien': [tone('sine', 900, 1800, 0.1, 0, 0.2), tone('sine', 1800, 700, 0.12, 0.1, 0.2), tone('sine', 700, 2200, 0.15, 0.22, 0.2)],
  'knock-gummy': [tone('sine', 240, 620, 0.12, 0, 0.3), tone('sine', 520, 260, 0.12, 0.12, 0.25), tone('sine', 300, 500, 0.1, 0.24, 0.18)],
  'knock-dino': [tone('sawtooth', 520, 900, 0.12, 0, 0.16), tone('sawtooth', 900, 380, 0.28, 0.12, 0.16)],
  'knock-crab': [0, 0.07, 0.14, 0.21].map((at) => noise(3200, 2200, 0.04, at, 0.35)),
  'knock-pumpkin': [tone('sine', 200, 70, 0.2, 0, 0.35), noise(800, 250, 0.2, 0.02, 0.3)],
  'knock-cloud': [noise(500, 1500, 0.3, 0, 0.3), tone('sine', 700, 1050, 0.2, 0.05, 0.12)],
  'use-turbo': [noise(300, 5000, 0.7, 0, 0.4), tone('sawtooth', 150, 900, 0.6, 0, 0.2)],
  'use-shield': [523, 659, 784].map((f, i) => tone('sine', f, f * 1.06, 0.4, i * 0.05, 0.18)),
  'use-goo': [tone('sine', 220, 55, 0.3, 0, 0.35), noise(900, 150, 0.25, 0.04, 0.25)],
  'use-ball': [tone('square', 200, 700, 0.12, 0, 0.15), tone('triangle', 700, 350, 0.18, 0.12, 0.2)],
  'use-spring': [tone('triangle', 130, 1040, 0.4, 0, 0.3), tone('sine', 1040, 520, 0.2, 0.4, 0.12)],
  'use-giant': notes('sawtooth', [131, 165, 196, 262], 0.09, 0.2),
  'use-splat': [noise(500, 2500, 0.18, 0, 0.35), tone('sine', 300, 90, 0.25, 0.12, 0.3)],
  'use-bees': [0, 0.2, 0.4].map((at, i) => tone('sawtooth', 200 + 25 * i, 260 + 25 * i, 0.22, at, 0.16)),
  'use-zap': [tone('sawtooth', 2400, 120, 0.4, 0, 0.18), noise(6000, 900, 0.4, 0, 0.35)],
  'hit-goo': [noise(1500, 200, 0.35, 0, 0.35), tone('sine', 160, 45, 0.4, 0, 0.3)],
  'hit-ball': [tone('triangle', 420, 110, 0.3, 0, 0.3), noise(3000, 800, 0.08, 0, 0.3)],
  'hit-bees': [tone('sawtooth', 320, 240, 0.35, 0, 0.18), tone('triangle', 900, 300, 0.2, 0, 0.2)],
  'hit-giant': [tone('sine', 120, 35, 0.4, 0, 0.4), noise(300, 100, 0.25, 0, 0.3)],
  'hit-splat': [noise(1800, 300, 0.25, 0, 0.35), tone('sine', 420, 120, 0.2, 0.05, 0.2)],
  'hit-zap': [tone('square', 1400, 200, 0.35, 0, 0.14), tone('sine', 1800, 300, 0.4, 0, 0.15)],
  'block-goo': [tone('sine', 1500, 1500, 0.4, 0, 0.2), noise(1200, 300, 0.15, 0, 0.15)],
  'block-ball': chime(1500),
  'block-bees': chime(1700),
  'block-giant': chime(1100),
  'block-splat': chime(1300),
  'block-zap': chime(2000),
  'expire-giant': notes('sawtooth', [262, 196, 131], 0.09, 0.15),
  'expire-shield': [tone('sine', 784, 330, 0.45, 0, 0.18)],
};

export function soundOf(event, laps) {
  if (event.type === 'lap') return event.lap === laps ? 'final-lap' : 'lap';
  if (event.type === 'pickup') return 'pickup';
  const variant = event.item ?? event.kind;
  return variant ? `${event.type}-${variant}` : event.type;
}

// Players share one speaker, so they hear events that concern any of them, but not bots among
// themselves. A player who has finished is driven by a bot, so is quiet after the finish.
const playing = (racer) => Boolean(racer?.human && !racer.finished);
export const hears = (event) =>
  !event.racer || playing(event.racer) || playing(event.by) || (event.type === 'finish' && event.racer.human);

// A player in a quarter of the screen hears their sounds from that side.
export const panFor = (rect) => (rect.w < 1 ? (rect.x < 0.5 ? -0.5 : 0.5) : 0);
