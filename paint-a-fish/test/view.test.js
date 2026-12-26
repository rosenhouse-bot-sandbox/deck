import { expect, test } from 'vitest';
import { CEILING, FLOOR, GLASS, PLACES, homesAt, reachOf, viewAt, wallAt } from '../src/view.js';

const SCREENS = [0.46, 0.75, 1.43, 1.6, 2.2];
const NAMES = ['tank', 'studio'];

// Returns the sides of a tank with its frame, in units of the main tank.
function boxOf(name, width) {
  const { x, y, size } = homesAt(width)[name];
  const glass = GLASS[name](width);
  const up = (glass.height + glass.frame) * size;
  return { left: x + (glass.left - glass.frame) * size, right: x + (glass.right + glass.frame) * size, bottom: y - up, top: y + up };
}

test('the view at the main tank is as far along it as the look, and starts at the end with the pipe', () => {
  for (const width of SCREENS) {
    expect(viewAt(PLACES.tank, width, 0.3)).toEqual({ x: 0.3, y: 0, size: 1 });
    expect(viewAt(PLACES.tank, width).x + width).toBeCloseTo(GLASS.tank(width).right - 0.02);
  }
});

test('the view at the studio is right in front of it', () => {
  for (const width of SCREENS) {
    const { studio } = homesAt(width);
    expect(viewAt(PLACES.studio, width, 0.3)).toEqual({ x: expect.closeTo(studio.x), y: expect.closeTo(studio.y), size: expect.closeTo(studio.size) });
  }
});

test('both tanks are wider than they are high', () => {
  for (const width of SCREENS) {
    for (const name of NAMES) {
      const { left, right, bottom, top } = boxOf(name, width);
      expect(right - left).toBeGreaterThan(1.15 * (top - bottom));
    }
  }
});

test('the view can move along the main tank on an upright screen, and shows all of it on others', () => {
  for (const width of SCREENS) {
    const { left, right } = GLASS.tank(width);
    expect(2 * (reachOf(width) + width)).toBeCloseTo(right - left - 0.04);
    if (width > 1.4) expect(reachOf(width)).toBe(0);
  }
});

test('the main tank is more than three times as high as the studio, and fills its room', () => {
  for (const width of SCREENS) {
    const [tank, studio] = NAMES.map((name) => boxOf(name, width));
    expect(tank.top - tank.bottom).toBeGreaterThan(3 * (studio.top - studio.bottom));
    expect(tank.top - tank.bottom).toBeGreaterThan(0.9 * (CEILING - FLOOR));
    expect(tank.top).toBeLessThan(CEILING);
    expect(tank.bottom).toBeGreaterThanOrEqual(FLOOR);
  }
});

test('a wall is between the tanks', () => {
  for (const width of SCREENS) {
    const [left, right] = wallAt(width);
    expect(left - boxOf('tank', width).right).toBeGreaterThan(0.2);
    expect(boxOf('studio', width).left - right).toBeGreaterThan(0.2);
  }
});

test('halfway, the view shows the studio and the main tank, from floor to ceiling', () => {
  for (const width of SCREENS) {
    const { x, y, size } = viewAt(PLACES.rooms, width);
    expect(x + width * size).toBeGreaterThan(boxOf('studio', width).right);
    expect(y - size).toBeLessThan(FLOOR);
    expect(y + size).toBeGreaterThan(CEILING);
    const { left, right, bottom, top } = boxOf('tank', width);
    expect(top - bottom).toBeGreaterThan(size);
    expect(x - width * size).toBeLessThan(right - 0.2);
    if (width > 1) expect(x - width * size).toBeLessThan(left);
  }
});

test('the view moves in as fast from far as from near', () => {
  for (const [from, to] of [[PLACES.tank, PLACES.rooms], [PLACES.rooms, PLACES.studio]]) {
    const [start, middle, end] = [from, (from + to) / 2, to].map((place) => viewAt(place, 1.43).size);
    expect(middle / start).toBeCloseTo(end / middle);
  }
});

test('the frame is out of view at the main tank, and in view at the studio', () => {
  for (const width of SCREENS) {
    const tank = GLASS.tank(width);
    expect(tank.right).toBeGreaterThan(reachOf(width) + width);
    expect(tank.left).toBeLessThan(-reachOf(width) - width);
    expect(tank.height).toBeGreaterThan(1);
    const studio = GLASS.studio(width);
    for (const gap of [width + studio.left, 1 - studio.height]) {
      expect(gap).toBeGreaterThan(0);
      expect(gap).toBeLessThan(studio.frame);
    }
  }
});

test('the view goes from tank to tank without jumps', () => {
  const views = Array.from({ length: 201 }, (_, i) => viewAt(i / 100, 1.43));
  for (let i = 1; i < views.length; i++) {
    const [a, b] = [views[i - 1], views[i]];
    expect(a.x).toBeLessThanOrEqual(b.x);
    expect(b.x - a.x).toBeLessThan(0.05 * a.size);
    expect(Math.abs(a.y - b.y)).toBeLessThan(0.05 * a.size);
    expect(Math.abs(Math.log(a.size / b.size))).toBeLessThan(0.05);
  }
});
