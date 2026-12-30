import { LEFT, RIGHT, curve, leg, straight } from '../motion.js';
import { equals, hand, thing, toTheRight } from '../pictograms.js';
import { FAR_LANE, NEAR_LANE } from '../road.js';

const RED = [612, NEAR_LANE];
const BLUE = [764, FAR_LANE];
const BEHIND = [456, NEAR_LANE];
const NEAR_SIDE = 502;
const FAR_SIDE = 294;
const toNearSide = curve([RED, [640, 444], [676, NEAR_SIDE - 12], [712, NEAR_SIDE]]);
const toFarSide = curve([BLUE, [728, 354], [692, FAR_SIDE + 10], [656, FAR_SIDE]]);
const back = curve([[712, NEAR_SIDE], [780, NEAR_SIDE - 10], [860, NEAR_LANE], [1100, NEAR_LANE]]);
const flash = [0, Infinity];

export default {
  id: 'siren',
  name: 'Ambulance',
  title: 'What does the red car do?',
  picture: 'vines',
  camera: 'street',
  wide: [378, 110, 438, 545],
  near: [378, 405, 438, 250],
  ask: [540, 474],
  sound: 'siren',
  actors: {
    blue: { model: 'car', color: 'blue', at: [...BLUE, LEFT] },
    ambulance: { model: 'ambulance', at: [...BEHIND, RIGHT] },
    red: { model: 'car', color: 'red', at: [...RED, RIGHT] },
  },
  intro: {
    time: 1.6,
    lights: { ambulance: { flash } },
    moves: {
      red: [leg(0, 1.6, straight([400, NEAR_LANE], RED), 'stop')],
      ambulance: [leg(0, 1.6, straight([60, NEAR_LANE], BEHIND), 'stop')],
      blue: [leg(0, 1.6, straight([1060, FAR_LANE], BLUE), 'stop')],
    },
  },
  options: [
    {
      id: 'on',
      label: 'Drive on',
      rest: 0.3,
      preview: 1.5,
      oops: { time: 1.3, at: [560, 440] },
      why: 'Let the ambulance pass!',
      lights: { ambulance: { flash } },
      moves: {
        red: [leg(0, 1.5, straight(RED, [672, NEAR_LANE]), 'steady')],
        ambulance: [leg(0.4, 1.3, straight(BEHIND, [552, NEAR_LANE]), 'stop')],
      },
      marks: (draw) => draw.arrow([[662, NEAR_LANE], [782, NEAR_LANE]]),
    },
    {
      id: 'left',
      label: 'Pull over to the left',
      rest: 0.5,
      preview: 1.4,
      oops: { time: 1.2, at: [700, 420] },
      why: 'Pull over to the right!',
      lights: { ambulance: { flash }, red: { blink: flash } },
      moves: {
        red: [leg(0, 1.2, curve([RED, [644, 420], [674, 384]]))],
        blue: [leg(0, 1.2, straight(BLUE, [758, FAR_LANE]), 'stop')],
      },
      marks: (draw) => draw.arrow([[662, NEAR_LANE], ...draw.bend([684, 428], [706, 410], [714, 366]), [722, 300]]),
    },
    {
      id: 'right',
      label: 'Pull over to the right and stop',
      right: true,
      rest: 1.1,
      preview: 3.2,
      end: 5.2,
      lights: { ambulance: { flash }, red: { brake: [0.8, 3.8] }, blue: { brake: [0.8, 9] } },
      moves: {
        red: [leg(0, 1.4, toNearSide, 'stop'), leg(4, 5.6, back, 'start')],
        blue: [leg(0, 1.4, toFarSide, 'stop')],
        ambulance: [leg(1, 3.4, straight(BEHIND, [1300, NEAR_LANE]), 'start')],
      },
      marks: (draw) => draw.stopBar(762, NEAR_SIDE - 26, 772, NEAR_SIDE + 26) + draw.hand(784, 548, 30),
    },
  ],
  lesson: { text: 'Lights and a siren? Pull over to the right, and stop.', picture: thing('ambulance') + equals + toTheRight + hand },
};
