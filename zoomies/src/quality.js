const SLOW_FRAME = 1 / 25;
const WINDOW = 40;
const STEP = 0.8;
const LOWEST = 0.5;

// Lowers the picture's resolution on machines too slow to draw it in full.
export function createQuality() {
  let frames = 0;
  let seconds = 0;
  const quality = {
    scale: 1,
    // Counts one frame that took `dt` seconds. Returns whether the scale changed.
    frame(dt) {
      frames++;
      seconds += dt;
      if (frames < WINDOW) return false;
      const slow = seconds / frames > SLOW_FRAME;
      frames = seconds = 0;
      if (!slow || quality.scale === LOWEST) return false;
      quality.scale = Math.max(LOWEST, quality.scale * STEP);
      return true;
    },
  };
  return quality;
}
