import * as THREE from 'three';
import { SOLID, blob, fuse, piece, ring, softSpot } from './shapes.js';

// The overview camera looks down from above the clouds, so it does not see this layer.
export const HIGH_UP = 2;

const DOME = 1500;
const CLOUD_DRIFT = 0.004;
const unlit = (more) => new THREE.MeshBasicMaterial({ fog: false, ...more });

function addDome(scene, [horizon, middle, zenith]) {
  const geometry = new THREE.SphereGeometry(DOME, 24, 32);
  const { position } = geometry.attributes;
  const stops = [horizon, middle, zenith].map((hex) => new THREE.Color(hex));
  const color = new THREE.Color();
  const colors = [];
  for (let i = 0; i < position.count; i++) {
    const up = Math.max(0, position.getY(i) / DOME);
    if (up < 0.2) color.lerpColors(stops[0], stops[1], up / 0.2);
    else color.lerpColors(stops[1], stops[2], (up - 0.2) / 0.8);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const dome = new THREE.Mesh(geometry, unlit({ vertexColors: true, side: THREE.BackSide, depthWrite: false }));
  dome.renderOrder = -2;
  scene.add(dome);
}

function glow(color, scale, opacity) {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: softSpot(), color, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
  );
  sprite.scale.setScalar(scale);
  sprite.renderOrder = -1;
  return sprite;
}

function addSun(scene, color, direction) {
  const at = direction.clone().setLength(DOME * 0.9);
  for (const [scale, opacity] of [
    [900, 0.45],
    [260, 1],
  ]) {
    const sprite = glow(color, scale, opacity);
    sprite.position.copy(at);
    scene.add(sprite);
  }
}

// A ring of hills that fades into the haze at its foot.
function addRidge(scene, { color, height, flat, snow }, radius, haze, random) {
  const segments = 90;
  const peaks = Array.from({ length: segments }, (_, i) => {
    const wave = 0.55 + 0.25 * Math.sin(i * 0.42) + 0.2 * Math.sin(i * 1.13 + radius);
    const rough = wave + (random() - 0.5) * 0.35;
    return height * Math.max(0.15, flat ? Math.round(rough * 3) / 3 : rough);
  });
  const foot = new THREE.Color(haze);
  const positions = [];
  const colors = [];
  const at = (i, y) => {
    const a = (i / segments) * Math.PI * 2;
    return [Math.cos(a) * radius, y, Math.sin(a) * radius];
  };
  const corner = (point, tint) => {
    positions.push(...point);
    colors.push(tint.r, tint.g, tint.b);
  };
  for (let i = 0; i < segments; i++) {
    const [a, b] = [peaks[i], peaks[(i + 1) % segments]];
    const face = new THREE.Color(color).multiplyScalar(0.9 + random() * 0.2);
    const top = snow ? new THREE.Color(0xffffff) : face;
    corner(at(i, -15), foot);
    corner(at(i + 1, -15), foot);
    corner(at(i + 1, b), top);
    corner(at(i, -15), foot);
    corner(at(i + 1, b), face);
    corner(at(i, a), top);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  scene.add(new THREE.Mesh(geometry, unlit({ vertexColors: true, side: THREE.DoubleSide })));
}

// Colours each face white if it looks up, through to `tint` if it looks down.
function shadeUndersides(geometry, tint) {
  const { position, color } = geometry.attributes;
  const face = new THREE.Triangle();
  const normal = new THREE.Vector3();
  const shade = new THREE.Color();
  for (let i = 0; i < position.count; i += 3) {
    face.setFromAttributeAndIndices(position, i, i + 1, i + 2).getNormal(normal);
    shade.setHex(tint).lerp(new THREE.Color(0xffffff), 0.35 + 0.6 * ((normal.y + 1) / 2));
    for (let j = i; j < i + 3; j++) color.setXYZ(j, shade.r, shade.g, shade.b);
  }
}

function addClouds(scene, { clouds: count, sky: [, tint], light = 1 }, random) {
  const geometry = fuse(
    [
      [0, 0, 0, 14],
      [15, -2, 3, 10],
      [-15, -3, -2, 11],
      [6, 5, -4, 10],
      [27, -5, 0, 6],
    ].map(([x, y, z, size]) => piece(blob(size), 0xffffff, [x, y, z], { stretch: [1.3, 0.62, 1] })),
  );
  shadeUndersides(geometry, tint);
  const clouds = new THREE.InstancedMesh(geometry, unlit({ vertexColors: true, color: new THREE.Color().setScalar(light) }), count);
  const matrix = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  for (let i = 0; i < count; i++) {
    const a = random() * Math.PI * 2;
    const distance = 380 + random() * 420;
    turn.setFromAxisAngle(new THREE.Vector3(0, 1, 0), random() * Math.PI);
    matrix.compose(
      new THREE.Vector3(Math.cos(a) * distance, 120 + random() * 110, Math.sin(a) * distance),
      turn,
      new THREE.Vector3().setScalar(0.8 + random() * 1.3),
    );
    clouds.setMatrixAt(i, matrix);
  }
  clouds.layers.set(HIGH_UP);
  scene.add(clouds);
  return clouds;
}

// The moon hangs low, where racers can see it.
const MOONRISE = new THREE.Vector3(0.8, 0.32, 0.5);

function addMoon(scene, color) {
  const spots = [[-0.4, 0.3, 0.2], [0.3, 0.45, 0.14], [0.15, -0.35, 0.24], [-0.35, -0.3, 0.1], [0.55, -0.05, 0.12]];
  const moon = new THREE.Mesh(
    fuse([
      piece(new THREE.CircleGeometry(1, 40), color),
      ...spots.map(([x, y, size], i) => piece(new THREE.CircleGeometry(size, 20), new THREE.Color(color).multiplyScalar(0.86).getHex(), [x, y, 0.001 * (i + 1)])),
    ]),
    unlit({ vertexColors: true }),
  );
  moon.scale.setScalar(120);
  moon.position.copy(MOONRISE).setLength(DOME * 0.88);
  moon.lookAt(0, 0, 0);
  scene.add(Object.assign(moon, { name: 'moon' }));
}

function addStars(scene, random) {
  const stars = { small: [], large: [] };
  for (let i = 0; i < 3000; i++) {
    const v = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).setLength(DOME * 0.9);
    stars[i % 12 ? 'small' : 'large'].push(v.x, v.y, v.z);
  }
  for (const [positions, size, color] of [
    [stars.small, 2, 0xcfd8ff],
    [stars.large, 4, 0xfff3d0],
  ]) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const points = new THREE.Points(geometry, new THREE.PointsMaterial({ color, size, sizeAttenuation: false, fog: false }));
    scene.add(Object.assign(points, { name: 'stars' }));
  }
}

