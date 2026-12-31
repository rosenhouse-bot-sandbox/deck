import { ALWAYS } from '../states.js';
import { DOWN, LEFT, RIGHT, leg, straight } from '../motion.js';
import { equals, hand, thing } from '../pictograms.js';
import { FAR_LANE, NEAR_LANE } from '../road.js';

const [ARRIVES, STOPPED] = [[424, NEAR_LANE], [452, NEAR_LANE]];
const BUS = [708, FAR_LANE];
const CURB = [600, 304];

export default {
  id: 'bus',
  name: 'School bus',
  title: 'What does the red car do?',
  picture: 'gorge',
  camera: 'street',
  wide: [390, 190, 396, 440],
  near: [390, 400, 396, 230],
  ask: [454, 474],
  actors: {
    bus: { model: 'bus', at: [...BUS, LEFT] },
    red: { model: 'car', color: 'red', at: [...ARRIVES, RIGHT] },
    kid: { model: 'kid', at: [...CURB, DOWN] },
  },
  intro: {
    time: 1.2,
    states: { bus: { flash: ALWAYS } },
    moves: { red: [leg(0, 1.2, straight([180, NEAR_LANE], ARRIVES), 'stop')] },
  },
  options: [
    {
      id: 'past',
      label: 'Drive past the bus',
      rest: 0.45,
      preview: 1.5,
      oops: { time: 1.15, at: [598, 470] },
      why: 'Stop! A child may cross.',
      states: { bus: { flash: ALWAYS } },
      moves: {
        red: [leg(0, 1.5, straight(ARRIVES, [920, NEAR_LANE]), 'start')],
        kid: [leg(0.1, 0.5, straight(CURB, [601, 348])), leg(0.68, 0.9, straight([601, 348], [600, 290]), 'stop')],
      },
      marks: (draw) => draw.arrow([[506, NEAR_LANE], [690, NEAR_LANE]]),
    },
    {
      id: 'before',
      label: 'Stop before the bus',
      right: true,
      rest: 1.75,
      preview: 3,
      end: 5.1,
      states: { bus: { flash: [0, 3.4] }, red: { brake: [0.1, 3.9] } },
      moves: {
        red: [leg(0, 0.8, straight(ARRIVES, STOPPED), 'stop'), leg(4, 5.7, straight(STOPPED, [930, NEAR_LANE]), 'start')],
        kid: [leg(0.5, 3, straight(CURB, [604, 498]), 'steady'), leg(3, 5.1, straight([604, 498], [616, 662]), 'steady')],
        bus: [leg(3.9, 5.7, straight(BUS, [180, FAR_LANE]), 'start')],
      },
      marks: (draw) => draw.stopBar(512, 408, 524, 458) + draw.hand(462, 500, 34),
    },
  ],
  lesson: { text: 'Red lights on a school bus? Both sides stop.', picture: thing('bus') + equals + hand },
};
