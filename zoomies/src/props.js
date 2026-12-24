import { fifth, WHITE, WOOD, arc, ball, blob, box, cone, cylinder, piece, quarter, ring, alongZ } from './shapes.js';

// Every prop is a model that stands on y = 0, in metres. `solid` parts are lit and `glow` parts shine.

const SAND = 0xf2dca0;
const LIT_WINDOW = 0xffd873;

const palmLeaves = (x, y, z, color) =>
  [0, 1, 2, 3, 4, 5].map((i) => {
    const a = (i * Math.PI) / 3;
    return piece(box(0.9, 0.14, 4.2), color, [x + Math.sin(a) * 1.9, y - 0.3, z + Math.cos(a) * 1.9], { turn: [0.35, a, 0] });
  });
const palm = (x, z, height) => [
  piece(cylinder(0.32, 0.5, height / 2 + 0.3, 6), 0x9b7040, [x, height / 4, z], { turn: [0, 0, 0.12] }),
  piece(cylinder(0.26, 0.34, height / 2 + 0.3, 6), 0x8a633a, [x - 0.45, height * 0.72, z], { turn: [0, 0, 0.05] }),
  ...palmLeaves(x - 0.5, height, z, 0x2fa653),
  ...[-0.35, 0.35].map((d) => piece(ball(0.3, 5), 0x6b4526, [x - 0.5 + d, height - 0.4, z + 0.2])),
];

const plankRoof = (w, d, y, color) =>
  [-1, 1].map((side) => piece(box(w * 0.62, 0.35, d), color, [side * w * 0.25, y, 0], { turn: [0, 0, side * -0.7] }));

const lollipop = (color) => ({
  solid: [
    piece(cylinder(0.25, 0.25, 7), WHITE, [0, 3.5, 0]),
    ...[2.5, 2.1, 1.7, 1.2, 0.7].map((radius, i) => piece(cylinder(radius, radius, 0.6 + i * 0.1, 11), i % 2 ? WHITE : color, [0, 8, 0], alongZ)),
  ],
});

const TOWER_ROOFS = [0xff7ac8, 0x6f9dff, 0xffd23d];
const castleTower = (x, z, height, radius, roof) => [
  piece(cylinder(radius, radius, height, 10), 0xfff7fb, [x, height / 2, z]),
  piece(cylinder(radius * 1.2, radius * 1.2, 0.9, 10), 0xffe0ef, [x, height, z]),
  piece(cone(radius * 1.3, radius * 2.4, 10), roof, [x, height + 0.4 + radius * 1.2, z]),
  piece(box(0.1, 1.6, 0.1), WOOD, [x, height + radius * 2.4 + 1, z]),
  piece(box(1.2, 0.7, 0.08), 0xffe14d, [x + 0.6, height + radius * 2.4 + 1.4, z]),
];

export const RAINBOW = [0xff5a5f, 0xff9a3d, 0xffe14d, 0x5fd86a, 0x4ab8ff, 0xb06bff];
const puffs = (x, y, z, size) => [
  piece(blob(size), WHITE, [x, y, z], { stretch: [1.3, 0.7, 1] }),
  piece(blob(size * 0.7), 0xf0f8ff, [x + size, y - size * 0.1, z + size * 0.2], { stretch: [1.2, 0.7, 1] }),
  piece(blob(size * 0.75), 0xf7fbff, [x - size, y - size * 0.15, z - size * 0.1], { stretch: [1.2, 0.7, 1] }),
];

export const jackOLantern = (x, y, z, size) => ({
  solid: [
    ...[-0.5, 0, 0.5].map((side) => piece(ball(size, 5), side ? 0xf07a16 : 0xff8f26, [x + side * size, y + size * 0.8, z], { stretch: [0.62, 0.8, 0.85] })),
    piece(cylinder(size * 0.1, size * 0.18, size * 0.6, 5), 0x4f7a34, [x, y + size * 1.7, z], { turn: [0, 0, 0.25] }),
  ],
  glow: [
    ...[-1, 1].map((side) => piece(cone(size * 0.24, size * 0.36, 3), 0xffe14d, [x + side * size * 0.34, y + size, z + size * 0.8], { stretch: [1, 1, 0.5] })),
    ...[-0.36, -0.12, 0.12, 0.36].map((side, i) => piece(box(size * 0.24, size * 0.2, size * 0.2), 0xffe14d, [x + side * size, y + size * (0.5 + (i % 2) * 0.1), z + size * 0.8])),
  ],
});

