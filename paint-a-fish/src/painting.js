import { createCanvas, drawLines, drawLook, drawPaint, paintOf } from './art.js';
import { colorAt, createTrail } from './brushes.js';

// The longest side has this many pixels.
const PAINT_SIZE = 2000;
const PICTURE_SIZE = 900;
const LOOSE_STROKES = 10;

// Holds one fish as a child paints it. `paint` has the colors, and `lines` go on top of it.
export function createPainting(species) {
  const { width, height } = species;
  const scaleTo = (size) => size / Math.max(width, height);
  const paint = drawPaint(species, scaleTo(PAINT_SIZE));
  const lines = drawLines(species, scaleTo(PAINT_SIZE));
  const strokes = [];
  // Undo starts from this copy, which has the first strokes, because drawing all of them again takes long.
  const base = drawPaint(species, scaleTo(PAINT_SIZE));
  const inBase = new Set();

  function draw(ctx, { color, brush }, dabs) {
    for (const { x, y, radius, index } of dabs) {
      ctx.fillStyle = paintOf(ctx, colorAt(color, index), brush.pattern);
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function growBase() {
    for (const stroke of strokes.slice(inBase.size, -LOOSE_STROKES)) {
      draw(base, stroke, stroke.dabs);
      inBase.add(stroke);
    }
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
      growBase();
      return (point) => {
        const dabs = trail(point);
        stroke.dabs.push(...dabs);
        for (const ctx of inBase.has(stroke) ? [paint, base] : [paint]) draw(ctx, stroke, dabs);
      };
    },
    undo() {
      if (inBase.has(strokes.pop())) {
        inBase.clear();
        base.clearRect(0, 0, width, height);
        drawLook(base, species);
        growBase();
      }
      paint.save();
      paint.resetTransform();
      paint.globalCompositeOperation = 'copy';
      paint.drawImage(base.canvas, 0, 0);
      paint.restore();
      for (const stroke of strokes.slice(inBase.size)) draw(paint, stroke, stroke.dabs);
    },
    // Returns the finished fish, at the size that the tank needs.
    picture() {
      const scale = scaleTo(PICTURE_SIZE);
      const canvas = createCanvas(width * scale, height * scale);
      const ctx = canvas.getContext('2d');
      for (const image of [paint.canvas, lines]) ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas;
    },
  };
}
