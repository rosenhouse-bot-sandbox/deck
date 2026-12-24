// DOSBox key codes.
export const KEY = { space: 32, esc: 256, enter: 257, backspace: 259, right: 262, left: 263, down: 264, up: 265, f1: 290 };

export const BUTTON = { a: 0, b: 1, x: 2, y: 3, view: 8, menu: 9, up: 12, down: 13, left: 14, right: 15 };

const PAD_KEYS = [
  [BUTTON.a, KEY.space],
  [BUTTON.b, KEY.esc],
  [BUTTON.x, KEY.enter],
  [BUTTON.view, KEY.f1],
  [BUTTON.up, KEY.up],
  [BUTTON.down, KEY.down],
  [BUTTON.left, KEY.left],
  [BUTTON.right, KEY.right],
];

// The same pad, with the left stick pushed past half way counted as the D-pad.
export function withStick(pad) {
  const [x = 0, y = 0] = pad.axes;
  const stick = { [BUTTON.left]: x < -0.5, [BUTTON.right]: x > 0.5, [BUTTON.up]: y < -0.5, [BUTTON.down]: y > 0.5 };
  return { index: pad.index, buttons: pad.buttons.map((b, i) => ({ pressed: b.pressed || Boolean(stick[i]) })) };
}

export function padKeys(pad) {
  const { buttons } = withStick(pad);
  return new Set(PAD_KEYS.filter(([button]) => buttons[button]?.pressed).map(([, key]) => key));
}

// Call with the keys that are down now.
export function createHeld(send) {
  let held = new Set();
  return (keys) => {
    const next = new Set(keys);
    for (const key of held) if (!next.has(key)) send(key, false);
    for (const key of next) if (!held.has(key)) send(key, true);
    held = next;
  };
}

// Buttons that went down since the last call, across all pads. Buttons held when a pad appears do not count.
export function createPresses() {
  const before = new Map();
  return (pads) => pads.flatMap((pad) => {
    const down = pad.buttons.flatMap((b, i) => (b.pressed ? [i] : []));
    const was = before.get(pad.index) ?? down;
    before.set(pad.index, down);
    return down.filter((i) => !was.includes(i));
  });
}

const CODES = {
  ArrowRight: KEY.right, ArrowLeft: KEY.left, ArrowDown: KEY.down, ArrowUp: KEY.up,
  Enter: KEY.enter, Escape: KEY.esc, Space: KEY.space, Backspace: KEY.backspace,
  Minus: 45, Period: 46, Slash: 47, Equal: 61,
  NumpadDecimal: 330, NumpadDivide: 331, NumpadMultiply: 332, NumpadSubtract: 333, NumpadAdd: 334, NumpadEnter: 335,
  ShiftLeft: 340, ShiftRight: 344, F1: 290, F2: 291, F3: 292,
};

export function keyFor(code) {
  if (/^Key[A-Z]$/.test(code)) return code.charCodeAt(3);
  if (/^Digit\d$/.test(code)) return code.charCodeAt(5);
  if (/^Numpad\d$/.test(code)) return 320 + Number(code[6]);
  return CODES[code];
}
