import * as THREE from 'three';
import { ARCHES } from './arches.js';
import { PAD_HALF_WIDTH, RAMP_HALF_WIDTH, RAMP_HEIGHT, RAMP_LENGTH, courseFor } from './course.js';
import { gridSpot } from './race.js';
import { addMovers } from './movers.js';
import { PROPS } from './props.js';
import { GLOWING, SOLID, ball, box, cylinder, fuse, piece, softSpot } from './shapes.js';
import { addSky } from './sky.js';
import { THEMES } from './themes.js';
import { angleDiff, locate, pointAt } from './track.js';
import { addWeather } from './weather.js';

const ROAD_LIFT = 0.3;
const KERB = 1.2;
const FENCE_HEIGHT = 1.1;
const SUN_DIRECTION = new THREE.Vector3(0.55, 0.6, 0.35);
const ARCH_SPOTS = [0.4, 0.78];
const GRID_SLOTS = 6;
const LAMPS = 3;

const UP = new THREE.Vector3(0, 1, 0);

function seededRandom(text) {
  let seed = [...text].reduce((hash, character) => hash * 31 + character.charCodeAt(0), 7) | 0;
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Builds a strip of quads along the track between samples `from` and `to`,
// with one quad per sample for each pair of neighbouring `offsets`.
// `colorAt(row, column)` returns a hex colour, or null to leave a gap.
function ribbon(track, { from = 0, to = track.n, offsets, yAt, colorAt }) {
  const positions = [];
  const colors = [];
  const uvs = [];
  const color = new THREE.Color();
  const corner = (row, column) => {
    const p = pointAt(track, row, offsets[column]);
    positions.push(p.x, yAt(p), p.z);
    uvs.push(column / (offsets.length - 1), row - from);
    colors.push(color.r, color.g, color.b);
  };
  for (let row = from; row < to; row++) {
    for (let column = 0; column < offsets.length - 1; column++) {
      const hex = colorAt(row, column);
      if (hex === null) continue;
      color.setHex(hex);
      corner(row, column);
      corner(row + 1, column);
      corner(row + 1, column + 1);
      corner(row, column);
      corner(row + 1, column + 1);
      corner(row, column + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return geometry;
}

// Builds a low fence along the track at `offset`, in two alternating colours.
function fence(track, offset, yAt, colors) {
  const positions = [];
  const tints = [];
  const color = new THREE.Color();
  for (let row = 0; row < track.n; row++) {
    const a = pointAt(track, row, offset);
    const b = pointAt(track, row + 1, offset);
    const [ya, yb] = [yAt(a), yAt(b)];
    positions.push(a.x, ya, a.z, b.x, yb, b.z, b.x, yb + FENCE_HEIGHT, b.z);
    positions.push(a.x, ya, a.z, b.x, yb + FENCE_HEIGHT, b.z, a.x, ya + FENCE_HEIGHT, a.z);
    color.setHex(colors[Math.floor(row / 3) % 2]);
    for (let i = 0; i < 6; i++) tints.push(color.r, color.g, color.b);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}

// Adds a copy of a model at each of `spots`, which are { x, y, z, scale, turn, color }.
// `solid` replaces the usual material of its lit parts.
function scatter(scene, model, spots, { name = '', solid = SOLID } = {}) {
  if (spots.length === 0) return;
  const matrix = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  for (const [pieces, material] of [
    [model.solid, solid],
    [model.glow, GLOWING],
  ]) {
    if (!pieces) continue;
    const mesh = Object.assign(new THREE.InstancedMesh(fuse(pieces), material, spots.length), { name });
    spots.forEach((spot, i) => {
      turn.setFromAxisAngle(UP, spot.turn ?? 0);
      matrix.compose(new THREE.Vector3(spot.x, spot.y, spot.z), turn, new THREE.Vector3().setScalar(spot.scale ?? 1));
      mesh.setMatrixAt(i, matrix);
      if (spot.color !== undefined) mesh.setColorAt(i, new THREE.Color(spot.color));
    });
    scene.add(mesh);
  }
}

// Darkens the ground under props, which roots them to it.
function addShadows(scene, level, spots) {
  const material = new THREE.MeshBasicMaterial({ map: softSpot(), color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false });
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material, spots.length);
  const matrix = new THREE.Matrix4();
  const tilt = new THREE.Quaternion();
  const { terrain } = level;
  spots.forEach(({ x, z, spread }, i) => {
    const slope = new THREE.Vector3(terrain(x - 2, z) - terrain(x + 2, z), 4, terrain(x, z - 2) - terrain(x, z + 2)).normalize();
    tilt.setFromUnitVectors(UP, slope);
    matrix.compose(new THREE.Vector3(x, terrain(x, z) + 0.35, z), tilt, new THREE.Vector3(spread, 1, spread));
    mesh.setMatrixAt(i, matrix);
  });
  scene.add(mesh);
}

// Returns a lit material whose vertices move. `motion` is GLSL that changes `transformed`, given `time`.
function movingMaterial(motion) {
  const material = SOLID.clone();
  const time = { value: 0 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.time = time;
    shader.vertexShader = `uniform float time;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>\n${motion}`);
  };
  material.customProgramCacheKey = () => motion;
  return { material, setTime: (value) => (time.value = value) };
}

const WAVES = `
  float wave = sin(position.x * 0.4 + time * 1.7) * cos(position.z * 0.33 + time * 1.3);
  transformed.y += 0.2 * wave;
  vColor.rgb *= 1.0 + 0.16 * wave;`;
const CHEERING = `
  transformed.y += 0.5 * abs(sin(time * 4.0 + instanceMatrix[3].x * 2.7 + instanceMatrix[3].z * 1.9));`;
// Light that ripples over the bottom of the sea.
const CAUSTICS = `
  float glint = sin(position.x * 0.31 + time * 0.9) + sin(position.z * 0.27 - time * 1.1) + sin((position.x + position.z) * 0.19 + time * 0.7);
  vColor.rgb *= 1.0 + 0.09 * glint;`;
const SWAYING = `
  float sway = sin(time * 1.3 + instanceMatrix[3].x * 0.05 + instanceMatrix[3].z * 0.07 + position.y * 0.3);
  transformed.x += 0.09 * position.y * sway;`;
const PLANTS_IN_WATER = new Set(['kelp', 'seagrass']);

function addGround(scene, level, theme, random, material) {
  const geometry = new THREE.PlaneGeometry(1300, 1300, 150, 150).rotateX(-Math.PI / 2);
  const { position } = geometry.attributes;
  const colors = [];
  const [base, dark, light] = theme.ground.map((hex) => new THREE.Color(hex));
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const [x, z] = [position.getX(i), position.getZ(i)];
    position.setY(i, level.terrain(x, z));
    const patch = Math.sin(x / 31 + 2 * Math.sin(z / 53)) * Math.cos(z / 27 + Math.sin(x / 41));
    color.lerpColors(base, patch > 0 ? light : dark, Math.abs(patch)).multiplyScalar(0.94 + random() * 0.12);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  scene.add(Object.assign(new THREE.Mesh(geometry, material), { name: 'ground' }));
}

function drawn(width, height, draw) {
  const canvas = new OffscreenCanvas(width, height);
  draw(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Adds the start gantry. Returns a function that lights its first `lit` lamps, red until the race is on.
function addGantry(scene, track, level, yAt) {
  const reach = level.halfWidth + 1.5;
  const height = 10;
  const middle = pointAt(track, 0);
  const y = Math.max(yAt(pointAt(track, 0, reach)), yAt(pointAt(track, 0, -reach)));
  const gantry = new THREE.Group();
  gantry.position.set(middle.x, y, middle.z);
  gantry.rotation.y = middle.heading;
  gantry.add(
    new THREE.Mesh(
      fuse([
        ...[-1, 1].flatMap((side) => [
          piece(box(0.9, height + 4, 0.9), 0xdfe4ea, [side * reach, height / 2 - 2, 0]),
          piece(box(1.8, 1.4, 1.8), 0xe63946, [side * reach, 0.7, 0]),
          piece(box(0.12, 1.2, 1.8), 0xffd23d, [side * reach, height + 2, -0.9]),
        ]),
        piece(box(6.4, 2, 0.5), 0x22252b, [0, height - 1.9, -0.2]),
      ]),
      SOLID,
    ),
  );
  const checks = drawn(256, 16, (context) => {
    for (let i = 0; i < 32; i++) {
      for (let j = 0; j < 2; j++) {
        context.fillStyle = (i + j) % 2 ? '#111' : '#fff';
        context.fillRect(i * 8, j * 8, 8, 8);
      }
    }
  });
  checks.magFilter = THREE.NearestFilter;
  const banner = new THREE.Mesh(box(reach * 2, 1.6, 0.6), new THREE.MeshBasicMaterial({ map: checks }));
  banner.position.y = height;
  gantry.add(banner);
  const lamps = Array.from({ length: LAMPS }, (_, i) => {
    const lamp = new THREE.Mesh(ball(0.75, 10), new THREE.MeshBasicMaterial());
    lamp.position.set((1 - i) * 2, height - 1.9, -0.5);
    gantry.add(lamp);
    return lamp;
  });
  scene.add(gantry);
  return (lit, racing) => lamps.forEach((lamp, i) => lamp.material.color.setHex(racing ? 0x3dff6a : i < lit ? 0xff2d20 : 0x3a1512));
}

const stand = ([frame, trim]) => ({
  solid: [
    ...[0, 1, 2, 3].map((i) => piece(box(1.6, 1 + i * 0.9, 12), i % 2 ? 0xc3cad3 : 0xd8dee6, [i * 1.6, (1 + i * 0.9) / 2, 0])),
    piece(box(0.4, 9, 12), frame, [6.2, 4.5, 0]),
    piece(box(8.4, 0.35, 12.4), frame, [2.6, 9.1, 0], { turn: [0, 0, 0.12] }),
    piece(box(0.3, 0.9, 12.4), trim, [-1.6, 8.4, 0]),
    ...[-5.5, 5.5].map((z) => piece(cylinder(0.16, 0.16, 9, 6), trim, [-1.2, 4.3, z])),
    ...[-4, 0, 4].flatMap((z, i) => [
      piece(cylinder(0.06, 0.06, 2.4, 4), 0xdddddd, [5.5, 10.8, z]),
      piece(box(0.08, 0.9, 1.5), [0xff5a5f, 0xffd23d, 0x3d8bff][i], [5.5, 11.5, z - 0.8]),
    ]),
  ],
});
// These are white, because each spectator tints theirs.
const HEAD = { solid: [piece(ball(0.32, 5), 0xffffff, [0, 1.2, 0])] };
const BODY = {
  solid: [
    piece(box(0.6, 0.8, 0.5), 0xffffff, [0, 0.5, 0]),
    ...[-1, 1].map((side) => piece(box(0.16, 0.7, 0.16), 0xffffff, [side * 0.42, 1.15, 0], { turn: [0, 0, side * -0.4] })),
  ],
};
const SKIN = [0xf6d3b3, 0xe0ac7e, 0xb97a4b, 0x7d4e2d];
const SHIRTS = [0xff5a5f, 0xffd23d, 0x3d8bff, 0x4ddb6a, 0xb06bff, 0xffffff, 0xff8c2e];

// Seats a cheering crowd on both sides of the start line.
function addCrowd(scene, track, level, theme, yAt, random) {
  const stands = [];
  const people = [];
  for (const side of [-1, 1]) {
    for (const s of [-16, -9, -2, 5, 12, 19]) {
      const p = pointAt(track, s, side * (level.halfWidth + level.shoulder + 4.5));
      const turn = p.heading + (side > 0 ? 0 : Math.PI);
      const y = yAt(p);
      stands.push({ x: p.x, y, z: p.z, turn });
      for (let row = 0; row < 4; row++) {
        for (let seat = -5; seat <= 5; seat++) {
          if (random() < 0.25) continue;
          const [out, along] = [row * 1.6, seat * 1.05 + random() * 0.3];
          people.push({
            x: p.x + Math.cos(turn) * out + Math.sin(turn) * along,
            y: y + 1 + row * 0.9,
            z: p.z - Math.sin(turn) * out + Math.cos(turn) * along,
            turn: turn - Math.PI / 2,
          });
        }
      }
    }
  }
  const { material, setTime } = movingMaterial(CHEERING);
  scatter(scene, stand(theme.stand), stands);
  const wearing = (colors) => people.map((person) => ({ ...person, color: colors[Math.floor(random() * colors.length)] }));
  scatter(scene, BODY, wearing(SHIRTS), { solid: material });
  scatter(scene, HEAD, wearing(SKIN), { solid: material });
  return setTime;
}

const CHEVRONS = {
  solid: [
    piece(box(5, 2.2, 0.25), 0x22252b, [0, 2, 0]),
    ...[-1.8, 1.8].map((x) => piece(cylinder(0.12, 0.12, 2, 5), 0x8b95a3, [x, 0.4, 0])),
  ],
  glow: [-1.3, 0.2, 1.7].flatMap((x) => [-1, 1].map((up) => piece(box(1.25, 0.42, 0.32), 0xffe14d, [x - 0.4, 2 + up * 0.4, 0], { turn: [0, 0, up * -0.75] }))),
};

// Points the way round the outside of tight bends.
function addBendSigns(scene, track, level, yAt) {
  const spots = [];
  for (let s = 0; s < track.n; s += 6) {
    const bend = angleDiff(pointAt(track, s + 14).heading, pointAt(track, s).heading);
    if (Math.abs(bend) < 0.42) continue;
    const p = pointAt(track, s + 8, -Math.sign(bend) * (level.halfWidth + level.shoulder + 2.5));
    spots.push({ x: p.x, y: yAt(p), z: p.z, turn: p.heading + (bend > 0 ? 0 : Math.PI) });
  }
  scatter(scene, CHEVRONS, spots);
}

const ADS = [
  { text: 'ZOOMIES!', background: '#e63946', color: '#fff' },
  { text: 'HONK! HONK!', background: '#ffd23d', color: '#22252b' },
  { text: 'TURBO JUICE', background: '#2b6cb0', color: '#ffe14d' },
  { text: 'BEES FOR SALE', background: '#22252b', color: '#ffc400' },
];
const BILLBOARD = {
  solid: [
    piece(box(13, 5, 0.5), 0xf4f4f4, [0, 6.5, 0]),
    ...[-4, 4].map((x) => piece(cylinder(0.3, 0.35, 8, 6), 0x8b95a3, [x, 1, 0.1])),
  ],
};

function addBillboards(scene, track, level, yAt) {
  const face = new THREE.PlaneGeometry(12.4, 4.4);
  const spots = ADS.map((ad, i) => {
    const side = i % 2 ? -1 : 1;
    const p = pointAt(track, (0.1 + i * 0.23) * track.n, side * (level.halfWidth + level.shoulder + 9));
    return { x: p.x, y: yAt(p), z: p.z, turn: p.heading + side * 0.35 };
  });
  scatter(scene, BILLBOARD, spots);
  spots.forEach((spot, i) => {
    const { text, background, color } = ADS[i];
    const map = drawn(512, 180, (context) => {
      context.fillStyle = background;
      context.fillRect(0, 0, 512, 180);
      context.strokeStyle = color;
      context.lineWidth = 8;
      context.strokeRect(12, 12, 488, 156);
      context.fillStyle = color;
      context.font = '900 78px "Arial Rounded MT Bold", system-ui, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(text, 256, 96, 450);
    });
    const sign = new THREE.Mesh(face, new THREE.MeshBasicMaterial({ map }));
    // The sign faces the racers who drive towards it.
    sign.rotation.y = spot.turn + Math.PI;
    sign.position.set(spot.x - Math.sin(spot.turn) * 0.3, spot.y + 6.5, spot.z - Math.cos(spot.turn) * 0.3);
    scene.add(sign);
  });
}

function addArches(scene, track, level, yAt) {
  const reach = level.halfWidth + level.shoulder + 3;
  const spots = ARCH_SPOTS.map((fraction) => {
    const p = pointAt(track, fraction * track.n);
    // Each faces the racers who drive towards it.
    return { x: p.x, y: yAt(p), z: p.z, turn: p.heading + Math.PI };
  });
  scatter(scene, ARCHES[level.id](reach), spots);
}

const chevrons = () => {
  const texture = drawn(64, 64, (context) => {
    context.fillStyle = '#ff7a1a';
    context.fillRect(0, 0, 64, 64);
    context.strokeStyle = '#ffe14d';
    context.lineWidth = 16;
    context.moveTo(-8, 56);
    context.lineTo(32, 16);
    context.lineTo(72, 56);
    context.stroke();
  });
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
};

function addPads(scene, track, pads, yAt) {
  const map = chevrons();
  const material = new THREE.MeshBasicMaterial({ map });
  for (const pad of pads) {
    const from = Math.round(pad.s) - 3;
    const offsets = [pad.offset + PAD_HALF_WIDTH, pad.offset - PAD_HALF_WIDTH];
    const geometry = ribbon(track, { from, to: from + 6, offsets: offsets.toReversed(), yAt, colorAt: () => 0xffffff });
    scene.add(Object.assign(new THREE.Mesh(geometry, material), { name: 'pad' }));
  }
  return (time) => (map.offset.y = -time * 1.2);
}

// Builds a striped wedge that rises along the track.
function addRamp(scene, track, { s, offset }, yAt) {
  const positions = [];
  const colors = [];
  const color = new THREE.Color();
  const quad = (hex, a, b, c, d) => {
    color.setHex(hex);
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 6; i++) colors.push(color.r, color.g, color.b);
  };
  const rows = 6;
  const columns = 6;
  const corner = (row, column, height) => {
    const p = pointAt(track, s + (row / rows) * RAMP_LENGTH, offset + (1 - (2 * column) / columns) * RAMP_HALF_WIDTH);
    return [p.x, yAt(p) + height, p.z];
  };
  const top = (row) => (row / rows) * RAMP_HEIGHT;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const arrow = Math.floor((row + Math.abs(column - 2.5) + 0.5) / 2) % 2;
      quad(
        arrow ? 0xffe14d : 0x33383f,
        corner(row, column, top(row)),
        corner(row, column + 1, top(row)),
        corner(row + 1, column + 1, top(row + 1)),
        corner(row + 1, column, top(row + 1)),
      );
    }
    for (const column of [0, columns]) {
      quad(0xe63946, corner(row, column, -0.5), corner(row + 1, column, -0.5), corner(row + 1, column, top(row + 1)), corner(row, column, top(row)));
    }
  }
  quad(0xc42f3b, corner(rows, 0, -0.5), corner(rows, columns, -0.5), corner(rows, columns, RAMP_HEIGHT), corner(rows, 0, RAMP_HEIGHT));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  scene.add(Object.assign(new THREE.Mesh(geometry, material), { name: 'ramp' }));
}

function addRoad(scene, track, level, theme, yAt, random) {
  const { halfWidth, floating, water } = level;
  const edge = floating ? halfWidth + level.shoulder : halfWidth;
  const inner = edge - KERB;
  const { base, worn, line, bars, stripes } = theme.road;
  const shades = [1, 0.97, 1.03, 0.985].map((shade) => (hex) => new THREE.Color(hex).multiplyScalar(shade).getHex());
  // Racers wear two darker grooves into the road, unless it has stripes.
  const across = (stripes ? Array.from({ length: stripes.length + 1 }, (_, i) => (2 * i) / stripes.length - 1) : [-1, -0.62, -0.42, -0.2, 0, 0.2, 0.42, 0.62, 1]).map((x) => x * inner);
  const road = new THREE.Mesh(
    ribbon(track, {
      offsets: across,
      yAt: yAt(ROAD_LIFT),
      colorAt: (row, column) => {
        if (stripes) return stripes[column];
        if (bars && row % 12 < 2) return bars;
        return shades[Math.floor(random() * shades.length)](column === 2 || column === 5 ? worn : base);
      },
    }),
    water
      ? new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false })
      : new THREE.MeshLambertMaterial({ vertexColors: true }),
  );
  scene.add(Object.assign(road, { name: 'road' }));

  const painted = floating ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshLambertMaterial({ vertexColors: true });
  const strip = (from, to, lift, colorAt) => scene.add(new THREE.Mesh(ribbon(track, { offsets: [from, to], yAt: yAt(lift), colorAt }), painted));
  for (const side of [-1, 1]) {
    const between = (a, b) => [side * a, side * b].sort((x, y) => x - y);
    if (theme.kerbs) strip(...between(edge, inner), ROAD_LIFT, (row) => theme.kerbs[Math.floor(row / 4) % 2]);
    if (line) strip(...between(inner - 0.3, inner - 0.7), ROAD_LIFT + 0.03, () => line);
  }
  if (line) strip(-0.2, 0.2, ROAD_LIFT + 0.03, (row) => (row % 6 < 3 ? line : null));

  // A chequered start line, and a slot for each racer on the grid.
  const columns = 12;
  scene.add(
    new THREE.Mesh(
      ribbon(track, {
        to: 2,
        offsets: Array.from({ length: columns + 1 }, (_, i) => -halfWidth + (i * 2 * halfWidth) / columns),
        yAt: yAt(ROAD_LIFT + 0.05),
        colorAt: (row, column) => ((row + column) % 2 ? 0x111111 : 0xffffff),
      }),
      new THREE.MeshBasicMaterial({ vertexColors: true }),
    ),
  );
  const bracket = { solid: [piece(box(3.4, 0.04, 0.35), 0xffffff, [0, 0, 2.6]), ...[-1.6, 1.6].map((x) => piece(box(0.3, 0.04, 1.6), 0xffffff, [x, 0, 1.9]))] };
  const slots = Array.from({ length: GRID_SLOTS }, (_, i) => {
    const { s, lane } = gridSpot(track, level, i);
    const p = pointAt(track, s, lane);
    return { x: p.x, y: yAt(ROAD_LIFT + 0.06)(p), z: p.z, turn: p.heading };
  });
  scatter(scene, bracket, slots);
}

