import { createAudio } from './audio.js';
import { createDriver } from './drive.js';
import { after, createPads } from './input.js';
import { viewports } from './layout.js';
import { LEVELS, trackFor } from './levels.js';
import { createSlots, dropMissing, entrantsFor, updateLobby } from './lobby.js';
import { messagesFor } from './messages.js';
import { createQuality } from './quality.js';
import { createRace } from './race.js';
import { ENGINES, engineSound, hears, panFor, soundOf } from './sound.js';
import { TOUCH, createTouchPad, firstMode, showTouchControls } from './touch.js';
import { createHud, showJoin, showPause, showResults, showSelect } from './ui.js';
import { createBackdrop, createRaceView, createRenderer, setSharpness } from './view.js';

const HUB_URL = '../';
const MAX_LAPS = 5;
// A is also the throttle, so these screens ignore input at first.
const RESULTS_HOLD = 3;
const SELECT_HOLD = 1.5;
// Strength from 0 to 1, and milliseconds.
const RUMBLES = { hit: [0.7, 250], bump: [0.3, 120], land: [0.4, 120], jackpot: [0.3, 200], knock: [0.2, 80] };

const renderer = createRenderer(document.querySelector('canvas'));
const root = document.querySelector('#ui');
const pads = createPads();
const quality = createQuality();
const audio = createAudio();
const slots = createSlots();
const touchPad = createTouchPad();
// The hub is outside the installed app, so it has no way back there.
const hub = !matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;

// `body[data-input]` says whether to show touch controls or pad labels: whichever was used last.
const setMode = (mode) => (document.body.dataset.input = mode);
const touchScreen = matchMedia('(any-pointer: coarse)').matches;
setMode(firstMode({ touchScreen, hover: matchMedia('(any-hover: hover)').matches }));
addEventListener('pointerdown', (event) => event.pointerType === 'touch' && setMode('touch'), { capture: true });
for (const type of ['touchend', 'click']) addEventListener(type, () => audio.unlock(), { capture: true });
root.addEventListener('click', (event) => {
  const button = event.target.closest('[data-press]');
  if (button) touchPad.tap(button.dataset.press);
});

let levelIndex = 0;
let laps = 3;
let backdrop = null;
// `session` is the race in progress, or null in the menus.
let session = null;
// `update(pads, dt)` handles one frame of the current screen.
let update = null;

const anyPressed = (input, button) => [...input.values()].some((pad) => pad.pressed[button]);

function leaveRace() {
  session?.view.dispose();
  session?.engines.stop();
  session = null;
  backdrop = createBackdrop(LEVELS[levelIndex]);
}

function enterJoin() {
  leaveRace();
  showJoin(root, slots, { hub });
  update = (input) => {
    const outcome = updateLobby(slots, input);
    if (outcome === 'hub' && hub) location.href = HUB_URL;
    if (outcome === 'start') return enterSelect();
    if (outcome === 'changed') {
      audio.play('menu');
      showJoin(root, slots, { hub });
    }
  };
}

function enterSelect() {
  leaveRace();
  showSelect(root, LEVELS, levelIndex, laps);
  update = after(SELECT_HOLD, (input) => {
    if (dropMissing(slots, input) && !slots.some((slot) => slot.joined)) return enterJoin();
    const turn = (anyPressed(input, 'right') ? 1 : 0) - (anyPressed(input, 'left') ? 1 : 0);
    const more = (anyPressed(input, 'up') ? 1 : 0) - (anyPressed(input, 'down') ? 1 : 0);
    if (anyPressed(input, 'a')) return enterRace();
    if (anyPressed(input, 'b')) return enterJoin();
    if (turn || more) {
      levelIndex = (levelIndex + turn + LEVELS.length) % LEVELS.length;
      laps = Math.max(1, Math.min(MAX_LAPS, laps + more));
      audio.play('menu');
      backdrop = createBackdrop(LEVELS[levelIndex]);
      showSelect(root, LEVELS, levelIndex, laps);
    }
  });
}

function enterRace() {
  const level = LEVELS[levelIndex];
  const entrants = entrantsFor(slots);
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
  const toucher = humans.find((racer) => racer.pad === TOUCH);
  const showItem = toucher ? showTouchControls(root, touchPad) : () => {};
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
    if (race.phase === 'finished') return enterResults();
    engines.update(humans.map((racer) => engineSound(engine, racer, maxSpeed)));
    hud.update(input);
    showItem(toucher?.item);
  };
}

// Only the player who paused can resume or quit, so a brake press elsewhere does not end the race.
function enterPause(pauser) {
  session.engines.mute();
  showPause(root, pauser.name, pauser.pad === TOUCH);
  update = (input) => {
    const pad = input.get(pauser.pad);
    if (!pad || pad.pressed.a || pad.pressed.start) return resumeRace();
    if (pad.pressed.b) return enterSelect();
  };
}

function enterResults() {
  session.engines.mute();
  showResults(root, session.race);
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
  if ([...input.values()].some((pad) => Object.values(pad.pressed).some(Boolean))) setMode('pad');
  if (touchScreen) input.set(TOUCH, touchPad.read());
  update(input, dt);
  if (session) {
    session.view.update(now / 1000, dt);
    session.view.render(renderer, session.rects);
  } else {
    backdrop.render(renderer, now / 1000);
  }
}

navigator.serviceWorker?.register('./sw.js');
enterJoin();
requestAnimationFrame(frame);
