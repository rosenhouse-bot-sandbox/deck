import { awardsFor } from './awards.js';
import { mapPoint } from './layout.js';
import { ITEM_HELP } from './messages.js';
import { COINS_PER_BOOST, lapOf } from './race.js';
import { angleDiff } from './track.js';

const ordinal = (place) => `${place}${['st', 'nd', 'rd'][place - 1] ?? 'th'}`;

const ITEM_LABELS = {
  turbo: 'TURBO',
  shield: 'SHIELD',
  spring: 'SPRING',
  goo: 'GOO',
  ball: 'BALL',
  giant: 'GIANT',
  splat: 'SPLAT',
  bees: 'BEES',
  zap: 'ZAP',
};
const TURN = 'Turn around!';
// The D-pad moves up and down by a row on the menu for gamepads.
export const TRACKS_PER_ROW = 5;
const css = (color) => `#${color.toString(16).padStart(6, '0')}`;
const percent = (fraction) => `${fraction * 100}%`;
const lively = matchMedia('(prefers-reduced-motion: no-preference)');

function element(parent, className, text = '', tag = 'div') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  parent.append(node);
  return node;
}

// Writes text only when it changes, so that a frame without news costs no layout.
// Returns whether it changed.
function write(node, text) {
  if (node.textContent === String(text)) return false;
  node.textContent = text;
  return true;
}

function pop(node, from = 1.5) {
  if (lively.matches) node.animate({ scale: [from, 1] }, { duration: 250, easing: 'ease-out' });
}

function button(parent, className, text, onPress) {
  const node = element(parent, className, text, 'button');
  node.addEventListener('click', onPress);
  return node;
}

// Draws a controller button in its colour.
function key(name) {
  const node = document.createElement('kbd');
  node.dataset.key = name;
  node.textContent = name;
  return node;
}

// Fills `node` with words and controller buttons.
function say(node, ...parts) {
  node.replaceChildren(...parts);
  return node;
}

// A choice can be tapped as well as pressed on a controller.
const choice = (parent, className, onPress, ...parts) => say(button(parent, className, '', onPress), ...parts);

function screen(root, name) {
  root.replaceChildren();
  document.body.dataset.screen = name;
  return element(root, `screen ${name}`);
}

function trackPicture(node, level) {
  node.classList.add('track');
  node.dataset.level = level.id;
  element(node, 'track-name', level.name, 'span');
  return node;
}

export function showJoin(root, slots, { hub, touchScreen, ios, onStart, onHub }) {
  const page = screen(root, 'join');
  element(page, 'title', 'ZOOMIES');
  const row = element(page, 'slots');
  slots.forEach((slot, i) => {
    const card = element(row, `slot ${slot.joined ? 'joined' : ''}`);
    card.style.setProperty('--player', css(slot.color));
    element(card, 'name', `P${i + 1}`);
    const invite = ios ? ['Join with your controller'] : ['Press ', key('A'), ' to join'];
    say(element(card, 'hint'), ...(slot.joined ? ['Ready!'] : invite));
    if (slot.joined) say(element(card, 'help'), `Steering help: ${slot.assist ? 'ON' : 'OFF'} `, key('X'));
  });
  const footer = element(page, 'footer');
  const joined = slots.some((s) => s.joined);
  if (joined) {
    choice(footer, 'primary', onStart, key('☰'), ' Pick a race');
    // Each player leaves with their own controller.
    if (!ios) say(element(footer, '', '', 'span'), key('B'), ' Leave');
  } else if (touchScreen) element(footer, '', 'Or touch the screen to play', 'span');
  // While someone has joined, B leaves their slot, so Y leads back.
  if (hub) choice(footer, '', onHub, key(joined ? 'Y' : 'B'), ' Games');
}

export function showSelect(root, levels, index, laps, { onRace, onBack, onLaps } = {}) {
  const page = screen(root, 'select');
  const grid = element(page, 'tracks');
  grid.style.setProperty('--per-row', TRACKS_PER_ROW);
  for (const level of levels) trackPicture(element(grid, level === levels[index] ? 'suggested' : ''), level);
  element(page, 'blurb', levels[index].blurb);
  choice(page, 'laps', onLaps, key('LB'), ` ${laps} ${laps === 1 ? 'lap' : 'laps'} `, key('RB'));
  const guide = element(page, 'guide');
  for (const [item, name] of Object.entries(ITEM_LABELS)) {
    const card = element(guide, 'guide-item');
    card.dataset.item = item;
    element(card, 'icon');
    element(card, 'guide-name', name);
    element(card, 'guide-help', ITEM_HELP[item]);
  }
  say(
    element(page, 'controls'),
    key('RT'), key('A'), ' go   ',
    key('LT'), key('B'), ' brake   ',
    key('X'), ' power-up or horn   ',
    key('Y'), ' back on track   ',
    key('☰'), ' pause',
  );
  const footer = element(page, 'footer');
  choice(footer, 'primary', onRace, key('A'), ' Race!');
  choice(footer, '', onBack, key('B'), ' Back');
}

