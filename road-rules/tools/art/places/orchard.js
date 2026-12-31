import { CREAM, ROAD, YELLOW, band, cloud, createKit, createRandom, fill, moved, poster, wash } from '../kit.js';
import { ribbon } from '../../../src/marks.js';
import { curve } from '../../../src/motion.js';
import { nameSign } from '../names.js';

const SNOW = '#fdf6e4';

export default function orchard() {
  const { ground, rect, line, dash, stand, block, cottage, bush, put } = createKit('crossing');
  const sky = band(0, 50, '#3c7f96') + wash(42, '#6fb0ae', 6, 3) + wash(92, '#a9cfb4', 6, 8) + wash(136, '#ecdfae', 6, 5) + wash(172, '#f3c08a', 5, 2);
  // Mount McLoughlin is a cone, with a hollow on its north side.
  const mountain =
    fill('M330 262L430 226L500 184L550 142L584 104L598 92L612 100L650 140L700 184L770 226L880 262Z', '#5a628e') +
    fill('M430 226L500 184L550 142L584 104L598 92L596 128L606 158L588 184L594 214L560 204L540 226L510 208L480 230L462 220Z', SNOW) +
    fill('M584 104L598 92L596 128L606 158L588 184L594 214L574 210L572 180L584 156L578 128Z', '#c6d3e0') +
    fill('M598 92L612 100L650 140L700 184L724 200L700 198L684 208L664 184L648 190L634 160L618 162L606 130Z', '#c6d3e0') +
    fill('M612 100L650 140L700 184L724 200L704 196L668 168L640 146L622 118Z', '#94a8c6');
  const ridges =
    fill('M-10 300V232Q80 206 180 226T360 226T560 246T760 234T960 222T1190 214V310H-10Z', '#4d7a86') +
    fill('M-10 312V262Q120 240 260 256T520 262T780 258T1010 246T1190 250V322H-10Z', '#3a6b62');
  const valley =
    fill('M-10 300Q200 282 420 292T800 290T1190 282V850H-10Z', '#87ab70') +
    fill('M-10 380Q200 356 420 372T800 368T1190 360V850H-10Z', '#6f9a6a') +
    ground([[-900, 480], [440, 440], [440, 760], [-900, 760]], '#7da26c') +
    ground([[770, 440], [2000, 440], [2000, 760], [890, 760], [800, 620]], '#7da26c');
  // Pear trees bloom in rows.
  const pear = (x, y, size = 1) => {
    const crown = Array.from({ length: 17 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 16;
      return [Math.cos(angle) * 21 * size * (1 + 0.12 * Math.sin(i * 2.6)), (40 + Math.sin(angle) * 19 * (1 + 0.1 * Math.cos(i * 1.9))) * size];
    });
    const shade = crown.map(([across, up]) => [across * 0.55 + 8 * size, up * 0.8 + 4 * size]);
    return [y, stand(x, y, [crown, [[-2 * size, 0], [-2 * size, 26 * size], [2 * size, 26 * size], [2 * size, 0]], shade], ['#fdf0e2', '#5b3a34', '#e9b9ae'])];
  };
  const rows = [90, 160, 230, 300].flatMap((y) => [...[-260, -190, -120, -50, 20, 90, 160, 230].map((x) => pear(x, y)), ...[800, 870, 940, 1010, 1080, 1150, 1220, 1290, 1360].map((x) => pear(x, y))]);
  const near = [500, 580].flatMap((y) => [...[60, 140, 220].map((x) => pear(x, y, 1.05)), ...[930, 1010, 1090].map((x) => pear(x, y, 1.05))]);

  // The freeway has two roads, and the ramp joins the right one.
  const FAR = -1400;
  const edge = curve([[683, 240], [683, 360], [685, 490], [708, 580], [762, 670], [860, 780]]);
  const outside = Array.from({ length: 60 }, (_, i) => edge(i / 59)).map(({ x, y }) => [x, y]);
  const inner = curve([[621, 490], [630, 540], [656, 610], [704, 690], [780, 790]]);
  const gore = Array.from({ length: 30 }, (_, i) => inner(i / 29)).map(({ x, y }) => [x, y]);
  const taper = [[622, 40], [640, 90], [664, 140], [678, 190]];
  const shoulder = '#8d8698';
  const roads =
    rect(330, FAR, 476, 800, shoulder) + rect(344, FAR, 462, 800, ROAD) + dash(403, -1000, 403, 790, 4, 30, 34, CREAM) + line(350, FAR, 350, 790, 3.4, CREAM) + line(456, FAR, 456, 790, 3.4, YELLOW) +
    rect(484, FAR, 634, 800, shoulder) + ground([[621, 40], ...taper, ...outside, [780, 800], [621, 800]], ROAD) + rect(497, FAR, 621, 800, ROAD) +
    ground(ribbon([...taper, ...outside], 3.4), CREAM) +
    ground([...gore, [621, 800]], '#7da26c') + ground(ribbon([[621, 490], ...gore], 3.4), CREAM) + line(621, 490, 621, 790, 3.4, CREAM) +
    line(503, FAR, 503, 790, 3.4, YELLOW) + line(618, FAR, 618, 60, 3.4, CREAM) + dash(559, -1000, 559, 790, 4, 30, 34, CREAM) + dash(621, 150, 621, 490, 4.4, 20, 16, CREAM);
  const [red, white] = [['#6e2a2b', '#a8402f', '#d06a47'], ['#b99f78', '#ead8b4', CREAM]];
  const barn = cottage(760, 30, 880, 96, 56, 44, red, ['#5e2e26', '#7a4032', '#9c5a40'], { front: [[0.38, 0.3, 0.62, 1, CREAM], [0.42, 0.36, 0.58, 1, '#6e2a2b']], left: [[0.3, 0.3, 0.7, 0.8, '#6e2a2b']] });
  const silo = block(892, 40, 922, 70, 96, ['#94a8c6', '#c6d3e0', SNOW]);
  const house = cottage(180, 20, 270, 80, 44, 34, white, ['#17454b', '#2c7a78', '#66afa1'], { front: [[0.4, 0.3, 0.6, 1, '#a8402f'], [0.1, 0.34, 0.28, 0.72, '#22304a'], [0.72, 0.34, 0.9, 0.72, '#22304a']] });
  const random = createRandom(8);
  const petals = Array.from({ length: 70 }, () => `<circle cx="${(random() * 1180).toFixed(1)}" cy="${(330 + random() * 500).toFixed(1)}" r="${(1.2 + random() * 1.8).toFixed(1)}" fill="${SNOW}" opacity=".8"/>`).join('');
  const props = put([96, barn], [70, silo], [80, house], ...rows, ...near, [430, bush(302, 430, 16)], [420, bush(772, 424, 17)], [560, bush(760, 520, 17)]);
  const front = fill('M-10 850V770Q80 742 170 776T330 850Z M1190 850V760Q1110 736 1040 776T900 850Z', '#1f4f55');
  return poster(sky + cloud(740, 96, 160, '#a9cfb4', 9) + cloud(330, 78, 190, '#6fb0ae', 10) + cloud(930, 140, 170, '#ecdfae', 8) + mountain + ridges + valley + roads + props + petals + nameSign('orchard') + front, 47);
}
