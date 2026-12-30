import { BUTTON, createButtons, createRepeat, direction, neighbor } from '../../hub/site/nav.js';

const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

// Lets a keyboard or a controller move the focus, press what has it, and go back.
// `targets` returns what can have the focus, and the first one gets it first.
export function createControls({ targets, onBack }) {
  const readers = new Map();
  const repeat = createRepeat();

  const uses = (input) => (document.body.dataset.input = input);
  function focus(target) {
    uses('buttons');
    target?.focus({ focusVisible: true });
  }
  const focused = () => targets().indexOf(document.activeElement);
  function move(dir) {
    const all = targets();
    const from = focused();
    focus(all[from < 0 ? 0 : neighbor(all.map((target) => target.getBoundingClientRect()), from, dir)]);
  }

  addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape') onBack();
    if (ARROWS[event.key]) {
      event.preventDefault();
      move(ARROWS[event.key]);
    } else uses('buttons');
  });
  addEventListener('pointerdown', () => uses('touch'), { capture: true });
  // Buttons held on the page before this one do not count.
  addEventListener('pageshow', () => readers.clear());

  return {
    poll(now) {
      let dir = null;
      for (const pad of navigator.getGamepads()) {
        if (!pad?.connected) continue;
        if (!readers.has(pad.index)) {
          readers.set(pad.index, createButtons());
          if (focused() < 0) focus(targets()[0]);
        }
        const pressed = readers.get(pad.index)(pad);
        dir ??= direction(pad);
        if (pressed.includes(BUTTON.b)) onBack();
        else if (pressed.includes(BUTTON.a) || pressed.includes(BUTTON.start)) {
          if (focused() < 0) focus(targets()[0]);
          else document.activeElement.click();
        }
      }
      const step = repeat(dir, now);
      if (step) move(step);
    },
  };
}
