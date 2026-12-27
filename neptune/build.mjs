import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));

rmSync(path('dist'), { recursive: true, force: true });
cpSync(path('src'), path('dist'), { recursive: true });
cpSync(path('public'), path('dist'), { recursive: true });
for (const file of ['dist/emulators.js', 'dist/wdosbox.js', 'dist/wdosbox.wasm', 'dist/wlibzip.js', 'dist/wlibzip.wasm', 'LICENSE']) {
  cpSync(path(`node_modules/emulators/${file}`), path(`dist/emu/${file.replace('dist/', '')}`));
}

const engine = path('dist/emu/wdosbox.js');
const notice = '// deck changed this file in December 2026. DOSBox sleeps on a timer, because Safari does not free the messages it would send.\n';
writeFileSync(engine, notice + readFileSync(engine, 'utf8').replace(':initMessageSyncSleep', ':initTimeoutSyncSleep'));
