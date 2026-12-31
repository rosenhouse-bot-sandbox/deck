// Every scene stands on a flat plan: x to the right, y toward the viewer, z up. One unit is about 5 cm.
// Each camera looks at the plan with a shift lens, so that upright things stay upright.
// It puts them on a picture of WORLD size, where the horizon is at (x0, h0).
// `size` makes vehicles about as large in every scene.
// The road of the highway goes down beyond the crest of a hill, at y = `crest`.
// On a slope, the plan rises to the right by `grade`.
export const WORLD = { width: 1180, height: 844 };

export const CAMERAS = {
  crossing: { x0: 590, h0: 200, height: 360, focal: 473, distance: 962, size: 1 },
  street: { x0: 590, h0: 268, height: 330, focal: 520, distance: 980, size: 1.2 },
  roadside: { x0: 590, h0: 92, height: 303, focal: 886, distance: 980, size: 1 },
  circle: { x0: 590, h0: 185, height: 360, focal: 473, distance: 990, size: 1 },
  highway: { x0: 591, h0: 235, height: 204.5, focal: 800, distance: 1000, size: 1, crest: -300 },
  climb: { x0: 590, h0: 268, height: 330, focal: 520, distance: 980, size: 1.2, grade: 0.12 },
  slope: { x0: 590, h0: 268, height: 330, focal: 520, distance: 980, size: 1.2, grade: 0.2 },
};

export const groundAt = (camera, x) => (x - CAMERAS[camera].x0) * (CAMERAS[camera].grade ?? 0);

export function project(camera, x, y, z = 0) {
  const { x0, h0, height, focal, distance } = CAMERAS[camera];
  const scale = focal / (distance - y);
  return { x: x0 + (x - x0) * scale, y: h0 + (height - groundAt(camera, x) - z) * scale, scale };
}
