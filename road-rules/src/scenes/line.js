import { DOWN, UP, leg, straight } from '../motion.js';
import { equals, noPassing, thing } from '../pictograms.js';
import { LEFT_LANE, RIGHT_LANE } from '../road.js';

const BEYOND_THE_HILL = [LEFT_LANE, -900];
const ON_THE_HILL = [LEFT_LANE, -380];
const BEHIND = [RIGHT_LANE, 570];

// The red car trusts the line, passes the tractor, and meets a truck.
const passes = (line, why) => ({
  id: line,
  line,
  card: `line-${line}`,
  end: 3,
  oops: { time: 2.5, at: [591, 420] },
  why,
  moves: {
    red: [leg(0.7, 1.9, straight(BEHIND, [LEFT_LANE, 545]))],
    truck: [leg(0.6, 2.5, straight(ON_THE_HILL, [LEFT_LANE, 436]), 'stop')],
  },
});

export default {
  id: 'line',
  name: 'Missing line',
  title: 'Which line goes here?',
  picture: 'hills',
  camera: 'highway',
  wide: [392, 150, 400, 530],
  near: [392, 300, 400, 380],
  ask: [552, 590],
  actors: {
    truck: { model: 'truck', at: [...ON_THE_HILL, DOWN] },
    tractor: { model: 'tractor', at: [RIGHT_LANE, 410, UP] },
    red: { model: 'car', color: 'red', at: [...BEHIND, UP] },
  },
  // The truck waits where the hill still hides most of it.
  intro: { time: 1.6, moves: { truck: [leg(0.2, 1.6, straight(BEYOND_THE_HILL, ON_THE_HILL), 'stop')] } },
  options: [
    { label: 'Broken yellow line', ...passes('broken', 'A truck! That line lets cars pass.') },
    {
      id: 'double',
      label: 'Two solid yellow lines',
      line: 'double',
      card: 'line-double',
      right: true,
      end: 4.2,
      states: { red: { brake: [0.9, 2.6] } },
      moves: { truck: [leg(0.7, 4.4, straight(ON_THE_HILL, [LEFT_LANE, 900]), 'start')] },
    },
    { label: 'Broken white line', oneWay: true, ...passes('white', 'A truck! White is for lanes that go the same way.') },
  ],
  lesson: { text: 'Two solid yellow lines: no passing.', picture: thing('line-double') + equals + noPassing },
};
