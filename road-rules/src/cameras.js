// Every scene stands on a plan: x to the right, y toward the viewer, z up. One unit is about 5 cm.
// Each camera looks at the plan with a shift lens, so that upright things stay upright.
// It puts them on a picture of WORLD size, where the horizon is at (x0, h0).
// `size` makes vehicles about as large in every scene.
// The road away from the viewer goes down beyond the crest of a hill, at y = `crest`.
// A road from side to side rises to the right by `grade`, but not within `level`.
export const WORLD = { width: 1180, height: 844 };

const CROSSING = { x0: 590, h0: 200, height: 360, focal: 473, distance: 962, size: 1 };
const STREET = { x0: 590, h0: 268, height: 330, focal: 520, distance: 980, size: 1.2 };
const HIGHWAY = { x0: 591, h0: 235, height: 204.5, focal: 800, distance: 1000, size: 1, crest: -300 };

export const CAMERAS = {
  crossing: CROSSING,
  freeway: { ...CROSSING, size: 1.2 },
  street: STREET,
  mountain: { ...STREET, grade: 0.14, level: [440, 716] },
  steep: { ...STREET, grade: 0.2 },
  roadside: { x0: 590, h0: 92, height: 303, focal: 886, distance: 980, size: 1 },
  circle: { x0: 590, h0: 185, height: 360, focal: 473, distance: 990, size: 1 },
  highway: HIGHWAY,
  desert: { ...HIGHWAY, crest: -1000 },
};

export function groundAt(camera, x) {
  const { x0, grade = 0, level: [from, to] = [x0, x0] } = CAMERAS[camera];
  return grade * (Math.min(0, x - from) + Math.max(0, x - to));
}

const WHEELBASE = 60;
export const slopeAt = (camera, x) => (groundAt(camera, x + WHEELBASE / 2) - groundAt(camera, x - WHEELBASE / 2)) / WHEELBASE;

export function project(camera, x, y, z = 0) {
  const { x0, h0, height, focal, distance } = CAMERAS[camera];
  const scale = focal / (distance - y);
  return { x: x0 + (x - x0) * scale, y: h0 + (height - groundAt(camera, x) - z) * scale, scale };
}
