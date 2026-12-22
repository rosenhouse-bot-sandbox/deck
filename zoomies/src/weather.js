import * as THREE from 'three';

// Drifting specks fill a box of this size, in metres, around each camera.
const BOX = new THREE.Vector3(70, 34, 70);

const VERTEX = `
  uniform float time;
  uniform float size;
  uniform vec3 wind;
  uniform vec3 box;
  uniform vec3 middle;
  uniform float pixels;
  varying float fade;
  void main() {
    vec3 drift = wind * time + vec3(sin(time + position.x), 0.0, cos(time * 0.8 + position.z));
    vec3 near = mod(position * box + drift - middle, box) - box / 2.0;
    vec4 seen = viewMatrix * vec4(middle + near, 1.0);
    fade = (1.0 - smoothstep(box.x / 4.0, box.x / 2.0, length(near))) * smoothstep(4.0, 12.0, -seen.z);
    gl_Position = projectionMatrix * seen;
    gl_PointSize = size * pixels / -seen.z;
  }`;
const FRAGMENT = `
  uniform vec3 color;
  varying float fade;
  void main() {
    float edge = length(gl_PointCoord - 0.5);
    if (edge > 0.5) discard;
    gl_FragColor = vec4(color, fade * 0.9);
    #include <colorspace_fragment>
  }`;

export function addWeather(scene, { color, size, count, wind }, random) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: count * 3 }, random), 3));
  const uniforms = {
    time: { value: 0 },
    size: { value: size },
    wind: { value: new THREE.Vector3(...wind) },
    box: { value: BOX },
    middle: { value: new THREE.Vector3() },
    pixels: { value: 1 },
    color: { value: new THREE.Color(color) },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false });
  const specks = new THREE.Points(geometry, material);
  specks.frustumCulled = false;
  scene.add(specks);
  return {
    setTime: (time) => (uniforms.time.value = time),
    aim(camera) {
      uniforms.middle.value.copy(camera.position);
      uniforms.pixels.value = camera.userData.pixels;
    },
  };
}
