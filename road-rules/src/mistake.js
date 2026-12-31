import { clamp, poseAt } from './motion.js';
import { signAt } from './signpost.js';
import { partAt } from './stance.js';

const CAR_RADIUS = 42;
export const BADGE = { radius: 40, height: 36 };
const MARGIN = 12;

// Returns the smallest circle around two circles.
function join(a, b) {
  const apart = Math.hypot(b.x - a.x, b.y - a.y);
  if (apart + b.radius <= a.radius) return a;
  if (apart + a.radius <= b.radius) return b;
  const radius = (apart + a.radius + b.radius) / 2;
  const k = (radius - a.radius) / apart;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, radius };
}

// Returns the circle on the page around what went wrong: the red car, the badge at the mistake, the sign, and the cars that `oops.with` names.
export function circleAround({ actors, camera, signSpot }, { oops, moves }, onPage) {
  const car = (name) => {
    const { x, y, scale } = partAt(camera, poseAt(actors[name].at, moves[name], oops.time), [0, 0, 15]);
    return { x, y, radius: CAR_RADIUS * scale };
  };
  const badge = { x: oops.at[0], y: oops.at[1] - BADGE.height, radius: BADGE.radius };
  const circles = [badge, ...['red', ...(oops.with ?? [])].map(car)];
  if (signSpot) {
    const { x, y, size } = signAt(camera, signSpot);
    circles.push({ x, y, radius: size / 2 });
  }
  const circle = circles.reduce(join);
  const { x, y, scale } = onPage(circle);
  return { x, y, radius: circle.radius * scale * 1.05 + 6 };
}

// Returns the place for words of this size in the larger room above or below the circle.
export function wordsBeside(circle, box, { width, height }) {
  const [above, below] = [circle.y - circle.radius - box.y, box.y + box.height - circle.y - circle.radius];
  const middle = above > below ? box.y + above / 2 : box.y + box.height - below / 2;
  return { x: box.x + (box.width - width) / 2, y: clamp(middle - height / 2, box.y + MARGIN, box.y + box.height - height - MARGIN) };
}
