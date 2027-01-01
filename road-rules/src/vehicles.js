import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAINTS, flat, paint, shadow } from './inks.js';
import { spline } from './motion.js';

// The models face away from the viewer (-z), and stand on y = 0.
const BALL = new THREE.SphereGeometry(1, 24, 16);
const CUBE = new THREE.BoxGeometry(1, 1, 1);
const WHEEL = new THREE.CylinderGeometry(1, 1, 1, 32).rotateZ(Math.PI / 2);
const DISC = new THREE.CircleGeometry(1, 28);
const AROUND = 48;

// Each section is [z, half width, bottom, top, squareness]. An ellipse has a squareness of 2.
function hull(sections, { along = 32, x: middle = 0, sharp = false } = {}) {
  const steps = sharp ? sections.length - 1 : along;
  const section = (i) => sections[Math.max(0, Math.min(sections.length - 1, i))];
  const at = (step) => {
    const place = (step / steps) * (sections.length - 1);
    const i = Math.min(sections.length - 2, Math.floor(place));
    return [0, 1, 2, 3, 4].map((e) => spline(...[-1, 0, 1, 2].map((n) => section(i + n)[e] ?? 2.6), place - i));
  };
  const positions = [];
  const triangles = [];
  for (let step = 0; step <= steps; step++) {
    const [z, halfWidth, low, high, square] = at(step);
    for (let i = 0; i < AROUND; i++) {
      const angle = (i / AROUND) * Math.PI * 2;
      const round = (value) => Math.sign(value) * Math.abs(value) ** (2 / square);
      positions.push(middle + round(Math.cos(angle)) * Math.max(0.1, halfWidth), (low + high) / 2 + round(Math.sin(angle)) * Math.max(0.1, (high - low) / 2), z);
    }
  }
  for (let step = 0; step < steps; step++) {
    for (let i = 0; i < AROUND; i++) {
      const [a, b] = [step * AROUND + i, step * AROUND + ((i + 1) % AROUND)];
      triangles.push(a, b, a + AROUND, b, b + AROUND, a + AROUND);
    }
  }
  for (const [step, front] of [[0, true], [steps, false]]) {
    const [z, , low, high] = at(step);
    const center = positions.length / 3;
    positions.push(middle, (low + high) / 2, z);
    for (let i = 0; i < AROUND; i++) {
      const [a, b] = [step * AROUND + i, step * AROUND + ((i + 1) % AROUND)];
      triangles.push(center, ...(front ? [b, a] : [a, b]));
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return geometry;
}

const shared = new Map();
// Paints without details are shared.
function plain(name) {
  if (!shared.has(name)) shared.set(name, paint(PAINTS[name]));
  return shared.get(name);
}

const SIDES = [-1, 1];
function builder() {
  const model = new THREE.Object3D();
  const add = (geometry, material, x = 0, y = 0, z = 0, scale = [1, 1, 1], parent = model) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(...scale);
    parent.add(mesh);
    return mesh;
  };
  const wheel = (x, z, radius = 9.5, width = 7) => {
    const axle = new THREE.Object3D();
    axle.position.set(x, radius, z);
    model.add(axle);
    const outer = (Math.sign(x) * width) / 2;
    add(WHEEL, plain('tire'), 0, 0, 0, [width, radius, radius], axle);
    add(WHEEL, plain('cream'), outer, 0, 0, [0.6, radius * 0.72, radius * 0.72], axle);
    add(WHEEL, plain('brick'), outer + Math.sign(x) * 0.4, 0, 0, [0.6, radius * 0.42, radius * 0.42], axle);
    return axle;
  };
  return { model, add, wheel };
}

// Goes over a wheel at (x, z), and is larger than life.
function chain(side, x, z) {
  const radius = 9.5;
  const parts = Array.from({ length: 9 }, (_, i) => CUBE.clone().scale(9, 3.4, 2.6).translate(0, radius + 0.8, 0).rotateX((i / 9) * Math.PI * 2));
  parts.push(new THREE.TorusGeometry(radius * 0.8, 1.1, 6, 28).rotateY(Math.PI / 2).translate(side * 4.6, 0, 0));
  return new THREE.Mesh(mergeGeometries(parts).translate(x, radius, z), plain('chain'));
}

const pane = (where, shines = 'false') => `if (${where}) ink = (${shines}) ? shine : glass;`;
const grille = (where, bars) => `if (${where}) ink = abs(fract(vPlace.x * ${bars}) - .5) < .22 ? dark : cream;`;
// Cuts the wheel out of a fender.
const arch = (z, radius) => `if (distance(vPlace.yz, vec2(9.5, ${z.toFixed(1)})) < ${radius.toFixed(1)} || vPlace.y < 5.) discard;`;

function car({ color }) {
  const { model, add, wheel } = builder();
  const inks = PAINTS[color];
  const body = [[-43, 5, 9, 20], [-40, 8.5, 7, 27], [-26, 11.5, 7, 30], [-12, 15.5, 6, 31], [2, 20, 6, 31], [20, 19.5, 6, 30], [35, 14, 7, 23], [43, 7, 8, 13]];
  add(hull(body), paint(inks, { detail: grille('vPlace.z < -41.2 && vPlace.y > 10.', '.55') }));
  const cabin = [[-13, 13, 25, 28], [-7, 16, 25, 38], [2, 17.4, 25, 45.5], [13, 17.2, 25, 45], [25, 15, 24, 37], [36, 9.5, 20, 25]];
  const windshield = pane(
    'vPlace.z < -2.5 && vPlace.y > 30.5 && vPlace.y < 42. && abs(vPlace.x) < 13.4 && abs(vPlace.x) > .9',
    'vPlace.x * .8 + vPlace.y > 38. && vPlace.x * .8 + vPlace.y < 43.',
  );
  const sideWindows = pane(
    'vPlace.y > 31. && vPlace.y < 40.6 && ((vPlace.z > 1. && vPlace.z < 8.8) || (vPlace.z > 11. && vPlace.z < 21. - (vPlace.y - 31.) * .55))',
    'vPlace.y + vPlace.z * .9 > 42. && vPlace.y + vPlace.z * .9 < 46.',
  );
  const rearWindow = pane('vPlace.z > 18. && vPlace.y > 32.5 && vPlace.y < 41. && abs(vPlace.x) < 9. && abs(vPlace.x) > .8');
  add(hull(cabin, { along: 48 }), paint(inks, { detail: windshield + sideWindows + rearWindow }));
  const fender = (x, z) => {
    const sections = [[z - 19, 2, 6, 9], [z - 16, 4.6, 5, 17], [z - 7, 6.4, 5, 23.5], [z + 2, 6.6, 5, 24], [z + 11, 5.6, 5, 17], [z + 19, 3, 5, 8]];
    add(hull(sections, { x }), paint(inks, { cut: arch(z, 10.8) }));
  };
  const front = SIDES.map((side) => wheel(side * 21, -26));
  for (const side of SIDES) {
    fender(side * 21, -26);
    fender(side * 20.5, 25);
    wheel(side * 20.5, 25);
    add(CUBE, plain('dark'), side * 21, 6, -1, [6.5, 1.8, 24]);
    add(BALL, plain('cream'), side * 14.5, 21, -38, [3.7, 3.7, 3.7]);
    add(BALL, plain(color), side * 14.5, 21, -35.6, [3.8, 3.9, 6]);
    add(BALL, flat('#8e1f22'), side * 21, 16.5, 40, [2.7, 2.7, 2.7]);
  }
  add(CUBE, plain('chrome'), 0, 9.5, 43.6, [38, 3.6, 2]);
  add(CUBE, plain('chrome'), 0, 9.5, -44, [38, 3.6, 2]);
  add(CUBE, plain('cream'), 0, 15, 42.5, [10, 5, 0.8]);
  const blinker = (side) => [[24, 21, 36], [22, 22, -40]].map(([x, y, z]) => ({ color: '#ffc23a', at: [side * x, y, z], radius: 4 }));
  const lamps = {
    brake: SIDES.map((side) => ({ color: '#ff5b3a', at: [side * 21, 17, 41], radius: 3.8 })),
    blinkLeft: blinker(-1),
    blinkRight: blinker(1),
  };
  return { model, lamps, front, chains: SIDES.map((side) => chain(side, side * 20.5, 25)) };
}

const heavyFender = (z, side, half, top) => hull([[z - 19, 2, 6, 10], [z - 14, 5, 5, 20], [z - 5, half, 5, top], [z + 4, half, 5, top], [z + 13, 6, 5, 18], [z + 21, 3, 5, 9]], { x: side });

function truck() {
  const { model, add, wheel } = builder();
  const nose = [[-60, 5, 10, 24], [-56, 9.5, 8, 32], [-44, 13, 8, 35], [-34, 18, 7, 36], [-22, 21, 7, 36], [-12, 21, 7, 36]];
  add(hull(nose), paint(PAINTS.teal, { detail: grille('vPlace.z < -58. && vPlace.y > 12.', '.55') }));
  const windows =
    pane('vPlace.z < -26. && vPlace.y > 36. && vPlace.y < 50. && abs(vPlace.x) < 16. && abs(vPlace.x) > 1.', 'vPlace.x * .8 + vPlace.y > 44. && vPlace.x * .8 + vPlace.y < 49.') +
    pane('vPlace.y > 36.5 && vPlace.y < 48.5 && vPlace.z > -26. && vPlace.z < -15.', 'vPlace.y + vPlace.z * .9 > 26. && vPlace.y + vPlace.z * .9 < 30.');
  add(hull([[-37, 15, 30, 33], [-32, 18, 30, 46], [-25, 19.4, 30, 54], [-17, 19.4, 30, 54], [-12, 19, 30, 53]]), paint(PAINTS.teal, { detail: windows }));
  const box = [[-10, 23, 14, 62, 9], [-9.4, 25, 13, 65, 9], [-7, 26, 12, 66, 9], [57, 26, 12, 66, 9], [59.4, 25, 13, 65, 9], [60, 23, 14, 62, 9]];
  const stripe = `
    if (vPlace.y > 27. && vPlace.y < 39.) ink = light < .16 ? vec3(.43, .16, .17) : vec3(.69, .27, .19);
    if (vPlace.y < 15. || (vPlace.z > 59. && abs(vPlace.x) < 1.)) ink = dark;`;
  add(hull(box, { sharp: true }), paint(PAINTS.cream, { detail: stripe }));
  for (const side of SIDES) {
    add(heavyFender(-44, side * 21, 7, 26), paint(PAINTS.dark, { cut: arch(-44, 11) }));
    wheel(side * 21, -44, 10);
    wheel(side * 22.5, 34, 10, 8);
    add(BALL, plain('cream'), side * 15.5, 29, -54, [4.6, 4.6, 4.6]);
    add(BALL, plain('dark'), side * 15.5, 29, -51.5, [4.7, 4.9, 6]);
  }
  add(CUBE, plain('chrome'), 0, 11, -61.5, [42, 3.6, 2]);
  return { model };
}

function bus() {
  const { model, add, wheel } = builder();
  const nose = [[-86, 7, 10, 26], [-82, 12, 8, 36], [-72, 16, 8, 40], [-62, 21, 8, 41], [-56, 23, 8, 41]];
  add(hull(nose), paint(PAINTS.bus, { detail: grille('vPlace.z < -84.4 && vPlace.y > 13.', '.45') }));
  const cabin = [[-64, 20, 12, 60, 4], [-61, 24, 11, 68, 4.5], [-54, 26, 11, 71, 4.5], [70, 26, 11, 71, 4.5], [78, 24.5, 11, 68, 4.5], [82, 19, 13, 60, 4]];
  const windows =
    pane(
      'vPlace.y > 41. && vPlace.y < 56. && vPlace.z > -50. && vPlace.z < 74. && fract((vPlace.z + 50.) / 15.5) > .14',
      'fract((vPlace.y + vPlace.z * .9 + 100.) / 15.5) > .62 && vPlace.y > 44.',
    ) +
    pane('vPlace.z < -58. && vPlace.y > 42. && vPlace.y < 58. && abs(vPlace.x) < 20. && abs(vPlace.x) > 1.') +
    pane('vPlace.z > 78. && vPlace.y > 42. && vPlace.y < 56. && abs(vPlace.x) < 16. && abs(vPlace.x) > 1.');
  const trim = `
    if (vPlace.z > -58. && vPlace.z < 78. && ((vPlace.y > 35.5 && vPlace.y < 38.) || (vPlace.y > 28.5 && vPlace.y < 31.))) ink = dark;
    if (vPlace.y > 66. && light >= .5) ink = vec3(1., .94, .78);`;
  add(hull(cabin, { along: 72 }), paint(PAINTS.bus, { detail: windows + trim }));
  for (const side of SIDES) {
    add(heavyFender(-68, side * 23, 7.4, 28), paint(PAINTS.dark, { cut: arch(-68, 11.4) }));
    wheel(side * 23.5, -68, 10.5);
    wheel(side * 25, 46, 10.5, 8);
    add(BALL, plain('cream'), side * 18, 32, -81, [4.8, 4.8, 4.8]);
  }
  add(CUBE, plain('dark'), 0, 11, -87, [46, 4, 2]);
  add(CUBE, plain('dark'), 0, 11, 83, [48, 4, 2]);
  const lamp = (x, z) => ({ color: '#ff4b33', at: [x, 64, z], radius: 5.6 });
  const [flash, flop] = [[lamp(-20, -60), lamp(20, 80)], [lamp(20, -60), lamp(-20, 80)]];
  for (const { at, radius } of [...flash, ...flop]) add(BALL, flat('#7a1d1f'), ...at, Array(3).fill(radius * 0.8));
  // The arm with the STOP sign faces the player, so that it can be read.
  return { model, lamps: { flash, flop }, sign: { picture: 'stop', at: [-33, 34, -44], size: 42 } };
}

// `hip` is the length of the legs, and `stretch` makes the rest longer.
// People are larger than life, so that they are seen on a small screen.
function person({ coat, hip = 17, stretch = 1 }) {
  const { model, add } = builder();
  model.scale.setScalar(1.25);
  const up = (y) => hip + (y - 17) * stretch;
  const torso = (sections) => hull(sections.map(([z, half, low, high, square]) => [z, half, up(low), up(high), square]));
  const limbs = SIDES.map((side) => {
    const leg = new THREE.Object3D();
    leg.position.set(side * 4.2, hip, 0);
    add(CUBE, plain('blue'), 0, 3 - hip * 0.59, 0, [5.4, hip * 0.82, 5.4], leg);
    add(CUBE, plain('dark'), 0, 1.6 - hip, -1.6, [6, 3.6, 9], leg);
    const arm = new THREE.Object3D();
    arm.position.set(side * 10.5, up(35), 0);
    arm.rotation.z = side * 0.22;
    add(BALL, plain(coat), 0, -7 * stretch, 0, [3.6, 9 * stretch, 3.8], arm);
    add(BALL, plain('skin'), 0, -16 * stretch, 0, [2.9, 2.9, 2.9], arm);
    model.add(leg, arm);
    return { side, leg, arm };
  });
  add(torso([[-7, 5, 15, 34, 2.4], [-5, 9.5, 14, 37, 2.6], [0, 11, 14, 38.5, 2.6], [5, 9.5, 14, 37, 2.6], [7, 5, 15, 34, 2.4]]), plain(coat));
  const head = up(38.5) + 8.5;
  add(BALL, plain('skin'), 0, head, 0, [10.4, 10.6, 10]);
  add(BALL, plain('dark'), 0, head + 2, 2, [10.9, 10, 9.4]);
  for (const side of SIDES) add(BALL, flat('#22160f'), side * 3.9, head + 0.2, -9.4, [1.35, 1.8, 1.2]);
  add(new THREE.TorusGeometry(3.4, 0.75, 8, 20, Math.PI), flat('#22160f'), 0, head - 2.4, -9.6).rotation.z = Math.PI;
  const walk = (swing) => {
    for (const { side, leg, arm } of limbs) {
      leg.rotation.x = side * swing * 0.55;
      arm.rotation.x = -side * swing * 0.7;
    }
  };
  return { model, add, torso, head, up, walk };
}

function driver() {
  const { model, add, head, walk } = person({ coat: 'yellow', hip: 21, stretch: 1.05 });
  add(BALL, plain('teal'), 0, head + 6, 0, [11.4, 8, 11]);
  add(BALL, plain('white'), 0, head + 15, 0, [4, 4, 4]);
  return { model, walk };
}

function kid({ coat = 'jacket', hat = 'red' }) {
  const { model, add, torso, head, walk } = person({ coat });
  add(torso([[6, 6, 18, 33, 3], [8, 8, 17, 36, 3], [12, 7.4, 17, 35, 3], [14, 5, 19, 31, 3]]), plain('brick'));
  add(BALL, plain(hat), 0, head + 7, 1, [11, 6.6, 10.6]);
  add(BALL, plain(hat), 0, head + 6.6, -8.5, [7.4, 1.3, 5]);
  return { model, walk };
}

const TULIPS = [['red', -5, 5], ['yellow', 0, 9], ['orange', 5, 5], ['yellow', -3, 0], ['red', 3, 1]];
function farmer() {
  const { model, add, head, up, walk } = person({ coat: 'cream', hip: 27, stretch: 1.25 });
  add(BALL, plain('yellow'), 0, head + 5, 0, [17, 1.8, 17]);
  add(BALL, plain('yellow'), 0, head + 8, 0, [9.5, 7, 9.5]);
  add(BALL, plain('teal'), 0, up(19), -10, [4, 9, 4]);
  for (const [color, x, y] of TULIPS) add(BALL, plain(color), x, up(26) + y, -12, [3.8, 4.8, 3.8]);
  return { model, walk };
}

function ambulance() {
  const { model, add, wheel } = builder();
  const nose = [[-60, 6, 9, 24], [-56, 11, 8, 32], [-44, 15, 7, 35], [-32, 19, 7, 36], [-20, 21, 7, 36]];
  add(hull(nose), paint(PAINTS.white, { detail: grille('vPlace.z < -57.6 && vPlace.y > 11.', '.55') }));
  const windows =
    pane('vPlace.z < -24. && vPlace.y > 37. && vPlace.y < 51. && abs(vPlace.x) < 17. && abs(vPlace.x) > 1.', 'vPlace.x * .8 + vPlace.y > 45. && vPlace.x * .8 + vPlace.y < 50.') +
    pane('vPlace.y > 37. && vPlace.y < 50. && vPlace.z > -23. && vPlace.z < -7.', 'vPlace.y + vPlace.z * .9 > 26. && vPlace.y + vPlace.z * .9 < 30.') +
    pane('vPlace.z > 58. && vPlace.y > 36. && vPlace.y < 50. && abs(vPlace.x) < 17. && abs(vPlace.x) > 1.');
  const cross = `
    vec2 far = abs(vec2(vPlace.z - 27., vPlace.y - 42.));
    if (vPlace.y > 17. && vPlace.y < 23.5 || abs(vPlace.x) > 18. && min(far.x, far.y) < 3.6 && max(far.x, far.y) < 11.) ink = light < .16 ? vec3(.56, .12, .13) : vec3(.81, .2, .15);`;
  const cabin = [[-36, 15, 28, 33], [-31, 19, 26, 48], [-23, 23, 12, 58, 3.4], [-12, 25, 9, 61, 4], [48, 25, 9, 61, 4], [58, 24, 9, 58, 4], [62, 20, 11, 50, 4]];
  add(hull(cabin, { along: 64 }), paint(PAINTS.white, { detail: windows + cross }));
  for (const side of SIDES) {
    add(heavyFender(-40, side * 21, 7, 25), paint(PAINTS.white, { cut: arch(-40, 11) }));
    wheel(side * 21.5, -40, 10);
    wheel(side * 23.5, 36, 10, 8);
    add(BALL, plain('cream'), side * 16, 27, -52, [4.4, 4.4, 4.4]);
  }
  add(CUBE, plain('chrome'), 0, 10, -61, [44, 3.6, 2]);
  const beacon = (z) => [{ color: '#ff4b33', at: [0, 65, z], radius: 6.4 }];
  const lamps = { flash: beacon(-14), flop: beacon(46) };
  for (const [{ at, radius }] of Object.values(lamps)) add(BALL, flat('#a3201f'), ...at, Array(3).fill(radius * 0.8));
  return { model, lamps };
}

// The engine comes first, and pulls its tender and three coaches.
const COACHES = [-102, 92, 286];
const COACH = 186;
const SMOKE = [[106, -420, 13], [118, -396, 19], [126, -360, 24], [130, -314, 20], [132, -276, 13]];

function train() {
  const { model, add } = builder();
  const inkIn = (where, [r, g, b]) => `if (${where}) ink = vec3(${r}, ${g}, ${b}) * (light < .16 ? .66 : (light < .72 ? 1. : 1.12));`;
  // An orange stripe on red, below a dark roof.
  const stripes = (low, high) =>
    inkIn('vPlace.y < 70.', [0.74, 0.21, 0.16]) +
    inkIn(`vPlace.y > ${low}. && vPlace.y < ${high}.`, [0.91, 0.5, 0.18]) +
    `if (min(abs(vPlace.y - ${low}.), abs(vPlace.y - ${high}.)) < 1.2) ink = cream;`;
  const wheels = (radius, places) => {
    for (const z of places) {
      for (const side of SIDES) {
        add(WHEEL, plain('dark'), side * 24, radius, z, [6, radius, radius]);
        add(WHEEL, plain('chrome'), side * 27.4, radius, z, [0.8, radius * 0.62, radius * 0.62]);
      }
    }
  };
  const coach = (front) => {
    const [from, to] = [front + 12, front + COACH - 12].map((z) => z.toFixed(1));
    const windows = pane(
      `vPlace.y > 46. && vPlace.y < 64. && vPlace.z > ${from} && vPlace.z < ${to} && fract((vPlace.z - ${from}) / 20.25) > .2`,
      'fract((vPlace.y + vPlace.z * .9 + 600.) / 20.25) > .66',
    );
    const box = [[front, 27, 20, 84, 6], [front + 3, 29, 20, 88, 6], [front + COACH - 3, 29, 20, 88, 6], [front + COACH, 27, 20, 84, 6]];
    add(hull(box, { sharp: true }), paint(PAINTS.dark, { detail: stripes(42, 68) + windows }));
    wheels(10, [18, 42, COACH - 42, COACH - 18].map((z) => front + z));
  };

  const nose = 'if (vPlace.z < -458.) ink = light < .16 ? vec3(.5) : (light < .72 ? vec3(.8, .78, .72) : cream);';
  const cab = pane('vPlace.z > -274. && vPlace.z < -236. && vPlace.y > 62. && vPlace.y < 82. && abs(vPlace.z + 255.) > 1.5');
  const engine = [[-480, 7, 38, 60, 2.4], [-476, 15, 28, 72, 2.4], [-466, 22, 22, 80, 2.6], [-450, 26, 20, 85, 3], [-430, 27, 20, 87, 3], [-292, 27, 20, 87, 3], [-284, 29, 20, 93, 5], [-214, 29, 20, 93, 5], [-210, 28, 22, 91, 5]];
  const tender = [[-202, 28, 20, 82, 6], [-200, 29, 20, 84, 6], [-112, 29, 20, 84, 6], [-110, 28, 20, 82, 6]];
  add(hull(engine, { along: 120 }), paint(PAINTS.dark, { detail: stripes(44, 58) + nose + cab }));
  add(hull(tender, { sharp: true }), paint(PAINTS.dark, { detail: stripes(44, 58) }));
  add(BALL, plain('cream'), 0, 66, -478, [6.5, 6.5, 5]);
  add(WHEEL, plain('dark'), 0, 90, -430, [16, 9, 9]);
  wheels(17, [-398, -361, -324]);
  for (const side of SIDES) add(CUBE, plain('chrome'), side * 28.4, 17, -361, [1.6, 3.4, 82]);
  wheels(10, [-448, -428, -272, -246, -186, -164, -148, -126]);
  COACHES.forEach(coach);
  for (const [y, z, size] of SMOKE) add(BALL, plain('cream'), 0, y, z, [size * 0.8, size * 0.72, size * 1.3]);
  return { model };
}

// The arm of a gate is down until it is `raised`.
const RAISED = 1.4;
function gate() {
  const { model, add } = builder();
  add(CUBE, plain('chrome'), 0, 58, 0, [6, 116, 6]);
  add(CUBE, plain('dark'), 0, 10, 0, [15, 20, 14]);
  for (const side of SIDES) {
    add(CUBE, plain('dark'), 0, 114, 4, [72, 17, 1]).rotation.z = side * 0.72;
    add(CUBE, plain('white'), 0, 114, 5, [68, 13, 1]).rotation.z = side * 0.72;
  }
  add(CUBE, plain('dark'), 0, 72, 3, [38, 6, 4]);
  const lamp = (x) => [{ color: '#ff4b33', at: [x, 72, 8], radius: 10 }];
  const lamps = { flash: lamp(-19), flop: lamp(19) };
  for (const [{ at: [x, y] }] of Object.values(lamps)) {
    add(BALL, plain('dark'), x, y, 4, [15, 15, 2]);
    add(BALL, flat('#7a1d1f'), x, y, 6, [9.5, 9.5, 1]);
  }
  const arm = new THREE.Object3D();
  arm.position.set(0, 27, 4);
  for (let i = 0; i < 6; i++) add(CUBE, plain(i % 2 ? 'white' : 'red'), -14 - i * 14, 0, 0, [14, 11, 5], arm);
  add(CUBE, plain('dark'), 11, 0, 0, [16, 15, 8], arm);
  return { model, lamps, arm };
}

function tractor() {
  const { model, add } = builder();
  add(hull([[-40, 6, 16, 32], [-38, 8.5, 14, 36], [-10, 9, 14, 37], [2, 11, 12, 36], [6, 8, 13, 30]]), plain('red'));
  add(CUBE, plain('dark'), 0, 18, 12, [12, 14, 26]);
  add(CUBE, plain('dark'), 0, 9, -38, [22, 4, 4]);
  for (const side of SIDES) {
    add(WHEEL, plain('tire'), side * 25, 21, 12, [13, 21, 21]);
    add(WHEEL, plain('cream'), side * 32, 21, 12, [0.8, 10, 10]);
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * Math.PI * 2;
      add(CUBE, plain('dark'), side * 25, 21 + Math.sin(angle) * 20.6, 12 + Math.cos(angle) * 20.6, [13.6, 3, 4]).rotation.x = -angle;
    }
    add(WHEEL, plain('tire'), side * 12, 9, -36, [6, 9, 9]);
    add(hull([[-8, 5, 40, 42.5, 4], [12, 6, 43, 46, 4], [30, 5, 38, 40.5, 4]], { x: side * 24 }), plain('red'));
  }
  add(CUBE, plain('dark'), 0, 27, 22, [17, 3, 13]);
  add(hull([[12, 6, 28, 46], [18, 9, 28, 50], [25, 6, 28, 46]]), plain('blue'));
  add(BALL, plain('skin'), 0, 57, 18, [6.6, 7.6, 7]);
  add(BALL, plain('yellow'), 0, 61, 18, [13, 1.8, 13]);
  add(BALL, plain('yellow'), 0, 63.5, 18, [7, 6, 7]);
  const triangle = (radius) => new THREE.CylinderGeometry(radius, radius, 0.6, 3).rotateX(Math.PI / 2);
  add(triangle(12.5), flat('#a3201f'), 0, 25, 34);
  add(triangle(8.2), flat('#ff8a2b'), 0, 25, 34.6);
  return { model };
}

