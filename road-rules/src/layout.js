import { mixBox } from './boxes.js';
import { WORLD } from './cameras.js';
import { clamp, mix } from './motion.js';

// A picture among others shows its landscape only if that leaves the cars at least this large.
const READABLE = 0.48;
const CARD_SHAPE = 116 / 134;
const LOOSE = 8; // It is around the map button.

const box = (x, y, width, height) => ({ x, y, width, height });
const cover = ({ width, height }) => Math.max(width / WORLD.width, height / WORLD.height);
const fit = ({ width, height }, [, , w, h]) => Math.min(width / w, height / h);
const hasLandscape = (size, { wide }) => fit(size, wide) >= Math.max(READABLE, cover(size));

// Splits `area` into equal cells, without holes. Room for the landscape comes first, and then size.
function grid({ x, y, width, height }, count, gap, scene) {
  let best;
  for (let columns = 1; columns <= count; columns++) {
    if (count % columns) continue;
    const rows = count / columns;
    const cell = { width: (width - (columns - 1) * gap) / columns, height: (height - (rows - 1) * gap) / rows };
    const landscape = hasLandscape(cell, scene);
    const scale = fit(cell, landscape ? scene.wide : scene.near);
    const better = !best || (landscape === best.landscape ? scale > best.scale : landscape);
    if (better) best = { landscape, scale, columns, ...cell };
  }
  return Array.from({ length: count }, (_, i) =>
    box(x + (i % best.columns) * (best.width + gap), y + Math.floor(i / best.columns) * (best.height + gap), best.width, best.height),
  );
}

// Splits a strip of `size` off the right of a wide screen, or off the bottom of an upright one.
function split({ x, y, width, height }, upright, size, gap) {
  return upright
    ? [box(x, y, width, height - size - gap), box(x, y + height - size, width, size)]
    : [box(x, y, width - size - gap, height), box(x + width - size, y, size, height)];
}

function cards(strip, upright, count, gap) {
  const height = upright ? strip.height : strip.width / CARD_SHAPE;
  const width = height * CARD_SHAPE;
  const [room, step] = upright ? [strip.width, width + gap] : [strip.height, height + gap];
  const first = (room - count * step + gap) / 2;
  return Array.from({ length: count }, (_, i) => {
    const along = first + i * step;
    return upright ? box(strip.x + along, strip.y, width, height) : box(strip.x, strip.y + along, width, height);
  });
}

// Returns the boxes on a screen of `width` by `height`, in pixels.
// `picture` is where the scene plays, and `choices` are the pictures or cards to choose from.
// At the end, the picture shrinks to `finale`, and the lesson is on the `board` beside it.
export function layout(scene, { width, height, insets = { top: 0, right: 0, bottom: 0, left: 0 } }) {
  const upright = height >= width;
  const short = Math.min(width, height);
  const margin = clamp(short * 0.03, 10, 22);
  const gap = clamp(short * 0.028, 10, 20);
  const tap = clamp(short * 0.08, 46, 64);
  const bar = tap + 2 * LOOSE;
  const left = insets.left + margin;
  const top = insets.top + (upright ? LOOSE / 2 : margin);
  const screen = box(left, top, width - insets.right - margin - left, height - insets.bottom - margin - top);
  const belowBar = box(left, top + bar, screen.width, screen.height - bar);
  const back = box(left + LOOSE, top + LOOSE, tap, tap);

  // On a wide screen, the heading is on the picture, which needs all the height for its landscape.
  const area = upright ? belowBar : screen;
  const [finale, board] = split(area, upright, upright ? clamp(short * 0.36, 136, 210) : clamp(area.width * 0.28, 196, 340), gap);
  const count = scene.options.length;
  const headingIn = ({ width }) => box(left + bar, top + LOOSE, width - bar - LOOSE, tap);
  if (!scene.options[0].card) return { back, heading: headingIn(screen), picture: area, choices: grid(belowBar, count, gap, scene), finale, board };

  const share = (length) => (length - (count - 1) * gap) / count;
  const thickness = upright ? Math.min(share(area.width) / CARD_SHAPE, area.height * 0.24) : Math.min(share(area.height) * CARD_SHAPE, area.width * 0.24);
  const [picture, strip] = split(area, upright, thickness, gap);
  return { back, heading: headingIn(upright ? screen : picture), picture, choices: cards(strip, upright, count, gap), finale, board };
}

// Returns the part of the world that a picture of this size shows.
// A whole picture shows as much as it can. A picture among others comes as close as it can.
export function crop(size, scene, { whole = false } = {}) {
  const least = cover(size);
  const { near, wide } = scene;
  const target = whole || hasLandscape(size, scene) ? wide : near;
  const scale = whole ? least : Math.max(least, fit(size, target));
  const [width, height] = [size.width / scale, size.height / scale];
  return {
    x: clamp(target[0] + target[2] / 2 - width / 2, 0, WORLD.width - width),
    // The landscape is at the top, so the empty road in front gets no extra room.
    y: clamp(target[1] + target[3] - height, 0, WORLD.height - height),
    width,
    height,
  };
}

// Returns a function that finds where a place in the world is on the page, when `view` of the world fills `box`.
export function placeOn(box, view) {
  const scale = box.width / view.width;
  return ({ x, y }) => ({ x: box.x + (x - view.x) * scale, y: box.y + (y - view.y) * scale, scale });
}

// Returns the box and the view of a picture that grows from one box and view to another. The view keeps the shape of the box, so nothing is stretched.
export function between([fromBox, fromView], [toBox, toView], k) {
  const size = mixBox(fromBox, toBox, k);
  const scale = mix(fromBox.width / fromView.width, toBox.width / toView.width, k);
  const [width, height] = [size.width / scale, size.height / scale];
  const middle = (from, to, length) => mix(from, to, k) - length / 2;
  const x = middle(fromView.x + fromView.width / 2, toView.x + toView.width / 2, width);
  const y = middle(fromView.y + fromView.height / 2, toView.y + toView.height / 2, height);
  return [size, { x: clamp(x, 0, WORLD.width - width), y: clamp(y, 0, WORLD.height - height), width, height }];
}
