import * as THREE from 'three';
import { expect, test } from 'vitest';
import { createVehicle } from '../src/vehicles.js';
import { SIZES } from './sizes.js';

// The other tests count on the post of a gate, and not on its arm.
const { deer, gate, ...models } = SIZES;

test.each(Object.entries(models))('the %s has the size that the other tests count on', (model, [halfLength, halfWidth]) => {
  const { body } = createVehicle({ model, color: 'red' }, {});
  const size = new THREE.Box3().setFromObject(body.children[0]).getSize(new THREE.Vector3());
  expect(Math.abs(size.z / 2 - halfLength)).toBeLessThan(4);
  expect(Math.abs(size.x / 2 - halfWidth)).toBeLessThan(7);
});
