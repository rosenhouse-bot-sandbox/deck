import { ALWAYS } from '../states.js';
import { LEFT, RIGHT, curve, leg, straight } from '../motion.js';
import { equals, hand, pullOver, thing } from '../pictograms.js';
import { FAR_LANE, NEAR_LANE } from '../road.js';

const RED = [612, NEAR_LANE];
const BLUE = [764, FAR_LANE];
const BEHIND = [456, NEAR_LANE];
const [NEAR_SIDE, FAR_SIDE] = [502, 294];
const toNearSide = curve([RED, [630, 442], [650, 478], [668, NEAR_SIDE - 4], [682, NEAR_SIDE], [694, NEAR_SIDE]]);
const toFarSide = curve([BLUE, [738, 358], [712, 316], [692, FAR_SIDE + 4], [676, FAR_SIDE], [662, FAR_SIDE]]);

export default {
  id: 'siren',
  name: 'Ambulance',
  title: 'What does the red car do?',
  picture: 'vines',
  camera: 'street',
  wide: [378, 110, 438, 545],
  near: [378, 405, 438, 250],
  ask: [610, 474],
  sound: 'siren',
  actors: {
    blue: { model: 'car', color: 'blue', at: [...BLUE, LEFT] },
    ambulance: { model: 'ambulance', at: [...BEHIND, RIGHT] },
    red: { model: 'car', color: 'red', at: [...RED, RIGHT] },
  },
  intro: {
    time: 1.6,
    states: { ambulance: { flash: ALWAYS } },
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
      rest: 0.2,
      preview: 1.5,
      oops: { time: 1.3, at: [560, 440] },
      why: 'Let the ambulance pass!',
      states: { ambulance: { flash: ALWAYS } },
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
      states: { ambulance: { flash: ALWAYS }, red: { blinkLeft: ALWAYS } },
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
      rest: 1.4,
      preview: 3.2,
      end: 4,
      states: { ambulance: { flash: ALWAYS }, red: { blinkRight: [0, 1.4], brake: [0.8, 9] }, blue: { blinkRight: [0, 1.4], brake: [0.8, 9] } },
      moves: {
        red: [leg(0, 1.4, toNearSide, 'stop')],
        blue: [leg(0, 1.4, toFarSide, 'stop')],
        ambulance: [leg(1, 3.4, straight(BEHIND, [1400, NEAR_LANE]), 'start')],
      },
      marks: (draw) => draw.arrow([[536, NEAR_LANE], ...draw.bend([566, NEAR_LANE], [592, 440], [604, 480])], { length: 32 }) + draw.hand(783, 616, 26),
    },
  ],
  lesson: { text: 'Lights or a siren? Pull over to the right, and stop.', picture: thing('ambulance') + equals + pullOver + hand },
};
