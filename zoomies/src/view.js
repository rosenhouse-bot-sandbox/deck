import * as THREE from 'three';
import { CRITTERS, TUMBLEWEED_RADIUS } from './critters.js';
import { createEffects } from './effects.js';
import { GOO_TIME } from './items.js';
import { trackFor } from './levels.js';
import { BALL, BEE, COIN, GOO, copies, fused, mysteryBox } from './pieces.js';
import { COUNTDOWN, CRITTER_SWAY_RATE } from './race.js';
import { HIGH_UP } from './sky.js';
import { angleDiff, pointAt } from './track.js';
import { createVehicle } from './vehicles.js';
import { buildWorld } from './world.js';

const CHASE_DISTANCE = 12;
const CHASE_HEIGHT = 5.5;
const BASE_FOV = 68;
const FAR = 3200;
const FULL_SCREEN = { x: 0, y: 0, w: 1, h: 1 };
const GIANT_SIZE = 2.1;
const TINY_SIZE = 0.5;
const PROPELLER_IDLE = 9; // Radians per second.
const BEES_PER_SWARM = 7;
const MOST_SWARMS = 6;
const SHAKE = { hit: 0.9, land: 0.35, bump: 0.45 };

const calm = matchMedia('(prefers-reduced-motion: reduce)');

// `scale` is 1 for full resolution.
export const setSharpness = (renderer, scale) => renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2) * scale);

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  setSharpness(renderer, 1);
  renderer.setScissorTest(true);
  const fit = () => renderer.setSize(window.innerWidth, window.innerHeight);
  window.addEventListener('resize', fit);
  fit();
  return renderer;
}

