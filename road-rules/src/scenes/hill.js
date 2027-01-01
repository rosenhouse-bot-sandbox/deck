import { LEFT, RIGHT, curve, leg, mix, straight } from '../motion.js';
import { equals, uphill, wheels } from '../pictograms.js';
import { FAR_LANE } from '../road.js';

const CURB = 445;
const PARKED = [664, CURB];
const BLUE = [1400, FAR_LANE];
const AWAY = -38;
const beside = [600, CURB + 50];

// The front wheels turn first, and then the car rolls down the hill to `place`, and turns by `turn`.
const parks = (steer, end, pace, [x, y], turn = 0) => ({
  rest: 0.5,
  marks: (draw) => draw.wheels(770, 604, 54, steer),
  moves: {
    red: [
      leg(0, 0.5, (k) => ({ x: PARKED[0], y: CURB, heading: RIGHT, steer: mix(0, steer, k) }), 'steady'),
      leg(0.7, end, (k) => ({ x: mix(PARKED[0], x, k), y: mix(CURB, y, k), heading: RIGHT + turn * k, steer }), pace),
    ],
  },
});
const toStreet = parks(-AWAY, 2.4, 'start', [606, 436], -36);
const holds = parks(AWAY, 1.3, 'stop', [634, CURB + 2], 9);

export default {
  id: 'hill',
  name: 'Steep street',
  title: 'How do you park on a hill?',
  picture: 'astoria',
  camera: 'steep',
  wide: [390, 110, 438, 560],
  near: [390, 422, 438, 246],
  ask: [664, 480],
  actors: {
    blue: { model: 'car', color: 'blue', at: [...BLUE, LEFT] },
    yellow: { model: 'car', color: 'yellow', at: [466, CURB, RIGHT], steer: AWAY },
    red: { model: 'car', color: 'red', at: [...PARKED, RIGHT] },
    driver: { model: 'driver', at: [...beside, LEFT] },
  },
  intro: { time: 1.8, moves: { red: [leg(0, 1.8, curve([[200, 392], [440, 392], [540, 400], [610, 434], PARKED]), 'stop')] } },
  options: [
    {
      id: 'straight',
      label: 'Leave the front wheels straight',
      why: 'It can roll away!',
      preview: 2.4,
      oops: { time: 2.2, at: [560, 440], with: ['yellow'] },
      ...parks(0, 2.2, 'start', [560, CURB]),
    },
    {
      id: 'curb',
      label: 'Turn the front wheels toward the curb',
      why: 'It can roll into the street!',
      preview: 2.6,
      oops: { time: 2.4, at: [600, 440], with: ['blue'] },
      ...toStreet,
      moves: { ...toStreet.moves, blue: [leg(0.4, 2.4, straight(BLUE, [686, FAR_LANE]), 'stop')] },
    },
    {
      id: 'street',
      label: 'Turn the front wheels away from the curb',
      right: true,
      preview: 3.8,
      end: 4.4,
      ...holds,
      states: { driver: { outside: [1.8, 9] } },
      moves: {
        ...holds.moves,
        driver: [leg(2, 4.4, straight(beside, [540, CURB + 50]), 'steady')],
        blue: [leg(1.2, 4.4, straight(BLUE, [-300, FAR_LANE]), 'steady')],
      },
    },
  ],
  lesson: { text: 'Uphill with a curb: set the brake, and turn the front wheels away from the curb.', picture: uphill + equals + wheels(AWAY) },
};
