// Headings are in degrees, clockwise from the top of the plan.
export const UP = 0;
export const RIGHT = 90;
export const DOWN = 180;
export const LEFT = -90;

const PACES = {
  steady: (k) => k,
  start: (k) => k * k,
  stop: (k) => 1 - (1 - k) ** 2,
  smooth: (k) => k * k * (3 - 2 * k),
};

export const mix = (a, b, k) => a + (b - a) * k;
export const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
export const smooth = PACES.smooth;

export const straight = (from, to) => (k) => ({ x: mix(from[0], to[0], k), y: mix(from[1], to[1], k) });

// Goes from `start` to `end` by way of `corner`, which it rounds.
export function turn(start, corner, end, radius = 62) {
  const near = (point) => {
    const length = Math.hypot(point[0] - corner[0], point[1] - corner[1]);
    return straight(corner, point)(Math.min(1, radius / length));
  };
  const [enter, leave] = [near(start), near(end)];
  const points = [{ x: start[0], y: start[1] }];
  for (let i = 0; i <= 40; i++) {
    const k = i / 40;
    const bend = (axis, at) => (1 - k) ** 2 * enter[axis] + 2 * (1 - k) * k * at + k * k * leave[axis];
    points.push({ x: bend('x', corner[0]), y: bend('y', corner[1]) });
  }
  points.push({ x: end[0], y: end[1] });
  return follow(points);
}

// Goes from b to c, on a curve that a and d belong to.
export const spline = (a, b, c, d, k) => 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k ** 3);

// Goes smoothly through all `places`.
export function curve(places) {
  const place = (i) => places[clamp(i, 0, places.length - 1)];
  const between = places.slice(1).flatMap((_, i) =>
    Array.from({ length: 12 }, (_, step) => {
      const [x, y] = [0, 1].map((axis) => spline(...[-1, 0, 1, 2].map((n) => place(i + n)[axis]), step / 12));
      return { x, y };
    }),
  );
  const [x, y] = places.at(-1);
  return follow([...between, { x, y }]);
}

// Moves evenly along points that are close together, and heads where it goes.
function follow(points) {
  const far = [0];
  for (let i = 1; i < points.length; i++) far.push(far[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  const total = far.at(-1);
  const at = (length) => {
    const i = Math.max(1, far.findIndex((value) => value >= length));
    const k = (length - far[i - 1]) / (far[i] - far[i - 1] || 1);
    return { x: mix(points[i - 1].x, points[i].x, k), y: mix(points[i - 1].y, points[i].y, k) };
  };
  return (k) => {
    const length = clamp(k, 0, 1) * total;
    const [back, front] = [at(Math.max(0, length - 9)), at(Math.min(total, length + 9))];
    return { ...at(length), heading: (Math.atan2(front.x - back.x, back.y - front.y) * 180) / Math.PI };
  };
}

export const part = (path, from, to) => (k) => path(mix(from, to, k));

export const leg = (begin, end, path, pace = 'smooth') => ({ begin, end, path, pace: PACES[pace] });

// Returns where something is at `time`. It waits at the ends of its legs, and at `home` without any.
export function poseAt([x, y, heading], legs = [], time) {
  let pose = legs.length ? legs[0].path(0) : { x, y };
  let moving = false;
  for (const { begin, end, path, pace } of legs) {
    if (time < begin) break;
    pose = path(pace(clamp((time - begin) / (end - begin), 0, 1)));
    moving = time < end;
  }
  return { heading, ...pose, moving };
}
