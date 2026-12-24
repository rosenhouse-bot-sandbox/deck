import * as THREE from 'three';
import { MOVERS } from './landmarks.js';
import { GLOWING, SOLID, blob, cylinder, fuse, piece, quarter } from './shapes.js';
import { HIGH_UP } from './sky.js';
import { pointAt } from './track.js';

function modelMesh({ solid, glow }) {
  const group = new THREE.Group();
  if (solid) group.add(new THREE.Mesh(fuse(solid), SOLID));
  if (glow) group.add(new THREE.Mesh(fuse(glow), GLOWING));
  return group;
}

function add(scene, model, { high = false } = {}) {
  const mesh = modelMesh(model);
  mesh.rotation.order = 'YXZ';
  if (high) mesh.traverse((part) => part.layers.set(HIGH_UP));
  scene.add(mesh);
  return mesh;
}

const times = (count, make) => Array.from({ length: count }, (_, i) => make(i));

// Moves a mesh round a level circle, facing the way it goes.
const orbit = (mesh, { x = 0, z = 0, y, radius, speed, phase }) => (time) => {
  const a = phase + time * speed;
  mesh.position.set(x + Math.cos(a) * radius, y, z + Math.sin(a) * radius);
  mesh.rotation.y = -a + (speed > 0 ? 0 : Math.PI);
};

function flock(scene, color, count, y, size = 1) {
  const birds = times(count, (i) => {
    const bird = add(scene, MOVERS.bird(color), { high: true });
    bird.scale.setScalar(size);
    return { bird, move: orbit(bird, { x: -40, z: 30, y: y + (i % 3) * 4, radius: 90 + i * 9, speed: 0.12, phase: i * 0.13 }), i };
  });
  return (time) => {
    for (const { bird, move, i } of birds) {
      move(time);
      bird.rotation.z = -0.25 + 0.12 * Math.sin(time * 5 + i);
    }
  };
}

// Finds a place `out` metres beyond the road's middle at a fraction of the track.
const beside = (track, fraction, out) => pointAt(track, fraction * track.n, out);

function balloons(scene) {
  const fleet = [
    [0xe63946, 0xffffff],
    [0x3d8bff, 0xffd23d],
    [0xb06bff, 0xff9ecb],
    [0xff8c2e, 0x4ddb6a],
  ].map((colors, i) => {
    const balloon = add(scene, MOVERS.balloon(colors), { high: true });
    balloon.scale.setScalar(1.5);
    return { balloon, move: orbit(balloon, { y: 0, radius: 60 + i * 70, speed: 0.012, phase: i * 1.7 }), i };
  });
  return (time) => {
    for (const { balloon, move, i } of fleet) {
      move(time);
      balloon.position.y = 48 + i * 12 + 4 * Math.sin(time * 0.3 + i);
    }
  };
}

// Leads `models` round the middle of a level, one behind the other. `gait` moves each mesh once it is on the ground.
function parade(scene, { terrain }, models, { radius, speed, gap }, gait = () => {}) {
  const walkers = models.map((model, i) => {
    const mesh = add(scene, model);
    return { mesh, move: orbit(mesh, { y: 0, radius, speed: speed / radius, phase: (-i * gap) / radius }), i };
  });
  return (time) => {
    for (const { mesh, move, i } of walkers) {
      move(time);
      mesh.position.y = terrain(mesh.position.x, mesh.position.z);
      gait(mesh, time, i);
    }
  };
}

