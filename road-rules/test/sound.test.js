import { expect, test } from 'vitest';
import { SOUNDS } from '../src/sound.js';

test('sounds are audible and not harsh', () => {
  for (const { from, to, length, level } of Object.values(SOUNDS).flat()) {
    for (const frequency of [from, to]) {
      expect(frequency).toBeGreaterThan(80);
      expect(frequency).toBeLessThan(2000);
    }
    expect(length).toBeGreaterThan(0.05);
    expect(level).toBeLessThanOrEqual(0.4);
  }
});
