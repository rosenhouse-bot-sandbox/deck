import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BUTTON, createHeld, createPresses, KEY, keyFor, padKeys, withStick } from '../src/controls.js';

const pad = (buttons = [], axes = [0, 0], index = 0) => ({
  index,
  axes,
  buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: buttons.includes(i) })),
});

test('maps gamepad buttons to game keys', () => {
  const cases = { 0: KEY.space, 1: KEY.esc, 2: KEY.enter, 8: KEY.f1, 12: KEY.up, 13: KEY.down, 14: KEY.left, 15: KEY.right };
  for (const [button, key] of Object.entries(cases)) assert.deepEqual([...padKeys(pad([Number(button)]))], [key]);
});

test('steers with the left stick past half way', () => {
  const keys = (...axes) => [...padKeys(pad([], axes))].sort();
  assert.deepEqual(keys(-0.6, 0.6), [KEY.left, KEY.down].sort());
  assert.deepEqual(keys(0.6, -0.6), [KEY.right, KEY.up].sort());
  assert.deepEqual(keys(0.4, -0.4), []);
});

test('counts the left stick as the D-pad', () => {
  const down = withStick(pad([], [0, -0.6])).buttons.flatMap((b, i) => (b.pressed ? [i] : []));
  assert.deepEqual(down, [BUTTON.up]);
});

test('presses and releases keys as the held set changes', () => {
  const sent = [];
  const update = createHeld((key, down) => sent.push([key, down]));
  update([KEY.up]);
  update([KEY.up, KEY.space]);
  update([KEY.space]);
  update([]);
  assert.deepEqual(sent, [[KEY.up, true], [KEY.space, true], [KEY.up, false], [KEY.space, false]]);
});

test('reports new button presses, but not ones held when a pad appears', () => {
  const presses = createPresses();
  assert.deepEqual(presses([]), []);
  assert.deepEqual(presses([pad([0])]), []);
  assert.deepEqual(presses([pad([0])]), []);
  assert.deepEqual(presses([pad([])]), []);
  assert.deepEqual(presses([pad([0, 3])]), [0, 3]);
  assert.deepEqual(presses([pad([0, 3]), pad([1], [0, 0], 1)]), []);
});

test('maps keyboard codes to game keys', () => {
  const cases = { KeyA: 65, Digit7: 55, ArrowLeft: KEY.left, Enter: KEY.enter, Escape: KEY.esc, Space: KEY.space,
    Backspace: KEY.backspace, Period: 46, Slash: 47, Minus: 45, Equal: 61, Numpad4: 324, NumpadAdd: 334, ShiftLeft: 340, F3: 292 };
  for (const [code, key] of Object.entries(cases)) assert.equal(keyFor(code), key, code);
  assert.equal(keyFor('MetaLeft'), undefined);
});
