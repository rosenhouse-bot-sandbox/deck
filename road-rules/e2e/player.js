import { devices } from 'playwright';
import { SCENES } from '../src/scenes/index.js';
import { collectErrors } from './browser.js';
import { GAME } from './preview.js';

// Software rendering is too slow for the many pixels of a real screen.
const light = ({ defaultBrowserType, ...device }) => ({ ...device, deviceScaleFactor: 0.5 });
const CALM = { reducedMotion: 'reduce' };
export const IPHONE = light(devices['iPhone 15']);
const DECK = light({ viewport: { width: 1280, height: 800 } });
export const SCREENS = {
  iPhone: IPHONE,
  'iPhone on its side': light(devices['iPhone 15 landscape']),
  'small iPhone': light(devices['iPhone SE (3rd gen)']),
  iPad: light(devices['iPad Pro 11']),
  'iPad on its side': light(devices['iPad Pro 11 landscape']),
  'Steam Deck': DECK,
};

export async function open(browser, { device = DECK, calm = true, init = () => {}, at = '' } = {}) {
  // A worker would serve the files that a test takes away.
  const context = await browser.newContext({ ...device, ...(calm && CALM), serviceWorkers: 'block' });
  const page = await context.newPage();
  await page.addInitScript(init);
  const errors = collectErrors(page);
  await page.goto(GAME + at);
  await page.waitForSelector('body[data-screen]');
  return { page, errors, context };
}

const WAIT = { timeout: 60000 };
export const mapIs = (page) => page.waitForSelector('body[data-screen=map]', WAIT);
export const sceneIs = (page, id, phase) => page.waitForSelector(`body[data-screen=scene] #scene[data-scene=${id}][data-phase=${phase}]`, WAIT);
export const pick = (page, label) => page.getByRole('button', { name: label, exact: true }).click(WAIT);
// A tap ends the words about a mistake, but only after a moment.
export async function readOn(page) {
  await page.waitForTimeout(900);
  await page.locator('#scene').dispatchEvent('click');
}
export const goOn = (page, options) => page.getByRole('link', { name: 'Next road' }).click(options);
export const wrongs = ({ options }) => options.filter(({ right }) => !right);
export const rightOf = ({ options }) => options.find(({ right }) => right);
export const finishedStops = (page) => page.getByRole('img', { name: /stops finished/ }).getAttribute('aria-label');

export const finishAll = (ids = SCENES.map(({ id }) => id)) => `localStorage.setItem('road-rules', '${JSON.stringify(ids)}')`;
