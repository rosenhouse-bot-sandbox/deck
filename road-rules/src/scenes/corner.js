import { LEFT, RIGHT, UP, leg, straight } from '../motion.js';
import { equals, one, thing } from '../pictograms.js';

const YELLOW = [452, 433];
const BLUE = [712, 367];
const RED = [623, 545];
const why = 'Look to your right!';

export default {
  id: 'corner',
  name: 'Corner without signs',
  title: 'Who goes first?',
  question: 'Who goes first?',
  picture: 'lake',
  camera: 'crossing',
  wide: [380, 90, 420, 580],
  near: [404, 416, 372, 236],
  ask: [590, 402],
  actors: {
    yellow: { model: 'car', color: 'yellow', at: [...YELLOW, RIGHT] },
    blue: { model: 'car', color: 'blue', at: [...BLUE, LEFT] },
    red: { model: 'car', color: 'red', at: [...RED, UP] },
  },
  intro: {
    time: 1.4,
    moves: {
      yellow: [leg(0, 1.4, straight([320, 433], YELLOW), 'stop')],
      blue: [leg(0, 1.4, straight([850, 367], BLUE), 'stop')],
      red: [leg(0, 1.4, straight([623, 700], RED), 'stop')],
    },
  },
  options: [
    {
      id: 'red',
      label: 'The red car goes first',
      rest: 0.3,
      preview: 1.5,
      oops: { time: 0.8, at: [545, 440] },
      why,
      moves: {
        red: [leg(0, 1.5, straight(RED, [623, 215]))],
        blue: [leg(0.2, 0.8, straight(BLUE, [694, 367]))],
      },
      marks: (draw) => draw.arrow([[623, 470], [623, 384]]) + draw.first(562, 604),
      look: (draw) => draw.look([[640, 470], [690, 460], [700, 424]], 700, 367),
    },
    {
      id: 'yellow',
      label: 'The yellow car goes first',
      rest: 0.3,
      preview: 1.5,
      oops: { time: 0.8, at: [545, 440] },
      why,
      moves: {
        yellow: [leg(0, 1.5, straight(YELLOW, [790, 433]))],
        red: [leg(0.2, 0.8, straight(RED, [623, 508]))],
      },
      marks: (draw) => draw.arrow([[520, 433], [584, 433]]) + draw.first(462, 456),
      look: (draw) => draw.look([[560, 470], [566, 522], [580, 524]], 623, 508),
    },
    {
      id: 'blue',
      label: 'The blue car goes first',
      right: true,
      rest: 0.3,
      preview: 1.5,
      end: 4.1,
      moves: {
        blue: [leg(0, 1.5, straight(BLUE, [240, 367]))],
        red: [leg(1.4, 2.9, straight(RED, [623, -80]), 'start')],
        yellow: [leg(2.7, 4.3, straight(YELLOW, [860, 433]), 'start')],
      },
      marks: (draw) => draw.arrow([[644, 367], [574, 367]]) + draw.first(752, 492),
    },
  ],
  lesson: { text: 'No signs? The car on the right goes first.', picture: thing('car-red') + thing('car-blue') + equals + one },
};