// Shows the first screen for a touch player. A tap on any track starts a race there. `onLaps` returns the new number of laps.
export function showHome(root, levels, index, laps, { onRace, onLaps, onHub }) {
  const page = screen(root, 'home');
  const bar = element(page, 'bar');
  // It sits at the top left, as in every game.
  if (onHub) button(bar, 'hub', '‹ Games', onHub);
  element(bar, 'title', 'ZOOMIES');
  const lapsButton = button(bar, 'laps', `Laps: ${laps}`, () => (lapsButton.textContent = `Laps: ${onLaps()}`));
  const grid = element(page, 'tracks');
  const suggested = trackPicture(button(grid, 'suggested', '', () => onRace(index)), levels[index]);
  element(suggested, 'primary go', 'RACE!', 'span');
  levels.forEach((level, i) => {
    if (i !== index) trackPicture(button(grid, '', '', () => onRace(i)), level);
  });
}

export function showPause(root, pauser, { onResume, onQuit } = {}) {
  const page = screen(root, 'pause');
  element(page, 'title', `${pauser} paused`);
  const footer = element(page, 'footer');
  choice(footer, 'primary', onResume, key('A'), ' Keep racing');
  choice(footer, '', onQuit, key('B'), ' Quit race');
}

export function showTouchPause(root, { onResume, onQuit }) {
  const page = screen(root, 'pause');
  element(page, 'title', 'Paused');
  const choices = element(page, 'choices');
  button(choices, 'primary go', 'Keep racing', onResume);
  button(choices, '', 'Quit race', onQuit);
}

function resultsPage(root, race) {
  const page = screen(root, 'results');
  element(page, 'title', 'Results');
  const list = element(page, 'places');
  const awards = awardsFor(race.racers);
  for (const racer of [...race.racers].sort((a, b) => a.place - b.place)) {
    const row = element(list, `place ${racer.human ? 'human' : ''}`);
    row.style.setProperty('--player', css(racer.color));
    element(row, 'rank', ordinal(racer.place));
    element(row, 'name', racer.name);
    element(row, 'time', racer.finished ? `${racer.finishTime.toFixed(1)} s` : '');
    if (awards.has(racer)) element(row, 'award', awards.get(racer));
  }
  return page;
}

export function showResults(root, race, { onNext } = {}) {
  choice(element(resultsPage(root, race), 'footer'), 'primary', onNext, key('A'), ' Next race');
}

export function showTouchResults(root, race, next, { onNext, onAgain, onHome }) {
  const choices = element(resultsPage(root, race), 'choices');
  element(trackPicture(button(choices, 'suggested', '', onNext), next), 'primary go', 'NEXT', 'span');
  button(choices, '', 'Race again', onAgain);
  button(choices, '', 'All tracks', onHome);
}

// Lays the race controls over the HUD. Returns a function that shows the racer's item, or the horn.
export function showTouchControls(root, pad, onPause) {
  pad.reset();
  const surface = element(root, 'touch-surface');
  const use = element(surface, 'use');
  element(use, 'icon');
  const useLabel = element(use, 'use-label');
  const hint = element(surface, 'drag-hint');
  element(hint, 'hand');
  element(hint, '', 'Drag to steer');
  for (const [type, handle] of Object.entries({ pointerdown: 'down', pointermove: 'move', pointerup: 'up', pointercancel: 'cancel' })) {
    surface.addEventListener(type, ({ pointerId, clientX, clientY, timeStamp, target }) =>
      pad[handle]({ id: pointerId, x: clientX, y: clientY, time: timeStamp, onItem: use.contains(target) }),
    );
  }
  // Without this, a drag from the edge of the screen makes Safari leave the page.
  surface.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });
  const pause = button(root, 'pause-button', '❚❚', onPause);
  pause.ariaLabel = 'Pause';
  // A finger sends no click while another one steers.
  pause.addEventListener('pointerdown', onPause);
  return (item) => {
    hint.hidden = pad.hasDragged();
    use.dataset.item = item ?? 'horn';
    write(useLabel, item ? 'TAP!' : '');
  };
}

