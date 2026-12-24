import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LEVELS, trackFor } from '../src/levels.js';
import { addMovers } from '../src/movers.js';
import { LANDMARKS } from '../src/sights.js';
import { THEMES } from '../src/themes.js';
import { locate } from '../src/track.js';

const SIGHTS = {
  circuit: { balloon: 4, windmill: 3, bird: 7 },
  dunes: { bird: 9 },
  lagoon: { sailboat: 5, dolphin: 8, bird: 8 },
  peaks: { cable: 1, gondola: 10 },
  stars: { ufo: 4, comet: 3 },
  candy: { cake: 1, engine: 1, wagon: 5 },
  jungle: { volcano: 1, bomb: 12, longNeck: 3, tRex: 1, bird: 6 },
  reef: { whale: 1, fish: 42, jellyfish: 8 },
  spooky: { mansion: 1, ghost: 14, bird: 14 },
  rainbow: { balloon: 4, unicorn: 3, bird: 9 },
};
const WALKING = ['engine', 'wagon', 'longNeck', 'tRex'];
const IN_THE_MIDDLE = [...WALKING, 'unicorn', 'cake', 'volcano', 'mansion'];
const BOBBING = ['balloon', 'dolphin', 'ufo', ...WALKING, 'bomb', 'whale', 'jellyfish', 'ghost', 'unicorn'];
const ROLLING = ['bird', 'sailboat', 'longNeck', 'tRex', 'ghost'];
const HEADROOM = 7;

describe.each(LEVELS.map((level) => [level.name, level]))('the sights of %s', (_, level) => {
  const track = trackFor(level);
  const scene = new THREE.Scene();
  const moveTo = addMovers(scene, track, level);
  const groundUnder = ({ x, z }) => (level.floating ? track.pos[locate(track, x, z).index].y : level.terrain(x, z));
  const boxOf = (sight) => new THREE.Box3().setFromObject(sight);
  const isLandmark = ({ name }) => name in LANDMARKS;

  // Calls `look` every `step` seconds for two minutes.
  const watch = (step, look) => {
    for (let time = 0; time < 120; time += step) {
      moveTo(time);
      look(time);
    }
  };
  const changeOf = (measure) => {
    const seen = scene.children.map(() => [Infinity, -Infinity]);
    watch(0.7, () => scene.children.forEach((sight, i) => (seen[i] = [Math.min(seen[i][0], measure(sight)), Math.max(seen[i][1], measure(sight))])));
    return scene.children.map((sight, i) => ({ name: sight.name, change: seen[i][1] - seen[i][0] }));
  };

  it('are all there', () => {
    const counts = {};
    for (const { name } of scene.children) counts[name] = (counts[name] ?? 0) + 1;
    expect(counts).toEqual(SIGHTS[level.id]);
  });

  it('move, except the landmarks', () => {
    moveTo(0);
    const poses = () => scene.children.map((sight) => sight.updateMatrix() ?? sight.matrix.toArray());
    const before = poses();
    moveTo(5);
    const after = poses();
    scene.children.forEach((sight, i) => expect({ sight: sight.name, moves: after[i].some((value, j) => Math.abs(value - before[i][j]) > 0.05) }).toEqual({ sight: sight.name, moves: !isLandmark(sight) }));
  });

  it('bob and roll as they go', () => {
    const height = changeOf(({ name, position }) => position.y - (WALKING.includes(name) ? groundUnder(position) : 0));
    for (const { name, change } of height) if (BOBBING.includes(name)) expect({ name, bobs: change > 0.1 }).toEqual({ name, bobs: true });
    for (const { name, change } of changeOf(({ rotation }) => rotation.z)) if (ROLLING.includes(name)) expect({ name, rolls: change > 0.05 }).toEqual({ name, rolls: true });
  });

  it('stay out of the way of racers', () => {
    const verge = level.halfWidth + level.shoulder;
    const inTheWay = new Set();
    watch(3, () => {
      for (const sight of scene.children) {
        const box = boxOf(sight);
        const middle = box.getCenter(new THREE.Vector3());
        const reach = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
        if (sight.visible && Math.abs(locate(track, middle.x, middle.z).offset) < verge + reach && box.min.y < groundUnder(middle) + HEADROOM) inTheWay.add(sight.name);
      }
    });
    expect([...inTheWay]).toEqual([]);
  });

  it('keep to the middle that the scenery leaves them', () => {
    const { middle = 0 } = THEMES[level.id];
    const outside = new Set();
    watch(3, () => {
      for (const sight of scene.children) {
        const { min, max } = boxOf(sight);
        const reach = Math.min(max.x - min.x, max.z - min.z) / 2;
        if (IN_THE_MIDDLE.includes(sight.name) && Math.hypot(sight.position.x, sight.position.z) + reach > middle) outside.add(sight.name);
      }
    });
    expect([...outside]).toEqual([]);
  });

  it.skipIf(level.floating || level.water)('stay above the ground', () => {
    const buried = new Set();
    watch(3, () => {
      for (const sight of scene.children) {
        const middle = boxOf(sight).getCenter(new THREE.Vector3());
        if (middle.y < groundUnder(middle)) buried.add(sight.name);
      }
    });
    expect([...buried]).toEqual([]);
  });
});
