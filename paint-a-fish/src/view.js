const STUDIO_SIZE = 0.3;
const HALL = 0.42;
const PAINT_ROOM = 0.28;
const WALL = 0.07;
const MARGIN = 0.16;
const WIDEST_VIEW = 1.75;
// The floor and the ceiling of both rooms, in units of the main tank.
export const FLOOR = -1.09;
export const CEILING = 1.16;

const clamp01 = (value) => Math.max(0, Math.min(1, value));
export const smooth = (t) => t * t * (3 - 2 * t);
export const mix = (a, b, t) => a + (b - a) * t;
// Returns how far `time` is between two moments, from 0 to 1.
export const during = (time, [from, to]) => clamp01((time - from) / (to - from));

// The main tank and the studio, a small tank where a child paints, are in two rooms next to each other.
// In front of either, the view shows `width` to each side of its middle and 1 up and down, in units of that tank.
// `homesAt` returns the middle of each and the `size` of its unit, in units of the main tank.
export const homesAt = (width) => ({
  tank: { x: 0, y: 0, size: 1 },
  studio: { x: width + HALL + WALL + PAINT_ROOM + width * STUDIO_SIZE, y: -0.36, size: STUDIO_SIZE },
});

// The glass of the main tank is just out of view, and the glass of the studio is just in view. Each is in its own units.
export const GLASS = {
  tank: (width) => ({ width: width + 0.02, height: 1.02, frame: 0.045 }),
  studio: (width) => ({ width: width - 0.04, height: 0.96, frame: 0.07 }),
};

// Returns the two sides of the wall between the rooms.
export const wallAt = (width) => [width + HALL, width + HALL + WALL];

// The places of the view. Between the tanks, it shows both rooms.
export const PLACES = { tank: 0, rooms: 1, studio: 2 };

// Returns the middle of the view at a place, and the `size` of half its height. It may be on the way between two places.
export function viewAt(place, width) {
  const { tank, studio } = homesAt(width);
  const [left, right] = [-width - MARGIN, studio.x + width * studio.size + MARGIN];
  // On a narrow screen the main tank does not fit.
  const widest = Math.min(WIDEST_VIEW, (right - left) / 2 / width);
  const rooms = { x: right - width * widest, y: 0, size: widest };
  const [from, to] = place < PLACES.rooms ? [tank, rooms] : [rooms, studio];
  const size = from.size * (to.size / from.size) ** smooth(place < PLACES.rooms ? place : place - PLACES.rooms);
  const t = (size - from.size) / (to.size - from.size);
  return { x: mix(from.x, to.x, t), y: mix(from.y, to.y, t), size };
}