export const PROPS = {
  tree: {
    solid: [
      piece(cylinder(0.45, 0.75, 4), WOOD, [0, 2, 0]),
      piece(blob(3.2), 0x2f8f3a, [0, 6, 0]),
      piece(blob(2.4), 0x3fa64a, [1.2, 8, 0.4]),
      piece(blob(1.9), 0x57bd55, [-1.2, 8.1, -0.4]),
    ],
  },
  poplar: {
    solid: [
      piece(cylinder(0.3, 0.4, 2), WOOD, [0, 1, 0]),
      piece(blob(1.9), 0x2b7d3a, [0, 6.4, 0], { stretch: [1, 2.6, 1] }),
    ],
  },
  blossom: {
    solid: [
      piece(cylinder(0.35, 0.55, 3), WOOD, [0, 1.5, 0]),
      piece(blob(2.5), 0xff9ecb, [0, 4.9, 0]),
      piece(blob(1.7), 0xffc3de, [1.2, 6.1, 0.5]),
    ],
  },
  rock: { solid: [piece(blob(2), 0x9a8f86, [0, 0.6, 0], { stretch: [1.3, 0.8, 1] }), piece(blob(1), 0xb0a69c, [1.8, 0.3, 0.8])] },
  bush: { solid: [piece(blob(1.1), 0x3c9a45, [0, 0.6, 0]), piece(blob(0.8), 0x55b557, [0.9, 0.5, 0.3])] },
  barn: {
    solid: [
      piece(box(9, 6, 13), 0xc23b32, [0, 3, 0]),
      ...plankRoof(10.5, 14, 7.6, 0x6d3a34),
      piece(box(3.6, 4, 0.2), 0x8f2822, [0, 2, 6.55]),
      ...[-1, 1].map((side) => piece(box(0.35, 4.9, 0.3), WHITE, [0, 2, 6.65], { turn: [0, 0, side * 0.72] })),
      piece(cylinder(2, 2, 11, 10), 0xcfd6dd, [7.5, 5.5, -2]),
      piece(ball(2), 0x9aa7b3, [7.5, 11, -2], { stretch: [1, 0.6, 1] }),
    ],
  },
  haybale: { solid: [piece(cylinder(1.1, 1.1, 1.8, 9), 0xe3c15a, [0, 1.1, 0], { turn: [0, 0, quarter] })] },
  cow: {
    solid: [
      piece(box(1.1, 1.1, 2.2), WHITE, [0, 1.5, 0]),
      piece(box(1.14, 0.6, 0.8), 0x2b2b2b, [0, 1.7, 0.3]),
      piece(box(0.7, 0.7, 0.8), WHITE, [0, 2, 1.4]),
      piece(box(0.72, 0.3, 0.3), 0xff9ecb, [0, 1.8, 1.75]),
      ...[-0.35, 0.35].flatMap((x) => [0.8, -0.8].map((z) => piece(box(0.25, 1, 0.25), 0x2b2b2b, [x, 0.5, z]))),
    ],
  },
  cactus: {
    solid: [
      piece(cylinder(0.8, 0.9, 6), 0x3c9d4e, [0, 3, 0]),
      piece(ball(0.8, 5), 0x4cb35d, [0, 6, 0]),
      piece(cylinder(0.45, 0.45, 2.6), 0x3c9d4e, [1.7, 4, 0]),
      piece(cylinder(0.45, 0.45, 2), 0x3c9d4e, [-1.7, 3, 0]),
      piece(box(1.4, 0.7, 0.7), 0x3c9d4e, [1, 2.9, 0]),
      piece(box(1.4, 0.7, 0.7), 0x3c9d4e, [-1, 2.2, 0]),
      piece(blob(0.45), 0xff5fa2, [0, 6.8, 0]),
      piece(blob(0.35), 0xff5fa2, [1.7, 5.4, 0]),
    ],
  },
  dryBush: { solid: [piece(blob(0.9), 0x9c8a4a, [0, 0.4, 0], { stretch: [1.2, 0.7, 1] }), piece(blob(0.6), 0xb5a25c, [0.8, 0.3, 0.4])] },
  redRock: {
    solid: [
      piece(blob(2.4), 0xb5623a, [0, 0.8, 0], { stretch: [1.2, 1, 1] }),
      piece(blob(1.6), 0xcf7b48, [0.3, 2.8, 0], { stretch: [1.2, 0.7, 1] }),
    ],
  },
  bones: {
    solid: [
      ...[0, 1, 2, 3].flatMap((i) =>
        [-1, 1].map((side) => piece(ring(1.5 - i * 0.2, 0.13, 10), 0xf7f0dc, [side * 0.1, 0.4, i * 1.1], { stretch: [0.9, 1.1, 1] })),
      ),
      piece(cylinder(0.16, 0.16, 5), 0xf7f0dc, [0, 1.9, 1.4], alongZ),
      piece(box(1, 0.9, 1.5), 0xf7f0dc, [0, 1.2, 5]),
      ...[-0.5, 0.5].map((x) => piece(cone(0.2, 1.6, 5), 0xe6dbbb, [x * 1.9, 2, 4.7], { turn: [0, 0, x * -1.4] })),
    ],
  },
  pyramid: {
    solid: [0, 1, 2, 3, 4, 5, 6].map((i) => piece(box(40 - i * 6, 4, 40 - i * 6), i % 2 ? 0xd9ab5f : 0xe5bb70, [0, 2 + i * 4, 0])),
    glow: [piece(cone(3, 3, 4), 0xffe89a, [0, 29.5, 0], { turn: [0, Math.PI / 4, 0] })],
  },
  oasis: {
    solid: [
      piece(cylinder(9, 9, 0.3, 14), 0x3bb6d6, [0, 0.35, 0]),
      piece(cylinder(11, 11.5, 0.25, 14), 0x86b84c, [0, 0.12, 0]),
      ...palm(8, 4, 9),
      ...palm(-7, 6, 7.5),
      ...palm(2, -9, 10),
    ],
  },
  tent: {
    solid: [
      piece(cone(4.2, 5, 6), 0xd64545, [0, 2.5, 0]),
      piece(cone(4.25, 1.4, 6), 0xf7e7c0, [0, 0.72, 0], { stretch: [1.02, 1, 1.02] }),
      piece(cylinder(0.06, 0.06, 1.6), WOOD, [0, 5.6, 0]),
      piece(box(0.9, 0.5, 0.06), 0xffd23d, [0.5, 6.1, 0]),
    ],
  },
  island: { solid: [piece(ball(9), SAND, [0, -1, 0], { stretch: [1, 0.3, 1] }), piece(ball(5), 0x7cc25a, [-1, 0.6, 0], { stretch: [1, 0.35, 1] }), ...palm(1.5, 1, 8.5), ...palm(-3.5, -1.5, 6.5)] },
  hutIsland: {
    solid: [
      piece(ball(11), SAND, [0, -1, 0], { stretch: [1, 0.28, 1] }),
      piece(box(4.5, 3, 4.5), 0xc98f4e, [0, 3, 0]),
      piece(cone(4.4, 3, 6), 0xd9b45a, [0, 6, 0]),
      piece(box(1.3, 2.1, 0.2), 0x5f3d20, [0, 2.6, 2.3]),
      ...palm(6, -2, 9),
    ],
    glow: [piece(box(0.9, 0.9, 0.15), LIT_WINDOW, [1.5, 3.2, 2.3])],
  },
  lighthouse: {
    solid: [
      piece(blob(7), 0x8b8179, [0, -0.5, 0], { stretch: [1.2, 0.5, 1.2] }),
      ...[0, 1, 2, 3, 4].map((i) => piece(cylinder(2.5 - i * 0.25, 2.75 - i * 0.25, 4, 12), i % 2 ? WHITE : 0xe23c3c, [0, 4.5 + i * 4, 0])),
      piece(cylinder(2.2, 2.2, 0.4, 12), 0x33383f, [0, 22.7, 0]),
      piece(cone(1.9, 1.8, 12), 0xe23c3c, [0, 26.1, 0]),
    ],
    glow: [piece(cylinder(1.2, 1.2, 2.3, 10), 0xfff2a8, [0, 24, 0])],
  },
  coral: {
    solid: [0, 1, 2, 3].map((i) =>
      piece(cone(0.5, 1.8 + (i % 2), 5), [0xff7a8a, 0xffa94d, 0xc77dff, 0xff7a8a][i], [Math.sin(i * 1.7), 0.2, Math.cos(i * 1.7)], { turn: [i * 0.2 - 0.3, 0, 0.3 - i * 0.2] }),
    ),
  },
  lilypad: {
    solid: [
      piece(cylinder(1.3, 1.3, 0.08, 9), 0x3fae5a, [0, 0.22, 0]),
      piece(cylinder(0.9, 0.9, 0.08, 9), 0x57c46d, [1.9, 0.22, 0.8]),
      piece(cone(0.45, 0.6, 6), 0xffa9d6, [0.2, 0.55, 0], { turn: [Math.PI, 0, 0] }),
    ],
  },
  pine: {
    solid: [
      piece(cylinder(0.5, 0.6, 2.5), 0x6b4526, [0, 1.2, 0]),
      ...[0, 1, 2].flatMap((i) => [
        piece(cone(3.4 - i * 0.9, 4.6 - i * 0.6, 7), [0x1f6b45, 0x2a8055, 0x33906a][i], [0, 4.4 + i * 2.6, 0]),
        piece(cone(2.2 - i * 0.55, 3 - i * 0.4, 7), WHITE, [0, 5.35 + i * 2.55, 0], { turn: [0, 0.3, 0] }),
      ]),
    ],
  },
  snowman: {
    solid: [
      piece(ball(1.6), WHITE, [0, 1.4, 0]),
      piece(ball(1.1), WHITE, [0, 3.5, 0]),
      piece(ball(0.75), WHITE, [0, 5, 0]),
      piece(cone(0.2, 1, 6), 0xff8c1a, [0, 5, 0.9], alongZ),
      piece(cylinder(0.6, 0.6, 0.9), 0x333333, [0, 6, 0]),
      piece(cylinder(0.95, 0.95, 0.12), 0x333333, [0, 5.6, 0]),
      piece(cylinder(0.85, 0.85, 0.3), 0xe23c3c, [0, 4.35, 0]),
      ...[-0.25, 0.25].map((x) => piece(ball(0.1, 4), 0x222222, [x, 5.2, 0.68])),
      ...[-1, 1].map((side) => piece(cylinder(0.06, 0.08, 2), WOOD, [side * 1.7, 3.8, 0], { turn: [0, 0, side * -1] })),
    ],
  },
  cabin: {
    solid: [
      piece(box(8, 4.5, 7), 0x8a5a35, [0, 2.25, 0]),
      ...[1, 2, 3].map((y) => piece(box(8.15, 0.18, 7.15), 0x6b4326, [0, y * 1.15, 0])),
      ...plankRoof(9.6, 8.4, 5.9, WHITE),
      piece(box(1.3, 3.6, 1.3), 0x777d85, [2.4, 7, -1.5]),
      piece(box(1.6, 2.8, 0.2), 0x5a3a20, [-1.6, 1.4, 3.55]),
      piece(blob(1.4), WHITE, [4.8, 0.4, 3]),
    ],
    glow: [
      piece(box(1.6, 1.4, 0.2), LIT_WINDOW, [1.7, 2.4, 3.55]),
      piece(box(0.2, 1.4, 1.8), LIT_WINDOW, [4.05, 2.4, 0]),
      piece(box(0.2, 1.4, 1.8), LIT_WINDOW, [-4.05, 2.4, 0]),
    ],
  },
  igloo: {
    solid: [
      piece(ball(4), 0xe3f1ff, [0, 0, 0]),
      piece(cylinder(1.7, 1.7, 3, 10), 0xcfe4f7, [0, 0.4, 4], alongZ),
      piece(cylinder(1.2, 1.2, 0.2, 10), 0x2c4560, [0, 0.4, 5.45], alongZ),
    ],
  },
  iceSpike: { solid: [piece(cone(1, 5, 5), 0x9fd8f7, [0, 2.4, 0]), piece(cone(0.7, 3.2, 5), 0xc6ebff, [1.1, 1.5, 0.3], { turn: [0, 0, -0.25] })] },
  asteroid: {
    solid: [
      piece(blob(5), 0x8b7fa8, [0, 0, 0], { stretch: [1.2, 0.9, 1] }),
      piece(blob(1.7), 0x6d6289, [3.4, 1.8, 2]),
      piece(cylinder(1.5, 1.2, 0.5, 8), 0x6d6289, [-1, 4, 1], { turn: [0.3, 0, 0.2] }),
    ],
  },
  crystal: {
    solid: [piece(blob(3), 0x4a3f73, [0, -1, 0], { stretch: [1.3, 0.6, 1.3] })],
    glow: [
      piece(cone(1, 6, 5), 0x00ffe1, [0, 2.6, 0]),
      piece(cone(0.7, 4, 5), 0xff3df2, [1.6, 1.7, 0.4], { turn: [0, 0, -0.4] }),
      piece(cone(0.6, 3.4, 5), 0x8a7bff, [-1.4, 1.5, 0.6], { turn: [0.2, 0, 0.4] }),
    ],
  },
  satellite: {
    solid: [
      piece(box(3, 3, 4.5), 0xd8dde6, [0, 0, 0]),
      ...[-1, 1].flatMap((side) => [
        piece(box(8, 0.15, 3), 0x2a4fae, [side * 6.2, 0, 0]),
        piece(box(0.12, 0.25, 3), LIT_WINDOW, [side * 4.5, 0, 0]),
        piece(box(0.12, 0.25, 3), LIT_WINDOW, [side * 7.5, 0, 0]),
      ]),
      piece(cone(2.2, 1.2, 12), 0xb8c0cc, [0, 0, 3.2], { turn: [-quarter, 0, 0] }),
    ],
    glow: [piece(ball(0.4, 5), 0xff3b30, [0, 1.9, 0])],
  },
  lollipop: lollipop(0xff4d94),
  mintLollipop: lollipop(0x35d6b0),
  candyCane: {
    solid: [
      ...[0, 1, 2, 3, 4, 5, 6].map((i) => piece(cylinder(0.45, 0.45, 1, 4), i % 2 ? WHITE : 0xff3b5c, [-1.2, 0.5 + i, 0])),
      ...arc(6, 1.2, 1.2, ({ x, y, lean, i }) => [piece(cylinder(0.45, 0.45, 0.85, 4), i % 2 ? 0xff3b5c : WHITE, [x, 7 + y, 0], { turn: [0, 0, lean] })]),
    ],
  },
  gumdrops: {
    solid: [[0xff5f6d, 0, 0, 1.7], [0x7bdc5a, 2.3, 0.8, 1.2], [0xb06bff, -1.5, 1.8, 1.3]].map(([color, x, z, size]) => piece(ball(size, 5), color, [x, size * 0.35, z], { stretch: [1, 1.25, 1] })),
  },
  iceCream: {
    solid: [
      piece(cone(2, 6, 9), 0xdb9a4c, [0, 2.6, 0], { turn: [Math.PI, 0, 0] }),
      piece(ball(2.3, 7), 0xff9ecb, [0, 6.2, 0]),
      piece(ball(1.9, 6), 0x9be8c8, [0, 8.8, 0]),
      piece(ball(1.4, 6), 0xfff1c9, [0, 11, 0]),
      piece(ball(0.5, 4), 0xff2d4f, [0, 12.5, 0]),
      piece(cylinder(0.25, 0.25, 4), 0x8a4a2b, [1.5, 11.2, 0], { turn: [0, 0, -0.5] }),
    ],
  },
  donut: {
    solid: [
      piece(ring(2.3, 1.1, 10), 0xd99a5a, [0, 2.4, 0]),
      ...[-0.35, 0.35].map((z) => piece(ring(2.3, 1, 10), 0xff7ac8, [0, 2.4, z])),
      ...Array.from({ length: 8 }, (_, i) =>
        piece(box(0.18, 0.6, 0.18), [WHITE, 0xffe14d, 0x7df9ff][i % 3], [Math.sin(i * 0.78) * (2 + (i % 3) * 0.35), 2.4 + Math.cos(i * 0.78) * (2 + (i % 3) * 0.35), 0], { turn: [0, 0, i * 2], stretch: [1, 1, 15] }),
      ),
    ],
  },
  giantCupcake: {
    solid: [
      piece(cylinder(3.6, 2.6, 3.6, 14), 0x5fc8f0, [0, 1.8, 0]),
      piece(ball(3.9), 0xff9ecb, [0, 4.2, 0], { stretch: [1, 0.5, 1] }),
      piece(ball(3), 0xffb3d9, [0, 5.8, 0], { stretch: [1, 0.55, 1] }),
      piece(ball(1.9), 0xffc9e6, [0, 7.3, 0], { stretch: [1, 0.7, 1] }),
      piece(ball(0.8), 0xff2d4f, [0, 9, 0]),
    ],
  },
  gingerbreadHouse: {
    solid: [
      piece(box(8, 5, 7), 0xb5703c, [0, 2.5, 0]),
      ...plankRoof(9.8, 8.4, 6.5, WHITE),
      piece(box(1.8, 3, 0.2), 0xff5fa2, [0, 1.5, 3.55]),
      ...[-3.9, 3.9].map((x) => piece(cylinder(0.35, 0.35, 5), 0xff3b5c, [x, 2.5, 3.6])),
      ...[-2, -1, 0, 1, 2].map((i) => piece(ball(0.55), [0xff5f6d, 0x7bdc5a, 0xffd23d][Math.abs(i)], [i * 1.9, 9 - Math.abs(i) * 1.6, 4.1])),
      piece(box(1.2, 3, 1.2), 0xff5f6d, [2.4, 8, -1.5]),
    ],
    glow: [-2.4, 2.4].map((x) => piece(box(1.4, 1.4, 0.2), LIT_WINDOW, [x, 3, 3.55])),
  },
  cottonCandy: {
    solid: [
      piece(cylinder(0.25, 0.35, 4), WHITE, [0, 2, 0]),
      piece(blob(2.3), 0xffa6d5, [0, 5, 0]),
      piece(blob(1.7), 0xa8d8ff, [1.1, 6.6, 0.3]),
      piece(blob(1.5), 0xffc3de, [-0.9, 6.9, -0.3]),
    ],
  },
  jungleTree: {
    solid: [
      piece(cylinder(0.7, 1.2, 12), 0x6b4a2b, [0, 6, 0]),
      ...[0, 1, 2, 3].map((i) => piece(cone(0.7, 3.4, 5), 0x5d3f24, [Math.sin(i * quarter) * 1.1, 1.2, Math.cos(i * quarter) * 1.1])),
      piece(blob(5), 0x1f7a3a, [0, 12, 0], { stretch: [1.25, 0.5, 1.25] }),
      piece(blob(3.6), 0x2f9a48, [1.2, 14, 0.6], { stretch: [1.25, 0.55, 1.25] }),
      piece(blob(2.6), 0x46b257, [-0.8, 15.6, -0.5], { stretch: [1.2, 0.6, 1.2] }),
      ...[0, 1, 2, 3].map((i) => piece(cylinder(0.08, 0.08, 4 + i, 3), 0x4fa04a, [Math.sin(i * 1.7) * 3.6, 9.5 - i / 2, Math.cos(i * 1.7) * 3.6])),
    ],
  },
  palmTree: { solid: palm(0, 0, 9) },
  giantFern: {
    solid: [0, 1, 2, 3, 4, 5].flatMap((i) => {
      const a = (i * Math.PI) / 3;
      return [
        piece(box(3, 0.12, 0.9), i % 2 ? 0x3fae4a : 0x55c45a, [Math.cos(a) * 1.3, 1.2, -Math.sin(a) * 1.3], { turn: [0, a, 0.7] }),
        piece(box(1.8, 0.12, 0.7), i % 2 ? 0x3fae4a : 0x55c45a, [Math.cos(a) * 3, 2, -Math.sin(a) * 3], { turn: [0, a, -0.3] }),
      ];
    }),
  },
  mossyRock: { solid: [piece(blob(2.6), 0x7c8478, [0, 0.8, 0], { stretch: [1.2, 0.9, 1] }), piece(blob(2.2), 0x5a9a48, [0.1, 1.7, 0], { stretch: [1.2, 0.7, 1] }), piece(blob(1.2), 0x8d9588, [2.6, 0.3, 0.9])] },
  dinoNest: {
    solid: [
      piece(ring(2.7, 0.9, 12), 0x8a6236, [0, 0.4, 0], alongZ),
      ...[[0, 0, 0xfff3d6], [1.4, 0.5, 0xc9f0e0], [-1.1, 0.9, 0xffd9c9], [0.1, -1.4, 0xe3d5ff]].flatMap(([x, z, color]) => [
        piece(ball(0.95, 6), color, [x, 1.2, z], { stretch: [1, 1.35, 1] }),
        piece(ball(0.3, 5), 0x5fae72, [x + 0.25, 1.9, z + 0.6]),
        piece(ball(0.24, 5), 0x5fae72, [x - 0.45, 1.3, z + 0.7]),
      ]),
    ],
  },
  kelp: {
    solid: [[0, 0, 11], [1.8, 0.7, 8]].flatMap(([x, z, height], j) => [
      piece(cylinder(0.14, 0.22, height, 4), 0x2a7d52, [x, height / 2, z]),
      ...Array.from({ length: Math.floor(height / 2) }, (_, i) =>
        piece(box(2.1, 1.1, 0.1), i % 2 ? 0x3fae6b : 0x57c47c, [x + (i % 2 ? 0.95 : -0.95), i * 2 + 1.2, z], { turn: [0, j, i % 2 ? 0.5 : -0.5] }),
      ),
    ]),
  },
  tubeCoral: {
    solid: [[0, 0, 5, 0xff8c42], [1.5, 0.5, 3.6, 0xffa94d], [-1.3, 0.8, 4.2, 0xff6f61], [0.4, -1.4, 3, 0xffa94d], [-0.9, -1, 2.2, 0xff8c42]].flatMap(([x, z, height, color]) => [
      piece(cylinder(0.85, 0.6, height, 6), color, [x, height / 2, z]),
      piece(cylinder(0.55, 0.55, 0.1, 6), 0x7a2f3a, [x, height + 0.03, z]),
    ]),
  },
  fanCoral: {
    solid: [
      piece(cylinder(0.3, 0.45, 2), 0x7a2f8f, [0, 1, 0]),
      ...[-0.9, -0.45, 0, 0.45, 0.9].map((lean) => piece(cylinder(0.12, 0.25, 4.4, 5), 0xd35fe0, [Math.sin(lean) * 2.7, 1.5 + Math.cos(lean) * 2.7, 0], { turn: [0, 0, -lean] })),
      ...[2.6, 3.8].map((radius) => piece(ring(radius, 0.13, 6, Math.PI), 0xb84fd0, [0, 1.6, 0])),
      piece(cylinder(3.6, 3.6, 0.1, 14), 0x9a3fb5, [0, 2.6, 0], { turn: [quarter, 0, 0], stretch: [1, 1, 0.85] }),
    ],
  },
  brainCoral: {
    solid: [
      piece(ball(2.4, 7), 0xff8fa8, [0, 0.4, 0], { stretch: [1, 0.85, 1] }),
      ...[0, quarter].map((turn) => piece(ring(2.42, 0.13, 9), 0xffc0cd, [0, 0.4, 0], { turn: [0, turn, 0], stretch: [1, 0.85, 1] })),
    ],
  },
  seaRock: {
    solid: [
      piece(blob(3), 0x5f7a8a, [0, 1, 0], { stretch: [1.1, 1.3, 1] }),
      piece(blob(1.8), 0x74909e, [2.4, 0.6, 0.6]),
      ...[[0.6, 4, 0.8], [-1.6, 3, 1], [1.8, 2.4, 1.4]].map(([x, y, z]) => piece(cone(0.35, 1, 6), [0xffd23d, 0xff7a8a, 0xffa94d][Math.floor(y) % 3], [x, y, z])),
    ],
  },
  clam: {
    solid: [
      piece(ball(2, 6), 0xc79be0, [0, 0.4, 0], { stretch: [1.2, 0.35, 1] }),
      piece(ball(2, 6), 0xd9b3ee, [0, 1.9, -1.2], { turn: [-0.75, 0, 0], stretch: [1.2, 0.3, 1] }),
      piece(ball(1.6, 6), 0xffd6e8, [0, 0.8, 0.1], { stretch: [1.2, 0.3, 1] }),
    ],
    glow: [piece(ball(0.6, 6), 0xfffbe8, [0, 1.6, 0.3])],
  },
  treasure: {
    solid: [
      piece(box(3.6, 1.8, 2.2), 0x8a5426, [0, 0.9, 0]),
      ...[-1.4, 0, 1.4].map((x) => piece(box(0.3, 1.9, 2.3), 0xffc83d, [x, 0.95, 0])),
      piece(cylinder(1.1, 1.1, 3.6, 10), 0x9c6230, [0, 2.6, -1.6], { turn: [0, 0, quarter], stretch: [1, 1, 0.6] }),
    ],
    glow: [
      ...[-1.1, -0.4, 0.4, 1.1].map((x, i) => piece(ball(0.62, 6), 0xffd83d, [x, 1.9 + (i % 2) * 0.25, 0.1])),
      piece(blob(0.4), 0xff3d6e, [0.1, 2.7, 0.4]),
      piece(blob(0.35), 0x4dffc3, [-0.9, 2.5, 0.5]),
    ],
  },
  shipwreck: {
    solid: [
      piece(cylinder(4, 3, 20, 8), 0x6b4a30, [0, 2.4, 0], { turn: [quarter, 0.35, 0], stretch: [1, 1, 0.9] }),
      piece(cone(4, 8, 8), 0x6b4a30, [0, 3.2, 13.6], { turn: [quarter - 0.15, 0.35, 0], stretch: [1, 1, 0.9] }),
      piece(box(6.4, 0.5, 17), 0x8a6340, [-0.6, 5.6, 0], { turn: [0, 0, 0.35] }),
      piece(cylinder(0.4, 0.5, 15, 6), 0x7a5636, [-2.8, 11, 2], { turn: [0, 0, 0.35] }),
      piece(cylinder(0.25, 0.25, 8, 5), 0x7a5636, [-4.6, 14.5, 2], { turn: [0, 0, 0.35 + quarter] }),
      piece(box(6, 5, 0.15), 0xcfd8d0, [-3.8, 11.8, 2.2], { turn: [0, 0, 0.35] }),
      ...[-5, 0, 5].map((z) => piece(cylinder(0.8, 0.8, 0.3, 8), 0x2b2118, [3.6, 3.6, z], { turn: [0, 0, quarter + 0.35] })),
    ],
  },
  deadTree: {
    solid: [
      piece(cylinder(0.35, 0.8, 6, 6), 0x5a4766, [0, 3, 0], { turn: [0, 0, 0.1] }),
      ...[[1.2, 6.4, -0.9, 4], [-1.6, 5.8, 0.9, 3.6], [0.1, 7.6, 0.15, 4], [2.6, 8.2, -0.3, 2.4], [-2.8, 7.6, 0.4, 2.2]].map(([x, y, lean, height]) =>
        piece(cylinder(0.1, 0.28, height, 5), 0x66527a, [x, y, 0], { turn: [0, 0, lean] }),
      ),
      ...[[0, 1.4, 5.2, -0.9], [quarter * 2, 1.4, 4.4, -0.9]].map(([turn, out, y, lean]) => piece(cylinder(0.08, 0.2, 3, 5), 0x66527a, [0, y, Math.cos(turn) * out], { turn: [-Math.cos(turn) * lean, 0, 0] })),
    ],
  },
  tombstone: {
    solid: [
      piece(box(2, 2.2, 0.5), 0xaab0c9, [0, 1.1, 0]),
      piece(cylinder(1, 1, 0.5, 12), 0xaab0c9, [0, 2.2, 0], alongZ),
      ...[[2, 1.1], [1.6, 0.9], [1.2, 0.6]].map(([y, w]) => piece(box(w, 0.12, 0.08), 0x6f7694, [0, y, 0.27])),
      piece(box(2.6, 0.4, 1.1), 0x8c92ad, [0, 0.2, 0]),
    ],
  },
  jackOLantern: jackOLantern(0, 0, 0, 1.7),
  lampPost: {
    solid: [
      piece(cylinder(0.14, 0.22, 6, 6), 0x2b2440, [0, 3, 0]),
      piece(cylinder(0.5, 0.6, 0.5, 6), 0x2b2440, [0, 0.25, 0]),
      piece(cone(0.9, 0.7, 6), 0x2b2440, [0, 7.4, 0]),
    ],
    glow: [piece(cylinder(0.6, 0.4, 1.1, 6), 0xffb84d, [0, 6.5, 0])],
  },
  crypt: {
    solid: [
      piece(box(7, 5.5, 8), 0x8c92ad, [0, 2.75, 0]),
      ...plankRoof(8.4, 9, 6.6, 0x5a5f7d),
      ...[-2.9, 2.9].map((x) => piece(cylinder(0.45, 0.55, 5.4, 8), 0xaab0c9, [x, 2.7, 4.5])),
      piece(box(8, 0.6, 2), 0xaab0c9, [0, 5.5, 4.4]),
    ],
    glow: [piece(box(2.2, 3.6, 0.2), 0x7bff9a, [0, 1.8, 4.05])],
  },
  darkPine: { solid: [piece(cylinder(0.4, 0.5, 2.5), 0x4a3b52, [0, 1.2, 0]), ...[0, 1, 2].map((i) => piece(cone(3.2 - i * 0.8, 4.8 - i * 0.5, 7), [0x2f4a5a, 0x36566a, 0x3f6478][i], [0, 4.4 + i * 2.7, 0]))] },
  puffCloud: { solid: puffs(0, 0, 0, 5) },
  starlet: { glow: [...Array.from({ length: 5 }, (_, i) => piece(cone(0.75, 2.4, 4), 0xffe14d, [Math.sin(i * fifth) * 1.5, Math.cos(i * fifth) * 1.5, 0], { turn: [0, 0, -i * fifth] })), piece(ball(1, 6), 0xffe98a)] },
  miniRainbow: {
    solid: [...[-1, 1].flatMap((side) => puffs(side * 11, 0, 0, 3.4)), ...RAINBOW.map((color, i) => piece(ring(13.5 - i, 0.55, 16, Math.PI), color))],
  },
  skyIsland: {
    solid: [
      piece(cone(7, 11, 8), 0x9a7b5c, [0, -5.5, 0], { turn: [Math.PI, 0, 0] }),
      piece(cylinder(7.4, 7, 1.6, 10), 0x6fcf5f, [0, 0.4, 0]),
      piece(cylinder(0.45, 0.7, 3.4), WOOD, [-2, 2.6, -1]),
      piece(blob(2.8), 0xff9ecb, [-2, 5.6, -1]),
      piece(blob(1.9), 0xffc3de, [-0.8, 7, -0.6]),
      piece(box(2.6, 2, 2.4), 0xfff1c9, [3, 2.2, 1.5]),
      piece(cone(2.3, 1.8, 4), 0xff6f61, [3, 4.1, 1.5], { turn: [0, Math.PI / 4, 0] }),
      piece(box(1.8, 11, 0.5), 0x9fe4ff, [0, -4.4, 6.9]),
    ],
  },
  cloudCastle: {
    solid: [
      ...puffs(0, -1, 0, 11),
      ...puffs(4, -2, 5, 8),
      piece(box(11, 9, 8), 0xfff7fb, [0, 6, 0]),
      ...[-6, 6].flatMap((x) => castleTower(x, 3, 14, 2.4, TOWER_ROOFS[0])),
      ...castleTower(0, -1, 20, 3, TOWER_ROOFS[1]),
      ...[-6, 6].flatMap((x) => castleTower(x, -4, 17, 1.8, TOWER_ROOFS[2])),
      piece(box(3, 4.5, 0.3), 0xb06bff, [0, 4.2, 4.1]),
      piece(cylinder(1.5, 1.5, 0.3, 12), 0xb06bff, [0, 6.4, 4.1], alongZ),
    ],
    glow: [-3.4, 3.4].map((x) => piece(box(1.2, 1.8, 0.2), LIT_WINDOW, [x, 7.5, 4.1])),
  },
  buoyRed: { solid: [piece(ball(0.9), 0xff4d4d, [0, 0.3, 0]), piece(cylinder(0.92, 0.92, 0.25, 10), WHITE, [0, 0.45, 0])] },
  buoyWhite: { solid: [piece(ball(0.9), WHITE, [0, 0.3, 0]), piece(cylinder(0.92, 0.92, 0.25, 10), 0xff4d4d, [0, 0.45, 0])] },

  // Small things on the ground.
  grass: { solid: [-0.3, 0, 0.3].map((x, i) => piece(cone(0.12, 0.9 - Math.abs(x), 3), [0x3f9c46, 0x6fd06a, 0x4fb053][i], [x, 0.35, 0], { turn: [0, 0, -x] })) },
  flowers: {
    solid: [0xffe14d, 0xff6f91, 0xffffff].flatMap((color, i) => {
      const at = [Math.sin(i * 2.1) * 0.7, 0, Math.cos(i * 2.1) * 0.7];
      return [piece(box(0.08, 0.6, 0.08), 0x3f9c46, [at[0], 0.3, at[2]]), piece(blob(0.24), color, [at[0], 0.7, at[2]])];
    }),
  },
  pebbles: { solid: [0, 1, 2].map((i) => piece(blob(0.35 - i * 0.07), [0xc79a5c, 0xb5824a, 0xd9b377][i], [i * 0.7 - 0.6, 0.1, (i % 2) * 0.5])) },
  dryGrass: { solid: [-0.35, 0, 0.35].map((x) => piece(cone(0.1, 1.1 - Math.abs(x), 3), 0xc9b45c, [x, 0.4, 0], { turn: [0, 0, -x * 1.5] })) },
  snowdrift: { solid: [piece(ball(1.4, 5), 0xffffff, [0, 0, 0], { stretch: [1.4, 0.35, 1] })] },
  twig: { solid: [piece(cylinder(0.05, 0.08, 1.2, 4), WOOD, [0, 0.6, 0], { turn: [0.2, 0, 0.15] }), piece(cylinder(0.03, 0.05, 0.6, 4), WOOD, [0.2, 0.9, 0], { turn: [0, 0, -0.8] })] },
  sprinkles: { solid: [0xff4d6d, 0xffe14d, 0x4ab8ff].map((color, i) => piece(cylinder(0.12, 0.12, 0.8, 5), color, [Math.sin(i * 2.1) * 0.8, 0.12, Math.cos(i * 2.1) * 0.8], { turn: [0, i * 2, quarter] })) },
  mints: { solid: [piece(cylinder(0.75, 0.75, 0.3, 12), WHITE, [0, 0.15, 0]), piece(cylinder(0.45, 0.45, 0.34, 6), 0xff3b5c, [0, 0.16, 0])] },
  fern: { solid: [0, 1, 2, 3, 4].map((i) => piece(box(1.3, 0.06, 0.3), i % 2 ? 0x4fbf52 : 0x6fd06a, [Math.cos(i * fifth) * 0.5, 0.4, -Math.sin(i * fifth) * 0.5], { turn: [0, i * fifth, 0.6] })) },
  seagrass: { solid: [-0.4, 0, 0.4].map((x, i) => piece(cone(0.16, 2.2 - Math.abs(x), 4), [0x3fae6b, 0x6fd08a, 0x57c47c][i], [x, 0.9, 0], { turn: [0, 0, -x * 0.6] })) },
  starfish: { solid: [0, 1, 2, 3, 4].map((i) => piece(cone(0.32, 1.1, 5), 0xff7a4d, [Math.sin(i * fifth) * 0.5, 0.15, Math.cos(i * fifth) * 0.5], { turn: [quarter, 0, -i * fifth] })) },
  glowMushrooms: {
    solid: [[0, 0, 0.9], [0.6, 0.3, 0.6]].map(([x, z, height]) => piece(cylinder(0.1, 0.14, height, 5), 0xd9cfe8, [x, height / 2, z])),
    glow: [[0, 0, 0.9, 0x7dffb0], [0.6, 0.3, 0.6, 0xc77dff]].map(([x, z, height, color]) => piece(ball(0.42, 5), color, [x, height, z], { stretch: [1, 0.55, 1] })),
  },
};
