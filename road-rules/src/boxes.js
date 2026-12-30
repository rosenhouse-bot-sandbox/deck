import { mix } from './motion.js';

export const mixBox = (a, b, k) => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), width: mix(a.width, b.width, k), height: mix(a.height, b.height, k) });

export function moveTo(element, { x, y, width, height }) {
  Object.assign(element.style, { translate: `${x}px ${y}px`, width: `${width}px`, height: `${height}px` });
}
