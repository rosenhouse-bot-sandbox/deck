import { RING, ROAD_EDGES } from '../../../src/road.js';
import { CREAM, ROAD, YELLOW, band, cloud, createKit, createRandom, fill, grass, gull, moved, poster, wash } from '../kit.js';
import { nameSign } from '../names.js';
import { yieldSign } from '../signs.js';

export default function canyon() {
  const { ground, rect, line, bush, stand, post, put } = createKit('circle');
  const sky = band(0, 40, '#2e6a86') + wash(30, '#5796a6', 6, 3) + wash(76, '#93bfb4', 6, 8) + wash(124, '#d9d9a4', 6, 5) + wash(170, '#f2c77e', 5, 2) + wash(212, '#ea9a62', 4, 9);
  const far =
    fill('M-10 300 V236 L70 224 L150 238 L240 214 L330 236 L430 222 L520 240 L640 218 L760 236 L880 210 L990 232 L1090 216 L1190 230 V300Z', '#8a6f92') +
    fill('M-10 310 V262 Q200 244 420 262 T820 256 T1190 260 V310Z', '#5f6f7a');
  // A tower of rock has the corners [across, down] on its lit left side, its edge and its shaded right side.
  const tower = (left, edge, right, foot, [lit, body, shade]) => {
    const [first, last] = [edge[0], edge.at(-1)];
    const half = edge.map(([x, y], i) => [x - (x - (left[Math.min(i, left.length - 1)][0])) * 0.45, y + 6]);
    return (
      fill([...left, [left.at(-1)[0] - 6, foot], [last[0], foot], ...edge.toReversed()], body) +
      fill([...left, [left.at(-1)[0] - 6, foot], [half.at(-1)[0], foot], ...half.toReversed()], lit) +
      fill([first, ...right, [right.at(-1)[0] + 6, foot], [last[0], foot], ...edge.toReversed()], shade)
    );
  };
  const TAN = ['#f5b26a', '#d98149', '#8e4138'];
  const RUST = ['#e8925a', '#c0603e', '#6b2f38'];
  const DUSK = ['#c98a70', '#a3625c', '#5e3a4e'];
  const rocks =
    tower([[210, 214], [186, 236], [170, 262]], [[240, 206], [246, 240], [250, 280]], [[272, 214], [296, 240], [318, 270]], 330, DUSK) +
    tower([[832, 196], [812, 222], [796, 256]], [[868, 184], [876, 226], [880, 280]], [[904, 196], [930, 226], [956, 262]], 330, DUSK) +
    tower([[330, 170], [318, 200], [300, 226], [286, 268]], [[362, 150], [368, 190], [360, 230], [366, 290]], [[384, 164], [398, 200], [420, 226], [438, 262]], 334, RUST) +
    tower([[708, 150], [694, 186], [682, 214], [660, 260]], [[738, 128], [748, 172], [742, 220], [750, 290]], [[762, 140], [778, 180], [800, 212], [826, 262]], 334, RUST) +
    tower([[430, 118], [418, 152], [404, 176], [396, 214], [382, 262]], [[466, 84], [476, 132], [468, 180], [474, 230], [470, 300]], [[488, 100], [498, 140], [512, 168], [520, 214], [534, 264]], 338, TAN) +
    tower([[596, 96], [588, 132], [574, 160], [566, 206], [548, 262]], [[634, 62], [642, 112], [634, 166], [644, 222], [638, 300]], [[656, 78], [666, 122], [684, 152], [690, 204], [708, 262]], 338, TAN) +
    tower([[520, 150], [512, 180], [508, 214], [498, 262]], [[538, 132], [544, 170], [540, 220], [546, 296]], [[556, 146], [562, 178], [574, 214], [584, 262]], 338, RUST) +
    // Cracks and ledges.
    fill('M404 176L436 168L474 178L470 186L436 178L402 186Z M566 206L600 196L642 212L640 220L600 206L564 216Z M300 226L330 220L362 232L360 238L330 228L298 234Z M682 214L710 206L744 222L742 228L710 214L680 222Z', '#8e4138', 'opacity=".55"') +
    fill('M446 130L452 200L444 262L440 200Z M612 110L616 176L606 250L604 176Z M336 190L340 236L332 280L330 236Z M716 160L722 214L712 262L710 214Z', '#a8513c', 'opacity=".7"') +
    fill('M640 118L660 126L676 150L668 152L652 134L640 130Z M474 136L492 146L506 168L498 170L486 152L474 146Z', '#5e2c3a');
  const scree =
    fill('M-10 340 V300 Q120 286 240 306 Q330 292 430 312 Q540 300 640 314 Q760 296 880 312 Q1040 292 1190 306 V340Z', '#b5633f') +
    fill('M-10 350 V318 Q160 306 330 322 T680 324 T1190 316 V350Z', '#d99a5b');
  const river =
    fill('M-10 366 V338 Q140 326 300 340 T640 342 T940 334 T1190 338 V366 Q940 372 640 364 T-10 366Z', '#2b7299') +
    Array.from({ length: 16 }, (_, i) => {
      const random = createRandom(i * 43 + 11);
      const [x, w] = [random() * 1180, 40 + random() * 110];
      return fill(`M${x} ${344 + (i % 5) * 4}h${w}l-9 2h${18 - w}Z`, i % 3 ? '#7fc0cc' : '#f2b56e');
    }).join('');
  const bank = fill('M-10 360 Q140 352 300 362 T640 360 T940 356 T1190 362 V850 H-10Z', '#93a85a') + fill('M-10 376 Q200 364 420 378 T820 372 T1190 380 V850 H-10Z', '#dcb26a');
  const juniperFar = Array.from({ length: 26 }, (_, i) => {
    const random = createRandom(i * 131 + 17);
    const [x, h] = [i * 47 + random() * 26 - 10, 16 + random() * 14];
    return fill(`M${x} ${372 + random() * 6}q${-h * 0.5} ${-h * 0.4} ${-h * 0.12} ${-h}q${h * 0.24} ${-h * 0.5} ${h * 0.36} 0q${h * 0.36} ${h * 0.6} ${-h * 0.12} ${h}Z`, i % 2 ? '#2f6b57' : '#1f4f4c');
  }).join('');

  const { left, right } = ROAD_EDGES;
  const [back, front] = [-1, 1].map((side) => RING.y + (side * (right - left)) / 2);
  const disc = (radius, dx = 0, dy = 0) => Array.from({ length: 72 }, (_, i) => [RING.x + dx + Math.cos((i / 36) * Math.PI) * radius, RING.y + dy + Math.sin((i / 36) * Math.PI) * radius]);
  const arms = (grow, color) => rect(left - grow, -450, right + grow, 790, color) + rect(-1800, back - grow, 3000, front + grow, color);
  // Islands part the lanes where the arms meet the ring.
  const wedge = (dx, dy) => {
    const from = (d, side) => [RING.x + dx * d + dy * side, RING.y + dy * d + dx * side];
    const shape = (tip, base, width, color) => ground([from(tip, 0), from(base, width), from(base, -width)], color);
    return shape(306, 192, 8, CREAM) + shape(290, 197, 4.5, '#93a85a');
  };
  // Each arm goes from the middle in the direction (dx, dy), for a length.
  const ARMS = [[0, 1, 430], [0, -1, 800], [1, 0, 1400], [-1, 0, 1400]];
  const middleLines = ([dx, dy, length]) =>
    [-4, 4].map((side) => line(RING.x + dx * 308 + dy * side, RING.y + dy * 308 + dx * side, RING.x + dx * length + dy * side, RING.y + dy * length + dx * side, 3.4, YELLOW)).join('');
  // Whoever enters waits at the broken line.
  const waitingLine = (dx, dy) =>
    Array.from({ length: 4 }, (_, i) => {
      const [d, side] = [178, 17 + i * 12.5];
      const place = (a, b) => [RING.x + dx * a + dy * b, RING.y + dy * a - dx * b];
      return ground([place(d, side), place(d, side + 8), place(d + 8, side + 8), place(d + 8, side)], CREAM);
    }).join('');
  const roads =
    arms(10, CREAM) +
    ground(disc(RING.outer + 10), CREAM) +
    arms(0, ROAD) +
    ground(disc(RING.outer), ROAD) +
    ARMS.map((arm) => middleLines(arm) + wedge(...arm) + waitingLine(...arm)).join('') +
    ground(disc(RING.inner + 9), CREAM) +
    ground(disc(RING.inner), '#c0603e') +
    ground(disc(RING.inner - 8), '#93a85a') +
    ground(disc(RING.inner - 22, -4, -4), '#a9b667');

  const rock = (x, y, w, h, [lit, body, shade] = TAN) =>
    stand(x, y, [[[-w, 0], [-w * 0.8, h * 0.6], [-w * 0.2, h], [w * 0.5, h * 0.8], [w, 0]], [[-w * 0.2, h], [w * 0.5, h * 0.8], [w, 0], [w * 0.1, 0]], [[-w, 0], [-w * 0.8, h * 0.6], [-w * 0.2, h], [-w * 0.5, 0]]], [body, shade, lit]);
  const juniper = (x, y, h) =>
    stand(
      x,
      y,
      [
        [[-0.04, 0], [-0.04, 0.1], [-0.3, 0.12], [-0.38, 0.3], [-0.26, 0.4], [-0.32, 0.56], [-0.18, 0.66], [-0.2, 0.84], [-0.04, 0.9], [0.03, 1], [0.12, 0.84], [0.26, 0.76], [0.22, 0.6], [0.36, 0.48], [0.28, 0.36], [0.4, 0.22], [0.24, 0.1], [0.05, 0.1], [0.05, 0]],
        [[0.03, 1], [0.12, 0.84], [0.26, 0.76], [0.22, 0.6], [0.36, 0.48], [0.28, 0.36], [0.4, 0.22], [0.24, 0.1], [0.05, 0.1], [0.12, 0.3], [0.02, 0.42], [0.1, 0.6], [0, 0.74]],
        [[-0.2, 0.84], [-0.04, 0.9], [-0.08, 0.72], [-0.18, 0.66]],
        [[-0.32, 0.56], [-0.18, 0.66], [-0.1, 0.5], [-0.26, 0.4]],
        [[-0.38, 0.3], [-0.26, 0.4], [-0.14, 0.24], [-0.3, 0.12]],
      ].map((shape) => shape.map(([across, up]) => [across * h, up * h])),
      ['#3f7a5a', '#1f4f4c', '#6f9a5c', '#6f9a5c', '#6f9a5c'],
    );
  const sage = ['#b3bf8a', '#7d9468'];
  // Low plants, so that the cars behind them can be seen.
  const island = put(
    [310, rock(572, 312, 20, 17)],
    [330, rock(610, 330, 26, 22, RUST)],
    [338, bush(556, 340, 13, sage)],
    [352, bush(630, 356, 12, ['#e07a8f', '#a8402f'])],
    [366, bush(566, 370, 13, ['#f2b12e', '#c98420'])],
    [374, bush(600, 378, 14, sage)],
    [384, bush(622, 386, 10, ['#f2b12e', '#c98420'])],
  );
  const plants = put(
    [120, juniper(480, 120, 88)],
    [90, juniper(432, 60, 110)],
    [140, juniper(716, 130, 96)],
    [60, juniper(760, 40, 120)],
    [150, bush(462, 168, 17, sage)],
    [160, bush(738, 170, 18, sage)],
    [180, rock(420, 190, 26, 24)],
    [150, juniper(330, 150, 110)],
    [160, juniper(860, 160, 120)],
    [200, juniper(200, 190, 110)],
    [190, juniper(1010, 190, 100)],
    [560, bush(480, 570, 18, sage)],
    [590, rock(452, 600, 24, 22)],
    [604, juniper(410, 620, 84)],
    [592, post(706, 592, 80, moved(0, 0, 0.62, yieldSign))],
    [560, bush(740, 560, 18, sage)],
    [630, juniper(760, 640, 96)],
    [600, rock(716, 612, 20, 18, RUST)],
    [640, juniper(300, 650, 110)],
    [650, juniper(880, 650, 110)],
    [540, bush(330, 540, 20, sage)],
    [548, bush(860, 550, 20, sage)],
  );
  const light = fill('M-10 560Q180 536 330 590Q440 640 420 740T360 850H-10Z M1190 548Q940 536 820 600Q740 650 790 750T850 850H1190Z', '#e9c684') + fill('M-10 690Q120 670 190 740T170 850H-10Z M1190 700Q1040 690 1010 760T1050 850H1190Z', '#f3d79c');
  const corner = grass(404, 856, 1.3, '#2f6b57') + grass(752, 856, 1.4, '#2f6b57') + grass(436, 860, 1, '#7d9468');
  return poster(
    sky + cloud(130, 96, 180, '#93bfb4', 9) + cloud(760, 84, 190, '#d9d9a4', 9) + cloud(300, 128, 120, '#d9d9a4', 7) + gull(700, 60, 0.8) + gull(560, 70, 1) + moved(0, -14, 1, far + rocks + scree + river + bank + juniperFar) + light + roads + island + plants + nameSign('canyon') + corner,
    35,
  );
}
