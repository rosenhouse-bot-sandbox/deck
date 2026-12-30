import '@fontsource-variable/jost/wght.css';
import { createControls } from './controls.js';
import { createMap } from './map.js';
import { createPlayer } from './play.js';
import { createProgress } from './progress.js';
import { SCENES, sceneOf } from './scenes/index.js';
import { createSound } from './sound.js';
import { createStage } from './stage.js';

const HUB = new URL('../', location.href).href;
const LONGEST_STEP = 0.1; // Seconds.

const [mapScreen, sceneScreen] = ['#map', '#scene'].map((id) => document.querySelector(id));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const calm = () => reducedMotion.matches;

// The hub is outside an app installed from here, so that app has no way back there.
const installed = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
const hasHub = !installed || document.referrer === HUB;
if (!hasHub) document.querySelector('.hub').remove();

const sound = createSound();
const progress = createProgress(SCENES.map(({ id }) => id));
const stage = createStage(document.querySelector('#stage'));
const map = createMap(mapScreen, { scenes: SCENES, progress, calm });
const player = createPlayer(sceneScreen, stage, { sound, calm, onDone: progress.finish });

// What a controller can choose, with the best choice first.
const CHOICES = ['.go', '.next', '.choices [aria-disabled=false]', '.again', 'a'];
const controls = createControls({
  targets() {
    const screen = document.querySelector('section:not([hidden])');
    return [...new Set(CHOICES.flatMap((selector) => [...(screen?.querySelectorAll(selector) ?? [])]))].filter((each) => each.checkVisibility());
  },
  onBack() {
    if (!sceneScreen.hidden) location.hash = '';
    else if (hasHub) location.href = HUB;
  },
});

// The scene that was opened last.
let last;

function show(screen) {
  for (const each of [mapScreen, sceneScreen]) each.hidden = each !== screen;
  document.body.dataset.screen = screen.id;
}

function openMap(drives) {
  show(mapScreen);
  const next = progress.next(last);
  stage.preload(sceneOf(next));
  if (!drives) return map.show(last && !progress.has(last) ? last : next);
  sound.play('drive');
  map.show(last ?? next);
  map.driveTo(next, () => location.replace(`#${next}`));
}

async function openScene(id) {
  try {
    await player.open(sceneOf(id));
  } catch (error) {
    console.warn(error);
    location.hash = '';
  }
  // The player may have gone elsewhere while the pictures loaded.
  if (location.hash !== `#${id}`) return;
  last = id;
  player.frame(0);
  show(sceneScreen);
}

function route() {
  const id = location.hash.slice(1);
  map.stop();
  if (sceneOf(id)) openScene(id);
  else openMap(id === 'drive');
}

function resize() {
  stage.resize();
  map.resize();
  player.resize();
}

let before = 0;
function loop(now) {
  requestAnimationFrame(loop);
  controls.poll(now);
  const passed = Math.min(LONGEST_STEP, (now - before) / 1000);
  before = now;
  if (!sceneScreen.hidden) player.frame(passed);
}

addEventListener('hashchange', route);
addEventListener('resize', resize);
for (const type of ['touchend', 'click', 'keydown']) addEventListener(type, () => sound.unlock(), { capture: true });
resize();
route();
requestAnimationFrame(loop);
