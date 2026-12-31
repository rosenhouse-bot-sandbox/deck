import { DOWN, UP, curve, leg, straight } from '../motion.js';
import { equals, keepRight, thing } from '../pictograms.js';
import { LEFT_LANE, MIDDLE, RIGHT_LANE } from '../road.js';

const BEYOND_THE_HILL = [LEFT_LANE, -900];
const ON_THE_HILL = [LEFT_LANE, -380];
const START = [MIDDLE, 540];
const why = 'Stay on the right side!';

const goesTo = (x) => leg(0, 0.8, x === MIDDLE ? straight(START, [x, 440]) : curve([START, [(MIDDLE + x) / 2, 496], [x, 455], [x, 440]]), 'steady');
const meets = (x) => ({
  rest: 0.8,
  preview: 2.1,
  oops: { time: 1.9, at: [500, 420], with: ['blue'] },
  why,
  moves: {
    red: [goesTo(x), leg(0.8, 1.9, straight([x, 440], [x, 366]), 'stop')],
    blue: [leg(0.2, 1.9, straight(ON_THE_HILL, [LEFT_LANE, 270]), 'stop')],
  },
  marks: (draw) => draw.arrow([[x, 330], [x, 260]]),
});

export default {
  id: 'gravel',
  name: 'Gravel road',
  title: 'No lines! Where do you drive?',
  picture: 'gulch',
  camera: 'highway',
  wide: [392, 130, 400, 510],
  near: [392, 300, 400, 340],
  ask: [591, 480],
  actors: {
    blue: { model: 'car', color: 'blue', at: [...ON_THE_HILL, DOWN] },
    red: { model: 'car', color: 'red', at: [...START, UP] },
  },
  intro: {
    time: 1.6,
    moves: {
      red: [leg(0, 1.6, straight([MIDDLE, 900], START), 'stop')],
      blue: [leg(0.6, 1.6, straight(BEYOND_THE_HILL, ON_THE_HILL), 'stop')],
    },
  },
  options: [
    { id: 'left', label: 'Drive on the left side', ...meets(LEFT_LANE) },
    { id: 'middle', label: 'Drive in the middle', ...meets(MIDDLE) },
    {
      id: 'right',
      label: 'Drive on the right side',
      right: true,
      rest: 0.8,
      preview: 3.2,
      end: 3.6,
      moves: {
        red: [goesTo(RIGHT_LANE), leg(0.8, 3.6, straight([RIGHT_LANE, 440], [RIGHT_LANE, 160]))],
        blue: [leg(0.2, 3.2, straight(ON_THE_HILL, [LEFT_LANE, 900]), 'steady')],
      },
      marks: (draw) => draw.arrow([[RIGHT_LANE, 330], [RIGHT_LANE, 260]]),
    },
  ],
  lesson: { text: 'No lines? Drive on the right side.', picture: thing('car-red') + equals + keepRight },
};
