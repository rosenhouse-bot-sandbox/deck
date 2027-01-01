import * as THREE from 'three';
import { CAMERAS, groundAt, project, slopeAt } from './cameras.js';

// Every road is seen from its own angle, but a vehicle always looks as if its road was this steep.
export const SLOPE = 0.5;
// A vehicle is nearly flat, so that the lens does not change its shape. What is nearer still hides what is behind it.
const DEPTH = 0.01;

export const lean = () => new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, -SLOPE, 0, 0, 0, DEPTH, 0, 0, 0, 0, 1);

// Moves something to a place on the plan. `drop` is how far it is below the plan. People stand upright on a slope, and vehicles do not.
export function standAt(camera, x, y, { drop = 0, isUpright = false } = {}) {
  const { x0, size } = CAMERAS[camera];
  return new THREE.Matrix4()
    .makeTranslation(x - x0, groundAt(camera, x) - drop, y)
    .multiply(new THREE.Matrix4().makeRotationZ(isUpright ? 0 : Math.atan(slopeAt(camera, x))))
    .multiply(new THREE.Matrix4().makeScale(size, size, size))
    .multiply(lean());
}

// Returns where a part of a vehicle is on the picture. The part is `dx` to the right of its middle, `dy` toward the viewer, and `dz` up.
export function partAt(camera, { x, y }, [dx, dy, dz]) {
  const foot = project(camera, x, y);
  const scale = foot.scale * CAMERAS[camera].size;
  const down = dy * SLOPE - dz;
  const angle = Math.atan(slopeAt(camera, x));
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return { x: foot.x + (dx * cos + down * sin) * scale, y: foot.y + (down * cos - dx * sin) * scale, scale };
}
