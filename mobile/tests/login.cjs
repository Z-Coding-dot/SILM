const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const origin = 'http://localhost:18117';
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(60000);
  try {
    const text = (s) => page.getByText(s, { exact: true }).last();
    const back = () => page.getByLabel('Go back').last().click();
    const signIn = () => page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.addInitScript(() => {
      if (!localStorage.getItem('koprik-local-state'))
        localStorage.setItem(
          'koprik-local-state',
          JSON.stringify({ version: 0, state: { hasOnboarded: true } }),
        );
    });
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await text('Continue with email').click();
    await text('Welcome back').waitFor();
    await back();
    await text('Continue with email').click();
    await text('Welcome back').waitFor();
    await text('Forgot password?').click();
    await text('Find your way back').waitFor();
    await back();
    await text('Create an account').click();
    await text('Join your community').waitFor();
    await back();
    await text('Welcome back').waitFor();
    console.log('Recovery and registration links passed');
    await signIn();
    await text('Enter a valid email and a password of at least 8 characters.').waitFor();
    await page.getByPlaceholder('you@example.com').fill(process.env.SILM_TEST_EMAIL);
    const password = page.getByPlaceholder('At least 8 characters');
    await password.fill('incorrect');
    await page.getByLabel('Show password').click();
    assert.notEqual(await password.getAttribute('type'), 'password');
    await page.getByLabel('Hide password').click();
    assert.equal(await password.getAttribute('type'), 'password');
    await signIn();
    await text('Invalid email or password.').waitFor();
    console.log('Validation and password visibility passed');
    await password.fill('password');
    await page.route('**/api/v1/auth/login', (r) => r.abort(), { times: 1 });
    await signIn();
    await text('Unable to connect. Check your connection and try again.').waitFor();
    await signIn();
    await text('For you').waitFor();
    assert.ok(await page.evaluate(() => !!sessionStorage.getItem('silm.session.v1')));
    console.log('Login retry passed');
    await page.goto(origin + '/settings', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() =>
      Object.keys(document.querySelector('[role=button]') ?? {}).some((k) =>
        k.startsWith('__reactFiber'),
      ),
    );
    await text('Log out').click();
    await text('Log out of SILM?').waitFor();
    await page.getByRole('button', { name: 'Log out', exact: true }).last().click();
    await text('Welcome back').waitFor();
    assert.equal(await page.evaluate(() => sessionStorage.getItem('silm.session.v1')), null);
    console.log('Logout passed');
  } catch (e) {
    console.error(e.message.slice(0, 300), (await page.locator('body').innerText()).slice(0, 320));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
run();
