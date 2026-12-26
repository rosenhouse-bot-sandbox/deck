import { createCanvas } from './art.js';
import { createBubbles } from './bubbles.js';
import { ARRIVAL, JOURNEY_TIME, PIPE_RADIUS, PIPE_Y, journeyAt, pipeAt } from './journey.js';
import { createLook } from './look.js';
import { createRenderer } from './renderer.js';
import { PIVOT, fishRibbon, flatRibbon, pipeRibbon, plantRibbon, swellAt, swimmerRibbon } from './ribbons.js';
import { FURNITURE, SCENES, pipePicture } from './scenery.js';
import { createSchool, scaleAt } from './school.js';
import { GLASS, PLACES, homesAt, mix, reachOf, viewAt, wallAt } from './view.js';

const MAX_SHARPNESS = 2;
const PAN_TIME = 2;
const VENT_TIME = 2.5;
const FLAKES = ['#ff6a4d', '#ffd23d', '#7fe08a', '#ff9ad5'];
const PIPE_Z = 1.1;
const RING_WIDTH = 0.12;
const RING_HEIGHT = PIPE_RADIUS * 2.3;
const TANK_BUBBLE_SCALE = 0.6;
// Things at the back of a tank follow the camera by this part, as behind glass.
const PARALLAX = 0.2;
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
  const look = createLook({ reducedMotion });
  const tankBubbles = createBubbles();
  const studioBubbles = createBubbles();
  const mouth = mouthPictures();
  const collar = collarPicture();
  let width = 1;
  let time = 0;
  let vent = 0;
  let here = 'tank';
  let pan = { from: PLACES.tank, t: 1 };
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

  const place = () => (journey && !journey.arrived ? journey.now.place : mix(pan.from, PLACES[here], pan.t));

  function resize() {
    if (!canvas.clientHeight) return;
    const sharpness = Math.min(devicePixelRatio, MAX_SHARPNESS);
    canvas.width = Math.round(canvas.clientWidth * sharpness);
    canvas.height = Math.round(canvas.clientHeight * sharpness);
    width = canvas.width / canvas.height;
    school.resize(reachOf(width) + width);
    look.resize(reachOf(width), width);
  }
  resize();
  // A new size clears the canvas, so it waits for the next frame.
  new ResizeObserver(() => (resized = true)).observe(canvas);

  // Turns pixels on the page into units of the tank in front of the camera, counted from the middle of the view.
  function toView(x, y) {
    const half = canvas.clientHeight / 2;
    return { x: (x - canvas.clientWidth / 2) / half, y: 1 - y / half };
  }

  function arrive() {
    const { fish, now } = journey;
    const home = homesAt(width).studio;
    const [x, y] = [home.x + now.fish.x * home.size, home.y + now.fish.y * home.size];
    journey.arrived = true;
    const swimmer = school.add(fish, { x, y, z: 1, yaw: 0, speed: 1.1, growth: home.size / scaleAt(1), target: { x: -width * 0.4, y: 0.1, z: 0.8 } });
    swimmer.patience = 4;
    look.follow(swimmer);
    tankBubbles.blow(GLASS.tank(width).right - 0.2, y, 26, 0.12);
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
    if (place() === PLACES.tank) look.step(dt, school.swimmers);
    // Out of sight, the view goes back to the end with the pipe.
    if (place() >= PLACES.rooms) look.reset();
    for (const flake of school.step(dt)) {
      tankBubbles.blow(flake.x, flake.y, 3, 0.02);
      onEat();
    }
    tankBubbles.step(dt);
    studioBubbles.step(dt);
    forgetAbsentFish();
    vent -= dt;
    if (vent < 0) {
      vent = VENT_TIME;
      const { left, right } = GLASS.tank(width);
      tankBubbles.blow(left + 0.5, -0.55, 4, 0.03);
      tankBubbles.blow(right * 0.35, -0.62, 3, 0.03);
      studioBubbles.blow(width - 0.35, -0.6, 3, 0.03);
    }
  }

  const pipeNow = () => journey?.now.pipe ?? pipeAt(width);
  const pipeBody = (body) => ({ z: PIPE_Z - 0.01, picture: pipePicture(), points: pipeRibbon({ y: PIPE_Y, radius: PIPE_RADIUS, ...body }), repeats: true });

  // Lists the pipe with its ends, in units of the studio.
  function pipeItems() {
    const pipe = pipeNow();
    const end = { y: PIPE_Y, width: PIPE_RADIUS * 0.66, height: PIPE_RADIUS * 2.16 };
    const ends = (z, picture) => [
      { z, picture, points: flatRibbon({ x: pipe.to, ...end }) },
      { z, picture, points: flatRibbon({ x: pipe.from, ...end }).map((point) => ({ ...point, u: 1 - point.u })) },
    ];
    const body = pipeBody({ from: pipe.from + end.width * 0.48, to: pipe.to - end.width * 0.48, bulge: pipe.bulge });
    return [...ends(0.9, mouth.back), body, ...ends(PIPE_Z, mouth.front)];
  }

  const bubbleItems = ({ bubbles }, scale) =>
    bubbles.map(({ x, y, size }) => ({ z: 0.97, picture: bubblePicture, points: flatRibbon({ x, y, width: size * scale, height: size * scale }) }));

  function studioItems() {
    const items = [...pipeItems(), ...bubbleItems(studioBubbles, 1)];
    if (!journey || journey.arrived) return items;
    const { x, y, length } = journey.now.fish;
    const { species } = journey.fish;
    // The painting is flat, so the fish starts to swim little by little.
    const swimming = { x, y, yaw: 0, beat: time * 14, effort: Math.min(1, journey.time / 0.4) };
    return [...items, { z: 1, picture: pictureOf(journey.fish), points: fishRibbon(swimming, length, species.height / species.width) }];
  }

  function tankItems() {
    const items = [...studioToRooms(pipeItems()), ...bubbleItems(tankBubbles, TANK_BUBBLE_SCALE)];
    for (const swimmer of school.swimmers) {
      const picture = pictureOf(swimmer.fish);
      const away = 1 - swimmer.z;
      if (picture) items.push({ z: swimmer.z, away, picture, points: swimmerRibbon(swimmer), fog: FISH_FOG * away });
    }
    for (const { x, y, hue } of school.flakes) items.push({ z: 0.9, picture: flakePictures[hue], points: flatRibbon({ x, y, width: 0.03, height: 0.03 }) });
    return items;
  }

  // Turns units of the studio into units of the main tank.
  function studioToRooms(items) {
    const { x, y, size } = homesAt(width).studio;
    const toRooms = (point) => ({ ...point, x: x + point.x * size, y: y + point.y * size, nx: point.nx * size, ny: point.ny * size });
    return items.map((item) => ({ ...item, points: item.points.map(toRooms) }));
  }

  const standing = ({ picture, z, at }, room) => ({ z, picture: picture(), points: plantRibbon(at(room), time), upright: true });
  const sceneryItems = ({ dunes, pieces }, glass) => [
    ...dunes.map(({ z, ...dune }) => ({ z, away: 1 - z, dune })),
    ...pieces.map((piece) => ({ ...standing(piece, glass), away: 1 - piece.z, fog: SCENERY_FOG * (1 - piece.z) })),
  ];

  const nearness = (away) => 1 - PARALLAX * away;
  // Returns what is in the middle of the view along the main tank, at a depth `z`.
  const middleAt = (z) => look.x * nearness(1 - z);

  // Returns what the renderer needs to draw one of the tanks. An item is `away` from the glass by 0 to 1.
  function sceneOf(name, items, view) {
    const { x, y, size } = homesAt(width)[name];
    const camera = [(view.x - x) / size, (view.y - y) / size];
    const zoom = size / view.size;
    const layers = [...sceneryItems(SCENES[name], GLASS[name](width)), ...items].map(({ away = 0, ...item }) => ({ ...item, camera: [camera[0] * nearness(size * away), camera[1]] }));
    const isInView = ({ dune, points, camera }) => dune || points.some(({ x }) => Math.abs(x - camera[0]) < width / zoom + 0.6);
    return { camera, zoom, water: SCENES[name].water, layers: layers.filter(isInView).sort((a, b) => a.z - b.z) };
  }

  // Lists the pipe between the tanks, in units of the studio. It has a ring on each side of the wall, and goes through it.
  function openPipeItems() {
    const { bulge } = pipeNow();
    const { x: middle, size } = homesAt(width).studio;
    const toStudio = (x) => (x - middle) / size;
    const [tank, studio] = [GLASS.tank(width), GLASS.studio(width)];
    const [left, right] = wallAt(width);
    const pieces = [
      { from: toStudio(tank.right + tank.frame), to: toStudio(left) },
      { from: toStudio(right), to: studio.left - studio.frame },
    ];
    const ring = (x) => ({ picture: collar, points: flatRibbon({ x, y: PIPE_Y, width: RING_WIDTH, height: RING_HEIGHT * swellAt(x, bulge) }) });
    return pieces.flatMap(({ from, to }) => [pipeBody({ from, to, bulge }), ring(from + RING_WIDTH / 2), ring(to - RING_WIDTH / 2)]);
  }

  function roomOf(view) {
    const names = ['tank', 'studio'];
    const homes = homesAt(width);
    const [tank, studio] = names.map((name) => {
      const { x, y, size } = homes[name];
      const { left, right, height } = GLASS[name](width);
      return [x + ((left + right) / 2) * size, y, ((right - left) / 2) * size, height * size];
    });
    const camera = [view.x, view.y];
    const items = [...FURNITURE.map((piece) => standing(piece, width)), ...studioToRooms(openPipeItems())];
    return {
      camera,
      zoom: 1 / view.size,
      tank,
      studio,
      frames: names.map((name) => GLASS[name](width).frame * homes[name].size),
      wall: wallAt(width),
      layers: items.map((item) => ({ ...item, camera })),
    };
  }

  function draw() {
    const at = place();
    const view = viewAt(at, width, look.x);
    // The wall between the rooms covers the line between the scenes.
    const middle = Math.max(-1, Math.min(1, (wallAt(width)[0] - view.x) / view.size / width));
    const scenes = [];
    if (middle > -1) scenes.push({ from: -1, to: middle, ...sceneOf('tank', tankItems(), view) });
    if (middle < 1) scenes.push({ from: middle, to: 1, ...sceneOf('studio', studioItems(), view) });
    renderer.draw({ width, time, scenes, room: at > PLACES.tank && roomOf(view) });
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
      pan = { from: place(), t: reducedMotion() || isThere ? 1 : 0, onArrive };
      here = name;
      if (pan.t === 1) onArrive();
    },
    // Sends a painted fish through the pipe, from its place on the page, `rect`. Calls back when it is in the tank.
    release(fish, picture, rect, onArrive) {
      pictures.set(fish, { picture });
      const { x, y } = toView(rect.x + rect.width * PIVOT, rect.y + rect.height / 2);
      const from = { x, y, length: (rect.width / canvas.clientHeight) * 2 };
      here = 'tank';
      if (reducedMotion()) {
        school.add(fish, { x: look.x, y: 0, z: 1 });
        return onArrive();
      }
      journey = { fish, from, onArrive, time: 0, now: journeyAt(0, { from, length: fish.species.length, width }) };
    },
    // Tells if the main tank is wider than the view, so that a finger can drag it.
    canLookAround: () => reachOf(width) > 0,
    grab: look.grab,
    drag: (pixels) => look.drag((-pixels * 2) / canvas.clientHeight),
    letGo: look.letGo,
    // Plays with whatever is at a point of the tank on the page. Returns `fish` or `food`.
    touch(pageX, pageY) {
      const { x, y } = toView(pageX, pageY);
      const swimmer = school.at((z) => x + middleAt(z), y);
      if (!swimmer) {
        school.feed(x + look.x, y);
        return 'food';
      }
      school.loop(swimmer);
      tankBubbles.blow(look.x + swimmer.x - middleAt(swimmer.z), swimmer.y, 8, 0.12);
      return 'fish';
    },
  };
}
