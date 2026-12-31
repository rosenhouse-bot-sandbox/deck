import { CAMERAS } from '../../../src/cameras.js';
import { CREAM, INK, cloud, createKit, createRandom, fill, moved, poster } from '../kit.js';
import { nameSign } from '../names.js';

const TUFF = [['#f0b75f', '#d98a3a', '#a4552a'], ['#e9a24c', '#c8702f', '#8e4426'], ['#f4cd86', '#dfa052', '#b0652e']];

// A tower of tuff, with the sun on its left.
function spire(x, foot, width, height, [lit, body, shade], seed) {
  const random = createRandom(seed);
  const steps = 7;
  const side = (direction) => Array.from({ length: steps }, (_, i) => {
    const up = i / (steps - 1);
    return [x + direction * width * (0.5 - 0.34 * up ** 1.6 + (random() - 0.5) * 0.09), foot - height * (up * 0.93 + (random() - 0.5) * 0.05)];
  });
  const [left, right] = [side(-1), side(1)];
  const top = [x + (random() - 0.5) * width * 0.16, foot - height];
  const outline = [...left, top, ...right.toReversed()];
  const ridge = Array.from({ length: steps }, (_, i) => [x + width * (0.12 * Math.sin(i * 2.1 + seed) - 0.02), foot - (height * i) / steps]);
  const face = [...ridge, top, ...right.toReversed()];
  const holes = Array.from({ length: Math.round(height / 26) }, () => {
    const up = 0.12 + random() * 0.7;
    const [across, r] = [(random() - 0.5) * width * 0.5 * (1 - 0.5 * up), 1.6 + random() * 3.2];
    return `<ellipse cx="${x + across}" cy="${foot - height * up}" rx="${r}" ry="${r * 1.7}" fill="#5e2e26" opacity=".62"/>`;
  });
  const crack = (at) => fill([[x + at * width, foot], [x + at * width * 0.62, foot - height * 0.66], [x + at * width + width * 0.05, foot]], shade, 'opacity=".8"');
  return fill(outline, body) + fill([...left, top, ...ridge.toReversed()].slice(0, steps + 2).concat([[x - width * 0.2, foot]]), lit) + fill(face, body) + fill([...right.toReversed(), [x + width * 0.24, foot], [x + width * 0.16, foot - height * 0.5]], shade) + crack(-0.24) + crack(0.1) + holes.join('');
}

const sage = fill('M4 0L60 -14L52 -20L0 -6Z', INK, 'opacity=".26"') + fill('M-22 0Q-26 -16 -14 -18Q-12 -32 2 -28Q16 -32 18 -18Q28 -14 22 0Z', '#8fa88a') + fill('M2 0Q8 -14 4 -28Q16 -32 18 -18Q28 -14 22 0Z', '#557266');
const tuft = fill('M0 0Q-4 -20 -14 -30Q0 -24 3 -8Q5 -26 14 -36Q10 -18 9 -5Q14 -20 24 -24Q16 -10 14 0Z', '#e9c65e');
const sheep = fill('M-13 0V-12Q-16 -22 -6 -24H8L14 -31Q20 -33 23 -27L18 -22L15 -12V0H11V-10H-8V0Z', '#8a6248') + '<path d="M16 -31Q8 -40 6 -30Q6 -24 12 -25" stroke="#e7cf9f" stroke-width="3.4" fill="none"/>' + fill('M-15 -20h5v6h-5Z', CREAM);

