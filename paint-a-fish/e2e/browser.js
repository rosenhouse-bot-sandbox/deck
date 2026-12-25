import playwright from 'playwright';

// CI also runs these tests in WebKit, the engine of every iPad and iPhone browser.
export const engine = process.env.E2E_BROWSER ?? 'chromium';
export const launch = () => playwright[engine].launch(engine === 'chromium' ? { args: ['--enable-unsafe-swiftshader'] } : {});

// Chromium reports slow graphics as console messages, which are no errors of the game.
export function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  return errors;
}
