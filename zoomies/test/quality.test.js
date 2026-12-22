import { describe, expect, it } from 'vitest';
import { createQuality } from '../src/quality.js';

const run = (quality, seconds, fps) => {
  let changes = 0;
  for (let i = 0; i < seconds * fps; i++) if (quality.frame(1 / fps)) changes++;
  return changes;
};

describe('picture quality', () => {
  it('stays full at 30 frames a second, as on a tablet that saves power', () => {
    const quality = createQuality();
    expect(run(quality, 20, 30)).toBe(0);
    expect(quality.scale).toBe(1);
  });

  it('drops step by step while the game is slow, to a floor', () => {
    const quality = createQuality();
    expect(run(quality, 3, 15)).toBe(1);
    const first = quality.scale;
    expect(first).toBeLessThan(1);
    run(quality, 60, 15);
    expect(quality.scale).toBeLessThan(first);
    expect(quality.scale).toBe(0.5);
    expect(run(quality, 10, 15)).toBe(0);
  });

  it('forgives a single long frame', () => {
    const quality = createQuality();
    run(quality, 1, 60);
    quality.frame(0.1);
    run(quality, 5, 60);
    expect(quality.scale).toBe(1);
  });
});
