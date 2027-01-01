import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { after, before, beforeEach, afterEach, test } from 'node:test';
import { chromium, webkit } from 'playwright';
import { zip } from '../test/zip.mjs';
import { fakeGame } from './fake-game.mjs';

const BROWSER = process.env.E2E_BROWSER === 'webkit' ? webkit : chromium;
const A = 0;
const B = 1;
const Y = 3;
const MENU = 9;
const RIGHT = 15;
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 Version/18.6 Mobile/15E148 Safari/604.1';
// An iPad calls itself a Mac, and only its touch points give it away.
const IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.6 Safari/605.1.15';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.json': 'application/json' };
const GAME_ZIP = zip({ 'game/ON.EXE': fakeGame(), 'game/NEP000.DAT': '\x01', 'game/NEP001.DAT': '1', 'game/NEP002.DAT': '2' }, { deflate: true });

let server;
let browser;
let context;
let page;
let hub;
let errors;

// Like Pages: the hub at the root and the game under /neptune/.
before(async () => {
  server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://x');
    if (pathname === '/') return response.writeHead(200, { 'content-type': 'text/html' }).end('<title>Hub</title><style>@view-transition { navigation: auto; }</style>');
    const path = pathname.replace(/^\/neptune\//, '').replace(/^$/, 'index.html');
    try {
      const body = await readFile(new URL(`../dist/${path}`, import.meta.url));
      response.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, resolve));
  hub = `http://localhost:${server.address().port}/`;
  browser = await BROWSER.launch({ args: BROWSER === chromium ? ['--autoplay-policy=no-user-gesture-required'] : [] });
});

after(async () => {
  await browser?.close();
  server?.close();
});

beforeEach(() => visit());

// Replaces the page with one on another device.
async function visitAs(options, touchPoints) {
  await context.close();
  await visit(options, touchPoints);
}

async function visit(options, touchPoints) {
  // A worker would serve the files that a test takes away.
  context = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true, serviceWorkers: 'block', ...options });
  page = await context.newPage();
  if (touchPoints) await page.addInitScript((n) => Object.defineProperty(navigator, 'maxTouchPoints', { get: () => n }), touchPoints);
  page.setDefaultTimeout(10_000);
  errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const pads = [];
    navigator.getGamepads = () => pads;
    window.fakePad = (buttons, axes = [0, 0]) => {
      pads[0] = { index: 0, connected: true, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: buttons.includes(i) })) };
    };
    window.fakePad([]);
    // Records the loudest sample sent to the speakers.
    window.loudest = 0;
    const copy = AudioBuffer.prototype.copyToChannel;
    AudioBuffer.prototype.copyToChannel = function (samples, ...rest) {
      for (const sample of samples) window.loudest = Math.max(window.loudest, Math.abs(sample));
      return copy.call(this, samples, ...rest);
    };
    const count = (prototype, method, name) => {
      const original = prototype[method];
      window[name] = 0;
      prototype[method] = function (...args) {
        window[name]++;
        return original.apply(this, args);
      };
    };
    count(AudioBufferSourceNode.prototype, 'start', 'sounds');
    count(AudioContext.prototype, 'resume', 'resumes');
    window.contexts = 0;
    window.AudioContext = class extends AudioContext {
      constructor() {
        super();
        window.contexts++;
      }
    };
    // Records what the page asks of the engine.
    window.asked = [];
    window.workers = [];
    window.Worker = class extends Worker {
      constructor(...args) {
        super(...args);
        window.workers.push(this);
      }
      postMessage(message, ...rest) {
        window.asked.push(message.name === 'wc-add-key' ? [message.props.key, message.props.pressed] : [message.name]);
        super.postMessage(message, ...rest);
      }
    };
  });
  await open();
}

afterEach(async () => {
  await context.close();
  assert.deepEqual(errors, []);
});

// Waits for two frames after the menu shows, so that the page has seen the gamepad at rest.
async function open() {
  await page.goto(`${hub}neptune/`);
  await page.getByRole('heading', { name: 'Operation Neptune' }).waitFor();
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}
const button = (name) => page.getByRole('button', { name, exact: true });
const hold = async (buttons, ms = 120) => {
  await page.evaluate((b) => window.fakePad(b), buttons);
  await page.waitForTimeout(ms);
};
const press = async (index) => {
  await hold([index]);
  await hold([]);
};
const choose = (buffer) => page.locator('input[type=file]').setInputFiles({ name: 'game.zip', mimeType: 'application/zip', buffer: Buffer.from(buffer) });

