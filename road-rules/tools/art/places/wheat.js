import { CREAM, GLASS, INK, ROAD, YELLOW, band, cloud, createKit, createRandom, fill, moved, poster, wash } from '../kit.js';
import { nameSign } from '../names.js';

export default function wheat() {
  const { at, ground, rect, line, fir, block, cottage, put } = createKit('crossing');
  const sky = band(0, 40, '#2f6f8a') + wash(28, '#5597a3', 6, 3) + wash(66, '#8dbbb0', 6, 8) + wash(104, '#d5dba8', 6, 5) + wash(140, '#f4d68c', 5, 2) + wash(176, '#f0b066', 4, 9);
  // Every peak has a side in the light and a side in the shade.
  const range = (peaks, foot, [lit, shade, snow, snowShade]) =>
    peaks
      .map(([x, y, half]) => {
        const up = foot - y;
        const on = (k, dy) => [x + half * k, y + up * dy];
        return (
          fill([[x, y], on(-1, 1), on(0.16, 1), on(0.05, 0.5)], lit) +
          fill([[x, y], on(0.05, 0.5), on(0.16, 1), on(1, 1)], shade) +
          fill([[x, y], on(-0.42, 0.42), on(-0.32, 0.38), on(-0.3, 0.58), on(-0.18, 0.4), on(-0.1, 0.62), on(0.04, 0.44)], snow) +
          fill([[x, y], on(0.04, 0.44), on(0.12, 0.56), on(0.2, 0.36), on(0.3, 0.5), on(0.38, 0.38)], snowShade)
        );
      })
      .join('');
  const mountains =
    range([[60, 128, 130], [250, 118, 120], [410, 132, 110], [820, 126, 130], [990, 112, 130], [1140, 130, 120]], 250, ['#8a86b0', '#625f8c', '#e8e2dc', '#b3b6d0']) +
    range([[150, 104, 130], [336, 92, 130], [488, 70, 128], [606, 98, 100], [716, 76, 130], [900, 100, 130], [1070, 88, 130]], 262, ['#7c78a6', '#4e4c78', '#fdf6e4', '#a9b5d3']);
  const foothills =
    fill('M-10 290 V236 Q90 214 200 232 Q330 250 440 228 Q560 212 680 232 Q800 248 920 224 Q1050 210 1190 230 V290Z', '#3f6f72') +
    fill('M-10 300 V258 Q140 240 300 256 T640 252 T960 250 T1190 252 V300Z', '#2a5a58');
  const field = fill('M-10 276 Q300 268 592 270 T1190 274 V850 H-10Z', '#e0a83e');
  // The wheat stands in long waves.
  const waves = Array.from({ length: 30 }, (_, i) => {
    const random = createRandom(i * 61 + 7);
    const y = 280 + i * i * 0.62;
    const [x, w] = [random() * 1180 - 120, 160 + random() * 260];
    return fill(`M${x} ${y}Q${x + w / 2} ${y - 6 - i * 0.4} ${x + w} ${y}Q${x + w / 2} ${y + 2 + i * 0.3} ${x} ${y}Z`, i % 2 ? '#f0c662' : '#c98a2c');
  }).join('');
  const mown = ground([[-1500, 60], [500, 20], [500, 200], [-1500, 260]], '#f0c662') + ground([[690, -160], [2400, -100], [2400, 40], [690, 60]], '#c98a2c');
  const [first, second] = [382, 418];
  const ballast = rect(-2600, 338, 2600, 462, '#8e7f86') + rect(-2600, 338, 2600, 346, '#b3a4a4') + rect(-2600, 454, 2600, 462, '#6c6070');
  const ties = Array.from({ length: 150 }, (_, i) => rect(-1300 + i * 26, 362, -1289 + i * 26, 438, '#5e3a34')).join('');
  const rail = (y) => rect(-2600, y - 4, 2600, y + 4, '#3a4660') + rect(-2600, y - 4, 2600, y - 1, '#c9c3b4');
  const road = rect(511, 462, 669, 760, CREAM) + rect(511, -1200, 669, 338, CREAM) + rect(522, 462, 658, 760, ROAD) + rect(522, -1200, 658, 338, ROAD);
  const double = (from, to) => [586, 594].map((x) => line(x, from, x, to, 3.4, YELLOW)).join('');
  const planks = rect(518, 340, 662, 460, '#6a5a66') + [352, 366, 400, 436, 450].map((y) => rect(518, y - 1, 662, y + 1, '#4b4058')).join('');
  const streets =
    ballast + ties + road + planks + rail(first) + rail(second) + double(506, 760) + double(294, -1200) + rect(596, 500, 654, 510, CREAM) + rect(526, 290, 584, 299, CREAM);
  const elevator = (x, y) => {
    const [across, down] = at(x, y, 0);
    const silo = (left, width, height) =>
      fill(`M${left} 0V${-height}Q${left + width / 2} ${-height - 12} ${left + width} ${-height}V0Z`, '#ead8b4') +
      fill(`M${left} 0V${-height}Q${left + width * 0.2} ${-height - 7} ${left + width * 0.34} ${-height - 8}V0Z`, '#fdf6e4') +
      fill(`M${left + width * 0.7} 0V${-height - 7}Q${left + width * 0.9} ${-height - 4} ${left + width} ${-height}V0Z`, '#b79f7c');
    return moved(
      across,
      down,
      1,
      fill('M40 0L230 -34L190 -44L60 -10Z', INK, 'opacity=".25"') +
        silo(-58, 32, 92) +
        silo(-28, 32, 92) +
        fill('M2 0V-146H44V0Z', '#a8402f') +
        fill('M2 0V-146H12V0Z', '#d06a47') +
        fill('M34 0V-146H44V0Z', '#6e2a2b') +
        fill('M-2 -144L23 -168L48 -144Z', '#5e4e70') +
        fill('M-2 -144L23 -168L20 -144Z', '#8e7a93') +
        fill('M16 -130h14v14h-14Z M16 -96h14v14h-14Z', GLASS) +
        fill('M14 0V-26H32V0Z', '#3a2f4c') +
        silo(46, 30, 78),
    );
  };
  const pole = (x) => {
    const [across, down] = at(x, 300, 0);
    return moved(across, down, 1, fill('M-1.8 0V-88H1.8V0Z', '#5e3a34') + fill('M-15 -80H15V-76.500H-15Z M-11 -70H11V-67H-11Z', '#5e3a34') + fill('M-14 -84h3v4h-3Z M-6 -84h3v4h-3Z M4 -84h3v4h-3Z M11 -84h3v4h-3Z', '#8fc0bb'));
  };
  const poles = [-380, -140, 100, 340, 820, 1060, 1300, 1540];
  const [, wireY] = at(0, 300, 0);
  const wires = [-84, -70]
    .map((up) => {
      const xs = poles.map((x) => at(x, 300, 0)[0]);
      return `<path d="M${xs.map((x, i) => (i ? `Q${(x + xs[i - 1]) / 2} ${wireY + up + 11} ${x} ${wireY + up}` : `${x} ${wireY + up}`)).join('')}" fill="none" stroke="${INK}" stroke-width="1" opacity=".6"/>`;
    })
    .join('');
  const props = put(
    [
      40,
      cottage(790, -40, 930, 60, 76, 52, ['#6e2a2b', '#a8402f', '#d06a47'], ['#3a4660', '#5c6a86', '#93a3b8'], {
        front: [[0.36, 0.32, 0.64, 1, CREAM], [0.1, 0.3, 0.26, 0.62, GLASS], [0.74, 0.3, 0.9, 0.62, GLASS]],
        left: [[0.3, 0.36, 0.7, 1, CREAM]],
      }),
    ],
    [50, block(950, 0, 990, 44, 140, ['#8e7f72', '#c9b79a', CREAM])],
    [0, fir(1050, -20, 180, ['#2c6a5c', '#17454b'])],
    [0, fir(1100, 0, 150)],
    [0, fir(740, -80, 130)],
    [0, fir(160, -60, 190)],
    [0, fir(110, -40, 150, ['#2c6a5c', '#17454b'])],
  );
  const random = createRandom(41);
  const ears = Array.from({ length: 900 }, () => {
    const side = random() > 0.5 ? 1 : -1;
    return [492 + random() * 264, 590 + side * (96 + random() ** 1.3 * 640)];
  })
    .toSorted(([a], [b]) => a - b)
    .map(([y, x], i) => {
      const [across, down] = at(x, y, 0);
      const scale = at(x + 1, y, 0)[0] - across;
      const lean = (i % 5) - 1;
      const [dark, body] = [['#9c6420', '#e0a83e'], ['#b57a28', '#f8dc86'], ['#a96d22', '#f0c662']][i % 3];
      return moved(across, down, scale, fill(`M-1 0L${lean - 1} -26H${lean + 1}L1 0Z`, dark) + fill(`M${lean} -48L${lean + 4.5} -36L${lean + 3} -24H${lean - 3}L${lean - 4.5} -36Z`, body) + fill(`M${lean} -48L${lean + 4.5} -36L${lean + 3} -24H${lean}Z`, dark, 'opacity=".45"'));
    })
    .join('');
  const near = ground([[-1500, 478], [500, 478], [500, 760], [-1500, 760]], '#d59a36') + ground([[680, 478], [2700, 478], [2700, 760], [680, 760]], '#d59a36');
  return poster(
    sky + cloud(560, 56, 170, '#8dbbb0', 9) + cloud(180, 66, 170, '#8dbbb0', 9) + cloud(860, 62, 190, '#d5dba8', 9) + mountains + foothills + field + waves + mown + near + streets + elevator(330, 120) + props + wires + poles.map(pole).join('') + nameSign('wheat') + ears,
    27,
  );
}
