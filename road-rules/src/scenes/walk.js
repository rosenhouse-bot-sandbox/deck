import { LEFT, UP, leg, straight } from '../motion.js';
import { equals, hand, thing } from '../pictograms.js';
import { RIGHT_LANE } from '../road.js';

const [ARRIVES, STOPPED, ON_STRIPES, PAST] = [552, 520, 440, 330].map((y) => [RIGHT_LANE, y]);
const [KID, FARMER] = [[694, 410], [746, 388]];
const [STEP, ACROSS] = [-22, -330];
const walk = ([x, y], by) => straight([x, y], [x + by, y]);

export default {
  id: 'walk',
  name: 'Crosswalk',
  title: 'What does the red car do?',
  picture: 'tulips',
  camera: 'crossing',
  wide: [392, 60, 400, 590],
  near: [470, 400, 300, 250],
  ask: [520, 560],
  actors: {
    kid: { model: 'kid', coat: 'yellow', hat: 'yellow', at: [...KID, LEFT] },
    farmer: { model: 'farmer', at: [...FARMER, LEFT] },
    red: { model: 'car', color: 'red', at: [...ARRIVES, UP] },
  },
  intro: {
    time: 1.2,
    moves: {
      red: [leg(0, 1.2, straight([RIGHT_LANE, 740], ARRIVES), 'stop')],
      kid: [leg(0, 1.2, straight([800, KID[1]], KID), 'steady')],
      farmer: [leg(0, 1.2, straight([850, FARMER[1]], FARMER), 'steady')],
    },
  },
  options: [
    {
      id: 'go',
      label: 'Drive on',
      rest: 0.1,
      preview: 1.4,
      oops: { time: 1.2, at: [736, 392] },
      why: 'Stop! People go first.',
      moves: {
        red: [leg(0, 1.4, straight(ARRIVES, PAST), 'start')],
        kid: [leg(0.1, 0.5, walk(KID, STEP)), leg(0.6, 0.85, straight([KID[0] + STEP, KID[1]], [708, KID[1]]), 'stop')],
      },
      marks: (draw) => draw.arrow([[RIGHT_LANE, 480], [RIGHT_LANE, 330]]),
    },
    {
      id: 'on',
      label: 'Stop on the stripes',
      rest: 1,
      preview: 2,
      oops: { time: 1.8, at: [700, 392] },
      why: 'Stop before the stripes!',
      states: { red: { brake: [0.4, 9] } },
      moves: {
        red: [leg(0, 1, straight(ARRIVES, ON_STRIPES), 'stop')],
        kid: [leg(1, 1.5, walk(KID, STEP), 'steady')],
      },
      marks: (draw) => draw.hand(708, 574, 32),
    },
    {
      id: 'before',
      label: 'Stop before the stripes',
      right: true,
      rest: 2.2,
      preview: 3.4,
      end: 5.6,
      states: { red: { brake: [0.1, 4.2] } },
      moves: {
        red: [leg(0, 0.7, straight(ARRIVES, STOPPED), 'stop'), leg(4.3, 6, straight(STOPPED, [RIGHT_LANE, -80]), 'start')],
        kid: [leg(0.9, 5.4, walk(KID, ACROSS), 'steady')],
        farmer: [leg(0.9, 5.4, walk(FARMER, ACROSS), 'steady')],
      },
      marks: (draw) => draw.hand(712, 604, 36),
    },
  ],
  lesson: { text: 'Stop for people who cross. Wait until they are across.', picture: thing('people') + equals + hand },
};
