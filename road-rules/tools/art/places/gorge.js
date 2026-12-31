import { CREAM, GLASS, ROAD, YELLOW, band, createKit, createRandom, fill, grass, moved, poster, wash } from '../kit.js';
import { nameSign } from '../names.js';

export default function gorge() {
  const { at, ground, rect, dash, cast, fir, bush, cottage, put } = createKit('street');
  const random = createRandom(41);
  const sky = band(0, 60, '#6fa9a2') + wash(40, '#a9cbae', 6, 3) + wash(74, '#eadca4', 6, 8) + wash(104, '#f3c678', 5, 5);
  const ridges = fill('M-10 260 V120 L60 96 L150 112 L230 70 L330 84 L420 60 L560 84 L700 100 L740 92 L820 60 L900 84 L1000 50 L1100 88 L1190 70 V260Z', '#6e9c93');
  // Columns of basalt hang between the rim and the ledges below it.
  const rim = [[-10, 176], [60, 160], [130, 166], [190, 130], [300, 122], [380, 92], [440, 82], [470, 90], [492, 112], [530, 116], [552, 96], [600, 70], [680, 64], [740, 88], [810, 96], [870, 130], [960, 126], [1030, 160], [1100, 150], [1190, 172]];
  const top = (x) => {
    let i = 1;
    while (i < rim.length - 1 && rim[i][0] < x) i++;
    const [a, b] = [rim[i - 1], rim[i]];
    return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  };
  let columns = fill([...rim, [1190, 520], [-10, 520]], '#574863');
  const tier = (y0, y1, [lit, shaded], least) => {
    let art = '';
    for (let x = -10; x < 1190;) {
      const w = least + random() * least;
      const t = Math.max(top(x + 1), y0 + random() * 14);
      const b = y1 + random() * 26;
      const middle = Math.max(top(x + w * 0.55), t - 2);
      if (random() > 0.3) art += fill([[x, t], [x + w * 0.55, middle], [x + w * 0.5, b], [x, b - 8]], lit);
      if (random() > 0.4) art += fill([[x + w * 0.55, middle], [x + w, Math.max(top(x + w), t + 5)], [x + w, b - 6], [x + w * 0.5, b]], shaded);
      x += w;
    }
    return art;
  };
  columns += tier(0, 210, ['#c08a72', '#3b2f4c'], 26) + tier(236, 330, ['#a5746b', '#33294a'], 22) + tier(352, 430, ['#8a6167', '#2c2542'], 24);
  const moss = (y, color, shade) => {
    const above = [];
    const below = [];
    for (let x = -10; x <= 1190; x += 40) above.push([x, y + random() * 16]);
    for (let x = 1190; x >= -10; x -= 28) below.push([x, y + 24 + random() * 16]);
    const lower = (points, by) => points.map(([x, v]) => [x, v + by]);
    return fill([...lower(above, 9), ...lower(below, 5)], shade) + fill([...above, ...below], color);
  };
  const ledges = moss(212, '#6e9a5b', '#2f5f50') + moss(330, '#5c8b55', '#28524a');
  const bowl =
    fill('M470 90 L492 112 L530 116 L552 96 L566 180 L558 260 L574 350 L560 440 L450 440 L440 350 L462 250 L454 170Z', '#2e2745') +
    fill('M470 90 L492 112 L490 240 L478 350 L440 350 L462 250 L454 170Z', '#46395a');
  const fall =
    fill('M497 112 L523 114 L526 200 L531 290 L536 352 L484 352 L490 280 L496 200Z', CREAM) +
    fill('M514 114 L523 114 L526 200 L531 290 L536 352 L520 352 L519 260 L513 190Z', '#a9cdc6') +
    fill('M503 130 L506 220 L500 330 L497 330 L502 220Z', '#cfe2d4') +
    fill('M462 356 Q480 336 510 344 Q540 334 562 356 L556 366 H468Z', '#dcebdd');
  const bridge =
    fill('M418 366 H604 V378 H418Z', '#e9d3a6') +
    fill('M418 378 H604 L596 388 H584 Q512 330 440 388 H426Z', '#b99f78') +
    Array.from({ length: 16 }, (_, i) => fill(`M${422 + i * 11.6} 356h4v11h-4Z`, CREAM)).join('') +
    fill('M418 353 H604 V357 H418Z', CREAM);
  const low =
    fill('M498 380 H526 L532 446 H490Z', CREAM) +
    fill('M514 380 H526 L532 446 H518Z', '#a9cdc6') +
    fill('M470 452 Q490 436 512 442 Q540 434 556 452 L560 470 H466Z', '#dcebdd');
  const slope =
    fill('M-10 420 L120 396 L260 410 L360 384 L424 372 L452 412 L486 450 V540 H-10Z', '#3f7560') +
    fill('M1190 410 L1060 392 L920 404 L780 376 L604 372 L576 412 L540 450 V540 H1190Z', '#2f6156') +
    fill('M-10 470 Q200 446 420 470 L500 476 L560 474 Q800 440 1190 464 V560 H-10Z', '#7e9f5c') +
    fill('M494 470 L540 470 L556 500 L596 540 H520 L500 505Z', '#8fc0bb');
  const meadow =
    ground([[-900, 468], [2100, 468], [2100, 900], [-900, 900]], '#a9b667') +
    ground([[-900, 560], [300, 540], [700, 600], [760, 900], [-900, 900]], '#8fa057') +
    ground([[-900, 332], [2100, 332], [2100, 250], [-900, 250]], '#93ab60');
  const roads = rect(-1500, 320, 2700, 480, CREAM) + rect(-1500, 332, 2700, 468, ROAD) + dash(-1200, 400, 2400, 400, 6, 34, 26, YELLOW);
  const rimFirs = [[60, 162, 34], [96, 164, 44], [210, 130, 40], [250, 126, 52], [330, 116, 36], [410, 90, 46], [446, 86, 34], [566, 94, 40], [606, 72, 54], [634, 70, 38], [700, 74, 48], [760, 92, 36], [900, 132, 46], [940, 130, 34], [1060, 158, 48], [1130, 160, 36]]
    .map(([x, y, h]) => {
      const w = h * 0.24;
      return fill([[x, y - h], [x + w, y + 3], [x - w, y + 3]], '#17454b');
    })
    .join('');
  const walk = ground([[560, 332], [640, 332], [628, 262], [585, 262]], '#e9d3a6');
  const [x, y, scale] = at(670, 300);
  const mailbox = {
    shadow: cast([[668, 300, 0], [672, 300, 0], [672, 300, 46], [668, 300, 46]]),
    art: moved(
      x,
      y,
      scale,
      fill('M-2.5 0 V-40 H2.5 V0Z', '#5b4a4a') +
        fill('M-15 -40 V-54 q0 -9 9 -9 H8 q9 0 9 9 V-40Z', '#a8402f') +
        fill('M-15 -40 V-54 q0 -9 7 -9 q7 0 7 9 V-40Z', '#d06a47') +
        fill('M10 -52 v-16 h9 v7 h-6 v9z', YELLOW),
    ),
  };
  const trees = put(
    [200, fir(440, 262, 150)],
    [215, fir(405, 236, 176)],
    [205, fir(474, 280, 104)],
    [216, fir(706, 246, 190, ['#2c6a5c', '#17454b'])],
    [222, fir(760, 270, 150)],
    [230, fir(664, 226, 120)],
    [231, mailbox],
    [212, fir(300, 240, 190)],
    [222, fir(220, 270, 150)],
    [212, fir(120, 236, 200, ['#2c6a5c', '#17454b'])],
    [212, fir(880, 240, 200)],
    [222, fir(960, 270, 150, ['#2c6a5c', '#17454b'])],
    [212, fir(1050, 236, 190)],
    [240, bush(520, 296, 16)],
    [241, bush(544, 304, 12)],
    [242, bush(714, 302, 17)],
  );
  const nearProps = put(
    [
      655,
      cottage(452, 603, 556, 655, 42, 28, ['#a9661a', '#e6a329', '#f8cb5c'], ['#17454b', '#2c7a78', '#66afa1'], {
        front: [[0.4, 0.3, 0.6, 1, '#a8402f'], [0.1, 0.34, 0.28, 0.72, GLASS], [0.72, 0.34, 0.9, 0.72, GLASS]],
        right: [[0.3, 0.3, 0.7, 0.7, GLASS]],
      }),
    ],
    [560, bush(700, 570, 20)],
    [620, fir(708, 640, 84)],
    [600, fir(690, 610, 54, ['#2c6a5c', '#17454b'])],
    [650, fir(240, 650, 108)],
    [640, fir(940, 640, 102)],
    [510, bush(900, 560, 26)],
    [620, bush(320, 640, 26)],
  );
  const front =
    grass(396, 852, 1.5, '#17454b') +
    grass(430, 858, 1.1, '#2c6a5c') +
    grass(700, 858, 1.2, '#2c6a5c') +
    grass(746, 854, 1.6, '#17454b') +
    fill('M-10 850 V660 Q60 730 90 850Z M1190 850 V640 Q1110 720 1080 850Z', '#17454b');
  return poster(sky + ridges + rimFirs + columns + ledges + bowl + fall + low + slope + bridge + meadow + walk + trees + nameSign('gorge') + roads + nearProps + front, 8);
}
