import { createAudio } from './audio.js';
import { createDriver } from './drive.js';
import { after, createPads } from './input.js';
import { viewports } from './layout.js';
import { LEVELS, trackFor } from './levels.js';
import { createSlots, dropMissing, entrantsFor, soloEntrants, updateLobby } from './lobby.js';
import { createItemTips, messagesFor } from './messages.js';
import { createQuality } from './quality.js';
import { createRace } from './race.js';
import { createSaved } from './saved.js';
import { ENGINES, engineSound, hears, panFor, soundOf } from './sound.js';
import { TOUCH, createTouchPad, firstMode, isIos } from './touch.js';
import { TRACKS_PER_ROW, createHud, showHome, showJoin, showPause, showResults, showSelect, showTouchControls, showTouchPause, showTouchResults } from './ui.js';
import { createBackdrop, createRaceView, createRenderer, setSharpness } from './view.js';

const HUB_URL = '../';
const MAX_LAPS = 5;
// A is also the throttle, so these screens ignore input at first.
const RESULTS_HOLD = 3;
const SELECT_HOLD = 1.5;
// A new menu ignores taps until the player has not tapped for this many milliseconds,
// so that neither a double tap nor a tap meant for a power-up presses its buttons.
const TAP_HOLD = 700;
// Strength from 0 to 1, and milliseconds.
const RUMBLES = { hit: [0.7, 250], bump: [0.3, 120], land: [0.4, 120], jackpot: [0.3, 200], knock: [0.2, 80] };

const renderer = createRenderer(document.querySelector('canvas'));
const root = document.querySelector('#ui');
const pads = createPads();
const quality = createQuality();
const audio = createAudio();
const slots = createSlots();
const touchPad = createTouchPad();
// The hub is outside an app installed from here, so that app has no way back there.
// An app installed from the hub arrives from it.
const installed = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
const hub = !installed || document.referrer === new URL(HUB_URL, location.href).href;
const ios = isIos(navigator);
// iPhones and iPads hide the names of controller buttons.
document.documentElement.classList.toggle('ios', ios);

// `body[data-input]` is `touch` for the one player of a touch screen, and `pad` for players with gamepads.
const setMode = (mode) => (document.body.dataset.input = mode);
const screenIs = (name) => document.body.dataset.screen === name;
const isTouch = () => document.body.dataset.input === 'touch';
const touchScreen = matchMedia('(any-pointer: coarse)').matches;
let lastTouch = -Infinity;
addEventListener('pointerdown', () => (lastTouch = performance.now()), { capture: true });
for (const type of ['touchend', 'click']) addEventListener(type, () => audio.unlock(), { capture: true });

const saved = createSaved();
let { levelIndex, laps } = saved.read(LEVELS.length, MAX_LAPS);
let backdrop = null;
// `session` is the race in progress, or null in the menus.
let session = null;
// `update(pads, dt)` handles one frame of the current screen.
let update = null;
// Only touch players need tips, as the level select explains the power-ups to the others.
const itemTips = createItemTips();

// The gamepads that were there on the last frame.
let connected = new Set();

const anyPressed = (input, button) => [...input.values()].some((pad) => pad.pressed[button]);

function leaveRace() {
  session?.view.dispose();
  session?.engines.stop();
  session = null;
  backdrop = createBackdrop(LEVELS[levelIndex]);
}

function holdTaps() {
  root.inert = true;
  update = () => {
    if (performance.now() - lastTouch > TAP_HOLD) root.inert = false;
  };
}

function cycleLaps() {
  laps = (laps % MAX_LAPS) + 1;
  audio.play('menu');
  saved.write({ levelIndex, laps });
  return laps;
}

function enterHome() {
  leaveRace();
  holdTaps();
  showHome(root, LEVELS, levelIndex, laps, {
    onRace: startAt,
    onLaps: cycleLaps,
    onHub: hub && (() => (location.href = HUB_URL)),
  });
}

function startAt(index) {
  leaveRace();
  levelIndex = index;
  enterRace();
}

function enterJoin() {
  leaveRace();
  // The home screen may still be holding taps.
  root.inert = false;
  const show = () => showJoin(root, slots, { hub, touchScreen, ios, onStart: enterSelect, onHub: () => (location.href = HUB_URL) });
  show();
  update = (input) => {
    const outcome = updateLobby(slots, input);
    if (outcome === 'hub' && hub) location.href = HUB_URL;
    if (outcome === 'start') return enterSelect();
    if (outcome === 'changed') {
      audio.play('menu');
      show();
    }
  };
}

function enterSelect() {
  leaveRace();
  const show = () => showSelect(root, LEVELS, levelIndex, laps, { onRace: enterRace, onBack: enterJoin, onLaps: () => cycleLaps() && show() });
  show();
  update = after(SELECT_HOLD, (input) => {
    if (dropMissing(slots, input) && !slots.some((slot) => slot.joined)) return enterJoin();
    const step = (forward, back) => (anyPressed(input, forward) ? 1 : 0) - (anyPressed(input, back) ? 1 : 0);
    const turn = step('right', 'left') + step('down', 'up') * TRACKS_PER_ROW;
    const more = step('rb', 'lb');
    if (anyPressed(input, 'a')) return enterRace();
    if (anyPressed(input, 'b')) return enterJoin();
    if (turn || more) {
      levelIndex = (levelIndex + turn + LEVELS.length) % LEVELS.length;
      laps = Math.max(1, Math.min(MAX_LAPS, laps + more));
      audio.play('menu');
      backdrop = createBackdrop(LEVELS[levelIndex]);
      show();
    }
  });
}

