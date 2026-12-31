import * as THREE from 'three';
import { expect, test } from 'vitest';
import { createVehicle } from '../src/vehicles.js';

// Returns how many parts of a vehicle can be seen in this state.
function partsOf(details, lit) {
  const { body, shadow, place } = createVehicle(details, {});
  place(new THREE.Matrix4(), 0, { lit });
  let count = 0;
  body.traverseVisible(({ isMesh }) => (count += Number(Boolean(isMesh))));
  return { count, shadow: shadow.visible };
}

test('a car has chains only when it should', () => {
  const car = { model: 'car', color: 'red' };
  expect(partsOf(car, ['chains']).count - partsOf(car, []).count).toBe(2);
});

test('the driver is seen only outside of the car', () => {
  const driver = { model: 'driver' };
  expect(partsOf(driver, [])).toEqual({ count: 0, shadow: false });
  expect(partsOf(driver, ['outside']).count).toBeGreaterThan(5);
  expect(partsOf(driver, ['outside']).shadow).toBe(true);
});

test('the front wheels of a car turn to the right, and the others do not', () => {
  const { body, place } = createVehicle({ model: 'car', color: 'red' }, {});
  const axles = () => body.children[0].children.filter(({ isMesh, children }) => !isMesh && children.length === 3).map(({ position, rotation }) => [position.z < 0, Math.round((-rotation.y * 180) / Math.PI) || 0]);
  place(new THREE.Matrix4(), 0, { steer: 30 });
  expect(axles().toSorted()).toEqual([[false, 0], [false, 0], [true, 30], [true, 30]]);
});

test('only people stand upright on a slope', () => {
  const isPerson = (model) => createVehicle({ model, color: 'red' }, {}).isPerson;
  expect(['car', 'driver'].map(isPerson)).toEqual([false, true]);
});
