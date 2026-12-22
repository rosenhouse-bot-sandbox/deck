import { angleDiff, pointAt, wrap } from './track.js';

// Where things lie on each lap, as fractions of the track.
const BOX_ROWS = [0.12, 0.37, 0.62, 0.87];
const PAD_SPOTS = [0.25, 0.5, 0.75];
const RAMP_WINDOWS = [
  [0.15, 0.2],
  [0.65, 0.7],
];
const COIN_ROWS = [0.05, 0.3, 0.42, 0.55, 0.8, 0.92];
const CRITTER_SPOTS = [0.08, 0.34, 0.46, 0.59, 0.835];

// Along the track, in samples.
export const RAMP_LENGTH = 3;
const FLIGHT = 24;
const COIN_GAP = 2.5;
// In metres.
export const PAD_HALF_WIDTH = 3;
export const RAMP_HALF_WIDTH = 3.5;
export const RAMP_HEIGHT = 1.8;
const JUMP_COINS = [
  { along: 8, height: 3.2 },
  { along: 11, height: 3.6 },
  { along: 14, height: 3.2 },
];

// Finds the straightest spot where the road does not fall as fast as a ramp rises.
function rampSpot(track, from, to) {
  const bend = (s) => {
    let total = 0;
    for (let i = 0; i < FLIGHT; i++) {
      const a = track.tan[wrap(s + i, track.n)];
      const b = track.tan[wrap(s + i + 1, track.n)];
      total += Math.abs(angleDiff(Math.atan2(b.x, b.z), Math.atan2(a.x, a.z)));
    }
    return total;
  };
  const fall = (s) => pointAt(track, s).y - pointAt(track, s + RAMP_LENGTH).y;
  const candidates = [];
  for (let s = Math.ceil(from * track.n); s <= to * track.n; s++) if (fall(s) < RAMP_HEIGHT / 2) candidates.push(s);
  return candidates.reduce((best, s) => (bend(s) < bend(best) ? s : best));
}

// Lays out everything a racer can meet on the road. `offset` is metres left of the centre line.
export function courseFor(track, level) {
  const { halfWidth, critter } = level;
  const at = (s, offset, more) => {
    const { x, z } = pointAt(track, s, offset);
    return { s: wrap(s, track.n), offset, x, z, ...more };
  };
  const side = (i) => (i % 2 ? -1 : 1);

  const boxes = BOX_ROWS.flatMap((row) => [-0.6, -0.2, 0.2, 0.6].map((across) => at(row * track.n, across * halfWidth)));
  const pads = PAD_SPOTS.map((spot, i) => at(spot * track.n, side(i) * halfWidth * 0.4));
  const ramps = RAMP_WINDOWS.map(([from, to], i) => at(rampSpot(track, from, to), side(i) * halfWidth * 0.35));
  const rowCoins = COIN_ROWS.flatMap((row, i) =>
    [-2, -1, 0, 1, 2].map((j) => at(row * track.n + j * COIN_GAP, side(i) * (0.15 + 0.15 * j) * halfWidth, { height: 0 })),
  );
  const jumpCoins = ramps.flatMap((ramp) => JUMP_COINS.map(({ along, height }) => at(ramp.s + along, ramp.offset, { height })));
  const critters = CRITTER_SPOTS.flatMap((spot, i) =>
    [-1, 0, 1].map((j) => at(spot * track.n + Math.abs(j) * 2, j * 0.5 * halfWidth, { sway: critter.sway, phase: i * 2 + j })),
  );
  return { boxes, pads, ramps, coins: [...rowCoins, ...jumpCoins], critters };
}