const color = () => page.evaluate(() => {
  const canvas = document.querySelector('canvas');
  return canvas.getContext('2d').getImageData(10, 10, 1, 1).data.slice(0, 3).join();
});
const painted = () => page.waitForFunction(() => {
  const canvas = document.querySelector('canvas');
  return canvas.width >= 320 && canvas.getContext('2d').getImageData(10, 10, 1, 1).data[2] > 100;
});
const repainted = async (was) => {
  for (let i = 0; i < 100; i++) {
    const now = await color();
    if (now !== was) return now;
    await page.waitForTimeout(50);
  }
  assert.fail(`the screen stayed ${was}`);
};
const saved = () => page.evaluate(() => new Promise((resolve) => {
  const open = indexedDB.open('neptune');
  open.onsuccess = () => {
    const get = open.result.transaction('files').objectStore('files').get('save');
    get.onsuccess = () => resolve(get.result ? [...get.result] : null);
  };
}));

async function start() {
  await choose(GAME_ZIP);
  await button('Play').click();
  await painted();
}

test('takes the game file once, then plays it and keeps progress', async () => {
  await button('Choose zip file').waitFor();
  await start();
  assert.equal(await saved(), null);
  const fresh = await color();

  await press(A);
  const fired = await repainted(fresh);
  await page.waitForFunction(() => window.loudest > 0.01 && window.sounds > 0);
  for (let i = 0; i < 80 && !(await saved()); i++) await page.waitForTimeout(100);
  assert.deepEqual(await saved(), [32]);

  await page.reload();
  await button('Play').click();
  await painted();
  assert.equal(await color(), fired);
});

test('saves and returns to the hub when the game quits', async () => {
  await start();
  await press(A);
  await press(B);
  await page.waitForURL(hub);
  await page.goto(`${hub}neptune/`);
  assert.deepEqual(await saved(), [32]);
});

test('runs at full speed on few messages, because Safari does not free the memory of each one', async () => {
  await start();
  const { messages, samples } = await page.evaluate(() => new Promise((resolve) => {
    const sent = window.asked.length;
    let received = 0;
    let samples = 0;
    window.workers[0].addEventListener('message', ({ data }) => {
      received++;
      samples += data.props?.samples?.length ?? 0;
    });
    setTimeout(() => resolve({ messages: window.asked.length - sent + received, samples }), 1000);
  }));
  assert.ok(messages < 500, `${messages} messages in a second`);
  assert.ok(samples > 30_000, `only ${samples} sound samples in a second`);
});

test('says what is wrong with a file that is not the game', async () => {
  await choose(zip({ 'NEPTUNE.EXE': 'windows' }));
  await page.getByRole('heading', { name: 'That is not the DOS game' }).waitFor();
  await page.getByText('The zip has no ON.EXE file. Use the DOS version.').waitFor();
  await button('Choose another file').waitFor();
});

test('starts with a gamepad and leaves for the hub with B', async () => {
  await press(B);
  await page.waitForURL(hub);
  await open();
  await choose(GAME_ZIP);
  await button('Play').waitFor();
  await press(A);
  await painted();
});

test('asks before leaving a running game', async () => {
  await start();
  await button('‹ Games').click();
  await button('Keep playing').click();
  await hold([MENU], 1300);
  await hold([]);
  await page.getByRole('dialog').waitFor();
  await press(RIGHT);
  await press(A);
  await page.waitForURL(hub);
});

test('types with an on-screen keyboard, by touch or gamepad', async () => {
  await start();
  const fresh = await color();
  await press(Y);
  await button('A').click();
  const typed = await repainted(fresh);
  await press(RIGHT);
  await press(A);
  await repainted(typed);
  const shown = await color();
  await press(B);
  await button('A').waitFor({ state: 'hidden' });
  // The B that closed the keyboard must not reach the game, where it would quit.
  await page.waitForTimeout(1500);
  assert.equal(page.url(), `${hub}neptune/`);
  assert.equal(await color(), shown);
});

test('shows touch controls after a touch, and hides them for a gamepad', async () => {
  await start();
  const atBoot = await color();
  await press(RIGHT);
  const fresh = await repainted(atBoot);
  await button('Fire').waitFor({ state: 'hidden' });
  await page.locator('canvas').tap();
  await button('Fire').tap();
  const fired = await repainted(fresh);
  // At iPad size the bottom corners of the keyboard are where the arrows and Fire were.
  await page.setViewportSize({ width: 1180, height: 820 });
  await button('Keys').tap();
  await button('Z').tap({ timeout: 3000 });
  await repainted(fired);
  await button('Fire').waitFor({ state: 'hidden' });
  await button('Close').tap();
  await button('Fire').waitFor();
  await press(RIGHT);
  await button('Fire').waitFor({ state: 'hidden' });
});

