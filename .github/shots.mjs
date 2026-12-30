import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
const base = `${process.cwd()}/`;
const { devices, webkit } = createRequire(base)('playwright');
const { startPreview, GAME } = await import(`${base}e2e/preview.js`);
const { SCENES } = await import(`${base}src/scenes/index.js`);
await mkdir('shots', { recursive: true });
const stop = await startPreview();
const browser = await webkit.launch();
for (const name of ['iPhone 15', 'iPhone 15 landscape', 'iPad Pro 11', 'iPad Pro 11 landscape']) {
  const context = await browser.newContext({ ...devices[name], deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.log(name, e.message));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(name, m.text()));
  let i = 0;
  const shot = async () => page.screenshot({ path: `shots/${name.replaceAll(' ', '-')}-${String(i++).padStart(2, '0')}.png` });
  await page.goto(GAME);
  await page.waitForSelector('body[data-screen=map]');
  await page.waitForTimeout(500);
  await shot();
  await page.getByRole('link', { name: 'Next: Red light' }).tap();
  for (const scene of SCENES) {
    const right = scene.options.find((o) => o.right).label;
    const wrong = scene.options.find((o) => !o.right).label;
    const phase = (p) => page.waitForSelector(`#scene[data-scene=${scene.id}][data-phase=${p}]`, { timeout: 60000 });
    await phase('choose'); await page.waitForTimeout(400); await shot();
    await page.getByRole('button', { name: wrong, exact: true }).tap();
    await phase('oops'); await page.waitForTimeout(300); await shot();
    await phase('choose');
    await page.getByRole('button', { name: right, exact: true }).tap();
    await phase('done'); await page.waitForTimeout(300); await shot();
    await page.getByRole('link', { name: 'Next road' }).tap();
  }
  await page.waitForSelector('.prize'); await page.waitForTimeout(900); await shot();
  await context.close();
}
await browser.close();
stop();
