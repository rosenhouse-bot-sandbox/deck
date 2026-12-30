import { WORLD } from './cameras.js';
import { clamp } from './motion.js';

// A picture shows its landscape only if that leaves the cars at least this large.
const READABLE = 0.5;
const CARD_SHAPE = 116 / 134;

const box = (x, y, width, height) => ({ x, y, width, height });
const cover = ({ width, height }) => Math.max(width / WORLD.width, height / WORLD.height);
const fit = ({ width, height }, [, , w, h]) => Math.min(width / w, height / h);

// Splits `area` into equal cells for the pictures of a scene. Room for the landscape comes first, and then size.
function grid({ x, y, width, height }, count, gap, { near, wide }) {
  let best;
  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns);
    const cell = { width: (width - (columns - 1) * gap) / columns, height: (height - (rows - 1) * gap) / rows };
    const landscape = fit(cell, wide) >= Math.max(READABLE, cover(cell));
    const scale = fit(cell, landscape ? wide : near);
    const better = !best || (landscape === best.landscape ? scale > best.scale : landscape);
    if (better) best = { landscape, scale, columns, ...cell };
  }
  return Array.from({ length: count }, (_, i) =>
    box(x + (i % best.columns) * (best.width + gap), y + Math.floor(i / best.columns) * (best.height + gap), best.width, best.height),
  );
}

// Returns the boxes on a screen of `width` by `height`, in pixels.
// `picture` is where the scene plays, and `choices` are the pictures or cards to choose from.
export function layout(scene, { width, height, insets = { top: 0, right: 0, bottom: 0, left: 0 } }) {
  const short = Math.min(width, height);
  const margin = clamp(short * 0.03, 10, 22);
  const gap = clamp(short * 0.028, 10, 20);
  const left = insets.left + margin;
  const right = width - insets.right - margin;
  const bottom = height - insets.bottom - margin;
  const bar = scene.question ? clamp(short * 0.13, 52, 80) : 0;
  const top = insets.top + (bar || margin);
  const heading = bar ? box(left, insets.top, right - left, bar) : null;
  const area = box(left, top, right - left, bottom - top);
  if (!scene.options.some(({ card }) => card)) return { heading, picture: area, choices: grid(area, scene.options.length, gap, scene) };

  const count = scene.options.length;
  if (area.width > area.height) {
    const cardHeight = Math.min((area.height - (count - 1) * gap) / count, (area.width * 0.24) / CARD_SHAPE);
    const cardWidth = cardHeight * CARD_SHAPE;
    const first = area.y + (area.height - count * cardHeight - (count - 1) * gap) / 2;
    return {
      heading,
      picture: { ...area, width: area.width - cardWidth - gap },
      choices: scene.options.map((_, i) => box(right - cardWidth, first + i * (cardHeight + gap), cardWidth, cardHeight)),
    };
  }
  const cardWidth = Math.min((area.width - (count - 1) * gap) / count, area.height * 0.24 * CARD_SHAPE);
  const cardHeight = cardWidth / CARD_SHAPE;
  const first = area.x + (area.width - count * cardWidth - (count - 1) * gap) / 2;
  return {
    heading,
    picture: { ...area, height: area.height - cardHeight - gap },
    choices: scene.options.map((_, i) => box(first + i * (cardWidth + gap), bottom - cardHeight, cardWidth, cardHeight)),
  };
}

// Returns the part of the world that a picture of this size shows.
// A whole picture shows as much as it can. A picture among others comes as close as it can.
export function crop(size, { near, wide }, { whole = false } = {}) {
  const least = cover(size);
  const target = fit(size, wide) >= (whole ? least : READABLE) ? wide : near;
  const scale = whole ? least : Math.max(least, fit(size, target));
  const [width, height] = [size.width / scale, size.height / scale];
  return {
    x: clamp(target[0] + target[2] / 2 - width / 2, 0, WORLD.width - width),
    y: clamp(target[1] + target[3] / 2 - height / 2, 0, WORLD.height - height),
    width,
    height,
  };
}
