import { DOWN, UP, curve, leg, straight } from '../motion.js';
import { equals, noPassing, passing, space, thing } from '../pictograms.js';
import { LEFT_LANE, RIGHT_LANE } from '../road.js';

const BEYOND_THE_HILL = [LEFT_LANE, -900];
const START = [RIGHT_LANE, 530];
const TRACTOR = [RIGHT_LANE, 384];
const passes = curve([START, [610, 492], [LEFT_LANE, 445], [LEFT_LANE, 360], [LEFT_LANE, 280], [610, 210], [RIGHT_LANE, 165]]);
const passingArrow = (draw) => draw.arrow([[RIGHT_LANE, 474], ...draw.bend([RIGHT_LANE, 462], [590, 424], [LEFT_LANE, 392]), [LEFT_LANE, 344]]);

const meetsTruck = {
  rest: 0.65,
  preview: 2.8,
  end: 3,
  oops: { time: 2.5, at: [591, 400] },
  moves: {
    red: [leg(0.7, 1.9, straight(START, [LEFT_LANE, 508]))],
    truck: [leg(0.2, 2.5, straight(BEYOND_THE_HILL, [LEFT_LANE, 399]), 'stop')],
  },
  marks: passingArrow,
};

export default {
  id: 'half',
  name: 'Half-solid line',
  title: 'Where may the red car pass?',
  picture: 'steens',
  camera: 'highway',
  wide: [392, 130, 400, 500],
  near: [392, 300, 400, 330],
  ask: [552, 540],
  actors: {
    truck: { model: 'truck', at: [...BEYOND_THE_HILL, DOWN] },
    tractor: { model: 'tractor', at: [...TRACTOR, UP] },
    red: { model: 'car', color: 'red', at: [...START, UP] },
  },
  intro: { time: 1.4, moves: { red: [leg(0, 1.4, straight([RIGHT_LANE, 860], START), 'stop')] } },
  options: [
    { id: 'theirs', label: 'The solid line is on the side of the red car', line: 'theirs', why: 'Solid on your side: stay!', ...meetsTruck },
    { id: 'double', label: 'Both lines are solid', line: 'double', why: 'Both are solid: stay!', ...meetsTruck },
    {
      id: 'mine',
      label: 'The broken line is on the side of the red car',
      line: 'mine',
      right: true,
      rest: 0.65,
      preview: 4.4,
      end: 4.1,
      states: { red: { blinkLeft: [0, 1.6], blinkRight: [2.7, 4] } },
      moves: {
        red: [leg(0.7, 4.6, passes)],
        tractor: [leg(0.7, 4.6, straight(TRACTOR, [RIGHT_LANE, 330]), 'steady')],
      },
      marks: passingArrow,
    },
  ],
  lesson: { text: 'Broken line on your side? You may pass.', picture: thing('line-mine') + equals + passing + space + thing('line-theirs') + equals + noPassing },
};
