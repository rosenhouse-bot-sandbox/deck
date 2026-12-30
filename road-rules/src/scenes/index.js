import bus from './bus.js';
import corner from './corner.js';
import left from './left.js';
import light from './light.js';
import line from './line.js';
import sign from './sign.js';

// In the order of the trip, from the least to the most to think about.
export const SCENES = [light, bus, sign, line, corner, left];
export const sceneOf = (id) => SCENES.find((scene) => scene.id === id);
