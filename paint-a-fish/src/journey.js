import { FRAME, VIEWS, during, mix, smooth, studioAt, studioGlass, tankGlass, viewBetween } from './view.js';

export const PIPE_RADIUS = 0.33;
export const PIPE_Y = 0.02;
const MOUTH_SHOWS = 0.4;
const MOUTH_HIDES = 0.15;

const PIPE_OUT = [0, 0.6];
const TO_PIPE = [0.35, 1.45];
const THROUGH = [1.45, 3.3];
const PAN = [1.3, 3.3];
const PIPE_AWAY = [4.9, 5.7];
export const ARRIVAL = THROUGH[1];
export const JOURNEY_TIME = PIPE_AWAY[1];

// The pipe joins the tank and the studio. Its ends reach inside, by `shown` from 0 to 1, only while a fish needs them.
export function pipeAt(width, shown = 0) {
  const inside = mix(-MOUTH_HIDES, MOUTH_SHOWS, shown);
  const [tank, studio] = [tankGlass(width), studioGlass(width)];
  return { from: tank.width - inside, to: studio.x - studio.width + inside };
}

// Returns the part of the pipe that is outside of both, from frame to frame.
export function openPipeAt(width) {
  const [tank, studio] = [tankGlass(width), studioGlass(width)];
  return { from: tank.width + FRAME, to: studio.x - studio.width - FRAME };
}

// Returns where everything is, `time` seconds after a painted fish leaves for the tank. The fish starts at `from`, which
// counts from the middle of the studio. `length` is the fish's length in the tank. The fish swims left from the studio, and the pipe hides it on the way.
export function journeyAt(time, { from, length, width }) {
  const pipe = pipeAt(width, smooth(during(time, PIPE_OUT)) * (1 - smooth(during(time, PIPE_AWAY))));
  const approach = during(time, TO_PIPE) ** 2;
  const inPipe = during(time, THROUGH);
  const entry = pipe.to - length * 0.75;
  const x = inPipe ? mix(entry, pipe.from + length * 0.6, inPipe) : mix(studioAt(width) + from.x, entry, approach);
  return {
    view: viewBetween(VIEWS.studio, VIEWS.tank, during(time, PAN), width),
    pipe: { ...pipe, bulge: time < TO_PIPE[1] || time > ARRIVAL ? null : x },
    fish: {
      x,
      y: mix(from.y, PIPE_Y, smooth(Math.min(1, approach * 1.6))),
      length: mix(from.length, length, smooth(Math.min(1, approach * 1.3))),
    },
  };
}
