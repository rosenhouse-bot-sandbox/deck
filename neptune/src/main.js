import { BUTTON, createHeld, createPresses, keyFor, padKeys, withStick } from './controls.js';
import { readGame } from './game.js';
import { createKeyboard } from './keyboard.js';
import { boot } from './machine.js';
import * as store from './store.js';

const $ = (selector) => document.querySelector(selector);
const menu = $('#menu');
const player = $('#player');
const picker = $('input[type=file]');
const primary = $('#primary');
const change = $('#change');
const leave = $('#leave');

const { userAgent, maxTouchPoints } = navigator;
// An iPad calls itself a Mac, so it is told apart by its touch screen.
const iphone = /iPhone|iPod/.test(userAgent);
const ios = iphone || /iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
const deck = /Linux x86_64/.test(userAgent);
const DEVICE = iphone ? 'iPhone' : ios ? 'iPad' : deck ? 'Steam Deck' : 'device';
document.documentElement.classList.toggle('ios', ios);

const SCREENS = {
  add: {
    message: `Add your copy once. It stays on this ${DEVICE}.`,
    primary: 'Choose zip file',
    hint: ios ? 'Do you play from a Home Screen icon? Choose the zip inside that app.'
      : deck ? 'Tap the button, or click it with the trackpad. No file window? Switch to Desktop Mode and add the game there, once.'
      : '',
  },
  ready: { message: 'Ready to play.', primary: 'Play', hint: 'Quit with Save and Exit to keep your progress.' },
  wrong: { title: 'That is not the DOS game', primary: 'Choose another file', hint: '' },
};

let files;
let screen;
let machine;
let starting = false;

function showScreen(name, message) {
  screen = name;
  const { title = 'Operation Neptune', hint, primary: label } = SCREENS[name];
  $('h1').textContent = title;
  $('#message').textContent = message ?? SCREENS[name].message;
  $('#hint').textContent = hint;
  primary.textContent = label;
  primary.disabled = false;
  $('#a-does').textContent = name === 'ready' ? 'Play' : 'Choose';
  change.textContent = name === 'ready' ? 'Change game file' : 'Keep the old file';
  change.hidden = name === 'add' || !files;
  menu.hidden = false;
}

async function add(file) {
  let game;
  try {
    game = await readGame(new Uint8Array(await file.arrayBuffer()));
  } catch (error) {
    return showScreen('wrong', error.message);
  }
  files = game;
  try {
    await store.put('game', files);
    navigator.storage.persist?.();
    showScreen('ready');
  } catch (error) {
    console.error(error);
    showScreen('ready', 'This device could not store the game. You will have to add it again next time.');
  }
}

const within = (ms, promise) => Promise.race([
  promise,
  new Promise((resolve, reject) => setTimeout(reject, ms, new Error(`nothing after ${ms} ms`))),
]);

async function start() {
  starting = true;
  primary.disabled = true;
  primary.textContent = 'Loading…';
  // Created during the tap, so that the browser lets it play.
  const audio = new AudioContext();
  audio.resume();
  // Safari counts a touch or a key only when it ends.
  for (const type of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(type, () => audio.state !== 'closed' && audio.resume());
  try {
    machine = await within(30_000, boot({
      files,
      save: await store.get('save'),
      canvas: $('canvas'),
      audio,
      keep: (save) => store.put('save', save),
      done: quit,
    }));
    menu.hidden = true;
    player.hidden = false;
  } catch (error) {
    console.error(error);
    audio.close();
    starting = false;
    showScreen('ready', 'The game could not start. Check the connection and try again.');
  }
}

// Replaced, so that going back does not return to a finished game.
const home = () => location.replace('../');

function ask(title, text, stay) {
  $('#leave-title').textContent = title;
  $('#leave-text').textContent = text;
  $('#stay').textContent = stay;
  if (leave.open) return;
  leave.returnValue = '';
  leave.showModal();
  // It is focused anew, so that only a controller player sees the ring.
  document.activeElement.blur();
  $('#stay').focus({ focusVisible: ringed() });
}

let unsaved = false;

async function quit() {
  if (machine && !unsaved && !(await within(3000, machine.flush()).catch(() => false))) {
    unsaved = true;
    return ask('Leave anyway?', 'Your progress could not be saved.', 'Stay');
  }
  home();
}

function askToLeave() {
  if (!machine) return home();
  if (leave.open) return;
  machine.pause();
  ask('Leave without saving?', 'Use Save and Exit in the game to keep your progress.', 'Keep playing');
}

// The keys each source holds down.
const sources = new Map();
const held = createHeld((key, down) => machine?.send(key, down));
const hold = (source, keys) => {
  sources.set(source, [...keys]);
  held([...sources.values()].flat());
};

const tap = (key) => {
  machine?.send(key, true);
  setTimeout(() => machine?.send(key, false), 60);
};
// A controller needs to see what A would press.
const ringed = () => document.body.dataset.input === 'pad';
const keyboard = createKeyboard($('#keyboard'), tap, ringed);

// Each touching pointer and the key under it, so that a thumb can slide between arrows.
const touching = new Map();
const keyUnder = ({ clientX, clientY }) => Number(document.elementFromPoint(clientX, clientY)?.closest('#touch [data-key]')?.dataset.key);
const touch = (event, down) => {
  if (down) touching.set(event.pointerId, keyUnder(event));
  else touching.delete(event.pointerId);
  hold('touch', [...touching.values()].filter(Boolean));
};
$('#touch').addEventListener('pointerdown', (event) => {
  if (event.target.closest('[data-key]')) touch(event, true);
});
$('#touch').addEventListener('contextmenu', (event) => event.preventDefault());
addEventListener('pointermove', (event) => touching.has(event.pointerId) && touch(event, true));
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (event) => touch(event, false));
$('#show-keyboard').addEventListener('click', () => keyboard.show());

