import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import { launch } from './browser.js';
import { openStage, startStage } from './stage.js';
import { journeyAt } from '../src/journey.js';
import { speciesOf } from '../src/species/index.js';
import { FLOOR, GLASS, PLACES, homesAt, viewAt, wallAt } from '../src/view.js';

const SIZE = { width: 400, height: 280 };
const BIG = { width: 800, height: 560 };
let stopStage;
let browser;
let page;
let errors;

before(async () => {
  stopStage = await startStage();
  browser = await launch();
});
after(async () => {
  await browser?.close();
  await stopStage?.();
});
beforeEach(async () => ({ page, errors } = await openStage(browser, SIZE)));
afterEach(async () => {
  assert.deepEqual(errors, []);
  await page.close();
});

const WIDTH = SIZE.width / SIZE.height;
// Returns where something in the two rooms is on the page, when the view is at a place.
const onPage = (place, [x, y], { width, height } = SIZE) => {
  const view = viewAt(place, width / height);
  const scale = height / 2 / view.size;
  return [width / 2 + (x - view.x) * scale, height / 2 - (y - view.y) * scale].map(Math.round);
};

// Puts one magenta fish in the tank.
const addFish = (start) =>
  page.evaluate(async (start) => {
    setSea();
    sea.add(magentaFish().fish, start);
    run(0.04);
    await Promise.resolve();
    return findMagenta();
  }, start);
const TO_THE_LEFT = { x: 0.6, y: 0, z: 1, yaw: 0, target: { x: -1, y: 0, z: 1 } };

test('a fish swims in the tank, and not in the studio', async () => {
  const start = await addFish();
  assert.ok(start.count > 60, `${start.count} pixels of fish`);
  const later = await page.evaluate(() => (run(3), findMagenta()));
  assert.ok(Math.hypot(later.x - start.x, later.y - start.y) > 25, 'it moved');
  assert.equal(await page.evaluate(() => (sea.lookAt('studio'), run(2.2), findMagenta().count)), 0);
  assert.ok(await page.evaluate(() => (sea.lookAt('tank'), run(2.2), findMagenta().count > 30)));
});

const isBlue = ([red, green, blue]) => blue > green && green > red + 40;
const isDark = (color) => Math.max(...color) < 150;
const isLilac = ([red, green, blue]) => blue > red && red > green + 10;
const isWall = ([red, green, blue]) => red > 240 && red > green && green > blue && blue > 170;
const isMetal = ([red, green, blue]) => red > 100 && blue > red + 5 && green > red - 5;
const isCoral = ([red, green, blue]) => red > 200 && red > green + 60 && blue > green;
const isRed = ([red, green]) => red > green * 2;
const isPurple = ([red, green, blue]) => blue > green + 60 && red > green + 10;
const isWood = ([red, green, blue]) => red > green + 30 && green > blue + 20;
const isWhite = (color) => Math.min(...color) > 220;
const isPipe = ([red, green, blue]) => red > 180 && green > 100 && blue < 110;

test('the studio is a second tank, with other water and its own things', async () => {
  const [tank, [frame, brush, ...studio]] = await page.evaluate(() => {
    setSea();
    const tank = colorsAt([3, 40], [100, 110], [300, 110]);
    sea.lookAt('studio');
    run(2.2);
    return [tank, colorsAt([2, 40], [55, 172], [100, 110], [300, 110])];
  });
  assert.ok(tank.every(isBlue), `the tank: ${tank.join(' | ')}`);
  assert.ok(studio.every(isLilac), `the studio: ${studio.join(' | ')}`);
  assert.ok(!isLilac(frame), `its frame: ${frame}`);
  assert.ok(isRed(brush), `its red brush: ${brush}`);
});

