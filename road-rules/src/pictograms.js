import { CREAM, GREEN, INK, RED, ROAD } from './svg.js';

export const AMBER = '#ffc23a';
const LIGHTS = { red: '#ff4b33', green: '#3fd98a' };

const svg = (size, inner, className = '') => `<svg class="${className}" viewBox="0 0 ${size} ${size}" aria-hidden="true">${inner}</svg>`;

export const PALM =
  'M13.5 22V13a1.9 1.9 0 0 1 3.8 0V10.5a1.9 1.9 0 0 1 3.8 0V12a1.9 1.9 0 0 1 3.8 0V14.5a1.8 1.8 0 0 1 3.6 0V24c0 5-3 7.5-7.5 7.5c-4 0-5.8-2-7.5-5L10.8 22.5a1.8 1.8 0 0 1 2.7-1.6Z';

// A tire of radius 46 around (0, 0), with a chain over it.
const around = (count, draw) => Array.from({ length: count }, (_, i) => `<g transform="rotate(${(360 / count) * i})">${draw}</g>`).join('');
export const CHAINED_TIRE =
  `<circle r="46" fill="${INK}"/><circle r="25" fill="${CREAM}"/><circle r="15" fill="#a8402f"/><circle r="33" fill="none" stroke="#f2b12e" stroke-width="5" stroke-dasharray="9 4.8"/>` +
  around(10, '<path d="M0 -32V-52" stroke="#f2b12e" stroke-width="7" stroke-linecap="round"/>');

export const equals = '<b>=</b>';
export const space = '<i></i>';
export const thing = (name) => `<img src="./things/${name}.webp" alt="">`;
export const first = (name) => `<span class="first">${thing(name)}<b>1</b></span>`;
export const light = (color) => svg(34, `<rect width="34" height="34" rx="5" fill="${INK}"/><circle cx="17" cy="17" r="11.5" fill="${LIGHTS[color]}"/>`);
export const hand = svg(40, `<circle cx="20" cy="20" r="20" fill="${RED}"/><path d="${PALM}" fill="#fff"/>`);
const goArrow = (className) => svg(40, `<circle cx="20" cy="20" r="20" fill="${GREEN}"/><path d="M16 31V20H9L20 8L31 20H24V31Z" fill="#fff"/>`, className);
export const go = goArrow();
export const goLeft = goArrow('left');
// From above: out of the lane, and to the right edge of the road.
export const pullOver = svg(
  40,
  `<rect width="40" height="40" rx="6" fill="${ROAD}"/><path d="M34 0H40V40H34Z" fill="#c79a5b"/><path d="M9 3V37" stroke="${CREAM}" stroke-width="3" stroke-dasharray="7 6"/><path d="M18 38C18 26 29 28 29 17" fill="none" stroke="#fff" stroke-width="5"/><path d="M20.5 18L29 5L37.5 18Z" fill="#fff"/>`,
);
const PASSING = `<path d="M25 31V24C25 18 15 20 15 13" fill="none" stroke="${INK}" stroke-width="4"/><path d="M15 6.5l-5.5 7.5h11z" fill="${INK}"/>`;
const disc = (ring, art) => svg(40, `<circle cx="20" cy="20" r="17.5" fill="${CREAM}" stroke="${ring}" stroke-width="5"/>${art}`);
export const passing = disc(GREEN, PASSING);
export const noPassing = disc(RED, `${PASSING}<path d="M8 8L32 32" stroke="${RED}" stroke-width="4.5"/>`);
export const keepRight = svg(40, `<rect width="40" height="40" rx="6" fill="#6f9a6a"/><path d="M4 0H36V40H4Z" fill="#c9a877"/><path d="M28 37V19" stroke="${INK}" stroke-width="5.5"/><path d="M19.5 20L28 5L36.5 20Z" fill="${INK}"/>`);
// A ramp comes from the right.
export const merging = svg(
  40,
  `<rect width="40" height="40" rx="6" fill="${ROAD}"/><path d="M13 3V37" stroke="${CREAM}" stroke-width="3" stroke-dasharray="7 6"/><path d="M33 38C33 26 23 28 23 17" fill="none" stroke="#fff" stroke-width="5"/><path d="M14.5 18L23 5L31.5 18Z" fill="#fff"/>`,
);

// These fill a circle of radius 100.
const TURN_ARROW = '<path d="M-68 0L-6 -58V-24H62V24H-6V58Z"/>';
const facing = (side) => `scale(${side === 'left' ? 1 : -1} 1)`;
export const blinkArrow = (side) => `<g transform="${facing(side)}" fill="${INK}">${TURN_ARROW}</g>`;
export const UNLIT = '#56607c';
export const unlitArrows = ['left', 'right'].map((side) => `<g transform="${facing(side)} translate(-42) scale(.56)" fill="#8b95ad">${TURN_ARROW}</g>`).join('');
// `steer` turns the wheels to the right. The curb is on the right side.
export const parkedCar = (steer) =>
  `<path d="M-72 63A96 96 0 0 0 72 63Z" fill="#d8cdb8"/><path d="M-80 53H80L72 63H-72Z" fill="${CREAM}"/>` +
  [-46, 32].map((y) => `<rect x="-27" y="-12" width="54" height="24" rx="7" fill="${INK}" stroke="${AMBER}" stroke-width="6" transform="translate(22 ${y}) rotate(${steer})"/>`).join('') +
  `<path d="M-86 -41H30Q62 -36 62 -7Q62 22 30 27H-86Q-96 0 -86 -41Z" fill="#cf3a2b"/><path d="M-60 -30H-20Q-6 -7 -20 16H-60Z" fill="#22304a"/><path d="M-87 -30H-48V16H-87Q-93 -7 -87 -30Z" fill="#e2573f"/>`;
const badge = (inner, color) => svg(40, `<g transform="translate(20 20) scale(.2)"><circle r="100" fill="${color}"/>${inner}</g>`);
export const blinker = (side) => badge(blinkArrow(side), AMBER);
export const wheels = (steer) => badge(parkedCar(steer), ROAD);
export const uphill = `<span class="uphill">${thing('car-side')}</span>`;