// An iPad's trackpad does not make it a controller.
document.body.dataset.input = ios || matchMedia('(pointer: coarse)').matches ? 'touch' : 'pad';
addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'touch') document.body.dataset.input = 'touch';
});

const typed = new Set();
addEventListener('keydown', (event) => {
  const key = keyFor(event.code);
  if (!machine || leave.open || !key || event.metaKey || event.ctrlKey) return;
  event.preventDefault();
  typed.add(key);
  hold('keys', typed);
});
addEventListener('keyup', (event) => {
  typed.delete(keyFor(event.code));
  hold('keys', typed);
});
addEventListener('blur', () => {
  typed.clear();
  touching.clear();
  hold('keys', []);
  hold('touch', []);
});

primary.addEventListener('click', () => {
  if (screen !== 'ready') picker.click();
  else if (!starting) start();
});
change.addEventListener('click', () => (screen === 'ready' ? picker.click() : showScreen('ready')));
picker.addEventListener('change', () => {
  if (picker.files[0]) add(picker.files[0]);
  picker.value = '';
});
$('#back').addEventListener('click', askToLeave);
leave.addEventListener('close', () => {
  // Resumed first: a paused engine does not hand over its files.
  machine?.resume();
  if (leave.returnValue === 'leave') quit();
  else unsaved = false;
});
// A page restored by going back has lost its engine.
addEventListener('pageshow', (event) => event.persisted && location.reload());
document.addEventListener('visibilitychange', () => machine?.flush());

const presses = createPresses();
let mode;
// Set while buttons held from a menu are still down, so they do not reach the next screen.
let latched = false;
let menuSince;

function poll(now) {
  const connected = [...navigator.getGamepads()].filter((pad) => pad?.connected);
  const pads = connected.map(withStick);
  let pressed = presses(pads);
  const anyDown = pads.some((pad) => pad.buttons.some((b) => b.pressed));
  // A controller that takes over must first show what A would press.
  if (anyDown && !ringed()) {
    document.body.dataset.input = 'pad';
    const chosen = leave.open ? $('#stay') : keyboard.open ? document.activeElement : null;
    if (chosen) {
      chosen.blur();
      chosen.focus({ focusVisible: true });
      pressed = pressed.filter((button) => button !== BUTTON.a);
    }
  }

  const next = leave.open ? 'dialog' : !machine ? 'menu' : keyboard.open ? 'keyboard' : 'game';
  if (next !== mode) latched = true;
  if (!anyDown) latched = false;
  mode = next;

  if (mode === 'dialog') {
    const [stay, go] = leave.querySelectorAll('button');
    if (pressed.includes(BUTTON.left)) stay.focus({ focusVisible: true });
    if (pressed.includes(BUTTON.right)) go.focus({ focusVisible: true });
    if (pressed.includes(BUTTON.a)) document.activeElement.click();
    if (pressed.includes(BUTTON.b)) leave.close('stay');
  } else if (mode === 'menu') {
    if (pressed.includes(BUTTON.a)) primary.click();
    if (pressed.includes(BUTTON.b)) home();
  } else if (mode === 'keyboard') {
    pressed.forEach((button) => keyboard.press(button));
  } else if (pressed.includes(BUTTON.y)) {
    keyboard.show();
  }
  hold('pad', mode === 'game' && !latched ? connected.flatMap((pad) => [...padKeys(pad)]) : []);

  // Holding Menu for a second leaves.
  const menuDown = pads.some((pad) => pad.buttons[BUTTON.menu]?.pressed);
  menuSince = menuDown ? (menuSince ?? now) : undefined;
  if (now - menuSince > 1000) askToLeave();

  requestAnimationFrame(poll);
}

navigator.serviceWorker?.register('./sw.js');
// Without storage the game can still be added and played.
files = await store.get('game').catch((error) => void console.error(error));
showScreen(files ? 'ready' : 'add');
requestAnimationFrame(poll);
