import { UP, curve, leg, part, straight } from '../motion.js';
import { blinker, equals, merging } from '../pictograms.js';

// These lanes go the same way. The ramp comes from the right.
const [FAST, LANE, RAMP] = [528, 590, 652];
const START = [RAMP, 470];
const BLUE = [LANE, 566];
const TRUCK = [FAST, 330];
const joins = curve([START, [RAMP, 412], [636, 342], [604, 272], [LANE, 200], [LANE, 70]]);
const drives = (from, y, end) => [leg(0, end, straight(from, [from[0], y]), 'steady')];
const marks = (side) => (draw) =>
  draw.arrow([[RAMP, 396], ...draw.bend([RAMP, 380], [RAMP, 334], [612, 304]), ...draw.bend([606, 298], [LANE, 280], [LANE, 240])]) + draw.blinker(748, 566, 36, side);

const surprises = {
  rest: 0.2,
  preview: 1.8,
  oops: { time: 1.6, at: [510, 480], with: ['blue'] },
  moves: {
    red: [leg(0, 1.6, part(joins, 0, 0.42))],
    blue: drives(BLUE, 398, 1.6),
    truck: drives(TRUCK, 170, 1.6),
  },
};

export default {
  id: 'merge',
  name: 'Freeway',
  title: 'How do you join the freeway?',
  picture: 'orchard',
  camera: 'freeway',
  wide: [392, 90, 400, 565],
  near: [400, 325, 390, 330],
  ask: [590, 470],
  actors: {
    truck: { model: 'truck', at: [...TRUCK, UP] },
    blue: { model: 'car', color: 'blue', at: [...BLUE, UP] },
    red: { model: 'car', color: 'red', at: [...START, UP] },
  },
  intro: {
    time: 1.6,
    moves: {
      red: [leg(0, 1.6, curve([[790, 740], [734, 664], [694, 600], [664, 530], START]), 'stop')],
      blue: [leg(0.3, 1.6, straight([LANE, 860], BLUE), 'stop')],
      truck: [leg(0, 1.6, straight([FAST, 680], TRUCK), 'stop')],
    },
  },
  options: [
    { id: 'none', label: 'Do not blink', why: 'Blink first!', ...surprises, marks: marks() },
    { id: 'right', label: 'Blink on the right', why: 'Blink on the left!', ...surprises, states: { red: { blinkRight: [0, 9] } }, marks: marks('right') },
    {
      id: 'left',
      label: 'Blink on the left',
      right: true,
      rest: 0.2,
      preview: 3.6,
      end: 3.8,
      states: { red: { blinkLeft: [0, 3.2] } },
      moves: {
        red: [leg(0, 3.8, joins, 'start')],
        // The blue car makes room.
        blue: drives(BLUE, 340, 3.8),
        truck: drives(TRUCK, -50, 3.8),
      },
      marks: marks('left'),
    },
  ],
  lesson: { text: 'Blink, speed up, and move over when there is room.', picture: blinker('left') + equals + merging },
};
