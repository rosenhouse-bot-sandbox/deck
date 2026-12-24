import { jackOLantern } from './props.js';
import { WHITE, ball, blob, box, cone, cylinder, piece, quarter, ring, upright } from './shapes.js';

export const TUMBLEWEED_RADIUS = 1.1;

// What racers knock flying, each standing on y = 0 and facing +z. The tumbleweed is centred there, so it can roll.
export const CRITTERS = {
  cone: {
    solid: [
      piece(box(1.5, 0.15, 1.5), 0xff6a13, [0, 0.1, 0]),
      piece(cone(0.62, 1.9, 10), 0xff6a13, [0, 1.05, 0]),
      piece(cylinder(0.33, 0.43, 0.32, 10), WHITE, [0, 0.98, 0]),
      piece(cylinder(0.17, 0.25, 0.22, 10), WHITE, [0, 1.5, 0]),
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
      piece(ball(0.7), WHITE, [0, 0.95, 0.24], { stretch: [0.9, 1.25, 0.85] }),
      piece(ball(0.55), 0x26303f, [0, 2.3, 0]),
      piece(cone(0.16, 0.5, 5), 0xff9a1f, [0, 2.2, 0.65], upright),
      piece(cylinder(0.6, 0.6, 0.22, 9), 0xe23c3c, [0, 1.88, 0]),
      ...[-1, 1].flatMap((side) => [
        piece(ball(0.09, 4), WHITE, [side * 0.22, 2.45, 0.46]),
        piece(box(0.16, 1.1, 0.5), 0x26303f, [side * 0.95, 1.2, 0], { turn: [0, 0, side * 0.5] }),
        piece(box(0.45, 0.15, 0.7), 0xff9a1f, [side * 0.35, 0.08, 0.25]),
      ]),
    ],
  },
  alien: {
    solid: [
      piece(cylinder(0.45, 0.6, 1.1, 8), 0x37b24d, [0, 0.6, 0]),
      piece(ball(0.85), 0x51cf66, [0, 1.85, 0], { stretch: [1.15, 0.9, 1] }),
      piece(ball(0.4, 6), WHITE, [0, 2, 0.65]),
      piece(ball(0.2, 5), 0x222222, [0, 2, 0.98]),
      ...[-1, 1].flatMap((side) => [
        piece(cylinder(0.05, 0.05, 0.8, 5), 0x37b24d, [side * 0.45, 2.85, 0], { turn: [0, 0, side * -0.4] }),
        piece(cylinder(0.1, 0.12, 0.8, 5), 0x37b24d, [side * 0.7, 1, 0.1], { turn: [0, 0, side * 0.9] }),
      ]),
    ],
    glow: [-1, 1].map((side) => piece(ball(0.17, 5), 0xff3df2, [side * 0.6, 3.25, 0])),
  },
  gummy: {
    solid: [
      piece(ball(0.8), 0xff3d5e, [0, 1, 0], { stretch: [1, 1.15, 0.85] }),
      piece(ball(0.45), 0xff7a8f, [0, 1, 0.42], { stretch: [1, 1.2, 0.8] }),
      piece(ball(0.68), 0xff3d5e, [0, 2.2, 0.05]),
      piece(ball(0.26, 5), 0xff7a8f, [0, 2.05, 0.6]),
      ...[-1, 1].flatMap((side) => [
        piece(ball(0.28, 5), 0xff3d5e, [side * 0.52, 2.75, 0]),
        piece(ball(0.09, 4), 0x3a1020, [side * 0.25, 2.35, 0.62]),
        piece(ball(0.3, 5), 0xff3d5e, [side * 0.8, 1.3, 0.3]),
        piece(ball(0.36, 5), 0xff3d5e, [side * 0.42, 0.25, 0.25]),
      ]),
    ],
  },
  dino: {
    solid: [
      piece(ball(0.8), 0x6fd04a, [0, 1, 0], { stretch: [0.95, 1.1, 1.1] }),
      piece(ball(0.6), 0xe6f7a8, [0, 0.95, 0.35], { stretch: [0.9, 1.1, 0.9] }),
      piece(ball(0.68), 0x6fd04a, [0, 2.15, 0.35], { stretch: [1, 0.9, 1.1] }),
      piece(ball(0.42, 6), 0x86e05e, [0, 1.95, 0.95]),
      piece(cone(0.4, 1.4, 6), 0x6fd04a, [0, 0.75, -1.2], { turn: [-quarter - 0.2, 0, 0] }),
      // It still wears half of its egg.
      piece(cone(0.72, 0.7, 7), 0xfff3d6, [0, 2.85, 0.25]),
      ...[1.75, 1.2, 0.8].map((y, i) => piece(cone(0.22, 0.5, 4), 0xff9a3d, [0, y, -0.55 - i * 0.35], { turn: [-0.9, 0, 0] })),
      ...[-1, 1].flatMap((side) => [
        piece(ball(0.19, 5), WHITE, [side * 0.38, 2.4, 0.85]),
        piece(ball(0.1, 4), 0x222222, [side * 0.38, 2.42, 1.01]),
        piece(box(0.18, 0.18, 0.5), 0x6fd04a, [side * 0.6, 1.3, 0.75]),
        piece(box(0.42, 0.5, 0.65), 0x5bb83a, [side * 0.42, 0.25, 0.1]),
      ]),
    ],
  },
  crab: {
    solid: [
      piece(ball(1), 0xff5a36, [0, 0.85, 0], { stretch: [1.35, 0.7, 1] }),
      ...[-1, 1].flatMap((side) => [
        piece(cylinder(0.07, 0.07, 0.6, 5), 0xff5a36, [side * 0.35, 1.65, 0.45]),
        piece(ball(0.2, 5), WHITE, [side * 0.35, 1.98, 0.45]),
        piece(ball(0.1, 4), 0x222222, [side * 0.35, 1.98, 0.61]),
        piece(cylinder(0.15, 0.15, 0.9, 5), 0xe04826, [side * 1.4, 1.1, 0.6], { turn: [0, 0, side * -0.8] }),
        piece(ball(0.5, 6), 0xff7a4d, [side * 1.75, 1.6, 0.7], { stretch: [0.8, 1.1, 0.6] }),
        piece(cone(0.2, 0.6, 5), 0xff7a4d, [side * 1.6, 2.1, 0.7]),
        ...[-0.5, 0, 0.5].map((z) => piece(box(0.9, 0.13, 0.13), 0xe04826, [side * 1.45, 0.4, z], { turn: [0, 0, side * -0.6] })),
      ]),
    ],
  },
  pumpkin: jackOLantern(0, 0, 0, 1.05),
  cloud: {
    solid: [
      ...[[0, 1.6, 0, 1], [0.95, 1.35, 0, 0.75], [-0.95, 1.35, 0, 0.75], [0.35, 2.2, -0.1, 0.7], [-0.4, 2.1, 0, 0.62]].map(([x, y, z, size]) => piece(ball(size), WHITE, [x, y, z])),
      ...[-1, 1].flatMap((side) => [
        piece(ball(0.12, 4), 0x33415c, [side * 0.32, 1.75, 0.94]),
        piece(ball(0.15, 4), 0xff9ecb, [side * 0.62, 1.45, 0.88]),
      ]),
      piece(box(0.3, 0.08, 0.1), 0x33415c, [0, 1.45, 0.98]),
    ],
  },
};
