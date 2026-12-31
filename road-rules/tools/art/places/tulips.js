import { CREAM, GLASS, INK, ROAD, YELLOW, band, cloud, createKit, createRandom, fill, moved, poster, wash } from '../kit.js';
import { nameSign } from '../names.js';
import { walk } from '../signs.js';

const RED = ['#b32c2c', '#d8432f', '#f0764c'];
const PINK = ['#b84a6a', '#e07a8f', '#f5b0b0'];
const GOLD = ['#c98a1c', '#f2b12e', '#fbd466'];
const PLUM = ['#4e3a6b', '#7a5a96', '#a98abb'];
const WHITE = ['#cdbfa0', '#fbf0d9', '#ffffff'];
const COLORS = [RED, RED, GOLD, PINK, PINK, PLUM, WHITE, GOLD, GOLD];
const colorOf = (i, side) => COLORS[(i + (side > 0 ? 3 : 0)) % COLORS.length];
const [ROW, GAP] = [40, 13];

export default function tulips() {
  const { at, rect, line, fir, block, cottage, post, put } = createKit('crossing');
  const sky =
    band(0, 50, '#4f9aa6') + wash(38, '#7cb8b3', 6, 3) + wash(84, '#a9d0b8', 6, 8) + wash(128, '#d8dfb4', 5, 6) + wash(162, '#f4dca6', 5, 2) + wash(192, '#f3bd8f', 4, 9);
  const hills =
    fill('M-10 262 V206 Q80 170 190 198 Q290 220 380 190 Q470 168 560 196 Q660 214 760 184 Q880 158 980 192 Q1090 214 1190 182 V262Z', '#5f8fa0') +
    fill('M-10 272 V232 Q120 204 260 228 Q400 250 540 222 Q700 206 840 232 Q1000 250 1190 218 V272Z', '#3f7480') +
    fill('M-10 292 V262 Q160 240 340 258 T700 254 T1190 250 V292Z', '#2a5c5c');
  const firs = Array.from({ length: 74 }, (_, i) => {
    const random = createRandom(i * 97 + 3);
    const [x, h] = [i * 16.4 - 8 + random() * 9, 20 + random() * 22];
    return fill(`M${x} ${286 - h}l${h * 0.26} ${h}h${-h * 0.52}Z`, i % 3 ? '#1f4f4c' : '#2f6b57');
  }).join('');
  const field = fill('M-10 282 H1190 V850 H-10Z', '#6f9a4e');
  // The rows of flowers go to the horizon, on both sides of the road, and leave room for a path across.
  const rows = [];
  for (let i = 0; i < 46; i++) {
    for (const side of [-1, 1]) {
      const [shade, body, lit] = colorOf(i, side);
      const inner = 590 + side * (92 + i * (ROW + GAP));
      const strip = (from, to, y0, y1, color) => rect(Math.min(inner + side * from, inner + side * to), y0, Math.max(inner + side * from, inner + side * to), y1, color);
      for (const [y0, y1] of [[-1500, 350], [452, 760]]) {
        rows.push(strip(-4, ROW + 4, y0, y1, '#3f7043') + strip(0, ROW, y0, y1, body) + (side < 0 ? strip(0, 12, y0, y1, shade) + strip(28, ROW, y0, y1, lit) : strip(0, 12, y0, y1, lit) + strip(28, ROW, y0, y1, shade)));
      }
    }
  }
  const path = rect(-900, 362, 2100, 440, '#d9b27a') + rect(-900, 362, 2100, 370, '#ecd09c');
  const road =
    rect(511, -1500, 669, 760, CREAM) +
    rect(522, -1500, 658, 760, ROAD) +
    [586, 594].map((x) => line(x, 480, x, 760, 3.4, YELLOW) + line(x, 330, x, -1500, 3.4, YELLOW)).join('') +
    Array.from({ length: 7 }, (_, i) => rect(530 + i * 18.4, 362, 540 + i * 18.4, 438, CREAM)).join('') +
    rect(596, 460, 654, 472, CREAM) +
    rect(526, 328, 584, 340, CREAM);
  const tulip = (x, y, [shade, body, lit], height) => {
    const [across, down] = at(x, y, 0);
    const scale = at(x + 1, y, 0)[0] - across;
    return moved(
      across,
      down,
      scale,
      fill(`M-1 0V${-height}H1V0Z`, '#2f6b3f') +
        fill(`M0 0Q-9 -8 -8 -20Q-2 -12 0 0Q8 -8 9 -18Q3 -12 0 0Z`, '#4f8b4a') +
        fill(`M-6.5 ${-height - 12}Q-7 ${-height + 1} 0 ${-height + 1}Q7 ${-height + 1} 6.500 ${-height - 12}L3 ${-height - 7}L0 ${-height - 14}L-3 ${-height - 7}Z`, body) +
        fill(`M-6.5 ${-height - 12}Q-7 ${-height + 1} 0 ${-height + 1}L-3 ${-height - 7}Z`, lit) +
        fill(`M6.5 ${-height - 12}Q7 ${-height + 1} 1 ${-height + 1}L3 ${-height - 7}Z`, shade),
    );
  };
  const random = createRandom(77);
  const flowers = [];
  for (let i = 0; i < 9; i++) {
    for (const side of [-1, 1]) {
      const inks = colorOf(i, side);
      for (let y = 466; y < 756; y += 17) flowers.push([y + random() * 8, 590 + side * (92 + i * (ROW + GAP) + 6 + random() * (ROW - 12)), inks, 17 + random() * 6]);
    }
  }
  const blooms = flowers.toSorted(([a], [b]) => a - b).map(([y, x, inks, height]) => tulip(x, y, inks, height)).join('');

  const mill = (x, y) => {
    const turn = (angle) => `<g transform="rotate(${angle})">${fill('M-2.5 0H2.5V-98H-2.5Z', '#5e3a34')}${fill('M2 -22H22V-96H2Z', CREAM)}${fill('M2 -22H9V-96H2Z', '#e3cfa4')}${[-34, -47, -60, -73, -86].map((v) => fill(`M2 ${v}H22V${v + 1.8}H2Z`, '#a8402f')).join('')}</g>`;
    const [across, down] = at(x, y, 0);
    return moved(
      across,
      down,
      1,
      fill('M4 0L150 -34L118 -46L26 -6Z', INK, 'opacity=".26"') +
        fill('M-34 0L-22 -112H22L34 0Z', '#a8402f') +
        fill('M-34 0L-22 -112H-6L-10 0Z', '#d06a47') +
        fill('M12 0L8 -112H22L34 0Z', '#6e2a2b') +
        fill('M-40 -36H40V-30H-40Z', CREAM) +
        fill('M-40 -36H40V-33H-40Z M-38 -36V-48M-19 -36V-48', '#7a5230') +
        fill('M-9 0V-22Q0 -32 9 -22V0Z', '#2c3650') +
        fill('M-5 -58h10v15h-10Z M-4.500 -92h9v13h-9Z', GLASS) +
        fill('M-26 -112Q-22 -142 0 -146Q22 -142 26 -112Z', '#2c7a78') +
        fill('M0 -146Q22 -142 26 -112H8Q10 -134 0 -146Z', '#17454b') +
        `<g transform="translate(-2 -124)">${[24, 114, 204, 294].map(turn).join('')}<circle r="5" fill="${INK}"/></g>`,
    );
  };
  const props = put(
    [
      -40,
      cottage(760, -90, 900, 0, 74, 50, ['#6e2a2b', '#a8402f', '#d06a47'], ['#3a2f4c', '#5e4e70', '#8e7a93'], {
        front: [[0.38, 0.36, 0.62, 1, CREAM], [0.12, 0.3, 0.26, 0.6, GLASS], [0.74, 0.3, 0.88, 0.6, GLASS]],
        left: [[0.3, 0.4, 0.7, 1, CREAM]],
      }),
    ],
    [-30, block(920, -70, 960, -30, 130, ['#8e7f72', '#c9b79a', CREAM])],
    [-60, fir(1010, -60, 170)],
    [-50, fir(1060, -80, 210, ['#2c6a5c', '#17454b'])],
    [-40, fir(720, -110, 130)],
    [-40, fir(180, -120, 190)],
    [-40, fir(120, -90, 150, ['#2c6a5c', '#17454b'])],
    [-40, fir(20, -110, 220)],
  );
  const sign = put([560, post(736, 560, 84, moved(0, 0, 0.62, walk))]);
  return poster(
    sky + cloud(640, 92, 170, '#e6ecc8', 9) + cloud(250, 120, 190, '#d8dfb4', 9) + cloud(900, 70, 150, '#a9d0b8', 8) + hills + firs + field + rows.join('') + path + road + mill(330, 20) + props + nameSign('tulips') + blooms + sign,
    21,
  );
}
