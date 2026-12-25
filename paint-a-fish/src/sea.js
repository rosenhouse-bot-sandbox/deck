import { createCanvas } from './art.js';
import { createBubbles } from './bubbles.js';
import { ARRIVAL, JOURNEY_TIME, PIPE_RADIUS, PIPE_Y, journeyAt, openPipeAt, pipeAt } from './journey.js';
import { createRenderer } from './renderer.js';
import { PIVOT, fishRibbon, flatRibbon, pipeRibbon, plantRibbon, swimmerRibbon } from './ribbons.js';
import { SCENES, pipePicture } from './scenery.js';
import { createSchool } from './school.js';
import { FRAME, VIEWS, studioAt, studioGlass, tankGlass, viewBetween } from './view.js';

const MAX_SHARPNESS = 2;
const PAN_TIME = 1.5;
const VENT_TIME = 2.5;
const FLAKES = ['#ff6a4d', '#ffd23d', '#7fe08a', '#ff9ad5'];
const PIPE_Z = 1.1;
const RING_WIDTH = 0.1;
const SCENERY_FOG = 0.5;
const FISH_FOG = 0.28;

const dot = (paint) => {
  const canvas = createCanvas(64, 64);
  const ctx = canvas.getContext('2d');
  ctx.beginPath();
  ctx.arc(32, 32, 28, 0, Math.PI * 2);
  paint(ctx);
  return canvas;
};
const bubblePicture = dot((ctx) => {
  ctx.fillStyle = 'rgb(255 255 255 / 0.28)';
  ctx.strokeStyle = 'rgb(255 255 255 / 0.8)';
  ctx.lineWidth = 4;
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.ellipse(23, 22, 7, 5, -0.7, 0, Math.PI * 2);
  ctx.fill();
});
const flakePictures = FLAKES.map((color) =>
  dot((ctx) => {
    ctx.fillStyle = color;
    ctx.fill();
  }),
);

// Draws the ring where the pipe goes through a wall.
function collarPicture() {
  const canvas = createCanvas(32, 256);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [at, color] of [[0, '#8f9ab8'], [0.2, '#dfe5f4'], [0.32, '#ffffff'], [0.45, '#cdd5e8'], [1, '#6d7896']]) ctx.fillStyle.addColorStop(at, color);
  ctx.beginPath();
  ctx.roundRect(1, 1, 30, 254, 12);
  ctx.fill();
  return canvas;
}

