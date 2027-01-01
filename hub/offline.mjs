// Writes `sw.js` into a built folder, which saves the folder's files on the device, so that its page opens offline.
// Usage: node hub/offline.mjs <folder>
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { argv } from 'node:process';
import { fileURLToPath } from 'node:url';

const WORKER = 'sw.js';

function filesIn(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(folder, join(entry.parentPath, entry.name)).replaceAll(sep, '/'));
}

export function saveOffline(folder, paths = filesIn(folder)) {
  const hash = (path) => `sha256-${createHash('sha256').update(readFileSync(join(folder, path))).digest('base64')}`;
  // A page's address is its folder.
  const address = (path) => path.replace(/(^|\/)index\.html$/, '$1');
  const files = Object.fromEntries(paths.filter((path) => path !== WORKER).map((path) => [address(path), hash(path)]));
  const code = readFileSync(new URL('worker.js', import.meta.url), 'utf8');
  writeFileSync(join(folder, WORKER), `const FILES = ${JSON.stringify(files, null, 2)};\n\n${code}`);
}

if (argv[1] === fileURLToPath(import.meta.url)) saveOffline(argv[2]);
