import { BUTTON, createButtons, createRepeat, direction, neighbor } from './nav.js';

const list = document.querySelector('#games');
const status = document.querySelector('#status');
const SELECTED = 'hub.selected';

// An iPad calls itself a Mac, so it is told apart by its touch screen.
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
// iPhones and iPads are played by touch, so controller hints would only confuse.
document.querySelector('footer').hidden = IOS;

const remembered = () => {
  try {
    return sessionStorage.getItem(SELECTED);
  } catch {
    return null;
  }
};
const remember = (url) => {
  try {
    sessionStorage.setItem(SELECTED, url);
  } catch {}
};

function card(game) {
  const link = document.createElement('a');
  link.href = game.url;
  let cover;
  if (game.cover) {
    cover = document.createElement('img');
    cover.src = game.cover;
    cover.alt = '';
  } else {
    cover = document.createElement('span');
    cover.textContent = [...game.title][0];
  }
  cover.className = 'cover';
  const title = document.createElement('span');
  title.className = 'title';
  title.textContent = game.title;
  const note = document.createElement('span');
  note.className = 'note';
  link.append(cover, title, note);
  if (game.worker) save(game.worker, (words) => (note.textContent = words));
  link.addEventListener('focus', () => remember(link.getAttribute('href')));
  const item = document.createElement('li');
  item.append(link);
  return item;
}

const links = () => [...list.querySelectorAll('a')];

// The focused card, or else the one last focused, so that a tap elsewhere does not lose your place.
function current() {
  const all = links();
  if (all.includes(document.activeElement)) return document.activeElement;
  return all.find((a) => a.getAttribute('href') === remembered()) ?? all[0];
}

// Focusing a card also scrolls it into view.
function select(link, focusVisible = true) {
  // A card that already has focus would keep its old ring.
  if (link && link === document.activeElement) link.blur();
  link?.focus({ focusVisible });
}

// Returns whether there was a card to move to.
function move(dir) {
  const all = links();
  if (!all.length) return false;
  const from = all.indexOf(current());
  const to = neighbor(all.map((a) => a.getBoundingClientRect()), from, dir);
  select(all[to]);
  return to !== from;
}

function play(pad) {
  const link = current();
  if (!link) return;
  pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: 80, strongMagnitude: 0.3, weakMagnitude: 0.5 })?.catch(() => {});
  location.href = link.href;
}

const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
// At an edge the key falls through, so the browser can still scroll.
addEventListener('keydown', (e) => {
  if (!ARROWS[e.key] || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (move(ARROWS[e.key])) e.preventDefault();
});

// One reader per pad index, so each pad's held buttons are tracked separately.
const readers = new Map();
const repeat = createRepeat();

function poll(now) {
  const pads = [...navigator.getGamepads()].filter((p) => p?.connected);
  let dir = null;
  let launcher = null;
  for (const pad of pads) {
    if (!readers.has(pad.index)) {
      readers.set(pad.index, createButtons());
      // The press that woke this pad does nothing, so show what the next one opens.
      select(current());
    }
    const pressed = readers.get(pad.index)(pad);
    dir ??= direction(pad);
    if (pressed.includes(BUTTON.a) || pressed.includes(BUTTON.start)) launcher ??= pad;
  }
  const step = repeat(dir, now);
  if (launcher) play(launcher);
  else if (step) move(step);
  requestAnimationFrame(poll);
}

// Coming back to a cached page, buttons held from the game must not count.
addEventListener('pageshow', (e) => {
  if (e.persisted) readers.clear();
});

const isSaved = (worker) =>
  new Promise((resolve, reject) => {
    const check = () => {
      if (worker.state === 'activated') resolve();
      if (worker.state === 'redundant') reject(new Error('The files did not all arrive.'));
    };
    worker.addEventListener('statechange', check);
    check();
  });

// Saves a page on this device, so that it opens offline. `say` gets the words for the player meanwhile.
async function save(worker, say = () => {}) {
  const { serviceWorker } = navigator;
  const { href } = new URL(worker, location);
  const known = (await serviceWorker.getRegistrations()).find(({ active }) => active?.scriptURL === href);
  // Offline, there is nothing to update. WebKit can fail to open a game whose worker updates while it installs.
  if (known) return known.update().catch(() => {});
  try {
    say('Saving…');
    const { installing, waiting, active } = await serviceWorker.register(worker);
    await isSaved(installing ?? waiting ?? active);
    say('');
  } catch {
    say('Needs internet');
  }
}

async function load() {
  save('sw.js');
  try {
    const response = await fetch('games.json');
    if (!response.ok) throw new Error(response.statusText);
    const games = await response.json();
    list.append(...games.map(card));
    select(current(), !IOS);
  } catch {
    status.textContent = 'Could not load the list of games.';
  }
  requestAnimationFrame(poll);
}

load();
