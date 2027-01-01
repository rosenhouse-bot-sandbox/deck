import { mix } from './motion.js';
import { CREAM, INK, ROAD, YELLOW, fill, moved, svg } from './svg.js';

// Places are [longitude, latitude], and go from 0 to 1 over the state in both directions.
const WEST = -124.6;
const NORTH = 46.3;
const place = ([longitude, latitude]) => [(longitude - WEST) / 8.15, (NORTH - latitude) / 4.35];
const BORDER = [
  [-123.95, 46.18], [-123.6, 46.26], [-123.36, 46.15], [-123.15, 46.18], [-122.9, 46.1], [-122.8, 45.88], [-122.76, 45.65], [-122.4, 45.57],
  [-122.1, 45.59], [-121.8, 45.7], [-121.4, 45.7], [-121.1, 45.62], [-120.8, 45.74], [-120.4, 45.7], [-119.9, 45.84], [-119.4, 45.93],
  [-119, 45.95], [-118.6, 46], [-116.92, 46], [-116.7, 45.8], [-116.47, 45.6], [-116.55, 45.4], [-116.85, 45.02], [-117.05, 44.75],
  [-117.23, 44.45], [-117.05, 44.25], [-116.92, 44.15], [-117.03, 43.85], [-117.03, 42], [-124.21, 42], [-124.38, 42.3], [-124.42, 42.7],
  [-124.56, 42.84], [-124.4, 43.1], [-124.2, 43.6], [-124.1, 44.2], [-124.06, 44.8], [-123.97, 45.3], [-123.93, 45.8],
];
// The points along the north come first in BORDER, and most of them are on the Columbia River.
const [RIVER_POINTS, NORTH_POINTS] = [17, 19];
const SHAPE = 1.35; // It is as many times wider than high.
const STOPS = {
  light: [-123.97, 45.88], // Cannon Beach
  walk: [-122.85, 45.14], // Woodburn
  bus: [-122.12, 45.58], // Multnomah Falls
  sign: [-121.7, 45.37], // Mount Hood
  train: [-117.3, 45.35], // Wallowa Mountains
  line: [-120.27, 44.66], // Painted Hills
  gravel: [-117.3, 43.3], // Leslie Gulch
  half: [-118.58, 42.64], // Steens Mountain
  circle: [-121.14, 44.37], // Smith Rock
  chains: [-121.77, 44.1], // Three Sisters
  corner: [-122.11, 42.94], // Crater Lake
  merge: [-122.87, 42.33], // Medford
  siren: [-123.35, 43.21], // Umpqua Valley
  street: [-123.09, 44.05], // Eugene
  oncoming: [-124.08, 44.68], // Yaquina Head
  hill: [-123.83, 46.19], // Astoria
  left: [-122.77, 45.59], // Portland
};
const LICENSE_WIDTH = 100;
// On an upright screen, the way back to the other games is above the state, and the green button is below it.
const [ABOVE, BELOW] = [76, 78];
const SMALLEST_STOP = 44;
const SMALLEST_LAND = 336;

