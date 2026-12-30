import { clamp, mix, smooth } from './motion.js';
import { CREAM, INK, ROAD, YELLOW, fill, moved, svg } from './svg.js';

const DRIVE_TIME = 1500;

// The outline of the state, and the places on it, go from 0 to 1 in both directions.
const LONGITUDE = [-124.6, 8.15];
const LATITUDE = [46.3, -4.35];
const BORDER = [
  [-123.95, 46.18], [-123.6, 46.26], [-123.36, 46.15], [-123.15, 46.18], [-122.9, 46.1], [-122.8, 45.88], [-122.76, 45.65], [-122.4, 45.57],
  [-122.1, 45.59], [-121.8, 45.7], [-121.4, 45.7], [-121.1, 45.62], [-120.8, 45.74], [-120.4, 45.7], [-119.9, 45.84], [-119.4, 45.93],
  [-119, 45.95], [-118.6, 46], [-116.92, 46], [-116.7, 45.8], [-116.47, 45.6], [-116.55, 45.4], [-116.85, 45.02], [-117.05, 44.75],
  [-117.23, 44.45], [-117.05, 44.25], [-116.92, 44.15], [-117.03, 43.85], [-117.03, 42], [-124.21, 42], [-124.38, 42.3], [-124.42, 42.7],
  [-124.56, 42.84], [-124.4, 43.1], [-124.2, 43.6], [-124.1, 44.2], [-124.06, 44.8], [-123.97, 45.3], [-123.93, 45.8],
].map(([longitude, latitude]) => [(longitude - LONGITUDE[0]) / LONGITUDE[1], (latitude - LATITUDE[0]) / LATITUDE[1]]);
const RIVER = 19; // The points of the border along the river in the north.
const STOPS = { light: [0.1, 0.14], bus: [0.51, 0.1], sign: [0.77, 0.3], line: [0.83, 0.54], corner: [0.53, 0.81], left: [0.345, 0.36] };
const LICENSE = [0.235, 0.57];
const TREES = [[0.6, 0.27], [0.63, 0.5], [0.67, 0.42], [0.25, 0.8], [0.31, 0.86], [0.86, 0.71], [0.76, 0.75]];
const PEAKS = [[0.9, 0.14, 0.5], [0.95, 0.19, 0.38]];

const star = (radius, color) =>
  fill(Array.from({ length: 10 }, (_, i) => [Math.sin((i * Math.PI) / 5) * radius * (i % 2 ? 0.45 : 1), -Math.cos((i * Math.PI) / 5) * radius * (i % 2 ? 0.45 : 1)]), color);
const tree = fill('M0 0L46 -16L36 -20L0 -5Z', INK, 'opacity=".3"') + fill('M0 -44L13 -20H7L18 2H-18L-7 -20H-13Z', '#2f6b66') + fill('M0 -44L13 -20H7L18 2H0Z', '#1d4a50');
const peak = fill('M-30 24L0 -30L30 24Z', '#5c5480') + fill('M-30 24L0 -30L-4 -6L4 6L-4 24Z', '#fdf6e4') + fill('M0 -30L12 -8L5 -10L2 0L-4 -6Z', '#c6cbdd');
const boat = fill('M-16 4H18L12 14H-11Z', '#a8402f') + fill('M0 2V-26L17 0Z', CREAM) + fill('M-3 2V-20L-14 0Z', YELLOW);

// Where the state is in a frame of this size. The green button has the rest.
export function mapLayout({ width, height }) {
  const upright = height > width;
  const [x, y] = upright ? [0.08 * width, 0.115 * height] : [0.08 * width, 0.07 * height];
  const land = { x, y, height: height * (upright ? 0.7 : 0.86) };
  land.width = Math.min(width * (upright ? 0.86 : 0.74), land.height * 1.75);
  const at = ([u, v]) => [land.x + u * land.width, land.y + v * land.height];
  const stops = Object.fromEntries(Object.entries(STOPS).map(([id, place]) => [id, at(place)]));
  const places = Object.values(stops);
  const gaps = places.flatMap(([ax, ay], i) => places.slice(i + 1).map(([bx, by]) => Math.hypot(ax - bx, ay - by)));
  return { land, at, stops, stop: Math.min(...gaps) * 0.84, unit: Math.sqrt(land.width * land.height) / 425 };
}

