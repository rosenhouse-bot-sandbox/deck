import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/items.js';
import { LEVELS } from '../src/levels.js';
import { ENGINES, SOUNDS, engineLevel, engineSound, hears, panFor, soundOf } from '../src/sound.js';

const racer = (fields = {}) => ({ giant: 0, tiny: 0, flying: false, speed: 0, throttle: 0, boost: 0, heading: 0, slide: 0, offroad: false, wall: false, ...fields });
const TOP = 40;

describe('engines', () => {
  it('gives every vehicle its own engine', () => {
    const engines = LEVELS.map((level) => ENGINES[level.vehicle]);
    expect(engines.every(Boolean)).toBe(true);
    expect(new Set(engines.map((e) => JSON.stringify(e))).size).toBe(LEVELS.length);
  });

  it.each(Object.keys(ENGINES))('raises the %s pitch with speed', (vehicle) => {
    const at = (speed) => engineSound(ENGINES[vehicle], racer({ speed, throttle: 1 }), TOP).frequency;
    expect(at(0)).toBeLessThan(at(TOP * 0.95));
    expect(at(TOP * 0.95)).toBeLessThan(at(TOP * 1.4));
  });

  it('drops the car pitch at each gear change', () => {
    const car = ENGINES.car;
    const at = (fraction) => engineSound(car, racer({ speed: TOP * fraction, throttle: 1 }), TOP).frequency;
    const shift = 1 / car.gears;
    expect(at(shift + 0.01)).toBeLessThan(at(shift - 0.01));
    expect(at(2 * shift - 0.01)).toBeGreaterThan(at(shift + 0.01));
  });

  it('revs on the throttle, even standing still', () => {
    for (const engine of Object.values(ENGINES)) {
      const idle = engineSound(engine, racer(), TOP);
      const revving = engineSound(engine, racer({ throttle: 1 }), TOP);
      expect(revving.frequency).toBeGreaterThan(idle.frequency * 1.5);
      expect(revving.gain).toBeGreaterThan(idle.gain);
      expect(revving.cutoff).toBeGreaterThan(idle.cutoff);
    }
  });

  it('keeps an idling engine audible', () => {
    for (const engine of Object.values(ENGINES)) expect(engineSound(engine, racer(), TOP).gain).toBeGreaterThan(0.2);
  });

  it('whines higher on turbo', () => {
    const engine = ENGINES.ship;
    const plain = engineSound(engine, racer({ speed: TOP, throttle: 1 }), TOP);
    const boosted = engineSound(engine, racer({ speed: TOP, throttle: 1, boost: 1 }), TOP);
    expect(boosted.frequency).toBeGreaterThan(plain.frequency);
  });

  it('roars on turbo, whatever the throttle', () => {
    const gain = (boost) => engineSound(ENGINES.car, racer({ boost }), TOP).gain;
    expect(gain(1)).toBeGreaterThan(gain(0));
  });

  it('makes a giant rumble and a tiny racer squeak', () => {
    const engine = ENGINES.car;
    const pitch = (fields) => engineSound(engine, racer({ speed: TOP / 2, ...fields }), TOP).frequency;
    expect(pitch({ giant: 1 })).toBeLessThan(pitch({}) * 0.8);
    expect(pitch({ tiny: 1 })).toBeGreaterThan(pitch({}) * 1.3);
  });

  it('leaves the road noise behind in the air', () => {
    expect(engineSound(ENGINES.car, racer({ speed: TOP, slide: 0.5, flying: true }), TOP).noise).toBe(0);
  });

  it('adds road noise with speed, more off the road, sliding or scraping the wall', () => {
    const engine = ENGINES.car;
    const noise = (fields) => engineSound(engine, racer({ speed: TOP / 2, ...fields }), TOP).noise;
    expect(engineSound(engine, racer(), TOP).noise).toBe(0);
    expect(noise({})).toBeGreaterThan(0);
    expect(noise({ offroad: true })).toBeGreaterThan(noise({}));
    expect(noise({ slide: 0.5 })).toBeGreaterThan(noise({}));
    expect(noise({ wall: true })).toBeGreaterThan(noise({}));
  });

  it('pitches scraping above off-road rumble', () => {
    const engine = ENGINES.atv;
    const tone = (fields) => engineSound(engine, racer({ speed: TOP / 2, ...fields }), TOP).noiseFrequency;
    expect(tone({ offroad: true })).toBeLessThan(tone({}));
    expect(tone({ wall: true })).toBeGreaterThan(tone({}));
  });

  it('quietens each engine as more players race, so four together are not much louder than one', () => {
    expect(engineLevel(2)).toBeLessThan(engineLevel(1));
    expect(engineLevel(4) * 4).toBeLessThan(engineLevel(1) * 2.5);
  });
});

