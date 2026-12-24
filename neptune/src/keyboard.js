import { BUTTON, KEY } from './controls.js';

const character = (c) => [c, c.charCodeAt(0)];
const ROWS = [
  [...'1234567890'].map(character),
  [...'QWERTYUIOP'].map(character),
  [...[...'ASDFGHJKL'].map(character), ['⌫', KEY.backspace]],
  [...[...'ZXCVBNM'].map(character), ['.', 46], ['/', 47], ['-', 45]],
  [['+', 334], ['*', 332], ['=', 61], ['Space', KEY.space], ['Enter', KEY.enter], ['Close', null]],
];
const STEPS = { [BUTTON.up]: [-1, 0], [BUTTON.down]: [1, 0], [BUTTON.left]: [0, -1], [BUTTON.right]: [0, 1] };
const wrap = (i, length) => (i + length) % length;

// An on-screen keyboard for names and math answers.
export function createKeyboard(element, type, ringed) {
  let row = 2;
  let column = 0;
  const focus = () => buttons[row][column].focus({ focusVisible: ringed() });
  const close = () => (element.hidden = true);
  const buttons = ROWS.map((keys, r) => {
    const line = document.createElement('div');
    element.append(line);
    return keys.map(([label, key], c) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => {
        [row, column] = [r, c];
        if (key === null) close();
        else type(key);
      });
      line.append(button);
      return button;
    });
  });

  return {
    get open() {
      return !element.hidden;
    },
    show() {
      element.hidden = false;
      focus();
    },
    press(button) {
      if (button === BUTTON.a) buttons[row][column].click();
      else if (button === BUTTON.b || button === BUTTON.y) close();
      else if (button === BUTTON.x) type(KEY.enter);
      else if (STEPS[button]) {
        const [down, across] = STEPS[button];
        row = wrap(row + down, buttons.length);
        column = down ? Math.min(column, buttons[row].length - 1) : wrap(column + across, buttons[row].length);
        focus();
      }
    },
  };
}
