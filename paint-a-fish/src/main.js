import { createCanvas, drawFish } from './art.js';
import { createEasel } from './easel.js';
import { createPainting } from './painting.js';
import { createSea } from './sea.js';
import { createSound } from './sound.js';
import { SPECIES, speciesOf } from './species/index.js';
import { loadFish, saveFish } from './store.js';

const HUB = new URL('../', location.href).href;
const THUMBNAIL = 0.5;
const NOTICE_TIME = 8000;
const SETTLE_TIME = 400;
// A finger that moves less than this many pixels taps.
const TAP_SLOP = 16;

const canvas = document.querySelector('#sea');
const screens = { tank: document.querySelector('#tank'), picker: document.querySelector('#picker'), easel: document.querySelector('#easel') };
const notice = document.querySelector('#notice');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const sound = createSound();
const sea = createSea(canvas, { onEat: () => sound.play('eat'), reducedMotion: () => reducedMotion.matches });
// Each species keeps its unfinished painting, so that going back loses nothing.
const paintings = new Map();
const thumbnails = new Map();
// The fingers that can drag the tank.
const fingers = new Map();
let fishCount = 0;
let noticeTimer;

function show(name) {
  for (const [key, section] of Object.entries(screens)) section.hidden = key !== name;
  document.body.dataset.screen = name;
  // The second tap of a double tap must not press what has just appeared there.
  const section = screens[name];
  if (!section) return;
  section.inert = true;
  setTimeout(() => (section.inert = false), SETTLE_TIME);
}

function tell(text) {
  notice.textContent = text;
  notice.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => (notice.hidden = true), NOTICE_TIME);
}

function countFish(count) {
  fishCount = count;
  screens.tank.querySelector('[role=status]').textContent = `${count} fish in the tank`;
  screens.tank.dataset.fish = count;
}

// Hides the buttons until the view has moved to where they belong.
function goTo(name, place) {
  show('moving');
  fingers.clear();
  sea.letGo();
  sea.lookAt(place, () => show(name));
}
const openTank = () => goTo('tank', 'tank');
const openPicker = () => goTo('picker', 'studio');

function drawThumbnail(species) {
  const thumbnail = thumbnails.get(species);
  const picture = paintings.get(species)?.picture() ?? drawFish(species, THUMBNAIL);
  const ctx = thumbnail.getContext('2d');
  ctx.clearRect(0, 0, thumbnail.width, thumbnail.height);
  ctx.drawImage(picture, 0, 0, thumbnail.width, thumbnail.height);
}

function openEasel(species, from) {
  if (!paintings.has(species)) paintings.set(species, createPainting(species));
  show('easel');
  easel.open(paintings.get(species), from);
}

const toPng = (canvas) => new Promise((resolve) => canvas.toBlob(resolve));

async function fromPng(blob) {
  const bitmap = await createImageBitmap(blob);
  const canvas = createCanvas(bitmap.width, bitmap.height);
  canvas.getContext('2d').drawImage(bitmap, 0, 0);
  bitmap.close();
  return canvas;
}

async function save({ id }, png) {
  try {
    await saveFish(id, await (await png).arrayBuffer());
  } catch (error) {
    console.warn(error);
    return tell('This fish could not be saved. It will be gone after you close the game.');
  }
  // Without this, the browser may clear the fish on its own.
  navigator.storage.persist().catch(console.warn);
}

function release(painting, rect) {
  const { species } = painting;
  const picture = painting.picture();
  const png = toPng(picture);
  save(species, png);
  paintings.delete(species);
  drawThumbnail(species);
  sound.play('pipe');
  show('pipe');
  sea.release({ species, load: async () => fromPng(await png) }, picture, rect, () => {
    sound.play('splash');
    countFish(fishCount + 1);
    show('tank');
  });
}

async function load() {
  let saved = [];
  try {
    saved = await loadFish();
  } catch (error) {
    console.warn(error);
    tell('Fish cannot be saved here. They will be gone after you close the game.');
  }
  const known = saved.filter(({ species }) => speciesOf(species));
  for (const { species, image } of known) sea.add({ species: speciesOf(species), load: () => fromPng(new Blob([image], { type: 'image/png' })) });
  countFish(known.length);
  openTank();
}

const easel = createEasel(screens.easel, {
  reducedMotion: () => reducedMotion.matches,
  onColor: (index) => sound.play('color', index),
  onUndo: () => sound.play('undo'),
  onBack({ species, started }) {
    if (!started) paintings.delete(species);
    drawThumbnail(species);
    sound.play('back');
    openPicker();
  },
  onRelease: release,
});

for (const species of SPECIES) {
  const thumbnail = createCanvas(species.width * THUMBNAIL, species.height * THUMBNAIL);
  thumbnails.set(species, thumbnail);
  drawThumbnail(species);
  const button = Object.assign(document.createElement('button'), { type: 'button' });
  button.append(thumbnail, Object.assign(document.createElement('span'), { textContent: species.name }));
  button.addEventListener('click', () => {
    sound.play('pick');
    openEasel(species, thumbnail.getBoundingClientRect());
  });
  const item = document.createElement('li');
  item.append(button);
  screens.picker.querySelector('ul').append(item);
}

screens.picker.querySelector('.back').addEventListener('click', () => {
  sound.play('back');
  openTank();
});
screens.tank.querySelector('.new').addEventListener('click', () => {
  sound.play('pick');
  openPicker();
});
// A finger on the tank plays with it. Where the tank is wider than the screen, the finger can also drag it.
const play = (x, y) => sound.play(sea.touch(x, y));
canvas.addEventListener('pointerdown', ({ pointerId, clientX, clientY }) => {
  if (screens.tank.hidden) return;
  if (!sea.canLookAround()) return play(clientX, clientY);
  fingers.set(pointerId, { start: [clientX, clientY], x: clientX, drags: false });
  sea.grab();
});
addEventListener('pointermove', ({ pointerId, clientX, clientY }) => {
  const finger = fingers.get(pointerId);
  if (!finger) return;
  finger.drags ||= Math.hypot(clientX - finger.start[0], clientY - finger.start[1]) > TAP_SLOP;
  sea.drag((clientX - finger.x) / fingers.size);
  finger.x = clientX;
});
for (const type of ['pointerup', 'pointercancel']) {
  addEventListener(type, ({ pointerId, clientX, clientY }) => {
    const finger = fingers.get(pointerId);
    if (!fingers.delete(pointerId)) return;
    if (!fingers.size) sea.letGo();
    if (type === 'pointerup' && !finger.drags) play(clientX, clientY);
  });
}
// Browsers make no clicks while another finger or a palm rests on the screen.
addEventListener('touchend', (event) => {
  if (!event.touches.length) return;
  for (const { target, clientX, clientY } of event.changedTouches) {
    const control = target.closest('a, button, input');
    if (!control?.contains(document.elementFromPoint(clientX, clientY))) continue;
    event.preventDefault();
    control.click();
  }
});
for (const type of ['touchend', 'click']) addEventListener(type, () => sound.unlock(), { capture: true });

// The hub is outside an app installed from here, so that app has no way back there.
const installed = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
if (installed && document.referrer !== HUB) for (const link of document.querySelectorAll('.hub')) link.remove();

navigator.serviceWorker?.register('./sw.js');
load();
