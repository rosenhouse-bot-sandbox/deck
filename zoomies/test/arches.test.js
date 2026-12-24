import * as THREE from 'three';
import { expect, it } from 'vitest';
import { ARCHES } from '../src/arches.js';
import { LEVELS } from '../src/levels.js';
import { fuse } from '../src/shapes.js';
import { ARCH_FEET } from '../src/world.js';

const HEADROOM = 5;

it.each(LEVELS.map((level) => [level.name, level]))('leaves the whole road free below the arch of %s', (_, level) => {
  const verge = level.halfWidth + level.shoulder;
  const { solid, glow = [] } = ARCHES[level.id](verge + ARCH_FEET);
  const { position } = fuse([...solid, ...glow]).attributes;
  const corner = new THREE.Vector3();
  let clear = Infinity;
  for (let i = 0; i < position.count; i++) {
    corner.fromBufferAttribute(position, i);
    if (corner.y > 0 && corner.y < HEADROOM) clear = Math.min(clear, Math.abs(corner.x));
  }
  expect(clear).toBeGreaterThan(verge);
});
