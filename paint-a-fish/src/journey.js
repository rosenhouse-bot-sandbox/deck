import { GLASS, PLACES, during, homesAt, mix, smooth } from './view.js';

export const PIPE_RADIUS = 0.33;
export const PIPE_Y = 0.02;
const MOUTH_SHOWS = 0.4;
const MOUTH_HIDES = 0.15;

const PIPE_OUT = [0, 0.6];
const TO_PIPE = [0.35, 1.45];
const THROUGH = [1.45, 3.8];
const PAN = [1.15, 3.8];
const PIPE_AWAY = [5.4, 6.2];
export const ARRIVAL = THROUGH[1];
export const JOURNEY_TIME = PIPE_AWAY[1];

// The pipe leads from the studio to the main tank. All places here count from the middle of the studio, in its units.

// Returns where the pipe goes through the glass of each tank.
function holesAt(width) {
  const { studio } = homesAt(width);
  return { tank: (GLASS.tank(width).width - studio.x) / studio.size, studio: -GLASS.studio(width).width };
}

// Returns the ends of the pipe. They reach inside, by `shown` from 0 to 1, only while a fish needs them.
export function pipeAt(width, shown = 0) {
  const inside = mix(-MOUTH_HIDES, MOUTH_SHOWS, shown);
  const { tank, studio } = holesAt(width);
  return { from: tank - inside, to: studio + inside };
}

// Returns where everything is, `time` seconds after a painted fish at `from` leaves for the main tank.
// `length` is the fish's length in the pipe. The fish swims left, and the pipe hides it on the way.
export function journeyAt(time, { from, length, width }) {
  const pipe = pipeAt(width, smooth(during(time, PIPE_OUT)) * (1 - smooth(during(time, PIPE_AWAY))));
  const approach = during(time, TO_PIPE) ** 2;
  const inPipe = during(time, THROUGH);
  const entry = pipe.to - length * 0.75;
  const x = inPipe ? mix(entry, pipe.from + length * 0.6, inPipe) : mix(from.x, entry, approach);
  return {
    place: mix(PLACES.studio, PLACES.tank, during(time, PAN)),
    pipe: { ...pipe, bulge: time < TO_PIPE[1] || time > ARRIVAL ? null : x },
    fish: {
      x,
      y: mix(from.y, PIPE_Y, smooth(Math.min(1, approach * 1.6))),
      length: mix(from.length, length, smooth(Math.min(1, approach * 1.3))),
    },
  };
}
