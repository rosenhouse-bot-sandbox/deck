import { ball, blob, box, cone, cylinder, piece, ring } from './shapes.js';

// Every prop is a model that stands on y = 0, in metres. `solid` parts are lit and `glow` parts shine.

const WOOD = 0x7a4f2a;
const SNOW = 0xffffff;
const SAND = 0xf2dca0;
const LIT_WINDOW = 0xffd873;
const quarter = Math.PI / 2;
const upright = { turn: [quarter, 0, 0] };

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

const pennants = (length, y, colors) =>
  Array.from({ length: Math.floor(length / 1.2) }, (_, i) =>
    piece(cone(0.35, 0.9, 3), colors[i % colors.length], [-length / 2 + 0.6 + i * 1.2, y, 0], { turn: [Math.PI, 0, 0], stretch: [1, 1, 0.2] }),
  );

const plankRoof = (w, d, y, color) =>
  [-1, 1].map((side) => piece(box(w * 0.62, 0.35, d), color, [side * w * 0.25, y, 0], { turn: [0, 0, side * -0.7] }));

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
      ...[-1, 1].map((side) => piece(box(0.35, 4.9, 0.3), SNOW, [0, 2, 6.65], { turn: [0, 0, side * 0.72] })),
      piece(cylinder(2, 2, 11, 10), 0xcfd6dd, [7.5, 5.5, -2]),
      piece(ball(2), 0x9aa7b3, [7.5, 11, -2], { stretch: [1, 0.6, 1] }),
    ],
  },
  haybale: { solid: [piece(cylinder(1.1, 1.1, 1.8, 9), 0xe3c15a, [0, 1.1, 0], { turn: [0, 0, quarter] })] },
  cow: {
    solid: [
      piece(box(1.1, 1.1, 2.2), SNOW, [0, 1.5, 0]),
      piece(box(1.14, 0.6, 0.8), 0x2b2b2b, [0, 1.7, 0.3]),
      piece(box(0.7, 0.7, 0.8), SNOW, [0, 2, 1.4]),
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
      piece(cylinder(0.16, 0.16, 5), 0xf7f0dc, [0, 1.9, 1.4], upright),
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
      ...[0, 1, 2, 3, 4].map((i) => piece(cylinder(2.5 - i * 0.25, 2.75 - i * 0.25, 4, 12), i % 2 ? SNOW : 0xe23c3c, [0, 4.5 + i * 4, 0])),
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
        piece(cone(2.2 - i * 0.55, 3 - i * 0.4, 7), SNOW, [0, 5.35 + i * 2.55, 0], { turn: [0, 0.3, 0] }),
      ]),
    ],
  },
  snowman: {
    solid: [
      piece(ball(1.6), SNOW, [0, 1.4, 0]),
      piece(ball(1.1), SNOW, [0, 3.5, 0]),
      piece(ball(0.75), SNOW, [0, 5, 0]),
      piece(cone(0.2, 1, 6), 0xff8c1a, [0, 5, 0.9], upright),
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
      ...plankRoof(9.6, 8.4, 5.9, SNOW),
      piece(box(1.3, 3.6, 1.3), 0x777d85, [2.4, 7, -1.5]),
      piece(box(1.6, 2.8, 0.2), 0x5a3a20, [-1.6, 1.4, 3.55]),
      piece(blob(1.4), SNOW, [4.8, 0.4, 3]),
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
      piece(cylinder(1.7, 1.7, 3, 10), 0xcfe4f7, [0, 0.4, 4], upright),
      piece(cylinder(1.2, 1.2, 0.2, 10), 0x2c4560, [0, 0.4, 5.45], upright),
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
  buoyRed: { solid: [piece(ball(0.9), 0xff4d4d, [0, 0.3, 0]), piece(cylinder(0.92, 0.92, 0.25, 10), SNOW, [0, 0.45, 0])] },
  buoyWhite: { solid: [piece(ball(0.9), SNOW, [0, 0.3, 0]), piece(cylinder(0.92, 0.92, 0.25, 10), 0xff4d4d, [0, 0.45, 0])] },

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
};

export const TUMBLEWEED_RADIUS = 1.1;

// What racers knock flying, each standing on y = 0 and facing +z. The tumbleweed is centred there, so it can roll.
export const CRITTERS = {
  cone: {
    solid: [
      piece(box(1.5, 0.15, 1.5), 0xff6a13, [0, 0.1, 0]),
      piece(cone(0.62, 1.9, 10), 0xff6a13, [0, 1.05, 0]),
      piece(cylinder(0.33, 0.43, 0.32, 10), SNOW, [0, 0.98, 0]),
      piece(cylinder(0.17, 0.25, 0.22, 10), SNOW, [0, 1.5, 0]),
    ],
  },
  tumbleweed: {
    solid: [
      piece(blob(1), 0x5a371a, [0, 0, 0]),
      ...[0, 1, 2].map((i) => piece(ring(TUMBLEWEED_RADIUS - 0.02, 0.08, 8), [0xfff0b8, 0xf5dc94, 0xffe49c][i], [0, 0, 0], { turn: [i, i * 1.3, 0] })),
    ],
  },
  duck: {
    solid: [
      piece(ball(1), 0xffd91a, [0, 0.6, -0.1], { stretch: [1, 0.75, 1.25] }),
      piece(ball(0.62), 0xffd91a, [0, 1.65, 0.6]),
      piece(cone(0.3, 0.6, 5), 0xff8c1a, [0, 1.55, 1.3], { turn: [quarter, 0, 0], stretch: [1.3, 0.6, 1] }),
      piece(cone(0.35, 0.8, 4), 0xffc400, [0, 1, -1.35], { turn: [-0.9, 0, 0] }),
      ...[-1, 1].flatMap((side) => [
        piece(ball(0.11, 4), 0x222222, [side * 0.3, 1.85, 1.08]),
        piece(ball(0.5, 5), 0xffc400, [side * 0.9, 0.8, -0.2], { stretch: [0.35, 0.7, 1.2] }),
      ]),
    ],
  },
  penguin: {
    solid: [
      piece(ball(0.85), 0x26303f, [0, 1.05, 0], { stretch: [1, 1.3, 0.9] }),
      piece(ball(0.7), SNOW, [0, 0.95, 0.24], { stretch: [0.9, 1.25, 0.85] }),
      piece(ball(0.55), 0x26303f, [0, 2.3, 0]),
      piece(cone(0.16, 0.5, 5), 0xff9a1f, [0, 2.2, 0.65], upright),
      piece(cylinder(0.6, 0.6, 0.22, 9), 0xe23c3c, [0, 1.88, 0]),
      ...[-1, 1].flatMap((side) => [
        piece(ball(0.09, 4), SNOW, [side * 0.22, 2.45, 0.46]),
        piece(box(0.16, 1.1, 0.5), 0x26303f, [side * 0.95, 1.2, 0], { turn: [0, 0, side * 0.5] }),
        piece(box(0.45, 0.15, 0.7), 0xff9a1f, [side * 0.35, 0.08, 0.25]),
      ]),
    ],
  },
  alien: {
    solid: [
      piece(cylinder(0.45, 0.6, 1.1, 8), 0x37b24d, [0, 0.6, 0]),
      piece(ball(0.85), 0x51cf66, [0, 1.85, 0], { stretch: [1.15, 0.9, 1] }),
      piece(ball(0.4, 6), SNOW, [0, 2, 0.65]),
      piece(ball(0.2, 5), 0x222222, [0, 2, 0.98]),
      ...[-1, 1].flatMap((side) => [
        piece(cylinder(0.05, 0.05, 0.8, 5), 0x37b24d, [side * 0.45, 2.85, 0], { turn: [0, 0, side * -0.4] }),
        piece(cylinder(0.1, 0.12, 0.8, 5), 0x37b24d, [side * 0.7, 1, 0.1], { turn: [0, 0, side * 0.9] }),
      ]),
    ],
    glow: [-1, 1].map((side) => piece(ball(0.17, 5), 0xff3df2, [side * 0.6, 3.25, 0])),
  },
};

// Moving scenery. Each faces +z.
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
  windmill: {
    solid: [
      piece(cylinder(2.2, 3.6, 13, 8), SNOW, [0, 6.5, 0]),
      piece(cone(2.7, 3, 8), 0xc23b32, [0, 14.4, 0]),
      piece(box(1.6, 2.8, 0.3), 0x5f3d20, [0, 1.4, 3.3]),
      piece(cylinder(0.3, 0.3, 2, 6), 0x33383f, [0, 12, 2.8], upright),
    ],
  },
  bird: (color) => ({ solid: [piece(cone(0.35, 1.8, 5), color, [0, 0, 0], upright), ...[-1, 1].map((side) => piece(box(2, 0.08, 0.6), color, [side * 1.1, 0.3, 0], { turn: [0, side * 0.3, side * 0.3] }))] }),
  sailboat: (color) => ({
    solid: [
      piece(box(2.4, 1.2, 6), 0x8a5a35, [0, 0.5, 0]),
      piece(cone(1.7, 2.6, 4), 0x8a5a35, [0, 0.5, 4], { turn: [quarter, 0, 0], stretch: [1, 1, 0.5] }),
      piece(cylinder(0.12, 0.16, 11), WOOD, [0, 6, 0.4]),
      piece(cone(3.4, 9, 3), color, [0, 6.6, -1.5], { stretch: [0.08, 1, 0.9] }),
      piece(cone(2.2, 7, 3), SNOW, [0, 5.6, 2.2], { turn: [0, Math.PI, 0], stretch: [0.08, 1, 0.7] }),
    ],
  }),
  dolphin: {
    solid: [
      piece(ball(1), 0x4f86b8, [0, 0, 0], { stretch: [0.7, 0.75, 2.4] }),
      piece(ball(0.8), 0xd9ecf7, [0, -0.25, 0.2], { stretch: [0.7, 0.7, 2.2] }),
      piece(cone(0.3, 1.1, 6), 0x4f86b8, [0, -0.05, 2.5], upright),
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
};

// Things that span the road, `reach` metres to either side of its centre.
export const ARCHES = {
  circuit: (reach) => ({
    solid: [
      ...[-1, 1].flatMap((side) => [
        piece(box(1.4, 13, 1.4), 0x2b6cb0, [side * reach, 6.5, 0]),
        ...[0, 1, 2, 3].map((i) => piece(cylinder(1.3, 1.3, 0.55, 10), i % 2 ? SNOW : 0x22252b, [side * reach, 0.3 + i * 0.55, 1.8])),
      ]),
      piece(box(reach * 2 + 1.4, 2.6, 1.2), 0x2b6cb0, [0, 14, 0]),
      ...[-1, 1].map((face) => piece(box(reach * 2 - 1, 1.5, 0.1), 0xffd23d, [0, 14, face * 0.65])),
      ...pennants(reach * 2 - 1, 12.2, [0xe63946, 0xffffff, 0xffd23d]),
    ],
  }),
  dunes: (reach) => ({
    solid: [
      ...[-1, 1].flatMap((side) => [
        piece(blob(4), 0xb5623a, [side * (reach + 1), 2, 0], { stretch: [0.9, 1.3, 1.1] }),
        piece(blob(3.2), 0xc56f42, [side * (reach + 0.4), 7, 0], { stretch: [0.9, 1.3, 1.1] }),
        piece(blob(3), 0xcf7b48, [side * (reach - 3), 12, 0], { stretch: [1.4, 0.9, 1] }),
      ]),
      ...[-0.6, -0.3, 0, 0.3, 0.6].map((x) => piece(blob(3), 0xcf7b48, [x * reach, 14.6 - x * x * 4, 0], { stretch: [1.9, 0.9, 1.1], turn: [0, x * 2, x * -0.3] })),
    ],
  }),
  lagoon: (reach) => ({
    solid: [
      ...[-1, 1].flatMap((side) => [
        ...[-1.5, 1.5].map((z) => piece(cylinder(0.4, 0.5, 14, 6), 0x8a633a, [side * reach, 6, z])),
        piece(box(0.4, 0.4, 3.4), 0x8a633a, [side * reach, 8, 0]),
      ]),
      ...Array.from({ length: Math.round(reach) }, (_, i) => {
        const x = (i - (Math.round(reach) - 1) / 2) * 2;
        return piece(box(1.8, 0.25, 3.8), i % 2 ? 0xc98f4e : 0xb87f42, [x, 11.8 + 1.6 * Math.cos((x / reach) * quarter), 0]);
      }),
      ...[-1.8, 1.8].flatMap((z) =>
        Array.from({ length: 7 }, (_, i) => piece(box(0.2, 1.4, 0.2), 0x8a633a, [((i - 3) * reach) / 3.5, 12.6 + 1.6 * Math.cos(((i - 3) / 3.5) * quarter), z])),
      ),
    ],
    glow: Array.from({ length: 9 }, (_, i) => piece(ball(0.3, 5), [0xffe14d, 0xff7a8a, 0x7df9ff][i % 3], [((i - 4) * reach) / 4.5, 11.2 + Math.cos(((i - 4) / 4.5) * quarter), 2])),
  }),
  peaks: (reach) => ({
    solid: [
      ...[-1, 1].flatMap((side) => [
        piece(blob(3.6), 0x9fd8f7, [side * (reach + 1), 2.4, 0], { stretch: [0.9, 1.6, 1] }),
        piece(blob(2.6), 0xc6ebff, [side * reach, 8.6, 0], { stretch: [0.9, 1.4, 1] }),
        piece(blob(2.4), 0xc6ebff, [side * (reach - 3), 12.4, 0], { stretch: [1.4, 0.8, 0.9] }),
      ]),
      ...[-0.6, -0.3, 0, 0.3, 0.6].map((x) => piece(blob(2.4), 0xe3f6ff, [x * reach, 14.4 - x * x * 4, 0], { stretch: [2.2, 0.8, 1], turn: [0, x * 2, x * -0.3] })),
      ...Array.from({ length: 11 }, (_, i) => piece(cone(0.35, 1.4 + (i % 3) * 0.7, 5), 0xdff4ff, [((i - 5) * reach) / 7, 12.2 - (i % 3) * 0.3, 0], { turn: [Math.PI, 0, 0] })),
    ],
  }),
  stars: (reach) => ({
    solid: Array.from({ length: 6 }, (_, i) => piece(box(1.8, 1.8, 2.4), 0x4a3f73, [Math.sin((i * Math.PI) / 3) * (reach + 3), 4 + Math.cos((i * Math.PI) / 3) * (reach + 3), 0], { turn: [0, 0, (-i * Math.PI) / 3] })),
    glow: [piece(ring(reach + 3, 0.35, 36), 0x00ffe1, [0, 4, -0.6]), piece(ring(reach + 3, 0.35, 36), 0xff3df2, [0, 4, 0.6])],
  }),
};
