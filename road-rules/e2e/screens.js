import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { SCENES } from '../src/scenes/index.js';
import { launch } from './browser.js';
import { SCREENS, finishAll, open, pick, readOn, rightOf, sceneIs, wrongs } from './player.js';
import { startPreview } from './preview.js';

const SMALLEST_TARGET = 44;

// Fails if a link or a button is small, or not all on the screen, or if text does not fit.
async function assertFits(page, where) {
  const problems = await page.evaluate((smallest) => {
    // Lines of text may be lower than their letters.
    const LETTER_ROOM = 8;
    const found = [];
    const boxOf = (element) => element.getBoundingClientRect();
    const isSeen = (element) => element.checkVisibility({ opacityProperty: true });
    const screen = document.querySelector('section:not([hidden])');
    for (const element of screen.querySelectorAll('a, button, h1, .board, .license')) {
      if (!isSeen(element)) continue;
      // The map scrolls.
      if (element.matches('.ground *')) element.scrollIntoView();
      const { left, top, right, bottom } = boxOf(element);
      const name = element.ariaLabel ?? element.className ?? element.tagName;
      if (left < -1 || top < -1 || right > innerWidth + 1 || bottom > innerHeight + 1) found.push(`${name} is not all on the screen`);
      // The way out of the game is small, so that a child does not take it.
      if (element.matches('a:not(.source *), button') && Math.min(right - left, bottom - top) < smallest) found.push(`${name} is small`);
      if (element.matches('h1, .board, .hub') && (element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + LETTER_ROOM)) found.push(`${name} has more than fits`);
    }
    const heading = screen.querySelector('h1');
    // The heading may be on the picture that plays.
    for (const choice of isSeen(heading) ? screen.querySelectorAll('.choices :is(.card, button:not(.chosen))') : []) {
      if (choice.checkVisibility({ visibilityProperty: true }) && boxOf(choice).top < boxOf(heading).bottom && boxOf(choice).left < boxOf(heading).right) found.push('the heading covers a choice');
    }
    return found;
  }, SMALLEST_TARGET);
  assert.deepEqual(problems, [], where);
}

// Fails if the words about a mistake cover it, or do not fit on the picture.
async function assertExplains(page, where) {
  const [light, words, picture] = await page.locator('.wrong > i, .wrong > p, .wrong').evaluateAll(([frame, light, words]) => [light, words, frame].map((element) => element.getBoundingClientRect().toJSON()));
  assert.ok(words.bottom <= light.top || words.top >= light.bottom, `${where}: the words are beside the light`);
  for (const side of ['left', 'top']) assert.ok(words[side] > picture[side], `${where}: the words are on the picture`);
  for (const side of ['right', 'bottom']) assert.ok(words[side] < picture[side], `${where}: the words are on the picture`);
}

// Two files share these tests, so that two machines can run them.
export function testScreens(names) {
  let stopPreview;
  let browser;

  before(async () => {
    stopPreview = await startPreview();
    browser = await launch();
  });
  after(async () => {
    await browser?.close();
    stopPreview?.();
  });

  for (const name of names) {
    test(`everything fits on the screen: ${name}`, async () => {
      const { page, errors, context } = await open(browser, { device: SCREENS[name], init: finishAll(['bus']) });
      await assertFits(page, 'map');
      for (const scene of SCENES) {
        await page.goto(`${page.url().split('#')[0]}#${scene.id}`);
        await sceneIs(page, scene.id, 'choose');
        await assertFits(page, `${scene.id} asks`);
        const longest = wrongs(scene).toSorted((a, b) => b.why.length - a.why.length)[0];
        await pick(page, longest.label);
        await sceneIs(page, scene.id, 'oops');
        await assertFits(page, `${scene.id} shows a mistake`);
        await assertExplains(page, `${scene.id}`);
        await readOn(page);
        await sceneIs(page, scene.id, 'choose');
        await pick(page, rightOf(scene).label);
        await sceneIs(page, scene.id, 'done');
        await page.waitForSelector('.lesson:not([inert])');
        await assertFits(page, `${scene.id} is done`);
      }
      assert.deepEqual(errors, []);
      await context.close();
    });
  }
}