// The keys the page holds down, as far as the engine knows.
const heldKeys = () => page.evaluate(() => {
  const state = new Map(window.asked.filter(([, down]) => down !== undefined));
  return [...state].filter(([, down]) => down).map(([key]) => key);
});
const asked = (name) => page.evaluate((n) => window.asked.some(([m]) => m === n), name);
const centre = async (locator) => {
  const box = await locator.boundingBox();
  return [box.x + box.width / 2, box.y + box.height / 2];
};

test('passes on a physical keyboard, and lets go of its keys', async () => {
  await start();
  const fresh = await color();
  await page.keyboard.press('a');
  await repainted(fresh);
  assert.deepEqual(await heldKeys(), []);

  await page.keyboard.down('ArrowLeft');
  assert.deepEqual(await heldKeys(), [263]);
  await page.evaluate(() => dispatchEvent(new Event('blur')));
  assert.deepEqual(await heldKeys(), []);
  await page.keyboard.up('ArrowLeft');

  await page.keyboard.down('ArrowRight');
  await button('‹ Games').click();
  await page.keyboard.up('ArrowRight');
  assert.deepEqual(await heldKeys(), []);
});

test('moves a sliding thumb from arrow to arrow, and lets go off the arrows', async () => {
  await start();
  await page.locator('canvas').tap();
  await page.mouse.move(...await centre(button('Left')));
  await page.mouse.down();
  assert.deepEqual(await heldKeys(), [263]);
  await page.mouse.move(...await centre(button('Right')));
  assert.deepEqual(await heldKeys(), [262]);
  await page.mouse.move(...await centre(page.locator('canvas')));
  assert.deepEqual(await heldKeys(), []);
  await page.mouse.move(...await centre(button('Up')));
  assert.deepEqual(await heldKeys(), [265]);
  await page.mouse.up();
  assert.deepEqual(await heldKeys(), []);
});

test('has a space bar, and takes the left stick on the keyboard', async () => {
  await start();
  const fresh = await color();
  await press(Y);
  await button('Space').click();
  await repainted(fresh);
  await page.evaluate(() => window.fakePad([], [0, -1]));
  await page.waitForTimeout(120);
  await page.evaluate(() => window.fakePad([]));
  assert.notEqual(await page.evaluate(() => document.activeElement.textContent), 'Space');
});

test('goes back to the menu when the game cannot start', async () => {
  await page.route('**/emu/emulators.js', (route) => route.abort());
  await open();
  await choose(GAME_ZIP);
  await button('Play').click();
  await page.getByText('The game could not start.').waitFor();
  await button('Play').waitFor();
});

test('starts one game however often Play is pressed', async () => {
  await choose(GAME_ZIP);
  await button('Play').waitFor();
  await page.evaluate(() => {
    document.querySelector('#primary').click();
    document.querySelector('#primary').click();
  });
  await painted();
  assert.equal(await page.evaluate(() => window.contexts), 1);
});

test('stays and says so when progress cannot be saved', async () => {
  await page.addInitScript(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      if (key === 'save') throw new DOMException('full', 'QuotaExceededError');
      return put.call(this, value, key);
    };
  });
  await open();
  await start();
  await press(A);
  await press(B);
  await page.getByText('Your progress could not be saved.').waitFor();
  assert.equal(page.url(), `${hub}neptune/`);
  await button('Leave').click();
  await page.waitForURL(hub);
});

test('can still leave when the engine has stopped answering', async () => {
  await start();
  await page.evaluate(() => window.workers.forEach((worker) => worker.terminate()));
  await button('‹ Games').click();
  await button('Leave').click();
  await page.getByText('Your progress could not be saved.').waitFor();
  await button('Leave').click();
  await page.waitForURL(hub);
});

test('keeps the good file when its replacement is wrong', async () => {
  await choose(GAME_ZIP);
  await button('Play').waitFor();
  const chooser = page.waitForEvent('filechooser');
  await button('Change game file').click();
  await (await chooser).setFiles({ name: 'w.zip', mimeType: 'application/zip', buffer: Buffer.from(zip({ 'X.EXE': '' })) });
  await button('Keep the old file').click();
  await button('Play').click();
  await painted();
});

