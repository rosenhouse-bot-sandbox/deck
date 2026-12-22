import { expect } from 'vitest';
import { botInput } from '../src/ai.js';
import { LEVELS, trackFor } from '../src/levels.js';
import { COUNTDOWN, createRace, stepRace } from '../src/race.js';
import { pointAt } from '../src/track.js';

export const DT = 1 / 60;
export const level = LEVELS[0];
export const track = trackFor(level);
export const seeded = (seed = 1) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const GO = { steer: 0, throttle: 1, brake: 0 };
export const USE = { ...GO, use: true };

export function start(entrants = [{ human: true }], options = {}) {
  const race = createRace({ track, level, entrants, rng: seeded(), ...options });
  for (let i = 0; i <= COUNTDOWN * 60; i++) stepRace(race, {}, DT);
  expect(race.phase).toBe('racing');
  return race;
}

export const place = (racer, s, offset = 0) => Object.assign(racer, pointAt(track, s, offset), { index: Math.round(s), s });
export const bots = (race) => Object.fromEntries(race.racers.map((r) => [r.id, botInput(r, track)]));
export const steps = (race, seconds, inputs = () => ({})) => {
  const events = [];
  for (let i = 0; i < seconds * 60; i++) {
    stepRace(race, inputs(race), DT);
    events.push(...race.events);
  }
  return events;
};
