import * as THREE from 'three';
import { GLOWING, SOLID, ball, blob, box, cylinder, fuse, piece } from './shapes.js';

// Shows a changing number of copies of a model. Call the result with a list of
// { x, y, z, turn, tilt, scale, color }, one for each copy to show.
export function copies(parent, parts, limit) {
  const meshes = parts.map(({ geometry, material }) => {
    const mesh = new THREE.InstancedMesh(geometry, material, limit);
    mesh.frustumCulled = false;
    parent.add(mesh);
    return mesh;
  });
  const matrix = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const at = new THREE.Vector3();
  const size = new THREE.Vector3();
  const tint = new THREE.Color();
  return (list) => {
    const count = Math.min(limit, list.length);
    for (const mesh of meshes) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    }
    for (let i = 0; i < count; i++) {
      const { x, y, z, turn: heading = 0, tilt = 0, scale = 1, color } = list[i];
      matrix.compose(at.set(x, y, z), turn.setFromEuler(euler.set(tilt, heading, 0)), size.setScalar(scale));
      for (const mesh of meshes) {
        mesh.setMatrixAt(i, matrix);
        if (color) {
          mesh.setColorAt(i, tint.setHSL(...color));
          mesh.instanceColor.needsUpdate = true;
        }
      }
    }
  };
}

export const fused = ({ solid, glow }) => [
  ...(solid ? [{ geometry: fuse(solid), material: SOLID }] : []),
  ...(glow ? [{ geometry: fuse(glow), material: GLOWING }] : []),
];

// Every race shares one, so its texture loads once.
let mystery;
export function mysteryBox() {
  if (mystery) return mystery;
  const canvas = new OffscreenCanvas(128, 128);
  const context = canvas.getContext('2d');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, 128, 128);
  context.fillStyle = '#c8c8c8';
  context.fillRect(12, 12, 104, 104);
  context.fillStyle = '#2b1f4a';
  context.font = '900 104px "Arial Rounded MT Bold", system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('?', 64, 70);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const material = Object.assign(new THREE.MeshBasicMaterial({ map }), { userData: { shared: true } });
  return (mystery = [{ geometry: box(2.3, 2.3, 2.3), material }]);
}

const quarter = Math.PI / 2;
const facing = { turn: [quarter, 0, 0] };

export const COIN = {
  solid: [
    piece(cylinder(0.85, 0.85, 0.2, 14), 0xffb800, [0, 0, 0], facing),
    piece(cylinder(0.62, 0.62, 0.26, 14), 0xffe14d, [0, 0, 0], facing),
    piece(box(0.18, 0.7, 0.32), 0xffb800),
  ],
};

export const GOO = {
  solid: [
    piece(ball(2.2), 0x6fd02f, [0, 0, 0], { stretch: [1.1, 0.16, 1] }),
    piece(ball(1.2), 0x7be03a, [1.5, 0, 1], { stretch: [1, 0.2, 1] }),
    piece(ball(1), 0x7be03a, [-1.6, 0, -0.9], { stretch: [1, 0.2, 1] }),
    piece(ball(0.5, 6), 0xb6f06a, [0.4, 0.35, -0.3]),
    piece(ball(0.32, 5), 0xb6f06a, [-0.9, 0.25, 0.6]),
    piece(ball(0.25, 5), 0xd6ff9a, [1.3, 0.25, 0.7]),
  ],
};

export const BALL = {
  solid: [
    piece(ball(1.3, 10), 0xff4fa3),
    piece(cylinder(1.33, 1.33, 0.4, 14), 0xffffff),
    piece(cylinder(1.33, 1.33, 0.4, 14), 0xffe14d, [0, 0, 0], { turn: [0, 0, quarter] }),
  ],
};

export const BEE = {
  solid: [
    piece(ball(0.5, 7), 0xffc400, [0, 0, 0], { stretch: [0.9, 0.85, 1.3] }),
    ...[-0.25, 0.2].map((z) => piece(cylinder(0.46, 0.46, 0.18, 9), 0x2b2118, [0, 0, z], facing)),
    piece(ball(0.3, 6), 0x2b2118, [0, 0.05, 0.65]),
    piece(blob(0.12), 0x2b2118, [0, 0, -0.75]),
    ...[-1, 1].map((side) => piece(ball(0.35, 5), 0xe8fbff, [side * 0.45, 0.45, 0], { turn: [0, 0, side * 0.5], stretch: [1.2, 0.15, 0.7] })),
  ],
};
