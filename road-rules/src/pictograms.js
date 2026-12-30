import { CREAM, GREEN, INK } from './svg.js';

// Small pictures for the card at the end of a scene, as HTML.
const RED = '#c12a2a';
const LIGHTS = { red: '#ff4b33', green: '#3fd98a' };

const svg = (size, inner, className = '') => `<svg class="${className}" viewBox="0 0 ${size} ${size}" aria-hidden="true">${inner}</svg>`;

export const PALM =
  'M13.5 22V13a1.9 1.9 0 0 1 3.8 0V10.5a1.9 1.9 0 0 1 3.8 0V12a1.9 1.9 0 0 1 3.8 0V14.5a1.8 1.8 0 0 1 3.6 0V24c0 5-3 7.5-7.5 7.5c-4 0-5.8-2-7.5-5L10.8 22.5a1.8 1.8 0 0 1 2.7-1.6Z';

export const equals = '<b>=</b>';
export const space = '<i></i>';
export const one = '<span class="one">1</span>';
export const thing = (name) => `<img src="./things/${name}.webp" alt="">`;
export const light = (color) => svg(34, `<rect width="34" height="34" rx="5" fill="${INK}"/><circle cx="17" cy="17" r="11.5" fill="${LIGHTS[color]}"/>`);
export const hand = svg(40, `<circle cx="20" cy="20" r="20" fill="${RED}"/><path d="${PALM}" fill="#fff"/>`);
const goArrow = (className) => svg(40, `<circle cx="20" cy="20" r="20" fill="${GREEN}"/><path d="M16 31V20H9L20 8L31 20H24V31Z" fill="#fff"/>`, className);
export const go = goArrow();
export const goLeft = goArrow('left');
export const noPassing = svg(
  40,
  `<circle cx="20" cy="20" r="17.5" fill="${CREAM}" stroke="${RED}" stroke-width="5"/><path d="M25 31V24C25 18 15 20 15 13" fill="none" stroke="${INK}" stroke-width="4"/><path d="M15 6.5l-5.500 7.500h11z" fill="${INK}"/><path d="M8 8L32 32" stroke="${RED}" stroke-width="4.500"/>`,
);
