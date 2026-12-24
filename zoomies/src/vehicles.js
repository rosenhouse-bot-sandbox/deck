import * as THREE from 'three';
import { GLOWING, SOLID, WOOD, alongZ, ball, box, cone, cylinder, fifth, fuse, piece, quarter, ring, softSpot } from './shapes.js';

const DARK = 0x22252b;
const STEEL = 0x8b95a3;
const LIGHT = 0xf4f4f4;
const GLASS = 0x8fd8ff;
const GOLD = 0xffd23d;
const PINK = 0xff9ecb;
const RED = 0xff3b30;
const HEADLIGHT = 0xfff3b0;

const mix = (color, other, amount) => new THREE.Color(color).lerp(new THREE.Color(other), amount).getHex();
const both = (make) => [-1, 1].flatMap(make);

// What each racer wears on their helmet, so that players can tell racers apart from behind.
const HATS = [
  // Bunny ears.
  () =>
    both((side) => [
      piece(ball(0.17), LIGHT, [side * 0.22, 0.85, 0], { turn: [0, 0, side * -0.18], stretch: [1, 3.2, 0.7] }),
      piece(ball(0.1), PINK, [side * 0.22, 0.85, 0.08], { turn: [0, 0, side * -0.18], stretch: [1, 3.6, 0.7] }),
    ]),
  // Cat ears.
  (paint) => both((side) => [piece(cone(0.24, 0.5, 4), mix(paint, 0x000000, 0.25), [side * 0.3, 0.5, 0], { turn: [0, 0, side * -0.3] })]),
  // A propeller.
  () => [
    piece(cylinder(0.04, 0.04, 0.35), STEEL, [0, 0.6, 0]),
    piece(box(1.3, 0.05, 0.2), RED, [0, 0.8, 0], { turn: [0.2, 0.5, 0] }),
    piece(box(0.2, 0.05, 1.3), GOLD, [0, 0.8, 0], { turn: [0, 0.5, 0.2] }),
  ],
  // A mohawk.
  () => [-0.36, -0.18, 0, 0.18, 0.36].map((z, i) => piece(cone(0.13, 0.55, 5), [0xff3df2, 0x9b5cff][i % 2], [0, 0.62 - Math.abs(z) * 0.5, z], { turn: [z * 1.4, 0, 0] })),
  // A crown.
  () => [
    piece(cylinder(0.36, 0.32, 0.2, 10), GOLD, [0, 0.5, 0]),
    ...[0, 1, 2, 3, 4].map((i) => piece(cone(0.1, 0.3, 4), GOLD, [Math.sin(i * fifth) * 0.3, 0.72, Math.cos(i * fifth) * 0.3])),
  ],
  // Antlers.
  () =>
    both((side) => [
      piece(cylinder(0.05, 0.07, 0.8, 5), 0x9c6a38, [side * 0.42, 0.72, 0], { turn: [0, 0, side * -0.6] }),
      piece(cylinder(0.04, 0.05, 0.4, 5), 0x9c6a38, [side * 0.42, 0.95, 0], { turn: [0, 0, side * 0.5] }),
    ]),
];

function driver(paint, hat, y, z) {
  const lift = ([a, b, c]) => [a, b + y + 0.95, c + z];
  return [
    piece(box(0.95, 0.75, 0.55), mix(paint, 0x000000, 0.45), [0, y + 0.2, z]),
    piece(box(0.5, 0.5, 0.12), LIGHT, [0, y + 0.25, z - 0.28]),
    ...both((side) => [piece(box(0.22, 0.22, 0.95), mix(paint, 0x000000, 0.45), [side * 0.52, y + 0.25, z + 0.45], { turn: [0.2, side * -0.25, 0] })]),
    piece(ball(0.5), mix(paint, 0xffffff, 0.35), [0, y + 0.95, z]),
    piece(box(0.72, 0.26, 0.25), DARK, [0, y + 0.98, z + 0.36]),
    piece(box(0.16, 0.06, 0.9), LIGHT, [0, y + 1.43, z]),
    ...HATS[hat](paint).map((p) => ({ ...p, at: lift(p.at) })),
  ];
}

