import { fifth, WHITE, WOOD, ball, blob, box, cone, cylinder, piece, quarter, ring, alongZ } from './shapes.js';

// Makes a neck or a tail from a ball at each [x, y, z, radius].
const chain = (color, links) => links.map(([x, y, z, radius]) => piece(ball(radius), color, [x, y, z]));
const around = (count, make) => Array.from({ length: Math.round(count) }, (_, i) => make((i / Math.round(count)) * Math.PI * 2, i));
const wagonWheels = (z) => [-2.3, 2.3].flatMap((x) => [-z / 2, z / 2].map((at) => piece(ring(1, 0.45, 10), 0x7a4a34, [x, 1.3, at], { turn: [0, quarter, 0] })));
const eyes = (x, y, z, size) => [-1, 1].flatMap((side) => [piece(ball(size, 5), WHITE, [side * x, y, z]), piece(ball(size * 0.55, 4), 0x222222, [side * (x + size * 0.45), y, z + size * 0.55])]);

// Models of what stands out on a level. Each faces +z.
export const LANDMARKS = {
  cake: {
    solid: [
      ...[[26, 12, 0, 0xff8fc0], [18, 10, 12, 0xfff1d6], [10, 9, 22, 0x9be8d0]].flatMap(([radius, height, y, color]) => [
        piece(cylinder(radius, radius, height, 24), color, [0, y + height / 2, 0]),
        piece(ring(radius, 1.5, 32), WHITE, [0, y + height, 0], alongZ),
        ...around(radius * 0.8, (a, i) => piece(ball(1.5, 6), WHITE, [Math.sin(a) * radius, y + height - 1.5 - (i % 3), Math.cos(a) * radius], { stretch: [1, 1.6, 1] })),
      ]),
      ...[0, 1, 2, 3, 4].map((i) => piece(cylinder(0.7, 0.7, 7), [0xff4d6d, 0xffe14d, 0x4ab8ff, 0x7bdc5a, 0xb06bff][i], [Math.sin(i * fifth) * 6, 34.5, Math.cos(i * fifth) * 6])),
    ],
    glow: [0, 1, 2, 3, 4].map((i) => piece(cone(0.9, 2.8, 6), 0xffc83d, [Math.sin(i * fifth) * 6, 39.6, Math.cos(i * fifth) * 6])),
  },
  volcano: {
    solid: [
      piece(cylinder(11, 50, 46, 13), 0x5a4038, [0, 21, 0]),
      piece(cylinder(12.5, 15, 5, 13), 0x4a332d, [0, 43, 0]),
      ...[0, 1, 2, 3, 4, 5, 6].map((i) => piece(blob(6), 0x3f8f45, [Math.sin(i * 0.9) * 48, 0, Math.cos(i * 0.9) * 48], { stretch: [1.4, 0.7, 1.4] })),
    ],
    glow: [
      piece(cylinder(10, 10, 1, 13), 0xff7a1a, [0, 45.6, 0]),
      ...[0.3, 1.9, 3.3, 4.9].flatMap((turn, j) =>
        Array.from({ length: 9 - (j % 2) * 2 }, (_, i) => {
          const [out, bend] = [14.5 + i * 3.4, turn + 0.09 * Math.sin(i * 1.4 + j)];
          return piece(blob(2.6 - i * 0.12), i % 2 ? 0xff5a1a : 0xffa02e, [Math.sin(bend) * out, 45 - (out - 11) * 1.18, Math.cos(bend) * out], { stretch: [1, 1.2, 1] });
        }),
      ),
    ],
  },
  mansion: {
    solid: [
      piece(box(14, 12, 10), 0x57467a, [0, 6, 0]),
      piece(cone(10.6, 7, 4), 0x2f2547, [0, 15.4, 0], { turn: [0, Math.PI / 4, 0], stretch: [1.1, 1, 0.85] }),
      ...[-8, 8].flatMap((x, i) => [
        piece(cylinder(2.9, 3.1, 17 + i * 4, 8), 0x65528c, [x, 8.5 + i * 2, 1.5]),
        piece(cone(3.9, 7.5, 8), 0x2f2547, [x, 20.6 + i * 4, 1.5]),
      ]),
      piece(box(7, 0.6, 3), 0x2f2547, [0, 5.4, 6.2]),
      ...[-3, 3].map((x) => piece(cylinder(0.3, 0.3, 5.2), 0x8f7fc4, [x, 2.6, 7.3])),
      piece(box(1.6, 5, 1.6), 0x3d3160, [4.4, 17, -2]),
    ],
    glow: [
      piece(box(2.2, 3.8, 0.2), 0xff8c1a, [0, 1.9, 5.05]),
      ...[-4.6, -1.6, 1.6, 4.6].flatMap((x, i) => [1, -1].map((face) => piece(box(1.5, 2.1, 0.2), i % 3 ? 0xffd873 : 0xb6ff7a, [x, 8.8, face * 5.05]))),
      ...[-8, 8].flatMap((x, i) => [0, 1, 2].map((floor) => piece(box(1.3, 1.9, 0.3), 0xffd873, [x, 5 + floor * 4.6 + i * 1.6, 4.45]))),
      ...[-1, 1].flatMap((face) => [-2.4, 2.4].map((z) => piece(box(0.2, 2.1, 1.5), 0xffd873, [face * 7.05, 9.4, z - 1.6]))),
    ],
  },
  windmill: {
    solid: [
      piece(cylinder(2.2, 3.6, 13, 8), WHITE, [0, 6.5, 0]),
      piece(cone(2.7, 3, 8), 0xc23b32, [0, 14.4, 0]),
      piece(box(1.6, 2.8, 0.3), 0x5f3d20, [0, 1.4, 3.3]),
      piece(cylinder(0.3, 0.3, 2, 6), 0x33383f, [0, 12, 2.8], alongZ),
    ],
  },
  cable: (length) => ({ solid: [-2.5, 2.5].map((x) => piece(cylinder(0.12, 0.12, length, 5), 0x33383f, [x, 0, 0], alongZ)) }),
};

