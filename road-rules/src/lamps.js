export const ALWAYS = [0, Infinity];
const BEATS = { flash: 1, blinkLeft: 0.8, blinkRight: 0.8 }; // Seconds.

// Returns the names of the lamps that are lit, given the times from and until which each kind is in use.
// Chains on the wheels, and a driver outside, work the same way.
export function lamps(ranges = {}, time, clock) {
  const on = (name) => ranges[name] && time >= ranges[name][0] && time < ranges[name][1];
  const beat = (name) => (clock / BEATS[name]) % 1 < 0.5;
  const lit = [];
  for (const name of ['brake', 'chains', 'outside']) if (on(name)) lit.push(name);
  for (const side of ['blinkLeft', 'blinkRight']) if (on(side) && beat(side)) lit.push(side);
  if (on('flash')) lit.push('sign', beat('flash') ? 'flash' : 'flop');
  return lit;
}