test('on the way, the big tank shows in its hall, and the studio on a table in the room next to it', async () => {
  const { studio } = homesAt(WIDTH);
  const [left, right] = wallAt(WIDTH);
  const places = {
    tank: [0, 0],
    hall: [left - 0.3, 0.6],
    hallFloor: [0, FLOOR - 0.3],
    wall: [(left + right) / 2, 0.6],
    room: [studio.x, 0.6],
    studio: [studio.x, studio.y],
    table: [studio.x, studio.y - 0.33],
    underTable: [studio.x, studio.y - 0.5],
    floor: [studio.x, FLOOR - 0.3],
    pipe: [right + 0.12, studio.y],
    hallPipe: [left - 0.12, studio.y],
    ring: [right + 0.018, studio.y - 0.02],
    hole: [(left + right) / 2, studio.y],
    ladder: [left - 0.18, 0.4],
    tableLeg: [studio.x + studio.size * WIDTH - 0.02, FLOOR + 0.2],
  };
  const colors = await page.evaluate((places) => {
    setSea();
    sea.lookAt('studio');
    run(0.96);
    return colorsAt(...places);
  }, Object.values(places).map((place) => onPage(PLACES.rooms, place)));
  const seen = Object.fromEntries(Object.keys(places).map((name, i) => [name, colors[i]]));
  const looks = { tank: isBlue, hall: isDark, hallFloor: isDark, wall: isWhite, room: isWall, studio: isLilac, table: isWood, underTable: isWall, floor: isWood, pipe: isPipe, hallPipe: isPipe, ring: isMetal, hole: isWhite, ladder: isMetal, tableLeg: isWood };
  for (const [name, looksRight] of Object.entries(looks)) assert.ok(looksRight(seen[name]), `${name}: ${seen[name]}`);
});

test('the hall shows as soon as the view leaves the tank', async () => {
  const [before, after] = await page.evaluate(() => (setSea(), [...colorsAt([200, 2]), ...(sea.lookAt('studio'), run(0.4), colorsAt([200, 2]))]));
  assert.ok(!isDark(before), `${before}`);
  assert.ok(isDark(after), `${after}`);
});

test('things look smaller while the view is further back', async () => {
  const near = await addFish(TO_THE_LEFT);
  const far = await page.evaluate(() => (sea.lookAt('studio'), run(0.96), findMagenta()));
  assert.ok(far.right - far.left < (near.right - near.left) * 0.75, 'in width');
  assert.ok(far.bottom - far.top < (near.bottom - near.top) * 0.75, 'in height');
});

test('things stay in the studio while the view moves', async () => {
  await page.setViewportSize(BIG);
  const { studio } = homesAt(WIDTH);
  const redBrush = [studio.x + studio.size * (0.35 - WIDTH), studio.y - studio.size * 0.25];
  const [color] = await page.evaluate((place) => {
    setSea();
    sea.lookAt('studio');
    run(2.2);
    sea.lookAt('tank');
    run(0.56);
    return colorsAt(place);
  }, onPage(1.4, redBrush, BIG));
  assert.ok(isRed(color), `${color}`);
});

test('a fish is a bulge in the pipe between the tanks', async () => {
  await page.setViewportSize(BIG);
  const time = 2;
  const { length } = speciesOf('parrotfish');
  const { place, pipe } = journeyAt(time, { from: { x: 0, y: 0, length: 1 }, length, width: WIDTH });
  const { studio } = homesAt(WIDTH);
  const places = [[pipe.bulge, 0.42], [pipe.bulge - 0.8, 0.42], [pipe.to - 0.01, 0.02]].map(([x, y]) => onPage(place, [studio.x + x * studio.size, studio.y + y * studio.size], BIG));
  const [bulge, beside, inside] = await page.evaluate(
    ([places, time]) => {
      setSea();
      sea.lookAt('studio');
      run(2.2);
      const { fish, picture } = magentaFish();
      sea.release(fish, picture, { x: 260, y: 160, width: 400, height: 216 }, () => {});
      run(time - 0.04);
      return colorsAt(...places);
    },
    [places, time],
  );
  assert.ok(isPipe(bulge), `the bulge: ${bulge}`);
  assert.ok(!isPipe(beside), `beside it: ${beside}`);
  assert.ok(Math.max(...inside) < 110, `the dark inside of the pipe: ${inside}`);
});