const headlights = (x, y, z) => both((side) => [piece(ball(0.17, 5), HEADLIGHT, [side * x, y, z])]);
const tailLights = (x, y, z) => both((side) => [piece(box(0.35, 0.14, 0.08), RED, [side * x, y, z])]);

// Every builder returns the parts of a model that faces +z and sits on y = 0:
// `solid` parts are lit, `glow` parts shine, and `wheels` are placed at both sides.
// The `propeller` spins about z. The model floats `hover` metres up.
const BUILDERS = {
  car: (paint, hat) => ({
    solid: [
      piece(box(1.5, 0.4, 3.4), paint, [0, 0.55, -0.2]),
      piece(cylinder(0.35, 0.75, 1.5, 4), paint, [0, 0.5, 1.95], { turn: [quarter, 0, 0], stretch: [1, 1, 0.55] }),
      ...both((side) => [
        piece(box(0.55, 0.5, 1.7), mix(paint, 0x000000, 0.2), [side * 0.95, 0.55, -0.35]),
        piece(box(0.3, 0.3, 0.1), DARK, [side * 0.95, 0.6, 0.52]),
        piece(box(0.12, 0.75, 0.85), mix(paint, 0x000000, 0.2), [side * 1.15, 1.35, -2.05]),
        piece(box(0.12, 0.6, 0.2), DARK, [side * 0.45, 1, -2]),
        piece(cylinder(0.13, 0.16, 0.6), STEEL, [side * 0.38, 0.62, -2.05], alongZ),
      ]),
      piece(box(0.4, 0.06, 3), LIGHT, [0, 0.78, 0.2]),
      piece(box(1, 0.25, 1.1), DARK, [0, 0.78, -0.3]),
      piece(box(0.7, 0.85, 0.7), mix(paint, 0x000000, 0.2), [0, 1.05, -1.05]),
      piece(box(1.1, 0.35, 0.08), GLASS, [0, 0.98, 0.45], { turn: [-0.5, 0, 0] }),
      piece(box(2.4, 0.1, 0.7), paint, [0, 1.6, -2.05]),
      piece(box(2.4, 0.12, 0.15), LIGHT, [0, 1.62, -2.36]),
      piece(box(2.3, 0.1, 0.5), paint, [0, 0.32, 2.55]),
      ...driver(paint, hat, 0.75, -0.35),
    ],
    glow: [...headlights(0.62, 0.55, 1.52), ...tailLights(0.5, 0.72, -1.92)],
    wheels: { radius: 0.55, width: 0.5, x: 1.2, front: 1.35, back: -1.45 },
  }),
  atv: (paint, hat) => ({
    solid: [
      piece(box(1.1, 0.5, 2.5), DARK, [0, 0.95, 0]),
      piece(box(0.9, 0.45, 1), paint, [0, 1.35, 0.75], { turn: [0.15, 0, 0] }),
      piece(box(0.8, 0.25, 1.2), 0x3a3f4a, [0, 1.42, -0.5]),
      ...both((side) => [
        piece(box(0.75, 0.14, 1.25), paint, [side * 0.95, 1.6, 1.1], { turn: [0.12, 0, side * -0.12] }),
        piece(box(0.75, 0.14, 1.25), paint, [side * 0.95, 1.6, -1.1], { turn: [-0.12, 0, side * -0.12] }),
        piece(box(0.4, 0.1, 1.1), STEEL, [side * 0.8, 0.75, 0]),
        piece(cylinder(0.07, 0.07, 0.35), DARK, [side * 0.75, 2.05, 0.65], { turn: [0, 0, quarter] }),
        piece(cylinder(0.09, 0.09, 0.9), GOLD, [side * 0.75, 1.15, 1.2], { turn: [0, 0, side * 0.5] }),
      ]),
      piece(box(1.5, 0.1, 0.1), STEEL, [0, 2.02, 0.65]),
      piece(box(0.1, 0.6, 0.1), STEEL, [0, 1.75, 0.8], { turn: [-0.3, 0, 0] }),
      ...[-0.5, 0, 0.5].map((x) => piece(box(0.08, 0.08, 0.9), STEEL, [x, 1.75, -1.45])),
      piece(box(1.2, 0.08, 0.08), STEEL, [0, 1.75, -1.9]),
      piece(box(1.4, 0.25, 0.12), STEEL, [0, 0.95, 1.95]),
      piece(cylinder(0.03, 0.03, 2.2), LIGHT, [-0.7, 2.7, -1.8]),
      piece(box(0.05, 0.45, 0.7), GOLD, [-0.7, 3.5, -2.15]),
      ...driver(paint, hat, 1.75, -0.4),
    ],
    glow: [...headlights(0.35, 1.45, 1.35), ...tailLights(0.4, 1.35, -1.72)],
    wheels: { radius: 0.78, width: 0.65, x: 1.2, front: 1.15, back: -1.15 },
  }),
  boat: (paint, hat) => ({
    solid: [
      piece(box(2.1, 0.7, 3.2), paint, [0, 0.4, -0.6]),
      piece(cone(1.49, 2.4, 4), paint, [0, 0.4, 2.2], { turn: [quarter, 0, 0], stretch: [1, 1, 0.5] }),
      piece(box(2.25, 0.16, 3.25), LIGHT, [0, 0.62, -0.6]),
      piece(cone(1.35, 2.2, 4), LIGHT, [0, 0.72, 2.05], { turn: [quarter, 0, 0], stretch: [1, 1, 0.12] }),
      piece(box(0.35, 0.06, 1.9), paint, [0, 0.93, 1.75], { turn: [0.05, 0, 0] }),
      piece(box(1.6, 0.14, 2.3), 0xc98f4e, [0, 0.72, -0.7]),
      ...both((side) => [
        piece(box(0.16, 0.35, 3.1), paint, [side * 1, 0.85, -0.6]),
        piece(box(0.06, 0.55, 0.9), GLASS, [side * 0.72, 1.25, 0.3], { turn: [0, side * -0.25, 0] }),
      ]),
      piece(box(1.5, 0.6, 0.08), GLASS, [0, 1.25, 0.8], { turn: [-0.45, 0, 0] }),
      piece(box(0.9, 0.8, 0.25), LIGHT, [0, 1.05, -1.2]),
      piece(box(0.7, 0.8, 0.75), DARK, [0, 1.05, -2.35]),
      piece(box(0.74, 0.2, 0.8), paint, [0, 1.3, -2.35]),
      piece(box(0.25, 0.9, 0.3), STEEL, [0, 0.25, -2.45]),
      piece(cylinder(0.03, 0.03, 1.7), LIGHT, [0.85, 1.7, -2]),
      piece(box(0.05, 0.4, 0.7), RED, [0.85, 2.35, -2.35]),
      piece(ring(0.32, 0.1), 0xff8c2e, [-1.13, 0.95, -1], { turn: [0, quarter, 0] }),
      ...driver(paint, hat, 1.05, -0.65),
    ],
    glow: headlights(0.45, 0.72, 2.5),
  }),
  sled: (paint, hat) => ({
    solid: [
      piece(box(1.1, 0.5, 1.5), paint, [0, 0.95, 0.85], { turn: [0.12, 0, 0] }),
      piece(cone(0.78, 1.1, 4), paint, [0, 0.85, 1.95], { turn: [quarter, 0, 0], stretch: [1, 1, 0.5] }),
      piece(box(0.3, 0.06, 1.7), LIGHT, [0, 1.24, 0.95], { turn: [0.12, 0, 0] }),
      piece(box(0.9, 0.35, 1.9), DARK, [0, 1.05, -0.9]),
      piece(box(1, 0.5, 0.35), paint, [0, 1.15, -1.9]),
      piece(box(0.85, 0.5, 2.7), 0x343942, [0, 0.35, -0.7]),
      ...[-1.9, -1.4, -0.9, -0.4, 0.1].map((z) => piece(box(0.95, 0.12, 0.12), STEEL, [0, 0.12, z])),
      piece(box(1, 0.6, 0.08), GLASS, [0, 1.6, 0.75], { turn: [-0.55, 0, 0] }),
      piece(box(1.3, 0.09, 0.09), STEEL, [0, 1.75, 0.35]),
      ...both((side) => [
        piece(box(0.34, 0.1, 2), LIGHT, [side * 0.85, 0.08, 1.2]),
        piece(box(0.34, 0.1, 0.5), RED, [side * 0.85, 0.2, 2.35], { turn: [-0.55, 0, 0] }),
        piece(box(0.1, 0.8, 0.1), STEEL, [side * 0.72, 0.45, 1.15], { turn: [0, 0, side * 0.35] }),
        piece(box(0.35, 0.1, 1.9), STEEL, [side * 0.65, 0.55, -0.7]),
      ]),
      ...driver(paint, hat, 1.45, -0.55),
      // A scarf, blown back.
      piece(box(0.3, 0.12, 1), RED, [0.2, 2.02, -1.2], { turn: [-0.2, 0.2, 0] }),
    ],
    glow: [...headlights(0.3, 1.05, 1.75), ...tailLights(0.28, 1.25, -2.1)],
  }),
  ship: (paint, hat) => ({
    hover: 1,
    flameHeight: 1.1,
    solid: [
      piece(cone(0.95, 3, 8), paint, [0, 1.1, 1.5], { turn: [quarter, 0, 0], stretch: [1, 1, 0.75] }),
      piece(cylinder(0.95, 0.7, 2.2, 8), paint, [0, 1.1, -1.1], { turn: [quarter, 0, 0], stretch: [1, 1, 0.75] }),
      piece(cone(0.3, 0.9, 8), LIGHT, [0, 1.1, 2.6], alongZ),
      piece(box(1.1, 0.45, 0.08), GLASS, [0, 1.85, 0.45], { turn: [-0.6, 0, 0] }),
      ...both((side) => [
        piece(box(2.2, 0.14, 1.5), mix(paint, 0x000000, 0.2), [side * 1.5, 1, -1], { turn: [0, side * 0.4, side * 0.08] }),
        piece(box(0.14, 1.1, 1.2), LIGHT, [side * 2.55, 1.3, -1.55], { turn: [0.25, 0, side * -0.2] }),
        piece(cylinder(0.36, 0.46, 1.7, 8), STEEL, [side * 0.85, 1, -1.7], alongZ),
        piece(ring(0.42, 0.08, 10), DARK, [side * 0.85, 1, -2.5]),
      ]),
      piece(box(0.14, 1.1, 1.1), paint, [0, 2, -1.9], { turn: [-0.4, 0, 0] }),
      ...driver(paint, hat, 1.45, -0.4),
    ],
    glow: [
      ...both((side) => [
        piece(ball(0.34, 6), 0x7df9ff, [side * 0.85, 1, -2.5], { stretch: [1, 1, 0.5] }),
        piece(box(2, 0.05, 0.12), 0x7df9ff, [side * 1.6, 1.09, -0.35], { turn: [0, side * 0.4, side * 0.08] }),
        piece(ball(0.12, 5), RED, [side * 2.6, 1.95, -1.75]),
      ]),
    ],
  }),
  cupcake: (paint, hat) => ({
    solid: [
      piece(cylinder(1.55, 1.05, 1.5, 16), paint, [0, 1.05, -0.2]),
      ...Array.from({ length: 8 }, (_, i) => piece(box(0.16, 1.45, 0.16), LIGHT, [Math.sin((i * Math.PI) / 4) * 1.33, 1.05, Math.cos((i * Math.PI) / 4) * 1.33 - 0.2])),
      piece(ball(1.7), 0xfff1f8, [0, 1.85, -0.2], { stretch: [1, 0.45, 1] }),
      piece(ball(1.35), PINK, [0, 2.2, -0.2], { stretch: [1, 0.45, 1] }),
      ...[0, 1, 2, 3, 4, 5, 6].map((i) => piece(box(0.12, 0.12, 0.4), [0xff4d6d, GOLD, 0x4ab8ff][i % 3], [Math.sin(i * 0.9) * 1.25, 2.3, Math.cos(i * 0.9) * 1.25 - 0.2], { turn: [0, i * 1.7, 0] })),
      piece(ball(0.42), RED, [0, 2.1, 1.35]),
      piece(box(2, 0.25, 3.6), 0xb5703c, [0, 0.5, 0]),
      ...both((side) => [piece(cylinder(0.12, 0.12, 1.1), RED, [side * 0.75, 1.5, -1.75], { turn: [-0.5, 0, 0] }), piece(cylinder(0.13, 0.13, 0.35), LIGHT, [side * 0.75, 1.6, -1.8], { turn: [-0.5, 0, 0] })]),
      ...driver(paint, hat, 2.5, -0.35),
    ],
    glow: [...headlights(0.75, 0.75, 1.85), ...tailLights(0.75, 0.65, -1.85)],
    wheels: { radius: 0.62, width: 0.5, x: 1.35, front: 1.35, back: -1.4, tyre: 0xd9a05b, hub: 0x6b3a22, tread: 0x6b3a22 },
  }),
  truck: (paint, hat) => ({
    flameHeight: 1.6,
    solid: [
      piece(box(1.5, 0.35, 4.2), DARK, [0, 1.45, 0]),
      piece(box(2.2, 0.85, 4), paint, [0, 2, -0.1]),
      piece(box(2, 0.55, 1.3), paint, [0, 2.65, 1.1]),
      piece(box(0.5, 0.06, 1.35), LIGHT, [0, 2.95, 1.1]),
      piece(box(0.7, 0.45, 0.7), STEEL, [0, 3.1, 1]),
      piece(box(1.9, 0.55, 0.08), GLASS, [0, 3.1, 0.35], { turn: [-0.4, 0, 0] }),
      piece(box(1.9, 0.5, 1.5), 0x3a3f4a, [0, 2.45, -1.35]),
      piece(box(2.3, 0.3, 0.25), STEEL, [0, 1.75, 2]),
      piece(box(2.3, 0.3, 0.25), STEEL, [0, 1.75, -2.2]),
      ...both((side) => [
        piece(cylinder(0.1, 0.1, 1.7), STEEL, [side * 0.95, 3.3, -0.85]),
        piece(cylinder(0.14, 0.14, 1.9), STEEL, [side * 1.2, 3.1, -1.5]),
        piece(box(0.06, 0.5, 1.6), GOLD, [side * 1.13, 2, -0.2]),
        piece(cylinder(0.12, 0.12, 1.4), GOLD, [side * 0.95, 1.15, 1.4], { turn: [0, 0, side * 0.7] }),
        piece(cylinder(0.12, 0.12, 1.4), GOLD, [side * 0.95, 1.15, -1.5], { turn: [0, 0, side * 0.7] }),
      ]),
      piece(box(2, 0.14, 0.14), STEEL, [0, 4.15, -0.85]),
      ...driver(paint, hat, 2.55, -0.35),
    ],
    glow: [...headlights(0.75, 2.1, 1.95), ...tailLights(0.8, 2.1, -2.12), ...[-0.6, 0, 0.6].map((x) => piece(ball(0.17, 5), HEADLIGHT, [x, 4.3, -0.75]))],
    wheels: { radius: 1.15, width: 0.95, x: 1.55, front: 1.45, back: -1.55 },
  }),
  sub: (paint, hat) => ({
    hover: 1.1,
    flameHeight: 1,
    solid: [
      piece(ball(1.25), paint, [0, 1, 0], { stretch: [1, 0.95, 2] }),
      piece(ball(1.2), mix(paint, 0xffffff, 0.55), [0, 0.78, 0.1], { stretch: [1, 0.9, 1.95] }),
      piece(ring(1.2, 0.12, 16), GOLD, [0, 1, 0.9]),
      piece(ring(1.2, 0.12, 16), GOLD, [0, 1, -0.9]),
      piece(cylinder(0.8, 0.95, 0.7, 12), paint, [0, 2.1, -0.3]),
      piece(ring(0.82, 0.1, 12), GOLD, [0, 2.45, -0.3], alongZ),
      piece(cylinder(0.08, 0.08, 1.6), STEEL, [0.75, 2.9, 0.3]),
      piece(cylinder(0.12, 0.12, 0.5), STEEL, [0.75, 3.7, 0.45], alongZ),
      ...both((side) => [
        ...[-0.75, 0, 0.75].map((z) => piece(cylinder(0.32, 0.32, 0.12, 10), GOLD, [side * 1.2, 1.15, z], { turn: [0, 0, quarter] })),
        piece(box(1.1, 0.12, 0.8), mix(paint, 0x000000, 0.2), [side * 1.35, 0.8, -1.5], { turn: [0, side * 0.3, 0] }),
      ]),
      piece(box(0.12, 1.4, 0.8), mix(paint, 0x000000, 0.2), [0, 1.5, -2.1], { turn: [-0.3, 0, 0] }),
      piece(cylinder(0.3, 0.15, 0.6), STEEL, [0, 1, -2.6], alongZ),
      ...driver(paint, hat, 2.2, -0.3),
    ],
    glow: [...headlights(0.5, 1.1, 2.3), ...both((side) => [-0.75, 0, 0.75].map((z) => piece(cylinder(0.22, 0.22, 0.12, 10), 0xfff3b0, [side * 1.24, 1.15, z], { turn: [0, 0, quarter] })))],
    propeller: { at: [0, 1, -2.95], radius: 1, color: GOLD },
  }),
  broom: (paint, hat) => ({
    hover: 1.4,
    flameHeight: 0.9,
    solid: [
      piece(cylinder(0.13, 0.16, 4.6, 6), 0x9c6a38, [0, 0.9, 0.7], { turn: [quarter + 0.06, 0, 0] }),
      // The bristles spread into a flat fan, which looks like a broom from behind too.
      ...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) =>
        piece(cone(0.2, 2.1 - Math.abs(i % 2) * 0.35, 5), [0xf0c563, 0xd9a441][Math.abs(i % 2)], [i * 0.26, 0.95, -2.3 + Math.abs(i) * 0.07], { turn: [quarter, 0, i * 0.13], stretch: [1.1, 1, 1.5] }),
      ),
      piece(box(1.1, 0.42, 0.3), paint, [0, 0.95, -1.5]),
      piece(box(1.5, 0.36, 0.16), 0x7a3f1e, [0, 0.95, -1.85]),
      piece(box(0.8, 0.2, 1.2), paint, [0, 1.1, -0.3]),
      // The wind blows a cape back.
      piece(box(1.2, 0.08, 1.5), paint, [0, 1.6, -1.35], { turn: [-0.35, 0, 0] }),
      ...both((side) => [piece(box(0.28, 0.9, 0.35), mix(paint, 0x000000, 0.45), [side * 0.45, 0.75, 0.15], { turn: [0.5, 0, 0] }), piece(box(0.3, 0.25, 0.6), DARK, [side * 0.45, 0.35, 0.05])]),
      piece(cylinder(0.03, 0.03, 0.6), DARK, [0, 0.6, 2.7]),
      ...driver(paint, hat, 1.25, -0.3),
    ],
    glow: [piece(ball(0.36, 6), 0xffb84d, [0, 0.2, 2.7]), ...tailLights(0.3, 1.05, -1.5)],
  }),
  plane: (paint, hat) => ({
    hover: 1.1,
    flameHeight: 1.1,
    solid: [
      piece(cylinder(0.85, 0.45, 4, 10), paint, [0, 1.1, -0.4], alongZ),
      piece(cylinder(0.95, 0.95, 0.7, 10), mix(paint, 0x000000, 0.25), [0, 1.1, 1.8], alongZ),
      piece(ball(0.35, 6), GOLD, [0, 1.1, 2.5]),
      piece(box(6.4, 0.16, 1.3), paint, [0, 0.75, 0.6]),
      piece(box(6, 0.16, 1.2), mix(paint, 0xffffff, 0.45), [0, 3.3, 0.8]),
      ...both((side) => [
        ...[0.3, 1.1].map((z) => piece(cylinder(0.05, 0.05, 2.5, 4), LIGHT, [side * 2.3, 2, z])),
        piece(cylinder(0.05, 0.05, 1.7, 4), LIGHT, [side * 0.6, 2.5, 0.9]),
        piece(cylinder(0.42, 0.42, 0.06, 10), LIGHT, [side * 2.4, 3.4, 0.8]),
        piece(box(1.3, 0.1, 0.8), paint, [side * 0.8, 1.2, -2.2]),
        piece(cylinder(0.3, 0.3, 0.2, 9), DARK, [side * 0.75, -0.15, 0.9], { turn: [0, 0, quarter] }),
        piece(cylinder(0.05, 0.05, 0.7, 4), STEEL, [side * 0.6, 0.3, 0.9], { turn: [0, 0, side * 0.4] }),
      ]),
      piece(box(0.12, 1.2, 0.9), mix(paint, 0xffffff, 0.45), [0, 1.8, -2.2], { turn: [-0.25, 0, 0] }),
      piece(box(0.9, 0.35, 0.08), GLASS, [0, 1.95, 0.35], { turn: [-0.5, 0, 0] }),
      ...driver(paint, hat, 1.55, -0.45),
    ],
    glow: [piece(ball(0.15, 5), RED, [3.2, 0.8, 0.6]), piece(ball(0.15, 5), 0x4dff7a, [-3.2, 0.8, 0.6])],
    propeller: { at: [0, 1.1, 2.6], radius: 1.5, color: WOOD },
  }),
};