// `aim(camera)` readies things that depend on the camera.
function draw(renderer, scene, camera, rect, aim) {
  const width = rect.w * window.innerWidth;
  const height = rect.h * window.innerHeight;
  const x = rect.x * window.innerWidth;
  const y = (1 - rect.y - rect.h) * window.innerHeight;
  renderer.setViewport(x, y, width, height);
  renderer.setScissor(x, y, width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  // The pixels that a metre takes up, a metre away.
  camera.userData.pixels = (height * renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  aim(camera);
  renderer.render(scene, camera);
}

// Wide split-screen strips get a narrower view, so the sides do not stretch.
const fovFor = (aspect) => Math.max(42, Math.min(BASE_FOV, THREE.MathUtils.radToDeg(2 * Math.atan(1.25 / aspect))));

const approach = (from, to, rate, dt) => from + (to - from) * Math.min(1, rate * dt);

// Each level's scenery is built once and kept, so menus and rematches do not rebuild it.
const worlds = new Map();
function worldFor(level) {
  if (!worlds.has(level.id)) worlds.set(level.id, buildWorld(level, trackFor(level)));
  return worlds.get(level.id);
}

// Flies slowly around the level, behind the menus.
export function createBackdrop(level) {
  const world = worldFor(level);
  const camera = new THREE.PerspectiveCamera(55, 1, 1, FAR);
  camera.layers.enable(HIGH_UP);
  return {
    render(renderer, time) {
      world.update(time);
      const angle = time * 0.08;
      camera.position.set(Math.cos(angle) * 330, level.floating ? 130 : 75, Math.sin(angle) * 330);
      camera.lookAt(0, 0, 0);
      draw(renderer, world.scene, camera, FULL_SCREEN, world.aim);
    },
  };
}

export function createRaceView(race) {
  const { level, track } = race;
  const world = worldFor(level);
  // Everything that belongs to this race hangs off `actors`, so `dispose` can remove it.
  const actors = new THREE.Group();
  world.scene.add(actors);

  const heightAt = (racer) => world.groundY(racer.x, racer.z, racer.s);
  const effects = createEffects(actors, race, heightAt);

  const vehicles = race.racers.map((racer) => {
    const vehicle = createVehicle(level.vehicle, racer.color, racer.id);
    vehicle.shadow.visible = !world.water;
    vehicle.group.name = racer.name;
    actors.add(vehicle.group);
    return Object.assign(vehicle, { size: 1, squash: 0, heading: racer.heading, steer: 0, rolled: 0, flip: null });
  });

  const showBoxes = copies(actors, mysteryBox(), race.boxes.length);
  const showCoins = copies(actors, fused(COIN), race.coins.length);
  const showCritters = copies(actors, fused(CRITTERS[level.critter.kind]), race.critters.length);
  const showGoo = copies(actors, fused(GOO), 40);
  const showBalls = copies(actors, fused(BALL), 20);
  const showBees = copies(actors, fused(BEE), BEES_PER_SWARM * MOST_SWARMS);

  const chases = race.racers
    .filter((racer) => racer.human)
    .map((racer) => {
      const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.5, FAR);
      camera.layers.enable(HIGH_UP);
      return { racer, camera, heading: racer.heading, boost: 0, shake: 0, orbit: 0, size: 1, height: null };
    });
  const overview = new THREE.PerspectiveCamera(60, 1, 10, FAR);
  overview.position.set(0, 440, 0);
  overview.up.set(0, 0, 1);
  overview.lookAt(0, 0, 0);
  overview.layers.enable(1);

  let lastTime = race.time;

  function placeVehicle(vehicle, racer, time, dt, raced) {
    const reach = 2.5;
    const dx = Math.sin(racer.heading) * reach;
    const dz = Math.cos(racer.heading) * reach;
    const slope =
      world.groundY(racer.x + dx, racer.z + dz, racer.s + reach / track.spacing) -
      world.groundY(racer.x - dx, racer.z - dz, racer.s - reach / track.spacing);
    const ground = heightAt(racer) + 0.3;
    const lean = Math.max(-0.5, Math.min(0.5, angleDiff(racer.heading, racer.slide) * 1.2));
    const bob = world.water || level.floating ? 0.15 * Math.sin(time * 3 + racer.id) : 0;
    const jolt = racer.offroad ? 0.08 * Math.sin(time * 37 + racer.id) * Math.min(1, Math.abs(racer.speed) / 15) : 0;
    const honk = racer.honk > 0 ? 0.25 * Math.abs(Math.sin(racer.honk * Math.PI * 4)) : 0;
    const pitch = racer.flying ? -racer.rise * 0.035 : 0;

    vehicle.size = approach(vehicle.size, racer.giant > 0 ? GIANT_SIZE : racer.tiny > 0 ? TINY_SIZE : 1, 8, dt);
    vehicle.squash = approach(vehicle.squash, 0, 7, dt);
    const { group, body, flame, shield, dizzy, shadow, wheels, propeller } = vehicle;
    group.position.set(racer.x, ground + racer.air + bob + jolt, racer.z);
    group.rotation.set(-Math.atan2(slope, reach * 2) + pitch, racer.heading, 0);

    // A spring sends its racer head over heels, once.
    if (!racer.flying) vehicle.flip = null;
    const flip = vehicle.flip ? Math.PI * (1 - racer.rise / vehicle.flip) : 0;
    body.rotation.set(-flip, racer.spin * 12, -lean);
    body.position.y = honk + (flip ? 1.2 * Math.sin(flip / 2) : 0);
    body.scale.set(vehicle.size * (1 + vehicle.squash * 0.5), vehicle.size * (1 - vehicle.squash), vehicle.size * (1 + vehicle.squash * 0.5));

    if (dt > 0) vehicle.steer = approach(vehicle.steer, Math.max(-0.5, Math.min(0.5, (angleDiff(racer.heading, vehicle.heading) / dt) * 0.3)), 10, dt);
    vehicle.heading = racer.heading;
    vehicle.rolled += racer.speed * raced;
    for (const { mesh, radius, steers } of wheels) mesh.rotation.set(vehicle.rolled / radius, steers ? vehicle.steer : 0, 0);
    if (propeller) propeller.rotation.z = race.time * PROPELLER_IDLE + vehicle.rolled;

    flame.visible = racer.boost > 0;
    flame.scale.setScalar(0.8 + 0.3 * Math.sin(time * 40));
    shield.visible = racer.shield > 0;
    shield.rotation.set(time * 0.7, time, 0);
    shield.scale.setScalar(1 + 0.04 * Math.sin(time * 6));
    dizzy.visible = racer.spin > 0;
    dizzy.rotation.y = time * 6;
    shadow.position.y = 0.06 - racer.air;
    shadow.scale.setScalar(vehicle.size / (1 + racer.air * 0.12));
  }

  function placeCamera(chase, dt) {
    const { racer, camera } = chase;
    chase.heading += angleDiff(racer.heading, chase.heading) * Math.min(1, 5 * dt);
    chase.boost = approach(chase.boost, racer.boost > 0 ? 1 : 0, 4, dt);
    chase.size = approach(chase.size, racer.giant > 0 ? 1.45 : racer.tiny > 0 ? 0.75 : 1, 4, dt);
    chase.shake = approach(chase.shake, 0, 6, dt);
    // After the finish the camera circles the racer.
    if (racer.finished && !calm.matches) chase.orbit += dt * 0.5;
    const y = heightAt(racer) + racer.air * 0.8;
    chase.height = chase.height === null ? y : approach(chase.height, y, 14, dt);

    const heading = chase.heading + chase.orbit;
    const back = (CHASE_DISTANCE + chase.boost * 2) * chase.size;
    const x = racer.x - Math.sin(heading) * back;
    const z = racer.z - Math.cos(heading) * back;
    const floor = world.groundY(x, z, racer.s - (Math.cos(chase.orbit) * back) / track.spacing);
    const wobble = () => (Math.random() - 0.5) * chase.shake;
    camera.position.set(x + wobble(), Math.max(chase.height + CHASE_HEIGHT * chase.size, floor + 4) + wobble(), z + wobble());
    camera.lookAt(racer.x + Math.sin(heading) * 6, chase.height + 2, racer.z + Math.cos(heading) * 6);
  }

  const headingAt = (s) => pointAt(track, s).heading;
  const onGround = (thing, lift) => ({ x: thing.x, y: world.groundY(thing.x, thing.z, thing.s) + lift, z: thing.z });

  function placeCourse(time) {
    showBoxes(
      race.boxes
        .filter((box) => box.respawn <= 0)
        .map((box, i) => ({
          ...onGround(box, 2.3 + 0.25 * Math.sin(time * 2 + i)),
          turn: time * 1.2 + i,
          tilt: 0.35,
          // Boxes grow back.
          scale: Math.min(1, 0.2 - box.respawn * 4),
          color: [(time * 0.15 + i * 0.13) % 1, 0.85, 0.6],
        })),
    );
    showCoins(
      race.coins
        .filter((coin) => coin.respawn <= 0)
        .map((coin) => ({ ...onGround(coin, 1.5 + coin.height), turn: time * 3 + coin.s, scale: Math.min(1, 0.2 - coin.respawn * 4) })),
    );
    showCritters(
      race.critters
        .filter((critter) => critter.away <= 0 || critter.height > -1)
        .map((critter) => {
          const heading = headingAt(critter.s);
          if (critter.away > 0) return { ...onGround(critter, 0.3 + critter.height), turn: time * 9, tilt: time * 11 };
          if (level.critter.kind === 'tumbleweed') return { ...onGround(critter, 0.3 + TUMBLEWEED_RADIUS), turn: heading + Math.PI / 2, tilt: critter.offset / TUMBLEWEED_RADIUS };
          const hop = critter.sway ? 0.25 * Math.abs(Math.sin(time * 5 + critter.phase)) : 0;
          return {
            ...onGround(critter, (world.water ? 0 : 0.3) + hop),
            // Critters look at the racers, turning towards where they are going.
            turn: heading + Math.PI - (critter.sway ? 0.9 * Math.cos(race.time * CRITTER_SWAY_RATE + critter.phase) : 0),
          };
        }),
    );
  }

  function placeHazards(time) {
    showGoo(race.goo.map((goo) => ({ ...onGround(goo, 0.4), scale: Math.min(1, 0.2 + (GOO_TIME - goo.ttl) * 4, goo.ttl), turn: goo.s })));
    showBalls(
      race.balls.map((ball) => ({ ...onGround(ball, 1.6 + Math.abs(Math.sin(time * 9)) * 1.2), turn: headingAt(ball.s), tilt: time * 14 })),
    );
    showBees(
      race.bees.flatMap((swarm, j) =>
        Array.from({ length: BEES_PER_SWARM }, (_, i) => {
          const a = time * (5 + i * 0.7) + i * 2.1 + j;
          const middle = onGround(swarm, 3.2);
          return {
            x: middle.x + Math.sin(a) * (0.9 + i * 0.22),
            y: middle.y + Math.sin(time * 8 + i * 1.7) * 0.8,
            z: middle.z + Math.cos(a) * (0.9 + i * 0.22),
            turn: a + Math.PI / 2,
          };
        }),
      ),
    );
  }
  function show(events) {
    effects.show(events);
    for (const { type, item, racer } of events) {
      if (!racer) continue;
      if (type === 'land') vehicles[racer.id].squash = 0.35;
      if (type === 'use' && item === 'spring') vehicles[racer.id].flip = racer.rise;
      const chase = chases.find((c) => c.racer === racer);
      if (chase && SHAKE[type] && !calm.matches) chase.shake = SHAKE[type];
    }
  }

  const aim = (camera) => {
    world.aim(camera);
    effects.aim(camera);
  };

  return {
    // Shows what a list of race events looks like.
    show,
    update(time, dt) {
      const raced = race.time - lastTime;
      lastTime = race.time;
      world.update(time);
      world.setLamps(race.phase === 'countdown' ? COUNTDOWN + 1 - Math.ceil(race.countdown) : 0, race.phase !== 'countdown');
      race.racers.forEach((racer, i) => placeVehicle(vehicles[i], racer, time, dt, raced));
      placeCourse(time);
      placeHazards(time);
      effects.update(dt, raced);
      for (const chase of chases) placeCamera(chase, dt);
    },
    // `rects[i]` is the screen area of human i, or of the overview.
    render(renderer, rects) {
      rects.forEach((rect, i) => {
        if (rect.overview) {
          // Fog would hide the ground from this high up.
          const { fog } = world.scene;
          world.scene.fog = null;
          draw(renderer, world.scene, overview, rect, aim);
          world.scene.fog = fog;
          return;
        }
        const { camera, boost } = chases[i];
        camera.fov = fovFor((rect.w * window.innerWidth) / (rect.h * window.innerHeight)) + boost * 8;
        draw(renderer, world.scene, camera, rect, aim);
      });
    },
    dispose() {
      world.scene.remove(actors);
      actors.traverse((object) => {
        object.geometry?.dispose();
        if (object.isInstancedMesh) object.dispose();
        if (!object.material?.userData.shared) object.material?.dispose();
      });
    },
  };
}
