import bus from './bus.js';
import circle from './circle.js';
import corner from './corner.js';
import left from './left.js';
import light from './light.js';
import line from './line.js';
import sign from './sign.js';
import siren from './siren.js';
import train from './train.js';
import walk from './walk.js';

// The trip goes from the least to the most to think about.
export const SCENES = [light, walk, bus, siren, train, sign, line, corner, circle, left];
export const sceneOf = (id) => SCENES.find((scene) => scene.id === id);
