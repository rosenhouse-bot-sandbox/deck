import { CAMERAS } from '../../../src/cameras.js';
import { CREAM, GLASS, ROAD, band, cloud, createKit, createRandom, fill, gull, moved, poster, wash } from '../kit.js';
import { nameSign } from '../names.js';

const { grade } = CAMERAS.slope;

export default function astoria() {
  const { ground, rect, cast, bush, fir, put } = createKit('slope');
  const sky = band(0, 40, '#3c6b8c') + wash(34, '#6f9fa6', 6, 3) + wash(80, '#a9c3b0', 6, 8) + wash(124, '#e8d9a6', 6, 5) + wash(160, '#f3bf82', 5, 2) + wash(192, '#e99c74', 4, 9);
  const washington = fill('M-10 250V206Q80 186 180 200T380 196T560 208T760 200V260H-10Z', '#5f7f98') + fill('M-10 256V228Q120 212 260 222T520 224T760 220V262H-10Z', '#46687f');
  const river =
    band(246, 480, '#2d6f8c') +
    Array.from({ length: 44 }, (_, i) => {
      const random = createRandom(i * 53 + 7);
      const y = 250 + i * 4.4 + random() * 3;
      const [x, w] = [((i * 0.618) % 1) * 760 - 30, 24 + random() * 90];
      return fill(`M${x} ${y}h${w}l-8 2h${16 - w}Z`, i % 3 ? '#4f93a6' : '#f0b878');
    }).join('');
  // The bridge to Washington is high near Astoria, and low over the rest of the river.
  const GREEN = '#3f8a72';
  const deck = 'M-10 243L250 238Q300 236 330 222L560 196';
  const truss = (x, y, w, h) => fill(`M${x} ${y}L${x + w * 0.2} ${y - h}L${x + w * 0.5} ${y - h * 0.55}L${x + w * 0.8} ${y - h - 6}L${x + w} ${y - 10}Z`, 'none', `stroke="${GREEN}" stroke-width="3"`) + Array.from({ length: 9 }, (_, i) => `<path d="M${x + (w * i) / 9} ${y - i}L${x + (w * (i + 0.5)) / 9} ${y - h * 0.62}L${x + (w * (i + 1)) / 9} ${y - i - 1}" fill="none" stroke="${GREEN}" stroke-width="2"/>`).join('');
  const bridge =
    Array.from({ length: 24 }, (_, i) => fill(`M${-4 + i * 12} 242h2.500v12h-2.500Z`, '#6f7f88')).join('') +
    [[318, 226, 36], [396, 214, 52], [500, 202, 70]].map(([x, y, h]) => fill(`M${x - 4} ${y}h8l3 ${h}h-14Z`, '#8d9aa0')).join('') +
    `<path d="${deck}" fill="none" stroke="${GREEN}" stroke-width="5"/>` +
    truss(322, 224, 218, 46);
  const ship = moved(196, 292, 1, fill('M-70 0H72L60 18H-58Z', '#a8402f') + fill('M-70 0H72L70 4H-69Z', CREAM) + fill('M-52 0V-10H20V0Z', '#e6a329') + fill('M-40 -10V-18H-6V-10Z', '#2b7299') + fill('M36 0V-26H58V0Z', CREAM) + fill('M40 -20h14v5h-14Z', GLASS));

  // The town climbs to the column on top of the hill.
  const hill = fill('M300 420L420 344Q560 262 700 214Q820 176 920 158Q1010 146 1190 150V850H-10V470Z', '#3f7f63') + fill('M700 214Q820 176 920 158Q1010 146 1190 150V240Q900 220 640 330Z', '#2f6b57');
  const random = createRandom(12);
  const forest = Array.from({ length: 74 }, (_, i) => {
    const x = 560 + i * 8.6 + random() * 5;
    const y = 300 - (x - 560) * 0.28 + random() * 34;
    const h = 26 + random() * 24;
    return fill(`M${x} ${y - h}L${x + h * 0.25} ${y}H${x - h * 0.25}Z`, random() < 0.5 ? '#1f4f55' : '#24594f') + fill(`M${x} ${y - h}L${x - h * 0.25} ${y}H${x - h * 0.05}Z`, '#3a7a5e');
  }).join('');
  const column =
    fill('M716 214V112H734V214Z', '#e7cf9f') + fill('M727 214V112H734V214Z', '#b48e5c') +
    Array.from({ length: 8 }, (_, i) => fill(`M716 ${126 + i * 11}L734 ${120 + i * 11}V${124 + i * 11}L716 ${130 + i * 11}Z`, '#a8683a')).join('') +
    fill('M712 112H738V106H712Z M719 106V94H731V106Z M717 94H733L725 84Z', '#8a5a3c') + fill('M706 218H744V212H706Z', CREAM);

  // Each house stands level on the slope.
  const house = (x, y, width, height, [shade, body, lit], [roofShade, roofBody, roofLit], { tower = false } = {}) => {
    const middle = x + width / 2;
    const at = (across, z, depth = y) => [across, depth, z + grade * (middle - across)];
    const quad = (a, b, low, high, color, depth = y) => ground([at(a, high, depth), at(b, high, depth), at(b, low, depth), at(a, low, depth)], color);
    const window = (across, z, w = 13, h = 22) => quad(across - w / 2 - 2.500, across + w / 2 + 2.500, z - 2.500, z + h + 2.500, CREAM) + quad(across - w / 2, across + w / 2, z, z + h, '#ffd98a') + quad(across - 0.8, across + 0.8, z, z + h, CREAM);
    const back = y - 64;
    const foot = -Math.abs(grade) * width;
    const side = ground([at(x + width, height), at(x + width, height, back), at(x + width, foot, back), at(x + width, foot)], shade);
    const wall = quad(x, x + width, foot, height, body) + quad(x, x + width, foot, 8, '#8d8698') + [0.25, 0.5, 0.75].map((k) => quad(x, x + width, 8 + (height - 8) * k, 9.500 + (height - 8) * k, shade)).join('');
    const peak = height + width * 0.52;
    const gable = ground([at(x, height), at(middle, peak), at(x + width, height)], lit) + ground([at(x - 7, height - 5), at(middle, peak + 7), at(x + width + 7, height - 5), at(x + width + 7, height - 12), at(middle, peak - 2), at(x - 7, height - 12)], CREAM);
    const cover = ground([at(middle, peak + 7), at(middle, peak + 7, back), at(x + width + 7, height - 5, back), at(x + width + 7, height - 5)], roofShade) + ground([at(middle, peak + 7), at(middle, peak + 7, back), at(x - 7, height - 5, back), at(x - 7, height - 5)], roofLit);
    const door = quad(x + width * 0.64, x + width * 0.86, 0, 34, CREAM) + quad(x + width * 0.67, x + width * 0.83, 0, 31, roofBody);
    const bay = tower ? quad(x - 16, x + 16, foot, height + 22, body, y + 12) + quad(x + 6, x + 16, foot, height + 22, shade, y + 12) + ground([at(x - 21, height + 20, y + 12), at(x, height + 68, y + 12), at(x + 21, height + 20, y + 12)], roofBody) + ground([at(x, height + 68, y + 12), at(x + 21, height + 20, y + 12), at(x + 5, height + 20, y + 12)], roofShade) + [16, 58].map((z) => quad(x - 9, x + 5, z, z + 22, CREAM, y + 13) + quad(x - 7, x + 3, z + 2, z + 20, '#ffd98a', y + 13)).join('') : '';
    const windows = window(x + width * 0.32, 16) + window(x + width * 0.3, height * 0.6) + window(x + width * 0.72, height * 0.6) + window(middle, height + 8, 11, 17);
    const shadow = cast([at(x, 0), at(x + width, 0), at(x + width, height), at(middle, peak), at(x, height)]);
    return [y, { shadow, art: side + cover + wall + gable + windows + door + bay }];
  };
  const [cream, teal, blue, brick, gold, slate, rose] = [['#b99f78', '#ead8b4', CREAM], ['#17454b', '#2c7a78', '#66afa1'], ['#17405e', '#2b7299', '#62a9c0'], ['#6e2a2b', '#a8402f', '#d06a47'], ['#a9661a', '#e6a329', '#f8cb5c'], ['#3a3f58', '#56607c', '#7d8aa3'], ['#9c5a62', '#d98f86', '#efb5a4']];
  const yard = rect(-600, 60, 1900, 300, '#5c8b55') + ground([[-600, 150], [1900, 170], [1900, 240], [-600, 220]], '#6f9a6a');
  const walk = rect(-600, 292, 1900, 324, '#d8cdb8') + Array.from({ length: 40 }, (_, i) => rect(-400 + i * 50, 292, -398 + i * 50, 324, '#b9ad98')).join('') + rect(-600, 324, 1900, 332, CREAM);
  const street = rect(-600, 332, 1900, 468, ROAD) + ground([[100, 380], [260, 376], [268, 410], [112, 414]], '#5d5971') + ground([[820, 392], [930, 388], [938, 418], [826, 424]], '#5d5971');
  // The curb is high enough to stop a wheel.
  const curb = rect(-600, 466, 1900, 470, '#8d8698') + rect(-600, 468, 1900, 480, CREAM) + rect(-600, 480, 1900, 524, '#d8cdb8') + Array.from({ length: 40 }, (_, i) => rect(-400 + i * 50, 480, -398 + i * 50, 524, '#b9ad98')).join('') + rect(-600, 524, 1900, 760, '#5c8b55') + ground([[-600, 580], [1900, 560], [1900, 640], [-600, 660]], '#6f9a6a');
  const props = put(
    house(250, 206, 92, 84, rose, slate),
    house(388, 210, 96, 92, teal, brick, { tower: true }),
    house(536, 204, 90, 82, gold, teal),
    house(676, 210, 98, 94, cream, blue, { tower: true }),
    house(826, 204, 92, 84, brick, slate),
    house(968, 210, 98, 92, blue, brick, { tower: true }),
    [240, bush(512, 240, 15)],
    [244, bush(654, 240, 15)],
    [240, bush(362, 238, 15)],
    [244, bush(804, 240, 15)],
    [150, fir(640, 130, 100)],
    [150, fir(930, 130, 120)],
    [600, bush(420, 606, 26)],
    [640, bush(300, 640, 32)],
    [650, bush(900, 640, 30)],
  );
  const front = fill('M-10 850V812Q140 776 320 806T620 850Z M1190 850V700Q1080 700 960 760T760 850Z', '#17363f');
  return poster(sky + cloud(560, 84, 170, '#a9c3b0', 9) + cloud(250, 120, 160, '#e8d9a6', 8) + cloud(900, 70, 170, '#6f9fa6', 9) + washington + river + bridge + ship + gull(330, 150, 0.8) + gull(362, 168, 0.65) + gull(610, 128, 0.8) + hill + forest + column + yard + walk + street + curb + props + nameSign('astoria') + front, 59);
}
