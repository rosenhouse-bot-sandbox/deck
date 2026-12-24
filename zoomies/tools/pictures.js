// Takes the picture of each track that the menus show, into src/tracks.
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { openStage, startStage } from '../e2e/stage.js';
import { LEVELS } from '../src/levels.js';

const SIZE = { width: 640, height: 480 };
// A pack of racers looks best here on each track, as a fraction of a lap.
const SPOTS = { circuit: 0.055, dunes: 0.44, lagoon: 0.06, peaks: 0.44, stars: 0.235, candy: 0.335, jungle: 0.775, reef: 0.72, spooky: 0.44, rainbow: 0.72 };
const PACK = [
  { along: 0, across: -1, boost: 2 },
  { along: 7, across: 3 },
  { along: 11, across: -3.5 },
  { along: 17, across: 1.5 },
  { along: 21, across: -5 },
  { along: 26, across: 5 },
];

const stopStage = await startStage();
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const { page } = await openStage(browser, SIZE);
for (const { id } of LEVELS) {
  const url = await page.evaluate(
    ([id, spot, pack]) => {
      const stage = setStage(id);
      const { race } = stage;
      const start = race.track.n * spot;
      race.racers.forEach((racer, i) => {
        const { along, across, ...state } = pack[i];
        const s = start + along;
        const at = game.pointAt(race.track, s, across);
        Object.assign(racer, at, { slide: at.heading, s, index: Math.round(s), offset: across, lane: across, speed: 36, ...state });
      });
      for (let i = 0; i < 36; i++) stage.drive();
      stage.look();
      stage.view.dispose();
      return document.querySelector('canvas').toDataURL('image/webp', 0.8);
    },
    [id, SPOTS[id], PACK],
  );
  await writeFile(new URL(`../src/tracks/${id}.webp`, import.meta.url), Buffer.from(url.split(',')[1], 'base64'));
}
await browser.close();
await stopStage();
