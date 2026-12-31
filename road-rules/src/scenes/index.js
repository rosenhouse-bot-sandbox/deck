import bus from './bus.js';
import chains from './chains.js';
import circle from './circle.js';
import corner from './corner.js';
import left from './left.js';
import light from './light.js';
import line from './line.js';
import oncoming from './oncoming.js';
import sign from './sign.js';
import siren from './siren.js';
import train from './train.js';
import walk from './walk.js';

// The trip goes around the state, and ends with the most to think about.
export const SCENES = [light, walk, bus, sign, train, line, circle, chains, corner, siren, oncoming, left];
export const sceneOf = (id) => SCENES.find((scene) => scene.id === id);