test('pauses the game behind the leave dialog, and resumes it on B', async () => {
  await start();
  await button('‹ Games').click();
  assert.ok(await asked('wc-pause'));
  assert.ok(!(await asked('wc-resume')));
  await press(B);
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  assert.ok(await asked('wc-resume'));
});

test('saves when the page is hidden, and again before leaving', async () => {
  await page.addInitScript(() => (window.setInterval = () => 0));
  await open();
  await start();
  const fresh = await color();
  await press(A);
  await repainted(fresh);
  await page.waitForTimeout(500);
  assert.equal(await saved(), null);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForTimeout(500);
  assert.deepEqual(await saved(), [32]);

  await page.keyboard.press('a');
  await page.waitForTimeout(500);
  await button('‹ Games').click();
  await button('Leave').click();
  await page.waitForURL(hub);
  await open();
  assert.deepEqual(await saved(), [97]);
});

test('ignores a tap on Menu', async () => {
  await start();
  await press(MENU);
  await page.waitForTimeout(1300);
  assert.equal(await page.getByRole('dialog').count(), 0);
});

test('leaves no finished game in the history', async () => {
  await page.goto(hub);
  await open();
  await start();
  await press(B);
  await page.waitForURL(hub);
  await page.goBack();
  assert.equal(page.url(), hub);
});

test('wakes the sound again on a key or a touch', async () => {
  await start();
  for (const wake of [() => page.keyboard.press('Shift'), () => page.locator('canvas').tap()]) {
    const before = await page.evaluate(() => window.resumes);
    await wake();
    assert.ok(await page.evaluate(() => window.resumes) > before);
  }
});

test('tells a gamepad player which button does what', async () => {
  await press(RIGHT);
  await page.getByText('A Choose').waitFor();
  await choose(GAME_ZIP);
  await page.getByText('A Play').waitFor();
  await button('Play').click();
  await painted();
  await press(RIGHT);
  const legend = page.getByRole('list', { name: 'Controller buttons' });
  assert.deepEqual(await legend.getByRole('listitem').allInnerTexts(), ['A Fire', 'X Enter', 'Y Keys', '☰ Hold: Games']);
});

test('keeps the touch controls off the picture, however the tablet is held', async () => {
  await choose(GAME_ZIP);
  await button('Play').click();
  await painted();
  await page.locator('canvas').tap();
  for (const viewport of [{ width: 1280, height: 800 }, { width: 820, height: 1180 }]) {
    await page.setViewportSize(viewport);
    const { covered, width } = await page.evaluate(() => {
      const picture = document.querySelector('canvas').getBoundingClientRect();
      const covered = [...document.querySelectorAll('#touch button')].filter((button) => {
        const box = button.getBoundingClientRect();
        return box.right > picture.left && box.left < picture.right && box.bottom > picture.top && box.top < picture.bottom;
      });
      return { covered: covered.map((button) => button.ariaLabel ?? button.textContent), width: picture.width };
    });
    assert.deepEqual(covered, []);
    assert.ok(width > viewport.width * 0.65, `the picture is only ${width} wide`);
  }
});

const playGame = async () => {
  await choose(GAME_ZIP);
  await button('Play').click();
  await painted();
};
const box = (selector) => page.locator(selector).boundingBox();
const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

test('iPhones and iPads show no controller prompts, even with a controller', async () => {
  for (const [userAgent, touchPoints] of [[IPHONE], [IPAD, 5]]) {
    await visitAs({ userAgent }, touchPoints);
    await press(RIGHT);
    assert.equal(await page.locator('.prompts').isVisible(), false);
    await playGame();
    await press(RIGHT);
    assert.equal(await page.locator('#legend').isVisible(), false);
  }
});

test('an iPad with a trackpad starts with touch controls', async () => {
  await visitAs({ userAgent: IPAD, hasTouch: false }, 5);
  await playGame();
  assert.equal(await button('Fire').isVisible(), true);
});

test('names an iPhone or an iPad, and tells it about the Home Screen', async () => {
  for (const [userAgent, touchPoints, name] of [[IPHONE, 5, 'iPhone'], [IPAD, 5, 'iPad']]) {
    await visitAs({ userAgent }, touchPoints);
    await page.getByText(`It stays on this ${name}.`).waitFor();
    await page.getByText('Home Screen').waitFor();
  }
});

const ringed = () => page.evaluate(() => document.activeElement.matches(':focus-visible'));

