import angelfish from './angelfish.js';
import drum from './drum.js';
import nurseShark from './nurse-shark.js';
import parrotfish from './parrotfish.js';
import pompano from './pompano.js';
import porcupinefish from './porcupinefish.js';
import seahorse from './seahorse.js';
import tigerShark from './tiger-shark.js';

// Every fish faces left. The `fins`, the `body` and the `look` over the body are its colors in nature, and what a child
// paints over. The `lines` and the `eye` stay on top.
// `length` and `speed` are for the tank, in units of half its height.
export const SPECIES = [parrotfish, angelfish, porcupinefish, seahorse, pompano, drum, nurseShark, tigerShark];

export const speciesOf = (id) => SPECIES.find((species) => species.id === id);
