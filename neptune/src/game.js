import { unzip } from './zip.js';

const NEEDED = ['ON.EXE', 'NEP000.DAT', 'NEP001.DAT', 'NEP002.DAT'];
// The game keeps players and progress in this file.
export const SAVE = 'NEP000.DAT';
export const DONE = 'NEPTUNE-DONE';

// `-sa` selects AdLib. The game is silent otherwise.
const CONF = `[sblaster]
sbtype=sb16
[autoexec]
@echo off
mount c .
c:
ON.EXE -sa
echo ${DONE}
`;

export async function readGame(bytes) {
  const files = await unzip(bytes, NEEDED);
  const missing = NEEDED.find((name) => !files[name]);
  if (missing) throw new Error(`The zip has no ${missing} file. Use the DOS version.`);
  return files;
}

export function bootFiles(files, save) {
  const entries = Object.entries(save ? { ...files, [SAVE]: save } : files);
  return [{ dosboxConf: CONF, jsdosConf: { version: '8' } }, ...entries.map(([path, contents]) => ({ path, contents }))];
}