// Makes a material dissolve as it comes near a camera, in metres, so that racers do not hide what is ahead of it.
const GONE = 5;
const WHOLE = 8.5;
function dissolving(material) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      `float speckle = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      if (smoothstep(${GONE.toFixed(1)}, ${WHOLE.toFixed(1)}, 1.0 / gl_FragCoord.w) <= speckle) discard;`,
    );
  };
  return material;
}
const BODYWORK = dissolving(SOLID.clone());
const LIGHTS = dissolving(GLOWING.clone());
const translucent = (color, opacity, more) => dissolving(new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, ...more }));

function wheel({ radius, width, tyre = DARK, hub = 0xd5dbe3, tread = 0x4a505c }) {
  const flat = { turn: [0, 0, quarter] };
  return fuse([
    piece(cylinder(radius, radius, width, 12), tyre, [0, 0, 0], flat),
    piece(cylinder(radius * 0.6, radius * 0.6, width * 1.06, 6), hub, [0, 0, 0], flat),
    piece(box(width * 1.12, radius * 1.9, 0.14), tread),
    piece(box(width * 1.12, 0.14, radius * 1.9), tread),
  ]);
}

function addWheels(body, wheels) {
  const { radius, x, front, back } = wheels;
  const geometry = wheel(wheels);
  return [front, back].flatMap((z) =>
    [-x, x].map((side) => {
      const mesh = new THREE.Mesh(geometry, BODYWORK);
      mesh.rotation.order = 'YXZ';
      mesh.position.set(side, radius, z);
      body.add(mesh);
      return { mesh, radius, steers: z === front };
    }),
  );
}

