import { createServer } from 'vite';

const PAGE = '<!doctype html><body data-input="pad"><canvas></canvas><div id="ui"></div>';

// Serves the source modules, so a test can put a race in any state and look at it.
export async function startStage() {
  const page = {
    name: 'stage',
    configureServer({ middlewares }) {
      middlewares.use('/stage.html', (_, response) => response.end(PAGE));
    },
  };
  const server = await createServer({ plugins: [page], server: { port: 4174, strictPort: true }, logLevel: 'error' });
  await server.listen();
  return () => server.close();
}

export async function openStage(browser, viewport) {
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('http://localhost:4174/stage.html');
  await page.evaluate(async () => {
    const names = ['themes', 'levels', 'race', 'vehicles', 'view', 'ui', 'layout', 'track', 'ai', 'touch'];
    const modules = await Promise.all([...names.map((name) => import(`/src/${name}.js`)), import('/src/style.css')]);
    window.game = Object.assign({}, ...modules);
    window.renderer = game.createRenderer(document.querySelector('canvas'));

    const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const COLORS = [0xff4d4d, 0x3d8bff, 0xffd23d, 0x4ddb6a, 0xb06bff, 0xff8c2e];

    // Sets up a race on the go, with `players` people in it.
    window.setStage = (levelId, players = 1) => {
      Math.random = seeded(7);
      const level = game.LEVELS.find(({ id }) => id === levelId);
      const track = game.trackFor(level);
      const entrants = COLORS.map((color, i) => ({ human: i < players, name: `P${i + 1}`, color, pad: i }));
      const race = game.createRace({ track, level, entrants, rng: seeded(3) });
      const view = game.createRaceView(race);
      const stage = {
        race,
        view,
        time: 0,
        step(inputs) {
          game.stepRace(race, inputs, 1 / 60);
          view.show(race.events);
          stage.time += 1 / 60;
          view.update(stage.time, 1 / 60);
        },
        // Runs the race for some seconds, with everyone standing still.
        wait(seconds) {
          for (let i = 0; i < Math.round(seconds * 60); i++) stage.step({});
        },
        // Runs one step of the race, with a bot at every wheel.
        drive() {
          stage.step(Object.fromEntries(race.racers.map((racer) => [racer.id, game.botInput(racer, track)])));
        },
        // Puts racer 0 on the track, away from everything else, and lets its camera catch up.
        place(s, offset = 0) {
          const spot = game.pointAt(track, s, offset);
          Object.assign(race.racers[0], spot, { slide: spot.heading, s, index: Math.round(s), offset, speed: 0 });
          stage.wait(1.5);
        },
        render(draw) {
          view.update(stage.time, 0);
          view.render(Object.assign(Object.create(renderer), { render: draw }), game.viewports(players));
        },
        get scene() {
          let seen;
          stage.render((scene) => (seen = scene));
          return seen;
        },
        // Leaves things with the name `without` out of the picture, or all but those with the name `only`.
        look(without, only) {
          stage.render((scene, camera) => {
            const left = [];
            scene.traverseVisible((object) => {
              const drawn = object.isMesh || object.isPoints || object.isSprite;
              if (only ? drawn && object.name !== only : without && object.name === without) left.push(object);
            });
            for (const object of left) object.visible = false;
            renderer.render(scene, camera);
            for (const object of left) object.visible = true;
          });
          const gl = renderer.getContext();
          const { drawingBufferWidth: width, drawingBufferHeight: height } = gl;
          const pixels = new Uint8Array(width * height * 4);
          gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          return pixels;
        },
      };
      stage.wait(game.COUNTDOWN + 0.1);
      return stage;
    };

    // The share of pixels that differ between two pictures.
    window.difference = (a, b) => {
      let count = 0;
      for (let i = 0; i < a.length; i += 4) {
        if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 30) count++;
      }
      return count / (a.length / 4);
    };
  });
  return { page, errors };
}
