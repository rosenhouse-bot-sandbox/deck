import { CAMERAS } from '../../../src/cameras.js';
import { CREAM, INK, ROAD, cloud, createKit, fill, moved, poster } from '../kit.js';
import { nameSign } from '../names.js';

const SHADOW = 'opacity=".26"';
// Stripes are [height, color], from the top of a hill to its foot.
const STRIPES = {
  deep: [[1.2, '#d9a24e'], [0.84, '#b5432e'], [0.7, '#e7b765'], [0.6, '#8e2f33'], [0.48, '#d06a47'], [0.4, '#f1d08a'], [0.3, '#a8402f'], [0.2, '#3e2a3c'], [0.14, '#d9a24e']],
  bright: [[1.2, '#e7b765'], [0.8, '#c1502f'], [0.64, '#f1d08a'], [0.54, '#a8402f'], [0.42, '#4a2e3c'], [0.36, '#d9a24e'], [0.2, '#b5432e']],
};

function hill(x, foot, width, height, stripes, i) {
  const outline = fill(`M${x - width} ${foot}Q${x - width * 0.62} ${foot - height * 0.98} ${x - width * 0.1} ${foot - height}Q${x + width * 0.5} ${foot - height * 1.02} ${x + width} ${foot}Z`);
  const layers = stripes.map(([up, color]) => {
    const [y, wave] = [foot - height * up, height * 0.16];
    return fill(`M${x - width - 5} ${y + wave * 0.4}Q${x - width * 0.5} ${y - wave} ${x} ${y - wave * 0.2}T${x + width + 5} ${y + wave * 0.6}V${foot + 9}H${x - width - 5}Z`, color);
  });
  const top = foot - height * 1.1;
  const side = fill(`M${x + width * 0.3} ${top}Q${x + width * 0.4} ${foot - height * 0.5} ${x + width * 0.24} ${foot}H${x + width * 1.1}V${top}Z`, INK, SHADOW);
  const fold = fill(
    [[x - width * 0.3, top], [x - width * 0.16, foot - height * 0.4], [x - width * 0.34, foot], [x - width * 0.1, foot], [x - width * 0.04, foot - height * 0.46], [x - width * 0.12, top]],
    INK,
    SHADOW,
  );
  return `<clipPath id="hill-${i}">${outline}</clipPath><g clip-path="url(#hill-${i})">${layers.join('')}${side}${fold}</g>`;
}

const sage =
  fill('M4 0 L60 -14 L52 -20 L0 -6Z', INK, SHADOW) + fill('M-22 0 Q-26 -16 -14 -18 Q-12 -32 2 -28 Q16 -32 18 -18 Q28 -14 22 0Z', '#8fa88a') + fill('M2 0 Q8 -14 4 -28 Q16 -32 18 -18 Q28 -14 22 0Z', '#557266');
const juniper =
  fill('M0 0 L96 -40 L70 -44 L0 -8Z', INK, SHADOW) +
  fill('M-3 -10H3V2H-3Z', '#5b3a34') +
  fill('M-20 -8 Q-30 -26 -20 -36 Q-20 -60 -4 -76 Q4 -84 8 -72 Q22 -58 20 -36 Q30 -24 20 -8Z', '#2f6b57') +
  fill('M2 -8 Q10 -40 4 -78 L8 -72 Q22 -58 20 -36 Q30 -24 20 -8Z', '#17454b');

export default function hills() {
  const { rect } = createKit('highway');
  const bands = [[0, '#5f9ea0'], [118, '#8db9a8'], [164, '#bfd0a8'], [204, '#ebdda6'], [238, '#f3c678']];
  const sky = bands.map(([y, color]) => fill(`M0 ${y}H1180V420H0Z`, color)).join('');
  const clouds = cloud(605, 150, 160, '#ebdda6', 9) + cloud(365, 190, 130, '#f6e6b8', 8) + cloud(80, 140, 200, '#ebdda6', 10) + cloud(900, 186, 190, '#f6e6b8', 9);
  const ridge = fill('M-10 300 V240 Q120 214 260 238 T525 246 T665 236 T900 234 T1190 226 V360 H-10Z', '#7d8f93');
  const { deep, bright } = STRIPES;
  const painted = [
    [70, 400, 200, 178, bright],
    [1110, 400, 200, 184, deep],
    [260, 392, 170, 140, bright],
    [920, 392, 180, 150, bright],
    [725, 340, 150, 110, bright],
    [435, 346, 170, 122, deep],
    [591, 344, 110, 74, bright.map(([up, color]) => [up * 1.1, color])],
  ];
  const valley = fill('M-10 390 Q300 336 591 334 Q880 336 1190 386 V850 H-10Z', '#b98a52');
  const slopes =
    fill('M-10 470 Q300 362 591 357 Q880 362 1190 462 V850 H-10Z', '#d9a24e') +
    fill('M-10 600 Q330 450 548 364 L495 660 L455 850 H-10Z', '#e7b765') +
    fill('M1190 580 Q840 440 634 362 L695 660 L735 850 H1190Z', '#c48a3a') +
    fill('M-10 730 Q160 640 380 700 L330 850 H-10Z', '#d9a24e') +
    fill('M1190 720 Q1010 640 830 700 L870 850 H1190Z', '#b57a30');
  const along = (x0, x1, color) => rect(x0, CAMERAS.highway.crest, x1, 780, color);
  const road = along(509, 673, '#b07c38') + along(523, 659, ROAD) + along(529, 534, CREAM) + along(648, 653, CREAM);
  const junipers = [[461, 372, 0.55], [429, 392, 0.75], [729, 376, 0.62], [761, 408, 0.8], [230, 420, 0.9], [176, 446, 1.1], [60, 470, 1], [960, 430, 0.9], [1030, 470, 1.15], [1130, 452, 0.9]];
  const sages = [[495, 424, 0.7], [419, 500, 1], [725, 470, 0.9], [763, 560, 1.2], [437, 610, 1.3], [745, 660, 1.2], [320, 560, 1.1], [240, 660, 1.4], [100, 580, 1.2], [60, 740, 1.6], [900, 570, 1.1], [1010, 640, 1.4], [1120, 570, 1.2], [930, 760, 1.6]];
  const plants = [...junipers.map((place) => [...place, juniper]), ...sages.map((place) => [...place, sage])];
  return poster(sky + clouds + ridge + painted.map((each, i) => hill(...each, i)).join('') + valley + slopes + road + plants.map((plant) => moved(...plant)).join('') + nameSign('hills'), 9);
}
