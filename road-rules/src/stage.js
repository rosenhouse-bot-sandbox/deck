import * as THREE from 'three';
import { CAMERAS, WORLD, project } from './cameras.js';
import { ROAD_PAINT, flat } from './inks.js';
import { ribbon } from './marks.js';
import { mix } from './motion.js';
import { createVehicle } from './vehicles.js';

const NEAR = 20;
const FAR = 9000;
const MIDDLE = 590;
const LANE = 62;
// Things are drawn from the back to the front, on top of what lies on the road.
const ORDER = { ground: -9e6, background: -8e6, paint: -7e6, shadows: -6e6 };
const BEATS = { flash: 1, blink: 0.8 };
const STRIDE = 0.34;
const HOP = 0.38;
// The highway goes from the viewer to the crest of a hill.
const VIEWER = 940;
const CREST = CAMERAS.highway.crest;
const DESCENT = 0.24; // How steep the road is beyond the crest.

const DEER = { width: 172, height: 140, foot: [60, 136] };
const SIGNAL = { width: 64, height: 184, foot: [32, 184] };

const loader = new THREE.TextureLoader();
async function loadTexture(renderer, name) {
  const texture = await loader.loadAsync(`./${name}.webp`);
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = 4;
  renderer.initTexture(texture);
  return texture;
}

// A flat shape on the road plan.
function onGround(outlines, color) {
  const positions = [];
  const triangles = [];
  for (const outline of outlines) {
    const first = positions.length / 3;
    for (const [x, y] of outline) positions.push(x, 0, y);
    for (const triangle of THREE.ShapeUtils.triangulateShape(outline.map(([x, y]) => new THREE.Vector2(x, y)), [])) triangles.push(...triangle.map((i) => i + first));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(triangles);
  const mesh = new THREE.Mesh(geometry, flat(color, { depthTest: false, depthWrite: false }));
  mesh.frustumCulled = false;
  return mesh;
}

// The whole picture behind the scene. It is not in the world, so the crop alone places it.
function backdrop(texture) {
  const geometry = new THREE.BufferGeometry();
  const { width, height } = WORLD;
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, width, 0, 0, width, height, 0, 0, height, 0], 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
    uniforms: { map: { value: texture }, crop: { value: new THREE.Vector4() } },
    vertexShader: `
      varying vec2 vUv;
      uniform vec4 crop;
      void main() {
        vUv = uv;
        vec2 place = (position.xy - crop.xy) / crop.zw;
        gl_Position = vec4(place.x * 2. - 1., 1. - place.y * 2., 0., 1.);
      }`,
    fragmentShader: 'varying vec2 vUv; uniform sampler2D map; void main() { gl_FragColor = vec4(texture2D(map, vUv).rgb, 1.); }',
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}

// A standing picture, whose `foot` is on the ground.
function standee(texture, { width, height, foot }) {
  const geometry = new THREE.PlaneGeometry(width, height).translate(width / 2 - foot[0], foot[1] - height / 2, 0);
  return new THREE.Mesh(geometry, flat('#ffffff', { map: texture, depthTest: false, depthWrite: false }));
}

const dashes = (from, to, on, off, width) =>
  Array.from({ length: Math.ceil((to - from) / (on + off)) }, (_, i) => {
    const y = from + i * (on + off);
    return ribbon([[MIDDLE, y], [MIDDLE, Math.min(to, y + on)]], width);
  });
