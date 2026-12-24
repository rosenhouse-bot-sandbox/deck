import { cpSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));

rmSync(path('dist'), { recursive: true, force: true });
cpSync(path('src'), path('dist'), { recursive: true });
cpSync(path('public'), path('dist'), { recursive: true });
for (const file of ['dist/emulators.js', 'dist/wdosbox.js', 'dist/wdosbox.wasm', 'dist/wlibzip.js', 'dist/wlibzip.wasm', 'LICENSE']) {
  cpSync(path(`node_modules/emulators/${file}`), path(`dist/emu/${file.replace('dist/', '')}`));
}
