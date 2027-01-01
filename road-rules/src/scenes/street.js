import { LEFT, RIGHT, curve, leg, part, straight } from '../motion.js';
import { equals, first, thing } from '../pictograms.js';
import { FAR_LANE } from '../road.js';

const NEAR = 424;
const [ARRIVES, STOPPED] = [[442, NEAR], [456, NEAR]];
const BLUE = [764, FAR_LANE];
const PARKED = [620, 450];
const goesAround = curve([STOPPED, [494, 414], [544, 386], [600, FAR_LANE], [660, FAR_LANE], [716, 384], [766, 412], [800, NEAR]]);

export default {
  id: 'street',
  name: 'Parked car',
  title: 'What does the red car do?',
  picture: 'butte',
  camera: 'street',
  wide: [378, 110, 438, 545],
  near: [378, 405, 438, 250],
  ask: [560, 380],
  actors: {
    blue: { model: 'car', color: 'blue', at: [...BLUE, LEFT] },
    yellow: { model: 'car', color: 'yellow', at: [...PARKED, RIGHT] },
    farmer: { model: 'farmer', at: [870, 508, RIGHT] },
    red: { model: 'car', color: 'red', at: [...ARRIVES, RIGHT] },
  },
  intro: {
    time: 2.2,
    moves: {
      red: [leg(0.3, 2.2, straight([160, NEAR], ARRIVES), 'stop')],
      blue: [leg(0.3, 2.2, straight([1050, FAR_LANE], BLUE), 'stop')],
      // Nobody is in the parked car.
      farmer: [leg(0, 2.2, straight([640, 508], [870, 508]), 'steady')],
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
        red: [leg(0, 0.4, straight(ARRIVES, STOPPED), 'steady'), leg(0.4, 1.5, part(goesAround, 0, 0.27), 'stop')],
        blue: [leg(0, 1.5, straight(BLUE, [653, FAR_LANE]), 'stop')],
      },
      marks: (draw) => draw.arrow([[494, 414], ...draw.bend([506, 406], [556, FAR_LANE], [608, FAR_LANE]), [676, FAR_LANE]]),
    },
    {
      id: 'wait',
      label: 'Let the blue car pass, then drive around the parked car',
      right: true,
      rest: 0.6,
      preview: 4.2,
      end: 5,
      states: { red: { brake: [0.1, 2.4], blinkLeft: [1.6, 3.3], blinkRight: [3.4, 4.7] } },
      moves: {
        red: [leg(0, 0.5, straight(ARRIVES, STOPPED), 'stop'), leg(2.5, 5, goesAround)],
        blue: [leg(0.3, 2.6, straight(BLUE, [-300, FAR_LANE]))],
        farmer: [leg(0, 5, straight([870, 508], [1300, 508]), 'steady')],
      },
      marks: (draw) => draw.stopBar(514, 398, 524, 452) + draw.hand(519, 508, 26) + draw.first(764, 470),
    },
  ],
  lesson: { text: 'Is your side blocked? Other cars go first.', picture: thing('car-yellow') + equals + first('car-blue') },
};