test('the screen can turn while the view moves', async () => {
  await page.evaluate(() => (setSea(), sea.lookAt('studio'), run(2.2), sea.lookAt('tank'), run(0.48)));
  const turned = page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    return new Promise((resolve) => new ResizeObserver(() => canvas.clientWidth === 280 && resolve()).observe(canvas));
  });
  const upright = { width: 280, height: 400 };
  await page.setViewportSize(upright);
  await turned;
  const { studio } = homesAt(0.7);
  const places = [[studio.x, 0.3], [studio.x, studio.y - 0.33], [studio.x, studio.y]].map((place) => onPage(1.48, place, upright));
  const [room, table, water] = await page.evaluate((places) => colorsAt(...places), places);
  assert.ok(isWall(room), `the room: ${room}`);
  assert.ok(isWood(table), `the table: ${table}`);
  assert.ok(isLilac(water), `the studio: ${water}`);
});

test('the view tells when it is there', async () => {
  const arrivals = await page.evaluate(() => {
    setSea();
    let count = 0;
    const arrive = () => count++;
    const counts = [];
    sea.lookAt('tank', arrive);
    counts.push(count);
    sea.lookAt('studio', arrive);
    run(1);
    counts.push(count);
    run(1);
    counts.push(count);
    run(1);
    return [...counts, count];
  });
  assert.deepEqual(arrivals, [1, 1, 2, 2], 'at once when it is there already, and once after a move');
});

test('the view glides between the tank and the studio, or cuts for people who prefer less motion', async () => {
  await addFish();
  const after = (options) =>
    page.evaluate((options) => {
      setSea(options && { reducedMotion: () => true });
      const { fish, picture } = magentaFish();
      sea.release(fish, picture, { x: 0, y: 0, width: 100, height: 54 }, () => {});
      run(6);
      sea.lookAt('studio');
      return findMagenta().count > 0;
    }, options);
  assert.equal(await after(false), true);
  assert.equal(await after(true), false);
});

test('the view turns back from where it is', async () => {
  await addFish(TO_THE_LEFT);
  const [before, after] = await page.evaluate(() => {
    sea.lookAt('studio');
    run(0.2);
    const before = findMagenta().left;
    sea.lookAt('tank');
    return [before, findMagenta().left];
  });
  assert.ok(Math.abs(before - after) < 20, `${before} to ${after}`);
});

test('a painted fish starts where it was, goes through the pipe and lands in the tank', async () => {
  const seen = await page.evaluate(() => {
    setSea();
    sea.lookAt('studio');
    run(2.2);
    const { fish, picture } = magentaFish();
    window.arrivals = 0;
    sea.release(fish, picture, { x: 130, y: 80, width: 200, height: 108 }, () => window.arrivals++);
    const frames = [{ ...findMagenta(), arrivals: 0 }];
    for (let i = 0; i < 56; i++) frames.push((run(0.12), { ...findMagenta(), arrivals: window.arrivals }));
    return frames;
  });
  for (const [side, at] of Object.entries({ left: 130, right: 330, top: 80, bottom: 188 })) {
    assert.ok(Math.abs(seen[0][side] - at) < 12, `${side}: ${seen[0][side]}`);
  }
  const hidden = seen.findIndex(({ count }) => count === 0);
  assert.ok(hidden > 0, 'the pipe hides it');
  assert.equal(seen[hidden].arrivals, 0);
  assert.ok(seen.slice(1, hidden).some(({ x }) => x < 130), 'it swims to the left');
  const back = seen.findIndex(({ count }, i) => i > hidden && count > 0);
  assert.ok(back > hidden, 'it comes out');
  assert.ok(seen[back].x > 230, 'the pipe ends at the right of the tank');
  const heightOf = ({ top, bottom }) => bottom - top;
  const [, pipeY] = onPage(PLACES.tank, [0, homesAt(WIDTH).studio.y]);
  assert.ok(Math.abs((seen[back].top + seen[back].bottom) / 2 - pipeY) < 12, 'it comes out where the pipe is');
  assert.ok(heightOf(seen[back]) < heightOf(seen[back + 6]) * 0.75, `it grows: ${heightOf(seen[back])} to ${heightOf(seen[back + 6])}`);
  assert.equal(seen.at(-1).arrivals, 1);
  assert.ok(seen.at(-1).x < 270, 'it swims on');
});