describe('sound effects', () => {
  const human = { human: true };
  const bot = { human: false };

  it('has a sound for every kind of race event', () => {
    const events = [
      { type: 'tick' },
      { type: 'go' },
      { type: 'pickup', racer: human },
      { type: 'pad', racer: human },
      { type: 'bump', racer: human },
      { type: 'finish', racer: human },
      { type: 'jump', racer: human },
      { type: 'land', racer: human },
      { type: 'coin', racer: human },
      { type: 'jackpot', racer: human },
      ...['shield', 'giant'].map((item) => ({ type: 'expire', racer: human, item })),
      ...LEVELS.map(({ critter }) => ({ type: 'knock', racer: human, kind: critter.kind })),
      ...LEVELS.map(({ vehicle }) => ({ type: 'honk', racer: human, kind: vehicle })),
      { type: 'lap', racer: human, lap: 2 },
      { type: 'lap', racer: human, lap: 3 },
      ...Object.keys(ITEMS).map((item) => ({ type: 'use', racer: human, item })),
      ...Object.keys(ITEMS)
        .filter((item) => ITEMS[item].hits)
        .flatMap((item) => ['hit', 'block'].map((type) => ({ type, racer: human, item, by: bot }))),
    ];
    const names = events.map((event) => soundOf(event, 3));
    for (const name of names) expect(SOUNDS[name], name).toBeDefined();
    expect(new Set(names).size).toBe(names.length);
  });

  it('plays one sound for every item picked up', () => {
    for (const item of Object.keys(ITEMS)) expect(soundOf({ type: 'pickup', racer: human, item }, 3)).toBe('pickup');
    expect(SOUNDS.pickup).toBeDefined();
  });

  it('plays a fanfare for the last lap', () => {
    expect(soundOf({ type: 'lap', lap: 2 }, 3)).toBe('lap');
    expect(soundOf({ type: 'lap', lap: 3 }, 3)).toBe('final-lap');
  });

  it('plays what happens to a player, or what a player does to a bot', () => {
    expect(hears({ type: 'go' })).toBe(true);
    expect(hears({ type: 'use', racer: human })).toBe(true);
    expect(hears({ type: 'use', racer: bot })).toBe(false);
    expect(hears({ type: 'hit', racer: bot, by: human })).toBe(true);
    expect(hears({ type: 'hit', racer: bot, by: bot })).toBe(false);
    expect(hears({ type: 'hit', racer: human, by: bot })).toBe(true);
  });

  it('quietens a finished player, whom a bot drives', () => {
    const finished = { human: true, finished: true };
    expect(hears({ type: 'finish', racer: finished })).toBe(true);
    expect(hears({ type: 'use', racer: finished })).toBe(false);
    expect(hears({ type: 'hit', racer: bot, by: finished })).toBe(false);
    expect(hears({ type: 'hit', racer: finished, by: human })).toBe(true);
  });

  it('keeps every sound short and quiet enough to overlap', () => {
    for (const [name, layers] of Object.entries(SOUNDS)) {
      for (const layer of layers) {
        expect(layer.at + layer.duration, name).toBeLessThanOrEqual(1.2);
        expect(layer.gain, name).toBeLessThanOrEqual(0.4);
      }
    }
  });
});

describe('panning', () => {
  it('centres full-width screens and pans quarters to their side', () => {
    expect(panFor({ x: 0, y: 0, w: 1, h: 0.5 })).toBe(0);
    expect(panFor({ x: 0, y: 0.5, w: 0.5, h: 0.5 })).toBeLessThan(0);
    expect(panFor({ x: 0.5, y: 0.5, w: 0.5, h: 0.5 })).toBeGreaterThan(0);
  });
});
