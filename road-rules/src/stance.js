import * as THREE from 'three';
import { CAMERAS, project } from './cameras.js';

// Every road is seen from its own angle, but a vehicle always looks as if its road was this steep.
export const SLOPE = 0.5;
// A vehicle is nearly flat, so that the lens does not change its shape. What is nearer still hides what is behind it.
const DEPTH = 0.01;

export const lean = () => new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, -SLOPE, 0, 0, 0, DEPTH, 0, 0, 0, 0, 1);

// Moves a vehicle to a place on the plan. `drop` is how far it is below the plan.
export function standAt(camera, x, y, drop = 0) {
  const { x0, size } = CAMERAS[camera];
  return new THREE.Matrix4().makeTranslation(x - x0, -drop, y).multiply(new THREE.Matrix4().makeScale(size, size, size)).multiply(lean());
}

// Returns where a part of a vehicle is on the picture. The part is `dx` to the right of its middle, `dy` toward the viewer, and `dz` up.
export function partAt(camera, { x, y }, [dx, dy, dz]) {
  const foot = project(camera, x, y);
  const scale = foot.scale * CAMERAS[camera].size;
  return { x: foot.x + dx * scale, y: foot.y + (dy * SLOPE - dz) * scale, scale };
}
