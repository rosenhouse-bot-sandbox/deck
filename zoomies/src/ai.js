import { angleDiff, pointAt } from './track.js';

const LOOKAHEAD = 14;
const STEER_GAIN = 2.5;
// A guided racer moves to its lane sooner than a bot, as its player waits for it.
const GUIDED_LOOKAHEAD = 6;
const GUIDED_STEER_GAIN = 4;
// Keeps a guided racer this far from the edge of the road, in metres.
const GUIDED_MARGIN = 1.5;
const PAINT_WOBBLE = 0.5;

const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

// Aims the direction of travel at a point further down the track, in the racer's lane.
function steerToLane(racer, track, lookahead, gain) {
  const target = pointAt(track, racer.s + lookahead, racer.lane);
  const wanted = Math.atan2(target.x - racer.x, target.z - racer.z);
  const error = angleDiff(wanted, racer.slide);
  return { steer: -error * gain, throttle: Math.abs(error) > 0.5 ? 0.3 : 1, brake: 0 };
}

export function botInput(racer, track) {
  const input = steerToLane(racer, track, LOOKAHEAD, STEER_GAIN);
  const wobble = PAINT_WOBBLE * Math.sin(racer.splat * 6);
  return { ...input, steer: clamp(input.steer + wobble, 1), use: racer.item !== null && racer.itemHeld > racer.useDelay };
}

// Drives for a player who only picks the lane.
export function guidedInput(racer, track) {
  const input = steerToLane(racer, track, GUIDED_LOOKAHEAD, GUIDED_STEER_GAIN);
  return { ...input, steer: clamp(input.steer, 1) };
}

// Moves a racer's lane to the right by a share of the road.
export function shiftLane(racer, share, halfWidth) {
  racer.lane = clamp(racer.lane - share * 2 * halfWidth, halfWidth - GUIDED_MARGIN);
}

// Steering help for small kids: the bot steers unless the player insists.
export function assisted(input, bot) {
  const insistence = Math.min(1, Math.abs(input.steer) * 1.5);
  return { ...input, steer: input.steer * insistence + bot.steer * (1 - insistence) };
}
