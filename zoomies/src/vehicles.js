import * as THREE from 'three';
import { GLOWING, SOLID, ball, box, cone, cylinder, fuse, piece, ring, softSpot } from './shapes.js';

const DARK = 0x22252b;
const STEEL = 0x8b95a3;
const LIGHT = 0xf4f4f4;
const GLASS = 0x8fd8ff;
const GOLD = 0xffd23d;
const PINK = 0xff9ecb;
const RED = 0xff3b30;
const HEADLIGHT = 0xfff3b0;

const mix = (color, other, amount) => new THREE.Color(color).lerp(new THREE.Color(other), amount).getHex();
const FIFTH = (2 * Math.PI) / 5;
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
    ...[0, 1, 2, 3, 4].map((i) => piece(cone(0.1, 0.3, 4), GOLD, [Math.sin(i * FIFTH) * 0.3, 0.72, Math.cos(i * FIFTH) * 0.3])),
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
const BUILDERS = {
  car: (paint, hat) => ({
    solid: [
      piece(box(1.5, 0.4, 3.4), paint, [0, 0.55, -0.2]),
      piece(cylinder(0.35, 0.75, 1.5, 4), paint, [0, 0.5, 1.95], { turn: [Math.PI / 2, 0, 0], stretch: [1, 1, 0.55] }),
      ...both((side) => [
        piece(box(0.55, 0.5, 1.7), mix(paint, 0x000000, 0.2), [side * 0.95, 0.55, -0.35]),
        piece(box(0.3, 0.3, 0.1), DARK, [side * 0.95, 0.6, 0.52]),
        piece(box(0.12, 0.75, 0.85), mix(paint, 0x000000, 0.2), [side * 1.15, 1.35, -2.05]),
        piece(box(0.12, 0.6, 0.2), DARK, [side * 0.45, 1, -2]),
        piece(cylinder(0.13, 0.16, 0.6), STEEL, [side * 0.38, 0.62, -2.05], { turn: [Math.PI / 2, 0, 0] }),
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
        piece(cylinder(0.07, 0.07, 0.35), DARK, [side * 0.75, 2.05, 0.65], { turn: [0, 0, Math.PI / 2] }),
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
      piece(cone(1.49, 2.4, 4), paint, [0, 0.4, 2.2], { turn: [Math.PI / 2, 0, 0], stretch: [1, 1, 0.5] }),
      piece(box(2.25, 0.16, 3.25), LIGHT, [0, 0.62, -0.6]),
      piece(cone(1.35, 2.2, 4), LIGHT, [0, 0.72, 2.05], { turn: [Math.PI / 2, 0, 0], stretch: [1, 1, 0.12] }),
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
      piece(ring(0.32, 0.1), 0xff8c2e, [-1.13, 0.95, -1], { turn: [0, Math.PI / 2, 0] }),
      ...driver(paint, hat, 1.05, -0.65),
    ],
    glow: headlights(0.45, 0.72, 2.5),
  }),
  sled: (paint, hat) => ({
    solid: [
      piece(box(1.1, 0.5, 1.5), paint, [0, 0.95, 0.85], { turn: [0.12, 0, 0] }),
      piece(cone(0.78, 1.1, 4), paint, [0, 0.85, 1.95], { turn: [Math.PI / 2, 0, 0], stretch: [1, 1, 0.5] }),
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
    solid: [
      piece(cone(0.95, 3, 8), paint, [0, 1.1, 1.5], { turn: [Math.PI / 2, 0, 0], stretch: [1, 1, 0.75] }),
      piece(cylinder(0.95, 0.7, 2.2, 8), paint, [0, 1.1, -1.1], { turn: [Math.PI / 2, 0, 0], stretch: [1, 1, 0.75] }),
      piece(cone(0.3, 0.9, 8), LIGHT, [0, 1.1, 2.6], { turn: [Math.PI / 2, 0, 0] }),
      piece(box(1.1, 0.45, 0.08), GLASS, [0, 1.85, 0.45], { turn: [-0.6, 0, 0] }),
      ...both((side) => [
        piece(box(2.2, 0.14, 1.5), mix(paint, 0x000000, 0.2), [side * 1.5, 1, -1], { turn: [0, side * 0.4, side * 0.08] }),
        piece(box(0.14, 1.1, 1.2), LIGHT, [side * 2.55, 1.3, -1.55], { turn: [0.25, 0, side * -0.2] }),
        piece(cylinder(0.36, 0.46, 1.7, 8), STEEL, [side * 0.85, 1, -1.7], { turn: [Math.PI / 2, 0, 0] }),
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
};

const HOVER = { ship: 1 };

function wheel(radius, width) {
  const flat = { turn: [0, 0, Math.PI / 2] };
  return fuse([
    piece(cylinder(radius, radius, width, 12), DARK, [0, 0, 0], flat),
    piece(cylinder(radius * 0.6, radius * 0.6, width * 1.06, 6), 0xd5dbe3, [0, 0, 0], flat),
    piece(box(width * 1.12, radius * 1.9, 0.14), 0x4a505c),
    piece(box(width * 1.12, 0.14, radius * 1.9), 0x4a505c),
  ]);
}

function addWheels(body, { radius, width, x, front, back }) {
  const geometry = wheel(radius, width);
  return [front, back].flatMap((z) =>
    [-x, x].map((side) => {
      const mesh = new THREE.Mesh(geometry, SOLID);
      mesh.rotation.order = 'YXZ';
      mesh.position.set(side, radius, z);
      body.add(mesh);
      return { mesh, radius, steers: z === front };
    }),
  );
}

const translucent = (color, opacity, more) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, ...more });

function addMesh(parent, geometry, material, y = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = y;
  parent.add(mesh);
  return mesh;
}

// Returns a vehicle group and the parts the view animates.
export function createVehicle(type, color, hat) {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const body = new THREE.Group();
  group.add(body);
  const model = new THREE.Group();
  model.position.y = HOVER[type] ?? 0;
  body.add(model);

  const { solid, glow, wheels } = BUILDERS[type](color, hat % HATS.length);
  addMesh(model, fuse(solid), SOLID);
  addMesh(model, fuse(glow), GLOWING);

  const flameTurn = { turn: [-Math.PI / 2, 0, 0] };
  const flame = addMesh(
    model,
    fuse([piece(cone(0.5, 2.6, 8), 0xff7a1a, [0, 0, -1.3], flameTurn), piece(cone(0.3, 3, 8), 0xffe14d, [0, 0, -1.35], flameTurn)]),
    GLOWING,
    type === 'ship' ? 1.1 : 0.8,
  );
  flame.position.z = -2;

  const shield = addMesh(body, new THREE.IcosahedronGeometry(3, 2), translucent(0x66e0ff, 0.22), 1.3);
  addMesh(shield, new THREE.IcosahedronGeometry(3.02, 1), translucent(0xc8f6ff, 0.5, { wireframe: true }));

  const dizzy = addMesh(
    group,
    fuse([0, 1, 2, 3, 4].map((i) => piece(new THREE.OctahedronGeometry(0.28), GOLD, [Math.sin(i * FIFTH) * 1.3, 0, Math.cos(i * FIFTH) * 1.3]))),
    GLOWING,
    4,
  );

  const shadow = addMesh(group, new THREE.PlaneGeometry(4.4, 6.4).rotateX(-Math.PI / 2), translucent(0x000000, 0.5, { map: softSpot() }));

  // Only the overview camera sees layer 1.
  const marker = addMesh(group, new THREE.SphereGeometry(9, 12, 8), new THREE.MeshBasicMaterial({ color }), 14);
  marker.layers.set(1);

  return { group, body, flame, shield, dizzy, shadow, wheels: wheels ? addWheels(model, wheels) : [] };
}
