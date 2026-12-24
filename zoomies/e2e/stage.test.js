import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { ITEMS } from '../src/items.js';
import { LEVELS } from '../src/levels.js';
import { openStage, startStage } from './stage.js';

let stopStage;
let browser;

before(async () => {
  stopStage = await startStage();
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
});

after(async () => {
  await browser?.close();
  await stopStage?.();
});

const SMALL = { width: 480, height: 300 };
const items = Object.keys(ITEMS);
// Far enough to the side that the racer hides nothing ahead.
const ASIDE = 3;
const hitters = items.filter((item) => ITEMS[item].hits);

// Shows how much of the picture `change(stage, racer)` alters, for each named change.
async function effectOf(page, level, changes) {
  const sources = Object.fromEntries(Object.entries(changes).map(([name, change]) => [name, change.toString()]));
  return page.evaluate(
    ([level, sources]) => {
      const stage = setStage(level);
      stage.place(240);
      const [racer] = stage.race.racers;
      const plain = structuredClone(stage.race.racers[0]);
      const result = {};
      for (const [name, source] of Object.entries(sources)) {
        const before = stage.look();
        const undo = new Function(`return (${source})`)()(stage, racer);
        result[name] = difference(before, stage.look());
        undo?.();
        Object.assign(racer, plain);
        // Lets particles die, and sizes settle.
        for (let i = 0; i < 240; i++) stage.view.update(stage.time, 1 / 60);
      }
      stage.view.dispose();
      return result;
    },
    [level, sources],
  );
}

function assertAllShow(shares, least) {
  for (const [name, share] of Object.entries(shares)) assert.ok(share > least, `${name} changes ${(share * 100).toFixed(2)}% of the picture`);
}

