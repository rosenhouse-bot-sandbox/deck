// The landscapes are SVG posters in a few flat inks, with faceted light and long shadows.
import { CAMERAS, WORLD, project } from '../../src/cameras.js';
import { SUN } from '../../src/inks.js';
import { ribbon } from '../../src/marks.js';
import { mix } from '../../src/motion.js';
import { ROAD_EDGES } from '../../src/road.js';
import { CREAM, INK, ROAD, YELLOW, fill, moved, svg } from '../../src/svg.js';

export { CREAM, INK, ROAD, YELLOW, fill, moved, svg };
export const GLASS = '#22304a';

// The shadow of a point falls this far for each unit of its height.
const SHADOW = { x: -SUN.x / SUN.y, y: -SUN.z / SUN.y };
const SHADOW_INK = 'opacity=".34"';

export function createRandom(seed) {
  let state = seed;
  const next = () => (state = (state * 48271 + 12345) % 2147483647) / 2147483647;
  for (let i = 0; i < 6; i++) next();
  return next;
}

// Returns twice the area. It is above zero if the corners go clockwise.
const area = (points) => points.reduce((sum, [x, y], i) => {
  const [nextX, nextY] = points[(i + 1) % points.length];
  return sum + x * nextY - nextX * y;
}, 0);

function hull(points) {
  const sorted = points.toSorted((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turns = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const kept = [];
    for (const point of list) {
      while (kept.length > 1 && turns(kept.at(-2), kept.at(-1), point) <= 0) kept.pop();
      kept.push(point);
    }
    return kept.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.toReversed())];
}