function addSpace(scene, random) {
  // Nebulae: soft clouds of light, strung along a band.
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + random() * 0.3;
    const cloud = glow([0xff3df2, 0x4a5bff, 0x00c8d8, 0x9b3dff][i % 4], 500 + random() * 600, 0.16);
    cloud.position.set(Math.cos(a) * 1200, Math.sin(a * 2) * 420 + (random() - 0.5) * 260, Math.sin(a) * 1200);
    scene.add(cloud);
  }

  return [
    { colors: [0xff9f5a, 0xffc07a, 0xe0783c], radius: 70, at: [-420, 120, -380] },
    { colors: [0x6fd3ff, 0x9be4ff, 0x4fb0e8], radius: 45, at: [480, -60, 260] },
    { colors: [0xc58bff, 0xd9b0ff, 0xa665ea], radius: 30, at: [80, 200, 520] },
    { colors: [0x7be08a, 0xb6f0a8, 0x4fb56a], radius: 55, at: [-300, -160, 480] },
  ].map(({ colors, radius, at }) => {
    // Bands of colour around the planet.
    const sphere = new THREE.SphereGeometry(radius, 26, 18).toNonIndexed();
    const { position } = sphere.attributes;
    const tints = [];
    for (let i = 0; i < position.count; i += 3) {
      const y = (position.getY(i) + position.getY(i + 1) + position.getY(i + 2)) / 3 / radius;
      const color = new THREE.Color(colors[Math.floor((y + 1) * 5) % colors.length]);
      for (let j = 0; j < 3; j++) tints.push(color.r, color.g, color.b);
    }
    sphere.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
    const planet = new THREE.Mesh(sphere, SOLID);
    planet.position.set(...at);
    const tilt = 1.2 + random() * 0.6;
    for (const scale of [1.55, 1.8]) {
      const halo = new THREE.Mesh(ring(radius * scale, radius * 0.07, 48), new THREE.MeshBasicMaterial({ color: colors[1], transparent: true, opacity: 0.45 }));
      halo.scale.z = 0.1;
      halo.rotation.x = tilt;
      planet.add(halo);
    }
    scene.add(planet);
    return planet;
  });
}

// Adds everything far away. Returns a function that moves it for the time in seconds.
export function addSky(scene, theme, sunDirection, random) {
  addDome(scene, theme.sky);
  if (theme.sun) addSun(scene, theme.sun, sunDirection);
  theme.ridges.forEach((ridge, i) => addRidge(scene, ridge, 640 + i * 90, theme.sky[0], random));
  const clouds = theme.clouds ? addClouds(scene, theme, random) : null;
  if (theme.moon) addMoon(scene, theme.moon);
  if (theme.moon || theme.space) addStars(scene, random);
  const planets = theme.space ? addSpace(scene, random) : [];
  return (time) => {
    if (clouds) clouds.rotation.y = time * CLOUD_DRIFT;
    for (const planet of planets) planet.rotation.y = time * 0.03;
  };
}
