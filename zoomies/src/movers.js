import * as THREE from 'three';
import { MOVERS } from './props.js';
import { GLOWING, SOLID, cylinder, fuse, piece } from './shapes.js';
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

function flock(scene, color, count, y) {
  const birds = times(count, (i) => {
    const bird = add(scene, MOVERS.bird(color), { high: true });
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

const MOVING = {
  circuit(scene, track, level) {
    const balloons = [
      [0xe63946, 0xffffff],
      [0x3d8bff, 0xffd23d],
      [0xb06bff, 0xff9ecb],
      [0xff8c2e, 0x4ddb6a],
    ].map((colors, i) => {
      const balloon = add(scene, MOVERS.balloon(colors), { high: true });
      balloon.scale.setScalar(1.5);
      return { balloon, move: orbit(balloon, { y: 0, radius: 60 + i * 70, speed: 0.012, phase: i * 1.7 }), i };
    });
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
      for (const { balloon, move, i } of balloons) {
        move(time);
        balloon.position.y = 48 + i * 12 + 4 * Math.sin(time * 0.3 + i);
      }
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

  peaks(scene, track, level) {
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
};

// Adds the scenery that moves. Returns a function that places it for the time in seconds.
export const addMovers = (scene, track, level) => MOVING[level.id](scene, track, level);
