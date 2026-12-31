import { CREAM, GREEN, INK, RED, ROAD } from './svg.js';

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
export const noPassing = svg(
  40,
  `<circle cx="20" cy="20" r="17.5" fill="${CREAM}" stroke="${RED}" stroke-width="5"/><path d="M25 31V24C25 18 15 20 15 13" fill="none" stroke="${INK}" stroke-width="4"/><path d="M15 6.5l-5.5 7.500h11z" fill="${INK}"/><path d="M8 8L32 32" stroke="${RED}" stroke-width="4.5"/>`,
);
