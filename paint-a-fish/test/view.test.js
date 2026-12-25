import { expect, test } from 'vitest';
import { FRAME, studioAt, studioGlass, tankGlass, viewBetween } from '../src/view.js';

const SCREENS = [0.6, 1.43, 1.6, 2.2];
const TANK = { x: 0, zoom: 1 };

test('the view starts and ends right in front of a tank', () => {
  for (const width of SCREENS) {
    expect(viewBetween(TANK, studioAt(width), 0, width)).toEqual(TANK);
    expect(viewBetween(TANK, studioAt(width), 1, width)).toEqual({ x: studioAt(width), zoom: 1 });
  }
});

test('halfway, the view shows both tanks with their frames', () => {
  for (const width of SCREENS) {
    const { x, zoom } = viewBetween(TANK, studioAt(width), 0.5, width);
    const studio = studioGlass(width);
    expect(x - width / zoom).toBeLessThan(-tankGlass(width).width - FRAME);
    expect(x + width / zoom).toBeGreaterThan(studio.x + studio.width + FRAME);
  }
});

test('the frame is out of view at the tank, and in view at the studio', () => {
  for (const width of SCREENS) {
    expect(tankGlass(width).width).toBeGreaterThan(width);
    expect(studioGlass(width).width).toBeLessThan(width);
    expect(studioGlass(width).width).toBeGreaterThan(width - FRAME);
  }
});

test('a view that turns back starts from where it is', () => {
  const from = viewBetween(TANK, studioAt(1.43), 0.3, 1.43);
  const { x, zoom } = viewBetween(from, 0, 0, 1.43);
  expect(x).toBeCloseTo(from.x);
  expect(zoom).toBeCloseTo(from.zoom);
});