// The Cascades divide the green west from the dry east.
const LANDS = [
  ['#4f8152', [[-124.8, 46.5], [-123.3, 46.5], [-123.2, 45.6], [-123.45, 44.8], [-123.4, 43.9], [-122.95, 43.75], [-122.6, 42.9], [-122.7, 41.8], [-124.9, 41.8]]],
  ['#a9b667', [[-123.3, 46.5], [-122.4, 46.5], [-122.45, 45.5], [-122.6, 44.8], [-122.7, 44.1], [-122.95, 43.75], [-123.4, 43.9], [-123.45, 44.8], [-123.2, 45.6]]],
  ['#2f6b57', [[-122.4, 46.5], [-121.45, 46.5], [-121.4, 45.4], [-121.45, 44.6], [-121.3, 43.9], [-121.55, 43.1], [-121.8, 42.5], [-121.7, 41.8], [-122.7, 41.8], [-122.6, 42.9], [-122.95, 43.75], [-122.7, 44.1], [-122.6, 44.8], [-122.45, 45.5]]],
  ['#d9a24e', [[-121.55, 43.1], [-120.3, 43.5], [-118.9, 43.4], [-117.8, 43.7], [-116.6, 43.5], [-116.6, 41.8], [-121.7, 41.8], [-121.8, 42.5]]],
  ['#8fa06a', [[-120.4, 44.55], [-119.6, 44.95], [-118.8, 45.3], [-118.2, 45.95], [-117.2, 46.2], [-116.3, 45.7], [-116.8, 44.6], [-117.8, 44.35], [-118.6, 44.05], [-119.7, 44.05]]],
];
const RIVERS = [
  [[-123.1, 43.95], [-123.15, 44.5], [-123.05, 45], [-122.95, 45.3], [-122.68, 45.5], [-122.77, 45.66]], // Willamette
  [[-121.65, 43.75], [-121.3, 44.1], [-121.25, 44.6], [-121.05, 45.1], [-120.92, 45.64]], // Deschutes
  [[-118.9, 44.42], [-119.6, 44.45], [-120.1, 44.75], [-120.35, 45.2], [-120.6, 45.72]], // John Day
];
// These are [longitude, latitude, width, height].
const LAKES = [[-122.11, 42.94, 15, 13], [-121.93, 42.42, 9, 22], [-118.85, 43.3, 32, 12], [-120.75, 42.83, 7, 14], [-120.2, 42.65, 7, 14]];
// These are [longitude, latitude, size].
const PEAKS = [
  [-121.7, 45.37, 0.62], [-121.8, 44.67, 0.52], [-121.77, 44.16, 0.44], [-121.72, 44.02, 0.48], [-122.15, 43.52, 0.34], [-122.07, 43.15, 0.34], [-122.31, 42.44, 0.46],
  [-117.6, 45.3, 0.42], [-117.28, 45.17, 0.5], [-116.98, 45.25, 0.36], [-118.12, 44.83, 0.42], [-118.72, 44.31, 0.44], [-118.58, 42.64, 0.48],
];
const HILLS = [[-123.55, 44.5, 0.3], [-123.4, 45.45, 0.26], [-122.72, 42.08, 0.36], [-124, 42.4, 0.34], [-123.7, 42.25, 0.3], [-119.74, 42.46, 0.34], [-119.4, 44.75, 0.34], [-118.3, 45.4, 0.34], [-117.2, 43.3, 0.3]];
const TREES = [[-123.75, 45.6], [-123.7, 45.05], [-123.85, 44.2], [-123.65, 43.7], [-123.95, 42.95], [-122.3, 44.85], [-122.35, 44.35], [-121.5, 43.45], [-119.1, 45.05], [-118, 45.05], [-119, 44.6]];

const tree = fill('M0 0L46 -16L36 -20L0 -5Z', INK, 'opacity=".3"') + fill('M0 -44L13 -20H7L18 2H-18L-7 -20H-13Z', '#2f6b66') + fill('M0 -44L13 -20H7L18 2H0Z', '#1d4a50');
const peak = fill('M-30 24L0 -30L30 24Z', '#5c5480') + fill('M-30 24L0 -30L-4 -6L4 6L-4 24Z', '#fdf6e4') + fill('M0 -30L12 -8L5 -10L2 0L-4 -6Z', '#c6cbdd');
const hill = fill('M-30 24Q-14 -12 0 -14Q14 -12 30 24Z', INK, 'opacity=".32"') + fill('M-30 24Q-14 -12 0 -14Q-6 4 -4 24Z', CREAM, 'opacity=".22"');
const boat = fill('M-16 4H18L12 14H-11Z', '#a8402f') + fill('M0 2V-26L17 0Z', CREAM) + fill('M-3 2V-20L-14 0Z', YELLOW);