// Draws the end of the pipe: `back` is the dark inside, which a fish covers, and `front` is the rim, which covers the fish.
function mouthPictures() {
  const [width, height] = [160, 512];
  const draw = (paint) => {
    const canvas = createCanvas(width, height);
    paint(canvas.getContext('2d'));
    return canvas;
  };
  const oval = (ctx, inset, ...arc) => {
    ctx.beginPath();
    ctx.ellipse(width / 2, height / 2, width / 2 - inset, height / 2 - inset, 0, ...arc);
  };
  const rim = (ctx, ...arc) => {
    oval(ctx, 16, ...arc);
    ctx.lineWidth = 30;
    ctx.strokeStyle = '#e8683f';
    ctx.stroke();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#ffb08f';
    ctx.stroke();
  };
  return {
    back: draw((ctx) => {
      oval(ctx, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#4a2413';
      ctx.fill();
      rim(ctx, 0, Math.PI * 2);
    }),
    // The pipe itself covers the fish up to this half of the rim.
    front: draw((ctx) => {
      const pipe = pipePicture();
      ctx.drawImage(pipe, 0, 0, 8, pipe.height, 0, 19, width / 2, height - 38);
      ctx.globalCompositeOperation = 'destination-out';
      oval(ctx, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      rim(ctx, Math.PI / 2, (Math.PI * 3) / 2);
    }),
  };
}

// Runs the view of the tank with its fish, and of the studio next to it, a second tank where a child paints them.
export function createSea(canvas, { onEat = () => {}, reducedMotion = () => false } = {}) {
  const renderer = createRenderer(canvas);
  const school = createSchool();
  const { bubbles, blow, step: stepBubbles } = createBubbles();
  const mouth = mouthPictures();
  const collar = collarPicture();
  let width = 1;
  let time = 0;
  let vent = 0;
  let here = 'tank';
  let pan = { from: VIEWS.tank, t: 1 };
  let journey = null;
  let resized = false;

  // Only the fish in the tank keep their pictures, because the pictures of all fish could fill the memory.
  const pictures = new Map();
  async function load(fish) {
    const entry = { picture: null };
    pictures.set(fish, entry);
    try {
      entry.picture = await fish.load();
    } catch (error) {
      console.warn(error);
      school.remove(fish);
    }
  }
  function pictureOf(fish) {
    if (!pictures.has(fish)) load(fish);
    return pictures.get(fish).picture;
  }
  function forgetAbsentFish() {
    const present = new Set(school.swimmers.map(({ fish }) => fish)).add(journey?.fish);
    for (const [fish, { picture }] of pictures) {
      if (present.has(fish)) continue;
      renderer.forget(picture);
      pictures.delete(fish);
    }
  }

  const view = () => (journey && !journey.arrived ? journey.now.view : viewBetween(pan.from, VIEWS[here], pan.t, width));

  function resize() {
    if (!canvas.clientHeight) return;
    const sharpness = Math.min(devicePixelRatio, MAX_SHARPNESS);
    canvas.width = Math.round(canvas.clientWidth * sharpness);
    canvas.height = Math.round(canvas.clientHeight * sharpness);
    width = canvas.width / canvas.height;
    school.resize(width);
  }
  resize();
  // A new size clears the canvas, so it waits for the next frame.
  new ResizeObserver(() => (resized = true)).observe(canvas);

  // Turns pixels on the page into a place in the sea in front of the camera.
  function toSea(x, y) {
    const half = canvas.clientHeight / 2;
    return { x: (x - canvas.clientWidth / 2) / half, y: 1 - y / half };
  }

  function arrive() {
    const { fish, now } = journey;
    journey.arrived = true;
    const swimmer = school.add(fish, { x: now.fish.x, y: now.fish.y, z: 1, yaw: 0, speed: 1.5, target: { x: -width * 0.4, y: 0.1, z: 0.8 } });
    swimmer.patience = 4;
    blow(width - 0.5, PIPE_Y, 26, 0.22);
    journey.onArrive();
  }

  function stepJourney(dt) {
    journey.time += dt;
    journey.now = journeyAt(journey.time, { from: journey.from, length: journey.fish.species.length, width });
    if (!journey.arrived && journey.time >= ARRIVAL) arrive();
    if (journey.time >= JOURNEY_TIME) journey = null;
  }

  function step(dt) {
    time += dt;
    if (pan.t < 1) {
      pan.t = Math.min(1, pan.t + dt / PAN_TIME);
      if (pan.t === 1) pan.onArrive();
    }
    if (journey) stepJourney(dt);
    for (const flake of school.step(dt)) {
      blow(flake.x, flake.y, 3, 0.02);
      onEat();
    }
    stepBubbles(dt);
    forgetAbsentFish();
    vent -= dt;
    if (vent < 0) {
      vent = VENT_TIME;
      blow(-width + 0.72, -0.4, 4, 0.03);
      blow(width - 0.42, -0.5, 3, 0.03);
      blow(studioAt(width) + width - 0.35, -0.6, 3, 0.03);
    }
  }

  // Lists the pipe with its ends inside the tank and the studio, and the painted fish that enters it.
  function pipeItems() {
    const { pipe, fish } = journey?.now ?? { pipe: pipeAt(width) };
    const end = { y: PIPE_Y, width: PIPE_RADIUS * 0.66, height: PIPE_RADIUS * 2.16 };
    const ends = (z, picture) => [
      { z, picture, points: flatRibbon({ x: pipe.to, ...end }) },
      { z, picture, points: flatRibbon({ x: pipe.from, ...end }).map((point) => ({ ...point, u: 1 - point.u })) },
    ];
    const items = [...ends(0.9, mouth.back), ...ends(PIPE_Z, mouth.front)];
    items.push(pipeBody({ from: pipe.from + end.width * 0.48, to: pipe.to - end.width * 0.48, bulge: pipe.bulge }));
    if (journey && !journey.arrived) {
      const { species } = journey.fish;
      // The painting is flat, so the fish starts to swim little by little.
      const swimming = { x: fish.x, y: fish.y, yaw: 0, beat: time * 14, effort: Math.min(1, journey.time / 0.4) };
      items.push({ z: 1, picture: pictureOf(journey.fish), points: fishRibbon(swimming, fish.length, species.height / species.width) });
    }
    return items;
  }

  const pipeBody = (body) => ({ z: PIPE_Z - 0.01, picture: pipePicture(), points: pipeRibbon({ y: PIPE_Y, radius: PIPE_RADIUS, ...body }), repeats: true });

  // Lists everything that moves, with places counted from the middle of the tank.
  function movingItems() {
    const items = pipeItems();
    for (const swimmer of school.swimmers) {
      const picture = pictureOf(swimmer.fish);
      if (picture) items.push({ z: swimmer.z, picture, points: swimmerRibbon(swimmer), fog: FISH_FOG * (1 - swimmer.z) });
    }
    for (const { x, y, hue } of school.flakes) items.push({ z: 0.9, picture: flakePictures[hue], points: flatRibbon({ x, y, width: 0.035, height: 0.035 }) });
    for (const { x, y, size } of bubbles) items.push({ z: 0.97, picture: bubblePicture, points: flatRibbon({ x, y, width: size, height: size }) });
    return items;
  }

  // Far things follow the camera a little, so they seem to be behind the glass.
  const nearness = (z) => 0.8 + 0.2 * z;

  function sceneryItems(name, camera) {
    const { dunes, pieces } = SCENES[name];
    return [
      ...dunes.map(({ z, ...dune }) => ({ z, dune: { ...dune, camera: camera * nearness(z) } })),
      ...pieces.map(({ picture, z, at }) => {
        const points = plantRibbon(at(width), time);
        return { z, picture: picture(), points: moved(points, camera * nearness(z)), upright: true, fog: SCENERY_FOG * (1 - z) };
      }),
    ];
  }

  const moved = (points, by) => points.map((point) => ({ ...point, x: point.x - by }));

  const toVector = ({ x, width, height }) => [x, width, height];

  function draw() {
    const { at, zoom } = view();
    const x = at * studioAt(width);
    const reach = width / zoom + 0.6;
    const isInView = ({ dune, points }) => dune || points.some(({ x }) => Math.abs(x) < reach);
    const moving = movingItems().map((item) => ({ ...item, points: moved(item.points, x) }));
    // The scenes meet between the tank and the studio, where the room covers them.
    const middle = Math.max(-1, Math.min(1, ((studioAt(width) / 2 - x) * zoom) / width));
    const scenes = [
      { name: 'tank', from: -1, to: middle },
      { name: 'studio', from: middle, to: 1 },
    ].filter(({ from, to }) => from < to);
    renderer.draw({
      width,
      zoom,
      time,
      scenes: scenes.map(({ name, ...sides }) => {
        const camera = x - VIEWS[name].at * studioAt(width);
        const layers = [...sceneryItems(name, camera), ...moving].filter(isInView).sort((a, b) => a.z - b.z);
        return { ...sides, camera, water: SCENES[name].water, layers };
      }),
      room: (at > 0 || zoom < 1) && {
        camera: x,
        frame: FRAME,
        tank: toVector(tankGlass(width)),
        studio: toVector(studioGlass(width)),
        layers: openPipe(x),
      },
    });
  }

  function openPipe(x) {
    const { from, to } = openPipeAt(width);
    const ring = { y: PIPE_Y, width: RING_WIDTH, height: PIPE_RADIUS * 2.3 };
    const items = [
      pipeBody({ from, to, bulge: journey?.now.pipe.bulge }),
      ...[from + RING_WIDTH / 2, to - RING_WIDTH / 2].map((side) => ({ picture: collar, points: flatRibbon({ x: side, ...ring }) })),
    ];
    return items.map((item) => ({ ...item, points: moved(item.points, x) }));
  }

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    if (resized) resize();
    resized = false;
    step(Math.min(0.05, (now - last) / 1000));
    last = now;
    draw();
  }
  requestAnimationFrame(frame);

  return {
    // Takes a fish, `{ species, load }`, where `load` returns a promise of its picture, a canvas.
    add: school.add,
    // Moves the view to the `tank` or the `studio`, and calls back when it is there.
    lookAt(name, onArrive = () => {}) {
      const isThere = here === name && pan.t === 1;
      pan = { from: view(), t: reducedMotion() || isThere ? 1 : 0, onArrive };
      here = name;
      if (pan.t === 1) onArrive();
    },
    // Sends a painted fish through the pipe, from its place on the page, `rect`. Calls back when it is in the tank.
    release(fish, picture, rect, onArrive) {
      pictures.set(fish, { picture });
      const { x, y } = toSea(rect.x + rect.width * PIVOT, rect.y + rect.height / 2);
      const from = { x, y, length: (rect.width / canvas.clientHeight) * 2 };
      here = 'tank';
      if (reducedMotion()) {
        school.add(fish, { x: 0, y: 0, z: 1 });
        return onArrive();
      }
      journey = { fish, from, onArrive, time: 0, now: journeyAt(0, { from, length: fish.species.length, width }) };
    },
    // Plays with whatever is at a point of the tank on the page. Returns `fish` or `food`.
    touch(pageX, pageY) {
      const { x, y } = toSea(pageX, pageY);
      const swimmer = school.at(x, y);
      if (!swimmer) {
        school.feed(x, y);
        return 'food';
      }
      school.loop(swimmer);
      blow(swimmer.x, swimmer.y, 8, 0.12);
      return 'fish';
    },
  };
}