const SVG = 'http://www.w3.org/2000/svg';
function svg(parent, tag, attributes) {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  parent.append(node);
  return node;
}

// Draws the track with a dot for each racer, `me` on top. Returns a function that moves the dots.
function createMap(parent, race, me) {
  const map = svg(parent, 'svg', { class: 'map', viewBox: '-255 -255 510 510', 'aria-hidden': true });
  const line = race.track.pos.map((p) => Object.values(mapPoint(p)).map(Math.round).join(' ')).join('L');
  svg(map, 'path', { class: 'map-road', d: `M${line}Z` });
  const others = race.racers.filter((racer) => racer !== me);
  const dots = [...others, me].map((racer) => {
    const dot = svg(map, 'circle', { class: racer === me ? 'map-me' : 'map-racer', r: racer === me ? 24 : 17, fill: css(racer.color) });
    return { racer, dot };
  });
  return () => {
    for (const { racer, dot } of dots) {
      const { x, y } = mapPoint(racer);
      dot.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    }
  };
}

const PAINT_BLOBS = 6;

// Lays one panel per human racer over that racer's part of the screen.
export function createHud(root, race, rects) {
  root.replaceChildren();
  document.body.dataset.screen = 'race';
  const panels = race.racers
    .filter((racer) => racer.human)
    .map((racer, i) => {
      const rect = rects[i];
      const panel = element(root, 'hud');
      panel.dataset.player = racer.name;
      Object.assign(panel.style, { left: percent(rect.x), top: percent(rect.y), width: percent(rect.w), height: percent(rect.h) });
      panel.style.setProperty('--player', css(racer.color));
      element(panel, 'speed-lines');
      const paint = element(panel, 'paint');
      for (let blob = 0; blob < PAINT_BLOBS; blob++) element(paint, 'blob');
      const parts = {
        racer,
        panel,
        moveDots: createMap(panel, race, racer),
        banner: element(panel, 'banner'),
        place: element(panel, 'place-badge'),
        lap: element(panel, 'lap'),
        speed: element(panel, 'speed'),
        coins: element(panel, 'coins'),
        item: element(panel, 'item'),
        toast: element(panel, 'toast'),
        notice: element(panel, 'notice'),
      };
      element(parts.item, 'icon');
      parts.itemName = element(parts.item, 'item-name');
      parts.item.append(key('X'));
      return parts;
    });

  const noticeFor = (racer, pads) => {
    const { tan } = race.track;
    const along = Math.atan2(tan[racer.index].x, tan[racer.index].z);
    if (racer.finished) return `Finished ${ordinal(racer.place)}!`;
    if (!pads.has(racer.pad)) return 'Controller lost';
    if (racer.speed > 5 && Math.abs(angleDiff(racer.slide, along)) > 2) return TURN;
    return '';
  };

  return {
    // Shows each { racer, text } on that racer's panel for a moment.
    tell(messages) {
      for (const { racer, text } of messages) {
        const { toast } = panels.find((panel) => panel.racer === racer);
        toast.replaceChildren();
        element(toast, 'toast-text', text);
      }
    },
    update(pads) {
      for (const { racer, panel, moveDots, banner, place, lap, speed, coins, item, itemName, notice } of panels) {
        if (write(banner, race.phase === 'countdown' ? Math.ceil(race.countdown) : race.time < 1 ? 'GO!' : '')) pop(banner, 1.8);
        if (write(place, ordinal(racer.place))) pop(place);
        write(lap, `Lap ${lapOf(race, racer)}/${race.laps}`);
        write(speed, `${Math.round(Math.abs(racer.speed) * 3.6)} km/h`);
        if (write(coins, `${racer.coins}/${COINS_PER_BOOST}`)) pop(coins);
        if (write(itemName, ITEM_LABELS[racer.item] ?? '')) pop(item);
        item.dataset.item = racer.item ?? '';
        const news = noticeFor(racer, pads);
        if (notice.dataset.news !== news) {
          notice.dataset.news = news;
          say(notice, news, ...(news === TURN ? [' ', key('Y')] : []));
        }
        panel.toggleAttribute('data-boost', racer.boost > 0);
        panel.toggleAttribute('data-splat', racer.splat > 0);
        moveDots();
      }
    },
  };
}