// Moves places apart until they are `gap` from each other. None goes north of `shore`, and the one at `pinned` stays where it is.
function spread(places, { gap, shore, pinned }) {
  const spots = places.map((spot) => [...spot]);
  for (let round = 0; round < 300; round++) {
    spots.forEach((a, i) => {
      for (const b of spots.slice(0, i)) {
        const [dx, dy] = [a[0] - b[0], a[1] - b[1]];
        const distance = Math.hypot(dx, dy) || 1;
        if (distance >= gap) continue;
        const push = (gap - distance) / distance;
        const [pushA, pushB] = [spots[pinned] === a ? 0 : push / 2, spots[pinned] === b ? 0 : push / 2];
        [a[0], a[1], b[0], b[1]] = [a[0] + dx * pushA, a[1] + dy * pushA, b[0] - dx * pushB, b[1] - dy * pushB];
      }
      a[1] = Math.max(a[1], shore(a[0]));
    });
  }
  return spots;
}

// Returns how far north the state goes at `x`.
function shoreAt(river, x) {
  const next = river.findIndex(([right]) => right > x);
  if (next <= 0) return river.at(next)[1];
  const [[x0, y0], [x1, y1]] = [river[next - 1], river[next]];
  return mix(y0, y1, (x - x0) / (x1 - x0));
}

// The state keeps its shape on every screen. Where it would be too small for fingers, it is larger than the screen, and the map scrolls.
// The green button and the license lie over the map, which leaves room for them.
export function mapLayout({ width, height }) {
  const upright = height > width;
  const room = upright ? { x: 0.08 * width, y: Math.max(ABOVE, 0.1 * height), width: 0.84 * width, height: 0.7 * height } : { x: 0.08 * width, y: 0.1 * height, width: 0.74 * width, height: 0.83 * height };
  const land = { height: Math.max(SMALLEST_LAND, Math.min(room.height, room.width / SHAPE)) };
  land.width = land.height * SHAPE;
  const [spareWidth, spareHeight] = [room.width - land.width, room.height - land.height];
  land.x = room.x + Math.max(0, spareWidth / 2);
  land.y = room.y + Math.max(0, spareHeight / 2);
  const at = ([u, v]) => [land.x + u * land.width, land.y + v * land.height];
  const unit = land.height / 366;
  const stop = Math.max(SMALLEST_STOP, 50 * unit);
  const river = BORDER.slice(0, NORTH_POINTS).map((spot) => at(place(spot)));
  const spots = spread(Object.values(STOPS).map((spot) => at(place(spot))), { gap: stop * 1.12, shore: (x) => shoreAt(river, x), pinned: Object.keys(STOPS).indexOf('left') });
  const right = Math.min(width, land.x + land.width);
  return {
    land,
    at,
    size: { width: width - Math.min(0, spareWidth), height: Math.max(height, land.y + land.height + (upright ? BELOW : 0.07 * height)) },
    stops: Object.fromEntries(Object.keys(STOPS).map((id, i) => [id, spots[i]])),
    stop,
    unit,
    license: upright ? { x: width * 0.17, y: height * 0.91, width: Math.min(LICENSE_WIDTH * unit, width * 0.25) } : { x: (width + right) / 2, y: height * 0.24, width: Math.min(LICENSE_WIDTH * unit, (width - right) * 0.86) },
    prize: upright ? { x: width / 2, y: height * 0.42, width: width * 0.86 } : { x: width * 0.42, y: height / 2, width: Math.min(width * 0.62, height * 1.2) },
  };
}

// Goes through all stops until the one with the index `last`.
export function road(stops, last = stops.length - 1) {
  const [first, second] = stops;
  const before = [first[0] - (second[0] - first[0]) * 0.3, first[1] + Math.abs(second[0] - first[0]) * 0.25];
  const all = [before, ...stops, stops.at(-1)];
  const curves = stops.slice(0, last).map((_, i) => {
    const [p0, p1, p2, p3] = all.slice(i, i + 4);
    const pull = (from, a, b, direction) => from.map((v, axis) => v + (b[axis] - a[axis]) * 0.19 * direction).join(' ');
    return `C${pull(p1, p0, p2, 1)} ${pull(p2, p1, p3, -1)} ${p2.join(' ')}`;
  });
  return `M${first.join(' ')}${curves.join('')}`;
}

