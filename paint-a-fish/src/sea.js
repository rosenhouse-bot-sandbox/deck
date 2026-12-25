import { createCanvas } from './art.js';
import { createBubbles } from './bubbles.js';
import { ARRIVAL, JOURNEY_TIME, PIPE_RADIUS, PIPE_Y, journeyAt, studioAt } from './journey.js';
import { createRenderer } from './renderer.js';
import { PIVOT, fishRibbon, flatRibbon, pipeRibbon, plantRibbon, swimmerRibbon } from './ribbons.js';
import { DUNES, SCENERY, pipePicture } from './scenery.js';
import { createSchool } from './school.js';

const MAX_SHARPNESS = 2;
const PAN_TIME = 0.9;
const VENT_TIME = 2.5;
const FLAKES = ['#ff6a4d', '#ffd23d', '#7fe08a', '#ff9ad5'];
const PIPE_Z = 1.1;
const SCENERY_FOG = 0.5;
const FISH_FOG = 0.28;

const smooth = (t) => t * t * (3 - 2 * t);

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

// Runs the view of the sea: the tank with its fish, and next to it the studio, where a child paints them.
export function createSea(canvas, { onEat = () => {}, reducedMotion = () => false } = {}) {
  const renderer = createRenderer(canvas);
  const school = createSchool();
  const { bubbles, blow, step: stepBubbles } = createBubbles();
  const mouth = mouthPictures();
  let width = 1;
  let time = 0;
  let vent = 0;
  let here = 'tank';
  let pan = { from: 0, t: 1 };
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

  const place = (name) => (name === 'studio' ? studioAt(width) : 0);

  const camera = () => {
    if (journey && !journey.arrived) return journey.now.camera;
    return pan.t < 1 ? pan.from + (place(here) - pan.from) * smooth(pan.t) : place(here);
  };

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
    pan.t = Math.min(1, pan.t + dt / PAN_TIME);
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

  function showJourney(show, at) {
    const { pipe, fish } = journey.now;
    const end = { y: PIPE_Y, width: PIPE_RADIUS * 0.66, height: PIPE_RADIUS * 2.16 };
    const showEnds = (z, picture) => {
      show(z, { picture, points: flatRibbon({ x: pipe.to, ...end }) });
      show(z, { picture, points: flatRibbon({ x: pipe.from, ...end }).map((point) => ({ ...point, u: 1 - point.u })) });
    };
    showEnds(1.05, mouth.back);
    if (!journey.arrived) {
      const { species } = journey.fish;
      const swimming = { x: fish.x, y: fish.y, yaw: 0, beat: time * 14 };
      show(1.07, { picture: pictureOf(journey.fish), points: fishRibbon(swimming, fish.length, species.height / species.width) });
    }
    const body = { from: pipe.from + end.width * 0.48, to: pipe.to - end.width * 0.48, y: PIPE_Y, radius: PIPE_RADIUS, bulge: pipe.bulge };
    const points = pipeRibbon(body, at - width - 0.1, at + width + 0.1);
    if (points.length) show(PIPE_Z, { picture: pipePicture(), points, repeats: true });
    showEnds(PIPE_Z, mouth.front);
  }

  // Lists what is in view, from back to front.
  function layers() {
    const at = camera();
    const list = [];
    const show = (z, item, distance = 1) => {
      for (const point of item.points) point.x -= at * distance;
      if (item.points.some(({ x }) => Math.abs(x) < width + 0.6)) list.push({ z, ...item });
    };
    const nearness = (z) => 0.5 + 0.6 * z;
    for (const { z, ...dune } of DUNES) list.push({ z, dune: { ...dune, camera: at * nearness(z) } });
    for (const { picture, z, at: standing, place: home } of SCENERY) {
      const distance = nearness(z);
      const piece = standing(width);
      piece.x += place(home) * distance;
      show(z, { picture: picture(), points: plantRibbon(piece, time), upright: true, fog: SCENERY_FOG * (1 - z) }, distance);
    }
    for (const swimmer of school.swimmers) {
      const picture = pictureOf(swimmer.fish);
      if (picture) show(swimmer.z, { picture, points: swimmerRibbon(swimmer), fog: FISH_FOG * (1 - swimmer.z) });
    }
    for (const { x, y, hue } of school.flakes) show(0.9, { picture: flakePictures[hue], points: flatRibbon({ x, y, width: 0.035, height: 0.035 }) });
    for (const { x, y, size } of bubbles) show(0.97, { picture: bubblePicture, points: flatRibbon({ x, y, width: size, height: size }) });

    if (journey) showJourney(show, at);
    return list.sort((a, b) => a.z - b.z);
  }

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    if (resized) resize();
    resized = false;
    step(Math.min(0.05, (now - last) / 1000));
    last = now;
    renderer.draw({ camera: camera(), time, layers: layers() });
  }
  requestAnimationFrame(frame);

  return {
    // Takes a fish, `{ species, load }`, where `load` returns a promise of its picture, a canvas.
    add: school.add,
    lookAt(name, atOnce = reducedMotion()) {
      pan = { from: camera(), t: atOnce ? 1 : 0 };
      here = name;
    },
    // Sends a painted fish through the pipe, from its place on the page, `rect`. Calls back when it is in the tank.
    release(fish, picture, rect, onArrive) {
      pictures.set(fish, { picture });
      const { x, y } = toSea(rect.x + rect.width * PIVOT, rect.y + rect.height / 2);
      const from = { x: x + studioAt(width), y, length: (rect.width / canvas.clientHeight) * 2 };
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
