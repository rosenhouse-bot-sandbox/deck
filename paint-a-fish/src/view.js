const STUDIO_SIZE = 0.3;
// The tanks are at least this wide, each in its own units.
const NARROWEST_TANK = 2.6;
const NARROWEST_STUDIO = 2.4;
const HALL = 0.42;
const PAINT_ROOM = 0.28;
const WALL = 0.07;
const MARGIN = 0.16;
const WIDEST_VIEW = 2.1;
// The floor and the ceiling of both rooms, in units of the main tank.
export const FLOOR = -1.09;
export const CEILING = 1.16;

export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const smooth = (t) => t * t * (3 - 2 * t);
export const mix = (a, b, t) => a + (b - a) * t;
// Moves a value closer to another, by the same part of the way in every second.
export const near = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
// Returns how far `time` is between two moments, from 0 to 1.
export const during = (time, [from, to]) => clamp((time - from) / (to - from), 0, 1);

// The view shows `width` to each side of its middle and 1 up and down, in units of the tank that it is in front of.
// On an upright screen the tanks are wider than the view. Returns how far it can go to each side along the main tank.
export const reachOf = (width) => Math.max(0, NARROWEST_TANK / 2 - width);

// Returns the two sides of the wall between the rooms.
export function wallAt(width) {
  const left = reachOf(width) + width + HALL;
  return [left, left + WALL];
}

// The main tank and the studio, a small tank where a child paints, are in two rooms next to each other.
// Returns where the places in each count from, and the `size` of its unit, in units of the main tank.
// The studio's places count from the middle of the view in front of it.
export const homesAt = (width) => ({
  tank: { x: 0, y: 0, size: 1 },
  studio: { x: wallAt(width)[1] + PAINT_ROOM + width * STUDIO_SIZE, y: -0.36, size: STUDIO_SIZE },
});

// The glass of the main tank is just out of view, and the left side of the studio's is just in view. Each is in its own units.
export const GLASS = {
  tank(width) {
    const right = reachOf(width) + width + 0.02;
    return { left: -right, right, height: 1.02, frame: 0.045 };
  },
  studio(width) {
    const left = 0.04 - width;
    return { left, right: Math.max(-left, left + NARROWEST_STUDIO), height: 0.96, frame: 0.07 };
  },
};

// The places of the view. Between the tanks, it shows both rooms.
export const PLACES = { tank: 0, rooms: 1, studio: 2 };

// Returns the middle of the view at a place, and the `size` of half its height. It may be on the way between two places.
// `look` is where the view is along the main tank.
export function viewAt(place, width, look = reachOf(width)) {
  const { studio } = homesAt(width);
  const tank = { x: look, y: 0, size: 1 };
  const [left, right] = [GLASS.tank(width).left - MARGIN, studio.x + GLASS.studio(width).right * studio.size + MARGIN];
  // On a narrow screen the main tank does not fit.
  const widest = Math.min(WIDEST_VIEW, (right - left) / 2 / width);
  const rooms = { x: right - width * widest, y: 0, size: widest };
  const [from, to] = place < PLACES.rooms ? [tank, rooms] : [rooms, studio];
  const size = from.size * (to.size / from.size) ** smooth(place < PLACES.rooms ? place : place - PLACES.rooms);
  const t = (size - from.size) / (to.size - from.size);
  return { x: mix(from.x, to.x, t), y: mix(from.y, to.y, t), size };
}
