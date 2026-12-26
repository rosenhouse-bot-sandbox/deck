const DRIFT = 0.05;
const EASE = 1.5;
const FOLLOW_TIME = 8;
const FOLLOW_SPEED = 1;

const near = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));

// Moves the view along a tank that is wider than the screen. The view drifts from end to end, and follows a finger or a
// fish. Its place, `x`, counts from the middle of the tank, and the pipe is at the right end.
export function createLook({ reducedMotion = () => false } = {}) {
  let reach = 0;
  let x = 0;
  let speed = 0;
  let way = -1;
  let held = false;
  let pulled = 0;
  let followed = null;
  let patience = 0;

  function move(distance) {
    x += distance;
    if (Math.abs(x) < reach) return;
    x = Math.sign(x) * reach;
    way = x > 0 ? -1 : 1;
    speed = 0;
  }

  return {
    get x() {
      return x;
    },
    // Takes how far the view can go to each side of the middle.
    resize(newReach) {
      const wasAtPipe = x === reach;
      reach = newReach;
      x = wasAtPipe ? reach : Math.max(-reach, Math.min(reach, x));
    },
    reset() {
      x = reach;
      speed = 0;
      pulled = 0;
      way = -1;
    },
    follow(swimmer) {
      followed = swimmer;
      patience = FOLLOW_TIME;
    },
    grab() {
      held = true;
      followed = null;
    },
    drag(distance) {
      pulled += distance;
    },
    letGo() {
      held = false;
      way = Math.sign(speed) || way;
    },
    step(dt) {
      if (held) {
        speed = near(speed, pulled / dt, 15, dt);
        move(pulled);
        pulled = 0;
        return;
      }
      patience -= dt;
      if (patience < 0) followed = null;
      if (reducedMotion()) return;
      if (followed) speed = Math.max(-FOLLOW_SPEED, Math.min(FOLLOW_SPEED, (followed.x - x) * 2));
      else speed = near(speed, way * DRIFT, EASE, dt);
      move(speed * dt);
    },
  };
}
