import { expect, test } from 'vitest';
import { BRUSHES, COLORS, colorAt, createTrail } from '../src/brushes.js';

const [big] = BRUSHES;
const walk = (points, brush = big) => {
  const trail = createTrail(brush);
  return points.flatMap(([x, y]) => trail({ x, y }));
};

test('a touch leaves one dab', () => {
  expect(walk([[10, 20]])).toMatchObject([{ x: 10, y: 20, index: 0 }]);
});

test('dabs are as dense for a finger that reports often as for one that seldom does', () => {
  const seldom = walk([[0, 0], [400, 300]]);
  const often = walk(Array.from({ length: 101 }, (_, i) => [i * 4, i * 3]));
  expect(often).toHaveLength(seldom.length);
  often.forEach((dab, i) => {
    expect(dab.x).toBeCloseTo(seldom[i].x, 6);
    expect(dab.y).toBeCloseTo(seldom[i].y, 6);
  });
});

test('dabs overlap, and differ a little in size', () => {
  for (const brush of BRUSHES) {
    const dabs = walk([[0, 0], [600, 0]], brush);
    for (let i = 1; i < dabs.length; i++) expect(dabs[i].x - dabs[i - 1].x).toBeLessThan(brush.radius / 2);
    const sizes = dabs.map(({ radius }) => radius / brush.radius);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(1);
    expect(Math.min(...sizes)).toBeGreaterThan(0.8);
    expect(new Set(sizes).size).toBeGreaterThan(5);
  }
});

test('a plain color stays the same, and the rainbow goes round', () => {
  const [red] = COLORS;
  const rainbow = COLORS.at(-1);
  expect(colorAt(red, 0)).toBe(colorAt(red, 500));
  const along = Array.from({ length: 200 }, (_, i) => colorAt(rainbow, i));
  const seen = new Set(along);
  expect(seen.size).toBe(24);
  expect(along.lastIndexOf(along[0])).toBeGreaterThan(24);
});