const MOVING = {
  circuit(scene, track) {
    const fly = balloons(scene);
    const mills = [0.2, 0.55, 0.9].map((fraction) => {
      const spot = beside(track, fraction, -48);
      const mill = add(scene, MOVERS.windmill);
      mill.position.set(spot.x, 0, spot.z);
      mill.rotation.y = spot.heading + Math.PI * 0.8;
      const blades = add(mill, MOVERS.windmillBlades);
      blades.position.set(0, 12, 3.8);
      return blades;
    });
    const birds = flock(scene, 0x3b4252, 7, 55);
    return (time) => {
      fly(time);
      for (const blades of mills) blades.rotation.z = time * 0.7;
      birds(time);
    };
  },

  dunes: (scene) => flock(scene, 0x4a3426, 9, 48),

  lagoon(scene, track) {
    const boats = [0xff5a5f, 0xffd23d, 0x9b5cff, 0xffffff, 0x4ddb6a].map((color, i) => {
      const boat = add(scene, MOVERS.sailboat(color));
      const spot = beside(track, 0.09 + i * 0.19, i % 2 ? 75 : -70);
      return { boat, move: orbit(boat, { x: spot.x, z: spot.z, y: 0, radius: 14, speed: 0.08, phase: i }), i };
    });
    const dolphins = times(8, (i) => {
      const spot = beside(track, 0.03 + Math.floor(i / 2) * 0.24, (i % 4 < 2 ? 38 : -38) + (i % 2) * 6);
      return { dolphin: add(scene, MOVERS.dolphin), spot, phase: Math.floor(i / 2) * 1.6 + (i % 2) * 0.35 };
    });
    const gulls = flock(scene, 0xffffff, 8, 36);
    return (time) => {
      for (const { boat, move, i } of boats) {
        move(time);
        boat.rotation.z = 0.07 * Math.sin(time * 1.1 + i);
        boat.rotation.x = 0.04 * Math.sin(time * 1.4 + i);
      }
      // Each dolphin leaps for a third of its cycle, and swims out of sight for the rest.
      for (const { dolphin, spot, phase } of dolphins) {
        const leap = (((time + phase) / 1.6) % 3) - 0.5;
        dolphin.visible = leap < 1;
        const along = leap * 16;
        dolphin.position.set(spot.x + Math.sin(spot.heading) * along, 7 * Math.sin(leap * Math.PI) - 0.5, spot.z + Math.cos(spot.heading) * along);
        dolphin.rotation.set(-0.95 * Math.cos(leap * Math.PI), spot.heading, 0);
      }
      gulls(time);
    };
  },

  peaks(scene) {
    const [from, to] = [new THREE.Vector3(-420, 0, -90), new THREE.Vector3(420, 0, 130)];
    const span = to.clone().sub(from);
    const heading = Math.atan2(span.x, span.z);
    const height = 58;
    const cable = add(scene, { solid: [-2.5, 2.5].map((x) => piece(cylinder(0.12, 0.12, span.length(), 5), 0x33383f, [x, 0, 0], { turn: [Math.PI / 2, 0, 0] })) }, { high: true });
    cable.position.copy(from).addScaledVector(span, 0.5).setY(height);
    cable.rotation.y = heading;
    const cabins = times(10, (i) => ({ cabin: add(scene, MOVERS.gondola, { high: true }), i }));
    return (time) => {
      for (const { cabin, i } of cabins) {
        const back = i % 2;
        const along = (time * 0.012 + i / 10) % 1;
        cabin.position.copy(from).addScaledVector(span, back ? 1 - along : along).setY(height);
        cabin.position.x += Math.cos(heading) * (back ? 2.5 : -2.5);
        cabin.position.z -= Math.sin(heading) * (back ? 2.5 : -2.5);
        cabin.rotation.set(0.06 * Math.sin(time * 1.3 + i), heading, 0);
      }
    };
  },

  stars(scene) {
    const ufos = times(4, (i) => {
      const ufo = add(scene, MOVERS.ufo);
      ufo.scale.setScalar(1.6);
      return { ufo, move: orbit(ufo, { y: 0, radius: 90 + i * 55, speed: i % 2 ? 0.07 : -0.05, phase: i * 1.6 }), i };
    });
    const comets = times(3, (i) => {
      const comet = add(scene, MOVERS.comet, { high: true });
      comet.scale.setScalar(2);
      return { comet, move: orbit(comet, { y: 90 + i * 55, radius: 420 + i * 60, speed: 0.11 + i * 0.03, phase: i * 2.2 }) };
    });
    return (time) => {
      for (const { ufo, move, i } of ufos) {
        move(time);
        ufo.position.y = 34 + i * 9 + 5 * Math.sin(time * 0.8 + i * 2);
        ufo.rotation.set(0.12 * Math.sin(time * 0.9 + i), time * 1.5, 0);
      }
      for (const { move } of comets) move(time);
    };
  },

  candy(scene, track, level) {
    add(scene, MOVERS.cake).position.y = -5;
    const wagons = [0x4ab8ff, 0xffe14d, 0x7bdc5a, 0xff8c2e, 0xb06bff].map(MOVERS.wagon);
    return parade(scene, level, [MOVERS.engine, ...wagons], { radius: 52, speed: 11, gap: 8 }, (car, time, i) => {
      car.position.y += 0.15 * Math.abs(Math.sin(time * 6 + i));
    });
  },

  jungle(scene, track, level) {
    add(scene, MOVERS.volcano).position.y = -2;
    const bombs = times(12, (i) => {
      const bomb = add(scene, { glow: [piece(blob(1.7), i % 2 ? 0xff5a1a : 0xffc83d)] }, { high: true });
      return { bomb, i };
    });
    const herd = [MOVERS.longNeck(0x5fb8a8), MOVERS.longNeck(0x8f9be0), MOVERS.longNeck(0xe08fb8), MOVERS.tRex];
    const walk = parade(scene, level, herd, { radius: 74, speed: 5, gap: 34 }, (dino, time, i) => {
      dino.rotation.z = 0.04 * Math.sin(time * 2.4 + i);
      dino.position.y += 0.4 * Math.abs(Math.sin(time * 2.4 + i));
    });
    const pterodactyls = flock(scene, 0xb5653a, 6, 52, 3);
    return (time) => {
      walk(time);
      pterodactyls(time);
      // Each bomb is thrown from the crater, falls down the slope, and starts again.
      for (const { bomb, i } of bombs) {
        const flight = (time * 0.35 + i / bombs.length) % 1;
        const [a, out] = [i * 2.4 + Math.floor(time * 0.35 + i / bombs.length), flight * 34];
        bomb.position.set(Math.cos(a) * out, 44 + 60 * flight - 84 * flight ** 2, Math.sin(a) * out);
      }
    };
  },

  reef(scene, track) {
    const whale = add(scene, MOVERS.whale);
    const swim = orbit(whale, { y: 46, radius: 95, speed: -0.07, phase: 0 });
    const schools = [0xffa51f, 0x3fd0ff, 0xff5fa2, 0xffe14d, 0x9b7bff, 0x5fe08a].flatMap((color, j) => {
      const spot = beside(track, 0.08 + j * 0.165, j % 2 ? 26 : -26);
      return times(7, (i) => {
        const fish = add(scene, MOVERS.fish(color));
        return { fish, move: orbit(fish, { ...spot, y: 11 + (i % 3) * 2.2 + spot.y, radius: 13 + (i % 4) * 1.7, speed: j % 2 ? 0.4 : -0.4, phase: i * 0.32 }), i };
      });
    });
    const jellies = [0xff9ecb, 0xb99bff, 0x8fe8ff, 0xffd28f, 0xff9ecb, 0xb99bff, 0x8fe8ff, 0xffd28f].map((color, i) => {
      const jelly = add(scene, MOVERS.jellyfish(color));
      const spot = beside(track, i / 8 + 0.02, i % 2 ? 34 : -31);
      jelly.position.set(spot.x, 0, spot.z);
      return { jelly, y: spot.y + 14, i };
    });
    return (time) => {
      swim(time);
      whale.position.y += 5 * Math.sin(time * 0.35);
      whale.rotation.x = -0.14 * Math.cos(time * 0.35);
      for (const { fish, move, i } of schools) {
        move(time);
        fish.rotation.y += 0.25 * Math.sin(time * 7 + i);
      }
      for (const { jelly, y, i } of jellies) {
        const beat = Math.sin(time * 1.6 + i * 1.3);
        jelly.position.y = y + 3 * Math.sin(time * 0.5 + i);
        jelly.scale.set(1.5 + 0.18 * beat, 1.5 - 0.22 * beat, 1.5 + 0.18 * beat);
      }
    };
  },

  spooky(scene, track, level) {
    const mansion = add(scene, MOVERS.mansion);
    mansion.scale.setScalar(2);
    mansion.position.y = level.terrain(0, 0) - 1;
    // It faces the start.
    mansion.rotation.y = quarter;
    const ghosts = times(14, (i) => {
      const ghost = add(scene, MOVERS.ghost);
      const home = i < 5 ? { x: 0, z: 0, y: 14 } : beside(track, (i - 5) / 9 + 0.03, i % 2 ? 30 : -30);
      return { ghost, move: orbit(ghost, { x: home.x, z: home.z, y: 0, radius: i < 5 ? 40 : 5, speed: i % 2 ? 0.35 : -0.35, phase: i * 1.26 }), y: home.y + 6, i };
    });
    const bats = flock(scene, 0x1c1430, 14, 34, 1.4);
    return (time) => {
      for (const { ghost, move, y, i } of ghosts) {
        move(time);
        ghost.position.y = y + 2.5 * Math.sin(time * 0.9 + i * 2);
        ghost.rotation.z = 0.2 * Math.sin(time * 1.3 + i);
        ghost.scale.setScalar(1.6);
      }
      bats(time * 2);
    };
  },

  rainbow(scene) {
    const fly = balloons(scene);
    const manes = [
      [0xff5fa2, 0xffa6d5, 0xffd1ea],
      [0x7b6bff, 0x4ab8ff, 0x9be8ff],
      [0xff9a3d, 0xffd23d, 0x7bdc5a],
    ];
    const unicorns = manes.map((mane, i) => {
      const unicorn = add(scene, MOVERS.unicorn(mane));
      unicorn.scale.setScalar(2.2);
      return { unicorn, move: orbit(unicorn, { y: 0, radius: 78 + i * 9, speed: 0.13, phase: i * 0.16 }), i };
    });
    const birds = flock(scene, 0xffffff, 9, 60);
    return (time) => {
      fly(time);
      birds(time);
      // They gallop over hills of air.
      for (const { unicorn, move, i } of unicorns) {
        move(time);
        unicorn.position.y = 26 + i * 4 + 6 * Math.sin(time * 1.1 + i);
        unicorn.rotation.x = -0.3 * Math.cos(time * 1.1 + i);
      }
    };
  },
};

// Adds the scenery that moves. Returns a function that places it for the time in seconds.
export const addMovers = (scene, track, level) => MOVING[level.id](scene, track, level);
