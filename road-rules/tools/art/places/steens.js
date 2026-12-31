import { CAMERAS } from '../../../src/cameras.js';
import { CREAM, INK, ROAD, band, cloud, createKit, createRandom, fill, moved, poster, wash } from '../kit.js';
import { nameSign } from '../names.js';

const SNOW = '#fdf6e4';
const bunch = fill('M4 0L52 -12L46 -17L0 -5Z', INK, 'opacity=".24"') + fill('M-18 0Q-22 -14 -11 -15Q-9 -27 2 -23Q13 -27 15 -15Q23 -12 18 0Z', '#93a07e') + fill('M2 0Q7 -12 3 -23Q13 -27 15 -15Q23 -12 18 0Z', '#5f7560');
const horse = (coat, mane) =>
  fill('M2 0L74 -20L66 -25L0 -5Z', INK, 'opacity=".24"') +
  fill('M-24 0L-26 -20Q-32 -32 -24 -40Q-10 -45 8 -41L20 -58Q26 -64 30 -58L40 -47Q40 -42 34 -43L28 -46Q24 -34 20 -30L20 0H15L13 -21L-10 -20L-17 0Z', coat) +
  fill('M8 -41L20 -58L24 -61L23 -52L14 -36Z M-26 -38Q-40 -34 -37 -14Q-32 -20 -28 -30Z', mane);

export default function steens() {
  const { rect } = createKit('highway');
  const sky = band(0, 60, '#3b5f8c') + wash(48, '#6f95ac', 6, 3) + wash(104, '#a9c3b6', 6, 8) + wash(146, '#e9d9a6', 6, 5) + wash(182, '#f2b67c', 5, 2);
  // The east side of the mountain is a steep wall with gorges. Snow stays in them.
  const mountain =
    fill('M-10 300V196L70 178L150 186L240 158L330 164L410 138L470 144L540 122L600 128L668 118L730 136L800 132L870 154L960 150L1050 176L1190 170V300Z', '#6a6a97') +
    fill('M-10 196L70 178L150 186L240 158L330 164L410 138L470 144L540 122L600 128L668 118L730 136L800 132L870 154L960 150L1050 176L1190 170V186L1050 194L960 168L870 176L800 152L730 158L668 140L600 152L540 144L470 168L410 162L330 188L240 180L150 206L70 196L-10 212Z', SNOW) +
    [[90, 192, 60], [196, 186, 74], [300, 184, 78], [388, 170, 90], [486, 160, 96], [570, 148, 108], [648, 146, 108], [742, 156, 98], [836, 164, 90], [930, 172, 80], [1030, 190, 66], [1120, 190, 60]]
      .map(([x, y, h]) => fill(`M${x - 13} ${y}L${x + 13} ${y - 4}L${x + 5} ${y + h * 0.5}L${x + 12} ${y + h * 0.78}L${x} ${y + h}L${x - 4} ${y + h * 0.6}Z`, SNOW) + fill(`M${x + 13} ${y - 4}L${x + 40} ${y + 2}L${x + 34} ${y + h}L${x + 6} ${y + h}L${x + 12} ${y + h * 0.78}L${x + 5} ${y + h * 0.5}Z`, '#4d4f7d'))
      .join('') +
    fill('M-10 300V262Q90 238 190 252T400 244T620 250T840 242T1040 254T1190 246V310H-10Z', '#8d6f7f') +
    fill('M-10 310V280Q140 262 300 274T600 270T900 274T1190 268V320H-10Z', '#b98468');
  // The Alvord Desert is a dry lake.
  const playa = fill('M-10 296H1190V400H-10Z', '#f1dfb6') + [[60, 306, 200], [330, 314, 170], [690, 308, 200], [930, 318, 200], [500, 322, 90]].map(([x, y, w]) => fill(`M${x} ${y}h${w}l-14 3h${22 - w}Z`, '#d9bf8e')).join('');
  const desert =
    fill('M-10 372Q290 330 591 334Q890 330 1190 368V850H-10Z', '#cfa565') +
    fill('M-10 470Q300 362 591 357Q880 362 1190 462V850H-10Z', '#dcb876') +
    fill('M-10 640Q330 462 548 364L495 660L455 850H-10Z', '#e8cb8c') +
    fill('M1190 610Q840 440 634 362L695 660L735 850H1190Z', '#c79c5c');
  const along = (x0, x1, color) => rect(x0, CAMERAS.highway.crest, x1, 780, color);
  const road = along(509, 673, '#b58a51') + along(523, 659, ROAD) + along(529, 534, CREAM) + along(648, 653, CREAM);
  const random = createRandom(19);
  const bunches = Array.from({ length: 34 }, (_, i) => {
    const y = 372 + (i / 34) ** 1.5 * 440;
    const away = 90 + (y - 340) * 0.36 + random() * 420;
    return moved(591 + (i % 2 ? away : -away), y, 0.4 + (y - 360) / 380, bunch);
  }).join('');
  const horses = moved(424, 392, 0.62, horse('#8e4a2e', INK)) + moved(382, 404, 0.72, horse('#ead8b4', '#8a6248')) + moved(338, 388, 0.55, horse('#3e2a3c', '#1b2338'));
  return poster(sky + cloud(660, 74, 180, '#6f95ac', 9) + cloud(300, 118, 170, '#a9c3b6', 9) + cloud(880, 100, 170, '#a9c3b6', 8) + mountain + playa + desert + road + bunches + horses + nameSign('steens'), 31);
}