test('the view glides to the studio right after a fish arrives', async () => {
  const counts = await page.evaluate(() => {
    setSea();
    sea.lookAt('studio');
    run(2.2);
    const { fish, picture } = magentaFish();
    let arrived = false;
    sea.release(fish, picture, { x: 130, y: 80, width: 200, height: 108 }, () => (arrived = true));
    while (!arrived) run(0.04);
    run(0.3);
    sea.lookAt('studio');
    const early = findMagenta().count;
    run(2.2);
    return [early, findMagenta().count];
  });
  assert.ok(counts[0] > 100);
  assert.equal(counts[1], 0);
});

test('with less motion, a painted fish is in the tank at once', async () => {
  const [arrivals, count] = await page.evaluate(() => {
    setSea({ reducedMotion: () => true });
    sea.lookAt('studio');
    const { fish, picture } = magentaFish();
    window.arrivals = 0;
    sea.release(fish, picture, { x: 130, y: 80, width: 200, height: 108 }, () => window.arrivals++);
    return [window.arrivals, findMagenta().count];
  });
  assert.equal(arrivals, 1);
  assert.ok(count > 150);
});

test('a touch on a fish makes it loop, and one on the water feeds the fish', async () => {
  const { x, y, top, bottom } = await addFish(TO_THE_LEFT);
  assert.equal(await page.evaluate(([x, y]) => sea.touch(x, y), [x, y]), 'fish');
  const heights = await page.evaluate(() =>
    Array.from({ length: 12 }, () => {
      run(0.04);
      const { top, bottom } = findMagenta();
      return bottom - top;
    }),
  );
  assert.ok(Math.max(...heights) > (bottom - top) * 1.4, `it stands on its tail: ${bottom - top}, then ${heights}`);
  assert.equal(await page.evaluate(([x, y]) => sea.touch(x, y), [x < 200 ? 330 : 70, y]), 'food');
  assert.ok(await page.evaluate(() => (run(12), window.eaten)) > 0);
});

const UPRIGHT = { width: 140, height: 280 };

test('on an upright screen, the view drifts along the tank, and starts over after a visit to the studio', async () => {
  await page.setViewportSize(UPRIGHT);
  const [start, later, again] = await page.evaluate(() => {
    setSea();
    const tubes = [112, 250];
    const start = colorsAt(tubes);
    run(12);
    const later = colorsAt(tubes);
    sea.lookAt('studio');
    run(2.2);
    sea.lookAt('tank');
    run(2.2);
    return [start, later, colorsAt(tubes)].flat();
  });
  assert.ok(isPurple(start), `${start}`);
  assert.ok(!isPurple(later), `${later}`);
  assert.ok(isPurple(again), `${again}`);
});

test('on an upright screen, the view follows a painted fish into the tank', async () => {
  await page.setViewportSize(UPRIGHT);
  const seen = await page.evaluate(() => {
    setSea();
    sea.lookAt('studio');
    run(2.2);
    const { fish, picture } = magentaFish();
    let arrived = false;
    sea.release(fish, picture, { x: 20, y: 100, width: 100, height: 54 }, () => (arrived = true));
    while (!arrived) run(0.04);
    run(2);
    return Array.from({ length: 12 }, () => (run(0.4), findMagenta().x));
  });
  for (const x of seen) assert.ok(Math.abs(x - UPRIGHT.width / 2) < 30, `${seen}`);
});

test('on an upright screen, the view finds a fish that swims alone', async () => {
  await page.setViewportSize(UPRIGHT);
  const { count } = await addFish({ x: -0.2, y: 0, z: 1, target: { x: -0.3, y: 0, z: 1 } });
  assert.equal(count, 0);
  assert.ok((await page.evaluate(() => (run(4), findMagenta().count))) > 100);
});

test('on an upright screen, a painted fish shows at once for people who prefer less motion', async () => {
  await page.setViewportSize(UPRIGHT);
  const { x } = await page.evaluate(() => {
    setSea({ reducedMotion: () => true });
    const { fish, picture } = magentaFish();
    sea.release(fish, picture, { x: 20, y: 100, width: 100, height: 54 }, () => {});
    return findMagenta();
  });
  assert.ok(Math.abs(x - UPRIGHT.width / 2) < 12, `${x}`);
});

