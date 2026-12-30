const BEATS = { flash: 1, blink: 0.8 }; // Seconds.

// Returns the names of the lamps that are lit, given the times from and until which each kind is in use.
export function lamps(ranges = {}, time, clock) {
  const on = (name) => ranges[name] && time >= ranges[name][0] && time < ranges[name][1];
  const beat = (name) => (clock / BEATS[name]) % 1 < 0.5;
  const lit = [];
  if (on('brake')) lit.push('brake');
  if (on('blink') && beat('blink')) lit.push('blink');
  if (on('flash')) lit.push('sign', beat('flash') ? 'flash' : 'flop');
  return lit;
}
