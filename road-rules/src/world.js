import * as THREE from 'three';
import { CAMERAS, WORLD, project } from './cameras.js';
import { ROAD_PAINT, flat } from './inks.js';
import { ribbon } from './marks.js';
import { mix } from './motion.js';
import { LANE_WIDTH, LEFT_LANE, MIDDLE, RIGHT_LANE, ROAD_EDGES } from './road.js';
import { createVehicle } from './vehicles.js';

// Things are drawn from the back to the front, on top of what lies on the road.
const ORDER = { ground: -9e6, background: -8e6, paint: -7e6, shadows: -6e6 };
const STRIDE = 0.34;
const HOP = 0.38;
// The highway goes from the viewer to the crest of a hill.
const VIEWER = 940;
const CREST = CAMERAS.highway.crest;
const DESCENT = 0.24; // How steep the road is beyond the crest.

const DEER = { width: 172, height: 140, foot: [60, 136], scale: 0.58 };
const SIGNAL = { width: 64, height: 184, foot: [32, 184] };

// The pictures that things of all scenes are made of.
export const THINGS = ['stop', 'deer', 'signal-red', 'signal-green'];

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

// The landscape is not in the world, so the crop alone places it.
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

function standee(texture, { width, height, foot }) {
  const geometry = new THREE.PlaneGeometry(width, height).translate(width / 2 - foot[0], foot[1] - height / 2, 0);
  return new THREE.Mesh(geometry, flat('#ffffff', { map: texture, depthTest: false, depthWrite: false }));
}

const dashes = () => {
  const [on, off] = [46, 38];
  const starts = Array.from({ length: Math.ceil((VIEWER - CREST) / (on + off)) }, (_, i) => CREST + i * (on + off));
  return starts.map((y) => ribbon([[MIDDLE, y], [MIDDLE, y + on]], 7));
};
const LINES = {
  broken: () => onGround(dashes(), ROAD_PAINT.yellow),
  white: () => onGround(dashes(), ROAD_PAINT.cream),
  double: () => onGround([-6, 6].map((side) => ribbon([CREST, VIEWER].map((y) => [MIDDLE + side, y]), 5)), ROAD_PAINT.yellow),
};
const wayArrow = (x, y) => [[x - 7, y + 60], [x - 7, y], [x - 20, y], [x, y - 60], [x + 20, y], [x + 7, y], [x + 7, y + 60]];

// Lights up the lane that a car turns into.
function createLanes(options) {
  const [left, right] = [-900, ROAD_EDGES.left + 8];
  const meshes = Object.fromEntries(
    [...new Set(options.map(({ lane }) => lane).filter(Boolean))].map((lane) => {
      const [far, near] = [lane - LANE_WIDTH / 2, lane + LANE_WIDTH / 2];
      return [lane, onGround([[[left, far], [right, far], [right, near], [left, near]]], ROAD_PAINT.yellow)];
    }),
  );
  return {
    meshes: Object.values(meshes),
    show({ lane }) {
      for (const [y, mesh] of Object.entries(meshes)) mesh.visible = Number(y) === lane;
    },
  };
}

// The line in the middle of the highway, or the place where it is missing.
function createLines(options) {
  // The line grows from the viewer to the crest while it is painted: the brush clips the rest.
  const brush = new THREE.Plane(new THREE.Vector3(0, 0, 1));
  const lines = Object.fromEntries(options.map(({ line }) => [line, LINES[line]()]));
  for (const { material } of Object.values(lines)) material.clippingPlanes = [brush];
  const slot = onGround([ribbon([[MIDDLE, CREST], [MIDDLE, VIEWER]], 26)], ROAD_PAINT.cream);
  slot.material.opacity = 0.28;
  const ways = onGround([120, 640].flatMap((y) => [wayArrow(RIGHT_LANE, y), wayArrow(LEFT_LANE, y)]), ROAD_PAINT.cream);
  return {
    meshes: [...Object.values(lines), slot, ways],
    show({ line, painted, oneWay = false }) {
      for (const [name, mesh] of Object.entries(lines)) mesh.visible = name === line;
      brush.constant = -mix(VIEWER, CREST, painted);
      slot.visible = !line;
      ways.visible = oneWay;
    },
  };
}

