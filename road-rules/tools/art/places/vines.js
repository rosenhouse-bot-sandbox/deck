import { CREAM, GLASS, INK, ROAD, YELLOW, band, cloud, createKit, createRandom, fill, grass, moved, poster, wash } from '../kit.js';
import { nameSign } from '../names.js';

const LEAF = ['#2f6b3f', '#5c9148', '#9ab95a'];

export default function vines() {
  const { ground, rect, line, fir, block, cottage, put } = createKit('street');
  const sky =
    band(0, 60, '#3f7f92') + wash(48, '#6aa6a6', 6, 3) + wash(104, '#a4c8ae', 6, 8) + wash(160, '#e6dca4', 6, 5) + wash(204, '#f4c57c', 5, 2) + wash(238, '#ec9d63', 4, 9);
  const ridges =
    fill('M-10 300 V240 Q60 214 150 232 Q240 200 340 226 Q430 246 520 214 Q620 186 720 220 Q830 244 930 206 Q1040 190 1190 226 V300Z', '#6b6f95') +
    fill('M-10 310 V268 Q100 240 220 262 Q340 282 470 252 Q600 232 720 258 Q860 282 990 246 Q1090 232 1190 252 V400H-10Z', '#4d5f7f');

  // The rows of vines follow a hill, from its foot to its top.
  const slope = (points, foot, count, lean, [ground0, shade, body]) => {
    const top = (x) => {
      const i = Math.max(1, points.findIndex(([px]) => px >= x));
      const [[x0, y0], [x1, y1]] = [points[i - 1], points[i]];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    };
    const [left, right] = [points[0][0], points.at(-1)[0]];
    const rows = Array.from({ length: count }, (_, i) => {
      const x = left + ((i + 0.5) * (right - left)) / count;
      const w = (right - left) / count;
      const up = x + lean * w * 4;
      const y = top(Math.min(right, Math.max(left, up)));
      const tip = (dx) => `${up + dx * w * 0.4} ${y + 2}`;
      return fill(`M${x - w * 0.36} ${foot}L${tip(-0.7)}L${tip(0.7)}L${x + w * 0.36} ${foot}Z`, shade) + fill(`M${x - w * 0.36} ${foot}L${tip(-0.7)}L${tip(0)}L${x} ${foot}Z`, body);
    });
    return fill([...points, [right, foot], [left, foot]], ground0) + rows.join('');
  };
  const arc = (x0, x1, y0, rise, tilt = 0) => Array.from({ length: 25 }, (_, i) => [x0 + ((x1 - x0) * i) / 24, y0 - Math.sin((Math.PI * i) / 24) * rise + tilt * (i / 24)]);
  const hills =
    slope(arc(560, 1250, 336, 84, -14), 360, 44, -1.2, ['#c7a65e', '#3f7043', '#7ea653']) +
    slope(arc(-80, 720, 350, 92, 10), 372, 46, 1.4, ['#d9b56a', '#2f6b3f', '#6f9a4e']);

  const balloon = (x, y, r, [dark, main, light], stripe) => {
    const envelope = (k) => `M0 ${-r}C${r * 1.32 * k} ${-r} ${r * 1.18 * k} ${r * 0.42} ${r * 0.24 * k} ${r * 1.12}`;
    const slice = (from, to, color) => fill(`${envelope(to)}L${r * 0.24 * from} ${r * 1.12}C${r * 1.18 * from} ${r * 0.42} ${r * 1.32 * from} ${-r} 0 ${-r}Z`, color);
    return moved(
      x,
      y,
      1,
      `<path d="M${-r * 0.22} ${r * 1.1}L${-r * 0.13} ${r * 1.5}M${r * 0.22} ${r * 1.1}L${r * 0.13} ${r * 1.5}M0 ${r * 1.1}V${r * 1.5}" stroke="${INK}" stroke-width="${r * 0.025}"/>` +
        slice(-1, -0.62, light) +
        slice(-0.62, -0.2, stripe) +
        slice(-0.2, 0.26, main) +
        slice(0.26, 0.66, stripe) +
        slice(0.66, 1, dark) +
        fill(`${envelope(1)}L${r * 0.1} ${r * 1.12}Q${r * 0.98} ${r * 0.2} ${r * 0.42} ${-r * 0.86}Z`, INK, 'opacity=".2"') +
        fill(`M${-r * 0.24} ${r * 1.08}H${r * 0.24}V${r * 1.18}H${-r * 0.24}Z`, dark) +
        fill(`M${-r * 0.15} ${r * 1.48}H${r * 0.15}L${r * 0.12} ${r * 1.72}H${-r * 0.12}Z`, '#7a5230') +
        fill(`M${-r * 0.15} ${r * 1.48}H${r * 0.15}V${r * 1.54}H${-r * 0.15}Z`, '#c79a5b'),
    );
  };
  const balloons =
    balloon(560, 182, 66, ['#8e1f22', '#cf3a2b', '#ec6a47'], CREAM) +
    balloon(716, 214, 33, ['#17405e', '#2b7299', '#62a9c0'], '#f8cb5c') +
    balloon(436, 226, 22, ['#a9661a', '#e6a329', '#f8cb5c'], '#a8402f') +
    balloon(938, 146, 44, ['#17454b', '#2c7a78', '#66afa1'], '#f4dca6') +
    balloon(222, 168, 38, ['#3a2f4c', '#7a5a96', '#a98abb'], CREAM);

  // Mown hay lies between the hills and the road.
  const hay = fill('M-10 352 H1190 V520 H-10Z', '#e0b45c') + Array.from({ length: 9 }, (_, i) => fill(`M-10 ${376 + i * i * 1.5}H1190V${378 + i * i * 1.7 + i * 0.4}H-10Z`, i % 2 ? '#f0cd7c' : '#c9973f')).join('');
  const verge = ground([[-1500, 332], [2700, 332], [2700, 210], [-1500, 210]], '#8fa057') + ground([[-1500, 332], [2700, 332], [2700, 318], [-1500, 318]], '#a9b667');
  const road =
    rect(-1500, 262, 2700, 542, '#c79a5b') +
    rect(-1500, 262, 2700, 270, '#e2b878') +
    rect(-1500, 332, 2700, 468, ROAD) +
    rect(-1500, 338, 2700, 342, CREAM) +
    rect(-1500, 458, 2700, 462, CREAM) +
    rect(-1500, 394, 2700, 397.4, YELLOW) +
    rect(-1500, 402, 2700, 405.4, YELLOW);
  const near = rect(-1500, 542, 2700, 900, '#8fa057') + rect(-1500, 542, 2700, 552, '#a9b667') + rect(-1500, 600, 2700, 900, '#6f8a4c');

  // Posts and wires hold the vines along the road.
  const trellis = (y, from, to, step, seed) => {
    const random = createRandom(seed);
    let [back, leaves, fruit] = ['', '', ''];
    for (let x = from; x < to; x += step) {
      back += line(x, y, x, y + 0.1, 5, '#7a5230') + ground([[x - 2.4, y, 0], [x + 2.4, y, 0], [x + 2.4, y, 52], [x - 2.4, y, 52]], '#7a5230');
      for (let i = 0; i < 5; i++) {
        const cx = x + (step * (i + 0.5)) / 5 + (random() - 0.5) * 8;
        const [w, h] = [step * 0.17, 13 + random() * 7];
        const z = 30 + random() * 6;
        const leaf = (k, up, color) => ground(Array.from({ length: 9 }, (_, n) => [cx + Math.cos((n / 8) * Math.PI * 2) * w * k, y, z + up + Math.sin((n / 8) * Math.PI * 2) * h * k]), color);
        leaves += leaf(1, 0, LEAF[0]) + leaf(0.82, 3, LEAF[1]) + leaf(0.42, 8, LEAF[2]);
        if (i % 2) fruit += ground([[cx - 5, y, 24], [cx + 5, y, 24], [cx + 3, y, 13], [cx, y, 8], [cx - 3, y, 13]], '#5e3a78') + ground([[cx - 5, y, 24], [cx - 1, y, 24], [cx - 2, y, 13]], '#9a74b0');
      }
    }
    const shadow = ground([[from, y, 0], [to, y, 0], [to + 26, y - 14, 0], [from + 26, y - 14, 0]], INK, 'opacity=".22"');
    return shadow + back + leaves + fruit;
  };
  const barn = put(
    [
      150,
      cottage(196, 120, 330, 220, 74, 52, ['#6e2a2b', '#a8402f', '#d06a47'], ['#17454b', '#2c7a78', '#66afa1'], {
        front: [[0.36, 0.3, 0.64, 1, CREAM], [0.1, 0.3, 0.26, 0.64, GLASS], [0.74, 0.3, 0.9, 0.64, GLASS]],
        right: [[0.3, 0.36, 0.7, 1, CREAM]],
      }),
    ],
    [160, block(344, 160, 380, 200, 128, ['#8e7f72', '#c9b79a', CREAM])],
    [150, fir(150, 170, 170, ['#2c6a5c', '#17454b'])],
    [150, fir(110, 150, 200)],
    [160, fir(850, 180, 150)],
    [160, fir(890, 160, 190, ['#2c6a5c', '#17454b'])],
    [160, fir(935, 190, 140)],
  );
  const front =
    grass(396, 852, 1.4, '#2f6b3f') +
    grass(742, 854, 1.5, '#2f6b3f') +
    grass(470, 858, 1, '#4f8b4a');
  return poster(
    sky + cloud(300, 74, 170, '#a4c8ae', 9) + cloud(770, 66, 150, '#a4c8ae', 9) + cloud(610, 214, 150, '#f4dca6', 7) + ridges + hills + balloons + hay + verge + barn + nameSign('vines') + trellis(244, -900, 2100, 74, 5) + road + near + trellis(606, -200, 1400, 74, 9) + trellis(676, -100, 1300, 74, 14) + front,
    31,
  );
}
