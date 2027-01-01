import * as THREE from 'three';
import { expect, test } from 'vitest';
import { CAMERAS, groundAt, project, slopeAt } from '../src/cameras.js';
import { SCENES } from '../src/scenes/index.js';
import { partAt, standAt } from '../src/stance.js';

const PARTS = [[-23, -44, 0], [23, 44, 0], [0, 0, 45], [21, 17, 41], [0, -44, 20]];
const PLACES = Object.keys(CAMERAS).flatMap((camera) => [[590, 600], [623, 440], [100, 100], [1100, -200]].map((place) => [camera, ...place]));

test.each(PLACES)('a vehicle has the same shape everywhere: %s, %i, %i', (camera, x, y) => {
  const matrix = standAt(camera, x, y);
  const foot = project(camera, x, y);
  for (const [dx, dy, dz] of PARTS) {
    const point = new THREE.Vector3(dx, dz, dy).applyMatrix4(matrix);
    const across = CAMERAS[camera].x0 + point.x;
    const place = project(camera, across, point.z, point.y - groundAt(camera, across));
    const size = foot.scale * CAMERAS[camera].size;
    // On a slope, the vehicle turns with the road.
    const angle = Math.atan(slopeAt(camera, x));
    const [right, down] = [(place.x - foot.x) / size, (place.y - foot.y) / size];
    expect(right * Math.cos(angle) - down * Math.sin(angle)).toBeCloseTo(dx, 0);
    expect(right * Math.sin(angle) + down * Math.cos(angle)).toBeCloseTo(dy / 2 - dz, 0);
    const part = partAt(camera, { x, y }, [dx, dy, dz]);
    expect(Math.hypot(place.x - part.x, place.y - part.y)).toBeLessThan(1);
  }
});

test('the red car is about as large in every scene', () => {
  const sizes = SCENES.map(({ camera, actors }) => partAt(camera, { x: actors.red.at[0], y: actors.red.at[1] }, [0, 0, 0]).scale);
  expect(Math.max(...sizes) / Math.min(...sizes)).toBeLessThan(1.7);
});

test('a car beyond the crest of the hill is lower', () => {
  const height = (drop) => new THREE.Vector3().applyMatrix4(standAt('highway', 590, -400, { drop })).y;
  expect(height(20)).toBeCloseTo(height(0) - 20);
});

test('a slope rises to the right', () => {
  const road = [400, 800].map((x) => project('steep', x, 440).y);
  expect(road[0] - road[1]).toBeCloseTo(400 * 0.2 * project('steep', 590, 440).scale);
  expect(slopeAt('steep', 440)).toBeCloseTo(0.2);
});

test('the road on the mountain is steep, then level, and then steep again', () => {
  const height = (x) => groundAt('mountain', x);
  expect([height(500), height(700)]).toEqual([0, 0]);
  expect(height(340)).toBeCloseTo(-14);
  expect(height(816)).toBeCloseTo(14);
  expect([300, 580, 900].map((x) => Math.sign(slopeAt('mountain', x)))).toEqual([1, 0, 1]);
});

test('people stand upright on a slope', () => {
  const [foot, head] = [0, 50].map((up) => new THREE.Vector3(0, up, 0).applyMatrix4(standAt('steep', 700, 440, { isUpright: true })));
  expect(head.x).toBeCloseTo(foot.x);
});

test('what is nearer hides what is behind it', () => {
  const matrix = standAt('crossing', 590, 600);
  const depth = (y) => new THREE.Vector3(0, 10, y).applyMatrix4(matrix).z;
  expect(depth(20)).toBeGreaterThan(depth(-20));
});