test('rings the chosen button for a controller and not for a finger', async () => {
  await visitAs({ userAgent: IPHONE });
  await playGame();
  await page.locator('canvas').tap();
  await button('Keys').tap();
  assert.equal(await ringed(), false);
  await button('Close').tap();
  await button('‹ Games').tap();
  assert.equal(await ringed(), false);
  await button('Keep playing').tap();
  await visitAs();
  await playGame();
  await hold([MENU], 1300);
  await hold([]);
  assert.equal(await page.locator('#stay').evaluate((stay) => stay.matches(':focus-visible')), true);
});

test('keeps the picture in sight above or beside the keyboard on a phone', async () => {
  await visitAs({ userAgent: IPHONE });
  await playGame();
  await page.locator('canvas').tap();
  await button('Keys').tap();
  for (const viewport of [{ width: 750, height: 340 }, { width: 390, height: 664 }]) {
    await page.setViewportSize(viewport);
    const picture = await box('canvas');
    const where = `${viewport.width}x${viewport.height}`;
    assert.ok(picture.height >= 200, `${where}: the picture is only ${picture.height} tall`);
    assert.equal(overlap(picture, await box('#keyboard')), false, `${where}: the keyboard covers the picture`);
    assert.equal(overlap(picture, await box('#back')), false, `${where}: the Games button covers the picture`);
    assert.equal(await button('Close').isVisible(), true);
  }
});

test('fits the menu on a sideways phone', async () => {
  await visitAs({ userAgent: IPHONE, viewport: { width: 750, height: 340 } });
  await choose(GAME_ZIP);
  for (const name of ['Play', 'Change game file']) {
    const { y, height } = await button(name).boundingBox();
    assert.ok(y + height <= 340, `${name} is below the screen`);
  }
});

// Only Chromium lets a test give the screen a notch.
const notch = async (insets) => {
  const phone = await page.context().newCDPSession(page);
  await phone.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, bottom: 0, left: 0, right: 0, ...insets } });
};

test('keeps the picture and the controls clear of a notch on a sideways phone', { skip: BROWSER !== chromium }, async () => {
  await visitAs({ userAgent: IPHONE, viewport: { width: 750, height: 340 } });
  await playGame();
  await page.locator('canvas').tap();
  await notch({ left: 47, right: 47, bottom: 21 });
  for (const name of ['Right', 'Keys']) assert.equal(overlap(await box('canvas'), await button(name).boundingBox()), false, name);
  await button('Keys').tap();
  assert.ok((await box('canvas')).x >= 47, 'the picture is under the notch');
  const last = await button('Close').boundingBox();
  assert.ok(last.x + last.width <= 750 - 47 && last.y + last.height <= 340 - 21, 'a key is outside the safe area');
  assert.ok((await button('Q').boundingBox()).width >= 32, 'the keys are too narrow');
});

test('leaves a margin around the leave dialog on a narrow phone', async () => {
  await visitAs({ userAgent: IPHONE, viewport: { width: 320, height: 568 } });
  await playGame();
  await button('‹ Games').tap();
  const dialog = await box('#leave');
  assert.ok(dialog.x >= 8 && dialog.x + dialog.width <= 312, `the dialog is ${dialog.width} wide`);
  const [stay, go] = await Promise.all(['#stay', '#leave button:not(#stay)'].map(box));
  assert.ok(go.y - (stay.y + stay.height) >= 6, 'the stacked buttons touch');
});

test('starts the menu below the Games button on a narrow upright phone', async () => {
  await visitAs({ userAgent: IPHONE, viewport: { width: 375, height: 548 } });
  await choose(GAME_ZIP);
  assert.equal(overlap(await box('#menu img'), await box('#back')), false);
});

test('rings the key for a controller that takes over, before pressing it', async () => {
  await playGame();
  await page.locator('canvas').tap();
  await button('Keys').tap();
  const typed = () => page.evaluate(() => window.asked.filter(([, down]) => down !== undefined).length);
  await press(A);
  assert.equal(await ringed(), true);
  assert.equal(await typed(), 0);
  await press(A);
  await page.waitForTimeout(100);
  assert.equal(await typed(), 2);
});

test('draws the controller buttons in their colours, centred', async () => {
  await playGame();
  await press(RIGHT);
  const badge = (name) => page.locator('#legend kbd', { hasText: name }).evaluate((kbd) => {
    const { backgroundColor, textAlign } = getComputedStyle(kbd);
    return [backgroundColor, textAlign].join(' ');
  });
  assert.equal(await badge('A'), 'rgb(63, 179, 79) center');
  assert.equal(await badge('X'), 'rgb(47, 127, 217) center');
  assert.equal(await badge('Y'), 'rgb(201, 148, 18) center');
});
