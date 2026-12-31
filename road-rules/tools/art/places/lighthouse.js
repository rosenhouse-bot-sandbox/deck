import { CREAM, GLASS, INK, YELLOW, band, cloud, createKit, createRandom, crossing, fill, gull, moved, poster, wash } from '../kit.js';
import { nameSign } from '../names.js';

export default function lighthouse() {
  const kit = createKit('crossing');
  const { ground, fir, bush, cottage, put } = kit;
  const { streets } = crossing(kit, { far: -400 });
  const sky = band(0, 40, '#274b74') + wash(32, '#3c6b8c', 6, 3) + wash(76, '#6f9fa6', 6, 9) + wash(118, '#b9c9a6', 6, 4) + wash(152, '#f0cf8e', 5, 12) + wash(178, '#eda86b', 4, 7);
  const beam = fill('M556 100 L-10 40 V130Z', '#fff3d0', 'opacity=".42"') + fill('M556 100 L1190 56 V140Z', '#fff3d0', 'opacity=".34"');
  const sea =
    band(196, 340, '#1f4e73') +
    Array.from({ length: 30 }, (_, i) => {
      const random = createRandom(i * 67 + 13);
      const y = 200 + i * 3.4 + random() * 3;
      const [x, w] = [((i * 0.618) % 1) * 1240 - 40, 30 + random() * 150 * (y / 260)];
      return fill(`M${x} ${y}h${w}l-8 ${1.6 + (y - 200) / 60}h${18 - w}Z`, i % 3 ? '#44809c' : '#f0b878');
    }).join('');
  // Black basalt carries the lighthouse out to sea.
  const head =
    fill('M470 306 L478 272 L500 258 L508 236 L560 226 L660 222 L760 206 L880 196 L1010 180 L1190 170 V320 H470Z', '#26303f') +
    fill('M478 272 L500 258 L508 236 L530 232 L522 262 L534 284 L520 306 H470Z M600 226 L640 224 L628 254 L642 290 L616 306 L606 268Z M740 212 L790 204 L770 244 L790 284 L756 306 L744 256Z', '#56606e') +
    fill('M498 240 Q560 218 660 214 Q780 200 880 188 Q1020 168 1190 160 V178 Q1010 190 880 206 Q770 218 660 230 Q560 236 506 250Z', '#5c8b55') +
    fill('M498 240 Q560 218 660 214 Q780 200 880 188 L880 194 Q770 208 660 220 Q560 226 500 246Z', '#a9b667');
  const tower =
    fill('M541 232 L548 122 H566 L573 232Z', '#fdf6e4') +
    fill('M559 122 H566 L573 232 H561Z', '#c6b896') +
    fill('M552 214h9v18h-9Z M554 176h6v9h-6Z M554 146h6v9h-6Z', GLASS) +
    fill('M543 122 H571 V116 H543Z M547 116 H567 V112 H547Z', INK) +
    fill('M549 112 H565 V94 H549Z', '#ffd98a') +
    `<path d="M549 112V94M554.300 112V94M559.700 112V94M565 112V94" stroke="${INK}" stroke-width="1.6"/>` +
    fill('M545 95 H569 L557 82Z', INK) +
    fill('M555.500 84h3v-8h-3Z', INK) +
    fill('M573 232 V212 L590 202 L616 200 L622 210 V230Z', '#fdf6e4') +
    fill('M570 213 L588 201 L616 199 L626 211 L596 214Z', '#a8402f') +
    fill('M584 218h7v8h-7Z M602 217h7v8h-7Z', GLASS);
  const stack = (x, y, s) => moved(x, y, s, fill('M-34 0 L-26 -34 L-10 -52 L10 -46 L24 -26 L36 0Z', '#26303f') + fill('M-34 0 L-26 -34 L-10 -52 L-4 -30 L-14 0Z', '#56606e') + fill('M-26 -34 L-10 -52 L10 -46 L2 -42 L-10 -44Z', CREAM));
  const whale = moved(
    428,
    272,
    1.15,
    fill('M-2 6 Q-4 -12 -10 -22 Q-30 -20 -38 -36 Q-18 -40 -4 -28 Q0 -34 6 -28 Q20 -40 40 -36 Q32 -20 12 -22 Q6 -12 8 6Z', '#8fa9bd') +
      fill('M-10 -22 Q-30 -20 -38 -36 Q-18 -40 -4 -28Z', '#c3d3d8') +
      fill('M-30 8 Q-10 -2 4 2 T36 8 Q4 14 -30 8Z', CREAM),
  );
  const surf = fill('M-10 292 Q180 280 360 294 T600 296 T860 296 T1190 292 V330 H-10Z', '#5f9cad') + fill('M-10 302 Q160 290 340 304 T640 304 T900 304 T1190 300 V340 H-10Z', CREAM);
  const land =
    fill('M-10 326 Q90 306 220 316 T470 312 T610 316 T860 312 T1190 306 V850 H-10Z', '#d8b98a') +
    fill('M-10 352 Q120 330 300 344 T610 340 T860 344 T1190 334 V850 H-10Z', '#6f9a6a') +
    fill('M-10 420 Q100 396 240 412 L390 402 L560 420 L760 404 L960 416 L1190 400 V850 H-10Z', '#87ab70');
  const crest = fill('M330 356 Q470 318 592 317 Q720 318 860 354 Q720 338 592 337 Q470 338 330 356Z', '#6f9a6a') + fill('M592 317 Q720 318 860 354 Q720 338 592 337Z', '#578256');
  const near =
    ground([[-400, 480], [511, 480], [511, 760], [-400, 760]], '#6f9a6a') +
    ground([[669, 480], [1600, 480], [1600, 760], [669, 760]], '#6f9a6a') +
    ground([[-100, 520], [250, 500], [430, 560], [470, 700], [420, 760], [-200, 760]], '#87ab70') +
    ground([[700, 560], [860, 510], [1300, 520], [1300, 760], [720, 760]], '#87ab70');
  const [cream, teal, blue, brick, gold] = [['#b99f78', '#ead8b4', CREAM], ['#17454b', '#2c7a78', '#66afa1'], ['#17405e', '#2b7299', '#62a9c0'], ['#6e2a2b', '#a8402f', '#d06a47'], ['#a9661a', '#e6a329', '#f8cb5c']];
  const windows = [[0.4, 0.3, 0.6, 1, CREAM], [0.1, 0.34, 0.28, 0.72, '#ffd98a'], [0.72, 0.34, 0.9, 0.72, '#ffd98a']];
  const house = (x, y, walls, roof, width = 112) => [y, cottage(x, y - 34, x + width, y + 34, 46, 34, walls, roof, { front: windows, right: [[0.35, 0.34, 0.65, 0.72, '#ffd98a']], left: [[0.35, 0.34, 0.65, 0.72, GLASS]] })];
  const props = put(
    house(352, 246, blue, cream),
    house(224, 262, gold, teal),
    house(778, 250, brick, blue),
    house(912, 246, cream, brick),
    house(340, 598, teal, brick, 118),
    [150, fir(430, 140, 110)],
    [120, fir(720, 110, 96)],
    [180, bush(452, 230, 20)],
    [262, bush(500, 268, 15)],
    [290, bush(690, 290, 15)],
    [560, bush(706, 566, 20)],
    [590, bush(738, 592, 27)],
    [640, fir(312, 650, 112)],
    [648, fir(800, 640, 116)],
    [500, bush(330, 510, 24)],
    [655, fir(206, 655, 130)],
    [630, fir(890, 625, 104)],
    [300, fir(1050, 290, 120)],
    [180, fir(90, 160, 120)],
  );
  const front = fill('M-10 850 V640 Q40 700 60 760 Q100 780 130 850Z M1190 850 V610 Q1130 690 1110 760 Q1060 790 1040 850Z', '#17363f');
  return poster(
    sky + cloud(620, 78, 150, '#6f9fa6', 9) + cloud(250, 150, 170, '#f0cf8e', 8) + cloud(860, 128, 150, '#b9c9a6', 8) + moved(0, 30, 1, beam) + sea + stack(356, 250, 0.5) + stack(486, 270, 0.55) + moved(0, 30, 1, head + tower) + whale + surf + gull(480, 150, 0.9) + gull(516, 172, 0.7) + gull(640, 140, 0.8) + gull(668, 160, 0.6) + land + near + streets + crest + props + nameSign('lighthouse') + front,
    41,
  );
}