function addBuoys(scene, track, level) {
  const buoys = { buoyRed: [], buoyWhite: [] };
  for (let s = 0; s < track.n; s += 6) {
    for (const side of [-1, 1]) {
      const p = pointAt(track, s, side * level.halfWidth);
      buoys[(s / 6) % 2 ? 'buoyRed' : 'buoyWhite'].push({ x: p.x, y: 0, z: p.z });
    }
  }
  for (const [name, spots] of Object.entries(buoys)) scatter(scene, PROPS[name], spots);
}

const FENCE_POST = ([color, cap]) => ({ solid: [piece(box(0.35, 1.9, 0.35), color, [0, 0.6, 0]), piece(ball(0.3, 5), cap, [0, 1.65, 0])] });

function addFences(scene, track, level, theme, yAt) {
  const posts = [];
  for (const side of [-1, 1]) {
    const offset = side * (level.halfWidth + level.shoulder + 1);
    scene.add(fence(track, offset, yAt, theme.fence));
    for (let s = 0; s < track.n; s += 6) {
      const p = pointAt(track, s, offset);
      posts.push({ x: p.x, y: yAt(p), z: p.z });
    }
  }
  scatter(scene, FENCE_POST(theme.fence), posts);
}

// How far props of these kinds reach beyond a tree's width, in metres.
const BULK = {
  island: 8,
  hutIsland: 10,
  lighthouse: 8,
  barn: 12,
  pyramid: 26,
  oasis: 12,
  tent: 4,
  cabin: 7,
  igloo: 5,
  asteroid: 5,
  satellite: 10,
  giantCupcake: 4,
  gingerbreadHouse: 7,
  jungleTree: 4,
  dinoNest: 4,
  shipwreck: 16,
  treasure: 3,
  crypt: 7,
  puffCloud: 5,
  miniRainbow: 16,
  skyIsland: 8,
  cloudCastle: 14,
};
const SHADOW = { lilypad: 0, coral: 0, island: 0, hutIsland: 0, lighthouse: 0, oasis: 0 };

