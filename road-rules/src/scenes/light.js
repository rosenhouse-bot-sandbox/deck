import { LEFT, UP, leg, straight } from '../motion.js';
import { equals, go, hand, light, space } from '../pictograms.js';
import { AT_LINE, FAR_LANE, RIGHT_LANE } from '../road.js';

const [ARRIVES, STOPPED] = [[RIGHT_LANE, 606], [RIGHT_LANE, AT_LINE]];
const TRUCK = [800, FAR_LANE];

export default {
  id: 'light',
  name: 'Red light',
  title: 'What does the red car do?',
  picture: 'coast',
  camera: 'crossing',
  wide: [392, 140, 400, 590],
  near: [440, 350, 330, 330],
  ask: [623, 500],
  signal: { x: 728, y: 316, size: 0.86 },
  actors: {
    truck: { model: 'truck', at: [...TRUCK, LEFT] },
    red: { model: 'car', color: 'red', at: [...ARRIVES, UP] },
  },
  intro: {
    time: 1.2,
    moves: {
      red: [leg(0, 1.2, straight([RIGHT_LANE, 740], ARRIVES), 'stop')],
      truck: [leg(0, 1.2, straight([1010, FAR_LANE], TRUCK), 'stop')],
    },
  },
  options: [
    {
      id: 'go',
      label: 'Drive on',
      rest: 0.2,
      preview: 1.25,
      oops: { time: 1.05, at: [622, 426] },
      why: 'Stop! The light is red.',
      moves: {
        red: [leg(0, 0.5, straight(ARRIVES, [RIGHT_LANE, 566]), 'start'), leg(0.5, 1.05, straight([RIGHT_LANE, 566], [RIGHT_LANE, 440]), 'stop')],
        truck: [leg(0, 1.05, straight(TRUCK, [700, FAR_LANE]), 'stop')],
      },
      marks: (draw) => draw.arrow([[RIGHT_LANE, 520], [RIGHT_LANE, 384]]),
    },
    {
      id: 'wait',
      label: 'Stop at the line',
      right: true,
      rest: 1.5,
      preview: 2.5,
      end: 4.6,
      green: 2.9,
      lights: { red: { brake: [0.1, 3.1] } },
      moves: {
        red: [leg(0, 0.7, straight(ARRIVES, STOPPED), 'stop'), leg(3.2, 4.9, straight(STOPPED, [RIGHT_LANE, -80]), 'start')],
        truck: [leg(0.1, 2.9, straight(TRUCK, [-120, FAR_LANE]))],
      },
      marks: (draw) => draw.stopBar(598, 497, 652, 507) + draw.hand(724, 600, 40),
    },
  ],
  lesson: {
    text: 'Red means stop. Green means go.',
    picture: light('red') + equals + hand + space + light('green') + equals + go,
  },
};
