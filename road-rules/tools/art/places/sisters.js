import { CREAM, ROAD, YELLOW, band, cloud, createKit, createRandom, fill, moved, poster, wash } from '../kit.js';
import { nameSign } from '../names.js';
import { ribbon } from '../../../src/marks.js';
import { spline } from '../../../src/motion.js';
import { snowZone } from '../signs.js';

const [SNOW, SHADE, BLUE] = ['#fdf6e4', '#c6d3e0', '#94a8c6'];

export default function sisters() {
  const { ground, rect, stand, post, cottage, put } = createKit('climb');
  const sky = band(0, 40, '#4f86a0') + wash(34, '#7fb0b4', 6, 3) + wash(84, '#b5d0bd', 6, 8) + wash(132, '#ead9a8', 6, 5) + wash(170, '#f3bf82', 5, 2) + wash(204, '#e99c74', 4, 9);

  // South Sister, Middle Sister, and craggy North Sister, as seen from the east.
  const south =
    fill('M330 262 L392 196 L428 158 L462 112 L484 88 L500 84 L516 96 L540 130 L574 172 L612 214 L650 262Z', '#6f7fae') +
    fill('M330 262 L392 196 L428 158 L462 112 L484 88 L500 84 L496 116 L506 148 L486 184 L492 214 L470 262Z', SNOW) +
    fill('M428 158 L462 112 L470 128 L452 160 L456 186 L430 214 L434 186 L412 196Z M392 196 L412 206 L396 236 L372 234Z M496 116 L506 148 L486 184 L492 214 L470 262 H500 L512 220 L504 190 L520 152 L508 118Z', SHADE) +
    fill('M500 84 L516 96 L540 130 L574 172 L560 176 L540 156 L528 164 L516 132 L508 118Z M560 214 L590 236 L604 262 H560 L548 238Z', '#b9c6dc');
  const middle =
    fill('M520 262 L562 206 L590 168 L608 138 L618 130 L630 142 L652 176 L684 216 L716 262Z', '#66759f') +
    fill('M520 262 L562 206 L590 168 L608 138 L618 130 L612 162 L622 188 L604 218 L608 262Z', SNOW) +
    fill('M590 168 L608 138 L604 168 L586 196 L588 222 L564 244 L570 214 L560 210Z M612 162 L622 188 L604 218 L608 262 H628 L622 224 L636 192 L624 164Z', SHADE) +
    fill('M618 130 L630 142 L652 176 L646 184 L632 170 L624 164Z', '#b9c6dc');
  const north =
    fill('M626 262 L660 210 L686 176 L700 150 L708 118 L720 130 L728 108 L742 122 L752 150 L776 172 L800 206 L846 262Z', '#5a628e') +
    fill('M626 262 L660 210 L686 176 L700 150 L708 118 L712 150 L700 180 L708 204 L684 228 L690 262Z', SNOW) +
    fill('M686 176 L700 150 L698 176 L680 204 L684 222 L660 246 L664 216Z M720 130 L728 108 L732 140 L722 168 L734 196 L716 224 L722 262 H706 L700 232 L716 200 L708 176 L716 152Z', SHADE) +
    fill('M752 150 L776 172 L770 184 L784 206 L770 214 L758 186Z', '#b9c6dc');

  const treeline = (y, [least, most], count, colors, seed) => {
    const random = createRandom(seed);
    return Array.from({ length: count }, (_, i) => {
      const x = ((i + 0.2 + random() * 0.6) * 1220) / count - 20;
      const h = least + random() * (most - least);
      const foot = y + random() * 7;
      return (
        fill(`M${x} ${foot - h}L${x + h * 0.24} ${foot}H${x - h * 0.24}Z`, colors[0]) +
        fill(`M${x} ${foot - h}L${x - h * 0.24} ${foot}H${x - h * 0.13}L${x - h * 0.06} ${foot - h * 0.42}Z`, colors[1])
      );
    }).join('');
  };
  const ridges =
    fill('M-10 300 V226 Q60 196 150 218 Q250 236 340 224 Q440 250 560 246 Q700 252 800 230 Q920 196 1010 214 Q1100 206 1190 190 V320 H-10Z', BLUE) +
    treeline(262, [16, 30], 74, ['#4d6d8c', '#dfe6ea'], 5) +
    fill('M-10 440 V270 Q120 252 260 268 T560 268 T860 262 T1190 246 V440 H-10Z', '#dbe5ea') +
    treeline(296, [26, 46], 50, ['#2f5d74', '#eef0e8'], 8);

  // The road climbs to the pass on the right.
  const climb = [[1420, 384], [1140, 374], [900, 354], [820, 338], [842, 322], [930, 314], [990, 302], [960, 288], [884, 280], [856, 268], [890, 256], [946, 248], [972, 236], [960, 226]];
  const along = climb.flatMap((point, i) => {
    const [a, b, c, d] = [climb[Math.max(0, i - 1)], point, climb[Math.min(climb.length - 1, i + 1)], climb[Math.min(climb.length - 1, i + 2)]];
    return i === climb.length - 1 ? [point] : Array.from({ length: 8 }, (_, n) => {
      const k = n / 8;
      return [0, 1].map((axis) => spline(a[axis], b[axis], c[axis], d[axis], k));
    });
  });
  const tapered = (grow) => {
    const half = ribbon(along, 1);
    const count = along.length;
    return half.map(([x, y], i) => {
      const at = i < count ? i : 2 * count - 1 - i;
      const [mx, my] = along[at];
      const width = (22 - (at / count) * 17) + grow;
      return [mx + (x - mx) * width * 2, my + (y - my) * width * 0.9];
    });
  };
  const hillside = fill('M700 372 Q780 340 806 318 Q850 268 880 240 Q930 214 980 216 Q1080 226 1190 214 L1400 206 V390 H700Z', '#eef0ea') + fill('M1000 390 Q1060 300 1010 218 Q1080 228 1190 214 L1400 206 V390Z', SHADE);
  const pass = moved(-190, 0, 1, hillside + fill(tapered(7), SHADE) + fill(tapered(0), '#5d5a76'));

  const field =
    fill('M-10 346 Q200 326 420 344 T800 346 T1190 340 V560 H-10Z', '#f3efe2') +
    fill('M-10 372 Q180 352 360 372 T760 368 Q900 380 1190 366 V560 H-10Z', SNOW) +
    fill('M40 398 Q160 384 300 400 Q170 412 40 398Z M640 384 Q760 374 860 388 Q750 398 640 384Z', SHADE);
  const ragged = (y0, y1, color, seed, rough = 5) => {
    const random = createRandom(seed);
    const edge = (y) => Array.from({ length: 121 }, (_, i) => [-1500 + i * 35, y + (random() - 0.5) * rough]);
    return ground([...edge(y0), ...edge(y1).reverse()], color);
  };
  // Snow lies between the tracks of the wheels.
  const road =
    ragged(312, 334, SHADE, 4, 3) +
    rect(-1500, 332, 2700, 468, ROAD) +
    ragged(326, 343, '#e8ebe6', 7) +
    ragged(362, 372, '#d5dde2', 9, 6) +
    ragged(428, 438, '#d5dde2', 12, 6) +
    ragged(457, 474, '#e8ebe6', 15) +
    rect(-1500, 394, 2700, 397.4, YELLOW) +
    rect(-1500, 402, 2700, 405.4, YELLOW);
  const pullOut =
    ground([[470, 468], [900, 468], [856, 552], [520, 552]], '#75738c') +
    ground([[500, 480], [868, 480], [862, 486], [506, 486]], '#dfe5e6', 'opacity=".55"') +
    ground([[520, 512], [848, 512], [842, 517], [526, 517]], '#dfe5e6', 'opacity=".4"') +
    ground([[526, 540], [856, 540], [852, 546], [534, 546]], '#dfe5e6', 'opacity=".55"');
  const near = rect(-1500, 466, 2700, 900, SNOW) + ground([[-600, 500], [440, 500], [500, 560], [420, 600], [-600, 640]], '#e6ebe8') + ground([[900, 490], [2000, 500], [2000, 620], [860, 590]], '#e6ebe8');
  const banks =
    fill('M392 700 Q470 664 560 676 T760 670 Q840 672 900 690 V720 H392Z', '#dfe6e8') +
    fill('M-10 716 Q160 668 340 694 T700 690 T1000 684 T1190 690 V850 H-10Z', SHADE) +
    fill('M-10 734 Q180 690 380 716 T760 710 T1190 712 V850 H-10Z', SNOW) +
    fill('M120 760 Q300 728 470 764 Q300 780 120 760Z M650 756 Q800 732 980 762 Q800 780 650 756Z', SHADE);

  const fir = (x, y, height) => {
    const tiers = 5;
    const [left, right, snow] = [[], [], []];
    for (let i = 1; i <= tiers; i++) {
      const spread = height * 0.28 * (i / tiers) ** 0.9;
      const [foot, inner] = [height * (1 - (i / tiers) * 0.88), spread * 0.42];
      left.push([-spread, foot], [-inner, foot + height * 0.04]);
      right.push([spread, foot], [inner, foot + height * 0.04]);
      const top = foot + height * 0.17;
      snow.push([[0, top + height * 0.02], [-spread * 0.98, foot + height * 0.012], [-spread * 0.6, foot + height * 0.05], [-spread * 0.3, foot + height * 0.035], [spread * 0.16, foot + height * 0.09]]);
    }
    const trunk = height * 0.022;
    const rightSide = [[trunk, 0], [trunk, height * 0.1], ...right.toReversed()];
    return stand(
      x,
      y,
      [[[0, height], ...left, [-trunk, height * 0.1], [-trunk, 0], ...rightSide], [[0, height], [height * 0.016, height * 0.55], [0, 0], ...rightSide], ...snow],
      ['#2a5a66', '#17363f', ...snow.map(() => SNOW)],
    );
  };
  const pole = (x, y) => stand(x, y, [[[-1.8, 0], [-1.8, 58], [1.8, 58], [1.8, 0]], [[-1.8, 44], [-1.8, 58], [1.8, 58], [1.8, 44]]], ['#e07b2e', CREAM]);
  const props = put(
    [180, fir(210, 180, 190)],
    [230, fir(150, 230, 170)],
    [210, fir(300, 210, 150)],
    [240, fir(360, 250, 128)],
    [170, fir(402, 170, 120)],
    [205, fir(744, 210, 104)],
    [240, fir(830, 236, 140)],
    [215, fir(960, 215, 176)],
    [240, fir(1040, 240, 190)],
    [
      180,
      cottage(-30, 130, 90, 214, 56, 46, ['#5a3a2c', '#8a5a3c', '#b98254'], [SHADE, SHADE, SNOW], {
        front: [[0.4, 0.36, 0.6, 1, '#a8402f'], [0.1, 0.34, 0.28, 0.74, '#f8cb5c'], [0.72, 0.34, 0.9, 0.74, '#f8cb5c']],
        right: [[0.32, 0.34, 0.68, 0.74, '#f8cb5c']],
      }),
    ],
    [300, post(480, 300, 62, moved(0, -26, 0.92, snowZone))],
    ...[390, 560, 700, 850].map((x) => [314, pole(x, 314)]),
  );
  const random = createRandom(77);
  const flakes = Array.from({ length: 150 }, () => {
    const [x, y, r] = [random() * 1180, random() * 844, 1.1 + random() * 2.6];
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${SNOW}" opacity=".85"/>`;
  }).join('');
  // What is not on the plan leans like the road.
  const lean = (art) => `<g transform="translate(590 0) skewY(-6.5) translate(-590 0)">${art}</g>`;
  const front = fill('M-10 850 V800 Q120 776 300 806 T700 800 T1190 796 V850Z', '#e6ebe8');
  return poster(
    sky + cloud(270, 96, 150, '#b5d0bd', 9) + cloud(820, 84, 170, '#b5d0bd', 9) + south + north + middle + ridges + pass + lean(field) + near + road + pullOut + props + nameSign('sisters') + lean(banks + front) + flakes,
    37,
  );
}
