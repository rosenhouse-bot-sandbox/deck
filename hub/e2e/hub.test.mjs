import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';
import { catalog } from '../catalog.mjs';

const HUB = fileURLToPath(new URL('../site', import.meta.url));
// In title order, three to a row at 1280×800. Five rows are more than fit on screen.
const TITLES = ['🏎️ Racer', 'Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel', 'India', 'Juliet', 'Kilo', 'Lima', 'Mike'];
const folder = (title) => title.toLowerCase().replace(/[^a-z]/g, '');
const A = 0;
const START = 9;
const RIGHT = 15;
const DOWN = 13;
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 Version/18.6 Mobile/15E148 Safari/604.1';
// An iPad calls itself a Mac, and only its touch points give it away.
const IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.6 Safari/605.1.15';

// A site like the deployed one: the hub at the root and one folder per game.
function buildSite() {
  const root = mkdtempSync(join(tmpdir(), 'hub-site-'));
  cpSync(HUB, root, { recursive: true });
  for (const title of TITLES) {
    const dir = join(root, folder(title));
    mkdirSync(dir);
    writeFileSync(join(dir, 'game.json'), JSON.stringify({ title }));
    // Like a game, this page opts in to view transitions.
    writeFileSync(
      join(dir, 'index.html'),
      `<!doctype html><title>${title}</title><style>@view-transition { navigation: auto; }</style><a href="../">Hub</a>`,
    );
  }
  writeFileSync(join(root, 'games.json'), JSON.stringify(catalog(root)));
  return root;
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
let server;
let browser;
let origin;

before(async () => {
  const root = buildSite();
  server = createServer((req, res) => {
    let path = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (path.endsWith('/')) path += 'index.html';
    try {
      const body = readFileSync(path);
      res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, resolve));
  origin = `http://localhost:${server.address().port}/`;
  // CI also runs this file in WebKit, the engine of every iPad and iPhone browser.
  browser = await (process.env.E2E_BROWSER === 'webkit' ? webkit : chromium).launch();
});

after(async () => {
  await browser?.close();
  server?.close();
});

async function open({ held = [], reducedMotion = 'no-preference', viewport = { width: 1280, height: 800 }, userAgent, touchPoints, games, unplugged } = {}) {
  const page = await browser.newPage({ viewport, reducedMotion, userAgent });
  if (touchPoints) await page.addInitScript((n) => Object.defineProperty(navigator, 'maxTouchPoints', { get: () => n }), touchPoints);
  if (games) await page.route('**/games.json', (route) => route.fulfill({ json: TITLES.slice(1, games + 1).map((title) => ({ title, url: `${folder(title)}/`, cover: null })) }));
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  // The pad's state lives in localStorage, so that a button held on one page is still held on the next.
  await page.addInitScript((initial) => {
    const KEY = 'fakePad';
    const set = (buttons, axes = [0, 0]) => localStorage.setItem(KEY, JSON.stringify({ buttons, axes }));
    if (!localStorage.getItem(KEY)) set(initial);
    navigator.getGamepads = () => {
      if (window.unplugged) return [null, null, null, null];
      const { buttons, axes } = JSON.parse(localStorage.getItem(KEY));
      const button = (i) => ({ pressed: buttons.includes(i), value: +buttons.includes(i) });
      return [{ index: 0, connected: true, axes, buttons: Array.from({ length: 17 }, (_, i) => button(i)) }, null, null, null];
    };
    window.fakePad = set;
    // Each page records whether it arrived with a view transition.
    addEventListener('pagereveal', async (e) => {
      window.transitioned = (await e.viewTransition?.ready.then(() => true, () => false)) ?? false;
    });
  }, held);
  // Browsers hide a controller until one of its buttons is pressed.
  if (unplugged) await page.addInitScript(() => (window.unplugged = true));
  await page.goto(origin);
  await page.waitForSelector('#games a');
  return { page, errors };
}

const hold = (page, buttons, axes) => page.evaluate(([b, a]) => window.fakePad(b, a), [buttons, axes]);
// Waits for the hub to read the pad, however slowly the browser draws.
// The hub asked for this frame first, and a second frame could repeat a held direction.
// The hub may have left the page by then.
const read = (page) => page.evaluate(() => new Promise(requestAnimationFrame)).catch(() => {});
async function press(page, button, times = 1) {
  for (let i = 1; i < times; i++) await press(page, button);
  // The hub ignores a button that was already down when it first looked.
  await read(page);
  await hold(page, [button]);
  await read(page);
  // Leaving the page can interrupt the first try.
  await hold(page, []).catch(() => hold(page, []));
  await read(page);
}
const selected = (page) =>
  page.evaluate(() => {
    const focused = document.activeElement;
    return focused.matches('#games a') ? focused.querySelector('.title').textContent : focused.tagName;
  });

test('lists every game by title, with the first selected', async () => {
  const { page, errors } = await open();
  assert.deepEqual(await page.locator('#games .title').allTextContents(), TITLES);
  assert.equal(await selected(page), '🏎️ Racer');
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  assert.equal(scrollWidth, 1280);
  assert.deepEqual(errors, []);
  await page.close();
});

test('the d-pad moves across and down the grid', async () => {
  const { page } = await open();
  await press(page, RIGHT);
  assert.equal(await selected(page), 'Alpha');
  await press(page, DOWN);
  assert.equal(await selected(page), 'Delta');
  await page.close();
});

test('holding the stick keeps moving', async () => {
  const { page } = await open();
  await hold(page, [], [1, 0]);
  await page.waitForFunction(() => document.activeElement.textContent.includes('Bravo'), null, { timeout: 10_000 });
  await page.close();
});

test('A opens the selected game, and the hub remembers it on return', async () => {
  const { page, errors } = await open();
  await press(page, RIGHT);
  await press(page, A);
  await page.waitForURL(`${origin}alpha/`);
  await page.click('a');
  await page.waitForSelector('#games a');
  assert.equal(await selected(page), 'Alpha');
  assert.deepEqual(errors, []);
  await page.close();
});

test('an A held since the page opened does nothing until released', async () => {
  const { page } = await open({ held: [A] });
  await page.waitForTimeout(300);
  assert.equal(page.url(), origin);
  await hold(page, []);
  await page.waitForTimeout(150);
  await press(page, A);
  await page.waitForURL(`${origin}racer/`);
  await page.close();
});

test('arrow keys and Enter work too', async () => {
  const { page } = await open();
  await page.keyboard.press('ArrowDown');
  assert.equal(await selected(page), 'Charlie');
  await page.keyboard.press('Enter');
  await page.waitForURL(`${origin}charlie/`);
  await page.close();
});

test('an arrow key with a modifier or no card that way is left to the browser', async () => {
  const { page } = await open();
  const prevented = (key, modifiers = {}) =>
    page.evaluate(
      ([key, modifiers]) => {
        const event = new KeyboardEvent('keydown', { key, ...modifiers, bubbles: true, cancelable: true });
        document.activeElement.dispatchEvent(event);
        return event.defaultPrevented;
      },
      [key, modifiers],
    );
  assert.equal(await prevented('ArrowUp'), false);
  assert.equal(await selected(page), '🏎️ Racer');
  for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey']) {
    assert.equal(await prevented('ArrowRight', { [modifier]: true }), false, modifier);
    assert.equal(await selected(page), '🏎️ Racer');
  }
  assert.equal(await prevented('ArrowRight'), true);
  assert.equal(await selected(page), 'Alpha');
  await page.close();
});

test('opening a game is a view transition', async () => {
  const { page } = await open();
  await page.keyboard.press('Enter');
  await page.waitForURL(`${origin}racer/`);
  await page.waitForFunction(() => window.transitioned !== undefined);
  assert.equal(await page.evaluate(() => window.transitioned), true);
  await page.close();
});

test('returning to the hub is a view transition', async () => {
  const { page } = await open();
  await page.keyboard.press('Enter');
  await page.waitForURL(`${origin}racer/`);
  await page.click('a');
  await page.waitForFunction(() => window.transitioned !== undefined);
  assert.equal(await page.evaluate(() => window.transitioned), true);
  await page.close();
});

test('with reduced motion, the selected card does not grow and pages do not transition', async () => {
  const { page } = await open({ reducedMotion: 'reduce' });
  assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement).scale), 'none');
  await page.keyboard.press('Enter');
  await page.waitForURL(`${origin}racer/`);
  await page.waitForFunction(() => window.transitioned !== undefined);
  assert.equal(await page.evaluate(() => window.transitioned), false);
  await page.close();
});

