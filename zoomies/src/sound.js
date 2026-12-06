import { angleDiff } from './track.js';

// What the game sounds like, kept apart from Web Audio so it can be tested.

// `idle` and `top` are the engine's pitch in Hz at rest and at the top of its range.
// A car revs through its `gears`. `cutoff` is the low-pass range in Hz, opened by the throttle.
// `chug` beats the volume at this fraction of the pitch, for a lumpy, slow-firing engine.
// `vibrato` wobbles the pitch, for a sci-fi hum. `surface` is the centre in Hz of the noise
// that rises with speed: tyres, spray, snow or jet wash.
export const ENGINES = {
  car: { wave: 'sawtooth', idle: 50, top: 210, gears: 5, cutoff: [500, 3500], chug: 0, vibrato: 0, surface: 700 },
  atv: { wave: 'square', idle: 34, top: 130, gears: 3, cutoff: [350, 2000], chug: 0.5, vibrato: 0, surface: 500 },
  boat: { wave: 'sawtooth', idle: 40, top: 150, gears: 1, cutoff: [300, 1500], chug: 0.25, vibrato: 0, surface: 1400 },
  sled: { wave: 'square', idle: 75, top: 300, gears: 1, cutoff: [800, 4500], chug: 0, vibrato: 0, surface: 3000 },
  ship: { wave: 'triangle', idle: 110, top: 440, gears: 1, cutoff: [1200, 6000], chug: 0, vibrato: 6, surface: 2000 },
};

const OFFROAD_RUMBLE = 250;
const WALL_SCREECH = 4500;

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
  const noise = ground * (0.3 + (racer.offroad ? 0.4 : 0) + 0.5 * slip + (racer.wall ? 0.6 : 0));
  let noiseFrequency = engine.surface;
  if (racer.offroad) noiseFrequency = OFFROAD_RUMBLE;
  if (racer.wall) noiseFrequency = WALL_SCREECH;

  return {
    frequency: engine.idle * (engine.top / engine.idle) ** rpm,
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
  'use-turbo': [noise(300, 5000, 0.7, 0, 0.4), tone('sawtooth', 150, 900, 0.6, 0, 0.2)],
  'use-shield': [523, 659, 784].map((f, i) => tone('sine', f, f * 1.06, 0.4, i * 0.05, 0.18)),
  'use-goo': [tone('sine', 220, 55, 0.3, 0, 0.35), noise(900, 150, 0.25, 0.04, 0.25)],
  'use-ball': [tone('square', 200, 700, 0.12, 0, 0.15), tone('triangle', 700, 350, 0.18, 0.12, 0.2)],
  'hit-goo': [noise(1500, 200, 0.35, 0, 0.35), tone('sine', 160, 45, 0.4, 0, 0.3)],
  'hit-ball': [tone('triangle', 420, 110, 0.3, 0, 0.3), noise(3000, 800, 0.08, 0, 0.3)],
  'block-goo': [tone('sine', 1500, 1500, 0.4, 0, 0.2), noise(1200, 300, 0.15, 0, 0.15)],
  'block-ball': [tone('sine', 1500, 1500, 0.4, 0, 0.2), tone('sine', 2250, 2250, 0.3, 0, 0.12)],
  'expire-shield': [tone('sine', 784, 330, 0.45, 0, 0.18)],
};

export function soundOf(event, laps) {
  if (event.type === 'lap') return event.lap === laps ? 'final-lap' : 'lap';
  return event.item ? `${event.type}-${event.item}` : event.type;
}

// Players share one speaker, so they hear events that concern any of them, but not bots among
// themselves. A player who has finished is driven by a bot, so is quiet after the finish.
const playing = (racer) => Boolean(racer?.human && !racer.finished);
export const hears = (event) =>
  !event.racer || playing(event.racer) || playing(event.by) || (event.type === 'finish' && event.racer.human);

// A player in a quarter of the screen hears their sounds from that side.
export const panFor = (rect) => (rect.w < 1 ? (rect.x < 0.5 ? -0.5 : 0.5) : 0);
