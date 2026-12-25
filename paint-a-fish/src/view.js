const GAP = 1.2;
export const FRAME = 0.07;

const clamp01 = (value) => Math.max(0, Math.min(1, value));
export const smooth = (t) => t * t * (3 - 2 * t);
export const mix = (a, b, t) => a + (b - a) * t;
// Returns how far `time` is between two moments, from 0 to 1.
export const during = (time, [from, to]) => clamp01((time - from) / (to - from));

// The view is `width` to each side of its middle, and 1 up and down. The studio is this far to the right of the tank.
export const studioAt = (width) => 2 * width + GAP;

// The glass of the tank is just out of view, and the glass of the studio is just in view.
export const tankGlass = (width) => ({ x: 0, width: width + 0.02, height: 1.02 });
export const studioGlass = (width) => ({ x: studioAt(width), width: width - 0.04, height: 0.96 });

// A view is `at` 0 in front of the tank, and at 1 in front of the studio.
export const VIEWS = { tank: { at: 0, zoom: 1 }, studio: { at: 1, zoom: 1 } };

// Returns the view on the way from one view to another, `t` from 0 to 1. It pulls back to show the tank and the studio
// side by side, and then moves in.
export function viewBetween(from, to, t, width) {
  const both = width / (studioAt(width) / 2 + width + 0.15);
  const back = smooth(clamp01(Math.min(t, 1 - t) / 0.4)) * Math.abs(to.at - from.at);
  return { at: mix(from.at, to.at, smooth(during(t, [0.2, 0.8]))), zoom: mix(from.zoom, to.zoom, smooth(t)) * mix(1, both, back) };
}
