import { describe, expect, it } from 'vitest';
import { createSaved } from '../src/saved.js';

const storage = (text = null) => ({ getItem: () => text, setItem: (_, value) => (text = value) });
const DEFAULTS = { levelIndex: 0, laps: 3 };

describe('saved choices', () => {
  it('come back on the next visit', () => {
    const store = storage();
    createSaved(() => store).write({ levelIndex: 4, laps: 5 });
    expect(createSaved(() => store).read(5, 5)).toEqual({ levelIndex: 4, laps: 5 });
  });

  it('fall back to the defaults when they make no sense', () => {
    for (const text of [null, 'oops', '{}', '{"levelIndex":5,"laps":0}', '{"levelIndex":-1,"laps":6}', '{"levelIndex":"1","laps":1.5}']) {
      expect(createSaved(() => storage(text)).read(5, 5)).toEqual(DEFAULTS);
    }
  });

  it('do without storage that is blocked', () => {
    const saved = createSaved(() => {
      throw new Error('blocked');
    });
    expect(() => saved.write({ levelIndex: 1, laps: 1 })).not.toThrow();
    expect(saved.read(5, 5)).toEqual(DEFAULTS);
  });
});
