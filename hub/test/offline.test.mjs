import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { writeWorker } from '../offline.mjs';

test('the worker lists every file but itself, and a page by its folder', () => {
  const folder = mkdtempSync(join(tmpdir(), 'game-'));
  mkdirSync(join(folder, 'play'));
  for (const file of ['index.html', 'LICENSE', 'play/index.html', 'play/map.js']) writeFileSync(join(folder, file), file);
  writeWorker(folder);
  writeWorker(folder);
  const [, files] = readFileSync(join(folder, 'sw.js'), 'utf8').match(/^const FILES = (.*);$/m);
  assert.deepEqual(Object.keys(JSON.parse(files)).sort(), ['', 'LICENSE', 'play/', 'play/map.js']);
});
