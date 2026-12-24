import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LEVELS, trackFor } from '../src/levels.js';
import { addMovers } from '../src/movers.js';
import { locate } from '../src/track.js';

const HEADROOM = 7;

function movingScene(level) {
  const scene = new THREE.Scene();
  const track = trackFor(level);
  const moveTo = addMovers(scene, track, level);
  const groundUnder = ({ x, z }) => (level.floating ? track.pos[locate(track, x, z).index].y : level.terrain(x, z));
  const boxes = () => scene.children.filter((thing) => thing.visible).map((thing) => new THREE.Box3().setFromObject(thing));
  return { scene, track, moveTo, groundUnder, boxes };
}

describe.each(LEVELS.map((level) => [level.name, level]))('what moves on %s', (_, level) => {
  it('moves', () => {
    const { scene, moveTo } = movingScene(level);
    const places = () => scene.children.map(({ position }) => position.toArray().map((v) => v.toFixed(1)).join());
    moveTo(0);
    const before = places();
    moveTo(5);
    expect(places().filter((place, i) => place !== before[i]).length).toBeGreaterThanOrEqual(6);
  });

  it('stays out of the way of racers', () => {
    const { track, moveTo, groundUnder, boxes } = movingScene(level);
    const verge = level.halfWidth + level.shoulder;
    const inTheWay = [];
    for (let time = 0; time < 120; time += 3) {
      moveTo(time);
      for (const box of boxes()) {
        const middle = box.getCenter(new THREE.Vector3());
        const reach = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
        const { offset } = locate(track, middle.x, middle.z);
        if (Math.abs(offset) < verge + reach && box.min.y < groundUnder(middle) + HEADROOM) inTheWay.push({ time, offset, reach, height: box.min.y - groundUnder(middle) });
      }
    }
    expect(inTheWay).toEqual([]);
  });

  it('stays above the ground, or in the water', () => {
    if (level.floating || level.water) return;
    const { moveTo, groundUnder, boxes } = movingScene(level);
    for (let time = 0; time < 120; time += 3) {
      moveTo(time);
      for (const box of boxes()) expect(box.max.y).toBeGreaterThan(groundUnder(box.getCenter(new THREE.Vector3())) + 1);
    }
  });
});