// Returns a function that moves the plants for the time in seconds.
function addScenery(scene, track, level, theme, yAt, random) {
  const { material: swaying, setTime } = movingMaterial(SWAYING);
  const show = (name, spots) => scatter(scene, PROPS[name], spots, { name, solid: PLANTS_IN_WATER.has(name) ? swaying : SOLID });
  const verge = level.halfWidth + level.shoulder;
  const distance = (x, z) => Math.abs(locate(track, x, z).offset);
  const clear = (x, z, margin) => track.pos.every((p, i) => i % 3 || (p.x - x) ** 2 + (p.z - z) ** 2 > (verge + 7 + margin) ** 2);
  const shadows = [];
  // Large things avoid each other, and the landmark in the middle.
  const large = theme.middle ? [{ x: 0, z: 0, bulk: theme.middle }] : [];
  for (const [name, count] of Object.entries(theme.scenery).sort(([a], [b]) => (BULK[b] ?? 0) - (BULK[a] ?? 0))) {
    const bulk = BULK[name] ?? 0;
    const spots = [];
    for (let tries = 0; spots.length < count && tries < count * 40; tries++) {
      const x = (random() - 0.5) * 900;
      const z = (random() - 0.5) * 900;
      if (!clear(x, z, bulk) || large.some((other) => Math.hypot(other.x - x, other.z - z) < other.bulk + bulk + 2)) continue;
      const y = level.floating ? (random() - 0.5) * 120 : level.terrain(x, z);
      const scale = bulk > 6 ? 0.9 + random() * 0.3 : 0.7 + random() * 0.8;
      spots.push({ x, y, z, scale, turn: random() * Math.PI * 2 });
      if (bulk) large.push({ x, z, bulk });
      if (!level.floating) shadows.push({ x, z, spread: SHADOW[name] ?? scale * (bulk ? bulk * 2.4 : 8) });
    }
    show(name, spots);
  }
  if (!level.floating) addShadows(scene, level, shadows.filter(({ spread }) => spread > 0));

  for (const [name, count] of Object.entries(theme.details)) {
    const spots = [];
    while (spots.length < count) {
      const side = random() < 0.5 ? -1 : 1;
      const p = pointAt(track, random() * track.n, side * (level.halfWidth + 1.5 + random() ** 2 * 45));
      if (distance(p.x, p.z) < level.halfWidth + 1 || Math.hypot(p.x, p.z) < (theme.middle ?? 0)) continue;
      spots.push({ x: p.x, y: yAt(p), z: p.z, scale: 0.7 + random() * 0.9, turn: random() * Math.PI * 2 });
    }
    show(name, spots);
  }
  return setTime;
}