function addPropeller(body, { at, radius, color }) {
  const blade = (turn) => piece(box(0.32, radius * 2, 0.08), color, [0, 0, 0], { turn: [0, 0, turn] });
  const propeller = addMesh(body, fuse([blade(0), blade(quarter)]), BODYWORK);
  propeller.position.set(...at);
  return Object.assign(propeller, { name: 'propeller' });
}

function addMesh(parent, geometry, material, y = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = y;
  parent.add(mesh);
  return mesh;
}

const SMALLEST_SHIELD = new THREE.Vector3(3, 3, 3);

// Puts a bubble round everything in `model`.
function addShield(body, model) {
  const bounds = new THREE.Box3().setFromObject(model);
  const middle = bounds.getCenter(new THREE.Vector3());
  const half = bounds.max.clone().sub(middle);
  let reach = 0;
  model.traverse((part) => {
    if (!part.isMesh) return;
    const { position } = part.geometry.attributes;
    const corner = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) reach = Math.max(reach, part.localToWorld(corner.fromBufferAttribute(position, i)).sub(middle).divide(half).length());
  });
  const bubble = new THREE.Group();
  bubble.position.copy(middle);
  // The bubble has flat faces, which lie a little inside its corners.
  bubble.scale.copy(half.multiplyScalar(reach * 1.06).max(SMALLEST_SHIELD));
  body.add(bubble);
  const shield = addMesh(bubble, new THREE.IcosahedronGeometry(1, 2), translucent(0x66e0ff, 0.22));
  addMesh(shield, new THREE.IcosahedronGeometry(1.007, 1), translucent(0xc8f6ff, 0.5, { wireframe: true }));
  return shield;
}

