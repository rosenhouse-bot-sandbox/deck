import * as THREE from 'three';
import { expect, test } from 'vitest';
import { CAMERAS, project } from '../src/cameras.js';
import { SLOPE, partAt, standAt } from '../src/stance.js';

const PARTS = [[-23, -44, 0], [23, 44, 0], [0, 0, 45], [21, 17, 41], [0, -44, 20]];
const PLACES = Object.keys(CAMERAS).flatMap((camera) => [[590, 600], [623, 440], [100, 100], [1100, -200]].map((place) => [camera, ...place]));

test.each(PLACES)('a vehicle has the same shape everywhere: %s, %i, %i', (camera, x, y) => {
  const matrix = standAt(camera, x, y);
  const foot = project(camera, x, y);
  for (const [dx, dy, dz] of PARTS) {
    const point = new THREE.Vector3(dx, dz, dy).applyMatrix4(matrix);
    const place = project(camera, CAMERAS[camera].x0 + point.x, point.z, point.y);
    const size = foot.scale * CAMERAS[camera].size;
    expect((place.x - foot.x) / size).toBeCloseTo(dx, 0);
    expect((place.y - foot.y) / size).toBeCloseTo(dy * SLOPE - dz, 0);
    const part = partAt(camera, { x, y }, [dx, dy, dz]);
    expect(Math.hypot(place.x - part.x, place.y - part.y)).toBeLessThan(1);
  }
});

test('what is nearer hides what is behind it', () => {
  const matrix = standAt('crossing', 590, 600);
  const depth = (y) => new THREE.Vector3(0, 10, y).applyMatrix4(matrix).z;
  expect(depth(20)).toBeGreaterThan(depth(-20));
});
