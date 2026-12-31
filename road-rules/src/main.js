import '@fontsource-variable/jost/wght.css';
import { createControls } from './controls.js';
import { createMap } from './map.js';
import { createPlayer } from './play.js';
import { createProgress } from './progress.js';
import { SCENES, sceneOf } from './scenes/index.js';
import { createSound } from './sound.js';
import { createStage } from './stage.js';
import { clickOnTouch } from './touch.js';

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
const player = createPlayer(sceneScreen, stage, {
  sound,
  calm,
  onDone(id) {
    if (progress.finish(id)) hasWon = true;
  },
});

// A controller gets the first of these. It could not come back from a page outside the game.
const CHOICES = ['.go', '.choices [aria-disabled=false]', '.again', 'a:not([target])'];
const controls = createControls({
  targets() {
    const screen = document.querySelector('section:not([hidden])');
    const found = CHOICES.flatMap((selector) => [...(screen?.querySelectorAll(selector) ?? [])]);
    return [...new Set(found)].filter((each) => each.checkVisibility() && !each.closest('[inert]'));
  },
  onSkip: player.skip,
  onBack() {
    if (!sceneScreen.hidden) location.hash = '';
    else if (hasHub) location.href = HUB;
  },
});

let lastScene;
let hasWon = false; // The map shows the finished license once.
let visits = 0;

function show(screen) {
  for (const each of [mapScreen, sceneScreen]) each.hidden = each !== screen;
  document.body.dataset.screen = screen.id;
}

function openMap(isOnTheWay) {
  show(mapScreen);
  // The way back must not lead to the drive.
  if (isOnTheWay) history.replaceState(null, '', '#');
  const next = progress.next(lastScene);
  const isUnfinished = lastScene && !progress.has(lastScene);
  const stop = isUnfinished && !isOnTheWay ? lastScene : next;
  stage.load(sceneOf(stop)).catch(console.warn);
  if (hasWon) {
    hasWon = false;
    sound.play('win');
    map.show(stop, { won: true });
  } else if (isOnTheWay) {
    sound.play('drive');
    map.driveTo(lastScene ?? next, next, () => location.replace(`#${next}`));
  } else map.show(stop);
}

async function openScene(id) {
  const visit = visits;
  const scene = sceneOf(id);
  if (!mapScreen.hidden) map.wait(id);
  try {
    const textures = await player.load(scene);
    // The player may have gone elsewhere while the pictures loaded.
    if (visit !== visits) return;
    player.open(scene, textures);
  } catch (error) {
    console.warn(error);
    if (visit === visits) location.hash = '';
    return;
  }
  lastScene = id;
  player.frame(0);
  show(sceneScreen);
}

function route() {
  const id = location.hash.slice(1);
  visits++;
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
clickOnTouch(document.body);
addEventListener('resize', resize);
for (const type of ['touchend', 'click', 'keydown']) addEventListener(type, () => sound.unlock(), { capture: true });
resize();
route();
requestAnimationFrame(loop);
