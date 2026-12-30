// The roads on the plans of the scenes: one goes from side to side, and one away from the viewer.
export const ROAD_EDGES = { left: 522, right: 658, far: 332, near: 468 };
export const LANE_WIDTH = 62;
export const [FAR_LANE, NEAR_LANE] = [367, 433];
export const [LEFT_LANE, MIDDLE, RIGHT_LANE] = [557, 590, 623];
export const STOP_LINE = 518;
// The middle of a car is here when it stops at the line.
export const AT_LINE = 588;
// These are the radii of the island, the middle of the lane, and the edge of the roundabout.
export const RING = { x: MIDDLE, y: 350, inner: 78, lane: 125, outer: 172 };
