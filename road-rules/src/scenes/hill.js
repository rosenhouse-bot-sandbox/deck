import { LEFT, RIGHT, curve, leg, mix, straight } from '../motion.js';
import { awayFromCurb, equals, uphill } from '../pictograms.js';
import { FAR_LANE } from '../road.js';

const CURB = 445;
const PARKED = [664, CURB];
const BLUE = [1400, FAR_LANE];
const TURNED = 38;
const beside = [PARKED[0] + 6, CURB + 50];

// The front wheels turn first, and then the car rolls down the hill.
const parksWith = (steer, rolls) => (k) => ({ x: PARKED[0], y: PARKED[1], heading: RIGHT, steer: mix(0, steer, k), ...rolls?.(k) });
const wheelsTurn = (steer) => leg(0, 0.5, parksWith(steer), 'steady');
const rolls = (steer, x, y = CURB, turn = 0) => (k) => ({ x: mix(PARKED[0], x, k), y: mix(CURB, y, k), heading: RIGHT + turn * k, steer });

export default {
  id: 'hill',
  name: 'Steep street',
  title: 'How do you park on a hill?',
  picture: 'astoria',
  camera: 'slope',
  wide: [378, 110, 438, 560],
  near: [378, 422, 438, 246],
  ask: [664, 480],
  actors: {
    blue: { model: 'car', color: 'blue', at: [...BLUE, LEFT] },
    yellow: { model: 'car', color: 'yellow', at: [466, CURB, RIGHT] },
    red: { model: 'car', color: 'red', at: [...PARKED, RIGHT] },
    driver: { model: 'driver', at: [...beside, RIGHT] },
  },
  intro: { time: 1.8, moves: { red: [leg(0, 1.8, curve([[200, 392], [440, 392], [540, 400], [610, 434], PARKED]), 'stop')] } },
  options: [
    {
      id: 'straight',
      label: 'Leave the front wheels straight',
      rest: 0.5,
      preview: 2.4,
      oops: { time: 2.2, at: [560, 440], with: ['yellow'] },
      why: 'It rolls away!',
      moves: { red: [wheelsTurn(0), leg(0.7, 2.2, rolls(0, 560), 'start')] },
      marks: (draw) => draw.wheels(752, 604, 54, 0),
    },
    {
      id: 'curb',
      label: 'Turn the front wheels toward the curb',
      rest: 0.5,
      preview: 2.6,
      oops: { time: 2.4, at: [600, 440], with: ['blue'] },
      why: 'It rolls into the street!',
      moves: {
        red: [wheelsTurn(TURNED), leg(0.7, 2.4, rolls(TURNED, 606, 436, -36), 'start')],
        blue: [leg(0.4, 2.4, straight([1400, FAR_LANE], [686, FAR_LANE]), 'stop')],
      },
      marks: (draw) => draw.wheels(752, 604, 54, TURNED),
    },
    {
      id: 'street',
      label: 'Turn the front wheels away from the curb',
      right: true,
      rest: 0.5,
      preview: 3.6,
      end: 4,
      states: { driver: { outside: [1.6, 9] } },
      moves: {
        red: [wheelsTurn(-TURNED), leg(0.7, 1.3, rolls(-TURNED, 652), 'stop')],
        driver: [leg(1.8, 4, straight(beside, [772, CURB + 50]), 'steady')],
        blue: [leg(1.2, 4, straight(BLUE, [-300, FAR_LANE]), 'steady')],
      },
      marks: (draw) => draw.wheels(752, 604, 54, -TURNED),
    },
  ],
  lesson: { text: 'Uphill with a curb: turn the front wheels away from it.', picture: uphill + equals + awayFromCurb },
};
