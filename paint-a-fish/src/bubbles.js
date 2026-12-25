const RISE = 0.35;
const TOP = 1.1;

// Bubbles that rise and wiggle.
export function createBubbles(rng = Math.random) {
  const bubbles = [];
  return {
    bubbles,
    blow(x, y, count, spread = 0.05) {
      for (let i = 0; i < count; i++) {
        const offset = () => (rng() - 0.5) * 2 * spread;
        bubbles.push({ x: x + offset(), y: y + offset(), size: 0.02 + rng() * 0.05, phase: rng() * 6, vx: offset() * 4 });
      }
    },
    step(dt) {
      for (const bubble of bubbles) {
        bubble.phase += dt * 4;
        bubble.vx *= Math.exp(-3 * dt);
        bubble.x += (bubble.vx + Math.sin(bubble.phase) * 0.05) * dt;
        bubble.y += (RISE + bubble.size * 3) * dt;
      }
      for (let i = bubbles.length - 1; i >= 0; i--) if (bubbles[i].y > TOP) bubbles.splice(i, 1);
    },
  };
}