test('on an upright screen, fish use the whole tank', async () => {
  await page.setViewportSize(UPRIGHT);
  const lefts = await page.evaluate(async () => {
    setSea();
    sea.add(magentaFish().fish, { x: -0.6, y: 0, z: 1 });
    sea.grab();
    sea.drag(400);
    run(0.04);
    await Promise.resolve();
    return Array.from({ length: 40 }, () => (run(1), findMagenta())).flatMap(({ count, left }) => (count ? left : []));
  });
  assert.ok(Math.min(...lefts) < 20, `${lefts}`);
});

test('on an upright screen, the studio is wide too', async () => {
  await page.setViewportSize(UPRIGHT);
  const width = UPRIGHT.width / UPRIGHT.height;
  const { studio } = homesAt(width);
  const { left, right, height, frame } = GLASS.studio(width);
  const table = studio.y - (height + frame) * studio.size;
  const places = {
    water: [studio.x + (right - 0.15) * studio.size, studio.y + 0.1],
    frame: [studio.x + (right + frame / 2) * studio.size, studio.y],
    leftLeg: [studio.x + left * studio.size - 0.01, FLOOR + 0.2],
    rightLeg: [studio.x + right * studio.size + 0.01, FLOOR + 0.2],
    leftEnd: [studio.x + (left - frame) * studio.size - 0.01, table - 0.02],
    rightEnd: [studio.x + (right + frame) * studio.size + 0.01, table - 0.02],
  };
  const colors = await page.evaluate((places) => {
    setSea();
    sea.lookAt('studio');
    run(0.96);
    return colorsAt(...places);
  }, Object.values(places).map((place) => onPage(PLACES.rooms, place, UPRIGHT)));
  const seen = Object.fromEntries(Object.keys(places).map((name, i) => [name, colors[i]]));
  assert.ok(isLilac(seen.water), `${seen.water}`);
  assert.ok(isCoral(seen.frame), `${seen.frame}`);
  for (const name of ['leftLeg', 'rightLeg', 'leftEnd', 'rightEnd']) assert.ok(isWood(seen[name]), `${name}: ${seen[name]}`);
});

test('the view starts at the pipe after the screen turns upright', async () => {
  const [color] = await page.evaluate(() => (setSea(), colorsAt([112, 250])));
  assert.ok(!isPurple(color), `${color}`);
  await page.setViewportSize(UPRIGHT);
  const [turned] = await page.evaluate(async () => {
    await new Promise((done) => new ResizeObserver(done).observe(document.querySelector('canvas')));
    run(0.04);
    return colorsAt([112, 250]);
  });
  assert.ok(isPurple(turned), `${turned}`);
});

test('on an upright screen, a far fish that loops has its bubbles around it', async () => {
  await page.setViewportSize(UPRIGHT);
  const fish = await addFish({ x: 0.6, y: 0, z: 0, yaw: 0, target: { x: -1, y: 0, z: 0 } });
  const changes = await page.evaluate(({ x, y }) => {
    const beside = Array.from({ length: 1250 }, (_, i) => [Math.round(x) - 56 + (i % 25), Math.round(y) - 30 + Math.floor(i / 25)]);
    const before = colorsAt(...beside);
    sea.touch(x, y);
    run(0.2);
    return colorsAt(...beside).filter((color, i) => color.some((value, j) => Math.abs(value - before[i][j]) > 20)).length;
  }, fish);
  assert.equal(changes, 0);
});

test('on an upright screen, food drops where the finger is', async () => {
  await page.setViewportSize(UPRIGHT);
  const changes = await page.evaluate(() => {
    setSea();
    sea.grab();
    const water = Array.from({ length: 900 }, (_, i) => [80 + (i % 30), 50 + Math.floor(i / 30)]);
    const before = colorsAt(...water);
    sea.touch(95, 65);
    return colorsAt(...water).filter((color, i) => color.some((value, j) => Math.abs(value - before[i][j]) > 60)).length;
  });
  assert.ok(changes > 5, `${changes} pixels of food`);
});

test('on an upright screen, a finger moves the view, and finds a fish at any depth', async () => {
  await page.setViewportSize(UPRIGHT);
  const far = { x: 0.6, y: 0, z: 0, yaw: 0, target: { x: -1, y: 0, z: 0 } };
  const start = await addFish(far);
  const [moved, touched] = await page.evaluate(() => {
    sea.grab();
    sea.drag(40);
    const moved = findMagenta();
    sea.drag(-40);
    const { x, y } = findMagenta();
    return [moved, sea.touch(x, y)];
  });
  const FAR = 0.8;
  assert.ok(Math.abs(moved.x - start.x - 40 * FAR) < 4, `${start.x} to ${moved.x}`);
  assert.equal(touched, 'fish');
});