test('every state of a racer shows', async () => {
  const { page, errors } = await openStage(browser, SMALL);
  const settle = (state) => `(stage, racer) => { Object.assign(racer, ${JSON.stringify(state)}); for (let i = 0; i < 30; i++) stage.view.update(stage.time, 1 / 60); }`;
  const states = {
    boost: { boost: 2 },
    shield: { shield: 2 },
    giant: { giant: 2 },
    tiny: { tiny: 2 },
    spin: { spin: 1.1 },
    air: { air: 4, flying: true },
  };
  assertAllShow(await effectOf(page, 'circuit', Object.fromEntries(Object.entries(states).map(([name, state]) => [name, settle(state)]))), 0.003);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a racer close behind does not hide the one you steer', async () => {
  const { page, errors } = await openStage(browser, SMALL);
  for (const { id } of LEVELS) {
    const { mine, behind } = await page.evaluate((id) => {
      const stage = setStage(id);
      stage.place(240);
      const { track, racers: [, other] } = stage.race;
      const share = (name) => difference(stage.look(), stage.look(name));
      const mine = share('P1');
      const behind = [5, 7, 9, 11, 13].map((metres) => {
        const s = 240 - metres / track.spacing;
        const spot = game.pointAt(track, s);
        Object.assign(other, spot, { slide: spot.heading, s, index: Math.round(s) });
        return share('P2');
      });
      stage.view.dispose();
      return { mine, behind: Math.max(...behind) };
    }, id);
    assert.ok(mine > 0.01, `your own vehicle fills ${mine} of the picture on ${id}`);
    assert.ok(behind < 0.1, `the racer behind fills ${behind} of the picture on ${id}`);
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test('a shield surrounds the whole vehicle', async () => {
  const { page, errors } = await openStage(browser, SMALL);
  const uncovered = await page.evaluate(() =>
    game.LEVELS.flatMap(({ id, vehicle }) =>
      [0, 1, 2, 3, 4, 5].flatMap((hat) => {
        const { group, model, flame, shield } = game.createVehicle(vehicle, 0xff0000, hat);
        group.updateMatrixWorld(true);
        const { boundingSphere } = shield.geometry.computeBoundingSphere() ?? shield.geometry;
        const outside = [];
        model.traverse((part) => {
          const corners = part === flame ? null : part.geometry?.attributes.position;
          for (let i = 0; i < (corners?.count ?? 0); i++) {
            const corner = part.position.clone().fromBufferAttribute(corners, i);
            if (shield.worldToLocal(part.localToWorld(corner)).length() > boundingSphere.radius) outside.push(corner);
          }
        });
        return outside.length ? [`${id}, hat ${hat}: ${outside.length} corners`] : [];
      }),
    ),
  );
  assert.deepEqual(uncovered, []);
  assert.deepEqual(errors, []);
  await page.close();
});

test('everything on the road shows', async () => {
  const { page, errors } = await openStage(browser, SMALL);
  const ahead = (list, thing) => `({ race }, racer) => {
    const spot = game.pointAt(race.track, racer.s + 6, ${ASIDE});
    const kept = race.${list};
    race.${list} = [...kept.slice(1), { ...spot, s: racer.s + 6, offset: ${ASIDE}, ...${JSON.stringify(thing)} }];
    return () => (race.${list} = kept);
  }`;
  const things = {
    goo: ahead('goo', { ttl: 10 }),
    ball: ahead('balls', { ttl: 5 }),
    bees: ahead('bees', { ttl: 5 }),
    box: ahead('boxes', { respawn: -1 }),
    coin: ahead('coins', { respawn: -1, height: 0 }),
  };
  assertAllShow(await effectOf(page, 'circuit', things), 0.0004);
  for (const { id } of LEVELS) {
    const shares = await effectOf(page, id, { critter: ahead('critters', { away: 0, height: 0, sway: 0, phase: 0 }) });
    assertAllShow({ [`the critter on ${id}`]: shares.critter }, 0.0004);
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test('every event that has an effect shows it', async () => {
  const { page, errors } = await openStage(browser, SMALL);
  const events = [
    ...['pickup', 'pad', 'coin', 'jackpot', 'bump', 'land', 'knock', 'honk', 'finish'].map((type) => ({ type })),
    ...hitters.map((item) => ({ type: 'hit', item })),
    { type: 'block', item: 'goo' },
    ...['turbo', 'shield', 'spring', 'giant', 'splat', 'bees', 'zap'].map((item) => ({ type: 'use', item })),
  ];
  const show = (event) => `({ view, time }, racer) => {
    view.show([{ ...${JSON.stringify(event)}, racer, by: racer }]);
    for (let i = 0; i < 10; i++) view.update(time, 1 / 60);
  }`;
  const shares = await effectOf(page, 'circuit', Object.fromEntries(events.map((event) => [`${event.type} ${event.item ?? ''}`, show(event)])));
  assertAllShow(shares, 0.0005);
  assert.deepEqual(errors, []);
  await page.close();
});

test('vehicles throw up as much on every display, and hold still while paused', async () => {
  const { page, errors } = await openStage(browser, SMALL);
  for (const { id } of LEVELS) {
    const { driving, fastDisplay, paused } = await page.evaluate((level) => {
      const drive = (moving, framesPerStep = 1) => {
        const stage = setStage(level);
        stage.place(240);
        const [racer] = stage.race.racers;
        // The racer slides on the spot, so that only what it throws up can change the picture.
        Object.assign(racer, { speed: 40, slide: racer.heading + 0.5 });
        for (let i = 0; i < 60; i++) stage.view.update(stage.time, 1 / 60);
        const before = stage.look();
        for (let i = 0; i < 60 * framesPerStep; i++) {
          if (moving && i % framesPerStep === 0) stage.race.time += 1 / 60;
          stage.view.update(stage.time, 1 / 60 / framesPerStep);
        }
        const share = difference(before, stage.look());
        stage.view.dispose();
        return share;
      };
      return { driving: drive(true), fastDisplay: drive(true, 3), paused: drive(false) };
    }, id);
    assert.ok(driving > 0.0015, `${id} shows ${driving}`);
    assert.ok(fastDisplay > driving * 0.6, `${id} shows ${fastDisplay} on a fast display, and ${driving} on a slow one`);
    assert.ok(paused < 0.001, `${id} is still while paused`);
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test('vehicles leave marks behind them', async () => {
  const { page, errors } = await openStage(browser, SMALL);
  // Race cars leave marks only when they slide, which also makes smoke.
  for (const id of LEVELS.map((level) => level.id).filter((id) => id !== 'circuit')) {
    const share = await page.evaluate((level) => {
      const drive = (marking) => {
        const stage = setStage(level);
        const [racer] = stage.race.racers;
        // At no speed, a racer who is moved along throws up no particles.
        for (let s = 240; s < 250; s += 0.25) {
          const spot = game.pointAt(stage.race.track, s);
          Object.assign(racer, spot, { slide: spot.heading, s, index: Math.round(s), speed: 0 });
          if (marking) stage.race.time += 1 / 60;
          stage.view.update(stage.time, 1 / 60);
        }
        for (let i = 0; i < 60; i++) stage.view.update(stage.time, 1 / 60);
        const picture = stage.look();
        stage.view.dispose();
        return picture;
      };
      return difference(drive(false), drive(true));
    }, id);
    assert.ok(share > 0.003, `marks change ${share} of the picture on ${id}`);
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test('ramps, boost pads and arches show', async () => {
  const { page, errors } = await openStage(browser, SMALL);
  for (const { id } of LEVELS) {
    const shares = await page.evaluate(
      ([level, aside]) => {
        const stage = setStage(level);
        const { track, ramps: [ramp], pads: [pad] } = stage.race;
        const share = (name, s, offset) => {
          stage.place(s, offset);
          return difference(stage.look(), stage.look(name));
        };
        const shares = { ramp: share('ramp', ramp.s - 8, ramp.offset - aside), pad: share('pad', pad.s - 8, pad.offset - aside), arch: share('arch', track.n * 0.4 - 20, 0) };
        stage.view.dispose();
        return shares;
      },
      [id, ASIDE],
    );
    assertAllShow(Object.fromEntries(Object.entries(shares).map(([name, share]) => [`${name} on ${id}`, share])), 0.001);
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test('arches face the racers who drive towards them', async () => {
  const { page, errors } = await openStage(browser, SMALL);
  for (const { id } of LEVELS) {
    const facings = await page.evaluate((id) => {
      const { race, scene, view } = setStage(id);
      const [arch] = scene.getObjectsByProperty('name', 'arch');
      const facings = Array.from({ length: arch.count }, (_, i) => {
        const [, , , , , , , , faceX, , faceZ, , x, , z] = arch.instanceMatrix.array.slice(i * 16);
        const { heading } = game.pointAt(race.track, game.locate(race.track, x, z).s);
        return Math.sin(heading) * faceX + Math.cos(heading) * faceZ;
      });
      view.dispose();
      return facings;
    }, id);
    assert.equal(facings.length, 2);
    for (const facing of facings) assert.ok(facing < -0.99, `${id}: ${facing}`);
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test('each level has the scenery of its theme, clear of the landmark in the middle', async () => {
  const { page, errors } = await openStage(browser, SMALL);
  for (const { id } of LEVELS) {
    const { sparse, inTheMiddle } = await page.evaluate((id) => {
      const { scene, view } = setStage(id);
      const { scenery, details, middle = 0 } = game.THEMES[id];
      const sparse = [];
      const inTheMiddle = [];
      for (const [name, count] of Object.entries({ ...scenery, ...details })) {
        const [mesh] = scene.getObjectsByProperty('name', name);
        if (mesh?.count !== count) sparse.push(`${name}: ${mesh?.count}`);
        if (!mesh) continue;
        const { array } = mesh.instanceMatrix;
        for (let i = 0; i < array.length; i += 16) if (Math.hypot(array[i + 12], array[i + 14]) < middle) inTheMiddle.push(name);
      }
      view.dispose();
      return { sparse, inTheMiddle };
    }, id);
    assert.deepEqual(sparse, [], id);
    assert.deepEqual(inTheMiddle, [], id);
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test('no level is too heavy to draw', async () => {
  const { page, errors } = await openStage(browser, SMALL);
  const triangles = await page.evaluate(() =>
    Object.fromEntries(
      game.LEVELS.map(({ id }) => {
        const { scene, view } = setStage(id);
        let corners = 0;
        scene.traverse(({ isMesh, geometry, count = 1 }) => (corners += isMesh ? (geometry.index ?? geometry.attributes.position).count * count : 0));
        view.dispose();
        return [id, corners / 3];
      }),
    ),
  );
  for (const [id, count] of Object.entries(triangles)) assert.ok(count < 330_000, `${id} has ${count} triangles`);
  assert.deepEqual(errors, []);
  await page.close();
});

test('the road has the colours of its theme', async () => {
  const { page, errors } = await openStage(browser, SMALL);
  for (const { id } of LEVELS) {
    const missing = await page.evaluate((id) => {
      const { scene, view } = setStage(id);
      const [road] = scene.getObjectsByProperty('name', 'road');
      const { array } = road.geometry.attributes.color;
      const shown = new Set();
      const color = scene.background.clone();
      for (let i = 0; i < array.length; i += 3) shown.add(color.fromArray(array, i).getHex());
      view.dispose();
      const { base, worn, bars, stripes } = game.THEMES[id].road;
      return (stripes ?? [base, worn, bars ?? base]).filter((hex) => !shown.has(hex));
    }, id);
    assert.deepEqual(missing, [], id);
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test('the night has a moon and stars, and is darker than the day', async () => {
  const { page, errors } = await openStage(browser, SMALL);
  const { moon, stars, light } = await page.evaluate(() => {
    const night = setStage('spooky');
    night.place(night.race.track.n * 0.72);
    const all = night.look();
    const day = setStage('circuit');
    const light = [night, day].map(({ scene }) => scene.children.filter((child) => child.isLight).reduce((sum, { intensity }) => sum + intensity, 0));
    return { moon: difference(all, night.look('moon')), stars: difference(all, night.look('stars')), light };
  });
  assertAllShow({ moon, stars }, 0.002);
  assert.ok(light[0] < light[1] * 0.8);
  assert.deepEqual(errors, []);
  await page.close();
});

test('water, light under water and plants in it move', async () => {
  const { page, errors } = await openStage(browser, SMALL);
  const moved = await page.evaluate(() => {
    const change = (level, name) => {
      const stage = setStage(level);
      stage.place(240);
      const before = stage.look(null, name);
      stage.time += 1.5;
      const share = difference(before, stage.look(null, name));
      stage.view.dispose();
      return share;
    };
    return { waves: change('lagoon', 'ground'), caustics: change('reef', 'ground'), kelp: change('reef', 'kelp'), seagrass: change('reef', 'seagrass') };
  });
  assertAllShow(moved, 0.0005);
  assert.deepEqual(errors, []);
  await page.close();
});

test('propellers turn during a race, and stop when it pauses', async () => {
  const { page, errors } = await openStage(browser, SMALL);
  for (const id of ['reef', 'rainbow']) {
    const { racing, paused } = await page.evaluate((id) => {
      const stage = setStage(id);
      stage.place(240);
      const changeOver = (seconds) => {
        const before = stage.look(null, 'propeller');
        stage.race.time += seconds;
        return difference(before, stage.look(null, 'propeller'));
      };
      const shares = { racing: changeOver(0.08), paused: changeOver(0) };
      stage.view.dispose();
      return shares;
    }, id);
    assert.ok(racing > 0.0005, `the propeller on ${id} changes ${racing} of the picture`);
    assert.equal(paused, 0);
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test('a race leaves nothing on the graphics card', async () => {
  const { page, errors } = await openStage(browser, SMALL);
  const counts = await page.evaluate(() => {
    const race = () => {
      const stage = setStage('circuit', 2);
      stage.look();
      stage.view.dispose();
      return { ...renderer.info.memory };
    };
    race();
    return [race(), race()];
  });
  assert.deepEqual(counts[0], counts[1]);
  assert.deepEqual(errors, []);
  await page.close();
});

const MESSAGE = 'You bonked P2!';

test('the HUD shows items, coins, messages, paint and a map to each player', async () => {
  const { page, errors } = await openStage(browser, { width: 1280, height: 800 });
  await page.evaluate((text) => {
    const { race } = setStage('circuit', 2);
    const pads = new Map([[0, {}], [1, {}]]);
    const hud = game.createHud(document.querySelector('#ui'), race, game.viewports(2));
    window.setRacer = (state) => {
      Object.assign(race.racers[0], state);
      hud.update(pads);
    };
    window.goBackwards = () => {
      const { x, z } = race.track.tan[race.racers[0].index];
      setRacer({ speed: 10, slide: Math.atan2(x, z) + Math.PI });
    };
    setRacer({ coins: 7, item: null });
    hud.tell([{ racer: race.racers[0], text }]);
  }, MESSAGE);
  const [mine, theirs] = ['P1', 'P2'].map((name) => page.locator(`.hud[data-player=${name}]`));

  assert.equal(await mine.locator('.coins').textContent(), '7/10');
  assert.equal(await theirs.locator('.coins').textContent(), '0/10');
  assert.equal(await mine.locator('.toast').textContent(), MESSAGE);
  assert.equal(await theirs.locator('.toast').textContent(), '');
  assert.equal(await mine.locator('.map circle').count(), 6);
  const dot = () => mine.locator('.map-me').getAttribute('transform');
  const before = await dot();
  await page.evaluate(() => setRacer({ x: 0, z: 0 }));
  assert.notEqual(await dot(), before);

  assert.ok(!(await mine.locator('.item').isVisible()), 'no item yet');
  const icons = new Set();
  for (const item of items) {
    await page.evaluate((item) => setRacer({ item }), item);
    assert.match(await mine.locator('.item-name').textContent(), new RegExp(`^${item}$`, 'i'));
    assert.equal(await mine.locator('.item kbd').textContent(), 'X');
    icons.add(await mine.locator('.item .icon').evaluate((icon) => getComputedStyle(icon).maskImage));
  }
  assert.ok([...icons].every((icon) => icon.includes('svg')), 'every item has an icon');
  assert.equal(icons.size, items.length);
  assert.equal(await mine.locator('.item kbd').evaluate((kbd) => getComputedStyle(kbd).color), 'rgb(255, 255, 255)');
  await page.evaluate(() => goBackwards());
  assert.equal(await mine.locator('.notice').textContent(), 'Turn around! Y');
  assert.equal(await theirs.locator('.notice').textContent(), '');

  const opacity = (selector) => mine.locator(selector).evaluate((node) => Number(getComputedStyle(node).opacity));
  assert.equal(await opacity('.paint'), 0);
  assert.equal(await opacity('.speed-lines'), 0);
  await page.evaluate(() => setRacer({ splat: 2, boost: 2 }));
  assert.equal(await opacity('.paint'), 1);
  await page.waitForTimeout(500);
  assert.ok((await opacity('.speed-lines')) > 0.5);
  assert.equal(await theirs.locator('.paint').evaluate((node) => getComputedStyle(node).opacity), '0');
  await page.evaluate(() => setRacer({ splat: 0, boost: 0 }));
  await page.waitForTimeout(1500);
  assert.equal(await opacity('.paint'), 0);
  await page.waitForTimeout(500);
  assert.equal(await opacity('.toast-text'), 0, 'the message goes away');
  assert.deepEqual(errors, []);
  await page.close();
});

// Lists the pairs of visible elements that overlap, and the elements that leave the screen.
const clashes = (page, selectors, unsafe) =>
  page.evaluate(([selectors, { top = 0, right = 0, bottom = 0, left = 0 }]) => {
    const boxes = selectors.flatMap((selector) =>
      [...document.querySelectorAll(selector)].map((node) => ({ selector, ...node.getBoundingClientRect().toJSON() })).filter(({ width }) => width > 0),
    );
    const outside = boxes.filter((b) => b.left < left || b.top < top || b.right > innerWidth - right || b.bottom > innerHeight - bottom).map((b) => `${b.selector} leaves the screen`);
    const overlap = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    return outside.concat(boxes.flatMap((a, i) => boxes.slice(i + 1).filter((b) => overlap(a, b)).map((b) => `${a.selector} covers ${b.selector}`)));
  }, [selectors, unsafe]);

// Lists the names and buttons that leave the tile of their track.
const spills = (page) =>
  page.evaluate(() => {
    const textOf = (node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return range;
    };
    return [...document.querySelectorAll('.track-name'), ...document.querySelectorAll('.track .primary')].flatMap((node) => {
      const tile = node.closest('.track').getBoundingClientRect();
      const inside = [node, textOf(node)].every((part) => {
        const { left, top, right, bottom } = part.getBoundingClientRect();
        return left >= tile.left && top >= tile.top && right <= tile.right && bottom <= tile.bottom;
      });
      return inside ? [] : [`${node.textContent} leaves its tile`];
    });
  });

const PAD_SCREEN = { width: 1280, height: 800 };
const TOUCH_SCREENS = [
  { width: 1180, height: 820 },
  { width: 1024, height: 690 },
  { width: 834, height: 1194 },
  { width: 744, height: 1133 },
  { width: 320, height: 1000 },
  { width: 667, height: 331 },
  { width: 568, height: 320 },
  { width: 375, height: 553 },
  // These iPhones cover some of the screen themselves.
  { width: 852, height: 393, unsafe: { left: 59, right: 59, bottom: 21 } },
  { width: 393, height: 852, unsafe: { top: 59, bottom: 34 } },
];

// Lists what does not fit on `screens`, in the menus and the HUD of `mode`.
async function layoutProblems(mode, screens, visit) {
  const { page, errors } = await openStage(browser, SMALL);
  // This font is wider than those of a Steam Deck, an iPad or an iPhone.
  await page.addStyleTag({ content: "#ui { font-family: 'DejaVu Sans' !important }" });
  await page.evaluate((mode) => {
    document.body.dataset.input = mode;
    window.ui = document.querySelector('#ui');
    window.showHud = (race, players) => {
      const hud = game.createHud(ui, race, game.viewports(players));
      for (const racer of race.racers) racer.item = 'shield';
      hud.update(new Map(race.racers.map((racer) => [racer.pad, {}])));
      hud.tell(race.racers.slice(0, players).map((racer) => ({ racer, text: 'You splatted yourself!' })));
    };
    window.finish = (race) => {
      for (const racer of race.racers) Object.assign(racer, { finished: true, finishTime: 123.4 });
    };
  }, mode);
  const problems = [];
  const phone = await page.context().newCDPSession(page);
  for (const { unsafe = {}, ...screen } of screens) {
    await page.setViewportSize(screen);
    await phone.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, right: 0, bottom: 0, left: 0, ...unsafe } });
    const check = async (what, selectors) =>
      problems.push(...[...(await clashes(page, selectors, unsafe)), ...(await spills(page))].map((problem) => `${what} on ${screen.width}x${screen.height}: ${problem}`));
    await visit(page, check);
    const { width, height } = await page.locator('.screen').boundingBox();
    assert.deepEqual({ width, height }, screen, 'the menu covers the screen');
  }
  assert.deepEqual(errors, []);
  await page.close();
  return problems;
}

test('the menus and the HUD fit the screen of a Steam Deck', async () => {
  const problems = await layoutProblems('pad', [PAD_SCREEN], async (page, check) => {
    for (const joined of [true, false]) {
      await page.evaluate((joined) => game.showJoin(ui, [1, 2, 3, 4].map((color) => ({ joined, color })), { hub: true, touchScreen: true }), joined);
      await check('join', ['.title', '.slot', '.footer > *']);
    }
    await page.evaluate(() => game.showSelect(ui, game.LEVELS, 0, 3));
    await check('select', ['.track', '.blurb', '.laps', '.guide', '.controls', '.footer']);
    for (const players of [1, 2, 3, 4]) {
      await page.evaluate((players) => showHud(setStage('circuit', players).race, players), players);
      await page.waitForTimeout(350);
      await check(`${players} players`, ['.place-badge', '.lap', '.speed', '.coins', '.item', '.map', '.toast-text']);
    }
    await page.evaluate(() => {
      const { race } = setStage('circuit');
      finish(race);
      game.showResults(ui, race);
    });
    await check('results', ['.title', '.place', '.footer']);
    await page.evaluate(() => game.showPause(ui, 'P1'));
    await check('pause', ['.title', '.footer']);
  });
  assert.deepEqual(problems, []);
});

test('the menus and the HUD fit iPads and iPhones, either way up', async () => {
  const problems = await layoutProblems('touch', TOUCH_SCREENS, async (page, check) => {
    await page.evaluate(() => {
      window.race ??= setStage('circuit').race;
      showHud(race, 1);
      game.showTouchControls(ui, game.createTouchPad(), () => {})('shield');
    });
    await page.waitForTimeout(350);
    await check('race', ['.place-badge', '.lap', '.speed', '.coins', '.map', '.toast-text', '.use', '.pause-button', '.drag-hint']);
    for (const [i, name] of LEVELS.map(({ name }) => name).entries()) {
      await page.evaluate((i) => game.showHome(ui, game.LEVELS, i, 3, { onHub() {} }), i);
      await check(`home with ${name}`, ['.title', '.laps', '.hub', 'button.track']);
      await check(`${name} at home`, ['.suggested .track-name', '.suggested .primary']);
      await page.evaluate((i) => {
        finish(race);
        game.showTouchResults(ui, race, game.LEVELS[i], {});
      }, i);
      await check('results', ['.title', '.place', '.choices button']);
      await check(`${name} on the results`, ['.suggested .track-name', '.suggested .primary']);
    }
    await page.evaluate(() => game.showTouchPause(ui, {}));
    await check('pause', ['.title', '.choices button']);
  });
  assert.deepEqual(problems, []);
});

test('only what to press next is green', async () => {
  const { page, errors } = await openStage(browser, PAD_SCREEN);
  const greens = await page.evaluate(() => {
    const ui = document.querySelector('#ui');
    const { race } = setStage('circuit');
    const isGreen = (node) => {
      const [r, g, b, a = 1] = getComputedStyle(node).backgroundColor.match(/[\d.]+/g).map(Number);
      return a > 0 && g > r * 1.5 && g > b * 1.5;
    };
    const slots = [{ joined: true, color: 0 }, { joined: false, color: 0 }];
    const screens = {
      join: () => game.showJoin(ui, slots, { hub: true, touchScreen: true }),
      select: () => game.showSelect(ui, game.LEVELS, 0, 3),
      pause: () => game.showPause(ui, 'P1'),
      results: () => game.showResults(ui, race),
      home: () => game.showHome(ui, game.LEVELS, 0, 3, {}),
      touchPause: () => game.showTouchPause(ui, {}),
      touchResults: () => game.showTouchResults(ui, race, game.LEVELS[1], {}),
    };
    return Object.fromEntries(
      Object.entries(screens).map(([name, show]) => {
        show();
        return [name, [...ui.querySelectorAll('button, .footer > *, .primary')].filter(isGreen).map((node) => node.textContent)];
      }),
    );
  });
  assert.deepEqual(greens, {
    join: ['☰ Pick a race'],
    select: ['A Race!'],
    pause: ['A Keep racing'],
    results: ['A Next race'],
    home: ['RACE!'],
    touchPause: ['Keep racing'],
    touchResults: ['NEXT'],
  });
  assert.deepEqual(errors, []);
  await page.close();
});

test('controller buttons wear the colours of an Xbox pad', async () => {
  const { page, errors } = await openStage(browser, PAD_SCREEN);
  const colours = await page.evaluate(() => {
    const ui = document.querySelector('#ui');
    const seen = {};
    for (const show of [() => game.showJoin(ui, [{ joined: true, color: 0 }, { joined: false, color: 0 }], { hub: true }), () => game.showSelect(ui, game.LEVELS, 0, 3)]) {
      show();
      for (const kbd of ui.querySelectorAll('kbd')) seen[kbd.dataset.key] = getComputedStyle(kbd).backgroundColor;
    }
    return seen;
  });
  assert.equal(colours.A, 'rgb(63, 179, 79)');
  assert.equal(colours.B, 'rgb(217, 67, 78)');
  assert.equal(colours.X, 'rgb(47, 127, 217)');
  assert.equal(colours.Y, 'rgb(201, 148, 18)');
  assert.deepEqual(errors, []);
  await page.close();
});

test('each footer choice can be clicked', async () => {
  const { page, errors } = await openStage(browser, PAD_SCREEN);
  await page.evaluate(() => {
    const ui = document.querySelector('#ui');
    window.chosen = [];
    const choose = (name) => () => chosen.push(name);
    const { race } = setStage('circuit');
    window.screens = {
      join: () => game.showJoin(ui, [{ joined: true, color: 0 }], { hub: true, onStart: choose('start'), onHub: choose('hub') }),
      select: () => game.showSelect(ui, game.LEVELS, 0, 3, { onRace: choose('race'), onBack: choose('back') }),
      pause: () => game.showPause(ui, 'P1', { onResume: choose('resume'), onQuit: choose('quit') }),
      results: () => game.showResults(ui, race, { onNext: choose('next') }),
    };
  });
  for (const name of ['join', 'select', 'pause', 'results']) {
    await page.evaluate((name) => screens[name](), name);
    for (const button of await page.locator('.footer button').all()) await button.click();
  }
  assert.deepEqual(await page.evaluate(() => chosen), ['start', 'hub', 'race', 'back', 'resume', 'quit', 'next']);
  assert.deepEqual(errors, []);
  await page.close();
});

test('results stay readable on a phone', async () => {
  const { page } = await openStage(browser, { width: 375, height: 553 });
  const size = await page.evaluate(() => {
    const ui = document.querySelector('#ui');
    game.showResults(ui, setStage('circuit').race, {});
    return parseFloat(getComputedStyle(ui.querySelector('.places')).fontSize);
  });
  assert.ok(size >= 14, `the results are in ${size}px`);
  await page.close();
});

test('each player gets an award on the results', async () => {
  const { page, errors } = await openStage(browser, { width: 1280, height: 800 });
  await page.evaluate(() => {
    const { race } = setStage('circuit', 2);
    race.racers[0].stats.coins = 9;
    race.racers[1].stats.honks = 20;
    game.showResults(document.querySelector('#ui'), race);
  });
  const award = (name) => page.locator('.place', { hasText: name }).locator('.award');
  assert.equal(await award('P1').textContent(), 'Coin collector');
  assert.equal(await award('P2').textContent(), 'Loudest horn');
  assert.equal(await page.locator('.award').count(), 2);
  assert.deepEqual(errors, []);
  await page.close();
});
