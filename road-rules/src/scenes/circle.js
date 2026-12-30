import { DOWN, UP, curve, leg, part, straight } from '../motion.js';
import { equals, first, thing } from '../pictograms.js';
import { RIGHT_LANE, RING } from '../road.js';

// Angles are in degrees, clockwise from the far side of the ring.
const onRing = (angle) => [RING.x + Math.sin((angle * Math.PI) / 180) * RING.lane, RING.y - Math.cos((angle * Math.PI) / 180) * RING.lane];
const [ARRIVES, STOPPED] = [[RIGHT_LANE, 598], [RIGHT_LANE, 578]];
const BLUE = onRing(-98);
const blueArrives = curve([[557, -60], [557, 100], [548, 180], onRing(-38), onRing(-58), onRing(-78), BLUE]);
const blueLeaves = curve([BLUE, ...[-118, -138, -158, -178, -198, -214].map(onRing), [730, 402], [790, 386], [900, 383], [1600, 383]]);
const aroundToTheRight = curve([STOPPED, [625, 545], [634, 500], ...[148, 128, 108, 90, 72, 54, 40].map(onRing), [634, 205], [625, 150], [RIGHT_LANE, 60], [RIGHT_LANE, -160]]);
const aroundToTheLeft = curve([ARRIVES, [618, 560], [596, 512], [558, 482], onRing(-140)]);
const goAround = (draw) => draw.arrow([[628, 530], ...[146, 128, 110, 92, 74, 56, 40].map(onRing), ...draw.bend([650, 214], [630, 196], [626, 165])], { length: 56, span: 38 });

export default {
  id: 'circle',
  name: 'Roundabout',
  title: 'What does the red car do?',
  picture: 'canyon',
  camera: 'circle',
  wide: [400, 60, 380, 620],
  near: [440, 370, 310, 310],
  ask: [524, 620],
  actors: {
    blue: { model: 'car', color: 'blue', at: [...BLUE, DOWN] },
    red: { model: 'car', color: 'red', at: [...ARRIVES, UP] },
  },
  intro: {
    time: 1.6,
    moves: {
      red: [leg(0, 1.6, straight([RIGHT_LANE, 760], ARRIVES), 'stop')],
      blue: [leg(0, 1.6, blueArrives, 'stop')],
    },
  },
  options: [
    {
      id: 'left',
      label: 'Go around to the left',
      rest: 0.1,
      preview: 1.4,
      oops: { time: 1.2, at: [440, 560] },
      why: 'Go around to the right!',
      moves: {
        red: [leg(0, 1.2, part(aroundToTheLeft, 0, 0.8), 'stop')],
        blue: [leg(0, 1.2, part(blueLeaves, 0, 0.02), 'start')],
      },
      marks: (draw) => draw.arrow([[618, 542], [606, 520], ...[-168, -154, -140, -126].map(onRing)]),
    },
    {
      id: 'push',
      label: 'Go around to the right without waiting',
      rest: 0.8,
      preview: 1.6,
      oops: { time: 1.4, at: [530, 640] },
      why: 'Cars inside go first!',
      moves: {
        red: [leg(0, 1.4, straight(ARRIVES, [RIGHT_LANE, 520]))],
        blue: [leg(0, 1.4, part(blueLeaves, 0, 0.12), 'start')],
      },
      marks: goAround,
    },
    {
      id: 'wait',
      label: 'Wait, then go around to the right',
      right: true,
      rest: 0.5,
      preview: 4,
      end: 6,
      lights: { red: { brake: [0.1, 2.5], blinkRight: [3.7, 4.9] }, blue: { blinkRight: [1.4, 2.8] } },
      moves: {
        red: [leg(0, 0.6, straight(ARRIVES, STOPPED), 'stop'), leg(2.6, 6, aroundToTheRight)],
        blue: [leg(0.5, 4.8, blueLeaves)],
      },
      marks: (draw) => draw.stopBar(598, 526, 652, 536) + draw.hand(700, 640, 32) + goAround(draw),
    },
  ],
  lesson: { text: 'Cars inside go first. Go around to the right.', picture: thing('sign-yield') + equals + first('car-blue') },
};
