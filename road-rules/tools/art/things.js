import { CHAINED_TIRE } from '../../src/pictograms.js';
import { CREAM, INK, ROAD, YELLOW, fill, moved, svg } from './kit.js';
import * as signs from './signs.js';

const LAMPS = { red: ['#ff4b33', '#5a2733'], amber: ['#ffc23a', '#57442f'], green: ['#3fd98a', '#1f4a42'] };

function signal(lit) {
  const lamps = Object.entries(LAMPS).map(([name, [on, off]], i) => {
    const y = -155 + i * 37;
    const lamp = `<circle cy="${y}" r="15.5" fill="${name === lit ? on : off}"/>`;
    if (name !== lit) return lamp + fill(`M-18 ${y - 5}Q0 ${y - 25} 18 ${y - 5}L15.5 ${y - 2}Q0 ${y - 18} -15.5 ${y - 2}Z`, '#0e1424');
    return `<circle cy="${y}" r="24" fill="${on}" opacity=".34"/>${lamp}<path d="M-9 ${y - 5}A10.5 10.5 0 0 1 3 ${y - 10}" stroke="#fff3d0" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  });
  return (
    fill('M-5 -60H5V0H-5Z', '#3a4660') +
    fill('M0 -60H5V-6H10V0H-10V-6H0Z', INK) +
    fill('M-27 -56V-172Q-27 -180 -19 -180H19Q27 -180 27 -172V-56Z', YELLOW) +
    fill('M10 -180H19Q27 -180 27 -172V-56H10Z', '#c98420') +
    fill('M-21 -61V-170Q-21 -174 -17 -174H17Q21 -174 21 -170V-61Z', INK) +
    lamps.join('')
  );
}

const deer =
  fill('M26 118L88 119L106 118L176 96L150 92L96 108L40 112Z', INK, 'opacity=".32"') +
  fill('M44 74L46 118L53 118L55 72Z M92 70L98 118L105 118L104 62Z', '#5e2e26') +
  fill('M30 70L25 118L32 118L40 76Z M80 74L77 118L84 118L92 74Z', '#8e4a2e') +
  fill(
    'M24 60C20 48 30 42 48 42C64 42 78 44 88 40C92 34 94 28 96 20L112 14C118 20 120 24 118 30L132 36C132 42 126 44 116 43C112 52 110 62 104 72C96 82 40 82 30 76C26 72 25 66 24 60Z',
    '#c26a3a',
  ) +
  fill('M30 76C40 82 96 82 104 72C110 62 112 52 116 43C106 44 104 48 98 58C88 68 56 70 26 66C27 71 28 74 30 76Z', '#8e4a2e') +
  fill('M24 60C20 48 30 42 48 42C64 42 78 44 88 40C92 34 94 28 96 20L104 17C102 32 98 42 90 48C74 54 44 48 24 60Z', '#e29a57') +
  fill('M24 58C14 54 12 46 18 42C24 44 28 48 30 52Z', '#fff3dc') +
  fill('M97 21L86 8L98 12Z', '#8e4a2e') +
  '<path d="M104 16C102 4 94 -2 88 -10M100 4C106 0 106 -6 105 -12M110 15C114 4 122 0 126 -8M116 5C112 0 113 -6 114 -12" stroke="#5e2e26" stroke-width="3.6" fill="none" stroke-linecap="round"/>' +
  `<circle cx="112" cy="25" r="2.7" fill="${INK}"/><circle cx="131" cy="37" r="3" fill="${INK}"/>`;

function road(kind) {
  const strip = (y0, y1, from, to, color) => {
    const x = (y, across) => 52 + across * (18 + (y - 8) * 0.255);
    return fill([[x(y0, from), y0], [x(y0, to), y0], [x(y1, to), y1], [x(y1, from), y1]], color);
  };
  const dashes = (from, to, color = YELLOW) => [[22, 40], [54, 80], [98, 124]].map(([y0, y1]) => strip(y0, y1, from, to, color)).join('');
  const [left, right] = [[-0.24, -0.08], [0.08, 0.24]];
  const solid = (side) => strip(20, 124, ...side, YELLOW);
  const lines = {
    broken: () => dashes(-0.11, 0.11),
    white: () => dashes(-0.11, 0.11, CREAM),
    double: () => solid(left) + solid(right),
    mine: () => solid(left) + dashes(...right),
    theirs: () => dashes(...left) + solid(right),
  };
  return (
    fill('M0 0H104V34H0Z', '#8db9a8') +
    fill('M0 20Q26 4 52 14T104 18V34H0Z', '#b5432e') +
    fill('M0 26Q50 14 104 26V124H0Z', '#d9a24e') +
    strip(20, 124, -1.12, 1.12, '#b07c38') +
    strip(20, 124, -1, 1, ROAD) +
    strip(20, 124, -0.9, -0.85, CREAM) +
    strip(20, 124, 0.85, 0.9, CREAM) +
    lines[kind]()
  );
}

const picture = (art, width, height, left = -width / 2, top = -height / 2) => ({ art: svg(width, height, art, { left, top }), width, height });
export const things = {
  stop: picture(signs.stop, 100, 100),
  'sign-train': picture(signs.train, 100, 104, -50, -52),
  'sign-deer': picture(signs.deer, 108, 108),
  'sign-winding': picture(signs.winding, 108, 108),
  'sign-yield': picture(signs.yieldSign, 112, 108, -56, -50),
  'sign-crossbuck': picture(signs.crossbuck, 100, 100, -50, -42),
  'signal-red': picture(signal('red'), 64, 184, -32, -184),
  'signal-green': picture(signal('green'), 64, 184, -32, -184),
  deer: picture(deer, 172, 140, 6, -18),
  chains: picture(CHAINED_TIRE, 112, 112),
  'line-broken': picture(road('broken'), 104, 124, 0, 0),
  'line-double': picture(road('double'), 104, 124, 0, 0),
  'line-white': picture(road('white'), 104, 124, 0, 0),
  'line-mine': picture(road('mine'), 104, 124, 0, 0),
  'line-theirs': picture(road('theirs'), 104, 124, 0, 0),
};

// The map shows a circle [x, y, radius] of each landscape.
const VIEWS = { coast: [512, 176, 118], gorge: [508, 262, 170], hood: [591, 226, 128], hills: [591, 292, 96], lake: [562, 196, 104], city: [462, 130, 112], tulips: [470, 290, 150], vines: [560, 222, 136], wheat: [500, 210, 150], canyon: [560, 196, 158], sisters: [560, 186, 128], lighthouse: [560, 196, 108], gulch: [591, 250, 190], steens: [600, 222, 130], orchard: [600, 190, 130], butte: [606, 214, 120], astoria: [560, 330, 210] };

export function medal(place, landscape, size) {
  const [x, y, radius] = VIEWS[place];
  const [middle, inner] = [size / 2, size * 0.41];
  const disc = (grow, color, shift = 0, attributes = '') => `<circle cx="${middle + shift}" cy="${middle + shift}" r="${inner + grow}" fill="${color}" ${attributes}/>`;
  return svg(
    size,
    size,
    disc(9, INK, 5, 'opacity=".38"') +
      disc(9, INK) +
      disc(6.5, CREAM) +
      `<clipPath id="medal"><circle cx="${middle}" cy="${middle}" r="${inner}"/></clipPath><g clip-path="url(#medal)">` +
      moved(middle - (x * inner) / radius, middle - (y * inner) / radius, inner / radius, landscape) +
      '</g>',
  );
}

// Shows the part of the landscape from (x, y) that is `across` wide.
export function advert(landscape, car, { width, height, x, y, across, carWidth }) {
  const scale = width / across;
  const sign = fill('M-4 0H4V120H-4Z', '#7a5230') + fill('M-4 0H1V120H-4Z', '#c79a5b') + moved(0, 0, 1.05, signs.deer);
  const scene = landscape + `<image href="${car}" x="430" y="${590 - carWidth / 2}" width="${carWidth}"/>` + moved(925, 500, 1, sign);
  return svg(width, height, moved(-x * scale, -y * scale, scale, scene));
}
