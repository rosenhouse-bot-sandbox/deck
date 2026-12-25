import { createServer } from 'vite';
import { collectErrors } from './browser.js';

const PORT = 5100 + (process.pid % 800);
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
    // Lets time pass without drawing, as when the page is out of sight.
    window.sleep = (seconds) => (now += seconds * 1000);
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

    // Makes a fish that is easy to find in a picture, as nothing else in the sea has its color.
    window.magentaFish = (id = 'parrotfish', color = '#ff00ff') => {
      const species = speciesOf(id);
      const paint = () => {
        const ctx = drawPaint(species, 0.6);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, species.width, species.height);
        return ctx.canvas;
      };
      const fish = { species, loads: 0, load: async () => (fish.loads++, paint()) };
      return { fish, picture: paint() };
    };

    // Draws a frame, and returns the [red, green, blue] at each place on the page.
    window.colorsAt = (...places) => {
      run(0.04);
      const gl = document.querySelector('canvas').getContext('webgl2');
      return places.map(([x, y]) => {
        const pixel = new Uint8Array(4);
        gl.readPixels(x, gl.canvas.height - y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        return [...pixel.slice(0, 3)];
      });
    };

    // Draws a frame, and returns how many of its pixels are magenta, their middle, and the box around them.
    window.findMagenta = () => {
      run(0.04);
      const canvas = document.querySelector('canvas');
      const gl = canvas.getContext('webgl2');
      const { width, height } = canvas;
      const pixels = new Uint8Array(width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      const [xs, ys] = [[], []];
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] < 135 || pixels[i + 1] > 95 || pixels[i + 2] < 150) continue;
        xs.push((i / 4) % width);
        ys.push(height - Math.floor(i / 4 / width));
      }
      const middle = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;
      return { count: xs.length, x: middle(xs), y: middle(ys), left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
    };
  });
  return { page, errors };
}