export function drawLand({ size: { width, height }, land, at, stops, unit }) {
  const on = (spot) => at(place(spot));
  const outline = BORDER.map(on);
  const waves = Array.from({ length: 44 }, (_, i) => {
    const across = (i * 0.618) % 1;
    return fill(`M${across * width * 1.05 - 20} ${((i + 0.5) * height) / 44}h${(18 + ((i * 37) % 50)) * unit}l-8 3h${(-2 - ((i * 37) % 50)) * unit}Z`, i % 4 ? '#4b9399' : '#e9b26e', 'opacity=".7"');
  });
  const route = road(Object.values(stops));
  const lines = [[INK, 25, `opacity=".28" transform="translate(${5 * unit} ${4 * unit})"`], [CREAM, 24], [ROAD, 18]];
  const line = (color, size, attributes = '') => `<path d="${route}" fill="none" stroke="${color}" stroke-width="${size * unit}" stroke-linejoin="round" ${attributes}/>`;
  const [right, bottom] = [width + 20, height + 20];
  const coast = land.x + 0.05 * land.width;
  const river = (points) => `<polyline points="${points.map(on).join(' ')}" fill="none" stroke="#3f7f92" stroke-width="${4 * unit}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const lake = ([longitude, latitude, across, along]) => {
    const [x, y] = on([longitude, latitude]);
    return `<ellipse cx="${x}" cy="${y}" rx="${(across * unit) / 2}" ry="${(along * unit) / 2}" fill="#2d6ba8"/>`;
  };
  const [oceanX, oceanY] = [land.x * 0.55, at([0, 0.6])[1]];
  return svg(
    width,
    height,
    fill(`M0 0H${width}V${height}H0Z`, '#1f5b6b') +
      waves.join('') +
      fill([[coast, -20], [right, -20], [right, at([0, 0.09])[1]], [coast, at([0, 0.09])[1]]], '#8db9a8') +
      fill([[land.x + land.width * 0.9, at([0, 0.08])[1]], [right, at([0, 0.08])[1]], [right, bottom], [coast, bottom], [coast, at([0, 0.99])[1]], [land.x + land.width * 0.9, at([0, 0.99])[1]]], '#c9b18a') +
      `<polyline points="${outline.slice(0, RIVER_POINTS).join(' ')}" fill="none" stroke="#1f5b6b" stroke-width="${17 * unit}" stroke-linejoin="round"/>` +
      fill(outline, INK, `opacity=".4" transform="translate(${7 * unit} ${8 * unit})"`) +
      fill(outline, CREAM, `stroke="${CREAM}" stroke-width="${9 * unit}" stroke-linejoin="round"`) +
      `<clipPath id="state">${fill(outline, CREAM)}</clipPath><g clip-path="url(#state)">` +
      fill([[-125, 47], [-116, 47], [-116, 41], [-125, 41]].map(on), '#e7b765') +
      LANDS.map(([color, corners]) => fill(corners.map(on), color)).join('') +
      RIVERS.map(river).join('') +
      LAKES.map(lake).join('') +
      '</g>' +
      HILLS.map(([longitude, latitude, size]) => moved(...on([longitude, latitude]), size * unit, hill)).join('') +
      PEAKS.map(([longitude, latitude, size]) => moved(...on([longitude, latitude]), size * unit, peak)).join('') +
      lines.map((each) => line(...each)).join('') +
      line(YELLOW, 2.6, `stroke-dasharray="${10 * unit} ${8 * unit}"`) +
      TREES.map((spot) => moved(...on(spot), 0.42 * unit, tree)).join('') +
      `<text transform="translate(${oceanX} ${oceanY}) rotate(-90)" text-anchor="middle" font-size="${11 * unit}" font-weight="800" letter-spacing="${3 * unit}" fill="${CREAM}" opacity=".75">PACIFIC OCEAN</text>` +
      moved(land.x * 0.5, at([0, 0.93])[1], unit, boat),
  );
}
