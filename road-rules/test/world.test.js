import * as THREE from 'three';
import { expect, test } from 'vitest';
import { poseAt } from '../src/motion.js';
import { sceneOf } from '../src/scenes/index.js';
import { statesAt } from '../src/states.js';
import { createWorld } from '../src/world.js';

// Shows a scene at its end, and returns its things, and what is under them.
function endOf(id) {
  const scene = sceneOf(id);
  const option = scene.options.find(({ right }) => right);
  const world = createWorld(scene, {}, null);
  const each = (find) => Object.fromEntries(Object.keys(scene.actors).map((name) => [name, find(name)]));
  world.show(
    { x: 0, y: 0, width: 100, height: 100 },
    { poses: each((name) => poseAt(scene.actors[name].at, option.moves[name], option.end)), lit: each((name) => statesAt(option.states?.[name], option.end, 0)), clock: 0 },
  );
  const { children } = world.root;
  const names = Object.keys(scene.actors);
  const shadows = children.find(({ children }) => children.length === names.length && children.every(({ isMesh }) => isMesh)).children;
  const bodies = children.filter(({ matrixAutoUpdate }) => !matrixAutoUpdate);
  return Object.fromEntries(names.map((name, i) => [name, { body: bodies[i], shadow: shadows[i] }]));
}
// How far a body or a shadow rises for each unit to the right.
const rise = ({ matrix }) => {
  const [from, to] = [0, 100].map((x) => new THREE.Vector3(x, 0, 0).applyMatrix4(matrix));
  return (to.y - from.y) / (to.x - from.x);
};

test('vehicles and all shadows lie on the hill, and people stand upright', () => {
  const { red, driver } = endOf('hill');
  expect(rise(red.body)).toBeCloseTo(0.2);
  expect(rise(red.shadow)).toBeCloseTo(0.2);
  expect(rise(driver.body)).toBeCloseTo(0);
  expect(rise(driver.shadow)).toBeCloseTo(0.2);
});

test('the front wheels of the parked cars point away from the curb', () => {
  const { red, yellow } = endOf('hill');
  for (const { body } of [red, yellow]) {
    const turned = body.children[0].children.filter(({ isMesh, rotation }) => !isMesh && rotation.y).map(({ rotation }) => Math.round((-rotation.y * 180) / Math.PI));
    expect(turned).toEqual([-38, -38]);
  }
});
