import { expect, test } from 'vitest';
import { createBubbles } from '../src/bubbles.js';

test('bubbles rise out of the water', () => {
  const { bubbles, blow, step } = createBubbles();
  blow(0.5, 0, 6);
  expect(bubbles).toHaveLength(6);
  step(0.5);
  for (const { x, y } of bubbles) {
    expect(x).toBeCloseTo(0.5, 0);
    expect(y).toBeGreaterThan(0.1);
  }
  for (let i = 0; i < 80; i++) step(0.05);
  expect(bubbles).toHaveLength(0);
});
