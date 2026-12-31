import { expect, test } from 'vitest';
import { statesAt } from '../src/states.js';

test('lamps are lit only between their times', () => {
  const at = (time) => statesAt({ brake: [1, 2] }, time, 0);
  expect([0.9, 1, 1.9, 2].map(at)).toEqual([[], ['brake'], ['brake'], []]);
  expect(statesAt(undefined, 1, 0)).toEqual([]);
});

test('chains are on the wheels, and the driver is outside, only between their times', () => {
  const at = (time) => statesAt({ chains: [1, 3], outside: [0, 2] }, time, 0);
  expect([0, 1, 2, 3].map(at)).toEqual([['outside'], ['chains', 'outside'], ['chains'], []]);
});

test('a blinker goes on and off', () => {
  for (const side of ['blinkLeft', 'blinkRight']) {
    const at = (clock) => statesAt({ [side]: [0, 9] }, 1, clock);
    expect([0, 0.5, 0.8].map(at)).toEqual([[side], [], [side]]);
  }
});

test('the lights of a school bus take turns, and its sign stays out', () => {
  const at = (clock) => statesAt({ flash: [0, 9] }, 1, clock);
  expect([0, 0.6].map(at)).toEqual([['sign', 'flash'], ['sign', 'flop']]);
});