test('Start opens a game too', async () => {
  const { page } = await open();
  await press(page, START);
  await page.waitForURL(`${origin}racer/`);
  await page.close();
});

test('the selected card and its glow stay in view while scrolling', async () => {
  const { page } = await open();
  const visible = () =>
    page.evaluate(() => {
      const outlineAndGlow = 20;
      const card = document.activeElement.getBoundingClientRect();
      const view = document.querySelector('main').getBoundingClientRect();
      return card.top - outlineAndGlow >= view.top && card.bottom + outlineAndGlow <= view.bottom;
    });
  assert.ok(await visible(), 'first row');
  await press(page, DOWN, 3);
  assert.equal(await selected(page), 'India');
  assert.ok(await visible(), 'fourth row');
  await press(page, DOWN);
  assert.equal(await selected(page), 'Lima');
  assert.ok(await visible(), 'last row');
  await page.close();
});

test('a game without a cover shows its first character', async () => {
  const { page } = await open();
  assert.equal(await page.locator('#games a', { hasText: 'Racer' }).locator('.cover').textContent(), '🏎');
  await page.close();
});

test('after a tap on the background, the d-pad moves from the last selected game', async () => {
  const { page } = await open();
  await press(page, RIGHT);
  await page.mouse.click(1200, 30);
  assert.equal(await selected(page), 'BODY');
  await press(page, DOWN);
  assert.equal(await selected(page), 'Delta');
  await page.close();
});

