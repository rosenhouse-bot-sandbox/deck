import { clamp, poseAt } from './motion.js';
import { partAt } from './stance.js';

const CAR_RADIUS = 42;
export const BADGE = { radius: 40, height: 36 };
const MARGIN = 12;

// Returns the circle on the page around what went wrong: the red car, and the badge at the mistake.
export function circleAround({ actors, camera }, { oops, moves }, onPage) {
  const middle = partAt(camera, poseAt(actors.red.at, moves.red, oops.time), [0, 0, 15]);
  const car = onPage(middle);
  const badge = onPage({ x: oops.at[0], y: oops.at[1] - BADGE.height });
  const [carRadius, badgeRadius] = [CAR_RADIUS * middle.scale * car.scale, BADGE.radius * badge.scale];
  const apart = Math.hypot(car.x - badge.x, car.y - badge.y);
  const radius = Math.max(carRadius, badgeRadius, (apart + carRadius + badgeRadius) / 2);
  const k = apart && (radius - badgeRadius) / apart;
  return { x: badge.x + (car.x - badge.x) * k, y: badge.y + (car.y - badge.y) * k, radius: radius * 1.12 + 6 };
}

// Returns the place for words of this size in the larger room above or below the circle.
export function wordsBeside(circle, box, { width, height }) {
  const [above, below] = [circle.y - circle.radius - box.y, box.y + box.height - circle.y - circle.radius];
  const middle = above > below ? box.y + above / 2 : box.y + box.height - below / 2;
  return { x: box.x + (box.width - width) / 2, y: clamp(middle - height / 2, box.y + MARGIN, box.y + box.height - height - MARGIN) };
}