// Builds the scenery for a level. `groundY(x, z, s)` is the height a racer rides at.
export function buildWorld(level, track) {
  const theme = THEMES[level.id];
  const random = seededRandom(level.id);
  const { water } = level;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(theme.sky[0]);
  if (theme.fog) scene.fog = new THREE.Fog(theme.sky[0], theme.fog * 0.35, theme.fog);
  const bounce = new THREE.Color(theme.bounce ?? theme.ground[0]).lerp(new THREE.Color(0xffffff), 0.35);
  const { light = 1 } = theme;
  scene.add(new THREE.HemisphereLight(0xffffff, bounce, 1.7 * light));
  const sun = new THREE.DirectionalLight(theme.sun ?? 0xffffff, 2 * light);
  sun.position.copy(SUN_DIRECTION);
  scene.add(sun);

  const groundY = level.floating ? (_x, _z, s) => pointAt(track, s).y : (x, z) => level.terrain(x, z);
  const lifted = (lift) => (p) => (level.floating ? p.y : level.terrain(p.x, p.z)) + lift;
  const course = courseFor(track, level);
  const animated = [addSky(scene, theme, SUN_DIRECTION, random)];

  if (water) {
    const { material, setTime } = movingMaterial(WAVES);
    addGround(scene, level, theme, random, material);
    animated.push(setTime);
    addBuoys(scene, track, level);
  } else if (theme.caustics) {
    const { material, setTime } = movingMaterial(CAUSTICS);
    addGround(scene, level, theme, random, material);
    animated.push(setTime);
  } else if (!level.floating) addGround(scene, level, theme, random, SOLID);

  addRoad(scene, track, level, theme, lifted, random);
  addFences(scene, track, level, theme, lifted(0));
  for (const ramp of course.ramps) addRamp(scene, track, ramp, lifted(ROAD_LIFT + 0.05));
  animated.push(addPads(scene, track, course.pads, lifted(ROAD_LIFT + 0.08)));
  animated.push(addCrowd(scene, track, level, theme, lifted(0), random));
  addBendSigns(scene, track, level, lifted(0));
  addBillboards(scene, track, level, lifted(0));
  addArches(scene, track, level, lifted(0));
  const setLamps = addGantry(scene, track, level, lifted(0));
  animated.push(addScenery(scene, track, level, theme, lifted(0), random));
  animated.push(addMovers(scene, track, level));
  const weather = theme.weather ? addWeather(scene, theme.weather, random) : null;

  return {
    scene,
    groundY,
    water,
    setLamps,
    // Weather surrounds each camera, so it needs to know which one is about to draw.
    aim: (camera) => weather?.aim(camera),
    update(time) {
      for (const animate of animated) animate(time);
      weather?.setTime(time);
    },
  };
}
