export const COLORS = [
  { id: 'red', value: '#f0323c' },
  { id: 'orange', value: '#ff8a1f' },
  { id: 'yellow', value: '#ffd91f' },
  { id: 'green', value: '#3cc24a' },
  { id: 'sky', value: '#4cc9ff' },
  { id: 'blue', value: '#2456e0' },
  { id: 'purple', value: '#8a3fe0' },
  { id: 'pink', value: '#ff7ac8' },
  { id: 'brown', value: '#8a5230' },
  { id: 'black', value: '#23242e' },
  { id: 'white', value: '#ffffff' },
  { id: 'rainbow', value: null },
];

// `radius` is in units of the fish pictures, which are about 1000 wide.
export const BRUSHES = [
  { id: 'big', radius: 48 },
  { id: 'small', radius: 17 },
  { id: 'spots', radius: 64, pattern: 'spots' },
  { id: 'stripes', radius: 64, pattern: 'stripes' },
  { id: 'scales', radius: 64, pattern: 'scales' },
];

const SPACING = 0.22;
const WOBBLE = 0.14;
const RAINBOW_STEP = 6;
const HUES = 24;

const noise = (i) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;

export const colorAt = ({ value }, i) => value ?? `hsl(${(Math.floor(i / RAINBOW_STEP) % HUES) * (360 / HUES)} 95% 58%)`;

// Turns a finger's path into dabs of paint, evenly spaced and a little uneven in size, as from a real brush.
// Returns a function that takes the next point and returns the dabs up to it.
export function createTrail({ radius }) {
  const gap = radius * SPACING;
  let last = null;
  let left = 0;
  let count = 0;
  const dab = (x, y) => ({ x, y, radius: radius * (1 - WOBBLE * noise(count)), index: count++ });
  return ({ x, y }) => {
    if (!last) {
      last = { x, y };
      return [dab(x, y)];
    }
    const length = Math.hypot(x - last.x, y - last.y);
    const dabs = [];
    let along = gap - left;
    for (; along <= length; along += gap) {
      const t = along / length;
      dabs.push(dab(last.x + (x - last.x) * t, last.y + (y - last.y) * t));
    }
    left = length - (along - gap);
    last = { x, y };
    return dabs;
  };
}