// Returns a vehicle group and the parts the view animates.
export function createVehicle(type, color, hat) {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const body = new THREE.Group();
  group.add(body);
  const model = new THREE.Group();
  body.add(model);

  const { solid, glow, wheels, propeller, hover = 0, flameHeight = 0.8 } = BUILDERS[type](color, hat % HATS.length);
  model.position.y = hover;
  addMesh(model, fuse(solid), BODYWORK);
  addMesh(model, fuse(glow), LIGHTS);

  const animated = { wheels: wheels ? addWheels(model, wheels) : [], propeller: propeller ? addPropeller(model, propeller) : null, shield: addShield(body, model) };

  const flameTurn = { turn: [-quarter, 0, 0] };
  const flame = addMesh(
    model,
    fuse([piece(cone(0.5, 2.6, 8), 0xff7a1a, [0, 0, -1.3], flameTurn), piece(cone(0.3, 3, 8), 0xffe14d, [0, 0, -1.35], flameTurn)]),
    LIGHTS,
    flameHeight,
  );
  flame.position.z = -2;

  const dizzy = addMesh(
    group,
    fuse([0, 1, 2, 3, 4].map((i) => piece(new THREE.OctahedronGeometry(0.28), GOLD, [Math.sin(i * fifth) * 1.3, 0, Math.cos(i * fifth) * 1.3]))),
    LIGHTS,
    4,
  );

  const shadow = addMesh(group, new THREE.PlaneGeometry(4.4, 6.4).rotateX(-Math.PI / 2), translucent(0x000000, 0.5, { map: softSpot() }));

  // Only the overview camera sees layer 1.
  const marker = addMesh(group, new THREE.SphereGeometry(9, 12, 8), new THREE.MeshBasicMaterial({ color }), 14);
  marker.layers.set(1);

  return { group, body, model, flame, dizzy, shadow, ...animated };
}