function enterRace() {
  const level = LEVELS[levelIndex];
  saved.write({ levelIndex, laps });
  const entrants = isTouch() ? soloEntrants() : entrantsFor(slots);
  const race = createRace({ track: trackFor(level), level, entrants, laps });
  const humans = race.racers.filter((racer) => racer.human);
  const rects = viewports(humans.length);
  // Each player's sounds come from their side of the screen.
  const pans = new Map(humans.map((racer, i) => [racer, panFor(rects[i])]));
  session = {
    race,
    humans,
    rects,
    pans,
    view: createRaceView(race),
    advance: createDriver(race),
    engines: audio.engines(humans.map((racer) => ({ engine: ENGINES[level.vehicle], pan: pans.get(racer) }))),
  };
  resumeRace();
}

function resumeRace() {
  const { race, humans, rects, pans, view, advance, engines } = session;
  const hud = createHud(root, race, rects);
  const showItem = isTouch() ? showTouchControls(root, touchPad, enterTouchPause) : () => {};
  const { maxSpeed } = race.level.handling;
  const engine = ENGINES[race.level.vehicle];
  update = (input, dt) => {
    const pauser = race.racers.find((racer) => input.get(racer.pad)?.pressed.start);
    if (pauser) return enterPause(pauser);
    const events = advance(input, dt);
    view.show(events);
    hud.tell(events.flatMap((event) => messagesFor(event, race.laps)));
    // A zap can hit everyone at once, and sounds like one hit.
    const heard = new Set();
    for (const event of events.filter(hears)) {
      const sound = soundOf(event, race.laps);
      if (!heard.has(sound)) audio.play(sound, pans.get(event.racer) ?? pans.get(event.by) ?? 0);
      heard.add(sound);
      if (event.racer?.human && !event.racer.finished && RUMBLES[event.type]) pads.rumble(event.racer.pad, ...RUMBLES[event.type]);
    }
    if (isTouch()) hud.tell(events.flatMap(itemTips));
    if (race.phase === 'finished') return isTouch() ? enterTouchResults() : enterResults();
    engines.update(humans.map((racer) => engineSound(engine, racer, maxSpeed)));
    hud.update(input);
    showItem(humans[0].item);
  };
}

// Only the player who paused can resume or quit, so a brake press elsewhere does not end the race.
function enterPause(pauser) {
  session.engines.mute();
  showPause(root, pauser.name, { onResume: resumeRace, onQuit: enterSelect });
  update = (input) => {
    const pad = input.get(pauser.pad);
    if (!pad || pad.pressed.a || pad.pressed.start) return resumeRace();
    if (pad.pressed.b) return enterSelect();
  };
}

function enterTouchPause() {
  session.engines.mute();
  showTouchPause(root, { onResume: resumeRace, onQuit: enterHome });
  update = () => {};
}

function enterTouchResults() {
  session.engines.mute();
  const raced = levelIndex;
  levelIndex = (levelIndex + 1) % LEVELS.length;
  saved.write({ levelIndex, laps });
  showTouchResults(root, session.race, LEVELS[levelIndex], {
    onNext: () => startAt(levelIndex),
    onAgain: () => startAt(raced),
    onHome: enterHome,
  });
  lastTouch = performance.now();
  holdTaps();
}

function enterResults() {
  session.engines.mute();
  showResults(root, session.race, { onNext: enterSelect });
  update = after(RESULTS_HOLD, (input) => {
    if (anyPressed(input, 'a')) enterSelect();
  });
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (quality.frame(dt)) setSharpness(renderer, quality.scale);
  const input = pads.poll();
  const padUsed = [...input.values()].some((pad) => Object.values(pad.pressed).some(Boolean));
  connected = new Set(input.keys());
  if (isTouch()) input.set(TOUCH, touchPad.read());
  // The press that opens the join screen does nothing else there.
  if (padUsed && isTouch() && screenIs('home')) enterMode('pad');
  else update(input, dt);
  if (session) {
    session.view.update(now / 1000, dt);
    session.view.render(renderer, session.rects);
  } else {
    backdrop.render(renderer, now / 1000);
  }
}

function enterMode(mode) {
  setMode(mode);
  if (mode === 'touch') enterHome();
  else enterJoin();
}

// A touch takes over when nobody plays with a gamepad.
addEventListener(
  'touchend',
  (event) => {
    if (isTouch() || event.target.closest('button') || slots.some((slot) => slot.joined && connected.has(slot.pad))) return;
    // The click that follows would press what the home screen puts under the finger.
    event.preventDefault();
    enterMode('touch');
  },
  { passive: false },
);
// Nobody steers a game that is out of sight.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && isTouch() && screenIs('race')) enterTouchPause();
});

navigator.serviceWorker?.register('./sw.js');
enterMode(firstMode({ touchScreen, hover: matchMedia('(any-hover: hover)').matches, ios }));
requestAnimationFrame(frame);
