import { expect, test } from 'vitest';
import { FRAME, VIEWS, studioAt, studioGlass, tankGlass, viewBetween } from '../src/view.js';

const { tank, studio } = VIEWS;
const SCREENS = [0.6, 1.43, 1.6, 2.2];

test('the view starts and ends right in front of a tank', () => {
  for (const width of SCREENS) {
    expect(viewBetween(tank, studio, 0, width)).toEqual(tank);
    expect(viewBetween(tank, studio, 1, width)).toEqual(studio);
  }
});

test('halfway, the view shows both tanks with their frames', () => {
  for (const width of SCREENS) {
    const { at, zoom } = viewBetween(tank, studio, 0.5, width);
    const x = at * studioAt(width);
    const right = studioGlass(width);
    expect(x - width / zoom).toBeLessThan(-tankGlass(width).width - FRAME);
    expect(x + width / zoom).toBeGreaterThan(right.x + right.width + FRAME);
  }
});

test('the frame is out of view at the tank, and in view at the studio', () => {
  for (const width of SCREENS) {
    expect(tankGlass(width).width).toBeGreaterThan(width);
    expect(tankGlass(width).height).toBeGreaterThan(1);
    const { width: across, height } = studioGlass(width);
    for (const gap of [width - across, 1 - height]) {
      expect(gap).toBeGreaterThan(0);
      expect(gap).toBeLessThan(FRAME);
    }
  }
});

test('a view that turns back starts from where it is, and pulls back less', () => {
  const from = viewBetween(tank, studio, 0.4, 1.43);
  const start = viewBetween(from, tank, 0, 1.43);
  expect(start.at).toBeCloseTo(from.at);
  expect(start.zoom).toBeCloseTo(from.zoom);
  expect(viewBetween(from, tank, 0.5, 1.43).zoom).toBeGreaterThan(viewBetween(studio, tank, 0.5, 1.43).zoom);
});
