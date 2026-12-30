import { RIGHT, leg, straight } from '../motion.js';
import { equals, thing } from '../pictograms.js';

const LANE = 433;
const EDGE = [606, 300];
const THROUGH = [662, 540];
const START = [150, LANE];
const why = 'A deer! Which sign tells you?';

// Without a warning, the driver brakes only when the deer is on the road.
const surprise = {
  end: 3,
  oops: { time: 2, at: [668, 420] },
  why,
  lights: { red: { brake: [1.4, 9] } },
  moves: {
    red: [leg(0.6, 1.4, straight(START, [400, LANE]), 'steady'), leg(1.4, 2, straight([400, LANE], [548, LANE]), 'stop')],
    deer: [leg(1.1, 2, straight(EDGE, [632, 412]), 'steady')],
  },
};

export default {
  id: 'sign',
  name: 'Missing sign',
  title: 'Which sign goes here?',
  question: 'Which sign goes here?',
  picture: 'hood',
  camera: 'roadside',
  wide: [392, 110, 400, 560],
  near: [392, 400, 400, 270],
  signSpot: [500, 500],
  actors: {
    deer: { model: 'deer', at: [...EDGE, RIGHT] },
    red: { model: 'car', color: 'red', at: [...START, RIGHT] },
  },
  intro: { time: 0.6 },
  options: [
    { id: 'train', label: 'Railroad crossing sign', card: 'sign-train', ...surprise },
    {
      id: 'deer',
      label: 'Deer crossing sign',
      card: 'sign-deer',
      right: true,
      end: 5.4,
      lights: { red: { brake: [1, 4] } },
      moves: {
        red: [leg(0.6, 2.4, straight(START, [508, LANE]), 'stop'), leg(4.1, 5.6, straight([508, LANE], [1000, LANE]), 'start')],
        deer: [leg(1.9, 4.1, straight(EDGE, THROUGH), 'steady'), leg(4.1, 5.4, straight(THROUGH, [860, 590]), 'steady')],
      },
    },
    { id: 'winding', label: 'Winding road sign', card: 'sign-winding', ...surprise },
  ],
  lesson: { text: 'Deer cross here. Slow down.', picture: thing('sign-deer') + equals + thing('deer') },
};
