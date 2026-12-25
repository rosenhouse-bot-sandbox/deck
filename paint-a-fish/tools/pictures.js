// Takes the pictures of the game for the hub and the Home Screen, into public.
import { writeFile } from 'node:fs/promises';
import { launch } from '../e2e/browser.js';
import { openStage, startStage } from '../e2e/stage.js';

const ICONS = { 'icon-512': 512, 'icon-192': 192, 'apple-touch-icon': 180 };
// Each fish has stripes of paint along it, from its back to its belly.
const COATS = [
  { id: 'angelfish', colors: ['purple', 'pink', 'yellow', 'pink', 'purple'], brush: 'spots', dots: 'white', x: -0.88, y: 0.06, z: 0.95, yaw: 0 },
  { id: 'parrotfish', colors: ['red', 'orange', 'yellow', 'green', 'sky', 'purple'], brush: 'small', dots: 'yellow', x: -0.08, y: -0.12, z: 1, yaw: 0 },
  { id: 'porcupinefish', colors: ['sky', 'green', 'yellow'], brush: 'spots', dots: 'pink', x: 0.24, y: 0.18, z: 0.45, yaw: Math.PI },
  { id: 'seahorse', colors: ['pink', 'red', 'orange'], brush: 'stripes', dots: 'yellow', x: -0.42, y: -0.42, z: 0.6, yaw: Math.PI },
  { id: 'drum', colors: ['blue', 'sky', 'green'], brush: 'scales', dots: 'yellow', x: 0.26, y: -0.5, z: 0.35, yaw: Math.PI },
];

const COVER = { x: 0, y: 190, width: 640, height: 400 };

const save = async (name, clip) => writeFile(new URL(`../public/${name}.png`, import.meta.url), await page.screenshot({ clip }));

const stopStage = await startStage();
const browser = await launch();
const { page } = await openStage(browser, { width: 960, height: 600 });
await page.evaluate(async (coats) => {
  const [{ createPainting }, { BRUSHES, COLORS }] = await Promise.all(['/src/painting.js', '/src/brushes.js'].map((path) => import(path)));
  const find = (list, id) => list.find((item) => item.id === id);
  window.painted = ({ id, colors, brush, dots }) => {
    const species = speciesOf(id);
    const painting = createPainting(species);
    const across = (y, color, kind) => {
      const move = painting.stroke(find(COLORS, color), kind);
      for (const x of [0, species.width]) move({ x, y });
    };
    colors.forEach((color, i) => across(((i + 0.5) * species.height) / colors.length, color, { radius: species.height / colors.length / 1.6 }));
    across(species.height * 0.5, dots, find(BRUSHES, brush));
    return { species, picture: painting.picture() };
  };
  setSea();
  for (const { x, y, z, yaw, ...coat } of coats) {
    const { species, picture } = painted(coat);
    sea.add({ species, load: async () => picture }, { x, y, z, yaw, target: { x: yaw ? 1.6 : -1.6, y, z } });
  }
  run(0.04);
  await Promise.resolve();
  run(0.3);
}, COATS);
await save('cover', COVER);

for (const [name, size] of Object.entries(ICONS)) {
  await page.setViewportSize({ width: size, height: size });
  await page.evaluate(
    ([coat, size]) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
      canvas.style.display = 'block';
      const ctx = canvas.getContext('2d');
      ctx.scale(size / 512, size / 512);
      const water = ctx.createLinearGradient(0, 0, 0, 512);
      water.addColorStop(0, '#9be9ff');
      water.addColorStop(1, '#1f7fd6');
      ctx.fillStyle = water;
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = ctx.strokeStyle = 'rgb(255 255 255 / 0.6)';
      ctx.lineWidth = 6;
      for (const [x, y, r] of [[120, 130, 26], [172, 82, 15], [94, 74, 12]]) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      const { picture } = painted(coat);
      ctx.translate(256, 282);
      ctx.rotate(0.12);
      ctx.drawImage(picture, -205, (-205 * picture.height) / picture.width, 410, (410 * picture.height) / picture.width);
      document.body.replaceChildren(canvas);
    },
    [COATS[1], size],
  );
  await save(name);
}
await browser.close();
await stopStage();
