import { expect, test } from 'vitest';
import { createProgress } from '../src/progress.js';

const IDS = ['a', 'b', 'c'];
const storage = (value = null) => ({ value, getItem: () => storage.value ?? value, setItem(_, next) { this.value = value = next; } });

test('finished scenes are remembered', () => {
  const memory = storage();
  createProgress(IDS, () => memory).finish('b');
  const progress = createProgress(IDS, () => memory);
  expect(IDS.map(progress.has)).toEqual([false, true, false]);
  expect(progress.complete).toBe(false);
});

test('the next scene is the next one that is not finished', () => {
  const progress = createProgress(IDS, () => storage());
  expect(progress.next()).toBe('a');
  progress.finish('a');
  progress.finish('b');
  expect(progress.next()).toBe('c');
  expect(progress.next('a')).toBe('c');
  progress.finish('c');
  expect(progress.complete).toBe(true);
  expect(progress.next('c')).toBe('a');
  expect(progress.next('a')).toBe('b');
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
