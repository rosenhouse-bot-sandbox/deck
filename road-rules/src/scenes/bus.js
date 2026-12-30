import { DOWN, LEFT, RIGHT, leg, straight } from '../motion.js';
import { equals, hand, thing } from '../pictograms.js';

const STOPPED = [452, 433];

export default {
  id: 'bus',
  name: 'School bus',
  title: 'Where does the red car stop?',
  picture: 'gorge',
  camera: 'street',
  wide: [404, 96, 380, 540],
  near: [404, 400, 380, 230],
  ask: [454, 474],
  actors: {
    bus: { model: 'bus', at: [708, 367, LEFT] },
    red: { model: 'car', color: 'red', at: [424, 433, RIGHT] },
    kid: { model: 'kid', at: [600, 304, DOWN] },
  },
  intro: {
    time: 1.2,
    lights: { bus: { flash: [0, Infinity] } },
    moves: { red: [leg(0, 1.2, straight([180, 433], [424, 433]), 'stop')] },
  },
  options: [
    {
      id: 'past',
      label: 'Drive past the bus',
      rest: 0.45,
      preview: 1.5,
      oops: { time: 1.15, at: [598, 470] },
      lights: { bus: { flash: [0, Infinity] } },
      moves: {
        red: [leg(0, 1.5, straight([424, 433], [920, 433]), 'start')],
        kid: [leg(0.1, 0.5, straight([600, 304], [601, 348])), leg(0.68, 0.9, straight([601, 348], [600, 290]), 'stop')],
      },
      marks: (draw) => draw.arrow([[506, 433], [690, 433]]),
    },
    {
      id: 'before',
      label: 'Stop before the bus',
      right: true,
      rest: 1.75,
      preview: 3,
      end: 5.1,
      lights: { bus: { flash: [0, 3.4] }, red: { brake: [0.1, 3.9] } },
      moves: {
        red: [leg(0, 0.8, straight([424, 433], STOPPED), 'stop'), leg(4, 5.7, straight(STOPPED, [930, 433]), 'start')],
        kid: [leg(0.5, 3, straight([600, 304], [604, 498]), 'steady'), leg(3, 5.1, straight([604, 498], [616, 662]), 'steady')],
        bus: [leg(3.9, 5.7, straight([708, 367], [180, 367]), 'start')],
      },
      marks: (draw) => draw.stopBar(512, 408, 524, 458) + draw.hand(462, 500, 34),
    },
  ],
  lesson: { text: 'Red lights on a school bus? Both sides stop.', picture: thing('bus') + equals + hand },
};
