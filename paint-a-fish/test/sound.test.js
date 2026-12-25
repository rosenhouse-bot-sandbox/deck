import { expect, test } from 'vitest';
import { COLORS } from '../src/brushes.js';
import { SOUNDS } from '../src/sound.js';

test('every color has its own note', () => {
  const notes = COLORS.map((_, i) => SOUNDS.color(i)[0].from);
  expect(notes.every(Number.isFinite)).toBe(true);
  expect(new Set(notes).size).toBe(COLORS.length);
});

test('sounds are audible and not harsh', () => {
  for (const tones of Object.values(SOUNDS)) {
    for (const { from, to, length, level } of tones(0)) {
      for (const frequency of [from, to]) {
        expect(frequency).toBeGreaterThan(100);
        expect(frequency).toBeLessThan(2000);
      }
      expect(length).toBeGreaterThan(0.05);
      expect(level).toBeLessThanOrEqual(0.4);
    }
  }
});
