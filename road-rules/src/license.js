import { CREAM, GREEN, YELLOW, fill, moved } from './svg.js';

export const star = (radius, color) =>
  fill(Array.from({ length: 10 }, (_, i) => [Math.sin((i * Math.PI) / 5) * radius * (i % 2 ? 0.45 : 1), -Math.cos((i * Math.PI) / 5) * radius * (i % 2 ? 0.45 : 1)]), color);

const seal = `<circle r="9.5" fill="${CREAM}"/><circle r="8" fill="${GREEN}"/><path d="M-4 0L-1 3.5L4.5 -3.5" fill="none" stroke="#fff" stroke-width="2.6"/>`;

// A driver's license with a star for every finished stop, and a seal for all of them.
export function license(stops, finished) {
  const stars = Array.from({ length: stops }, (_, i) => moved(47 + (i % 3) * 16, 31 + Math.floor(i / 3) * 17, 1, star(7.4, i < finished ? YELLOW : '#d9c7a5')));
  return (
    fill('M0 0H100V66H0Z', CREAM) +
    fill('M0 0H100V16H0Z', '#1f5b6b') +
    `<text x="50" y="12.5" text-anchor="middle" font-size="11.5" font-weight="800" letter-spacing="1.5" fill="${CREAM}">OREGON</text>` +
    fill('M8 22H37V58H8Z', '#8db9a8') +
    '<circle cx="22.5" cy="35" r="7.5" fill="#b4713f"/>' +
    fill('M10 58Q10 44 22.5 44T35 58Z', '#cf3a2b') +
    stars.join('') +
    (finished === stops ? moved(37, 56, 0.9, seal) : '')
  );
}
