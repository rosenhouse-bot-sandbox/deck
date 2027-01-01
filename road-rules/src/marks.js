import { project } from './cameras.js';
import { AMBER, CHAINED_TIRE, PALM, UNLIT, blinkArrow, parkedCar, unlitArrows } from './pictograms.js';
import { CREAM, INK, RED, ROAD } from './svg.js';

// Marks explain a picture before it moves. They lie on the road plan.
const SNOW = '#cfe0e6';

const between = ([x0, y0], [x1, y1]) => {
  const length = Math.hypot(x1 - x0, y1 - y0) || 1;
  return [(x1 - x0) / length, (y1 - y0) / length];
};

// Returns the outline of a line through `points`.
export function ribbon(points, width) {
  const [left, right] = [[], []];
  points.forEach(([x, y], i) => {
    const [dx, dy] = between(points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]);
    left.push([x - (dy * width) / 2, y + (dx * width) / 2]);
    right.unshift([x + (dy * width) / 2, y - (dx * width) / 2]);
  });
  return [...left, ...right];
}

export function marksFor(camera) {
  const shape = (points, color) => {
    const corners = points.map(([x, y]) => project(camera, x, y)).map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`);
    return `<path d="M${corners.join('L')}Z" fill="${color}"/>`;
  };
  const rectangle = (x0, y0, x1, y1, color, grow = 0) =>
    shape([[x0 - grow, y0 - grow], [x1 + grow, y0 - grow], [x1 + grow, y1 + grow], [x0 - grow, y1 + grow]], color);
  const badge = (x, y, radius, color, inner) =>
    `<g transform="translate(${x} ${y}) scale(${radius})"><circle r="1.22" fill="${INK}"/><circle r="1.1" fill="${CREAM}"/><circle r=".96" fill="${color}"/>${inner}</g>`;

  function arrow(points, { width = 17, length = 40, span = 27, color = CREAM, edge = 7 } = {}) {
    const [end, before] = [points.at(-1), points.at(-2)];
    const [dx, dy] = between(before, end);
    const [sx, sy] = between(points[0], points[1]);
    const head = ([x, y], tip, side) => [[x + dx * tip, y + dy * tip], [x - dy * side, y + dx * side], [x + dy * side, y - dx * side]];
    const outer = [[points[0][0] - sx * edge, points[0][1] - sy * edge], ...points.slice(1)];
    const back = [end[0] - dx * edge * 1.2, end[1] - dy * edge * 1.2];
    return (
      shape(ribbon(outer, width + 2 * edge), INK) +
      shape(head(back, length + edge * 3.4, span + edge * 1.9), INK) +
      shape(ribbon(points, width), color) +
      shape(head(end, length, span), color)
    );
  }

  const bend = (start, corner, end) =>
    Array.from({ length: 17 }, (_, i) => {
      const k = i / 16;
      return [0, 1].map((axis) => (1 - k) ** 2 * start[axis] + 2 * (1 - k) * k * corner[axis] + k * k * end[axis]);
    });

  const ring = (x, y, radius, width, color) => {
    const points = Array.from({ length: 49 }, (_, i) => [x + Math.cos((i / 24) * Math.PI) * radius, y + Math.sin((i / 24) * Math.PI) * radius]);
    return shape(ribbon(points, width), color);
  };

  return {
    arrow,
    bend,
    stopBar: (x0, y0, x1, y1) => rectangle(x0, y0, x1, y1, INK, 6) + rectangle(x0, y0, x1, y1, CREAM, 3) + rectangle(x0, y0, x1, y1, RED),
    // Badges stand at a place in the picture, not on the plan.
    hand: (x, y, radius) => badge(x, y, radius, RED, `<path transform="translate(-.98 -1) scale(.0495)" d="${PALM}" fill="${CREAM}"/>`),
    first: (x, y, radius = 21) => badge(x, y, radius, INK, `<path d="M-.33 -.29L.1 -.62H.29V.62H-.05V-.19L-.33 -.05Z" fill="${CREAM}"/>`),
    chains: (x, y, radius) => badge(x, y, radius, SNOW, `<g transform="scale(.0165)">${CHAINED_TIRE}</g>`),
    // Without a side, no lamp blinks.
    blinker: (x, y, radius, side) => badge(x, y, radius, side ? AMBER : UNLIT, `<g transform="scale(.0095)">${side ? blinkArrow(side) : unlitArrows}</g>`),
    wheels: (x, y, radius, steer) => badge(x, y, radius, ROAD, `<g transform="scale(.01)">${parkedCar(steer)}</g>`),
    // An arrow turns the driver's eyes to a car at (x, y).
    look: (points, x, y) => ring(x, y, 62, 17, INK) + ring(x, y, 62, 9, AMBER) + arrow(bend(...points), { width: 11, length: 26, span: 19, color: AMBER, edge: 5 }),
  };
}
