import { CREAM, GREEN, YELLOW, fill, moved } from './svg.js';

export const star = (radius, color) =>
  fill(Array.from({ length: 10 }, (_, i) => [Math.sin((i * Math.PI) / 5) * radius * (i % 2 ? 0.45 : 1), -Math.cos((i * Math.PI) / 5) * radius * (i % 2 ? 0.45 : 1)]), color);

const seal = `<circle r="9.5" fill="${CREAM}"/><circle r="8" fill="${GREEN}"/><path d="M-4 0L-1 3.5L4.5 -3.5" fill="none" stroke="#fff" stroke-width="2.6"/>`;

export function license(stops, finished) {
  // The last stars are on the right, clear of the seal.
  const place = (i) => (i % 6) + (i >= stops - (stops % 6) ? 6 - (stops % 6) : 0);
  const stars = Array.from({ length: stops }, (_, i) => moved(45.5 + place(i) * 9.4, 27 + Math.floor(i / 6) * 12.5, 1, star(4.8, i < finished ? YELLOW : '#d9c7a5')));
  return (
    fill('M0 0H100V66H0Z', CREAM) +
    fill('M0 0H100V16H0Z', '#1f5b6b') +
    `<text x="50" y="12.5" text-anchor="middle" font-size="11.5" font-weight="800" letter-spacing="1.5" fill="${CREAM}">OREGON</text>` +
    fill('M8 22H37V58H8Z', '#8db9a8') +
    '<circle cx="22.5" cy="35" r="7.5" fill="#b4713f"/>' +
    fill('M10 58Q10 44 22.5 44T35 58Z', '#e6a329') +
    stars.join('') +
    (finished === stops ? moved(37, 56, 0.9, seal) : '')
  );
}
