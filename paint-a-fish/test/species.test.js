import { expect, test } from 'vitest';
import { PIPE_RADIUS } from '../src/journey.js';
import { SPECIES, speciesOf } from '../src/species/index.js';

test('there are eight different fish, found by their ids', () => {
  expect(new Set(SPECIES.map(({ name }) => name)).size).toBe(8);
  for (const species of SPECIES) expect(speciesOf(species.id)).toBe(species);
});

test.each(SPECIES)('$name fits its picture', ({ width, height, fins, body, eye }) => {
  for (const { d } of [...fins, body]) {
    // Every path uses absolute coordinates, in pairs.
    const numbers = d.match(/-?\d+(\.\d+)?/g).map(Number);
    expect(d).toMatch(/^[MCL\d\s.-]+Z$/);
    expect(numbers.length % 2).toBe(0);
    numbers.forEach((value, i) => {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(i % 2 ? height : width);
    });
  }
  expect(eye[0]).toBeLessThan(width / 2);
});

test.each(SPECIES)('$name fits the pipe', ({ width, height, length }) => {
  expect((length * height) / width / 2).toBeLessThan(PIPE_RADIUS * 0.85);
});
