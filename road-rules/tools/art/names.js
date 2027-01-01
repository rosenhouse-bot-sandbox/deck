import { CREAM, fill, moved } from './kit.js';

const [LETTER, LINE, POST] = [8.3, 16, 14];
// A sign stands at (x, y) in the picture, and says where the landscape is.
const SIGNS = {
  coast: [456, 452, 'Haystack Rock'],
  tulips: [462, 488, 'Woodburn', 'Tulip Fields'],
  gorge: [748, 496, 'Multnomah', 'Falls'],
  hood: [735, 494, 'Mount Hood'],
  wheat: [450, 472, 'Wallowa', 'Mountains'],
  hills: [470, 440, 'Painted Hills'],
  gulch: [470, 440, 'Leslie Gulch'],
  steens: [456, 452, 'Steens', 'Mountain'],
  orchard: [736, 432, 'Mount', 'McLoughlin'],
  butte: [456, 506, 'Spencer Butte'],
  astoria: [474, 480, 'Astoria'],
  canyon: [706, 418, 'Smith Rock'],
  sisters: [660, 494, 'Three Sisters'],
  lake: [470, 463, 'Crater Lake'],
  vines: [640, 474, 'Umpqua Valley'],
  lighthouse: [474, 380, 'Yaquina Head'],
  city: [488, 338, 'St. Johns Bridge'],
};

export function nameBox(picture) {
  const [x, y, ...lines] = SIGNS[picture];
  const [width, height] = [Math.max(...lines.map((line) => line.length)) * LETTER + 16, lines.length * LINE + 9];
  return { x: x - width / 2, y: y - POST - height, width, height };
}

export function nameSign(picture) {
  const { x, y, width, height } = nameBox(picture);
  const [, , ...lines] = SIGNS[picture];
  const post = (across) => fill(`M${across - 2} 4h4V${height + POST}h-4Z`, '#4a2c1e');
  const text = lines.map((line, i) => `<text x="${width / 2}" y="${(i + 1) * LINE}" text-anchor="middle" font-family="Overpass" font-weight="800" font-size="15" fill="${CREAM}">${line}</text>`);
  return moved(x, y, 1, post(width * 0.18) + post(width * 0.82) + `<rect width="${width}" height="${height}" rx="4" fill="#6b3f22"/><rect x="2" y="2" width="${width - 4}" height="${height - 4}" rx="3" fill="none" stroke="${CREAM}" stroke-width="1.2"/>` + text.join(''));
}
