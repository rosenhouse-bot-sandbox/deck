const CROWD = 16;
const SMALLEST_CROWD = 8;
export const LOOP_TIME = 0.9;
const GROWTH_TIME = 0.7;
const TURN_RATE = 2.8;
const MAX_PITCH = 0.38;
const LOWEST = -0.7;
const HIGHEST = 0.78;
const SWAP_TIME = 9;
const HUNGRY_SPEED = 0.75;
const BITE = 0.1;
const FOOD_Z = 0.8;
// The mouth is this far from the middle of the fish, in lengths of the fish.
const MOUTH = 0.4;
const RUN_UP = 0.1;
const TARGET_SIZE = 0.2;
const MAX_FLAKES = 30;
const SINK = 0.16;

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const near = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));

// Fish further back look smaller. A fish's `z` is 0 at the back of the tank and 1 at the front.
export const scaleAt = (z) => 0.2 + 0.48 * z;
export const lengthOf = ({ fish, z, growth }) => fish.species.length * scaleAt(z) * growth;
const paceAt = (z) => 0.5 + 0.5 * z;

// Moves the fish in the tank. Positions are in halves of the tank's height, from its middle.
// `yaw` is 0 for a fish that faces left and π for one that faces right. A fish only ever swims forward.
export function createSchool(rng = Math.random) {
  const swimmers = [];
  const waiting = [];
  const flakes = [];
  let width = 1;
  let untilSwap = SWAP_TIME;

  // A wider tank holds more fish at once.
  const room = () => Math.max(SMALLEST_CROWD, Math.round(CROWD * width));
  const between = (low, high) => low + (high - low) * rng();

  const wander = (swimmer) => {
    swimmer.target = { x: between(-width, width) * 1.1, y: between(LOWEST + 0.1, HIGHEST - 0.1), z: rng() };
    swimmer.patience = between(4, 9);
  };

  function enter(fish, start) {
    const swimmer = {
      fish,
      x: between(-width, width),
      y: between(LOWEST, HIGHEST),
      z: rng(),
      yaw: rng() < 0.5 ? 0 : Math.PI,
      turning: 0,
      side: 1,
      pitch: 0,
      speed: fish.species.speed,
      beat: between(0, 6),
      loop: null,
      growth: 1,
      leaving: false,
      ...start,
    };
    swimmer.heading = swimmer.yaw;
    wander(swimmer);
    Object.assign(swimmer.target, start?.target);
    swimmers.push(swimmer);
    return swimmer;
  }

  function enterFromSide(fish) {
    const side = rng() < 0.5 ? -1 : 1;
    enter(fish, { x: side * (width + fish.species.length), yaw: side < 0 ? Math.PI : 0 });
  }

  const staying = () => swimmers.filter(({ leaving }) => !leaving);

  function sendAway() {
    const [swimmer] = staying();
    swimmer.leaving = true;
    swimmer.target.x = (swimmer.x < 0 ? -1 : 1) * (width + 2);
  }

  const mouthOf = (swimmer) => swimmer.x - Math.cos(swimmer.yaw) * lengthOf(swimmer) * MOUTH;

  function nearestFlake(swimmer) {
    const distance = (flake) => Math.hypot(flake.x - swimmer.x, flake.y - swimmer.y);
    return flakes.reduce((best, flake) => (best && distance(best) <= distance(flake) ? best : flake), null);
  }

  // A fish turns around only when its goal is so far behind that the turn brings the goal in front of its mouth.
  function steer(swimmer, dx, dy, room, dt) {
    const ahead = -Math.cos(swimmer.heading) * dx;
    if (ahead < -room) swimmer.heading = Math.PI - swimmer.heading;
    const turn = clamp(swimmer.heading - swimmer.yaw, -TURN_RATE * dt, TURN_RATE * dt);
    // The turn starts away from the glass or towards it, whichever has more water.
    if (turn && !swimmer.turning) swimmer.side = swimmer.z > 0.5 ? -1 : 1;
    swimmer.yaw += turn;
    swimmer.turning = near(swimmer.turning, turn / dt, 8, dt);
    if (Math.abs(swimmer.turning) < 0.01) swimmer.turning = 0;
    swimmer.pitch = near(swimmer.pitch, clamp(Math.atan2(dy, Math.max(Math.abs(dx), 0.4)), -MAX_PITCH, MAX_PITCH), 2.5, dt);
  }

  function glide(swimmer, speed, z, dt) {
    swimmer.speed = near(swimmer.speed, speed, 1.6, dt);
    const way = swimmer.speed * paceAt(swimmer.z) * dt;
    const forward = way * Math.cos(swimmer.pitch);
    swimmer.x -= Math.cos(swimmer.yaw) * forward;
    swimmer.y = clamp(swimmer.y + way * Math.sin(swimmer.pitch), LOWEST, HIGHEST);
    swimmer.z = clamp(near(swimmer.z, z, 0.45, dt) + swimmer.side * Math.sin(swimmer.yaw) * forward * 0.4, 0, 1);
    swimmer.beat += dt * (3 + (9 * swimmer.speed) / Math.sqrt(swimmer.fish.species.length));
  }

  function swim(swimmer, dt) {
    const { target, leaving, fish } = swimmer;
    const flake = leaving ? null : nearestFlake(swimmer);
    const goal = flake ?? target;
    const [dx, dy] = [goal.x - swimmer.x, goal.y - swimmer.y];
    if (flake) {
      steer(swimmer, dx, dy, lengthOf(swimmer) * MOUTH + RUN_UP, dt);
      glide(swimmer, Math.max(HUNGRY_SPEED, fish.species.speed), FOOD_Z, dt);
    } else {
      steer(swimmer, dx, dy, TARGET_SIZE, dt);
      glide(swimmer, fish.species.speed, target.z, dt);
    }
    if (swimmer.loop !== null) {
      swimmer.loop += dt / LOOP_TIME;
      if (swimmer.loop >= 1) swimmer.loop = null;
    }
    swimmer.growth = Math.min(1, swimmer.growth + dt / GROWTH_TIME);
    swimmer.patience -= dt;
    const arrived = Math.hypot(dx, dy) < TARGET_SIZE;
    if (!leaving && (arrived || swimmer.patience < 0 || Math.abs(target.x) > width * 1.1)) wander(swimmer);
  }

  function eat() {
    const eaten = [];
    for (const swimmer of swimmers) {
      const i = flakes.findIndex((flake) => Math.hypot(flake.x - mouthOf(swimmer), flake.y - swimmer.y) < BITE);
      if (i >= 0) eaten.push(...flakes.splice(i, 1));
    }
    return eaten;
  }

  function takeTurns(dt) {
    for (const swimmer of swimmers.filter(({ leaving, x, fish }) => leaving && Math.abs(x) > width + fish.species.length)) {
      swimmers.splice(swimmers.indexOf(swimmer), 1);
      waiting.push(swimmer.fish);
    }
    if (staying().length > room()) sendAway();
    if (!waiting.length) return;
    if (staying().length < room()) enterFromSide(waiting.shift());
    untilSwap -= dt;
    if (untilSwap < 0) {
      untilSwap = SWAP_TIME;
      sendAway();
    }
  }

  return {
    swimmers,
    flakes,
    // Puts a fish in the tank, or in line for it when the tank is full. A fish with a `start` always goes in.
    add(fish, start) {
      if (start || staying().length < room()) return enter(fish, start);
      waiting.push(fish);
    },
    remove(fish) {
      swimmers.splice(0, swimmers.length, ...swimmers.filter((swimmer) => swimmer.fish !== fish));
    },
    resize(newWidth) {
      width = newWidth;
    },
    feed(x, y) {
      for (let i = 0; i < 3 && flakes.length < MAX_FLAKES; i++) {
        flakes.push({ x: x + between(-0.08, 0.08), y: y + between(-0.05, 0.05), hue: Math.floor(rng() * 4) });
      }
    },
    // Returns the front fish at a point, or null. `xAt` returns where the point is at a depth `z`.
    at(xAt, y) {
      const hit = swimmers.filter((swimmer) => {
        const x = xAt(swimmer.z);
        const { width: w, height: h } = swimmer.fish.species;
        const half = lengthOf(swimmer) / 2;
        return Math.abs(x - swimmer.x) < Math.max(half, 0.12) && Math.abs(y - swimmer.y) < Math.max((half * h) / w, 0.12);
      });
      return hit.sort((a, b) => b.z - a.z)[0] ?? null;
    },
    loop(swimmer) {
      swimmer.loop ??= 0;
    },
    // Returns the flakes that were eaten.
    step(dt) {
      for (const swimmer of swimmers) swim(swimmer, dt);
      for (const flake of flakes) flake.y = Math.max(flake.y - SINK * dt, LOWEST - 0.05);
      takeTurns(dt);
      return eat();
    },
  };
}
