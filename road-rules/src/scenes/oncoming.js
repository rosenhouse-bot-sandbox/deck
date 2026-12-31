import { ALWAYS } from '../lamps.js';
import { DOWN, UP, leg, part, straight, turn } from '../motion.js';
import { equals, first, goLeft, light, space, thing } from '../pictograms.js';
import { AT_LINE, FAR_LANE, LEFT_LANE, RIGHT_LANE } from '../road.js';

const [ARRIVES, STOPPED] = [[RIGHT_LANE, 612], [RIGHT_LANE, AT_LINE]];
const BLUE = [LEFT_LANE, 150];
const turnsLeft = turn(STOPPED, [RIGHT_LANE, FAR_LANE], [180, FAR_LANE]);
const arrowLeft = (draw, from) => draw.arrow([[RIGHT_LANE, from], ...draw.bend([RIGHT_LANE, FAR_LANE + 33], [RIGHT_LANE, FAR_LANE], [586, FAR_LANE]), [470, FAR_LANE]]);

export default {
  id: 'oncoming',
  name: 'Left turn on green',
  title: 'How do you turn left?',
  picture: 'lighthouse',
  camera: 'crossing',
  wide: [392, 90, 400, 590],
  near: [440, 296, 330, 384],
  ask: [623, 500],
  signal: { x: 728, y: 316, size: 0.86 },
  actors: {
    blue: { model: 'car', color: 'blue', at: [...BLUE, DOWN] },
    red: { model: 'car', color: 'red', at: [...ARRIVES, UP] },
  },
  intro: {
    time: 1.2,
    green: 0,
    lights: { red: { blinkLeft: ALWAYS } },
    moves: {
      red: [leg(0, 1.2, straight([RIGHT_LANE, 740], ARRIVES), 'stop')],
      blue: [leg(0, 1.2, straight([LEFT_LANE, -120], BLUE), 'stop')],
    },
  },
  options: [
    {
      id: 'turn',
      label: 'Turn left now',
      rest: 0.45,
      preview: 1.6,
      oops: { time: 1.4, at: [560, 390] },
      why: 'Let the blue car pass first!',
      green: 0,
      lights: { red: { blinkLeft: ALWAYS } },
      moves: {
        red: [leg(0, 0.5, straight(ARRIVES, STOPPED), 'steady'), leg(0.5, 1.4, part(turnsLeft, 0, 0.32), 'stop')],
        blue: [leg(0, 1.4, straight(BLUE, [LEFT_LANE, 293]), 'stop')],
      },
      marks: (draw) => arrowLeft(draw, 500),
    },
    {
      id: 'wait',
      label: 'Let the blue car pass, then turn left',
      right: true,
      rest: 0.65,
      preview: 4.2,
      end: 5,
      green: 0,
      lights: { red: { blinkLeft: [0, 4], brake: [0.1, 2.4] } },
      moves: {
        red: [leg(0, 0.6, straight(ARRIVES, STOPPED), 'stop'), leg(2.4, 5, turnsLeft)],
        blue: [leg(0, 2.8, straight(BLUE, [LEFT_LANE, 900]))],
      },
      marks: (draw) => draw.hand(706, 596, 36) + draw.stopBar(598, 497, 652, 507) + arrowLeft(draw, 478) + draw.first(534, 398),
    },
  ],
  lesson: { text: 'Turning left? Cars that come toward you go first.', picture: light('green') + equals + first('car-blue') + space + goLeft },
};
