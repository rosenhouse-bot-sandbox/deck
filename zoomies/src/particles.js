import * as THREE from 'three';

// Shapes of particles, as the shader numbers them.
export const SHAPE = { puff: 0, confetti: 1, spark: 2, ring: 3 };

const CAPACITY = 3000;
// Where each value sits in the buffer: [attribute, first float, floats].
const LAYOUT = [
  ['position', 0, 3],
  ['velocity', 3, 3],
  ['tint', 6, 3],
  // Birth, life, gravity and shape.
  ['timing', 9, 4],
  // Size at birth and at death, in metres.
  ['sizes', 13, 2],
];
const STRIDE = 15;

const VERTEX = `
  uniform float time;
  uniform float pixels;
  attribute vec3 velocity;
  attribute vec3 tint;
  attribute vec4 timing;
  attribute vec2 sizes;
  varying vec3 color;
  varying float age;
  varying float shape;
  varying float turn;
  void main() {
    float seconds = time - timing.x;
    age = seconds / timing.y;
    color = tint;
    shape = timing.w;
    turn = seconds * 7.0 + position.x * 5.0;
    vec3 at = position + velocity * seconds + vec3(0.0, 0.5 * timing.z * seconds * seconds, 0.0);
    vec4 seen = viewMatrix * vec4(at, 1.0);
    gl_Position = age < 1.0 ? projectionMatrix * seen : vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = min(mix(sizes.x, sizes.y, age) * pixels / max(1.0, -seen.z), pixels * 0.5);
  }`;
const FRAGMENT = `
  varying vec3 color;
  varying float age;
  varying float shape;
  varying float turn;
  void main() {
    vec2 at = gl_PointCoord - 0.5;
    float reach = length(at) * 2.0;
    float alpha;
    float glow = 0.0;
    if (shape < 0.5) {
      alpha = 0.55 * (1.0 - smoothstep(0.2, 1.0, reach)) * (1.0 - age);
    } else if (shape < 1.5) {
      vec2 spun = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * at;
      alpha = step(abs(spun.x), 0.36) * step(abs(spun.y), 0.12 + 0.2 * abs(sin(turn * 0.7))) * (1.0 - smoothstep(0.8, 1.0, age));
    } else if (shape < 2.5) {
      alpha = (1.0 - smoothstep(0.0, 1.0, reach)) * (1.0 - age * age);
      glow = 0.8;
    } else {
      alpha = 0.8 * (1.0 - smoothstep(0.0, 0.16, abs(reach - 0.82))) * (1.0 - age);
      glow = 0.4;
    }
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * alpha, alpha * (1.0 - glow));
  }`;

// Colours and alpha are multiplied in the shader, so one draw call can hold both solid and glowing particles.
export const PREMULTIPLIED = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
};

// Particles fly on the graphics card. A new one replaces the oldest.
export function createParticles(parent) {
  const buffer = new THREE.InterleavedBuffer(new Float32Array(CAPACITY * STRIDE), STRIDE);
  buffer.setUsage(THREE.DynamicDrawUsage);
  const geometry = new THREE.BufferGeometry();
  for (const [name, first, floats] of LAYOUT) geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, floats, first));
  const uniforms = { time: { value: 0 }, pixels: { value: 1 } };
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, ...PREMULTIPLIED }));
  points.frustumCulled = false;
  points.renderOrder = 2;
  parent.add(points);
  // A life of zero keeps unused particles hidden.
  let next = 0;
  const color = new THREE.Color();

  return {
    spawn({ x, y, z, vx = 0, vy = 0, vz = 0, tint, life, size, grow = 1, gravity = 0, shape = SHAPE.puff }) {
      color.setHex(tint);
      const values = [x, y, z, vx, vy, vz, color.r, color.g, color.b, uniforms.time.value, life, gravity, shape, size, size * grow];
      buffer.array.set(values, next * STRIDE);
      next = (next + 1) % CAPACITY;
      buffer.needsUpdate = true;
    },
    advance: (dt) => (uniforms.time.value += dt),
    aim: (camera) => (uniforms.pixels.value = camera.userData.pixels),
  };
}