export default function gulch() {
  const { rect, line, ground } = createKit('highway');
  const sky = [[0, '#3f8a9a'], [92, '#7fb8b0'], [156, '#c5d6b0'], [206, '#f3dca2']].map(([y, color]) => fill(`M0 ${y}H1180V420H0Z`, color)).join('');
  const clouds = cloud(600, 122, 150, '#c5d6b0', 9) + cloud(300, 74, 190, '#7fb8b0', 10) + cloud(880, 96, 180, '#7fb8b0', 9);
  const far = fill('M-10 330V250L120 226L240 246L330 214L450 240L560 226L650 246L760 218L880 240L1010 212L1190 236V330Z', '#c98f63') + fill('M330 214L450 240L560 226L650 246L760 218L880 240L860 300H340Z', '#b57850', 'opacity=".6"');
  const [honey, rust, cream] = TUFF;
  const back = [[520, 336, 62, 128, rust, 3], [476, 340, 74, 176, honey, 8], [672, 336, 66, 118, honey, 12], [724, 342, 84, 190, rust, 5], [600, 332, 44, 66, cream, 21], [428, 346, 90, 224, rust, 17], [776, 348, 92, 236, cream, 29]];
  const front = [[338, 372, 150, 296, honey, 41], [250, 384, 150, 246, rust, 44], [130, 398, 190, 330, cream, 48], [872, 374, 150, 286, honey, 52], [968, 388, 160, 330, rust, 57], [1090, 402, 190, 300, honey, 61], [20, 410, 150, 250, rust, 66]];
  const towers = (list) => list.map((each) => spire(...each)).join('');
  const slopes =
    fill('M-10 350Q200 322 420 336L591 334L780 338Q1000 324 1190 352V850H-10Z', '#b9844b') +
    fill('M-10 420Q250 346 591 352Q940 346 1190 420V850H-10Z', '#d3a45c') +
    fill('M-10 560Q300 420 540 368L486 660L440 850H-10Z', '#e2ba6e') +
    fill('M1190 560Q880 420 642 368L704 660L752 850H1190Z', '#c08d4a');
  const { crest } = CAMERAS.highway;
  const edge = (x, wobble) => Array.from({ length: 28 }, (_, i) => [x + Math.sin(i * 1.7 + wobble) * 1.4, crest + (i * (800 - crest)) / 27]);
  const strip = (x0, x1, color, wobble = 0) => ground([...edge(x0, wobble), ...edge(x1, wobble + 2).toReversed()], color);
  const random = createRandom(5);
  const stones = Array.from({ length: 150 }, () => {
    const [x, y, r] = [528 + random() * 126, crest + random() * (780 - crest), 1 + random() * 1.8];
    return line(x, y, x + r * 2, y, r * 2, random() < 0.5 ? '#a98455' : '#efdcb0');
  }).join('');
  // Wheels leave tracks, but nobody painted a line.
  const road = strip(508, 673, '#b98f58') + strip(521, 661, '#d9bb84', 1) + strip(538, 552, '#c7a56d', 3) + strip(566, 578, '#c7a56d', 4) + strip(602, 616, '#c7a56d', 5) + strip(630, 644, '#c7a56d', 6) + stones + rect(560, crest, 620, crest + 6, '#d9bb84');
  const sages = [[492, 392, 0.55], [404, 408, 0.7], [716, 404, 0.6], [770, 448, 0.9], [402, 520, 1.1], [436, 640, 1.3], [752, 660, 1.3], [806, 560, 1.1], [300, 600, 1.3], [180, 520, 1.1], [90, 640, 1.5], [940, 540, 1.1], [1040, 640, 1.4], [230, 760, 1.6], [960, 770, 1.6]];
  const tufts = [[464, 470, 0.7], [742, 490, 0.8], [420, 580, 1], [780, 600, 1], [350, 480, 0.8], [860, 480, 0.8], [350, 700, 1.3], [860, 700, 1.3], [120, 580, 1], [1100, 560, 1]];
  return poster(sky + clouds + far + towers(back) + towers(front) + slopes + road + moved(716, 372, 0.8, sheep) + moved(752, 384, 0.95, sheep) + tufts.map((each) => moved(...each, tuft)).join('') + sages.map((each) => moved(...each, sage)).join('') + nameSign('gulch'), 23);
}
