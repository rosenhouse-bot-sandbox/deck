import { RAINBOW, jackOLantern } from './props.js';
import { WHITE, arc, ball, blob, box, cone, cylinder, piece, quarter, ring } from './shapes.js';

const pennants = (length, y, colors) =>
  Array.from({ length: Math.floor(length / 1.2) }, (_, i) =>
    piece(cone(0.35, 0.9, 3), colors[i % colors.length], [-length / 2 + 0.6 + i * 1.2, y, 0], { turn: [Math.PI, 0, 0], stretch: [1, 1, 0.2] }),
  );

// Things that span the road, `reach` metres to either side of its centre. Each faces +z.
export const ARCHES = {
  circuit: (reach) => ({
    solid: [
      ...[-1, 1].flatMap((side) => [
        piece(box(1.4, 13, 1.4), 0x2b6cb0, [side * reach, 6.5, 0]),
        ...[0, 1, 2, 3].map((i) => piece(cylinder(1.3, 1.3, 0.55, 10), i % 2 ? WHITE : 0x22252b, [side * reach, 0.3 + i * 0.55, 1.8])),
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
  candy: (reach) => ({
    solid: [
      ...arc(26, reach, 15, ({ x, y, lean, i }) => [piece(cylinder(1.1, 1.1, 2.6, 10), i % 2 ? WHITE : 0xff3b5c, [x, y, 0], { turn: [0, 0, lean] })]),
      ...[-1, 1].flatMap((side) => [
        piece(ball(2.4), side > 0 ? 0x7bdc5a : 0xb06bff, [side * reach, 0.8, 0], { stretch: [1, 1.2, 1] }),
        // A heart hangs in the middle.
        piece(ball(1.5), 0xff4d94, [side, 12.6, 0], { stretch: [1, 1, 0.6] }),
      ]),
      piece(cone(2.3, 3.2, 4), 0xff4d94, [0, 10.6, 0], { turn: [Math.PI, 0, 0], stretch: [1, 1, 0.45] }),
    ],
  }),
  jungle: (reach) => ({
    solid: [
      // The ribs reach below the ground, which is not level here.
      ...[-3, 0, 3].flatMap((z) => [-1, 1].map((side) => piece(cylinder(0.65, 0.65, 9, 7), 0xf7f0dc, [side * (reach + 2), -4, z]))),
      ...[-3, 0, 3].flatMap((z) => arc(12, reach + 2, 14, ({ x, y, lean, i }) => [piece(cylinder(0.65, 0.65, 5.6, 7), 0xf7f0dc, [x, y, z], { turn: [0, 0, lean] }), ...(i % 5 ? [] : [piece(ball(1), 0xe6dbbb, [x, y, z])])])),
      piece(cylinder(0.9, 0.9, 11, 8), 0xf7f0dc, [0, 14.6, 0], { turn: [quarter, 0, 0] }),
      ...[-0.65, -0.35, 0.1, 0.45, 0.7].map((x, i) => piece(cylinder(0.12, 0.12, 3 + (i % 3)), 0x4fa04a, [x * reach, 13.4 * Math.sqrt(1 - x * x) - 1.5, 3])),
      ...[-1, 1].map((side) => piece(blob(2.6), 0x3f8f45, [side * (reach + 2), 0.6, 0])),
    ],
  }),
  // Racers drive into a shark's jaws.
  reef: (reach) => ({
    solid: [
      ...arc(18, reach + 4, 15, ({ x, y, lean }) => [
        piece(cylinder(1.7, 1.7, 4.2, 8), 0x7f93a8, [x, y, 0], { turn: [0, 0, lean] }),
        piece(cone(0.9, 2.8, 4), WHITE, [x * 0.89, y * 0.87, 0.6], { turn: [0, 0, lean + quarter], stretch: [1, 1, 0.6] }),
      ]),
      piece(cone(4, 8, 4), 0x7f93a8, [0, 19, -1], { turn: [-0.25, 0, 0], stretch: [0.35, 1, 1] }),
      ...[-1, 1].flatMap((side) => [
        piece(ball(1.7), WHITE, [side * reach * 0.42, 16.4, 0.8]),
        piece(ball(0.9), 0x222222, [side * reach * 0.42, 16.4, 2.1]),
        piece(blob(3), 0xff8c42, [side * (reach + 4), 0.6, 0]),
      ]),
    ],
  }),
  spooky: (reach) => ({
    solid: [
      ...[-1, 1].flatMap((side) => [
        piece(box(3, 11, 3), 0x6f6494, [side * reach, 5.5, 0]),
        piece(box(3.8, 0.9, 3.8), 0x8f82ba, [side * reach, 11.2, 0]),
        ...jackOLantern(side * reach, 11.6, 0, 2.2).solid,
      ]),
      ...arc(18, reach - 1, 5, ({ x, y, lean }) => [piece(cylinder(0.3, 0.3, 4), 0x2b2440, [x, 10.4 + y, 0], { turn: [0, 0, lean] })]),
      ...Array.from({ length: 11 }, (_, i) => {
        const x = ((i - 5) / 5.6) * (reach - 1);
        const top = 10.4 + 5 * Math.sqrt(1 - (x / (reach - 1)) ** 2);
        return piece(cone(0.4, 2, 4), 0x2b2440, [x, top + 1, 0]);
      }),
    ],
    glow: [
      ...[-1, 1].flatMap((side) => jackOLantern(side * reach, 11.6, 0, 2.2).glow),
      ...[-0.5, 0, 0.5].map((x) => piece(ball(0.7, 6), 0xb6ff7a, [x * reach, 10.6 + 4 * Math.sqrt(1 - x * x), 0.4])),
    ],
  }),
  rainbow: (reach) => ({
    solid: [
      ...RAINBOW.map((color, i) => piece(ring(reach + 6 - i * 1.3, 0.75, 32, Math.PI), color)),
      ...[-1, 1].flatMap((side) => [-1, 0, 1].map((i) => piece(blob(4.5 - Math.abs(i)), WHITE, [side * (reach + 6 + i * 4), 0, i * 1.5], { stretch: [1.2, 0.75, 1.2] }))),
    ],
  }),
};
