// Draws the pictures of the game into public.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { launch } from '../e2e/browser.js';
import { SCENES } from '../src/scenes/index.js';
import hood from './art/places/hood.js';
import { advert, medal, things } from './art/things.js';

// Headings are in degrees.
const MODELS = {
  'car-side': { model: 'car', color: 'red', heading: 90, width: 150, height: 74, left: 62, bottom: 12 },
  'car-red': { model: 'car', color: 'red', heading: 0, width: 106, height: 84, left: 34, bottom: 34 },
  'car-chains': { model: 'car', color: 'red', heading: 90, lit: ['chains'], width: 150, height: 74, left: 62, bottom: 12 },
  'car-yellow': { model: 'car', color: 'yellow', heading: 90, width: 150, height: 74, left: 62, bottom: 12 },
  'car-blue': { model: 'car', color: 'blue', heading: -90, width: 150, height: 74, left: 62, bottom: 12 },
  people: { model: 'farmer', heading: -130, width: 104, height: 124, left: 36, bottom: 14 },
  ambulance: { model: 'ambulance', heading: 90, lit: ['flash'], width: 190, height: 116, left: 78, bottom: 14 },
  bus: { model: 'bus', heading: -90, lit: ['sign', 'flash'], width: 250, height: 104, left: 96, bottom: 14 },
};
const MEDAL_SIZE = 192;
const ICONS = { 'icon-512': 512, 'icon-192': 192, 'apple-touch-icon': 180 };

const root = new URL('../', import.meta.url);
const browser = await launch();
const font = await readFile(new URL('node_modules/@fontsource/overpass/files/overpass-latin-800-normal.woff2', root), 'base64');

async function shoot(page, art, width, height) {
  await page.setViewportSize({ width, height });
  await page.setContent(`<style>@font-face { font-family: Overpass; font-weight: 800; src: url(data:font/woff2;base64,${font}) } body { margin: 0 } svg { display: block }</style>${art}`);
  await page.evaluate(() => document.fonts.ready);
  return page.screenshot({ omitBackground: true });
}

async function saveWebp(page, name, picture, quality) {
  const bytes = await page.evaluate(
    async ([base64, quality]) => {
      const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      canvas.getContext('2d').drawImage(bitmap, 0, 0);
      return new Uint8Array(await (await canvas.convertToBlob({ type: 'image/webp', quality })).arrayBuffer()).toBase64();
    },
    [picture.toString('base64'), quality],
  );
  await writeFile(new URL(`public/${name}.webp`, root), bytes, 'base64');
}

for (const folder of ['places', 'things']) await mkdir(new URL(`public/${folder}/`, root), { recursive: true });
const posters = await browser.newPage({ deviceScaleFactor: 2 });
for (const { picture } of SCENES) {
  const { default: draw } = await import(`./art/places/${picture}.js`);
  await saveWebp(posters, `places/${picture}`, await shoot(posters, draw(), 1180, 844), 0.86);
  await saveWebp(posters, `things/stop-${picture}`, await shoot(posters, medal(picture, draw(), MEDAL_SIZE), MEDAL_SIZE, MEDAL_SIZE), 0.9);
}
const small = await browser.newPage({ deviceScaleFactor: 3 });
for (const [name, { art, width, height }] of Object.entries(things)) await saveWebp(small, `things/${name}`, await shoot(small, art, width, height), 0.92);

const server = await createServer({ root: root.pathname, server: { port: 4180 } });
await server.listen();
await small.goto('http://localhost:4180/tools/models.html');
await small.waitForSelector('[data-ready]', { state: 'attached' });
for (const [name, model] of Object.entries(MODELS)) {
  await small.evaluate((model) => window.drawModel(model), model);
  await saveWebp(small, `things/${name}`, await small.locator('canvas').screenshot({ omitBackground: true }), 0.92);
}
await server.close();

const car = await readFile(new URL('public/things/car-side.webp', root), 'base64');
const plain = await browser.newPage();
const save = async (name, width, height, view) => writeFile(new URL(`public/${name}.png`, root), await shoot(plain, advert(hood(), `data:image/webp;base64,${car}`, { ...view, width, height }), width, height));
await save('cover', 640, 400, { x: 330, y: 112, across: 780, carWidth: 290 });
for (const [name, size] of Object.entries(ICONS)) await save(name, size, size, { x: 385, y: 108, across: 480, carWidth: 370 });
await browser.close();