export const MOVERS = {
  balloon: (colors) => ({
    solid: [
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
        piece(ball(7, 8), colors[i % 2], [Math.sin((i * Math.PI) / 4) * 1.6, 14, Math.cos((i * Math.PI) / 4) * 1.6], { stretch: [0.8, 1.05, 0.8] }),
      ),
      piece(cylinder(3.6, 1.4, 4, 10), colors[0], [0, 7, 0]),
      piece(box(2.2, 1.7, 2.2), 0x9c6a38, [0, 1, 0]),
      ...[-1, 1].flatMap((x) => [-1, 1].map((z) => piece(cylinder(0.05, 0.05, 3.6, 4), WOOD, [x, 3.4, z]))),
    ],
    glow: [piece(cone(0.5, 1.6, 6), 0xffb020, [0, 4.4, 0])],
  }),
  windmillBlades: { solid: [0, 1, 2, 3].flatMap((i) => [piece(box(1.8, 8.5, 0.15), 0xf4ead0, [Math.sin(i * quarter) * 5, Math.cos(i * quarter) * 5, 0], { turn: [0, 0, -i * quarter] })]) },
  bird: (color) => ({ solid: [piece(cone(0.35, 1.8, 5), color, [0, 0, 0], alongZ), ...[-1, 1].map((side) => piece(box(2, 0.08, 0.6), color, [side * 1.1, 0.3, 0], { turn: [0, side * 0.3, side * 0.3] }))] }),
  sailboat: (color) => ({
    solid: [
      piece(box(2.4, 1.2, 6), 0x8a5a35, [0, 0.5, 0]),
      piece(cone(1.7, 2.6, 4), 0x8a5a35, [0, 0.5, 4], { turn: [quarter, 0, 0], stretch: [1, 1, 0.5] }),
      piece(cylinder(0.12, 0.16, 11), WOOD, [0, 6, 0.4]),
      piece(cone(3.4, 9, 3), color, [0, 6.6, -1.5], { stretch: [0.08, 1, 0.9] }),
      piece(cone(2.2, 7, 3), WHITE, [0, 5.6, 2.2], { turn: [0, Math.PI, 0], stretch: [0.08, 1, 0.7] }),
    ],
  }),
  dolphin: {
    solid: [
      piece(ball(1), 0x4f86b8, [0, 0, 0], { stretch: [0.7, 0.75, 2.4] }),
      piece(ball(0.8), 0xd9ecf7, [0, -0.25, 0.2], { stretch: [0.7, 0.7, 2.2] }),
      piece(cone(0.3, 1.1, 6), 0x4f86b8, [0, -0.05, 2.5], alongZ),
      piece(cone(0.45, 1.1, 4), 0x3d6f9e, [0, 0.9, -0.2], { turn: [-0.5, 0, 0], stretch: [0.3, 1, 1] }),
      piece(box(1.9, 0.12, 0.7), 0x3d6f9e, [0, 0.1, -2.5]),
    ],
  },
  gondola: {
    solid: [
      piece(box(2.6, 2.4, 3.2), 0xe23c3c, [0, -3.2, 0]),
      piece(box(2.7, 0.9, 3.3), 0x9fd8f7, [0, -2.8, 0]),
      piece(cylinder(0.08, 0.08, 2.2, 5), 0x33383f, [0, -1, 0]),
    ],
  },
  ufo: {
    solid: [
      piece(ball(3), 0xaab4c4, [0, 0, 0], { stretch: [1.6, 0.35, 1.6] }),
      piece(ball(1.7), 0x9ff5c8, [0, 0.9, 0]),
    ],
    glow: Array.from({ length: 8 }, (_, i) => piece(ball(0.35, 5), i % 2 ? 0xff3df2 : 0xffe14d, [Math.sin((i * Math.PI) / 4) * 4.1, -0.25, Math.cos((i * Math.PI) / 4) * 4.1])),
  },
  comet: {
    solid: [piece(blob(1.6), 0xbfe9ff)],
    glow: [
      piece(cone(1.5, 22, 7), 0x2b7fb8, [0, 0, -11.5], { turn: [-quarter, 0, 0] }),
      piece(ball(1.9, 6), 0xe8fbff, [0, 0, 0.2]),
    ],
  },
  engine: {
    solid: [
      piece(cylinder(2, 2, 6, 12), 0xff4d6d, [0, 3.6, 1.6], alongZ),
      piece(box(4.6, 5, 3.6), 0xb06bff, [0, 4.4, -2.6]),
      piece(box(5.4, 0.6, 4.4), WHITE, [0, 7.1, -2.6]),
      piece(cylinder(1, 0.6, 2.6, 8), 0xffe14d, [0, 6.6, 3]),
      piece(ball(1.2), WHITE, [0, 8.4, 3]),
      piece(cone(2.1, 1.8, 6), 0xffe14d, [0, 1.8, 5.2], { turn: [quarter, 0, 0] }),
      ...wagonWheels(5),
    ],
  },
  wagon: (color) => ({
    solid: [
      piece(box(4.4, 2.6, 6.4), color, [0, 2.8, 0]),
      ...[[-1, 4.6, 1.6, 0xff5f6d], [1.1, 4.5, 0.8, 0x7bdc5a], [-0.7, 4.6, -1.4, 0x4ab8ff], [1, 4.7, -1.8, 0xffe14d]].map(([x, y, z, tint]) => piece(ball(1.3), tint, [x, y, z])),
      ...wagonWheels(4),
    ],
  }),
  longNeck: (color) => ({
    solid: [
      piece(ball(3.2), color, [0, 6, 0], { stretch: [1, 0.95, 1.6] }),
      ...chain(color, [[0, 8, 4.4, 1.9], [0, 10, 5.8, 1.5], [0, 12, 6.7, 1.25], [0, 14, 7.2, 1.1], [0, 15.8, 7.6, 1.05]]),
      piece(ball(1.3), color, [0, 17, 8.6], { stretch: [1, 0.85, 1.45] }),
      ...eyes(0.85, 17.6, 8.8, 0.42),
      ...chain(color, [[0, 5.6, -5, 2], [0, 4.8, -7, 1.5], [0, 4, -8.8, 1.1], [0, 3.4, -10.4, 0.75], [0, 3, -11.8, 0.5]]),
      ...[-1.7, 1.7].flatMap((x) => [2.6, -2.6].map((z) => piece(cylinder(0.95, 1.1, 5, 8), color, [x, 2.5, z]))),
      ...[[0.9, 8.6, 1.2], [-1, 8.6, -0.6], [0.7, 8.5, -2.6]].map(([x, y, z]) => piece(ball(0.9, 6), 0xffe9a8, [x, y, z], { stretch: [1, 0.4, 1] })),
    ],
  }),
  tRex: {
    solid: [
      piece(ball(2.6), 0xe8743b, [0, 6.4, 0], { turn: [-0.35, 0, 0], stretch: [0.95, 1.1, 1.3] }),
      piece(ball(2), 0xffd9a0, [0, 6, 1.1], { stretch: [0.85, 1.1, 0.9] }),
      piece(ball(1.6), 0xe8743b, [0, 9.2, 2]),
      piece(box(2.7, 1.7, 3.8), 0xe8743b, [0, 11.4, 3.6]),
      piece(box(2.3, 0.7, 3.2), 0xc95c28, [0, 9.8, 3.5], { turn: [0.22, 0, 0] }),
      ...[-0.9, -0.3, 0.3, 0.9].map((x) => piece(cone(0.2, 0.6, 4), WHITE, [x, 10.4, 5.3], { turn: [Math.PI, 0, 0] })),
      ...eyes(1.2, 12.2, 3, 0.45),
      ...chain(0xe8743b, [[0, 5.8, -3.4, 1.7], [0, 5.6, -5.4, 1.3], [0, 5.6, -7.2, 0.9], [0, 5.8, -8.8, 0.55]]),
      ...[-1.5, 1.5].flatMap((x) => [
        piece(cylinder(1.2, 0.7, 4.4, 8), 0xc95c28, [x, 3, -0.4]),
        piece(box(1.5, 0.7, 2.4), 0xc95c28, [x, 0.35, 0.3]),
        piece(box(0.4, 0.4, 1.5), 0xe8743b, [x * 1.1, 7.2, 2.6], { turn: [0.5, 0, 0] }),
      ]),
    ],
  },
  fish: (color) => ({
    solid: [
      piece(ball(1, 6), color, [0, 0, 0], { stretch: [0.55, 0.95, 1.5] }),
      piece(ring(0.78, 0.18, 8), WHITE, [0, 0, 0.35], { stretch: [0.7, 1.1, 1.6] }),
      piece(cone(0.9, 1.2, 4), color, [0, 0, -1.9], { turn: [quarter, 0, 0], stretch: [0.25, 1, 1] }),
      piece(cone(0.6, 0.9, 4), color, [0, 1, -0.2], { turn: [-0.5, 0, 0], stretch: [0.25, 1, 1] }),
      ...eyes(0.42, 0.2, 0.95, 0.2),
    ],
  }),
  whale: {
    solid: [
      piece(ball(5), 0x3f6fb0, [0, 0, 0], { stretch: [1, 0.85, 2.1] }),
      piece(ball(4.6), 0xdceaf7, [0, -0.9, 0.6], { stretch: [0.95, 0.8, 2.05] }),
      ...chain(0x3f6fb0, [[0, 0.4, -10, 2.4], [0, 0.9, -12.6, 1.6]]),
      ...[-1, 1].flatMap((side) => [
        piece(box(4.6, 0.5, 2.4), 0x35609c, [side * 2.2, 1.4, -14.6], { turn: [0, side * 0.5, side * 0.15] }),
        piece(box(5, 0.5, 2.2), 0x35609c, [side * 6, -1.6, 3], { turn: [0, side * 0.6, side * -0.35] }),
      ]),
      ...eyes(4.1, 0.4, 5.4, 0.55),
    ],
  },
  jellyfish: (color) => ({
    solid: [
      piece(ball(2), color, [0, 0, 0], { stretch: [1, 0.75, 1] }),
      ...[0, 1, 2, 3, 4, 5].map((i) => piece(cylinder(0.12, 0.05, 4 + (i % 2) * 1.6, 4), WHITE, [Math.sin(i) * 1.3, -2.4, Math.cos(i) * 1.3], { turn: [0, i, 0.12] })),
    ],
    glow: [piece(ring(1.85, 0.16, 14), 0xfff2ff, [0, -0.2, 0], alongZ)],
  }),
  ghost: {
    glow: [
      piece(ball(1.5), 0xe9e4ff, [0, 2.2, 0]),
      piece(cylinder(1.5, 1.75, 2.4, 12), 0xe0daff, [0, 1, 0]),
      ...[0, 1, 2, 3, 4, 5].map((i) => piece(cone(0.62, 1.1, 5), 0xd6cfff, [Math.sin((i * Math.PI) / 3) * 1.15, -0.6, Math.cos((i * Math.PI) / 3) * 1.15], { turn: [Math.PI, 0, 0] })),
      ...[-1, 1].flatMap((side) => [
        piece(ball(0.28, 6), 0x2a1f4a, [side * 0.52, 2.45, 1.3], { stretch: [1, 1.5, 0.6] }),
        piece(ball(0.5, 6), 0xe9e4ff, [side * 1.6, 1.5, 0.7]),
        piece(ball(0.22, 5), 0xffb3d9, [side * 0.95, 1.95, 1.15]),
      ]),
      piece(ball(0.3, 6), 0x2a1f4a, [0, 1.7, 1.42], { stretch: [1, 1.2, 0.5] }),
    ],
  },
  unicorn: (mane) => ({
    solid: [
      piece(ball(1.6), WHITE, [0, 4, 0], { stretch: [0.85, 0.85, 1.6] }),
      ...chain(WHITE, [[0, 5.2, 2.2, 0.95], [0, 6.2, 2.8, 0.8]]),
      piece(ball(0.9), WHITE, [0, 7, 3.4], { turn: [0.35, 0, 0], stretch: [0.8, 0.8, 1.4] }),
      piece(cone(0.24, 2.2, 6), 0xffd23d, [0, 8.6, 3.9], { turn: [0.45, 0, 0] }),
      ...eyes(0.6, 7.3, 3.6, 0.2),
      ...mane.map((color, i) => piece(ball(0.62, 6), color, [0, 7.7 - i * 0.7, 2.5 - i * 0.42], { stretch: [0.6, 1, 1] })),
      ...mane.map((color, i) => piece(ball(0.55, 6), color, [0, 4.4 - i * 0.5, -2.7 - i * 0.35])),
      ...[-0.7, 0.7].flatMap((x) => [
        piece(cylinder(0.32, 0.26, 3), WHITE, [x, 2.2, 1.9], { turn: [-0.7, 0, 0] }),
        piece(cylinder(0.32, 0.26, 3), WHITE, [x, 2.2, -1.9], { turn: [0.7, 0, 0] }),
      ]),
      ...[-1, 1].map((side) => piece(box(3.4, 0.2, 1.7), 0xf3e8ff, [side * 2.2, 5.6, 0], { turn: [0, side * 0.3, side * 0.5] })),
    ],
  }),
  bomb: (color) => ({ glow: [piece(blob(1.7), color)] }),
};
