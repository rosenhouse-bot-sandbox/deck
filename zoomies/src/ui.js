import { lapOf } from './race.js';
import { TOUCH } from './touch.js';
import { angleDiff } from './track.js';

const ordinal = (place) => `${place}${['st', 'nd', 'rd'][place - 1] ?? 'th'}`;

const ITEM_LABELS = { turbo: 'TURBO', shield: 'SHIELD', goo: 'GOO', ball: 'BALL' };
const css = (color) => `#${color.toString(16).padStart(6, '0')}`;
const percent = (fraction) => `${fraction * 100}%`;

function element(parent, className, text = '', tag = 'div') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  parent.append(node);
  return node;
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
  label(
    element(page, 'controls'),
    'RT or A: go   LT or B: brake   X: power-up   Y: back on track   ☰: pause',
    'Left thumb: steer   GO   BRAKE   ★ power-up   ↺ back on track   ❚❚ pause',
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
  for (const racer of [...race.racers].sort((a, b) => a.place - b.place)) {
    const row = element(list, `place ${racer.human ? 'human' : ''}`);
    row.style.setProperty('--player', css(racer.color));
    element(row, 'rank', ordinal(racer.place));
    element(row, 'name', racer.name);
    element(row, 'time', racer.finished ? `${racer.finishTime.toFixed(1)} s` : '');
  }
  hint(element(page, 'footer'), '', 'a', 'A: next race', 'Next race');
}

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
      return {
        racer,
        banner: element(panel, 'banner'),
        place: element(panel, 'place-badge'),
        lap: element(panel, 'lap'),
        speed: element(panel, 'speed'),
        item: element(panel, 'item'),
        notice: element(panel, 'notice'),
      };
    });

  const keys = (racer) => (racer.pad === TOUCH ? { use: '★', reset: '↺' } : { use: 'X', reset: 'Y' });
  const noticeFor = (racer, pads) => {
    const { tan } = race.track;
    const along = Math.atan2(tan[racer.index].x, tan[racer.index].z);
    if (racer.finished) return `Finished ${ordinal(racer.place)}!`;
    if (!pads.has(racer.pad)) return 'Controller lost';
    if (racer.speed > 5 && Math.abs(angleDiff(racer.slide, along)) > 2) return `Turn around! (${keys(racer).reset})`;
    return '';
  };

  return {
    update(pads) {
      for (const { racer, banner, place, lap, speed, item, notice } of panels) {
        banner.textContent = race.phase === 'countdown' ? Math.ceil(race.countdown) : race.time < 1 ? 'GO!' : '';
        place.textContent = ordinal(racer.place);
        lap.textContent = `Lap ${lapOf(race, racer)}/${race.laps}`;
        speed.textContent = `${Math.round(Math.abs(racer.speed) * 3.6)} km/h`;
        item.textContent = racer.item ? `${ITEM_LABELS[racer.item]} (${keys(racer).use})` : '';
        item.dataset.item = racer.item ?? '';
        notice.textContent = noticeFor(racer, pads);
      }
    },
  };
}
