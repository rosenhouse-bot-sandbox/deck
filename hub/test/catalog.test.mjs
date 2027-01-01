import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { catalog } from '../catalog.mjs';

// Each game folder gets the files its manifest names, plus `index.html` and `sw.js`.
function site(games, missing = []) {
  const root = mkdtempSync(join(tmpdir(), 'site-'));
  for (const [dir, manifest] of Object.entries(games)) {
    mkdirSync(join(root, dir));
    if (manifest === undefined) continue;
    writeFileSync(join(root, dir, 'game.json'), JSON.stringify(manifest));
    for (const file of ['index.html', 'sw.js', 'cover.png', 'play/index.html']) {
      if (missing.includes(`${dir}/${file}`)) continue;
      mkdirSync(dirname(join(root, dir, file)), { recursive: true });
      writeFileSync(join(root, dir, file), '');
    }
  }
  return root;
}

test('lists each folder with a game.json, by title, with addresses from the site root', () => {
  const root = site({
    zoomies: { title: 'Zoomies', url: './', cover: 'cover.png' },
    blocks: { title: 'Blocks', url: 'play/index.html' },
    assets: undefined,
  });
  assert.deepEqual(catalog(root), [
    { title: 'Blocks', url: 'blocks/play/index.html', cover: null, worker: 'blocks/sw.js' },
    { title: 'Zoomies', url: 'zoomies/', cover: 'zoomies/cover.png', worker: 'zoomies/sw.js' },
  ]);
});

test('the address defaults to the folder', () => {
  assert.equal(catalog(site({ maze: { title: 'Maze' } }))[0].url, 'maze/');
  assert.equal(catalog(site({ maze: { title: 'Maze', url: '.' } }))[0].url, 'maze/');
});

test('titles sort with numbers in order', () => {
  const titles = catalog(site({ a: { title: 'Game 10' }, b: { title: 'Game 2' } })).map((g) => g.title);
  assert.deepEqual(titles, ['Game 2', 'Game 10']);
});

test('a missing page, cover or worker fails the build', () => {
  assert.throws(() => catalog(site({ gone: { title: 'Gone' } }, ['gone/index.html'])), /gone\/game.json: url/);
  assert.throws(() => catalog(site({ bare: { title: 'Bare', cover: 'cover.png' } }, ['bare/cover.png'])), /bare\/game.json: cover/);
  assert.throws(() => catalog(site({ online: { title: 'Online' } }, ['online/sw.js'])), /online\/game.json: worker/);
});

test('a url that is not a string fails the build', () => {
  assert.throws(() => catalog(site({ odd: { title: 'Odd', url: 5 } })), /odd\/game.json: url/);
});

test('a game.json without a title fails the build', () => {
  assert.throws(() => catalog(site({ broken: { url: './' } })), /broken\/game.json: title/);
});

test('a game hosted elsewhere keeps its https address, and has no worker here', () => {
  const url = 'https://science-viz.rosen.house/';
  const [game] = catalog(site({ viz: { title: 'Viz', url } }, ['viz/sw.js']));
  assert.equal(game.url, url);
  assert.equal(game.worker, null);
});

test('a relative path may not leave its folder', () => {
  assert.throws(() => catalog(site({ sneaky: { title: 'Sneaky', url: '../' } })), /sneaky\/game.json: url/);
  assert.throws(() => catalog(site({ far: { title: 'Far', cover: 'https://example.com/a.png' } })), /far\/game.json: cover/);
});
