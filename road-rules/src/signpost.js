import { moveTo } from './boxes.js';
import { project } from './cameras.js';
import { CREAM, INK } from './svg.js';

const SIGN_SIZE = 108;
const POST_HEIGHT = 78;
const FLY_TIME = 450; // Milliseconds.

// Returns the middle and the size of the sign, in the picture of the camera.
export function signAt(camera, spot) {
  const { x, y, scale } = project(camera, ...spot);
  return { x, y: y - POST_HEIGHT * scale, size: SIGN_SIZE * scale, foot: y, scale };
}

export function emptyPost(camera, spot) {
  const { x, y, foot, scale } = signAt(camera, spot);
  const plank = (width, color) => `<path d="M${x - 3 * scale} ${y}h${width * scale}V${foot}h${-width * scale}z" fill="${color}"/>`;
  return `${plank(6, '#7a5230')}${plank(3.6, '#c79a5b')}
    <g class="slot" transform="translate(${x} ${y})"><path d="M0 -56L56 0L0 56L-56 0Z" fill="${INK}aa" stroke="${CREAM}" stroke-width="5" stroke-dasharray="12 8"/><text y="21" text-anchor="middle">?</text></g>`;
}

// The sign that the player puts on the post.
export function createSign(section, { calm }) {
  let sign;
  return {
    putUp(card, box) {
      const image = card.querySelector('img');
      const from = image.getBoundingClientRect();
      sign = Object.assign(new Image(), { className: 'sign', src: image.src, alt: '' });
      section.append(sign);
      moveTo(sign, box);
      if (calm()) return;
      const start = { translate: `${from.x + (from.width - box.width) / 2}px ${from.y + (from.height - box.height) / 2}px`, scale: from.height / box.height };
      sign.animate([start, {}], { duration: FLY_TIME, easing: 'cubic-bezier(.3,.9,.4,1.05)' });
    },
    move: (box) => sign && moveTo(sign, box),
    takeDown() {
      const old = sign;
      sign = null;
      if (!old || calm()) old?.remove();
      else old.animate([{}, { opacity: 0, scale: 0.6 }], { duration: 200 }).finished.then(() => old.remove());
    },
  };
}
