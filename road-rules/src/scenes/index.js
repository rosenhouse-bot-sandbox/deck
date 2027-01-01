import bus from './bus.js';
import chains from './chains.js';
import circle from './circle.js';
import corner from './corner.js';
import gravel from './gravel.js';
import half from './half.js';
import hill from './hill.js';
import left from './left.js';
import light from './light.js';
import line from './line.js';
import merge from './merge.js';
import oncoming from './oncoming.js';
import sign from './sign.js';
import siren from './siren.js';
import street from './street.js';
import train from './train.js';
import walk from './walk.js';

// The trip goes around the state, and ends with the most to think about.
export const SCENES = [light, walk, bus, sign, train, line, gravel, half, circle, chains, corner, merge, siren, street, oncoming, hill, left];
export const sceneOf = (id) => SCENES.find((scene) => scene.id === id);
