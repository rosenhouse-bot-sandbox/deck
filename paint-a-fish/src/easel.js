import { BRUSHES, COLORS, colorAt, createTrail } from './brushes.js';
import { createCanvas, paintOf } from './art.js';

// The side of a brush's sample, in the same units as the brush, and in pixels.
const SAMPLE = 130;
const SAMPLE_PIXELS = 136;
const SAMPLE_STROKE = [[45, 85], [85, 45]];
const RAINBOW_SQUEEZE = 12;
const RAINBOW = `conic-gradient(${Array.from({ length: 13 }, (_, i) => `hsl(${i * 30} 95% 58%)`).join()})`;

const choice = (name, { id }, label, checked) => {
  const input = Object.assign(document.createElement('input'), { type: 'radio', name, value: id, checked });
  input.setAttribute('aria-label', label);
  return input;
};
const capitalized = (word) => word[0].toUpperCase() + word.slice(1);

// The screen where a child paints. Every finger paints, and strokes may start next to the fish.
export function createEasel(section, { onColor, onUndo, onBack, onRelease }) {
  const form = section.querySelector('form');
  const board = section.querySelector('.board');
  const release = section.querySelector('.release');
  const undo = section.querySelector('.undo');
  const samples = new Map();
  const fingers = new Map();
  let painting = null;

  for (const color of COLORS) {
    const input = choice('color', color, capitalized(color.id), color.id === 'pink');
    input.style.background = color.value ?? RAINBOW;
    form.querySelector('.colors').append(input);
  }
  for (const brush of BRUSHES) {
    const canvas = createCanvas(SAMPLE_PIXELS, SAMPLE_PIXELS);
    samples.set(brush, canvas.getContext('2d'));
    const label = document.createElement('label');
    label.append(choice('brush', brush, `${capitalized(brush.id)} brush`, brush.id === 'big'), canvas);
    form.querySelector('.brushes').append(label);
  }

  const chosen = (list, name) => list.find(({ id }) => id === new FormData(form).get(name));

  // Shows what each brush does with the chosen color.
  function showSamples() {
    const color = chosen(COLORS, 'color');
    for (const [brush, ctx] of samples) {
      ctx.reset();
      ctx.scale(SAMPLE_PIXELS / SAMPLE, SAMPLE_PIXELS / SAMPLE);
      const trail = createTrail(brush);
      for (const [x, y] of SAMPLE_STROKE) {
        for (const dab of trail({ x, y })) {
          ctx.fillStyle = paintOf(ctx, colorAt(color, dab.index * RAINBOW_SQUEEZE), brush.pattern);
          ctx.beginPath();
          ctx.arc(dab.x, dab.y, dab.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function showProgress() {
    release.classList.toggle('ready', painting.started);
    release.inert = undo.inert = !painting.started;
  }

  function pointOf({ clientX, clientY }) {
    const { x, y, width } = painting.paint.getBoundingClientRect();
    const scale = painting.species.width / width;
    return { x: (clientX - x) * scale, y: (clientY - y) * scale };
  }

  form.addEventListener('change', ({ target }) => {
    showSamples();
    if (target.name === 'color') onColor(COLORS.findIndex(({ id }) => id === target.value));
  });
  form.addEventListener('submit', (event) => event.preventDefault());

  board.addEventListener('pointerdown', (event) => {
    if (event.button) return;
    board.setPointerCapture(event.pointerId);
    const extend = painting.stroke(chosen(COLORS, 'color'), chosen(BRUSHES, 'brush'));
    fingers.set(event.pointerId, extend);
    extend(pointOf(event));
    showProgress();
  });
  board.addEventListener('pointermove', (event) => {
    const extend = fingers.get(event.pointerId);
    if (extend) for (const step of event.getCoalescedEvents()) extend(pointOf(step));
  });
  for (const type of ['pointerup', 'pointercancel']) board.addEventListener(type, ({ pointerId }) => fingers.delete(pointerId));

  undo.addEventListener('click', () => {
    fingers.clear();
    painting.undo();
    showProgress();
    onUndo();
  });
  section.querySelector('.back').addEventListener('click', () => onBack(painting));
  release.addEventListener('click', () => onRelease(painting, painting.paint.getBoundingClientRect()));
  showSamples();

  return {
    // Shows a painting, which grows out of `from`, the place of the chosen fish on the page.
    open(next, from) {
      painting = next;
      const { width, height } = painting.species;
      const stack = document.createElement('div');
      stack.className = 'fish';
      stack.style.setProperty('--ratio', width / height);
      stack.append(painting.paint, painting.lines);
      board.replaceChildren(stack);
      showProgress();
      const to = stack.getBoundingClientRect();
      const [dx, dy] = [from.x + from.width / 2 - to.x - to.width / 2, from.y + from.height / 2 - to.y - to.height / 2];
      if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
        stack.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width})` }, {}], { duration: 450, easing: 'cubic-bezier(0.3, 1.4, 0.5, 1)' });
      }
    },
  };
}