test('a near fish covers a far one', async () => {
  const [alone, behind, inFront] = await page.evaluate(async () => {
    const see = async (...fish) => {
      setSea();
      for (const [color, z] of fish) sea.add(magentaFish('parrotfish', color).fish, { x: 0, y: 0, z, yaw: 0, beat: 0 });
      run(0.04);
      await Promise.resolve();
      return findMagenta().count;
    };
    return [await see(['#ff00ff', 1]), await see(['#ff00ff', 0.6], ['#003300', 1]), await see(['#ff00ff', 1], ['#003300', 0.6])];
  });
  assert.ok(behind < alone / 10, `${behind} of ${alone}`);
  assert.ok(inFront > alone * 0.95, `${inFront} of ${alone}`);
});

test('a fish whose picture cannot be read leaves room for others', async () => {
  const drawn = await page.evaluate(async () => {
    setSea();
    const { species } = magentaFish().fish;
    for (let i = 0; i < 23; i++) sea.add({ species, load: () => Promise.reject(new Error('broken')) });
    sea.add(magentaFish().fish);
    run(0.04);
    await new Promise((resolve) => setTimeout(resolve));
    run(6);
    await Promise.resolve();
    return findMagenta().count;
  });
  assert.ok(drawn > 150);
});

test('fish stay where they were while the page is out of sight', async () => {
  const before = await addFish();
  const after = await page.evaluate(() => (sleep(600), findMagenta()));
  assert.ok(Math.hypot(before.x - after.x, before.y - after.y) < 10);
});

test('only the fish in the tank load their pictures, and they load them again when they come back', async () => {
  await page.setViewportSize({ width: 150, height: 105 });
  const loads = await page.evaluate(async () => {
    let textures = 0;
    const { createTexture, deleteTexture } = WebGL2RenderingContext.prototype;
    WebGL2RenderingContext.prototype.createTexture = function () {
      textures++;
      return createTexture.call(this);
    };
    WebGL2RenderingContext.prototype.deleteTexture = function (texture) {
      if (texture) textures--;
      deleteTexture.call(this, texture);
    };
    setSea();
    const all = Array.from({ length: 25 }, () => magentaFish('seahorse').fish);
    for (const fish of all) sea.add(fish);
    run(0.04);
    const first = all.map((fish) => fish.loads);
    await Promise.resolve();
    run(1);
    const before = textures;
    for (let i = 0; i < 12; i++) {
      run(5);
      await Promise.resolve();
    }
    return { first, later: all.map((fish) => fish.loads), more: textures - before };
  });
  assert.deepEqual(loads.first, [...Array(23).fill(1), 0, 0]);
  assert.equal(Math.min(...loads.later), 1);
  assert.equal(Math.max(...loads.later), 2);
  assert.ok(loads.more <= 3, `${loads.more} more pictures in memory`);
});

test('the sea comes back after the system takes the graphics away', async () => {
  await addFish(TO_THE_LEFT);
  const count = await page.evaluate(async () => {
    const gl = document.querySelector('canvas').getContext('webgl2');
    const canvas = gl.canvas;
    const happens = (type) => new Promise((resolve) => canvas.addEventListener(type, resolve, { once: true }));
    const extension = gl.getExtension('WEBGL_lose_context');
    const lost = happens('webglcontextlost');
    extension.loseContext();
    await lost;
    run(0.04);
    // The browser gives the graphics back only after it has told everyone.
    await new Promise((resolve) => setTimeout(resolve, 100));
    const restored = happens('webglcontextrestored');
    extension.restoreContext();
    await restored;
    return findMagenta().count;
  });
  assert.ok(count > 150, `${count} pixels of fish`);
});

test('the sea fits a screen that turns', async () => {
  await addFish();
  await page.setViewportSize({ width: 280, height: 400 });
  await page.waitForFunction(() => (run(0.04), document.querySelector('canvas').width === 280));
  assert.ok(await page.evaluate(() => (run(10), findMagenta().count > 150)));
});
