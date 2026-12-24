// The touch screen acts as one more pad, under this key.
export const TOUCH = 'touch';

// Dragging this far, in CSS pixels, moves a racer across the whole road. It suits a thumb on any screen.
const ROAD_DRAG = 220;
// A finger that lifts this soon, in milliseconds, and moved no further than this, in pixels, made a tap.
const TAP_TIME = 250;
const TAP_REACH = 12;

// A Steam Deck has a touch screen too, but it also has trackpads, which hover.
// An iPad's trackpad does not make it a Steam Deck.
export const firstMode = ({ touchScreen, hover, ios }) => (ios || (touchScreen && !hover) ? 'touch' : 'pad');

// An iPad calls itself a Mac, so it is told apart by its touch screen.
export const isIos = ({ userAgent, maxTouchPoints }) => /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);

// Turns fingers into what a guided racer's driver reads: `slide`, the share of the road to move right by, and taps.
// Each finger is { id, x, y, time }.
export function createTouchPad() {
  const fingers = new Map();
  // Only one finger steers, so a tap with another does not.
  let steering = null;
  let slide = 0;
  let tapped = false;
  let dragged = false;
  return {
    // A finger that lands on the item button uses the item at once, and steers like any other.
    down({ id, x, y, time, onItem = false }) {
      if (onItem) tapped = true;
      fingers.set(id, { x, from: { x, y, time }, tap: !onItem });
      steering ??= id;
    },
    move({ id, x, y }) {
      const finger = fingers.get(id);
      if (!finger) return;
      if (id === steering) slide += (x - finger.x) / ROAD_DRAG;
      finger.x = x;
      const across = Math.abs(x - finger.from.x);
      if (Math.hypot(across, y - finger.from.y) > TAP_REACH) finger.tap = false;
      if (across > TAP_REACH) dragged = true;
    },
    up({ id, time }) {
      const finger = fingers.get(id);
      if (finger?.tap && time - finger.from.time < TAP_TIME) tapped = true;
      this.cancel({ id });
    },
    cancel({ id }) {
      fingers.delete(id);
      if (id === steering) steering = fingers.keys().next().value ?? null;
    },
    reset() {
      fingers.clear();
      steering = null;
      slide = 0;
      tapped = false;
    },
    // Returns whether the player has ever steered.
    hasDragged: () => dragged,
    // Returns what happened since the last read.
    read() {
      const state = { slide, pressed: { x: tapped } };
      slide = 0;
      tapped = false;
      return state;
    },
  };
}
