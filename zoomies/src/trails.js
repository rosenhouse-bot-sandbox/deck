import * as THREE from 'three';
import { PREMULTIPLIED } from './particles.js';

const QUADS = 1400;
const CORNERS = 6;
const STEP = 1.4;
const LIFE = 3.5;

const VERTEX = `
  uniform float time;
  attribute vec3 tint;
  attribute float birth;
  varying vec3 color;
  varying float age;
  void main() {
    color = tint;
    age = (time - birth) / ${LIFE.toFixed(1)};
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }`;
const FRAGMENT = `
  uniform float opacity;
  uniform float glow;
  varying vec3 color;
  varying float age;
  void main() {
    float alpha = opacity * (1.0 - age);
    if (alpha <= 0.0) discard;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * alpha, alpha * (1.0 - glow));
  }`;

// Draws the marks that racers leave behind: tyre tracks, wakes or streaks of light. They fade.
// `lines` are the marks of one vehicle, as { across, width } in metres.
export function createTrails(parent, { lines, opacity, glow = 0 }) {
  const attribute = (floats) => new THREE.Float32BufferAttribute(new Float32Array(QUADS * CORNERS * floats), floats).setUsage(THREE.DynamicDrawUsage);
  const geometry = new THREE.BufferGeometry();
  const position = attribute(3);
  const tint = attribute(3);
  const birth = attribute(1);
  birth.array.fill(-LIFE);
  geometry.setAttribute('position', position);
  geometry.setAttribute('tint', tint);
  geometry.setAttribute('birth', birth);
  const uniforms = { time: { value: 0 }, opacity: { value: opacity }, glow: { value: glow } };
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide, ...PREMULTIPLIED }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  parent.add(mesh);
  let next = 0;
  const color = new THREE.Color();
  const last = new Map();

  const addQuad = ([a, b], [c, d], hex) => {
    color.setHex(hex);
    [a, b, d, a, d, c].forEach((corner, i) => {
      const at = next * CORNERS + i;
      position.setXYZ(at, ...corner);
      tint.setXYZ(at, color.r, color.g, color.b);
      birth.setX(at, uniforms.time.value);
    });
    next = (next + 1) % QUADS;
    for (const each of [position, tint, birth]) each.needsUpdate = true;
  };

  return {
    advance: (dt) => (uniforms.time.value += dt),
    // Extends the marks of racer `id` to { x, y, z, heading }.
    mark(id, { x, y, z, heading }, hex) {
      const before = last.get(id);
      if (before && Math.hypot(x - before.x, z - before.z) < STEP) return;
      const edges = lines.map(({ across, width }) =>
        [-0.5, 0.5].map((half) => [x + Math.cos(heading) * (across + half * width), y, z - Math.sin(heading) * (across + half * width)]),
      );
      // After a reset the racer is far from its last mark.
      if (before && Math.hypot(x - before.x, z - before.z) < STEP * 4) edges.forEach((edge, i) => addQuad(before.edges[i], edge, hex));
      last.set(id, { x, z, edges });
    },
    // Ends the marks of racer `id`, as when it takes off.
    lift: (id) => last.delete(id),
  };
}
