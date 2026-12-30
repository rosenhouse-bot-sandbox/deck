// The inks of the posters, and shapes drawn with them.
export const INK = '#1b2338';
export const CREAM = '#fbf0d9';
export const ROAD = '#4b4760';
export const YELLOW = '#f2b12e';
export const GREEN = '#12834a';

const path = (points) => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
export const fill = (shape, color, attributes = '') => `<path d="${Array.isArray(shape) ? path(shape) : shape}" fill="${color}" ${attributes}/>`;
export const moved = (x, y, scale, art) => `<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`;
export const svg = (width, height, art, { left = 0, top = 0 } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${left} ${top} ${width} ${height}" aria-hidden="true">${art}</svg>`;
