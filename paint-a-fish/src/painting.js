import { createCanvas, drawLines, drawLook, drawPaint, paintOf } from './art.js';
import { colorAt, createTrail } from './brushes.js';

// Of the longest side, in pixels.
const PAINT_SIZE = 2000;
const PICTURE_SIZE = 900;

// One fish as a child paints it. `paint` holds the colors, and `lines` go on top of it.
export function createPainting(species) {
  const { width, height } = species;
  const scaleTo = (size) => size / Math.max(width, height);
  const paint = drawPaint(species, scaleTo(PAINT_SIZE));
  const lines = drawLines(species, scaleTo(PAINT_SIZE));
  const strokes = [];

  function dab({ color, brush }, { x, y, radius, index }) {
    paint.fillStyle = paintOf(paint, colorAt(color, index), brush.pattern);
    paint.beginPath();
    paint.arc(x, y, radius, 0, Math.PI * 2);
    paint.fill();
  }

  return {
    species,
    paint: paint.canvas,
    lines,
    get started() {
      return strokes.length > 0;
    },
    // Starts a stroke, and returns a function that takes it to a point.
    stroke(color, brush) {
      const stroke = { color, brush, dabs: [] };
      const trail = createTrail(brush);
      strokes.push(stroke);
      return (point) => {
        for (const next of trail(point)) {
          stroke.dabs.push(next);
          dab(stroke, next);
        }
      };
    },
    undo() {
      strokes.pop();
      paint.clearRect(0, 0, width, height);
      drawLook(paint, species);
      for (const stroke of strokes) for (const next of stroke.dabs) dab(stroke, next);
    },
    // The finished fish, at the size that the tank needs.
    picture() {
      const scale = scaleTo(PICTURE_SIZE);
      const canvas = createCanvas(width * scale, height * scale);
      const ctx = canvas.getContext('2d');
      for (const image of [paint.canvas, lines]) ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas;
    },
  };
}
