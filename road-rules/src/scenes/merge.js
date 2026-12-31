import { UP, curve, leg, part, straight } from '../motion.js';
import { blinker, equals, merging } from '../pictograms.js';

// These lanes go the same way. The ramp comes from the right.
const [LANE, RAMP] = [590, 652];
const START = [RAMP, 470];
const BLUE = [LANE, 562];
const joins = curve([START, [RAMP, 412], [636, 342], [604, 272], [LANE, 200], [LANE, 70]]);
const joiningArrow = (draw) => draw.arrow([[RAMP, 402], ...draw.bend([RAMP, 384], [RAMP, 334], [612, 304]), ...draw.bend([606, 298], [LANE, 280], [LANE, 240])]);

const surprises = {
  rest: 0.2,
  preview: 1.8,
  oops: { time: 1.6, at: [510, 480], with: ['blue'] },
  moves: {
    red: [leg(0, 1.6, part(joins, 0, 0.4), 'steady')],
    blue: [leg(0, 1.6, straight(BLUE, [LANE, 408]), 'steady')],
  },
};

export default {
  id: 'merge',
  name: 'Freeway',
  title: 'How do you join the freeway?',
  picture: 'orchard',
  camera: 'crossing',
  wide: [392, 90, 400, 565],
  near: [400, 325, 390, 330],
  ask: [652, 430],
  actors: {
    truck: { model: 'truck', at: [LANE - 62, 250, UP] },
    blue: { model: 'car', color: 'blue', at: [...BLUE, UP] },
    red: { model: 'car', color: 'red', at: [...START, UP] },
  },
  intro: {
    time: 1.6,
    moves: {
      red: [leg(0, 1.6, curve([[790, 740], [734, 664], [694, 600], [664, 530], START]), 'stop')],
      blue: [leg(0.3, 1.6, straight([LANE, 860], BLUE), 'stop')],
      truck: [leg(0, 1.6, straight([LANE - 62, 600], [LANE - 62, 250]), 'stop')],
    },
  },
  options: [
    {
      id: 'none',
      label: 'Do not blink',
      why: 'Blink first!',
      ...surprises,
      states: { blue: { brake: [0.9, 9] } },
      marks: joiningArrow,
    },
    {
      id: 'right',
      label: 'Blink on the right',
      why: 'Blink on the left!',
      ...surprises,
      states: { red: { blinkRight: [0, 9] }, blue: { brake: [0.9, 9] } },
      marks: (draw) => joiningArrow(draw) + draw.blinker(744, 566, 34, 'right'),
    },
    {
      id: 'left',
      label: 'Blink on the left',
      right: true,
      rest: 0.2,
      preview: 3.4,
      end: 3.8,
      states: { red: { blinkLeft: [0, 3] }, blue: { brake: [0.2, 1.4] } },
      moves: {
        red: [leg(0, 3.8, joins, 'steady')],
        blue: [leg(0, 1, straight(BLUE, [LANE, 540]), 'stop'), leg(1.2, 3.8, straight([LANE, 540], [LANE, 330]), 'smooth')],
        truck: [leg(0, 3.8, straight([LANE - 62, 250], [LANE - 62, -500]), 'steady')],
      },
      marks: (draw) => joiningArrow(draw) + draw.blinker(744, 566, 34, 'left'),
    },
  ],
  lesson: { text: 'Blink, speed up, and move over when there is room.', picture: blinker('left') + equals + merging },
};
