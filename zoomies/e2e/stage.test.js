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
    assert.ok(driving > 0.002, `${id} shows ${driving}`);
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

test('ramps and boost pads show', async () => {
  const { page, errors } = await openStage(browser, SMALL);
  for (const { id } of LEVELS) {
    const shares = await page.evaluate(
      ([level, aside]) => {
        const stage = setStage(level);
        const share = ([spot], name) => {
          stage.place(spot.s - 8, spot.offset - aside);
          return difference(stage.look(), stage.look(name));
        };
        const shares = { ramp: share(stage.race.ramps, 'ramp'), pad: share(stage.race.pads, 'pad') };
        stage.view.dispose();
        return shares;
      },
      [id, ASIDE],
    );
    assertAllShow({ [`ramp on ${id}`]: shares.ramp, [`pad on ${id}`]: shares.pad }, 0.001);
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
    assert.match(await mine.locator('.item').textContent(), new RegExp(`^${item} \\(X\\)$`, 'i'));
    icons.add(await mine.locator('.item .icon').evaluate((icon) => getComputedStyle(icon).maskImage));
  }
  assert.ok([...icons].every((icon) => icon.includes('svg')), 'every item has an icon');
  assert.equal(icons.size, items.length);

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
const clashes = (page, selectors) =>
  page.evaluate((selectors) => {
    const boxes = selectors.flatMap((selector) =>
      [...document.querySelectorAll(selector)].map((node) => ({ selector, ...node.getBoundingClientRect().toJSON() })).filter(({ width }) => width > 0),
    );
    const outside = boxes.filter((b) => b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight).map((b) => `${b.selector} leaves the screen`);
    const overlap = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    return outside.concat(boxes.flatMap((a, i) => boxes.slice(i + 1).filter((b) => overlap(a, b)).map((b) => `${a.selector} covers ${b.selector}`)));
  }, selectors);

const SCREENS = [
  { input: 'pad', width: 1280, height: 800 },
  { input: 'touch', width: 1180, height: 820 },
  { input: 'touch', width: 1133, height: 670 },
  { input: 'touch', width: 1024, height: 690 },
  { input: 'touch', width: 820, height: 1180 },
  { input: 'touch', width: 744, height: 1133 },
];

test('menus and the HUD fit every screen', async () => {
  const { page, errors } = await openStage(browser, SMALL);
  // This font is wider than those of a Steam Deck or an iPad.
  await page.addStyleTag({ content: "#ui { font-family: 'DejaVu Sans' !important }" });
  const problems = [];
  const check = async (what, selectors) => problems.push(...(await clashes(page, selectors)).map((clash) => `${what}: ${clash}`));
  for (const { input, width, height } of SCREENS) {
    const where = `on ${input} ${width}x${height}`;
    await page.setViewportSize({ width, height });
    await page.evaluate((input) => {
      document.body.dataset.input = input;
      game.showSelect(document.querySelector('#ui'), game.LEVELS, 0, 3);
    }, input);
    await check(`select ${where}`, ['.arrows', '.title', '.blurb', '.dots', '.laps', '.guide', '.controls', '.footer']);

    for (const players of [1, 2, 3, 4]) {
      await page.evaluate(
        ([players, touch]) => {
          const { race } = setStage('circuit', players);
          const ui = document.querySelector('#ui');
          window.race = race;
          const pads = new Map(race.racers.map((racer) => [racer.pad, {}]));
          const hud = game.createHud(ui, race, game.viewports(players));
          if (touch) game.showTouchControls(ui, game.createTouchPad());
          for (const racer of race.racers) racer.item = 'shield';
          hud.update(pads);
          hud.tell(race.racers.slice(0, players).map((racer) => ({ racer, text: 'You splatted yourself!' })));
        },
        [players, input === 'touch'],
      );
      await page.waitForTimeout(350);
      await check(`${players} players ${where}`, ['.place-badge', '.lap', '.speed', '.coins', '.item', '.map', '.toast-text']);
    }

    await page.evaluate(() => {
      for (const racer of race.racers) Object.assign(racer, { finished: true, finishTime: 123.4 });
      game.showResults(document.querySelector('#ui'), race);
    });
    await check(`results ${where}`, ['.title', '.place', '.footer']);

    await page.evaluate((touch) => game.showPause(document.querySelector('#ui'), 'P1', touch), input === 'touch');
    await check(`pause ${where}`, ['.title', '.footer']);
    const pause = await page.locator('.screen').boundingBox();
    assert.deepEqual([pause.width, pause.height], [width, height], `pause ${where}`);
  }
  assert.deepEqual(problems, []);
  assert.deepEqual(errors, []);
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
