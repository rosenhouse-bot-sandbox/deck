const INK = 'rgb(24 32 72 / 0.42)';
const INK_WIDTH = 7;
const TILE = 72;

export function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  return canvas;
}

const circle = (ctx, x, y, r, fill) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
};

const TILES = {
  spots(ctx, fill) {
    circle(ctx, TILE * 0.25, TILE * 0.25, TILE * 0.17, fill);
    circle(ctx, TILE * 0.75, TILE * 0.75, TILE * 0.17, fill);
  },
  stripes(ctx, fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, TILE / 2, TILE);
  },
  scales(ctx, fill) {
    ctx.fillStyle = fill;
    for (const [x, y] of [[0, 0.5], [0.5, 0], [0.5, 1]]) {
      ctx.beginPath();
      ctx.arc(x * TILE, y * TILE, TILE * 0.4, -Math.PI / 2, Math.PI / 2);
      ctx.fill();
    }
  },
};

const tiles = new Map();

// What to fill with: a color, or a repeating pattern in that color with gaps that let older paint show.
export function paintOf(ctx, color, pattern) {
  if (!pattern) return color;
  const key = `${pattern} ${color}`;
  if (!tiles.has(key)) {
    const tile = createCanvas(TILE * 2, TILE * 2);
    const tileCtx = tile.getContext('2d');
    tileCtx.scale(2, 2);
    TILES[pattern](tileCtx, color);
    const paint = ctx.createPattern(tile, 'repeat');
    paint.setTransform(new DOMMatrix().scale(0.5));
    tiles.set(key, paint);
  }
  return tiles.get(key);
}

// Draws a fish with its colors from nature, and keeps whatever is drawn next inside its outline.
export function drawLook(ctx, { fins, body, look }) {
  ctx.globalCompositeOperation = 'source-over';
  for (const { d, fill } of [...fins, body]) {
    ctx.fillStyle = fill;
    ctx.fill(new Path2D(d));
  }
  ctx.save();
  ctx.clip(new Path2D(body.d));
  for (const { d, fill, pattern } of look) {
    ctx.fillStyle = paintOf(ctx, fill, pattern);
    ctx.fill(new Path2D(d));
  }
  ctx.restore();
  ctx.globalCompositeOperation = 'source-atop';
}

function drawEye(ctx, [x, y, r]) {
  circle(ctx, x, y, r * 1.12, INK);
  circle(ctx, x, y, r, '#fff');
  circle(ctx, x - r * 0.18, y + r * 0.05, r * 0.66, '#1b2148');
  circle(ctx, x - r * 0.38, y - r * 0.24, r * 0.24, '#fff');
}

function layer({ width, height }, scale) {
  const ctx = createCanvas(width * scale, height * scale).getContext('2d');
  ctx.scale(scale, scale);
  return ctx;
}

// The layer that a child paints on.
export function drawPaint(species, scale) {
  const ctx = layer(species, scale);
  drawLook(ctx, species);
  return ctx;
}

// What goes on top of the paint: light from above, the lines and the eye.
export function drawLines(species, scale) {
  const { width, height, body, lines, eye } = species;
  const ctx = layer(species, scale);
  const light = ctx.createLinearGradient(0, 0, 0, height);
  light.addColorStop(0, 'rgb(255 255 255 / 0.3)');
  light.addColorStop(0.45, 'rgb(255 255 255 / 0)');
  light.addColorStop(0.6, 'rgb(20 30 90 / 0)');
  light.addColorStop(1, 'rgb(20 30 90 / 0.3)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = INK;
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const { d, shade, width: lineWidth = INK_WIDTH } of [body, ...lines]) {
    const path = new Path2D(d);
    ctx.lineWidth = lineWidth;
    if (shade) {
      ctx.fillStyle = 'rgb(24 32 72 / 0.14)';
      ctx.fill(path);
    }
    ctx.stroke(path);
  }
  drawEye(ctx, eye);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(drawPaint(species, scale).canvas, 0, 0, width, height);
  return ctx.canvas;
}

export function drawFish(species, scale) {
  const ctx = drawPaint(species, scale);
  ctx.drawImage(drawLines(species, scale), 0, 0, species.width, species.height);
  return ctx.canvas;
}
