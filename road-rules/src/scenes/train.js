import { DOWN, LEFT, UP, curve, leg, mix, straight } from '../motion.js';
import { equals, hand, thing } from '../pictograms.js';
import { RIGHT_LANE } from '../road.js';

const TRACK = 400;
const [ARRIVES, STOPPED] = [[RIGHT_LANE, 590], [RIGHT_LANE, 568]];
const TRAIN = [1230, TRACK];
const [GATE, FAR_GATE] = [[680, 480], [500, 320]];
const lift = ([x, y], from, to) => (k) => ({ x, y, raised: mix(from, to, k) });
const flash = [0, Infinity];

export default {
  id: 'train',
  name: 'Train',
  title: 'What does the red car do?',
  picture: 'wheat',
  camera: 'crossing',
  wide: [392, 90, 400, 590],
  near: [440, 330, 340, 350],
  ask: [623, 540],
  sound: 'train',
  actors: {
    farGate: { model: 'gate', at: [...FAR_GATE, DOWN] },
    train: { model: 'train', at: [...TRAIN, LEFT] },
    gate: { model: 'gate', at: [...GATE, UP] },
    red: { model: 'car', color: 'red', at: [...ARRIVES, UP] },
  },
  intro: {
    time: 1.6,
    lights: { gate: { flash }, farGate: { flash } },
    moves: {
      red: [leg(0, 1.6, straight([RIGHT_LANE, 740], ARRIVES), 'stop')],
      train: [leg(0, 1.6, straight([1560, TRACK], TRAIN), 'steady')],
      gate: [leg(0.2, 1, lift(GATE, 1, 0))],
      farGate: [leg(0.2, 1, lift(FAR_GATE, 1, 0))],
    },
  },
  options: [
    {
      id: 'around',
      label: 'Drive around the gate',
      rest: 0.3,
      preview: 1.5,
      oops: { time: 1.35, at: [560, 420] },
      why: 'Never drive around a gate!',
      lights: { gate: { flash }, farGate: { flash }, red: { brake: [1, 9] } },
      moves: {
        red: [leg(0, 1.35, curve([ARRIVES, [612, 552], [570, 516], [556, 486]]), 'stop')],
        train: [leg(0, 1.35, straight(TRAIN, [980, TRACK]), 'steady')],
      },
      marks: (draw) => draw.arrow([[RIGHT_LANE, 532], ...draw.bend([RIGHT_LANE, 520], [612, 500], [586, 492]), ...draw.bend([570, 484], [556, 470], [556, 440]), [556, 330]]),
    },
    {
      id: 'wait',
      label: 'Stop before the gate',
      right: true,
      rest: 0.7,
      preview: 3.4,
      end: 6.6,
      lights: { gate: { flash: [0, 4.6] }, farGate: { flash: [0, 4.6] }, red: { brake: [0.1, 5.2] } },
      moves: {
        red: [leg(0, 0.7, straight(ARRIVES, STOPPED), 'stop'), leg(5.3, 7, straight(STOPPED, [RIGHT_LANE, -80]), 'start')],
        train: [leg(0, 4.4, straight(TRAIN, [-700, TRACK]), 'steady')],
        gate: [leg(4.5, 5.2, lift(GATE, 0, 1))],
        farGate: [leg(4.5, 5.2, lift(FAR_GATE, 0, 1))],
      },
      marks: (draw) => draw.stopBar(598, 500, 652, 510) + draw.hand(716, 610, 38),
    },
  ],
  lesson: { text: 'Red lights flash? Stop, and wait until the gate is up.', picture: thing('sign-crossbuck') + equals + hand },
};
