import * as THREE from 'three';
import { SLOPE, lean } from './stance.js';
import { CREAM, INK } from './svg.js';

// Each paint has the colors [shade, body, lit, glint].
export const PAINTS = {
  red: ['#8e1f22', '#cf3a2b', '#ec6a47', '#fbe0c0'],
  blue: ['#17405e', '#2b7299', '#62a9c0', '#eaf3e6'],
  yellow: ['#a9661a', '#e6a329', '#f8cb5c', '#fff6dc'],
  white: ['#a89f92', '#e6dbc4', '#fbf3e0', '#ffffff'],
  dark: ['#141a2b', '#1f2740', '#38435f'],
  chrome: ['#7e7f86', '#c9c3b4', '#f4ebd6'],
  chain: ['#c98420', '#f2b12e', '#ffd980'],
  tire: ['#12172a', INK, '#2c3650'],
  bus: ['#b66f14', '#efaa22', '#ffcb4f', '#fff1cc'],
  cream: ['#b79f7c', '#ead8b4', CREAM],
  teal: ['#17454b', '#2c7a78', '#66afa1'],
  brick: ['#6e2a2b', '#a8402f', '#d06a47'],
  orange: ['#9c4a1a', '#e07b2e', '#f5a04a', '#ffe2b0'],
  jacket: ['#17575b', '#35a093', '#7fcdb4'],
  skin: ['#7a4526', '#b4713f', '#d99a62'],
};

THREE.ColorManagement.enabled = false;

// The low sun on the left throws long shadows to the right and to the back.
export const SUN = new THREE.Vector3(-0.74, 0.62, 0.3).normalize();
const color = (hex) => ({ value: new THREE.Color(hex) });
// The light falls on a vehicle as if it did not lean.
const upright = { value: new THREE.Matrix3().setFromMatrix4(lean()).transpose() };
const VIEWER = new THREE.Vector3(0, SLOPE, 1).normalize();
const halfway = { value: SUN.clone().add(VIEWER).normalize() };

// The transparent pass draws everything in the order of `renderOrder`.
const base = { transparent: true, side: THREE.DoubleSide };

const vertexShader = `
  varying vec3 vNormal;
  varying vec3 vPlace;
  uniform mat3 upright;
  void main() {
    vPlace = position;
    // The camera never turns, so its space has the directions of the world.
    vNormal = upright * normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

// `cut` and `detail` are GLSL. `vPlace` is a point on the vehicle, and `detail` may change the color `ink` there.
export function paint([shade, body, lit, glint = lit], { cut = '', detail = '' } = {}) {
  return new THREE.ShaderMaterial({
    ...base,
    uniforms: {
      shade: color(shade),
      body: color(body),
      lit: color(lit),
      glint: color(glint),
      glass: color('#22304a'),
      shine: color('#6fa3ac'),
      dark: color(INK),
      cream: color(CREAM),
      sun: { value: SUN },
      halfway,
      upright,
    },
    vertexShader,
    fragmentShader: `
      varying vec3 vNormal;
      varying vec3 vPlace;
      uniform vec3 shade, body, lit, glint, glass, shine, dark, cream, sun, halfway;
      void main() {
        ${cut}
        vec3 normal = normalize(vNormal) * (gl_FrontFacing ? 1. : -1.);
        float light = dot(normal, sun);
        float gleam = pow(max(0., dot(normal, halfway)), 60.);
        vec3 ink = light < .16 ? shade : (light < .72 ? body : lit);
        if (gleam > .55) ink = glint;
        ${detail}
        gl_FragColor = vec4(ink, 1.);
      }`,
  });
}

export const flat = (hex, options) => new THREE.MeshBasicMaterial({ ...base, color: hex, ...options });

// The stencil keeps shadows that overlap from getting darker.
export function shadow() {
  return new THREE.ShaderMaterial({
    ...base,
    depthTest: false,
    depthWrite: false,
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: THREE.NotEqualStencilFunc,
    stencilZPass: THREE.ReplaceStencilOp,
    uniforms: { heading: { value: 0 }, sun: { value: SUN } },
    vertexShader: `
      uniform float heading;
      uniform vec3 sun;
      void main() {
        float c = cos(heading), s = sin(heading);
        vec3 place = vec3(c * position.x + s * position.z, position.y, c * position.z - s * position.x);
        place.xz -= sun.xz / sun.y * place.y;
        place.y = 0.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 1.);
      }`,
    fragmentShader: 'void main() { gl_FragColor = vec4(.106, .137, .22, .42); }',
  });
}
