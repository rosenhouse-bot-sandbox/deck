import { createCanvas } from './art.js';
import { FLOOR, GLASS, homesAt, mix, wallAt } from './view.js';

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
  for (const [rx, ry, fill] of [[156, 44, shade], [140, 34, paint]]) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(200, 150, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  outlined(ctx, new Path2D('M72 168 C84 186 128 196 160 190 V262 C160 286 128 286 128 262 V230 C128 214 108 214 108 230 V330 C108 354 78 354 77 330 Z'), paint);
}

// A tower of rock, much taller than it is wide.
function tower(ctx, [dark, mid, light]) {
  outlined(ctx, new Path2D('M20 400 C50 330 40 280 80 240 C70 190 110 170 112 120 C120 60 160 14 214 12 C268 14 280 60 276 100 C316 130 300 180 326 210 C360 250 340 320 384 400 Z'), mid);
  outlined(ctx, new Path2D('M20 400 C50 330 40 280 80 240 C70 190 110 170 112 120 C120 60 160 14 214 12 C170 60 176 110 150 150 C160 200 120 230 130 290 C104 330 120 370 110 400 Z'), light);
  outlined(ctx, new Path2D('M276 100 C316 130 300 180 326 210 C360 250 340 320 384 400 H270 C300 340 256 290 276 240 C240 200 270 150 276 100 Z'), dark);
}

function ladder(ctx, [rail, rung]) {
  outlined(ctx, new Path2D(Array.from({ length: 20 }, (_, i) => `M70 ${8 + i * 20} H330 V${14 + i * 20} H70 Z`).join('')), rung);
  outlined(ctx, new Path2D('M50 0 H100 V400 H50 Z M300 0 H350 V400 H300 Z'), rail);
}

// A cat that sits with its back to us and looks up.
function cat(ctx, [fur, stripe]) {
  ctx.strokeStyle = fur;
  ctx.lineWidth = 34;
  ctx.lineCap = 'round';
  ctx.stroke(new Path2D('M270 376 C370 390 390 320 340 290'));
  outlined(ctx, new Path2D('M90 400 C70 290 120 200 190 190 C270 190 320 290 300 400 Z'), fur);
  outlined(ctx, new Path2D('M92 140 C80 100 84 50 96 24 C116 36 134 54 142 70 C160 64 184 64 202 70 C214 52 232 36 252 26 C264 60 264 110 250 144 C236 190 210 214 172 214 C132 212 104 186 92 140 Z'), fur);
  ctx.strokeStyle = stripe;
  ctx.lineWidth = 14;
  ctx.stroke(new Path2D('M172 78 V112 M140 84 V106 M204 84 V106 M150 250 H236 M140 294 H250 M136 338 H258'));
}

function wood(ctx, [top, side]) {
  outlined(ctx, new Path2D('M0 0 H400 V400 H0 Z'), side);
  outlined(ctx, new Path2D('M0 0 H400 V130 H0 Z'), top);
}

