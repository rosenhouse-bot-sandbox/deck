// The signs are around (0, 0), and about 100 units high.
import { CHAINED_TIRE } from '../../src/pictograms.js';
import { CREAM, fill, moved } from './kit.js';

const BLACK = '#1c1a17';
const YELLOW = '#f7c51e';
const RED = '#b3202c';

const letters = (text, size, x, y, color) => `<text font-family="Overpass" font-weight="800" text-anchor="middle" font-size="${size}" x="${x}" y="${y}" fill="${color}">${text}</text>`;
const octagon = (radius) => Array.from({ length: 8 }, (_, i) => (Math.PI * (2 * i + 1)) / 8).map((angle) => [radius * Math.cos(angle), radius * Math.sin(angle)]);
const diamond = (inner) =>
  `<g transform="rotate(45)"><rect x="-38" y="-38" width="76" height="76" rx="6" fill="${YELLOW}"/><rect x="-35" y="-35" width="70" height="70" rx="4.5" fill="none" stroke="${BLACK}" stroke-width="2.4"/></g>${inner}`;

const LEAPING_DEER =
  'M-27 3 C-22 -4 -14 -7 -4 -7 C3 -7 8 -10 12 -15 L15 -21 C13 -24 11 -27 11 -32 L13 -32 C13 -29 14.5 -27 16 -25.5 C15.5 -29 16 -32 17.5 -35 L19.5 -34.5 C18.5 -31 18.7 -28 19.5 -25 C21 -26.5 22 -28.5 22 -31 L24 -31 C24.3 -27 23 -24 21.5 -22.2 C25 -21 28 -18.5 30.5 -16 C30.5 -14 29 -13 27 -13.2 C24.5 -13.4 22.5 -13 21 -11 C19 -6 17.5 -2 16 2 C20 4 25 5 30 3.5 L31 6 C25 9 18 9 12.5 7 C16 10 21 12.5 26 13 L25.6 15.6 C18 15.5 11 12 6 7.5 C0 8 -7 7 -12 8 C-17 11 -22 16 -27.5 22 L-34 27 L-35.5 25 L-30.5 20 C-27 15 -24 10.5 -21.5 6.8 C-25 10 -30 14.5 -36 17 L-37.2 14.8 C-32 11.5 -28 8 -25.8 4.4 C-27.5 5.4 -29.5 5.4 -30.5 4.4 C-30 3 -28.5 2.6 -27 3 Z';

export const stop = fill(octagon(54), '#fff') + fill(octagon(50), RED) + letters('STOP', 33, 0, 12, '#fff');
export const deer = diamond(moved(2, 5, 0.9, fill(LEAPING_DEER, BLACK)));
export const winding = diamond(
  `<path d="M-8 36 C-8 22 12 22 12 9 C12 -4 -10 -4 -10 -17 V-22" fill="none" stroke="${BLACK}" stroke-width="8.5"/>` + fill('M-10 -40 L2 -21 H-22 Z', BLACK),
);
export const train =
  `<circle r="50" fill="${YELLOW}"/><circle r="47" fill="none" stroke="${BLACK}" stroke-width="2.4"/><path d="M-33 -33 L33 33 M33 -33 L-33 33" stroke="${BLACK}" stroke-width="10"/>` +
  letters('R', 30, -29, 11, BLACK) +
  letters('R', 30, 29, 11, BLACK);
export const oneWay =
  `<rect x="-60" y="-20" width="120" height="40" rx="4" fill="#fff"/><rect x="-58" y="-18" width="116" height="36" rx="3" fill="${BLACK}"/>` +
  fill('M-54 0 L-32 -14 V-9.5 H52 V9.5 H-32 V14 Z', '#fff') +
  letters('ONE WAY', 14, 8, 5.2, BLACK);

const WALKER =
  '<circle cx="3" cy="-27" r="5.4"/><path d="M3 -20C8 -20 10 -17 10 -13L11 -5L19 0L17 4L7 0L5 -6L4 4L11 14L14 28H8L5 17L-3 8L-7 18L-16 28L-20 24L-12 14L-6 -2L-5 -11L-11 -6L-13 3L-17 2L-15 -9L-4 -19C-2 -20 0 -20 3 -20Z"/>';
export const walk = diamond(`<g fill="${BLACK}">${WALKER}</g>`);
const triangle = (across, top, tip, color, round) => `<path d="M${-across} ${top}H${across}L0 ${tip}Z" fill="${color}" stroke="${color}" stroke-width="${round}" stroke-linejoin="round"/>`;
export const yieldSign = triangle(46, -38, 42, '#fff', 16) + triangle(46, -38, 42, RED, 10) + triangle(27, -24, 23, '#fff', 4) + letters('YIELD', 13, 0, -12, RED);
const plank = (angle, ink, width, length) => `<rect transform="rotate(${angle})" x="${-length / 2}" y="${-width / 2}" width="${length}" height="${width}" rx="2" fill="${ink}"/>`;
const lamp = (x, color, glow) => `<circle cx="${x}" cy="34" r="16" fill="${BLACK}"/>${glow ? `<circle cx="${x}" cy="34" r="19" fill="${color}" opacity=".35"/>` : ''}<circle cx="${x}" cy="34" r="10.5" fill="${color}"/>`;
export const crossbuck =
  fill('M-3 0H3V56H-3Z', '#7e7f86') + [-42, 42].map((angle) => plank(angle, BLACK, 21, 94) + plank(angle, '#fff', 16, 89)).join('') + `<rect x="-24" y="30" width="48" height="8" fill="${BLACK}"/>` + lamp(-24, '#ff4b33', true) + lamp(24, '#7a1d1f');

export const snowZone =
  `<rect x="-46" y="-52" width="92" height="104" rx="6" fill="#fff"/><rect x="-43" y="-49" width="86" height="98" rx="4" fill="none" stroke="${BLACK}" stroke-width="2.4"/>` +
  letters('CHAINS', 21, 0, -27, BLACK) +
  moved(0, 14, 0.58, CHAINED_TIRE);
export const chains = CHAINED_TIRE;
