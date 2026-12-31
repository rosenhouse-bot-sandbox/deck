import { CREAM, GLASS, INK, band, cloud, createKit, createRandom, crossing, fill, grass, poster, wash } from '../kit.js';
import { nameSign } from '../names.js';

export default function lake() {
  const kit = createKit('crossing');
  const { at, ground, fir, bush, cottage, solid, put } = kit;
  const { roads } = crossing(kit, { edge: '#e9d3a6', far: -260 });
  const sky = band(0, 40, '#f6e6b8') + wash(34, '#f4d491', 5, 3) + wash(64, '#efb671', 5, 8) + wash(92, '#e48c5e', 5, 6);
  const rim = [[-10, 138], [70, 120], [150, 128], [230, 100], [300, 112], [380, 96], [430, 108], [500, 122], [560, 114], [640, 126], [700, 104], [760, 78], [800, 92], [860, 84], [930, 112], [1010, 104], [1090, 126], [1190, 116]];
  const random = createRandom(23);
  let cliff = fill([...rim, [1190, 196], [-10, 196]], '#6b4a62');
  for (let i = 0; i < rim.length - 1; i++) {
    const [[x0, y0], [x1, y1]] = [rim[i], rim[i + 1]];
    const [x, y] = [(x0 + x1) / 2, (y0 + y1) / 2];
    cliff += fill([rim[i], [x, y], [x - 8, 196], [x0 - 14, 196]], i % 2 ? '#b5745e' : '#965f62');
    cliff += fill([[x, y], rim[i + 1], [x1 - 20, 160 + random() * 20], [x + 4, 196]], '#4e3852');
    if ([1, 4, 7, 10, 11, 15].includes(i)) {
      const ridge = y0 + ((y1 - y0) * 20) / (x1 - x0) + 1;
      const lower = [[x - 10, y + 6 + random() * 6], [x0 + 22, y0 + 16 + random() * 10], [x0 + 14, y0 + 34 + random() * 12]];
      cliff += fill([[x0 + 2, y0 + 1], [x0 + 20, ridge], [x + 8, y + 1], [x + 2, y + 9], ...lower, [x0 + 10, y0 + 18], [x0 - 4, y0 + 12]], CREAM);
    }
    if ([4, 11].includes(i)) cliff += fill([[x0 + 16, 178], [x0 + 40, 170], [x0 + 58, 180], [x0 + 30, 186]], CREAM);
  }
  const lake =
    band(190, 350, '#1d4f92') +
    wash(188, '#2d6ba8', 0, 1, 206) +
    fill('M-10 236 H1190 V350 H-10Z', '#173f7d') +
    fill('M-10 280 Q300 270 600 282 T1190 276 V350 H-10Z', '#12305f') +
    Array.from({ length: 30 }, (_, i) => {
      const random = createRandom(i * 53 + 5);
      const x = random() * 1180;
      const w = 24 + random() * 120;
      return fill(`M${x} ${196 + i * 4.2}h${w}l-10 2.400h${20 - w}Z`, i % 4 ? '#3f7fb8' : '#e9a06a');
    }).join('');
  const isle =
    fill('M428 262 Q470 250 500 226 L548 178 Q560 172 572 178 L620 224 Q660 250 712 262Z', '#2b4a4a') +
    fill('M428 262 Q470 250 500 226 L548 178 Q556 174 560 178 L548 210 L556 236 L530 262Z', '#6f8b57') +
    fill('M500 226 L548 178 Q556 174 560 178 L536 206 L512 236Z', '#c79a5b') +
    fill('M548 178 Q560 172 572 178 Q560 186 548 178Z', '#3c2a3c') +
    fill('M452 268 Q560 262 690 268 L640 284 L560 300 L500 284Z', '#12305f');
  const firs = Array.from({ length: 22 }, (_, i) => {
    const h = 12 + random() * 12;
    return fill(`M${446 + i * 12} ${262 - h}l${h * 0.28} ${h}h${-h * 0.56}Z`, i % 3 ? '#17363f' : '#255a58');
  }).join('');
  const land =
    fill('M-10 336 Q60 300 180 318 Q300 334 400 322 Q500 306 592 308 Q690 308 780 324 Q900 340 1000 316 T1190 320 V850 H-10Z', '#c79a5b') +
    fill('M-10 356 Q120 326 260 344 T560 330 T860 348 T1190 340 V850 H-10Z', '#ddb673') +
    fill('M-10 430 Q100 400 240 414 L390 404 L560 420 L760 406 L960 418 L1190 402 V850 H-10Z', '#e6c684') +
    fill('M30 352 Q90 340 150 352 Q90 362 30 352Z M700 372 Q750 360 800 374 Q750 384 700 372Z M430 356 Q470 348 512 358 Q470 366 430 356Z', CREAM);
  const near =
    ground([[-600, 468], [1800, 468], [1800, 760], [-600, 760]], '#ddb673') +
    ground([[-100, 540], [330, 500], [500, 580], [470, 760], [-200, 760]], '#e6c684') +
    ground([[690, 540], [900, 500], [1400, 520], [1400, 760], [700, 760]], '#e6c684');
  // Hides the far end of the road.
  const crest = fill('M486 352 Q530 330 592 328 Q652 328 700 350 Q650 344 592 344 Q540 344 486 352Z', '#c79a5b');
  const wall = Array.from({ length: 24 }, (_, i) => {
    const x = 340 + i * 22;
    const isRoad = x > 540 && x < 646;
    return isRoad ? '' : `<rect x="${x}" y="${326 + Math.abs(x - 590) * 0.03}" width="20" height="11" rx="3" fill="${i % 2 ? '#8e6f69' : '#a98a78'}"/>`;
  }).join('');
  const tent = (x, y) => {
    const [high, half, front, back] = [46, 42, y + 29.4, y - 29.4];
    const { shadow, art } = solid([
      { corners: [[x, front, high], [x, back, high], [x + half, back, 0], [x + half, front, 0]], color: '#b79f7c' },
      { corners: [[x, back, high], [x, front, high], [x - half, front, 0], [x - half, back, 0]], color: CREAM },
    ]);
    const door = [[x - 11.6, front, 0], [x, front, high * 0.78], [x + 11.6, front, 0]];
    return { shadow, art: art + fill(door.map((point) => at(...point)), INK) };
  };
  const [dark, middle] = [['#255a58', '#17363f'], ['#2f6b57', '#17454b']];
  const props = put(
    [220, fir(470, 250, 130, dark)],
    [150, fir(436, 180, 150, middle)],
    [100, fir(486, 120, 90, dark)],
    [230, fir(724, 256, 150, dark)],
    [170, fir(762, 190, 140, middle)],
    [110, fir(700, 110, 90, dark)],
    [290, bush(694, 306, 15)],
    [292, bush(492, 306, 14)],
    [560, tent(420, 576)],
    [630, fir(334, 630, 110, middle)],
    [640, fir(716, 640, 96, dark)],
    [545, bush(690, 556, 18)],
    [645, fir(800, 645, 122, middle)],
    [520, bush(484, 516, 16)],
    [610, bush(706, 640, 20)],
    [
      240,
      cottage(160, 190, 330, 270, 60, 44, ['#5e3a34', '#8a5442', '#b5745e'], ['#17454b', '#2c7a78', '#66afa1'], {
        front: [[0.42, 0.3, 0.58, 1, CREAM], [0.08, 0.3, 0.2, 0.7, '#f2b12e'], [0.25, 0.3, 0.37, 0.7, '#f2b12e'], [0.63, 0.3, 0.75, 0.7, '#f2b12e'], [0.8, 0.3, 0.92, 0.7, '#f2b12e']],
        right: [[0.3, 0.3, 0.7, 0.7, GLASS]],
      }),
    ],
    [250, fir(120, 250, 170, dark)],
    [300, fir(900, 290, 150, middle)],
    [230, fir(1000, 230, 170, dark)],
    [655, fir(244, 655, 130, dark)],
    [625, fir(900, 625, 106, dark)],
    [655, fir(990, 655, 130, middle)],
  );
  const front =
    grass(470, 856, 1.1, '#2f6b57') +
    grass(440, 852, 1.4, '#17454b') +
    grass(716, 856, 1.2, '#2f6b57') +
    grass(750, 852, 1.5, '#17454b') +
    fill('M-10 850 V650 L40 740 L30 742 L70 800 L60 850Z M1190 850 V630 L1140 730 L1150 732 L1100 800 L1110 850Z', '#17363f');
  return poster(
    sky +
      cloud(200, 70, 160, '#f6e6b8', 7) +
      cloud(590, 62, 150, '#f6e6b8', 8) +
      cliff +
      lake +
      isle +
      firs +
      land +
      wall +
      near +
      roads +
      crest +
      props +
      nameSign('lake') +
      front,
    12,
  );
}