const MODELS = { car, truck, bus, kid, farmer, driver, tractor, ambulance, train, gate };

// The model becomes one geometry, which only has to look right as a shadow.
function silhouette(model) {
  model.updateMatrixWorld(true);
  const parts = [];
  model.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    for (const name of Object.keys(geometry.attributes)) if (name !== 'position') geometry.deleteAttribute(name);
    parts.push(geometry.applyMatrix4(mesh.matrixWorld));
  });
  return mergeGeometries(parts);
}

function lampOf({ color, at, radius }) {
  const lamp = new THREE.Object3D();
  const disc = (size, options) => {
    const mesh = new THREE.Mesh(DISC, flat(options.color ?? color, { depthTest: false, depthWrite: false, ...options }));
    mesh.scale.setScalar(size);
    lamp.add(mesh);
  };
  disc(radius * 2.5, { opacity: 0.38 });
  disc(radius, {});
  disc(radius * 0.45, { color: '#fff3d0' });
  lamp.userData.at = new THREE.Vector3(...at);
  return lamp;
}

// `place` moves the `body`, and the `shadow` on the `ground`. `lit` names the lamps and chains that are on. `steer` turns the front wheels to the right, in degrees.
export function createVehicle({ model: kind, ...details }, pictures) {
  const { model, lamps = {}, sign, walk, arm, front = [], chains = [] } = MODELS[kind](details);
  const body = new THREE.Group();
  const cast = new THREE.Mesh(silhouette(model), shadow());
  cast.frustumCulled = false;
  body.add(model);
  if (arm) model.add(arm);
  if (chains.length) model.add(...chains);
  for (const group of [body, cast]) group.matrixAutoUpdate = false;

  // Lamps and signs face the player, so they do not turn with the model.
  const facing = Object.entries(lamps).flatMap(([name, list]) => list.map((lamp) => Object.assign(lampOf(lamp), { name })));
  if (sign) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(sign.size, sign.size), flat('#ffffff', { map: pictures[sign.picture], depthTest: false, depthWrite: false }));
    plane.name = 'sign';
    plane.userData.at = new THREE.Vector3(...sign.at);
    facing.push(plane);
  }
  if (facing.length) body.add(...facing);

  return {
    body,
    shadow: cast,
    isPerson: Boolean(walk),
    place(matrix, heading, { ground = matrix, lit = [], swing = 0, raised = 0, steer = 0 } = {}) {
      const turned = (-heading * Math.PI) / 180;
      body.matrix.copy(matrix);
      cast.matrix.copy(ground);
      model.rotation.y = turned;
      cast.material.uniforms.heading.value = turned;
      walk?.(swing);
      if (arm) arm.rotation.z = -raised * RAISED;
      for (const axle of front) axle.rotation.y = (-steer * Math.PI) / 180;
      for (const each of chains) each.visible = lit.includes('chains');
      if (kind === 'driver') model.visible = cast.visible = lit.includes('outside');
      for (const each of facing) {
        each.position.copy(each.userData.at).applyAxisAngle(THREE.Object3D.DEFAULT_UP, turned);
        each.visible = lit.includes(each.name);
      }
    },
  };
}
