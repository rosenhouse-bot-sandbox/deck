import { LEFT, UP, leg, straight } from '../motion.js';
import { equals, go, hand, light, space } from '../pictograms.js';

const STOPPED = [623, 588];

export default {
  id: 'light',
  name: 'Red light',
  title: 'What does the red car do?',
  picture: 'coast',
  camera: 'crossing',
  wide: [392, 140, 400, 590],
  near: [440, 350, 330, 330],
  ask: [623, 548],
  signal: { x: 728, y: 316, size: 0.86 },
  actors: {
    truck: { model: 'truck', at: [800, 367, LEFT] },
    red: { model: 'car', color: 'red', at: [623, 618, UP] },
  },
  intro: {
    time: 1.2,
    moves: {
      red: [leg(0, 1.2, straight([623, 740], [623, 618]), 'stop')],
      truck: [leg(0, 1.2, straight([1010, 367], [800, 367]), 'stop')],
    },
  },
  options: [
    {
      id: 'go',
      label: 'Drive on',
      rest: 0.2,
      preview: 1.25,
      oops: { time: 1.05, at: [622, 426] },
      moves: {
        red: [leg(0, 0.5, straight([623, 618], [623, 566]), 'start'), leg(0.5, 1.05, straight([623, 566], [623, 440]), 'stop')],
        truck: [leg(0, 1.05, straight([800, 367], [700, 367]), 'stop')],
      },
      marks: (draw) => draw.arrow([[623, 520], [623, 384]]),
    },
    {
      id: 'wait',
      label: 'Stop at the line',
      right: true,
      rest: 1.5,
      preview: 2.5,
      end: 4.6,
      green: 2.9,
      lights: { red: { brake: [0.1, 3.1] } },
      moves: {
        red: [leg(0, 0.7, straight([623, 618], STOPPED), 'stop'), leg(3.2, 4.9, straight(STOPPED, [623, -80]), 'start')],
        truck: [leg(0.1, 2.4, straight([800, 367], [180, 367]))],
      },
      marks: (draw) => draw.stopBar(598, 497, 652, 507) + draw.hand(724, 600, 40),
    },
  ],
  lesson: {
    text: 'Red means stop. Green means go.',
    picture: light('red') + equals + hand + space + light('green') + equals + go,
  },
};