// A line grows from the viewer to the crest while it is painted: the brush clips the rest.
const brush = new THREE.Plane(new THREE.Vector3(0, 0, 1));
const LINES = {
  broken: () => onGround(dashes(CREST, VIEWER, 46, 38, 7), ROAD_PAINT.yellow),
  white: () => onGround(dashes(CREST, VIEWER, 46, 38, 7), ROAD_PAINT.cream),
  double: () => onGround([-6, 6].map((side) => ribbon([CREST, VIEWER].map((y) => [MIDDLE + side, y]), 5)), ROAD_PAINT.yellow),
};
const wayArrow = (x, y) => [[x - 7, y + 60], [x - 7, y], [x - 20, y], [x, y - 60], [x + 20, y], [x + 7, y], [x + 7, y + 60]];

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.autoClear = false;
  renderer.localClippingEnabled = true;
  renderer.setScissorTest(true);
  renderer.setClearColor('#fbf0d9');
  const camera = new THREE.PerspectiveCamera();
  const backgrounds = new Map();
  const textures = Promise.all(['stop', 'deer', 'signal-red', 'signal-green'].map(async (name) => [name, await loadTexture(renderer, `things/${name}`)])).then(Object.fromEntries);
  let world;
  let size = { width: 1, height: 1 };

  function background(picture) {
    if (!backgrounds.has(picture)) {
      const texture = loadTexture(renderer, `places/${picture}`);
      backgrounds.set(picture, texture);
      texture.catch(() => backgrounds.delete(picture));
    }
    return backgrounds.get(picture);
  }

  // Keeps only the pictures of the scenes at hand, which are large.
  function forget(...kept) {
    for (const [picture, texture] of backgrounds) {
      if (kept.includes(picture)) continue;
      backgrounds.delete(picture);
      texture.then((each) => each.dispose());
    }
  }

  function build(scene, pictures, texture) {
    const root = new THREE.Scene();
    const layer = (order, ...objects) => {
      const group = new THREE.Group();
      group.renderOrder = order;
      if (objects.length) group.add(...objects);
      root.add(group);
      return group;
    };
    const back = backdrop(texture);
    layer(ORDER.background, back);
    const { x0 } = CAMERAS[scene.camera];
    const plan = layer(ORDER.paint);
    plan.position.x = -x0;
    const lanes = Object.fromEntries(
      [...new Set(scene.options.map(({ lane }) => lane).filter(Boolean))].map((y) => [y, onGround([[[270, y - 31], [530, y - 31], [530, y - 31 + LANE], [270, y - 31 + LANE]]], ROAD_PAINT.yellow)]),
    );
    const lines = Object.fromEntries(scene.options.filter(({ line }) => line).map(({ line }) => [line, LINES[line]()]));
    for (const { material } of Object.values(lines)) material.clippingPlanes = [brush];
    const slot = onGround([ribbon([[MIDDLE, CREST], [MIDDLE, VIEWER]], 26)], ROAD_PAINT.slot);
    slot.material.opacity = 0.28;
    const ways = onGround([[624, 120], [556, 120], [624, 640], [556, 640]].map((at) => wayArrow(...at)), ROAD_PAINT.cream);
    plan.add(...Object.values(lanes), ...Object.values(lines), slot, ways);

    const things = {};
    const shadows = layer(ORDER.shadows);
    for (const [name, actor] of Object.entries(scene.actors)) {
      if (actor.model === 'deer') {
        const deer = standee(pictures.deer, DEER);
        things[name] = { body: layer(0, deer), deer };
      } else {
        const vehicle = createVehicle(actor, pictures);
        root.add(vehicle.body);
        shadows.add(vehicle.shadow);
        things[name] = vehicle;
      }
    }
    let signal;
    if (scene.signal) {
      const { x, y, size: grown } = scene.signal;
      const { scale } = project(scene.camera, x, y);
      const lights = ['red', 'green'].map((color) => standee(pictures[`signal-${color}`], SIGNAL));
      const post = layer(y, ...lights);
      post.position.set(x - x0, 0, y);
      post.scale.setScalar(grown / scale);
      signal = Object.fromEntries(['red', 'green'].map((color, i) => [color, lights[i]]));
    }
    if (scene.camera === 'highway') {
      // Hides what is beyond the crest of the hill.
      const hill = new THREE.Mesh(new THREE.PlaneGeometry(4000, 900), flat('#000000', { colorWrite: false, depthWrite: true }));
      hill.position.set(0, -450, CREST);
      layer(ORDER.ground, hill);
    }
    return { scene, root, back, lanes, lines, slot, ways, things, signal };
  }

  const matrix = new THREE.Matrix4();
  const lean = new THREE.Matrix4();
  function placeActor(thing, { model }, { x, y, heading, moving }, lit, clock) {
    const { x0, height, distance, low, crest = -Infinity } = CAMERAS[world.scene.camera];
    thing.body.renderOrder = y;
    if (thing.deer) {
      const phase = ((clock % HOP) / HOP) * Math.PI;
      thing.body.position.set(x - x0, moving ? Math.sin(phase) * 11 : 0, y);
      thing.deer.rotation.z = moving ? Math.cos(phase) * 0.08 : 0;
      thing.deer.scale.setScalar(0.58);
      return;
    }
    // Raises what is nearer to the viewer, as if it was seen from lower.
    lean.identity().elements[9] = (height * (1 - low)) / (distance - y);
    matrix.makeTranslation(x - x0, Math.min(0, (y - crest) * DESCENT), y).multiply(lean);
    thing.shadow.visible = y > crest;
    thing.place(matrix, heading, { lit, swing: model === 'kid' && moving ? Math.sin((clock / STRIDE) * Math.PI * 2) : 0 });
  }

  function aim({ x, y, width, height }) {
    const { x0, h0, height: eye, focal, distance } = CAMERAS[world.scene.camera];
    const unit = NEAR / focal;
    camera.position.set(0, eye, distance);
    camera.projectionMatrix.makePerspective((x - x0) * unit, (x + width - x0) * unit, (h0 - y) * unit, (h0 - y - height) * unit, NEAR, FAR);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    world.back.material.uniforms.crop.value.set(x, y, width, height);
  }

  // Which lamps are lit, given the times at which each kind is in use.
  function lamps(ranges = {}, time, clock) {
    const on = (name) => ranges[name] && time >= ranges[name][0] && time < ranges[name][1];
    const beat = (name) => (clock / BEATS[name]) % 1 < 0.5;
    const lit = [];
    if (on('brake')) lit.push('brake');
    if (on('blink') && beat('blink')) lit.push('blink');
    if (on('flash')) lit.push('sign', beat('flash') ? 'flash' : 'flop');
    return lit;
  }

  return {
    // Fetches the picture of a scene that may come next.
    preload: (scene) => background(scene.picture).catch(console.warn),
    size: () => size,

    async load(scene) {
      const [pictures, texture] = await Promise.all([textures, background(scene.picture)]);
      world?.root.traverse((object) => {
        if (object.geometry && object.geometry.type !== 'PlaneGeometry') object.geometry.dispose();
      });
      world = build(scene, pictures, texture);
      forget(scene.picture);
    },

    // `sharpness` is the pixels of the canvas for each pixel of the page.
    resize(sharpness = Math.min(2, devicePixelRatio)) {
      size = { width: canvas.clientWidth, height: canvas.clientHeight };
      renderer.setPixelRatio(sharpness);
      renderer.setSize(size.width, size.height, false);
    },

    clear() {
      renderer.setScissor(0, 0, size.width, size.height);
      renderer.clear();
    },

    // Draws a moment of the scene into `box` on the page. `view` is the part of the world to show.
    // `play` has the moves and the lights, and `poses` has where every actor is.
    draw(box, view, { poses, lights = {}, time, clock, green = false, lane, line, painted = 0, slot = false, oneWay = false }) {
      const { scene, root } = world;
      for (const [name, actor] of Object.entries(scene.actors)) placeActor(world.things[name], actor, poses[name], lamps(lights[name], time, clock), clock);
      for (const [y, mesh] of Object.entries(world.lanes)) mesh.visible = Number(y) === lane;
      for (const [name, mesh] of Object.entries(world.lines)) mesh.visible = name === line;
      brush.constant = -mix(VIEWER, CREST, painted);
      world.slot.visible = slot;
      world.ways.visible = oneWay;
      if (world.signal) {
        world.signal.red.visible = !green;
        world.signal.green.visible = green;
      }
      const bottom = size.height - box.y - box.height;
      renderer.setViewport(box.x, bottom, box.width, box.height);
      renderer.setScissor(box.x, bottom, box.width, box.height);
      renderer.clear();
      aim(view);
      renderer.render(root, camera);
    },
  };
}
