// The touch screen acts as one more pad, under this key, with the state that `readPad` returns.
export const TOUCH = 'touch';

const BUTTONS = ['a', 'b', 'x', 'y', 'start', 'left', 'right', 'up', 'down'];

const STEER_DEADZONE = 0.08;
// A drag this far, as a fraction of the screen's shorter side, steers fully.
const STEER_REACH = 0.25;

// Steering grows with the square of the drag, so small drags make small corrections.
export function steerFrom(dx, range) {
  const reach = range > 0 ? Math.min(1, Math.abs(dx) / range) : 0;
  const past = Math.max(0, (reach - STEER_DEADZONE) / (1 - STEER_DEADZONE));
  return past && Math.sign(dx) * past ** 2;
}

// A Steam Deck has a touch screen too, but it also has trackpads, which hover.
export const firstMode = ({ touchScreen, hover }) => (touchScreen && !hover ? 'touch' : 'pad');

export function createTouchPad() {
  let held = {};
  let previous = {};
  let taps = new Set();
  let steer = 0;
  return {
    hold(button, on) {
      held[button] = on;
    },
    // A tap counts as a press even when it ends before the next read.
    tap(button) {
      taps.add(button);
    },
    steer(value) {
      steer = value;
    },
    releaseAll() {
      held = {};
      steer = 0;
    },
    read() {
      const now = Object.fromEntries(BUTTONS.map((name) => [name, Boolean(held[name])]));
      const pressed = Object.fromEntries(BUTTONS.map((name) => [name, (now[name] && !previous[name]) || taps.has(name)]));
      previous = now;
      taps = new Set();
      return { held: now, pressed, steer, throttle: now.a ? 1 : 0, brake: now.b ? 1 : 0 };
    },
  };
}

function part(parent, className, label = '') {
  const node = document.createElement('div');
  node.className = className;
  node.textContent = label;
  node.setAttribute('aria-hidden', 'true');
  parent.append(node);
  return node;
}

// Calls `down` when a finger lands on a free `node`, then `move` and `up` for that finger only.
function track(node, { down, move = () => {}, up = () => {} }) {
  let finger = null;
  node.addEventListener('pointerdown', (event) => {
    if (finger !== null) return;
    finger = event.pointerId;
    down(event);
  });
  node.addEventListener('pointermove', (event) => event.pointerId === finger && move(event));
  const lift = (event) => {
    if (event.pointerId !== finger) return;
    finger = null;
    up(event);
  };
  node.addEventListener('pointerup', lift);
  node.addEventListener('pointercancel', lift);
}

// Lays the race controls over `root`. A finger that was on a button when the screen changed
// never lifts from it, so this starts with every button up.
// Returns a function that shows the racer's item, or the horn, on its button.
export function showTouchControls(root, pad) {
  pad.releaseAll();
  const layer = part(root, 'touch-controls');
  const stick = part(layer, 'stick');
  const knob = part(stick, 'knob');
  let origin = 0;
  const steerTo = (dx) => {
    const range = Math.min(innerWidth, innerHeight) * STEER_REACH;
    pad.steer(steerFrom(dx, range));
    knob.style.translate = `${Math.max(-range, Math.min(range, dx))}px 0`;
  };
  track(stick, {
    down: (event) => {
      origin = event.clientX;
      steerTo(0);
    },
    move: (event) => steerTo(event.clientX - origin),
    up: () => steerTo(0),
  });

  const holdButton = (className, label, button) =>
    track(part(layer, className, label), {
      down: () => pad.hold(button, true),
      up: () => pad.hold(button, false),
    });
  holdButton('go', 'GO', 'a');
  holdButton('brake', 'BRAKE', 'b');

  const tapButton = (className, label, button) => track(part(layer, className, label), { down: () => pad.tap(button) });
  tapButton('use', '', 'x');
  tapButton('reset', '↺', 'y');
  tapButton('pause', '❚❚', 'start');

  const use = layer.querySelector('.use');
  part(use, 'icon');
  return (item) => (use.dataset.item = item ?? 'horn');
}
