import { ALWAYS } from '../lamps.js';
import { LEFT, UP, leg, part, straight, turn } from '../motion.js';
import { equals, goLeft, hand, light } from '../pictograms.js';
import { AT_LINE, FAR_LANE, NEAR_LANE, RIGHT_LANE } from '../road.js';

const [ARRIVES, STOPPED] = [[RIGHT_LANE, 612], [RIGHT_LANE, AT_LINE]];
const BLUE = [752, NEAR_LANE];
const intoNearLane = turn(STOPPED, [RIGHT_LANE, NEAR_LANE], [180, NEAR_LANE]);
const intoFarLane = turn(STOPPED, [RIGHT_LANE, FAR_LANE], [330, FAR_LANE]);
const arrowInto = (draw, lane, from) => draw.arrow([[RIGHT_LANE, from], ...draw.bend([RIGHT_LANE, lane + 33], [RIGHT_LANE, lane], [586, lane]), [470, lane]]);
const stopFirst = (draw) => draw.hand(706, 596, 36) + draw.stopBar(598, 497, 652, 507);

export default {
  id: 'left',
  name: 'Left turn on red',
  title: 'How do you turn left?',
  picture: 'city',
  camera: 'crossing',
  wide: [370, 0, 440, 664],
  near: [392, 328, 360, 336],
  ask: [623, 500],
  signal: { x: 722, y: 312, size: 0.72 },
  actors: {
    white: { model: 'car', color: 'white', at: [1180, FAR_LANE, LEFT] },
    blue: { model: 'car', color: 'blue', at: [...BLUE, LEFT] },
    red: { model: 'car', color: 'red', at: [...ARRIVES, UP] },
  },
  intro: {
    time: 1.2,
    lights: { red: { blinkLeft: ALWAYS } },
    moves: {
      red: [leg(0, 1.2, straight([RIGHT_LANE, 740], ARRIVES), 'stop')],
      blue: [leg(0, 1.2, straight([960, NEAR_LANE], BLUE), 'stop')],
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
      lights: { red: { blinkLeft: ALWAYS } },
      moves: {
        red: [leg(0, 0.5, straight(ARRIVES, STOPPED), 'steady'), leg(0.5, 1.3, part(intoNearLane, 0, 0.2), 'steady')],
        blue: [leg(0, 0.8, straight(BLUE, [694, NEAR_LANE]), 'stop')],
      },
      marks: (draw) => arrowInto(draw, NEAR_LANE, 500),
    },
    {
      id: 'far',
      label: 'Stop, then turn into the far lane',
      rest: 0.65,
      preview: 3.9,
      oops: { time: 3.15, at: [548, 440] },
      why: 'Use the near lane!',
      lane: FAR_LANE,
      lights: { red: { blinkLeft: ALWAYS, brake: [0.1, 2.1] } },
      moves: {
        red: [leg(0, 0.6, straight(ARRIVES, STOPPED), 'stop'), leg(2.1, 3.9, intoFarLane)],
        blue: [leg(0.7, 3.2, straight(BLUE, [-320, NEAR_LANE]))],
        white: [leg(1.9, 3.15, straight([1180, FAR_LANE], [616, FAR_LANE]), 'stop')],
      },
      marks: (draw) => stopFirst(draw) + arrowInto(draw, FAR_LANE, 478),
    },
    {
      id: 'near',
      label: 'Stop, then turn into the near lane',
      right: true,
      rest: 0.65,
      preview: 4.2,
      end: 5,
      lane: NEAR_LANE,
      lights: { red: { blinkLeft: [0, 3.7], brake: [0.1, 2.1] } },
      moves: {
        red: [leg(0, 0.6, straight(ARRIVES, STOPPED), 'stop'), leg(2.1, 3.1, part(intoNearLane, 0, 0.36), 'start'), leg(3.1, 5.1, part(intoNearLane, 0.36, 1), 'steady')],
        blue: [leg(0.7, 3.2, straight(BLUE, [-320, NEAR_LANE]))],
        white: [leg(2.6, 5.1, straight([1240, FAR_LANE], [330, FAR_LANE]), 'steady')],
      },
      marks: (draw) => stopFirst(draw) + arrowInto(draw, NEAR_LANE, 478),
    },
  ],
  lesson: {
    text: 'One-way street: stop on red, then turn left into the near lane.',
    picture: light('red') + equals + hand + goLeft,
    source: { text: 'Yes, Oregon allows this! Read it in the driver manual.', href: 'https://www.oregon.gov/odot/dmv/pages/online_manual/study-section_1.aspx' },
  },
};
