import { awardsFor } from './awards.js';
import { mapPoint } from './layout.js';
import { COINS_PER_BOOST, lapOf } from './race.js';
import { TOUCH } from './touch.js';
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
const ITEM_HELP = {
  turbo: 'Go super fast',
  shield: 'Block one hit',
  spring: 'Leap over everything',
  goo: 'Drop a slippery trap',
  ball: 'Bonk the racer ahead',
  giant: 'Grow and squash',
  splat: 'Paint their screens',
  bees: 'Sting the leader',
  zap: 'Shrink everyone',
};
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

// Shows `padText` or `touchText`, whichever fits `body[data-input]`.
function label(node, padText, touchText) {
  if (padText === touchText) node.textContent = padText;
  else {
    element(node, 'pad-only', padText, 'span');
    element(node, 'touch-only', touchText, 'span');
  }
  return node;
}

// A tap on a hint presses `button` on the touch pad.
function hint(parent, className, button, padText, touchText = padText) {
  const node = element(parent, className, '', 'button');
  node.dataset.press = button;
  return label(node, padText, touchText);
}

function screen(root, name) {
  root.replaceChildren();
  document.body.dataset.screen = name;
  return element(root, `screen ${name}`);
}

export function showJoin(root, slots, { hub }) {
  const page = screen(root, 'join');
  element(page, 'title', 'ZOOMIES');
  const row = element(page, 'slots');
  const touchJoined = slots.some((slot) => slot.joined && slot.pad === TOUCH);
  slots.forEach((slot, i) => {
    const card = element(row, `slot ${slot.joined ? 'joined' : ''}`);
    card.style.setProperty('--player', css(slot.color));
    element(card, 'name', `P${i + 1}`);
    if (slot.joined) element(card, 'hint', 'Ready!');
    else if (touchJoined) element(card, 'hint', 'Press A to join');
    else hint(card, 'hint', 'a', 'Press A to join', 'Tap to join');
    const help = `Steering help: ${slot.assist ? 'ON' : 'OFF'}`;
    if (slot.joined && slot.pad === TOUCH) {
      hint(card, 'help', 'x', `${help} (X)`, help);
      hint(card, 'leave touch-only', 'b', 'Leave');
    } else if (slot.joined) element(card, 'help', `${help} (X)`);
  });
  const footer = element(page, 'footer');
  if (slots.some((s) => s.joined)) {
    hint(footer, '', 'start', '☰ Start: pick a race', 'Pick a race');
    element(footer, 'pad-only', 'B: leave', 'span');
  }
  if (hub) hint(footer, '', 'y', 'Y: back to hub', 'Back to hub');
}

export function showSelect(root, levels, index, laps) {
  const page = screen(root, 'select');
  const level = levels[index];
  const arrows = element(page, 'arrows');
  hint(arrows, '', 'left', '◀');
  hint(arrows, '', 'right', '▶');
  element(page, 'title', level.name).dataset.level = level.id;
  element(page, 'blurb', level.blurb);
  element(page, 'dots', levels.map((_, i) => (i === index ? '●' : '○')).join(' '));
  const lapRow = element(page, 'laps');
  hint(lapRow, '', 'up', '▲');
  element(lapRow, '', ` ${laps} ${laps === 1 ? 'lap' : 'laps'} `, 'span');
  hint(lapRow, '', 'down', '▼');
  const guide = element(page, 'guide');
  for (const [item, name] of Object.entries(ITEM_LABELS)) {
    const card = element(guide, 'guide-item');
    card.dataset.item = item;
    element(card, 'icon');
    element(card, 'guide-name', name);
    element(card, 'guide-help', ITEM_HELP[item]);
  }
  label(
    element(page, 'controls'),
    'RT or A: go   LT or B: brake   X: power-up or horn   Y: back on track   ☰: pause',
    'Left thumb: steer   GO   BRAKE   Round button: power-up or horn   ↺ back on track   ❚❚ pause',
  );
  const footer = element(page, 'footer');
  hint(footer, '', 'a', 'A: race!', 'Race!');
  hint(footer, '', 'b', 'B: back', 'Back');
}

// Only the pauser can resume, so a touch pauser gets buttons and a pad pauser gets labels.
export function showPause(root, pauser, touch) {
  const page = screen(root, 'pause');
  element(page, 'title', `${pauser} paused`);
  const footer = element(page, 'footer');
  if (touch) {
    hint(footer, '', 'a', 'Keep racing');
    hint(footer, '', 'b', 'Quit race');
  } else element(footer, '', `${pauser}:   A: keep racing   B: quit race`, 'span');
}

export function showResults(root, race) {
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
  hint(element(page, 'footer'), '', 'a', 'A: next race', 'Next race');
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
      return parts;
    });

  const keys = (racer) => (racer.pad === TOUCH ? { use: '', reset: ' (↺)' } : { use: ' (X)', reset: ' (Y)' });
  const noticeFor = (racer, pads) => {
    const { tan } = race.track;
    const along = Math.atan2(tan[racer.index].x, tan[racer.index].z);
    if (racer.finished) return `Finished ${ordinal(racer.place)}!`;
    if (!pads.has(racer.pad)) return 'Controller lost';
    if (racer.speed > 5 && Math.abs(angleDiff(racer.slide, along)) > 2) return `Turn around!${keys(racer).reset}`;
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
        if (write(itemName, racer.item ? `${ITEM_LABELS[racer.item]}${keys(racer).use}` : '')) pop(item);
        item.dataset.item = racer.item ?? '';
        write(notice, noticeFor(racer, pads));
        panel.toggleAttribute('data-boost', racer.boost > 0);
        panel.toggleAttribute('data-splat', racer.splat > 0);
        moveDots();
      }
    },
  };
}
