import { BUTTON, createButtons, createRepeat, direction, neighbor } from '../../hub/site/nav.js';

const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

// Lets a keyboard or a controller move the focus, press what has it, and go back.
// `targets` returns what can have the focus, with the best one first. `onSkip` is for a press while nothing has it.
export function createControls({ targets, onSkip, onBack }) {
  const readers = new Map();
  const repeat = createRepeat();

  const uses = (input) => (document.body.dataset.input = input);
  function focus(target) {
    uses('buttons');
    target?.focus({ focusVisible: true });
  }
  const focused = () => targets().indexOf(document.activeElement);
  // The way back gets the focus only from a move toward it.
  const best = () => targets().find((target) => !target.matches('.back'));
  const focusBest = () => focused() < 0 && focus(best());
  function move(dir) {
    const all = targets();
    const from = focused();
    focus(from < 0 ? best() : all[neighbor(all.map((target) => target.getBoundingClientRect()), from, dir)]);
  }
  function press() {
    if (focused() >= 0) document.activeElement.click();
    else if (best()) focus(best());
    else onSkip();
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
    // Focuses the best target again after a new screen appeared.
    refocus: () => document.body.dataset.input === 'buttons' && focusBest(),
    poll(now) {
      let dir = null;
      for (const pad of navigator.getGamepads()) {
        if (!pad?.connected) continue;
        if (!readers.has(pad.index)) {
          readers.set(pad.index, createButtons());
          focusBest();
        }
        const pressed = readers.get(pad.index)(pad);
        dir ??= direction(pad);
        if (pressed.includes(BUTTON.b)) onBack();
        else if (pressed.includes(BUTTON.a) || pressed.includes(BUTTON.start)) press();
      }
      const step = repeat(dir, now);
      if (step) move(step);
    },
  };
}
