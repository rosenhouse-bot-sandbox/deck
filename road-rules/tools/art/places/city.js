import { CREAM, GLASS, YELLOW, band, createKit, createRandom, crossing, fill, moved, poster, wash } from '../kit.js';
import { oneWay } from '../signs.js';

export default function city() {
  const kit = createKit('crossing');
  const { ground, rect, dash, fir, bush, block, post, put } = kit;
  const { roads, double, crosswalks } = crossing(kit, { far: -420 });
  const sky =
    band(0, 40, '#2e5870') + wash(30, '#5c8e94', 6, 3) + wash(62, '#a4bfa2', 6, 8) + wash(94, '#ebd9a0', 6, 6) + wash(124, '#f2b66b', 5, 2) + wash(150, '#e58657', 5, 9);
  const mountain =
    fill('M330 190 L440 98 L456 90 L470 98 L596 190Z', '#8e7a93') +
    fill('M330 190 L440 98 L456 90 L452 116 L462 134 L446 152 L452 190Z', CREAM) +
    fill('M400 131 L440 98 L456 90 L470 98 L510 128 L486 122 L474 140 L456 120 L440 140 L424 126Z', CREAM) +
    fill('M456 90 L470 98 L510 128 L486 122 L474 140 L462 118Z', '#cdbfc6');
  const hills =
    fill('M-10 220 V170 Q90 140 200 166 Q300 186 380 176 Q520 160 640 182 Q760 160 860 172 Q1000 130 1190 160 V240 H-10Z', '#3f6f72') +
    fill('M-10 230 V200 Q120 176 260 198 Q420 210 560 198 Q700 190 820 204 Q980 180 1190 196 V250 H-10Z', '#27525a');
  const river =
    band(214, 330, '#3e7f92') +
    fill('M-10 262 H1190 V330 H-10Z', '#2b6076') +
    Array.from({ length: 22 }, (_, i) => {
      const random = createRandom(i * 37 + 5);
      const x = random() * 1180;
      const w = 30 + random() * 110;
      return fill(`M${x} ${220 + i * 4}h${w}l-10 2.600h${20 - w}Z`, i % 3 ? '#7fb3af' : '#f0a66e');
    }).join('');
  // A bridge with two pointed towers, long cables and a high deck.
  const [west, east, deck, top] = [462, 730, 184, 44];
  const [green, dark, light] = ['#5fa08a', '#1f4f55', '#a9d0b0'];
  const tower = (x) => {
    const arch = (y0, y1, w) =>
      fill(`M${x - w} ${y1}V${y0 + 16}L${x} ${y0}L${x + w} ${y0 + 16}V${y1}H${x + w - 4}V${y0 + 20}L${x} ${y0 + 6}L${x - w + 4} ${y0 + 20}V${y1}Z`, green);
    const leg = (side, color) =>
      fill([[x + side * 23, 262], [x + side * 15, top + 26], [x + side * 15 - 5, top + 26], [x + side * 23 - 7, 262]], color) +
      fill([[x + side * 15 - 6, top + 28], [x + side * 15 - 2.5, top - 6], [x + side * 15 + 1, top + 28]], color);
    return (
      leg(-1, green) +
      leg(1, dark) +
      fill(`M${x - 16} ${top + 26}h32v6h-32Z M${x - 19} ${top + 78}h38v6h-38Z`, light) +
      arch(top + 34, top + 78, 13) +
      arch(top + 88, deck - 6, 16) +
      arch(deck + 14, 262, 19) +
      fill(`M${x - 34} 258h68v14h-68Z`, '#c9b79a') +
      fill(`M${x} 258h34v14h-34Z`, '#8e7f72')
    );
  };
  const cable = (x0, y0, x1, y1, sag) => {
    const points = Array.from({ length: 31 }, (_, i) => {
      const t = i / 30;
      return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)];
    });
    const hangers = points.filter(([, y]) => y < deck - 2).map(([x, y]) => `M${x} ${y}V${deck}`);
    return `<path d="${hangers.join('')}" stroke="${dark}" fill="none"/><path d="M${points.join('L')}" stroke="${light}" stroke-width="3.400" fill="none"/>`;
  };
  const truss = Array.from({ length: 60 }, (_, i) => `M${i * 20 - 10} ${deck + 10}l10 -9l10 9`).join('');
  const bridge =
    cable(west, top + 26, east, top + 26, 112) +
    cable(west, top + 26, 210, deck - 2, 26) +
    cable(east, top + 26, 985, deck - 2, 26) +
    band(deck - 3, deck, light) +
    band(deck + 1, deck + 9, dark) +
    `<path d="${truss}" stroke="${green}" stroke-width="1.600" fill="none"/>` +
    [120, 40, 1060, 1140, 210, 985].map((x) => fill([[x - 7, 270], [x - 4, deck + 8], [x + 4, deck + 8], [x + 7, 270]], green)).join('') +
    tower(west) +
    tower(east);
  const land =
    fill('M-10 306 Q200 292 420 302 T800 300 T1190 296 V850 H-10Z', '#6e8f63') +
    fill('M-10 330 H1190 V850 H-10Z', '#cdb68e') +
    fill('M-10 326 H1190 V338 H-10Z', '#4f7458');
  const near = ground([[-700, 468], [1900, 468], [1900, 760], [-700, 760]], '#cdb68e');
  const lawn = ground([[500, 40], [506, 312], [440, 312], [440, 40]], '#8fa06a') + ground([[680, 40], [674, 312], [742, 312], [742, 40]], '#8fa06a');
  const oneWayArrow = (x, y) => ground([[x - 32, y], [x - 8, y - 14], [x - 8, y - 5], [x + 30, y - 5], [x + 30, y + 5], [x - 8, y + 5], [x - 8, y + 14]], CREAM);
  const arrows = [60, 250, 440, 900, 1120].flatMap((x) => [oneWayArrow(x, 367), oneWayArrow(x, 433)]).join('');
  const streets =
    roads +
    double(590, 512, 590, 760) +
    double(590, 288, 590, -420) +
    dash(476, 400, -1200, 400, 5, 26, 20, CREAM) +
    dash(704, 400, 2200, 400, 5, 26, 20, CREAM) +
    rect(-1200, 458, 510, 462, YELLOW) +
    rect(670, 458, 2200, 462, YELLOW) +
    crosswalks +
    rect(596, 508, 654, 518, CREAM) +
    rect(526, 282, 584, 291, CREAM) +
    rect(695, 336, 704, 464, CREAM) +
    arrows;
  const windows = (columns, rows, seed) => {
    const random = createRandom(seed * 101);
    const [w, h] = [0.84 / columns, 0.8 / rows];
    return Array.from({ length: columns * rows }, (_, i) => {
      const [left, top] = [0.08 + (i % columns) * w, 0.08 + Math.floor(i / columns) * h];
      return [left + w * 0.18, top + h * 0.16, left + w * 0.82, top + h * 0.84, random() > 0.68 ? YELLOW : GLASS];
    });
  };
  const brick = ['#6e2a2b', '#a8402f', '#d06a47'];
  const cream = ['#b79f7c', '#ead8b4', CREAM];
  const ochre = ['#a9661a', '#d9932a', '#f0be5c'];
  const teal = ['#17454b', '#2c7a78', '#66afa1'];
  const plum = ['#3a2f4c', '#5e4e70', '#8e7a93'];
  const house = (x0, y0, x1, y1, height, colors, columns, rows, seed) => {
    const [shade, body, lit] = colors;
    const flat = (left, back, right, front, color) => ground([[left, back, height], [right, back, height], [right, front, height], [left, front, height]], color);
    const { shadow, art } = block(x0, y0, x1, y1, height, colors, { front: windows(columns, rows, seed), left: windows(2, rows, seed + 1), right: windows(2, rows, seed + 2) });
    const roof = flat(x0 + 7, y0 + 7, x1 - 7, y1 - 7, body) + flat(x0 + 7, y1 - 13, x1 - 7, y1 - 7, shade);
    const cornice = ground([[x0, y1, height], [x1, y1, height], [x1, y1, height - 5], [x0, y1, height - 5]], lit);
    return [y1, { shadow, art: art + roof + cornice }];
  };
  const oneWaySign = (x, y) => [y, post(x, y, 78, moved(0, 0, 0.62, oneWay))];
  const props = put(
    house(350, 150, 446, 250, 92, brick, 4, 3, 2),
    house(180, 180, 320, 290, 78, ochre, 5, 2, 7),
    house(0, 160, 150, 280, 110, teal, 5, 4, 5),
    house(756, 150, 862, 250, 84, cream, 4, 3, 4),
    house(890, 180, 1040, 290, 110, brick, 5, 4, 8),
    house(1070, 170, 1220, 280, 80, ochre, 5, 3, 3),
    house(-190, 170, -30, 280, 80, cream, 5, 3, 13),
    house(336, 566, 446, 650, 54, cream, 4, 2, 6),
    house(180, 550, 310, 640, 46, brick, 5, 3, 9),
    house(20, 550, 150, 640, 40, teal, 5, 2, 11),
    house(748, 566, 850, 650, 56, ochre, 4, 2, 10),
    house(880, 550, 1010, 640, 50, plum, 5, 2, 12),
    house(1040, 550, 1180, 640, 42, brick, 5, 2, 15),
    [300, bush(478, 304, 14)],
    [301, bush(460, 306, 11)],
    [560, bush(700, 560, 16)],
    [562, bush(720, 566, 12)],
    [130, fir(480, 120, 80)],
    [200, fir(716, 196, 90)],
    [131, fir(700, 90, 76)],
    [530, bush(474, 528, 14)],
    oneWaySign(486, 306),
    oneWaySign(830, 306),
  );
  return poster(sky + mountain + hills + river + bridge + land + near + lawn + streets + props, 16);
}