// Draws things that stand on the plan of `camera`. A thing is { shadow, art }.
export function createKit(camera) {
  const at = (x, y, z) => {
    const { x: across, y: down } = project(camera, x, y, z);
    return [across, down];
  };
  const place = ([x, y, z]) => at(x, y, z);
  const drop = ([x, y, z]) => at(x + SHADOW.x * z, y + SHADOW.y * z);

  // An edge bends where the road gets level or steep.
  const { level = [] } = CAMERAS[camera];
  const bends = (from, to) =>
    level
      .map((x) => (x - from[0]) / (to[0] - from[0]))
      .filter((k) => k > 0 && k < 1)
      .sort()
      .map((k) => from.map((value, i) => mix(value, to[i], k)));
  const bent = (points) => points.flatMap((from, i) => [from, ...bends(from, points[(i + 1) % points.length])]);
  const ground = (points, color, attributes) => fill(bent(points).map(place), color, attributes);
  const rect = (x0, y0, x1, y1, color) => ground([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], color);
  const line = (x0, y0, x1, y1, width, color) => ground(ribbon([[x0, y0], [x1, y1]], width), color);
  const cast = (points) => fill(points.map(drop), INK, SHADOW_INK);

  const dash = (x0, y0, x1, y1, width, on, off, color) => {
    const length = Math.hypot(x1 - x0, y1 - y0);
    const along = (d) => [x0 + ((x1 - x0) * d) / length, y0 + ((y1 - y0) * d) / length];
    let dashes = '';
    for (let d = 0; d < length; d += on + off) dashes += line(...along(d), ...along(Math.min(length, d + on)), width, color);
    return dashes;
  };

  // The details of a face are [left, top, right, bottom, color], from 0 to 1.
  const solid = (faces) => ({
    points: faces.flatMap(({ corners }) => corners),
    shadow: fill(hull(faces.flatMap(({ corners }) => corners.map(drop))), INK, SHADOW_INK),
    art: faces
      .filter(({ corners }) => area(corners.map(place)) > 0)
      .map(({ corners, color, details = [] }) => {
        const on = (across, down) => corners[0].map((v, i) => v + (corners[1][i] - v) * across + (corners.at(-1)[i] - v) * down);
        const depths = corners.map(([, y]) => y);
        const art = ground(corners, color) + details.map(([x0, y0, x1, y1, ink]) => ground([on(x0, y0), on(x1, y0), on(x1, y1), on(x0, y1)], ink)).join('');
        return { depth: Math.min(...depths) + Math.max(...depths), art };
      })
      .sort((a, b) => a.depth - b.depth)
      .map(({ art }) => art)
      .join(''),
  });

  // Colors are [shade, body, lit].
  const boxFaces = (x0, y0, x1, y1, height, [shade, body, lit], { front, left, right } = {}) => [
    { corners: [[x0, y1, height], [x1, y1, height], [x1, y1, 0], [x0, y1, 0]], color: body, details: front },
    { corners: [[x0, y0, height], [x1, y0, height], [x1, y1, height], [x0, y1, height]], color: lit },
    { corners: [[x1, y1, height], [x1, y0, height], [x1, y0, 0], [x1, y1, 0]], color: shade, details: right },
    { corners: [[x0, y0, height], [x0, y1, height], [x0, y1, 0], [x0, y0, 0]], color: lit, details: left },
  ];
  const block = (...details) => solid(boxFaces(...details));

  // The ridge of the roof goes from left to right.
  const cottage = (x0, y0, x1, y1, height, rise, walls, [, roof, litRoof], details) => {
    const middle = (y0 + y1) / 2;
    const over = 7;
    const [top, eaves] = [height + rise, height - 5];
    const body = solid([
      ...boxFaces(x0, y0, x1, y1, height, walls, details),
      { corners: [[x1, y1, height], [x1, middle, top - 3], [x1, y0, height]], color: walls[0] },
      { corners: [[x0, y0, height], [x0, middle, top - 3], [x0, y1, height]], color: walls[2] },
    ]);
    const cover = solid([
      { corners: [[x0 - over, middle, top], [x1 + over, middle, top], [x1 + over, y1 + over, eaves], [x0 - over, y1 + over, eaves]], color: roof },
      { corners: [[x1 + over, middle, top], [x0 - over, middle, top], [x0 - over, y0 - over, eaves], [x1 + over, y0 - over, eaves]], color: litRoof },
    ]);
    return { shadow: fill(hull([...body.points, ...cover.points].map(drop)), INK, SHADOW_INK), art: body.art + cover.art };
  };

  // The points of the shapes are [across, up] from (x, y). The first shape throws the shadow.
  const stand = (x, y, shapes, colors) => ({
    shadow: cast(shapes[0].map(([across, up]) => [x + across, y, up])),
    art: shapes.map((shape, i) => ground(shape.map(([across, up]) => [x + across, y, up]), colors[i])).join(''),
  });

  const fir = (x, y, height, colors = ['#1f4f55', '#17363f']) => {
    const random = createRandom((Math.floor(2931 + x * 13 + y * 7) % 90000) + 11);
    const tiers = 6;
    const [left, right] = [[], []];
    for (let i = 1; i <= tiers; i++) {
      const spread = height * 0.27 * (i / tiers) ** 0.9;
      const foot = height * (1 - (i / tiers) * 0.88);
      for (const [side, points] of [[-1, left], [1, right]]) {
        const tip = side * spread * (0.92 + random() * 0.2);
        points.push([tip, foot + random() * height * 0.02], [side * spread * 0.42, foot + height * 0.035]);
      }
    }
    const trunk = height * 0.022;
    const rightSide = [[trunk, 0], [trunk, height * 0.1], ...right.toReversed()];
    return stand(
      x,
      y,
      [
        [[0, height], ...left, [-trunk, height * 0.1], [-trunk, 0], ...rightSide],
        [[0, height], [height * 0.016, height * 0.55], [height * -0.027, height * 0.3], [0, 0], ...rightSide],
      ],
      colors,
    );
  };

  const bush = (x, y, radius, colors = ['#8da35c', '#56713f']) => {
    const edge = Array.from({ length: 15 }, (_, i) => {
      const angle = (Math.PI * i) / 14;
      return [-Math.cos(angle) * radius, Math.sin(angle) * radius * 0.86 * (1 + 0.1 * Math.sin(i * 2.4))];
    });
    return stand(x, y, [edge, [...edge.slice(6), [radius * 0.1, 0], [radius * 0.32, radius * 0.4]]], colors);
  };

  const post = (x, y, height, sign) => {
    const { x: across, y: down, scale } = project(camera, x, y);
    return {
      shadow: cast([[x - 2, y, 0], [x + 2, y, 0], [x + 2, y, height], [x - 2, y, height]]),
      art: `<g transform="translate(${across} ${down}) scale(${scale})"><rect x="-2.5" y="${-height}" width="5" height="${height}" fill="#5b4a4a"/><g transform="translate(0 ${-height})">${sign}</g></g>`,
    };
  };

  // Takes pairs of [y, thing].
  const put = (...things) => {
    const sorted = things.toSorted(([a], [b]) => a - b).map(([, thing]) => thing);
    return sorted.map(({ shadow }) => shadow).join('') + sorted.map(({ art }) => art).join('');
  };

  return { at, ground, rect, line, dash, cast, solid, block, cottage, stand, fir, bush, post, put };
}

