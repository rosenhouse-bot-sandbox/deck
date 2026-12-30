import * as THREE from 'three';

// Flat colors, as on a printed poster: each paint has a shade, a body, a lit and sometimes a glinting ink.
export const PAINTS = {
  red: ['#8e1f22', '#cf3a2b', '#ec6a47', '#fbe0c0'],
  blue: ['#17405e', '#2b7299', '#62a9c0', '#eaf3e6'],
  yellow: ['#a9661a', '#e6a329', '#f8cb5c', '#fff6dc'],
  white: ['#a89f92', '#e6dbc4', '#fbf3e0', '#ffffff'],
  dark: ['#141a2b', '#1f2740', '#38435f'],
  chrome: ['#7e7f86', '#c9c3b4', '#f4ebd6'],
  tire: ['#12172a', '#1b2338', '#2c3650'],
  bus: ['#b66f14', '#efaa22', '#ffcb4f', '#fff1cc'],
  cream: ['#b79f7c', '#ead8b4', '#fbf0d9'],
  teal: ['#17454b', '#2c7a78', '#66afa1'],
  brick: ['#6e2a2b', '#a8402f', '#d06a47'],
  jacket: ['#17575b', '#35a093', '#7fcdb4'],
  skin: ['#7a4526', '#b4713f', '#d99a62'],
};
export const ROAD_PAINT = { yellow: '#f2b12e', cream: '#fbf0d9', slot: '#fbf0d9' };

THREE.ColorManagement.enabled = false;

// The low sun on the left throws long shadows to the right and to the back.
export const SUN = new THREE.Vector3(-0.74, 0.62, 0.3).normalize();
const color = (hex) => ({ value: new THREE.Color(hex) });

// Everything is in the transparent pass, so that the order of drawing is ours.
const base = { transparent: true, side: THREE.DoubleSide };

const vertexShader = `
  varying vec3 vNormal;
  varying vec3 vPlace;
  varying vec3 vWorld;
  void main() {
    vPlace = position;
    // The camera never turns, so its space has the directions of the world.
    vNormal = normalMatrix * normal;
    vec4 world = modelMatrix * vec4(position, 1.);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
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
      dark: color('#1b2338'),
      cream: color('#fbf0d9'),
      sun: { value: SUN },
    },
    vertexShader,
    fragmentShader: `
      varying vec3 vNormal;
      varying vec3 vPlace;
      varying vec3 vWorld;
      uniform vec3 shade, body, lit, glint, glass, shine, dark, cream, sun;
      void main() {
        ${cut}
        vec3 normal = normalize(vNormal) * (gl_FrontFacing ? 1. : -1.);
        float light = dot(normal, sun);
        float gleam = pow(max(0., dot(normal, normalize(sun + normalize(cameraPosition - vWorld)))), 60.);
        vec3 ink = light < .16 ? shade : (light < .72 ? body : lit);
        if (gleam > .55) ink = glint;
        ${detail}
        gl_FragColor = vec4(ink, 1.);
      }`,
  });
}

export const flat = (hex, options) => new THREE.MeshBasicMaterial({ ...base, color: hex, ...options });

// Throws a shadow of a shape on the road. The stencil keeps shadows that overlap from getting darker.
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
