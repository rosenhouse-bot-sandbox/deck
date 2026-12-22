import { describe, expect, it } from 'vitest';
import { awardsFor } from '../src/awards.js';

const NOTHING = { coins: 0, hits: 0, airtime: 0, knocks: 0, honks: 0, pickups: 0, spins: 0 };
const racer = (id, human, stats) => ({ id, human, stats: { ...NOTHING, ...stats } });

describe('awards', () => {
  it('gives each player the award they did most to earn', () => {
    const racers = [racer(0, true, { coins: 20, hits: 1 }), racer(1, true, { coins: 5, hits: 4 }), racer(2, false, { coins: 9 })];
    expect(awardsFor(racers)).toEqual(new Map([[racers[0], 'Coin collector'], [racers[1], 'Sharpest shooter']]));
  });

  it('compares players with bots too', () => {
    const racers = [racer(0, true, { coins: 30, hits: 2 }), racer(1, false, { coins: 60 })];
    expect(awardsFor(racers).get(racers[0])).toBe('Sharpest shooter');
  });

  it('wants more than a toot for the loudest horn, as bots never honk', () => {
    const award = (honks) => {
      const racers = [racer(0, true, { coins: 30, honks }), racer(1, false, { coins: 60 })];
      return awardsFor(racers).get(racers[0]);
    };
    expect(award(3)).toBe('Coin collector');
    expect(award(12)).toBe('Loudest horn');
  });

  it('names nobody for what they did not do', () => {
    const racers = [racer(0, true, { coins: 5 }), racer(1, true, {})];
    expect(awardsFor(racers).get(racers[1])).toBe('Super racer');
  });

  it('never gives the same award twice', () => {
    const racers = [racer(0, true, { knocks: 9 }), racer(1, true, { knocks: 5, spins: 1 }), racer(2, true, { knocks: 1 })];
    const awards = awardsFor(racers);
    expect(awards.get(racers[0])).toBe('Best bumper');
    expect(awards.get(racers[1])).toBe('Dizziest driver');
    expect(awards.get(racers[2])).toBe('Super racer');
  });

  it('names an award for every statistic', () => {
    const titles = Object.keys(NOTHING).map((stat) => {
      const only = racer(0, true, { [stat]: 20 });
      return awardsFor([only]).get(only);
    });
    expect(new Set(titles).size).toBe(titles.length);
    expect(titles).not.toContain('Super racer');
  });
});