// Chrome may restore the hub from its back-forward cache, with the poll loop's old state.
test('an A held when the hub is restored from the back-forward cache does nothing', async () => {
  const { page } = await open();
  await page.waitForTimeout(150);
  await page.evaluate(() => {
    window.fakePad([0]);
    dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  await page.waitForTimeout(300);
  assert.equal(page.url(), origin);
  await page.close();
});

const layout = (page) =>
  page.evaluate(() => {
    const main = document.querySelector('main');
    // Measures the list items, as the selected link grows.
    const cards = [...document.querySelectorAll('#games li')].map((li) => li.getBoundingClientRect().toJSON());
    return { cards, main: main.getBoundingClientRect().toJSON(), sideways: main.scrollWidth - main.clientWidth, width: innerWidth };
  });

test('on a phone every card fits the screen, either way up', async () => {
  for (const viewport of [{ width: 390, height: 664 }, { width: 320, height: 568 }, { width: 750, height: 340 }, { width: 900, height: 320 }]) {
    for (const games of [2, 13]) {
      const { page } = await open({ viewport, userAgent: IPHONE, games });
      const { cards, main, sideways, width } = await layout(page);
      const where = `${games} games on ${viewport.width}x${viewport.height}`;
      assert.equal(sideways, 0, where);
      for (const card of cards) {
        assert.ok(card.left >= 0 && card.right <= width, `${where}: a card sticks out sideways`);
        assert.ok(card.height <= main.height, `${where}: a card is taller than the screen`);
        if (viewport.width < 600) assert.ok(card.width >= width - 48, `${where}: a card is only ${card.width} wide`);
      }
      await page.close();
    }
  }
});

test('two games sit large and centred on big screens', async () => {
  for (const viewport of [{ width: 1194, height: 834 }, { width: 1280, height: 800 }, { width: 1920, height: 1080 }]) {
    const { page } = await open({ viewport, games: 2 });
    const { cards: [first, second], main, width } = await layout(page);
    const where = `${viewport.width}x${viewport.height}`;
    assert.ok(first.width >= 440 && first.width <= 600, `${where}: cards are ${first.width} wide`);
    assert.equal(first.top, second.top, `${where}: not side by side`);
    assert.ok(Math.abs(first.left - (width - second.right)) <= 2, `${where}: not centred across`);
    assert.ok(Math.abs(first.top - main.top - (main.bottom - first.bottom)) <= 2, `${where}: not centred down`);
    await page.close();
  }
});

test('on an upright iPad two games stack, large', async () => {
  const { page } = await open({ viewport: { width: 834, height: 1194 }, userAgent: IPAD, touchPoints: 5, games: 2 });
  const { cards: [first, second] } = await layout(page);
  assert.equal(first.left, second.left);
  assert.ok(first.width >= 440);
  await page.close();
});

const ringed = (page) => page.evaluate(() => document.querySelector('#games a:focus-visible') !== null);

test('iPhones and iPads show no controller hints and no selection ring', async () => {
  for (const device of [{ userAgent: IPHONE }, { userAgent: IPAD, touchPoints: 5 }]) {
    const { page } = await open({ ...device, unplugged: true });
    assert.equal(await page.locator('footer').isVisible(), false);
    assert.equal(await ringed(page), false);
    // A keyboard or controller that is really used still gets a ring.
    await page.keyboard.press('ArrowRight');
    assert.equal(await ringed(page), true);
    await page.close();
  }
  for (const device of [{}, { userAgent: IPAD }]) {
    const { page } = await open(device);
    assert.equal(await page.locator('footer').isVisible(), true);
    assert.equal(await ringed(page), true);
    await page.close();
  }
});

test('says on screen that the games could not be loaded', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 664 } });
  await page.route('**/games.json', (route) => route.fulfill({ status: 500 }));
  await page.goto(origin);
  const message = page.getByText('Could not load the list of games.');
  await message.waitFor();
  // Measures the words, not the padded box around them.
  const words = await message.evaluate((p) => {
    const range = document.createRange();
    range.selectNodeContents(p);
    return range.getBoundingClientRect().toJSON();
  });
  const main = await page.locator('main').boundingBox();
  assert.ok(words.left >= 16 && words.bottom <= main.y + main.height, `the message is at ${words.left}, ${words.top}`);
  await page.close();
});

// The press that wakes a controller is not passed on, so it must show what the next one opens.
test('an iPad rings the selection as soon as a controller appears', async () => {
  const { page } = await open({ userAgent: IPAD, touchPoints: 5, unplugged: true });
  await page.waitForTimeout(150);
  assert.equal(await ringed(page), false);
  await page.evaluate(() => (window.unplugged = false));
  await page.waitForTimeout(150);
  assert.equal(await ringed(page), true);
  await page.close();
});

test('the controller hints do not show before the script has hidden them', async () => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(origin);
  assert.equal(await page.locator('footer').isVisible(), false);
  await page.close();
});

test('a game title sits on its card', async () => {
  const { page } = await open();
  const colour = await page.locator('#games a').last().evaluate((a) => getComputedStyle(a).backgroundColor);
  assert.equal(colour, 'rgb(28, 34, 48)');
});
