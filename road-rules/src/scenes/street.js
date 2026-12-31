import { LEFT, RIGHT, curve, leg, part, straight } from '../motion.js';
import { equals, first, thing } from '../pictograms.js';
import { FAR_LANE, NEAR_LANE } from '../road.js';

const [ARRIVES, STOPPED] = [[452, NEAR_LANE], [470, NEAR_LANE]];
const BLUE = [756, FAR_LANE];
const PARKED = [604, 446];
const goesAround = curve([STOPPED, [510, 412], [546, 376], [590, FAR_LANE], [650, FAR_LANE], [700, 384], [736, 424], [780, NEAR_LANE]]);
const arrowAround = (draw, from) => draw.arrow([[from, 424], ...draw.bend([from + 8, 414], [554, FAR_LANE], [600, FAR_LANE]), [668, FAR_LANE]]);

export default {
  id: 'street',
  name: 'Parked car',
  title: 'What does the red car do?',
  picture: 'butte',
  camera: 'street',
  wide: [378, 110, 438, 545],
  near: [378, 405, 438, 250],
  ask: [574, 474],
  actors: {
    blue: { model: 'car', color: 'blue', at: [...BLUE, LEFT] },
    yellow: { model: 'car', color: 'yellow', at: [...PARKED, RIGHT] },
    red: { model: 'car', color: 'red', at: [...ARRIVES, RIGHT] },
  },
  intro: {
    time: 1.4,
    moves: {
      red: [leg(0, 1.4, straight([200, NEAR_LANE], ARRIVES), 'stop')],
      blue: [leg(0, 1.4, straight([1000, FAR_LANE], BLUE), 'stop')],
    },
  },
  options: [
    {
      id: 'go',
      label: 'Drive around the parked car now',
      rest: 0.1,
      preview: 1.7,
      oops: { time: 1.5, at: [600, 440], with: ['blue'] },
      why: 'Your side is blocked. Wait!',
      moves: {
        red: [leg(0, 0.4, straight(ARRIVES, STOPPED), 'steady'), leg(0.4, 1.5, part(goesAround, 0, 0.28), 'stop')],
        blue: [leg(0, 1.5, straight(BLUE, [644, FAR_LANE]), 'stop')],
      },
      marks: (draw) => arrowAround(draw, 508),
    },
    {
      id: 'wait',
      label: 'Let the blue car pass, then drive around the parked car',
      right: true,
      rest: 0.6,
      preview: 4.2,
      end: 5,
      states: { red: { brake: [0.1, 2.4], blinkLeft: [1.6, 3.4] } },
      moves: {
        red: [leg(0, 0.5, straight(ARRIVES, STOPPED), 'stop'), leg(2.5, 5, goesAround)],
        blue: [leg(0.3, 2.6, straight(BLUE, [-300, FAR_LANE]))],
      },
      marks: (draw) => draw.stopBar(524, 406, 534, 460) + draw.hand(529, 508, 26) + draw.first(756, 470),
    },
  ],
  lesson: { text: 'Is your side blocked? Other cars go first.', picture: thing('car-yellow') + equals + first('car-blue') },
};
