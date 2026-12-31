import { ALWAYS } from '../states.js';
import { LEFT, RIGHT, curve, leg, mix, straight } from '../motion.js';
import { equals, pullOver, thing } from '../pictograms.js';
import { FAR_LANE, NEAR_LANE } from '../road.js';

const RED = [570, NEAR_LANE];
const BLUE = [1400, FAR_LANE];
const BEHIND = [-120, NEAR_LANE];
const ASIDE = [694, 508];
const pullsOver = curve([RED, [600, 442], [630, 480], [654, 502], [674, 508], ASIDE]);
const drivesOn = curve([ASIDE, [724, 502], [764, 464], [806, 438], [850, NEAR_LANE], [1100, NEAR_LANE]]);
const slides = (k) => ({ ...curve([[620, NEAR_LANE], [672, 418], [700, 392]])(k), heading: mix(RIGHT, RIGHT - 62, k) });
// The driver works at the back wheel.
const besideWheel = ([x, y]) => [x - 66, y + 12];
const worksAt = (place) => [leg(0, 1, straight(besideWheel(place), besideWheel(place)))];

export default {
  id: 'chains',
  name: 'Snow',
  title: 'What does the red car do?',
  picture: 'sisters',
  camera: 'street',
  wide: [378, 110, 438, 545],
  near: [378, 405, 438, 250],
  ask: [574, 474],
  actors: {
    blue: { model: 'car', color: 'blue', at: [...BLUE, LEFT] },
    yellow: { model: 'car', color: 'yellow', at: [...BEHIND, RIGHT] },
    red: { model: 'car', color: 'red', at: [...RED, RIGHT] },
    driver: { model: 'driver', at: [...besideWheel(RED), RIGHT] },
  },
  intro: { time: 1.6, moves: { red: [leg(0, 1.6, straight([200, NEAR_LANE], RED), 'stop')] } },
  options: [
    {
      id: 'on',
      label: 'Drive on',
      rest: 0.2,
      preview: 1.7,
      oops: { time: 1.5, at: [660, 420] },
      why: 'Too slippery! Chains first!',
      states: { red: { brake: [0.5, 9] }, blue: { chains: ALWAYS } },
      moves: {
        red: [leg(0, 0.5, straight(RED, [620, NEAR_LANE]), 'steady'), leg(0.5, 1.5, slides, 'stop')],
        blue: [leg(0, 1.5, straight(BLUE, [779, FAR_LANE]), 'stop')],
      },
      marks: (draw) => draw.arrow([[624, NEAR_LANE], [782, NEAR_LANE]]),
    },
    {
      id: 'lane',
      label: 'Stop on the road and put on chains',
      rest: 0.6,
      preview: 2.6,
      oops: { time: 2.4, at: [500, 440] },
      why: 'Get off the road first!',
      states: { red: { brake: ALWAYS }, driver: { outside: [0.4, 9] }, yellow: { brake: [1.7, 9], chains: ALWAYS } },
      moves: { driver: worksAt(RED), yellow: [leg(0.6, 2.4, straight(BEHIND, [447, NEAR_LANE]), 'stop')] },
      marks: (draw) => draw.chains(672, 548, 30),
    },
    {
      id: 'side',
      label: 'Pull over and put on chains',
      right: true,
      rest: 1.5,
      preview: 4,
      end: 5.8,
      states: {
        red: { blinkRight: [0, 1.2], brake: [0.8, 4], chains: [2.9, 99], blinkLeft: [3.9, 5.6] },
        driver: { outside: [1.4, 3.7] },
        yellow: { chains: ALWAYS },
      },
      moves: {
        driver: worksAt(ASIDE),
        red: [leg(0, 1.2, pullsOver, 'stop'), leg(4.2, 6.6, drivesOn, 'start')],
        yellow: [leg(1.2, 3.8, straight(BEHIND, [1300, NEAR_LANE]), 'steady')],
      },
      marks: (draw) => draw.arrow([[520, NEAR_LANE], ...draw.bend([550, NEAR_LANE], [576, 440], [588, 480])], { length: 32 }) + draw.chains(782, 552, 30),
    },
  ],
  lesson: { text: 'Snow? Get off the road, then put on chains.', picture: pullOver + thing('chains') + equals + thing('car-chains') },
};
