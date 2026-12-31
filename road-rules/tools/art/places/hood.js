import { CREAM, ROAD, YELLOW, cloud, createKit, createRandom, fill, grass, poster } from '../kit.js';
import { nameSign } from '../names.js';

const RINGS = [[1200, '#5f9ea0'], [430, '#76aca4'], [330, '#8db9a8'], [262, '#bfd0a8'], [200, '#ebdda6'], [144, '#f3c678'], [96, '#ee9f57'], [54, CREAM]];

function firRow(y, [least, most], count, lit, shade, seed) {
  const random = createRandom(seed);
  return Array.from({ length: count }, (_, i) => {
    const x = ((i + 0.2 + random() * 0.6) * 1200) / count - 10;
    const height = least + random() * (most - least);
    const foot = y + random() * 8;
    const side = (direction) =>
      [0.2, 0.4, 0.6, 0.8, 1].flatMap((t) => {
        const [spread, up] = [direction * height * 0.26 * t, foot - height * (1 - t * 0.9)];
        return [[x + spread, up], [x + spread * 0.45, up - height * 0.03]];
      });
    return fill([[x, foot - height], ...side(-1), [x, foot]], lit) + fill([[x, foot - height], ...side(1), [x, foot]], shade);
  }).join('');
}

export default function hood() {
  const { rect } = createKit('roadside');
  const sky = RINGS.map(([radius, color]) => `<circle cx="487" cy="176" r="${radius}" fill="${color}"/>`).join('');
  const mountain =
    fill('M375 356 L455 300 L507 246 L545 196 L581 146 L599 126 L611 122 L625 140 L657 184 L701 232 L747 282 L805 330 L850 372 H375Z', '#7f8db8') +
    fill('M330 380 L455 300 L507 246 L545 196 L581 146 L599 126 L611 122 L601 158 L611 190 L591 226 L601 262 L571 300 L579 356Z', '#fdf6e4') +
    fill('M611 122 L625 140 L657 184 L701 232 L747 282 L695 262 L677 290 L657 236 L641 250 L631 196 L617 206 L611 190 L601 158Z', '#a9b5d3') +
    fill(
      'M545 196 L571 176 L561 214 L535 240 L541 262 L507 292 L519 256 L495 262 L507 246Z M581 146 L595 150 L583 184 L573 190Z M455 300 L487 284 L475 312 L439 330 L410 330Z M601 262 L571 300 L579 356 H631 L609 316 L621 290Z',
      '#c6cbdd',
    );
  const foothills =
    fill(
      'M-10 330 L50 306 L96 328 L150 292 L196 322 L250 300 L300 334 L352 308 L392 332 L455 316 L479 330 L507 304 L527 334 L555 310 L571 340 L599 318 L625 344 L657 306 L679 332 L711 296 L735 322 L790 304 L842 332 L900 296 L946 326 L1006 302 L1060 330 L1120 298 L1190 326 V390 H-10Z',
      '#5c5480',
    ) +
    fill(
      'M50 306 L96 328 L74 350 L28 330Z M150 292 L196 322 L168 350 L128 318Z M250 300 L300 334 L262 350 L236 322Z M352 308 L392 332 L366 350 L334 326Z M455 316 L479 330 L465 350 L435 352 L400 346Z M507 304 L527 334 L505 350 L491 326Z M555 310 L571 340 L545 350 L535 330Z M657 306 L679 332 L657 350 L639 326Z M711 296 L735 322 L707 344 L691 316Z M790 304 L842 332 L806 350 L772 322Z M900 296 L946 326 L914 350 L880 316Z M1006 302 L1060 330 L1020 350 L986 322Z M1120 298 L1190 326 L1136 350 L1098 318Z',
      '#9c7f9b',
    );
  const woods =
    fill('M-10 352 Q120 336 260 350 T535 350 T795 350 T1190 346 V480 H-10Z', '#4c8a80') +
    firRow(372, [24, 44], 52, '#4c8a80', '#3a7470', 5) +
    fill('M-10 384 Q200 368 400 382 T790 380 T1190 376 V500 H-10Z', '#2f6b66') +
    firRow(412, [40, 70], 40, '#2f6b66', '#22535a', 8) +
    fill('M-10 416 Q240 402 480 414 T900 410 T1190 414 V500 H-10Z', '#1d4a50') +
    firRow(470, [80, 130], 11, '#1d4a50', '#143840', 34);
  const meadow = fill('M-10 454 Q180 436 400 450 T800 446 T1190 450 V520 H-10Z', '#a9b667') + fill('M-10 478 Q240 462 480 478 T900 470 T1190 476 V520 H-10Z', '#8fa057');
  const across = (y0, y1, color) => rect(-600, y0, 1800, y1, color);
  const road =
    across(316, 484, '#c79a5b') +
    across(316, 322, '#e2b878') +
    across(332, 468, ROAD) +
    across(339, 343, CREAM) +
    across(394, 398, YELLOW) +
    across(402, 406, YELLOW) +
    across(458, 462, CREAM);
  const near =
    fill('M-10 628 Q300 616 590 628 T1190 624 V850 H-10Z', '#8fa057') +
    fill('M-10 646 Q240 632 480 646 T900 640 T1190 648 V850 H-10Z', '#6f8a4c') +
    fill('M-10 760 Q260 716 520 752 T960 748 T1190 730 V850 H-10Z', '#4f7a4c');
  const tufts = [[40, 700, 1], [150, 742, 1.3], [262, 690, 0.8], [413, 690, 0.9], [515, 684, 0.8], [623, 690, 0.7], [725, 688, 1], [860, 700, 0.9], [980, 736, 1.3], [1100, 694, 1]];
  const grasses = tufts.map(([x, y, scale], i) => grass(x, y, scale, i % 2 ? '#2f6b66' : '#1d4a50')).join('');
  const clouds = cloud(631, 118, 150, '#ebdda6', 8) + cloud(355, 226, 120, '#f6e6b8', 7) + cloud(60, 150, 190, '#bfd0a8', 9) + cloud(930, 190, 180, '#a9cbb4', 9);
  return poster(sky + clouds + mountain + foothills + woods + meadow + road + nameSign('hood') + near + grasses, 6);
}
