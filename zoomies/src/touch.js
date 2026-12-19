// The touch screen acts as one more pad, under this key, with the state that `readPad` returns.
export const TOUCH = 'touch';

const BUTTONS = ['a', 'b', 'x', 'y', 'start', 'left', 'right', 'up', 'down'];

export const steerFrom = (dx, range) => Math.max(-1, Math.min(1, dx / range));

// A Steam Deck has a touch screen too, but it also has trackpads, which hover.
export const firstMode = ({ touchPoints, hover }) => (touchPoints > 0 && !hover ? 'touch' : 'pad');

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

function control(parent, className, label) {
  const node = document.createElement('div');
  node.className = className;
  node.textContent = label;
  node.setAttribute('aria-hidden', 'true');
  parent.append(node);
  return node;
}

// Calls `down` when a finger lands on `node`, then `move` and `up` for that finger only.
function track(node, { down, move = () => {}, up = () => {} }) {
  const fingers = new Set();
  node.addEventListener('pointerdown', (event) => {
    // A touch is captured without asking.
    if (event.pointerType === 'mouse') node.setPointerCapture(event.pointerId);
    fingers.add(event.pointerId);
    down(event);
  });
  node.addEventListener('pointermove', (event) => fingers.has(event.pointerId) && move(event));
  const lift = (event) => {
    if (fingers.delete(event.pointerId) && fingers.size === 0) up(event);
  };
  node.addEventListener('pointerup', lift);
  node.addEventListener('pointercancel', lift);
}

// Lays the race controls over `root`. A finger that was on a button when the screen changed
// never lifts from it, so this starts with every button up.
export function showTouchControls(root, pad) {
  pad.releaseAll();
  const layer = control(root, 'touch-controls', '');
  const stick = control(layer, 'stick', '');
  const knob = control(stick, 'knob', '');
  let origin = 0;
  const steerTo = (dx) => {
    const range = stick.clientHeight * 0.25;
    const steer = steerFrom(dx, range);
    pad.steer(steer);
    knob.style.translate = `${steer * range}px 0`;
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
    track(control(layer, `pedal ${className}`, label), {
      down: () => pad.hold(button, true),
      up: () => pad.hold(button, false),
    });
  holdButton('go', 'GO', 'a');
  holdButton('brake', 'BRAKE', 'b');

  const tapButton = (className, label, button) => track(control(layer, `tap ${className}`, label), { down: () => pad.tap(button) });
  tapButton('use', '★', 'x');
  tapButton('reset', '↺', 'y');
  tapButton('pause', '❚❚', 'start');
}
