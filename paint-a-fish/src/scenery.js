import { createCanvas } from './art.js';

const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function outlined(ctx, path, fill) {
  ctx.fillStyle = fill;
  ctx.fill(path);
}

// Every piece draws in a box of 400 by 400, and stands on the bottom of it.
const SIZE = 400;

function grass(ctx, [dark, light]) {
  const rng = seeded(11);
  for (let i = 0; i < 13; i++) {
    const x = 60 + (280 * ((i * 5) % 13)) / 12;
    const lean = (x - 200) * 0.45 + (rng() - 0.5) * 60;
    const top = 30 + rng() * 190;
    const blade = new Path2D(`M${x - 13} 400 Q${x - 8 + lean * 0.3} ${(400 + top) / 2} ${x + lean} ${top} Q${x + 14 + lean * 0.3} ${(420 + top) / 2} ${x + 13} 400 Z`);
    outlined(ctx, blade, i % 3 ? dark : light);
  }
}

function fan(ctx, [color, tip]) {
  const rng = seeded(5);
  ctx.lineCap = 'round';
  const tips = [];
  const branch = (x, y, angle, length, width) => {
    const [toX, toY] = [x + Math.sin(angle) * length, y - Math.cos(angle) * length];
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.sin(angle * 0.4) * length * 0.6, y - Math.cos(angle * 0.4) * length * 0.6, toX, toY);
    ctx.stroke();
    if (width < 13) return tips.push([toX, toY, width]);
    const spread = 0.42 + rng() * 0.16;
    for (const side of [-1, 1]) branch(toX, toY, angle + side * spread, length * (0.74 + rng() * 0.1), width * 0.74);
  };
  branch(200, 410, 0, 96, 40);
  for (const [x, y, width] of tips) {
    ctx.fillStyle = tip;
    ctx.beginPath();
    ctx.arc(x, y, width * 0.62, 0, Math.PI * 2);
    ctx.fill();
  }
}