function houseplant(ctx, [leaf, vein, side, rim]) {
  for (const [angle, length] of [[-1.15, 190], [1.15, 190], [-0.62, 240], [0.62, 240], [0, 262]]) {
    ctx.save();
    ctx.translate(200, 282);
    ctx.rotate(angle);
    outlined(ctx, new Path2D(`M0 0 C-64 ${-length * 0.4} -46 ${-length * 0.8} 0 ${-length} C46 ${-length * 0.8} 64 ${-length * 0.4} 0 0 Z`), leaf);
    outlined(ctx, new Path2D(`M-5 0 L0 ${-length * 0.85} L5 0 Z`), vein);
    ctx.restore();
  }
  outlined(ctx, new Path2D('M110 290 H290 L266 400 H134 Z'), side);
  outlined(ctx, new Path2D('M98 270 H302 V306 H98 Z'), rim);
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

// The picture is `tall` times as high as it is wide.
const picture = (draw, colors, tall = 1) => {
  let canvas;
  return () => {
    if (!canvas) {
      const [across, up] = [1.5 / Math.sqrt(tall), 1.5 * Math.sqrt(tall)];
      canvas = createCanvas(Math.round(SIZE * across), Math.round(SIZE * up));
      const ctx = canvas.getContext('2d');
      ctx.scale(across, up);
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
  tower: picture(tower, ['#2f69ae', '#3878bd', '#4b8fd0'], 2),
  farTower: picture(tower, ['#6cc0f0', '#76c8f4', '#88d2f8'], 3),
  kelp: picture(kelp, ['#2f7d4f', '#46b36a', '#ffd257'], 6),
  farKelp: picture(kelp, ['#2a78a8', '#3a8cb8', '#4a9cc4'], 6),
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

// `x` counts from the middle of the tank, where `edge` 1 is its right side. `z` is the depth, from 0 at the back.
// A piece is as wide as its `size`, and `tall` times as high.
const TANK = [
  { is: 'farTower', edge: -0.42, x: 0, y: -0.8, size: 0.5, tall: 3, z: 0.01 },
  { is: 'farTower', edge: 0.22, x: 0, y: -0.8, size: 0.62, tall: 2, z: 0.01 },
  { is: 'farTower', edge: 0.62, x: 0, y: -0.8, size: 0.44, tall: 3.2, z: 0.01 },
  { is: 'tower', edge: -0.86, x: 0, y: -0.85, size: 0.8, tall: 2, z: 0.03 },
  { is: 'tower', edge: 0.96, x: 0, y: -0.85, size: 0.86, tall: 2.1, z: 0.03 },
  { is: 'tower', edge: 0.02, x: 0, y: -0.85, size: 0.5, tall: 1.5, z: 0.03 },
  { is: 'farKelp', edge: -0.6, x: 0, y: -0.82, size: 0.24, tall: 5.6, z: 0.05, sway: 0.06 },
  { is: 'farKelp', edge: -0.52, x: 0, y: -0.82, size: 0.2, tall: 5, z: 0.05, sway: 0.05 },
  { is: 'farKelp', edge: 0.42, x: 0, y: -0.82, size: 0.22, tall: 6, z: 0.05, sway: 0.06 },
  { is: 'farRocks', edge: -0.24, x: 0, y: -0.85, size: 0.5, z: 0.06 },
  { is: 'farRocks', edge: 0.6, x: 0, y: -0.85, size: 0.42, z: 0.06 },
  { is: 'darkGrass', edge: 0.2, x: 0, y: -0.8, size: 0.26, z: 0.08, sway: 0.03 },
  { is: 'darkGrass', edge: -0.7, x: 0, y: -0.8, size: 0.24, z: 0.08, sway: 0.03 },
  { is: 'rocks', edge: -1, x: 0.14, y: -0.97, size: 0.52, z: 0.3 },
  { is: 'greenTubes', edge: -1, x: 0.42, y: -0.97, size: 0.32, z: 0.32 },
  { is: 'kelp', edge: -1, x: 0.3, y: -0.97, size: 0.24, tall: 5.4, z: 0.34, sway: 0.07 },
  { is: 'kelp', edge: 1, x: -0.8, y: -0.97, size: 0.22, tall: 6.4, z: 0.34, sway: 0.08 },
  { is: 'goldFan', edge: 0.3, x: 0, y: -0.97, size: 0.36, z: 0.36, sway: 0.012 },
  { is: 'greenBrain', edge: 1, x: -1, y: -0.97, size: 0.2, z: 0.4 },
  { is: 'pinkFan', edge: -0.3, x: 0, y: -0.97, size: 0.3, z: 0.4, sway: 0.012 },
  { is: 'grass', edge: -0.08, x: 0, y: -0.97, size: 0.22, z: 0.42, sway: 0.03 },
  { is: 'kelp', edge: -1, x: 0.1, y: -1.02, size: 0.32, tall: 5.6, z: 0.6, sway: 0.09 },
  { is: 'brain', edge: -0.5, x: 0, y: -1.02, size: 0.26, z: 0.7 },
  { is: 'star', edge: 0.12, x: 0, y: -0.98, size: 0.1, z: 0.7 },
  { is: 'goldFan', edge: 1, x: -0.44, y: -1.03, size: 0.36, z: 0.72 },
  { is: 'goldFan', edge: -1, x: 0.5, y: -1.04, size: 0.38, z: 0.8, sway: 0.015 },
  { is: 'grass', edge: 0.32, x: 0, y: -1.04, size: 0.24, z: 0.85, sway: 0.035 },
  { is: 'purpleTubes', edge: 1, x: -0.2, y: -1.06, size: 0.42, z: 0.95 },
  { is: 'pinkFan', edge: -1, x: 0.24, y: -1.05, size: 0.44, z: 0.96, sway: 0.015 },
  { is: 'redFan', edge: 1, x: 0, y: -1.06, size: 0.46, z: 0.97, sway: 0.015 },
  { is: 'grass', edge: -1, x: 0.02, y: -1.05, size: 0.34, z: 0.98, sway: 0.04 },
  { is: 'grass', edge: 1, x: -0.82, y: -1.06, size: 0.26, z: 0.98, sway: 0.035 },
  { is: 'greenBrain', edge: -0.16, x: 0, y: -1.06, size: 0.24, z: 0.98 },
];

const STUDIO = [
  { is: 'farBrush', edge: -0.62, x: 0, y: -0.8, size: 1.15, z: 0.02 },
  { is: 'farCrayon', edge: -0.3, x: 0, y: -0.85, size: 0.8, z: 0.02 },
  { is: 'farCrayon', edge: 0.4, x: 0, y: -0.85, size: 0.95, z: 0.02 },
  { is: 'farBrush', edge: 0.72, x: 0, y: -0.8, size: 1.3, z: 0.02 },
  { is: 'greenCrayon', edge: -1, x: 0.18, y: -1, size: 0.62, z: 0.45 },
  { is: 'pinkPot', edge: -1, x: 0.66, y: -1.02, size: 0.46, z: 0.7 },
  { is: 'redBrush', edge: -1, x: 0.4, y: -1.04, size: 0.95, z: 0.6 },
  { is: 'pebbles', edge: -0.2, x: 0, y: -1, size: 0.4, z: 0.7 },
  { is: 'blueBrush', edge: 1, x: -0.58, y: -1.02, size: 0.9, z: 0.45 },
  { is: 'orangeCrayon', edge: 1, x: -0.12, y: -1.02, size: 0.75, z: 0.5 },
  { is: 'yellowPot', edge: 1, x: -0.34, y: -1.04, size: 0.5, z: 0.7 },
  { is: 'tealPot', edge: 0.3, x: 0, y: -1, size: 0.3, z: 0.6 },
  { is: 'pebbles', edge: 0.55, x: 0, y: -1.02, size: 0.4, z: 0.75 },
];

const pieces = (list) =>
  list.map(({ is, edge, x, y, size, tall = 1, z, sway }, i) => ({
    picture: PICTURES[is],
    z,
    // Returns where the piece stands in a tank with its glass from `left` to `right`.
    at: ({ left, right }) => ({ x: mix(left, right, (edge + 1) / 2) + x, y, width: size, height: size * tall, sway, phase: i * 1.7 }),
  }));

// The hills of sand hide the roots of what stands behind them.
export const SCENES = {
  tank: {
    water: { low: [0.06, 0.38, 0.74], middle: [0.24, 0.72, 0.95], high: [0.62, 0.93, 1], haze: [0.22, 0.62, 0.88] },
    dunes: [
      { z: 0.02, height: -0.62, seed: 4, tint: [0.36, 0.7, 0.88] },
      { z: 0.1, height: -0.74, seed: 1, tint: [0.8, 0.9, 0.82] },
      { z: 0.5, height: -0.88, seed: 6, tint: [1, 0.9, 0.66] },
    ],
    pieces: pieces(TANK),
  },
  studio: {
    water: { low: [0.6, 0.48, 0.88], middle: [0.77, 0.66, 0.96], high: [0.95, 0.88, 1], haze: [0.72, 0.6, 0.94] },
    dunes: [{ z: 0.1, height: -0.72, seed: 2, tint: [0.98, 0.9, 0.97] }],
    pieces: pieces(STUDIO),
  },
};

const LADDER = picture(ladder, ['#c9d3ea', '#8f9dc0'], 12);
const CAT = picture(cat, ['#f0913a', '#c9661c']);
const TABLE_TOP = picture(wood, ['#d99a5b', '#b87840']);
const TABLE_LEG = picture(wood, ['#b87840', '#b87840']);
const HOUSEPLANT = picture(houseplant, ['#3fae74', '#7fd6a0', '#e2654a', '#f38a6c']);

// Things in the two rooms. They show how big the main tank is, and how small the studio.
export const FURNITURE = [
  { picture: LADDER, at: (width) => ({ x: wallAt(width)[0] - 0.12, y: FLOOR - 0.03, width: 0.15, height: 1.9 }) },
  { picture: CAT, at: (width) => ({ x: wallAt(width)[0] - 0.25, y: FLOOR - 0.09, width: 0.2, height: 0.2 }) },
  ...[-1, 1].map((side) => ({ picture: TABLE_LEG, at: (width) => tableLegAt(width, side) })),
  { picture: TABLE_TOP, at: tableTopAt },
  { picture: HOUSEPLANT, at: (width) => ({ x: wallAt(width)[1] + 0.12, y: FLOOR - 0.05, width: 0.24, height: 0.3 }) },
];

function tableTopAt(width) {
  const { x, y, size } = homesAt(width).studio;
  const { left, right, height, frame } = GLASS.studio(width);
  return { x: x + ((left + right) / 2) * size, y: y - (height + frame) * size - 0.045, width: (right - left) * size + 0.13, height: 0.045 };
}

function tableLegAt(width, side) {
  const top = tableTopAt(width);
  return { x: top.x + side * (top.width / 2 - 0.07), y: FLOOR - 0.04, width: 0.045, height: top.y - FLOOR + 0.045 };
}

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
