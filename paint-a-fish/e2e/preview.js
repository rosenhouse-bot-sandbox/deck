import { spawn } from 'node:child_process';

// Each test file has its own server. Browsers refuse some of the ports from 5060.
const PORT = 4200 + (process.pid % 800);
export const HUB = `http://localhost:${PORT}/`;
export const GAME = `${HUB}paint-a-fish/`;

// Serves the build under /paint-a-fish/, as Pages does. Returns a function that stops the server.
export async function startPreview() {
  const vite = ['node_modules/vite/bin/vite.js', 'preview', '--port', PORT, '--strictPort', '--base', '/paint-a-fish/'];
  const server = spawn(process.execPath, vite, { stdio: 'ignore' });
  const up = () => fetch(GAME).then((response) => response.ok, () => false);
  for (let i = 0; i < 50 && !(await up()); i++) await new Promise((resolve) => setTimeout(resolve, 200));
  if (!(await up())) {
    server.kill();
    throw new Error('The preview server did not start.');
  }
  return () => server.kill();
}