function createSignal({ x, y, size }, camera, pictures) {
  const lights = { red: standee(pictures['signal-red'], SIGNAL), green: standee(pictures['signal-green'], SIGNAL) };
  const { x0 } = CAMERAS[camera];
  return {
    y,
    meshes: Object.values(lights),
    position: [x - x0, 0, y],
    scale: size / project(camera, x, y).scale,
    show({ green }) {
      lights.red.visible = !green;
      lights.green.visible = green;
    },
  };
}

// Builds everything that is in a scene. `show` moves it to a moment of the scene.
export function createWorld(scene, pictures, landscape) {
  const root = new THREE.Scene();
  const layer = (order, ...objects) => {
    const group = new THREE.Group();
    group.renderOrder = order;
    if (objects.length) group.add(...objects);
    root.add(group);
    return group;
  };
  const { x0, height, distance, low, crest = -Infinity } = CAMERAS[scene.camera];
  const back = backdrop(landscape);
  layer(ORDER.background, back);

  const paint = scene.options[0].line ? createLines(scene.options) : createLanes(scene.options);
  layer(ORDER.paint, ...paint.meshes).position.x = -x0;

  const shadows = layer(ORDER.shadows);
  const things = Object.entries(scene.actors).map(([name, actor]) => {
    if (actor.model === 'deer') {
      const deer = standee(pictures.deer, DEER);
      deer.scale.setScalar(DEER.scale);
      return { name, body: layer(0, deer), deer };
    }
    const vehicle = createVehicle(actor, pictures);
    root.add(vehicle.body);
    shadows.add(vehicle.shadow);
    return { name, ...vehicle };
  });

  const signal = scene.signal && createSignal(scene.signal, scene.camera, pictures);
  if (signal) {
    const post = layer(signal.y, ...signal.meshes);
    post.position.set(...signal.position);
    post.scale.setScalar(signal.scale);
  }
  if (scene.camera === 'highway') {
    // Hides what is beyond the crest of the hill.
    const hill = new THREE.Mesh(new THREE.PlaneGeometry(4000, 900), flat('#000000', { colorWrite: false, depthWrite: true }));
    hill.position.set(0, -450, crest);
    layer(ORDER.ground, hill);
  }

  function placeDeer({ body, deer }, { x, y, moving }, clock) {
    const phase = moving ? ((clock % HOP) / HOP) * Math.PI : 0;
    body.position.set(x - x0, Math.sin(phase) * 11, y);
    deer.rotation.z = moving ? Math.cos(phase) * 0.08 : 0;
  }

  const matrix = new THREE.Matrix4();
  const lean = new THREE.Matrix4();
  function placeVehicle(vehicle, { x, y, heading, moving }, lit, clock) {
    // Raises what is nearer to the viewer, as if it was seen from lower.
    lean.identity().elements[9] = (height * (1 - low)) / (distance - y);
    matrix.makeTranslation(x - x0, Math.min(0, (y - crest) * DESCENT), y).multiply(lean);
    vehicle.shadow.visible = y > crest;
    vehicle.place(matrix, heading, { lit, swing: moving ? Math.sin((clock / STRIDE) * Math.PI * 2) : 0 });
  }

  return {
    root,
    show({ x, y, width, height }, { poses, lit, clock, ...moment }) {
      back.material.uniforms.crop.value.set(x, y, width, height);
      for (const thing of things) {
        const pose = poses[thing.name];
        thing.body.renderOrder = pose.y;
        if (thing.deer) placeDeer(thing, pose, clock);
        else placeVehicle(thing, pose, lit[thing.name], clock);
      }
      paint.show(moment);
      signal?.show(moment);
    },
    // Frees the memory of the graphics card.
    dispose() {
      root.traverse(({ geometry }) => geometry?.dispose());
    },
  };
}
