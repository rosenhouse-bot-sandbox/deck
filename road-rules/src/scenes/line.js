import { DOWN, UP, leg, straight } from '../motion.js';
import { equals, noPassing, thing } from '../pictograms.js';

const RIGHT_LANE = 624;
const LEFT_LANE = 556;
const TRUCK_FAR = [LEFT_LANE, -1500];
const BEHIND = [RIGHT_LANE, 570];

// The red car trusts the line, passes the tractor, and meets the truck.
const passes = (line, why) => ({
  id: line,
  line,
  card: `line-${line}`,
  end: 3,
  oops: { time: 2.5, at: [591, 420] },
  why,
  moves: {
    red: [leg(0.7, 1.9, straight(BEHIND, [LEFT_LANE, 545]))],
    truck: [leg(0.6, 2.5, straight(TRUCK_FAR, [LEFT_LANE, 436]), 'stop')],
  },
});

export default {
  id: 'line',
  name: 'Missing line',
  title: 'Which line goes here?',
  question: 'Which line goes here?',
  picture: 'hills',
  camera: 'highway',
  wide: [392, 150, 400, 530],
  near: [392, 300, 400, 380],
  ask: [591, 407],
  actors: {
    truck: { model: 'truck', at: [...TRUCK_FAR, DOWN] },
    tractor: { model: 'tractor', at: [RIGHT_LANE, 410, UP] },
    red: { model: 'car', color: 'red', at: [...BEHIND, UP] },
  },
  intro: { time: 0.6 },
  options: [
    { label: 'Broken yellow line', ...passes('broken', 'A truck! That line lets cars pass.') },
    {
      id: 'double',
      label: 'Two solid yellow lines',
      line: 'double',
      card: 'line-double',
      right: true,
      end: 4.2,
      moves: {
        red: [leg(0.5, 1.1, straight(BEHIND, [RIGHT_LANE - 22, 566])), leg(1.5, 2.1, straight([RIGHT_LANE - 22, 566], BEHIND))],
        truck: [leg(0.7, 4.4, straight(TRUCK_FAR, [LEFT_LANE, 900]), 'start')],
      },
    },
    { label: 'Broken white line', oneWay: true, ...passes('white', 'A truck! White is for one-way lanes.') },
  ],
  lesson: { text: 'Two solid yellow lines: no passing.', picture: thing('line-double') + equals + noPassing },
};
