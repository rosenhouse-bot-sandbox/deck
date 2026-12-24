import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cylinder = (top, bottom, height, sides = 7) => new THREE.CylinderGeometry(top, bottom, height, sides);
export const cone = (radius, height, sides = 7) => new THREE.ConeGeometry(radius, height, sides);
export const blob = (radius) => new THREE.IcosahedronGeometry(radius, 0);
export const ball = (radius, detail = 8) => new THREE.SphereGeometry(radius, detail + 2, detail);
export const ring = (radius, tube, sides = 14, turn = Math.PI * 2) => new THREE.TorusGeometry(radius, tube, 6, sides, turn);

export const quarter = Math.PI / 2;
export const FIFTH = (2 * Math.PI) / 5;
// Stands a cylinder's axis along z.
export const upright = { turn: [quarter, 0, 0] };

export const WOOD = 0x7a4f2a;
export const WHITE = 0xffffff;

// One coloured piece of a model. `turn` is in radians about x, y and z.
export const piece = (geometry, color, at = [0, 0, 0], { turn = [0, 0, 0], stretch = [1, 1, 1] } = {}) => ({ geometry, color, at, turn, stretch });

// Places `count` pieces along half an ellipse in the xy-plane, from x = `reach` over the top to -`reach`.
// `make({ x, y, lean, i })` returns pieces. A `lean` about z points y along the curve.
export const arc = (count, reach, height, make) =>
  Array.from({ length: count }, (_, i) => {
    const a = ((i + 0.5) / count) * Math.PI;
    return make({ x: Math.cos(a) * reach, y: Math.sin(a) * height, lean: Math.atan2(Math.sin(a) * reach, Math.cos(a) * height), i });
  }).flat();

// Merges pieces into one geometry with a colour at each corner, so a whole model takes one draw call.
export function fuse(pieces) {
  const color = new THREE.Color();
  const matrix = new THREE.Matrix4();
  const parts = pieces.map((p) => {
    const part = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone();
    const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(...p.turn));
    part.applyMatrix4(matrix.compose(new THREE.Vector3(...p.at), turn, new THREE.Vector3(...p.stretch)));
    part.deleteAttribute('uv');
    color.setHex(p.color);
    const { count } = part.attributes.position;
    part.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: count }, () => color.toArray()).flat(), 3));
    return part;
  });
  return mergeGeometries(parts);
}

// Everything fused can share these, so a race must not dispose them.
const shared = { userData: { shared: true } };
export const SOLID = Object.assign(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), shared);
export const GLOWING = Object.assign(new THREE.MeshBasicMaterial({ vertexColors: true }), shared);

let spot;
// A soft round spot, white in the middle and clear at the edge.
export function softSpot() {
  if (spot) return spot;
  const canvas = new OffscreenCanvas(64, 64);
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, '#ffff');
  gradient.addColorStop(0.4, '#fff9');
  gradient.addColorStop(1, '#fff0');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return (spot = new THREE.CanvasTexture(canvas));
}
