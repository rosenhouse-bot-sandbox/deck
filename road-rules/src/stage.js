import * as THREE from 'three';
import { CAMERAS } from './cameras.js';
import { CREAM } from './svg.js';
import { THINGS, createWorld } from './world.js';

const NEAR = 20;
const FAR = 9000;
const EDGE = 2;
const MOST_PIXELS = 2; // For each pixel of the page.

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.autoClear = false;
  renderer.localClippingEnabled = true;
  function prepare() {
    renderer.setScissorTest(true);
    renderer.setClearColor(CREAM);
  }
  prepare();
  // Devices take the graphics card from pages in the background.
  canvas.addEventListener('webglcontextrestored', prepare);

  const loader = new THREE.TextureLoader();
  const textures = new Map();
  let size = { width: 1, height: 1 };
  let camera;
  let world;

  async function load(name) {
    const texture = await loader.loadAsync(`./${name}.webp`);
    texture.colorSpace = THREE.NoColorSpace;
    texture.anisotropy = 4;
    renderer.initTexture(texture);
    return texture;
  }
  function textureOf(name) {
    if (!textures.has(name)) {
      const texture = load(name);
      textures.set(name, texture);
      texture.catch(() => textures.delete(name));
    }
    return textures.get(name);
  }
  const placeOf = ({ picture }) => `places/${picture}`;

  // Landscapes are large.
  function forgetOthers(scene) {
    for (const [name, texture] of textures) {
      if (!name.startsWith('places/') || name === placeOf(scene)) continue;
      textures.delete(name);
      texture.then((each) => each.dispose(), () => {});
    }
  }

  // The shift lens of the scene shows one part of its picture.
  const lens = new THREE.PerspectiveCamera();
  function aim({ x, y, width, height }) {
    const { x0, h0, height: eye, focal, distance } = CAMERAS[camera];
    const unit = NEAR / focal;
    lens.position.set(0, eye, distance);
    lens.projectionMatrix.makePerspective((x - x0) * unit, (x + width - x0) * unit, (h0 - y) * unit, (h0 - y - height) * unit, NEAR, FAR);
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
  }

  return {
    size: () => size,

    // Returns the textures of a scene, for `open`.
    async load(scene) {
      const [landscape, ...things] = await Promise.all([placeOf(scene), ...THINGS.map((name) => `things/${name}`)].map(textureOf));
      return { landscape, pictures: Object.fromEntries(THINGS.map((name, i) => [name, things[i]])) };
    },

    open(scene, { landscape, pictures }) {
      world?.dispose();
      world = createWorld(scene, pictures, landscape);
      camera = scene.camera;
      forgetOthers(scene);
    },

    resize() {
      size = { width: canvas.clientWidth, height: canvas.clientHeight };
      renderer.setPixelRatio(Math.min(MOST_PIXELS, devicePixelRatio));
      renderer.setSize(size.width, size.height, false);
    },

    clear() {
      renderer.setScissor(0, 0, size.width, size.height);
      renderer.clear();
    },

    // Draws the part `view` of the world into `box` on the page.
    draw(box, view, moment) {
      world.show(view, moment);
      const bottom = size.height - box.y - box.height;
      renderer.setViewport(box.x, bottom, box.width, box.height);
      // The edge is under the frame, whose corners are round.
      renderer.setScissor(box.x + EDGE, bottom + EDGE, box.width - 2 * EDGE, box.height - 2 * EDGE);
      renderer.clear();
      aim(view);
      renderer.render(world.root, lens);
    },
  };
}