function tubes(ctx, [side, rim, hole]) {
  const TUBES = [
    [92, 210, 62, -0.12],
    [306, 170, 66, 0.14],
    [196, 70, 84, 0.02],
    [262, 270, 52, 0.2],
    [134, 290, 48, -0.2],
  ];
  for (const [x, top, width, lean] of TUBES) {
    const base = 200 + (x - 200) * 0.6;
    const shift = lean * 40;
    outlined(ctx, new Path2D(`M${base - width * 0.32} 400 Q${x - width * 0.6 - shift} ${(top + 400) / 2} ${x - width / 2} ${top} H${x + width / 2} Q${x + width * 0.5 - shift} ${(top + 400) / 2} ${base + width * 0.32} 400 Z`), side);
    for (const [scale, fill] of [[1, rim], [0.7, hole]]) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.ellipse(x, top, (width / 2) * scale, width * 0.2 * scale, lean, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function brain(ctx, [color, groove]) {
  outlined(ctx, new Path2D('M20 400 C10 250 90 170 200 170 C310 170 390 250 380 400 Z'), color);
  ctx.strokeStyle = groove;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.stroke(
    new Path2D(
      'M60 370 C70 330 100 340 100 300 C100 260 140 270 150 230 M120 385 C130 340 160 350 160 310 C160 270 200 280 196 236 C194 214 220 204 240 206 M190 385 C190 340 226 350 224 310 C222 270 260 280 262 246 M260 385 C258 340 290 350 288 316 C286 284 316 284 320 270 M330 385 C326 350 350 350 352 330',
    ),
  );
}

function rocks(ctx, [dark, mid, light]) {
  outlined(ctx, new Path2D('M0 400 C-6 270 60 190 140 200 C200 206 220 260 236 400 Z'), dark);
  outlined(ctx, new Path2D('M130 400 C120 220 190 90 280 100 C370 112 404 260 400 400 Z'), mid);
  outlined(ctx, new Path2D('M190 260 C196 170 240 124 290 130 C330 136 340 170 320 180 C270 180 230 210 210 268 C200 290 190 280 190 260 Z'), light);
  outlined(ctx, new Path2D('M30 300 C40 250 80 226 120 230 C140 234 140 250 126 252 C90 256 66 280 54 312 C46 326 30 320 30 300 Z'), mid);
}

function kelp(ctx, [stem, leaf, berry]) {
  ctx.strokeStyle = stem;
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.stroke(new Path2D('M200 400 C180 300 220 200 200 30'));
  for (let i = 0; i < 9; i++) {
    const y = 370 - i * 38;
    const side = i % 2 ? 1 : -1;
    const reach = side * (112 - i * 7);
    const x = 200 + Math.sin(i * 0.9) * 8;
    outlined(ctx, new Path2D(`M${x} ${y} C${x + reach * 0.3} ${y - 58} ${x + reach} ${y - 62} ${x + reach * 1.1} ${y - 26} C${x + reach} ${y + 4} ${x + reach * 0.4} ${y + 10} ${x} ${y} Z`), leaf);
    if (i % 3 === 1) {
      ctx.fillStyle = berry;
      ctx.beginPath();
      ctx.arc(x - side * 20, y - 4, 13, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function star(ctx, [color, dot]) {
  ctx.fillStyle = ctx.strokeStyle = color;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 60;
  const arms = Array.from({ length: 10 }, (_, i) => {
    const angle = (i * Math.PI) / 5 + 0.2;
    const reach = i % 2 ? 50 : 150;
    return `${200 + Math.sin(angle) * reach} ${230 - Math.cos(angle) * reach}`;
  });
  const path = new Path2D(`M${arms.join('L')}Z`);
  ctx.fill(path);
  ctx.stroke(path);
  ctx.fillStyle = dot;
  for (let i = 0; i < 15; i++) {
    const angle = (Math.floor(i / 3) * 2 * Math.PI) / 5 + 0.2;
    const reach = 45 + (i % 3) * 48;
    ctx.beginPath();
    ctx.arc(200 + Math.sin(angle) * reach, 230 - Math.cos(angle) * reach, 13 - (i % 3) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function brush(ctx, [handle, shine, bristle, paint]) {
  outlined(ctx, new Path2D('M186 400 C184 330 172 280 178 200 H222 C228 280 216 330 214 400 Z'), handle);
  outlined(ctx, new Path2D('M190 380 C188 320 182 280 186 214 H196 C194 290 198 330 198 380 Z'), shine);
  outlined(ctx, new Path2D('M170 138 H230 L224 204 H176 Z'), '#b9c2d8');
  outlined(ctx, new Path2D('M176 160 H224 V170 H176 Z'), '#8f9ab8');
  outlined(ctx, new Path2D('M170 140 C150 100 168 60 204 14 C214 56 250 96 230 140 Z'), bristle);
  outlined(ctx, new Path2D('M160 92 C168 62 184 40 204 14 C212 50 236 74 239 104 C226 90 216 108 200 98 C186 88 176 106 160 92 Z'), paint);
}

function crayon(ctx, [color, paper, tip]) {
  outlined(ctx, new Path2D('M150 400 V130 H250 V400 Z'), color);
  outlined(ctx, new Path2D('M150 400 V170 H250 V400 Z'), paper);
  outlined(ctx, new Path2D('M150 196 H250 V210 H150 Z M150 224 H250 V232 H150 Z'), color);
  outlined(ctx, new Path2D('M160 130 L186 40 Q200 26 214 40 L240 130 Z'), tip);
}

function pot(ctx, [side, shade, paint]) {
  outlined(ctx, new Path2D('M50 150 L78 400 H322 L350 150 Z'), side);
  outlined(ctx, new Path2D('M270 150 L258 400 H322 L350 150 Z'), shade);
  for (const [ry, fill] of [[44, shade], [34, paint]]) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(200, 150, ry === 44 ? 156 : 140, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  outlined(ctx, new Path2D('M72 168 C84 186 128 196 160 190 V262 C160 286 128 286 128 262 V230 C128 214 108 214 108 230 V330 C108 354 78 354 77 330 Z'), paint);
}

function pebbles(ctx, colors) {
  const rng = seeded(3);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.ellipse(30 + (340 * ((i * 7) % 16)) / 15, 372 - rng() * 50, 20 + rng() * 12, 14 + rng() * 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

const picture = (draw, colors) => {
  let canvas;
  return () => {
    if (!canvas) {
      canvas = createCanvas(SIZE * 1.5, SIZE * 1.5);
      const ctx = canvas.getContext('2d');
      ctx.scale(1.5, 1.5);
      draw(ctx, colors);
    }
    return canvas;
  };
};

const PICTURES = {
  grass: picture(grass, ['#1c8f86', '#5fd0a8']),
  darkGrass: picture(grass, ['#1d5f8c', '#2f86ac']),
  pinkFan: picture(fan, ['#ff7f9c', '#ffc2cf']),
  goldFan: picture(fan, ['#f6b73c', '#ffe7a1']),
  redFan: picture(fan, ['#e2564a', '#ff9d85']),
  purpleTubes: picture(tubes, ['#7e63d6', '#b9a4ff', '#3c2a86']),
  greenTubes: picture(tubes, ['#3fae74', '#a5edb6', '#17614a']),
  brain: picture(brain, ['#ff9f7d', '#df6f5c']),
  greenBrain: picture(brain, ['#8fd17b', '#5aa65d']),
  rocks: picture(rocks, ['#5b5f9e', '#7377b8', '#9a9cd6']),
  farRocks: picture(rocks, ['#4a86c4', '#5a97d2', '#74aade']),
  kelp: picture(kelp, ['#2f7d4f', '#46b36a', '#ffd257']),
  star: picture(star, ['#ff6a5e', '#ffc3a6']),
  redBrush: picture(brush, ['#f6b73c', '#ffdf94', '#6b4a36', '#f0323c']),
  blueBrush: picture(brush, ['#e2564a', '#ff9d85', '#6b4a36', '#2f7df0']),
  farBrush: picture(brush, ['#a78fe0', '#b6a0e8', '#9a80d6', '#c3aff0']),
  greenCrayon: picture(crayon, ['#2f9e55', '#5fd07f', '#3cc26a']),
  orangeCrayon: picture(crayon, ['#e8772a', '#ffa95c', '#ff8a1f']),
  farCrayon: picture(crayon, ['#a78fe0', '#b6a0e8', '#a78fe0']),
  yellowPot: picture(pot, ['#f7f3ff', '#d9d0f2', '#ffd23d']),
  pinkPot: picture(pot, ['#f7f3ff', '#d9d0f2', '#ff6fb5']),
  tealPot: picture(pot, ['#f7f3ff', '#d9d0f2', '#2cc4b8']),
  pebbles: picture(pebbles, ['#ff9ad5', '#ffd76a', '#8fe0d0', '#ffffff', '#b89cf5']),
};

// `x` counts from the middle, where `edge` 1 is the right side of the screen. `z` is the depth, from 0 at the back.
const TANK = [
  { is: 'farRocks', edge: -0.62, x: 0, y: -0.85, size: 1.2, z: 0.02 },
  { is: 'farRocks', edge: 0.5, x: 0.1, y: -0.85, size: 0.95, z: 0.02 },
  { is: 'darkGrass', edge: 0.2, x: 0, y: -0.8, size: 0.6, z: 0.06, sway: 0.05 },
  { is: 'rocks', edge: -1, x: 0.3, y: -1, size: 1, z: 0.3 },
  { is: 'purpleTubes', edge: -1, x: 0.8, y: -0.98, size: 0.7, z: 0.35 },
  { is: 'goldFan', edge: 1, x: -0.72, y: -1, size: 0.95, z: 0.4, sway: 0.025 },
  { is: 'greenBrain', edge: 1, x: -1.2, y: -0.96, size: 0.46, z: 0.45 },
  { is: 'kelp', edge: -1, x: 0.22, y: -1.02, size: 1.35, z: 0.55, sway: 0.09 },
  { is: 'grass', edge: -0.16, x: 0, y: -1.02, size: 0.5, z: 0.6, sway: 0.05 },
  { is: 'star', edge: 0.18, x: 0, y: -0.93, size: 0.2, z: 0.62 },
  { is: 'brain', edge: -0.5, x: 0, y: -1.06, size: 0.5, z: 0.7 },
  { is: 'pinkFan', edge: -1, x: 0.42, y: -1.06, size: 0.8, z: 0.96, sway: 0.03 },
  { is: 'grass', edge: -1, x: 0.08, y: -1.06, size: 0.66, z: 0.98, sway: 0.07 },
  { is: 'greenTubes', edge: 1, x: -0.3, y: -1.08, size: 0.74, z: 0.95 },
  { is: 'redFan', edge: 1, x: -0.02, y: -1.08, size: 0.8, z: 0.97, sway: 0.03 },
  { is: 'grass', edge: 0.62, x: 0, y: -1.08, size: 0.5, z: 0.98, sway: 0.07 },
];

const STUDIO = [
  { is: 'farBrush', edge: -0.62, x: 0, y: -0.8, size: 1.15, z: 0.02 },
  { is: 'farCrayon', edge: -0.3, x: 0, y: -0.85, size: 0.8, z: 0.02 },
  { is: 'farCrayon', edge: 0.4, x: 0, y: -0.85, size: 0.95, z: 0.02 },
  { is: 'farBrush', edge: 0.72, x: 0, y: -0.8, size: 1.3, z: 0.02 },
  { is: 'orangeCrayon', edge: -1, x: 0.86, y: -1, size: 0.62, z: 0.45 },
  { is: 'tealPot', edge: -1, x: 0.62, y: -1.02, size: 0.46, z: 0.7 },
  { is: 'redBrush', edge: -1, x: 0.4, y: -1.04, size: 0.95, z: 0.6 },
  { is: 'pebbles', edge: -0.2, x: 0, y: -1, size: 0.4, z: 0.7 },
  { is: 'blueBrush', edge: 1, x: -0.58, y: -1.02, size: 0.9, z: 0.45 },
  { is: 'greenCrayon', edge: 1, x: -0.12, y: -1.02, size: 0.75, z: 0.5 },
  { is: 'yellowPot', edge: 1, x: -0.34, y: -1.04, size: 0.5, z: 0.7 },
  { is: 'pinkPot', edge: 0.3, x: 0, y: -1, size: 0.3, z: 0.6 },
  { is: 'pebbles', edge: 0.55, x: 0, y: -1.02, size: 0.4, z: 0.75 },
];

const pieces = (list) =>
  list.map(({ is, edge, x, y, size, z, sway }, i) => ({
    picture: PICTURES[is],
    z,
    // Returns where the piece stands when the view is `width` to each side of the middle.
    at: (width) => ({ x: edge * width + x, y, width: size, height: size, sway, phase: i * 1.7 }),
  }));

// The hills of sand hide the roots of what stands behind them.
export const SCENES = {
  tank: {
    water: { low: [0.1, 0.47, 0.8], middle: [0.24, 0.72, 0.95], high: [0.62, 0.93, 1], haze: [0.22, 0.62, 0.88] },
    dunes: [
      { z: 0.01, height: -0.5, seed: 4, tint: [0.42, 0.72, 0.84] },
      { z: 0.1, height: -0.66, seed: 1, tint: [0.93, 0.86, 0.62] },
      { z: 0.5, height: -0.85, seed: 6, tint: [1, 0.9, 0.66] },
    ],
    pieces: pieces(TANK),
  },
  studio: {
    water: { low: [0.6, 0.48, 0.88], middle: [0.77, 0.66, 0.96], high: [0.95, 0.88, 1], haze: [0.72, 0.6, 0.94] },
    dunes: [{ z: 0.1, height: -0.72, seed: 2, tint: [0.98, 0.9, 0.97] }],
    pieces: pieces(STUDIO),
  },
};

export const pipePicture = picturePipe();
function picturePipe() {
  let canvas;
  return () => {
    if (canvas) return canvas;
    canvas = createCanvas(256, 256);
    const ctx = canvas.getContext('2d');
    const paint = (stops, x, width) => {
      const gradient = ctx.createLinearGradient(0, 0, 0, 256);
      stops.forEach(([at, color]) => gradient.addColorStop(at, color));
      ctx.fillStyle = gradient;
      ctx.fillRect(x, 0, width, 256);
    };
    paint([[0, '#e08a12'], [0.18, '#ffc93d'], [0.3, '#fff0a8'], [0.42, '#ffc93d'], [1, '#c56a08']], 0, 256);
    paint([[0, '#c9502c'], [0.18, '#ff8356'], [0.3, '#ffc7ab'], [0.42, '#ff8356'], [1, '#a33a1e']], 96, 64);
    return canvas;
  };
}
