import { lengthOf } from './school.js';

const POINTS = 15;
// The place of a fish is at this part of its length, counted from its mouth.
export const PIVOT = 0.4;
const WAVES = 4;
const PERSPECTIVE = 0.5;

const smooth = (t) => t * t * (3 - 2 * t);
const steps = (count) => Array.from({ length: count }, (_, i) => i / (count - 1));

// A ribbon is a picture on a strip that bends along a line. At each point of the line, `nx` and `ny` lead from it to
// the strip's edge, `u` is the place in the picture, and `shade` is the light. Later points cover earlier ones.

// A fish bends like a swimming one: its tail beats, and in a turn its head leads and its tail follows.
export function fishRibbon({ x, y, yaw, side = 1, turning = 0, pitch = 0, beat, loop = null }, length, ratio) {
  const spin = loop === null ? 0 : smooth(loop) * Math.PI * 2;
  const roll = -(pitch + spin) * Math.cos(yaw);
  const spine = [];
  let along = 0;
  let depth = 0;
  for (const u of steps(POINTS)) {
    const bend = (0.05 + 0.5 * u * u) * Math.sin(beat - WAVES * u) - 0.3 * turning * u;
    const angle = yaw + bend;
    spine.push({ u, along, depth, shade: 1 - 0.3 * Math.sin(angle) ** 2 + 0.25 * Math.sin(bend) });
    along += (Math.cos(angle) * length) / (POINTS - 1);
    depth -= (side * Math.sin(angle) * length) / (POINTS - 1);
  }
  const pivot = spine[Math.round(PIVOT * (POINTS - 1))];
  const points = spine.map(({ u, along, depth, shade }) => {
    const size = 1 + PERSPECTIVE * (depth - pivot.depth);
    const away = (along - pivot.along) * size;
    const half = (length * ratio * size) / 2;
    return {
      x: x + away * Math.cos(roll),
      y: y + away * Math.sin(roll),
      nx: -Math.sin(roll) * half,
      ny: Math.cos(roll) * half,
      u,
      shade,
    };
  });
  return spine.at(-1).depth < spine[0].depth ? points.reverse() : points;
}

export const swimmerRibbon = (swimmer) => {
  const { width, height } = swimmer.fish.species;
  return fishRibbon(swimmer, lengthOf(swimmer), height / width);
};

// A plant stands on its root and sways at the top.
export function plantRibbon({ x, y, width, height, sway = 0, phase = 0 }, time) {
  return steps(sway ? 9 : 2).map((u) => ({
    x: x + sway * u * u * Math.sin(time * 0.9 + phase + u * 1.4),
    y: y + u * height,
    nx: -width / 2,
    ny: 0,
    u: 1 - u,
    shade: 1,
  }));
}

export const flatRibbon = ({ x, y, width, height }) =>
  [0, 1].map((u) => ({ x: x + (u - 0.5) * width, y, nx: 0, ny: height / 2, u, shade: 1 }));

// A pipe is as long as the view needs, and has a bulge where a fish is passing.
export function pipeRibbon({ from, to, y, radius, bulge }, left, right) {
  const start = Math.max(from, left);
  const end = Math.min(to, right);
  if (start >= end) return [];
  return steps(48).map((t) => {
    const x = start + t * (end - start);
    const swell = bulge === null ? 0 : 0.28 * Math.exp(-(((x - bulge) / 0.28) ** 2));
    return { x, y, nx: 0, ny: radius * (1 + swell), u: x, shade: 1 + swell * 0.3 };
  });
}
