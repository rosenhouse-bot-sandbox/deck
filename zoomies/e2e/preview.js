import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

export const HUB = 'http://localhost:4173/';
export const GAME = `${HUB}zoomies/`;

// Serves the build under /zoomies/, as Pages does. Returns a function that stops the server.
export async function startPreview() {
  const vite = ['node_modules/vite/bin/vite.js', 'preview', '--port', '4173', '--strictPort', '--base', '/zoomies/'];
  const server = spawn(process.execPath, vite, { stdio: 'ignore' });
  const up = () => fetch(GAME).then((response) => response.ok, () => false);
  for (let i = 0; i < 50 && !(await up()); i++) await new Promise((resolve) => setTimeout(resolve, 200));
  assert.ok(await up(), 'the preview server is up');
  return () => server.kill();
}