// The road away from the viewer ends at `far`.
export function crossing({ rect, line }, { edge = CREAM, far }) {
  const [front, side, curb] = [760, 2600, 11];
  const { left, right, near, far: back } = ROAD_EDGES;
  const pair = (a, b, x0, y0, x1, y1) => line(x0 - a, y0 - b, x1 - a, y1 - b, 3.4, YELLOW) + line(x0 + a, y0 + b, x1 + a, y1 + b, 3.4, YELLOW);
  const bars = (bar) => Array.from({ length: 7 }, (_, i) => bar(i * 18)).join('');
  const roads =
    rect(left - curb, far, right + curb, front, edge) +
    rect(-side, back - curb, side, near + curb, edge) +
    rect(left, far, right, front, ROAD) +
    rect(-side, back, side, near, ROAD);
  const double = (...ends) => (ends[0] === ends[2] ? pair(4, 0, ...ends) : pair(0, 4, ...ends));
  const crosswalks =
    [300, 474].map((y) => bars((d) => rect(left + 9 + d, y, left + 19 + d, y + 26, CREAM))).join('') +
    [490, 664].map((x) => bars((d) => rect(x, back + 9 + d, x + 26, back + 19 + d, CREAM))).join('');
  return {
    roads,
    double,
    crosswalks,
    // Both roads go both ways, and stop at a light.
    streets:
      roads +
      double(590, 512, 590, 760) +
      double(590, 288, 590, far) +
      double(-1200, 400, 476, 400) +
      double(704, 400, 2200, 400) +
      crosswalks +
      rect(596, 508, 654, 518, CREAM) +
      rect(526, 282, 584, 291, CREAM) +
      rect(476, 406, 485, 464, CREAM) +
      rect(695, 336, 704, 394, CREAM),
  };
}

export const band = (y0, y1, color) => `<rect x="-10" y="${y0}" width="${WORLD.width + 20}" height="${y1 - y0 + 1}" fill="${color}"/>`;

// Fills the picture below `y` with ink that has a torn edge.
export function wash(y, color, roughness = 5, seed = 5) {
  const random = createRandom(seed);
  const { width, height } = WORLD;
  const edge = [];
  for (let x = -10; x <= width + 10; x += 34) edge.push([x, y + (random() - 0.5) * roughness]);
  return fill([[-10, height], [-10, y], ...edge, [width + 10, height]], color);
}

export function cloud(x, y, width, color, h = 10) {
  const w = width / 100;
  return fill(
    `M${x} ${y}h${width}q${-6 * w} ${-h} ${-20 * w} ${-h}q${-6 * w} ${-1.3 * h} ${-24 * w} ${-0.9 * h}q${-12 * w} ${-1.1 * h} ${-28 * w} ${0.2 * h}q${-20 * w} ${-0.1 * h} ${-28 * w} ${1.7 * h}Z`,
    color,
  );
}

export const gull = (x, y, scale) => moved(x, y, scale, fill('M-14 -4Q-7 -10 0 0Q7 -10 14 -4Q7 -6 0 3Q-7 -6 -14 -4Z', CREAM));
export const grass = (x, y, scale, color) =>
  moved(x, y, scale, fill('M0 0Q2 -26 -8 -44Q8 -30 8 -8Q12 -40 26 -56Q18 -30 17 -6Q26 -30 44 -38Q30 -20 27 0Z', color));

// Adds the specks and stains of ink on paper.
function press(width, height, seed) {
  const noise = (id, frequency, octaves, noiseSeed, colors) =>
    `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="${octaves}" seed="${noiseSeed}"/><feColorMatrix values="${colors}"/></filter>`;
  return (
    noise('specks', '.9', 2, seed, '0 0 0 0 .98 0 0 0 0 .94 0 0 0 0 .85 0 0 0 -7 3.05') +
    noise('stains', '.012 .02', 3, seed + 3, '0 0 0 0 .1 0 0 0 0 .1 0 0 0 0 .2 0 0 0 1.5 -.62') +
    `<rect width="${width}" height="${height}" filter="url(#stains)" opacity=".07"/><rect width="${width}" height="${height}" filter="url(#specks)" opacity=".1"/>`
  );
}

export const poster = (art, seed, { width, height } = WORLD) => svg(width, height, art + press(width, height, seed));
