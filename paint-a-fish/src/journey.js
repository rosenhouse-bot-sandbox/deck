const clamp01 = (value) => Math.max(0, Math.min(1, value));
const smooth = (value) => value * value * (3 - 2 * value);
const mix = (a, b, t) => a + (b - a) * t;
// Returns how far `time` is between two moments, from 0 to 1.
const during = (time, [from, to]) => clamp01((time - from) / (to - from));

export const PIPE_RADIUS = 0.33;
export const PIPE_Y = 0.02;
const MOUTH_SHOWS = 0.42;

const PIPE_OUT = [0, 0.6];
const TO_PIPE = [0.35, 1.45];
const THROUGH = [1.45, 2.8];
const PAN = [1.35, 2.8];
const PIPE_AWAY = [4.4, 5.2];
export const ARRIVAL = THROUGH[1];
export const JOURNEY_TIME = PIPE_AWAY[1];

// The studio, where fish get painted, is this far to the right of the tank.
export const studioAt = (width) => 2 * width + 1.4;

// Returns where everything is, `time` seconds after a painted fish at `from` leaves for the tank.
// `length` is the fish's length in the tank. The fish swims left from the studio, and the pipe hides it on the way.
export function journeyAt(time, { from, length, width }) {
  const shown = MOUTH_SHOWS * smooth(during(time, PIPE_OUT)) * (1 - smooth(during(time, PIPE_AWAY)));
  const studioMouth = studioAt(width) - width + shown;
  const tankMouth = width - shown;
  const approach = during(time, TO_PIPE) ** 2;
  const inPipe = during(time, THROUGH);
  const entry = studioMouth - length * 0.75;
  const x = inPipe ? mix(entry, tankMouth + length * 0.6, inPipe) : mix(from.x, entry, approach);
  return {
    camera: studioAt(width) * (1 - smooth(during(time, PAN))),
    pipe: { from: tankMouth, to: studioMouth, bulge: time < TO_PIPE[1] || time > ARRIVAL ? null : x },
    fish: {
      x,
      y: mix(from.y, PIPE_Y, smooth(clamp01(approach * 1.6))),
      length: mix(from.length, length, smooth(clamp01(approach * 1.3))),
    },
  };
}
