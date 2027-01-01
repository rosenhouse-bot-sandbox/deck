import { DOWN, UP, curve, leg, part, straight } from '../motion.js';
import { equals, passing, thing } from '../pictograms.js';
import { LEFT_LANE, RIGHT_LANE } from '../road.js';

const FAR_AWAY = [LEFT_LANE, -1500];
const START = [RIGHT_LANE, 530];
const SLOW = [RIGHT_LANE, 384];
const passes = curve([START, [610, 492], [LEFT_LANE, 445], [LEFT_LANE, 340], [LEFT_LANE, 240], [LEFT_LANE, 140], [610, 60], [RIGHT_LANE, 10], [RIGHT_LANE, -60]]);
const looks = {
  rest: 0.65,
  marks: (draw) => draw.arrow([[RIGHT_LANE, 474], ...draw.bend([RIGHT_LANE, 462], [590, 424], [LEFT_LANE, 392]), [LEFT_LANE, 344]]),
};

const meetsTruck = {
  ...looks,
  preview: 2.7,
  oops: { time: 2.5, at: [591, 400] },
  states: { red: { blinkLeft: [0, 1.9], brake: [1.9, 9] } },
  moves: {
    red: [leg(0.7, 2.3, part(passes, 0, 0.19), 'stop')],
    truck: [leg(0.7, 2.5, straight(FAR_AWAY, [LEFT_LANE, 318]), 'steady')],
  },
};

export default {
  id: 'half',
  name: 'Half-solid line',
  title: 'Where may the red car pass?',
  picture: 'steens',
  camera: 'desert',
  wide: [392, 130, 400, 500],
  near: [392, 300, 400, 330],
  ask: [552, 540],
  actors: {
    truck: { model: 'truck', at: [...FAR_AWAY, DOWN] },
    yellow: { model: 'car', color: 'yellow', at: [...SLOW, UP] },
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
      ...looks,
      preview: 4.6,
      end: 4.6,
      states: { red: { blinkLeft: [0, 1.9], blinkRight: [2.6, 4.2] } },
      moves: {
        red: [leg(0.7, 4.6, passes)],
        yellow: [leg(0.7, 4.6, straight(SLOW, [RIGHT_LANE, 330]), 'steady')],
      },
    },
  ],
  lesson: { text: 'Broken line on your side? You may pass if the road is clear.', picture: thing('line-mine') + equals + passing },
};
