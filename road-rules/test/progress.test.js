import { expect, test } from 'vitest';
import { createProgress } from '../src/progress.js';

const IDS = ['a', 'b', 'c'];
const storage = (value = null) => ({
  getItem: () => value,
  setItem(_, next) {
    value = next;
  },
});

test('finished scenes are remembered', () => {
  const memory = storage();
  createProgress(IDS, () => memory).finish('b');
  const progress = createProgress(IDS, () => memory);
  expect(IDS.map(progress.has)).toEqual([false, true, false]);
});

test('the next scene is the next one that is not finished', () => {
  const progress = createProgress(IDS, () => storage());
  expect(progress.next()).toBe('a');
  progress.finish('a');
  progress.finish('b');
  expect(progress.next()).toBe('c');
  expect(progress.next('a')).toBe('c');
  progress.finish('c');
  expect(progress.next('c')).toBe('a');
  expect(progress.next('a')).toBe('b');
});

test('only the last scene that was missing completes the trip', () => {
  const progress = createProgress(IDS, () => storage());
  expect(['b', 'a', 'a', 'c', 'c', 'b'].map(progress.finish)).toEqual([false, false, false, true, false, false]);
});

test.each([
  ['junk', () => storage('{')],
  ['another kind of value', () => storage('7')],
  ['unknown scenes', () => storage('["z"]')],
  ['no storage', () => { throw new Error('blocked'); }],
])('the game works with %s', (_, getStorage) => {
  const progress = createProgress(IDS, getStorage);
  expect(IDS.some(progress.has)).toBe(false);
  progress.finish('a');
  expect(progress.has('a')).toBe(true);
});
