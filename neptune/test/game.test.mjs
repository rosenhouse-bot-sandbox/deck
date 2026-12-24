import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bootFiles, readGame } from '../src/game.js';
import { zip } from './zip.mjs';

const GAME = { 'ON.EXE': 'program', 'NEP000.DAT': 'fresh', 'NEP001.DAT': 'one'.repeat(100), 'NEP002.DAT': 'two' };
const text = (bytes) => new TextDecoder().decode(bytes);
const inFolder = Object.fromEntries(Object.entries(GAME).map(([name, value]) => [`super-solvers/${name.toLowerCase()}`, value]));

for (const deflate of [false, true]) {
  test(`reads the game out of a folder in a ${deflate ? 'compressed' : 'stored'} zip`, async () => {
    const files = await readGame(zip({ ...inFolder, 'super-solvers/INSTALL.EXE': 'no' }, { deflate }));
    assert.deepEqual(Object.keys(files).sort(), Object.keys(GAME).sort());
    for (const [name, value] of Object.entries(GAME)) assert.equal(text(files[name]), value);
  });
}

test('names the file that is missing', async () => {
  const { 'NEP001.DAT': _, ...rest } = GAME;
  await assert.rejects(readGame(zip(rest)), /no NEP001\.DAT file\. Use the DOS version/);
});

test('rejects a file that is not a zip', async () => {
  await assert.rejects(readGame(new Uint8Array(100)), /not a zip/);
});

test('boots the game with AdLib sound and reports when it ends', () => {
  const [config] = bootFiles({});
  assert.match(config.dosboxConf, /^ON\.EXE -sa\necho NEPTUNE-DONE$/m);
});

test('boots with the saved progress in place of the original file', () => {
  const files = { 'ON.EXE': new Uint8Array([1]), 'NEP000.DAT': new Uint8Array([2]) };
  const contents = (boot) => Object.fromEntries(boot.slice(1).map((f) => [f.path, [...f.contents]]));
  assert.deepEqual(contents(bootFiles(files)), { 'ON.EXE': [1], 'NEP000.DAT': [2] });
  assert.deepEqual(contents(bootFiles(files, new Uint8Array([3]))), { 'ON.EXE': [1], 'NEP000.DAT': [3] });
});
