import { LEFT, UP, leg, part, straight, turn } from '../motion.js';
import { equals, goLeft, hand, light } from '../pictograms.js';

const ARRIVES = [623, 640];
const AT_LINE = [623, 588];
const NEAR_LANE = 433;
const FAR_LANE = 367;
const intoNearLane = turn(AT_LINE, [623, NEAR_LANE], [180, NEAR_LANE]);
const intoFarLane = turn(AT_LINE, [623, FAR_LANE], [330, FAR_LANE]);
const nearArrow = (draw, from) => draw.arrow([[623, from], ...draw.bend([623, 466], [623, 433], [586, 433]), [488, 433]]);
const farArrow = (draw) => draw.arrow([[623, 478], ...draw.bend([623, 400], [623, 367], [586, 367]), [488, 367]]);
const stopFirst = (draw) => draw.hand(706, 596, 36) + draw.stopBar(598, 497, 652, 507);

export default {
  id: 'left',
  name: 'Left turn',
  title: 'How do you turn left?',
  question: 'How do you turn left?',
  picture: 'city',
  camera: 'crossing',
  wide: [370, 90, 440, 700],
  near: [392, 328, 360, 340],
  ask: [623, 548],
  signal: { x: 722, y: 312, size: 0.72 },
  actors: {
    white: { model: 'car', color: 'white', at: [1180, FAR_LANE, LEFT] },
    blue: { model: 'car', color: 'blue', at: [752, NEAR_LANE, LEFT] },
    red: { model: 'car', color: 'red', at: [...ARRIVES, UP] },
  },
  intro: {
    time: 1.2,
    lights: { red: { blink: [0, Infinity] } },
    moves: {
      red: [leg(0, 1.2, straight([623, 740], ARRIVES), 'stop')],
      blue: [leg(0, 1.2, straight([960, NEAR_LANE], [752, NEAR_LANE]), 'stop')],
    },
  },
  options: [
    {
      id: 'roll',
      label: 'Turn left without stopping',
      rest: 0.45,
      preview: 1.3,
      oops: { time: 1.05, at: [590, 390] },
      why: 'Red light? Stop first!',
      lane: NEAR_LANE,
      lights: { red: { blink: [0, Infinity] } },
      moves: {
        red: [leg(0, 0.5, straight(ARRIVES, AT_LINE), 'steady'), leg(0.5, 1.3, part(intoNearLane, 0, 0.2), 'steady')],
        blue: [leg(0, 0.8, straight([752, NEAR_LANE], [694, NEAR_LANE]), 'stop')],
      },
      marks: (draw) => nearArrow(draw, 500),
    },
    {
      id: 'far',
      label: 'Stop, then turn into the far lane',
      rest: 0.65,
      preview: 3.9,
      oops: { time: 3.15, at: [548, 440] },
      why: 'Use the near lane!',
      lane: FAR_LANE,
      lights: { red: { blink: [0, Infinity], brake: [0.1, 2.1] } },
      moves: {
        red: [leg(0, 0.6, straight(ARRIVES, AT_LINE), 'stop'), leg(2.1, 3.9, intoFarLane)],
        blue: [leg(0.7, 3.2, straight([752, NEAR_LANE], [-320, NEAR_LANE]))],
        white: [leg(1.9, 3.15, straight([1180, FAR_LANE], [616, FAR_LANE]), 'stop')],
      },
      marks: (draw) => stopFirst(draw) + farArrow(draw),
    },
    {
      id: 'near',
      label: 'Stop, then turn into the near lane',
      right: true,
      rest: 0.65,
      preview: 4.2,
      end: 5,
      lane: NEAR_LANE,
      lights: { red: { blink: [0, 3.7], brake: [0.1, 2.1] } },
      moves: {
        red: [leg(0, 0.6, straight(ARRIVES, AT_LINE), 'stop'), leg(2.1, 3.1, part(intoNearLane, 0, 0.36), 'start'), leg(3.1, 5.1, part(intoNearLane, 0.36, 1), 'steady')],
        blue: [leg(0.7, 3.2, straight([752, NEAR_LANE], [-320, NEAR_LANE]))],
        white: [leg(2.6, 5.1, straight([1240, FAR_LANE], [330, FAR_LANE]), 'steady')],
      },
      marks: (draw) => stopFirst(draw) + nearArrow(draw, 478),
    },
  ],
  lesson: { text: 'Stop first. Then turn left into the nearest lane of a one-way street.', picture: light('red') + equals + hand + goLeft },
};
