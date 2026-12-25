const CROWD = 12;
const SMALLEST_CROWD = 8;
export const LOOP_TIME = 0.9;
const TURN_RATE = 2.8;
const MAX_PITCH = 0.38;
const LOWEST = -0.62;
const HIGHEST = 0.78;
const SWAP_TIME = 9;
const HUNGRY_SPEED = 0.75;
const BITE = 0.1;
const MAX_FLAKES = 30;
const SINK = 0.16;

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const near = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));

// Fish further back look smaller. `z` is 0 at the back of the tank and 1 at the front.
export const scaleAt = (z) => 0.4 + 0.6 * z;
export const lengthOf = ({ fish, z }) => fish.species.length * scaleAt(z);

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
      leaving: false,
      ...start,
    };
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

  const mouthOf = (swimmer) => swimmer.x - Math.cos(swimmer.yaw) * lengthOf(swimmer) * 0.4;

  function nearestFlake(swimmer) {
    const distance = (flake) => Math.hypot(flake.x - swimmer.x, flake.y - swimmer.y);
    return flakes.reduce((best, flake) => (best && distance(best) <= distance(flake) ? best : flake), null);
  }

  function swim(swimmer, dt) {
    const { species } = swimmer.fish;
    const flake = swimmer.leaving ? null : nearestFlake(swimmer);
    const goal = flake ? { ...flake, z: 0.8 } : swimmer.target;
    const dx = goal.x - (flake ? mouthOf(swimmer) : swimmer.x);
    const dy = goal.y - swimmer.y;

    // A goal just above or below is no reason to turn around.
    if (Math.abs(dx) > (flake ? 0.04 : 0.15)) swimmer.heading = dx < 0 ? 0 : Math.PI;
    swimmer.heading ??= swimmer.yaw;
    const turn = clamp(swimmer.heading - swimmer.yaw, -TURN_RATE * dt, TURN_RATE * dt);
    // A turn starts away from the glass or towards it, whichever has more room.
    if (turn && !swimmer.turning) swimmer.side = swimmer.z > 0.5 ? -1 : 1;
    swimmer.yaw += turn;
    swimmer.turning = near(swimmer.turning, turn / dt, 8, dt);
    if (Math.abs(swimmer.turning) < 0.01) swimmer.turning = 0;

    swimmer.pitch = near(swimmer.pitch, clamp(Math.atan2(dy, Math.max(Math.abs(dx), 0.4)), -MAX_PITCH, MAX_PITCH), 2.5, dt);
    swimmer.speed = near(swimmer.speed, flake ? Math.max(HUNGRY_SPEED, species.speed) : species.speed, 1.6, dt);
    const forward = swimmer.speed * Math.cos(swimmer.pitch) * dt;
    swimmer.x -= Math.cos(swimmer.yaw) * forward;
    swimmer.y = clamp(swimmer.y + swimmer.speed * Math.sin(swimmer.pitch) * dt, LOWEST, HIGHEST);
    swimmer.z = clamp(near(swimmer.z, goal.z, 0.45, dt) + swimmer.side * Math.sin(swimmer.yaw) * forward * 0.4, 0, 1);
    swimmer.beat += dt * (3 + (9 * swimmer.speed) / Math.sqrt(species.length));

    if (swimmer.loop !== null) {
      swimmer.loop += dt / LOOP_TIME;
      if (swimmer.loop >= 1) swimmer.loop = null;
    }
    swimmer.patience -= dt;
    const arrived = Math.hypot(goal.x - swimmer.x, dy) < 0.2;
    if (!swimmer.leaving && (arrived || swimmer.patience < 0 || Math.abs(swimmer.target.x) > width * 1.1)) wander(swimmer);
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
    resize(newWidth) {
      width = newWidth;
    },
    feed(x, y) {
      for (let i = 0; i < 3 && flakes.length < MAX_FLAKES; i++) {
        flakes.push({ x: x + between(-0.08, 0.08), y: y + between(-0.05, 0.05), hue: Math.floor(rng() * 4) });
      }
    },
    // The front fish at a point, if any.
    at(x, y) {
      const hit = swimmers.filter((swimmer) => {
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
