import { CREAM, GLASS, ROAD, band, cloud, createKit, createRandom, fill, poster, wash } from '../kit.js';
import { nameSign } from '../names.js';

export default function butte() {
  const { ground, rect, stand, cottage, block, bush, fir, put } = createKit('street');
  const sky = band(0, 40, '#4a8f9c') + wash(34, '#7fbab0', 6, 3) + wash(84, '#bcd8b4', 6, 8) + wash(130, '#f0e2ac', 6, 5) + wash(168, '#f5c98c', 5, 2);
  const random = createRandom(3);
  // Trees cover Spencer Butte up to its bare, rocky top.
  const slope = (x) => 150 + 0.3 * Math.abs(x - 606) + 0.00034 * (x - 606) ** 2;
  const top = fill('M280 300Q380 232 480 192Q540 160 572 150L596 142L624 146L652 158Q720 188 800 232Q880 270 980 300Z', '#2f6b57') + fill('M560 156L580 147L596 142L624 146L646 156L634 164L616 158L600 168L584 160Z', '#c6a878') + fill('M596 142L624 146L646 156L634 164L622 154Z', '#8f7656');
  const woods = Array.from({ length: 150 }, (_, i) => {
    const row = Math.floor(i / 30);
    const x = 270 + ((i % 30) + random()) * 23.5;
    const y = slope(x) + 16 + row * 22 + random() * 8;
    const h = 20 + random() * 12;
    return y > 300 || (Math.abs(x - 605) < 48 && row < 1) ? '' : fill(`M${x} ${y - h}L${x + h * 0.26} ${y}H${x - h * 0.26}Z`, random() < 0.5 ? '#1d4a50' : '#24594f') + fill(`M${x} ${y - h}L${x - h * 0.26} ${y}H${x - h * 0.05}Z`, '#3f7f63');
  }).join('');
  const hills = fill('M-10 320V240Q90 212 200 232Q330 250 440 292L470 320Z', '#5f8f86') + fill('M1190 320V226Q1080 206 960 232Q850 254 760 294L740 320Z', '#5f8f86') + fill('M-10 330V282Q160 262 340 280T700 284T1010 276T1190 272V460H-10Z', '#4f8152');
  const grove = Array.from({ length: 120 }, (_, i) => {
    const [x, y, r] = [-10 + (i % 40) * 30.5 + random() * 14, 318 + Math.floor(i / 40) * 34 + random() * 8, 15 + random() * 9];
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${['#3a7a5e', '#5c8b55', '#87a05c', '#c08d3a'][Math.floor(random() * 4)]}"/><path d="M${x} ${y - r}A${r} ${r} 0 0 1 ${x} ${y + r}Q${x + r * 0.5} ${y} ${x} ${y - r}Z" fill="#24594f" opacity=".55"/>`;
  }).join('');
  const lawn = rect(-900, -300, 2100, 332, '#87ab70') + ground([[-900, 40], [2100, 80], [2100, 220], [-900, 170]], '#7da26c');
  const walk = rect(-900, 288, 2100, 318, '#d8cdb8') + rect(-900, 318, 2100, 332, '#87ab70');
  const seams = Array.from({ length: 34 }, (_, i) => rect(-400 + i * 56, 288, -398 + i * 56, 318, '#b9ad98')).join('');
  // Nobody painted a line on this street.
  const street = rect(-900, 328, 2100, 332, CREAM) + rect(-900, 332, 2100, 468, ROAD) + rect(-900, 468, 2100, 476, CREAM) + rect(-900, 332, 2100, 340, '#5d5971') + rect(-900, 460, 2100, 468, '#5d5971');
  const patch = ground([[120, 372], [300, 366], [310, 404], [140, 410]], '#6d6980') + ground([[850, 410], [1010, 402], [1022, 440], [862, 446]], '#6d6980') + `<g opacity=".6">${ground([[430, 352], [470, 346], [560, 356], [610, 350], [612, 353], [560, 360], [470, 350], [431, 355]], '#4b4760')}</g>`;
  const yard = rect(-900, 476, 2100, 490, '#87ab70') + rect(-900, 490, 2100, 524, '#d8cdb8') + rect(-900, 524, 2100, 760, '#7da26c');
  const nearSeams = Array.from({ length: 34 }, (_, i) => rect(-400 + i * 56, 490, -398 + i * 56, 524, '#b9ad98')).join('');
  const leaves = Array.from({ length: 90 }, () => {
    const [x, y] = [100 + random() * 1000, 270 + random() * 380];
    return y > 330 && y < 470 && random() < 0.6 ? '' : ground([[x, y], [x + 5, y - 3], [x + 8, y + 1], [x + 3, y + 4]], ['#e07b2e', '#e6a329', '#cf3a2b'][Math.floor(random() * 3)]);
  }).join('');

  const maple = (x, y, size, [lit, body, shade]) => {
    const blob = (cx, cy, r, wave) => Array.from({ length: 19 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 18;
      return [(cx + Math.cos(angle) * r * (1 + 0.08 * Math.sin(i * wave))) * size, (cy + Math.sin(angle) * r * 0.9 * (1 + 0.08 * Math.cos(i * wave))) * size];
    });
    const trunk = [[-5, 0], [-3.500, 50], [3.500, 50], [5, 0]].map(([a, b]) => [a * size, b * size]);
    return [y, stand(x, y, [blob(0, 86, 48, 2.3), trunk, blob(10, 78, 38, 2.9), blob(-14, 98, 24, 2.1)], [body, '#5b3a34', shade, lit])];
  };
  const ORANGE = ['#f5a04a', '#e07b2e', '#b4552a'];
  const GOLD = ['#f8cb5c', '#e6a329', '#b9771f'];
  const RED = ['#e2573f', '#c8402f', '#8a2f2c'];
  const [cream, teal, blue, brick, gold, slate] = [['#b99f78', '#ead8b4', CREAM], ['#17454b', '#2c7a78', '#66afa1'], ['#17405e', '#2b7299', '#62a9c0'], ['#6e2a2b', '#a8402f', '#d06a47'], ['#a9661a', '#e6a329', '#f8cb5c'], ['#3a3f58', '#56607c', '#7d8aa3']];
  const windows = [[0.08, 0.3, 0.32, 0.72, GLASS], [0.1, 0.33, 0.3, 0.69, '#ffd98a'], [0.42, 0.26, 0.58, 1, CREAM], [0.44, 0.3, 0.56, 1, '#6e2a2b'], [0.68, 0.3, 0.92, 0.72, GLASS], [0.7, 0.33, 0.9, 0.69, '#ffd98a']];
  const bungalow = (x, y, walls, roof, width = 128) => [
    [y, cottage(x, y - 60, x + width, y, 50, 40, walls, roof, { front: windows, right: [[0.3, 0.3, 0.7, 0.72, GLASS]], left: [[0.3, 0.3, 0.7, 0.72, GLASS]] })],
    [y + 3, block(x + width * 0.38, y, x + width * 0.62, y + 16, 5, cream)],
  ];
  const props = put(
    ...bungalow(330, 214, teal, slate),
    ...bungalow(520, 196, gold, brick, 122),
    ...bungalow(716, 210, blue, cream),
    ...bungalow(150, 220, brick, slate),
    ...bungalow(910, 214, cream, teal),
    maple(496, 250, 0.86, ORANGE),
    maple(692, 262, 0.92, RED),
    maple(300, 262, 0.94, GOLD),
    maple(884, 262, 1, ORANGE),
    maple(1064, 250, 1, GOLD),
    maple(110, 258, 1, RED),
    [270, bush(392, 262, 13)],
    [268, bush(610, 258, 13)],
    [272, bush(790, 268, 13)],
    [150, fir(664, 120, 130)],
    [140, fir(470, 110, 118)],
    [150, fir(1030, 130, 160)],
    [140, fir(70, 110, 160)],
    [600, bush(406, 600, 24)],
    [612, bush(800, 606, 26)],
    [640, bush(250, 640, 30)],
    [640, bush(940, 640, 30)],
  );
  const chalk = [[640, 497], [654, 497], [668, 490.500], [668, 503.500], [682, 497], [696, 490.500], [696, 503.500], [710, 497]].map(([x, y]) => ground([[x, y], [x + 11, y], [x + 11, y + 11], [x, y + 11]], '#7fb0c4', 'opacity=".9"')).join('');
  const front = fill('M-10 850V800Q90 770 200 796T420 850Z M1190 850V792Q1090 766 980 798T780 850Z', '#1f4f55');
  return poster(sky + cloud(700, 84, 170, '#bcd8b4', 9) + cloud(330, 116, 170, '#bcd8b4', 9) + cloud(930, 72, 180, '#7fbab0', 9) + top + woods + hills + grove + lawn + walk + seams + street + patch + yard + nearSeams + chalk + leaves + props + nameSign('butte') + front, 53);
}
