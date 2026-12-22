import { describe, expect, it } from 'vitest';
import { mapPoint } from '../src/layout.js';
import { LEVELS, trackFor } from '../src/levels.js';
import { pointAt } from '../src/track.js';

describe('the map', () => {
  it('is not a mirror image: what is left of a racer is left on the map', () => {
    const track = trackFor(LEVELS[0]);
    const here = mapPoint(pointAt(track, 100));
    const ahead = mapPoint(pointAt(track, 101));
    const left = mapPoint(pointAt(track, 100, 5));
    const cross = (ahead.x - here.x) * (left.y - here.y) - (ahead.y - here.y) * (left.x - here.x);
    // With y pointing down, a left turn is a negative one.
    expect(cross).toBeLessThan(0);
  });
});