// The road to the stop with this index, through all stops before it.
function road(stops, last = stops.length - 1) {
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

function drawMap({ width, height }, { land, at, stops, unit }) {
  const outline = BORDER.map(at);
  const box = (u0, v0, u1, v1, color) => fill([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(at), color);
  // A strip of land from the north to the south, with a wavy edge.
  const strip = (from, to, color) => {
    const wave = (u) => Array.from({ length: 13 }, (_, i) => at([u + Math.sin(i * 1.05 + u * 20) * 0.022, i / 12]));
    return fill([...wave(from), ...wave(to).reverse()], color);
  };
  const waves = Array.from({ length: 44 }, (_, i) => {
    const across = (i * 0.618) % 1;
    return fill(`M${across * width * 1.05 - 20} ${((i + 0.5) * height) / 44}h${(18 + ((i * 37) % 50)) * unit}l-8 3h${(-2 - ((i * 37) % 50)) * unit}Z`, i % 4 ? '#4b9399' : '#e9b26e', 'opacity=".7"');
  });
  const route = road(Object.values(stops));
  const lines = [[INK, 25, `opacity=".28" transform="translate(${5 * unit} ${4 * unit})"`], [CREAM, 24], [ROAD, 18]];
  const line = (color, size, attributes = '') => `<path d="${route}" fill="none" stroke="${color}" stroke-width="${size * unit}" stroke-linejoin="round" ${attributes}/>`;
  const [right, bottom] = [width + 20, height + 20];
  const coast = land.x + 0.05 * land.width;
  return svg(
    width,
    height,
    fill(`M0 0H${width}V${height}H0Z`, '#1f5b6b') +
      waves.join('') +
      fill([[coast, -20], [right, -20], [right, at([0, 0.09])[1]], [coast, at([0, 0.09])[1]]], '#8db9a8') +
      fill([[land.x + land.width * 0.9, at([0, 0.08])[1]], [right, at([0, 0.08])[1]], [right, bottom], [coast, bottom], [coast, at([0, 0.99])[1]], [land.x + land.width * 0.9, at([0, 0.99])[1]]], '#c9b18a') +
      `<polyline points="${outline.slice(0, RIVER).join(' ')}" fill="none" stroke="#1f5b6b" stroke-width="${17 * unit}" stroke-linejoin="round"/>` +
      fill(outline, INK, `opacity=".4" transform="translate(${7 * unit} ${8 * unit})"`) +
      fill(outline, CREAM, `stroke="${CREAM}" stroke-width="${9 * unit}" stroke-linejoin="round"`) +
      `<clipPath id="state">${fill(outline, CREAM)}</clipPath><g clip-path="url(#state)">` +
      box(0, 0, 1, 1, '#e7b765') +
      strip(-0.1, 0.18, '#5c8b55') +
      strip(0.18, 0.4, '#a9b667') +
      strip(0.4, 0.51, '#2f6b57') +
      fill(`M${at([0.58, 0.46]).join(' ')}Q${at([0.8, 0.36]).join(' ')} ${at([1.05, 0.44]).join(' ')}V${at([0, 0.62])[1]}Q${at([0.8, 0.54]).join(' ')} ${at([0.6, 0.62]).join(' ')}Z`, '#d9a24e') +
      fill(`M${at([0.62, 1.05]).join(' ')}Q${at([0.75, 0.85]).join(' ')} ${at([1.05, 0.9]).join(' ')}V${at([0, 1.05])[1]}Z`, '#d9a24e') +
      fill(`M${at([0.72, 0]).join(' ')}H${at([1.05, 0])[0]}V${at([0, 0.22])[1]}Q${at([0.8, 0.28]).join(' ')} ${at([0.72, 0]).join(' ')}Z`, '#8fa06a') +
      '</g>' +
      PEAKS.map(([u, v, scale]) => moved(...at([u, v]), scale * unit, peak)).join('') +
      lines.map((each) => line(...each)).join('') +
      line(YELLOW, 2.6, `stroke-dasharray="${10 * unit} ${8 * unit}"`) +
      TREES.map((place) => moved(...at(place), 0.5 * unit, tree)).join('') +
      moved(land.x * 0.5, at([0, 0.87])[1], unit, boat),
  );
}

// A driver's license with a star for every finished stop.
function license(stars, finished) {
  const slots = Array.from({ length: stars }, (_, i) => moved(47 + (i % 3) * 16, 31 + Math.floor(i / 3) * 17, 1, star(7.4, i < finished ? YELLOW : '#d9c7a5')));
  return (
    fill('M0 0H100V66H0Z', CREAM) +
    fill('M0 0H100V16H0Z', '#1f5b6b') +
    `<text x="50" y="12.500" text-anchor="middle" font-size="11.500" font-weight="800" letter-spacing="1.500" fill="${CREAM}">OREGON</text>` +
    fill('M8 22H37V58H8Z', '#8db9a8') +
    '<circle cx="22.500" cy="35" r="7.500" fill="#b4713f"/>' +
    fill('M10 58Q10 44 22.500 44T35 58Z', '#cf3a2b') +
    slots.join('')
  );
}

// The map of the trip, in `section`.
export function createMap(section, { scenes, progress, calm }) {
  const frame = section.querySelector('.land');
  let layout;
  let route;
  let car;
  let at = null;
  let lengths;
  let drive;

  const medal = (scene) => `<img src="./things/stop-${scene.picture}.webp" alt="" draggable="false">`;
  const stopLink = (scene) => {
    const [x, y] = layout.stops[scene.id];
    const done = progress.has(scene.id);
    const badge = `<svg class="badge" viewBox="-16 -16 32 32" aria-hidden="true">${star(11, '#fff')}</svg>`;
    return `<li style="translate: ${x}px ${y}px"><a href="#${scene.id}" data-id="${scene.id}" aria-label="${scene.name}${done ? ', finished' : ''}">${medal(scene)}${done ? badge : ''}</a></li>`;
  };

  // The car waits on the road beside its stop.
  const parked = (id) => {
    const i = scenes.findIndex((scene) => scene.id === id);
    return lengths[i] + layout.stop * (i ? -0.72 : 0.72);
  };
  function placeCar(length, direction = 0) {
    const { x, y } = route.getPointAtLength(length);
    const ahead = route.getPointAtLength(length + 2 * (direction || 1));
    car.style.translate = `${x}px ${y}px`;
    car.style.scale = ahead.x < x ? '-1 1' : '1 1';
  }

  function draw() {
    const size = { width: frame.clientWidth, height: frame.clientHeight };
    if (!at || !size.width) return;
    layout = mapLayout(size);
    const next = scenes.find(({ id }) => id === at);
    const [x, y] = layout.at(LICENSE);
    const finished = scenes.filter(({ id }) => progress.has(id)).length;
    frame.style.setProperty('--stop', `${layout.stop}px`);
    frame.style.setProperty('--unit', `${layout.unit}px`);
    frame.innerHTML = `${drawMap(size, layout)}
      <svg class="license" style="translate: ${x}px ${y}px" viewBox="0 0 100 66" role="img" aria-label="${finished} of ${scenes.length} stops finished">${license(scenes.length, finished)}</svg>
      <img class="car" src="./things/car-side.webp" alt="">
      <ul>${scenes.map(stopLink).join('')}</ul>
      <a class="go" href="#${at}" aria-label="Next: ${next.name}">${medal(next)}<svg viewBox="0 0 34 34" aria-hidden="true"><path d="M4 13h13V5l14 12-14 12v-8H4z" /></svg></a>`;
    section.classList.toggle('complete', progress.complete);
    frame.querySelector(`[data-id=${at}]`).classList.add('next');
    car = frame.querySelector('.car');
    const places = Object.values(layout.stops);
    const path = (last) => {
      const element = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      element.setAttribute('d', road(places, last));
      return element;
    };
    route = path(places.length - 1);
    lengths = places.map((_, i) => (i ? path(i).getTotalLength() : 0));
    placeCar(parked(at));
  }

  return {
    // Shows the map with the car at a stop.
    show(id) {
      at = id;
      draw();
    },
    resize: draw,
    // Drives the car to a stop, and then calls `onArrive`.
    driveTo(id, onArrive) {
      const from = parked(at);
      this.show(id);
      const to = parked(id);
      if (calm()) return onArrive();
      const begin = performance.now();
      const step = (now) => {
        const passed = clamp((now - begin) / DRIVE_TIME, 0, 1);
        placeCar(mix(from, to, smooth(passed)), Math.sign(to - from));
        if (passed < 1) drive = requestAnimationFrame(step);
        else onArrive();
      };
      step(begin);
    },
    stop: () => cancelAnimationFrame(drive),
  };
}
