import { createServer } from 'vite';
import { collectErrors } from './browser.js';

const PORT = 6200 + (process.pid % 2000);
const PAGE = '<!doctype html><body style="margin:0"><canvas style="display:block;width:100vw;height:100vh"></canvas>';

// Serves the source modules, so that a test can run the sea at its own pace and look at it.
export async function startStage() {
  const page = {
    name: 'stage',
    configureServer({ middlewares }) {
      middlewares.use('/stage.html', (_, response) => response.end(PAGE));
    },
  };
  const server = await createServer({ plugins: [page], server: { port: PORT, strictPort: true }, logLevel: 'error' });
  await server.listen();
  return () => server.close();
}

export async function openStage(browser, viewport) {
  const page = await browser.newPage({ viewport });
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    let now = 0;
    let frame;
    performance.now = () => now;
    window.requestAnimationFrame = (callback) => (frame = callback);
    // Runs the sea for some seconds.
    window.run = (seconds) => {
      for (let i = 0; i < Math.round(seconds * 25); i++) frame((now += 40));
    };
    const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    Math.random = seeded(7);
  });
  await page.goto(`http://localhost:${PORT}/stage.html`);
  await page.evaluate(async () => {
    const [{ SPECIES, speciesOf }, art, { createSea }] = await Promise.all(
      ['/src/species/index.js', '/src/art.js', '/src/sea.js'].map((path) => import(path)),
    );
    Object.assign(window, { SPECIES, speciesOf, ...art });
    window.eaten = 0;
    window.setSea = (options) => (window.sea = createSea(document.querySelector('canvas'), { onEat: () => window.eaten++, ...options }));

    // A fish that is easy to find in a picture, as nothing else in the sea has its color.
    window.magentaFish = (id = 'parrotfish') => {
      const species = speciesOf(id);
      const ctx = drawPaint(species, 0.6);
      ctx.fillStyle = '#ff00ff';
      ctx.fillRect(0, 0, species.width, species.height);
      const fish = { species, loads: 0, load: async () => (fish.loads++, ctx.canvas) };
      return { fish, picture: ctx.canvas };
    };

    // Draws a frame, and returns how many of its pixels are magenta and their middle, on the page.
    window.findMagenta = () => {
      run(0.04);
      const canvas = document.querySelector('canvas');
      const gl = canvas.getContext('webgl2');
      const { width, height } = canvas;
      const pixels = new Uint8Array(width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      const found = { count: 0, x: 0, y: 0 };
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] < 135 || pixels[i + 1] > 95 || pixels[i + 2] < 150) continue;
        found.count++;
        found.x += (i / 4) % width;
        found.y += height - Math.floor(i / 4 / width);
      }
      return { count: found.count, x: found.x / found.count, y: found.y / found.count };
    };
  });
  return { page, errors };
}
