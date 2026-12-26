import { clamp, near } from './view.js';

// The view drifts from end to end in about half a minute, however long the way is.
const DRIFT = 0.06;
const EASE = 1.5;
const FOLLOW_TIME = 8;
const FOLLOW_SPEED = 1;
const FOLLOW_EASE = 5;
// The view goes to a fish after it has shown none for this long.
const LONELY_TIME = 1.5;

// Moves the view along a tank that is wider than the screen. The view drifts from end to end, and follows a finger or a
// fish. Its place, `x`, counts from the middle of the tank, and the pipe is at the right end.
export function createLook({ reducedMotion = () => false } = {}) {
  let reach = 0;
  let width = 0;
  // From -1 at the left end to 1 at the right end.
  let part = 1;
  let speed = 0;
  let way = -1;
  let held = false;
  let pulled = 0;
  let followed = null;
  let patience = 0;
  let lonely = 0;

  function move(distance) {
    if (!reach) return;
    const next = part + distance / reach;
    part = clamp(next, -1, 1);
    if (next !== part) way = -part;
  }

  // Starts to follow the nearest fish when the view has shown none for a while.
  function findFish(swimmers, dt) {
    const wayTo = ({ x }) => Math.abs(x - look.x);
    const [nearest] = swimmers.toSorted((a, b) => wayTo(a) - wayTo(b));
    lonely = nearest && wayTo(nearest) > width ? lonely + dt : 0;
    if (lonely > LONELY_TIME) look.follow(nearest);
  }

  const look = {
    get x() {
      return part * reach;
    },
    // Takes how far the view can go to each side of the middle of the tank, and how far it shows to each side of its own.
    resize(newReach, newWidth) {
      reach = newReach;
      width = newWidth;
    },
    reset() {
      part = 1;
      speed = 0;
    },
    follow(swimmer) {
      followed = swimmer;
      patience = FOLLOW_TIME;
    },
    grab() {
      held = true;
      followed = null;
      lonely = 0;
    },
    drag(distance) {
      pulled += distance;
    },
    letGo() {
      held = false;
    },
    step(dt, swimmers) {
      if (!dt) return;
      if (held || pulled) {
        speed = near(speed, pulled / dt, 15, dt);
        way = Math.sign(speed) || way;
        move(pulled);
        pulled = 0;
        return;
      }
      patience -= dt;
      if (patience < 0) followed = null;
      if (reducedMotion()) return;
      findFish(swimmers, dt);
      if (followed) {
        const distance = clamp(followed.x, -reach, reach) - look.x;
        speed = near(speed, clamp(distance * 2, -FOLLOW_SPEED, FOLLOW_SPEED), FOLLOW_EASE, dt);
      } else speed = near(speed, way * DRIFT * reach, EASE, dt);
      move(speed * dt);
    },
  };
  return look;
}
