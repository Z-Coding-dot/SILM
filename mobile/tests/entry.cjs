const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const origin = 'http://localhost:18117';
const main = async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.error(msg.text().slice(0, 120));
    });
    page.on('pageerror', (err) => console.error(err.message.slice(0, 200)));
    page.setDefaultTimeout(90000);
    const first = await page.goto(origin, { waitUntil: 'domcontentloaded', timeout: 120000 });
    if (first.status() === 500) await page.reload({ waitUntil: 'domcontentloaded' });

    await page.getByText('Get started', { exact: true }).waitFor({ timeout: 120000 });
    console.log('First launch passed');
    const start = async (state, token) => {
      await page.evaluate(
        ({ state, token }) => {
          localStorage.setItem('koprik-local-state', JSON.stringify({ state, version: 0 }));
          if (token) sessionStorage.setItem('silm.session.v1', token);
          else sessionStorage.removeItem('silm.session.v1');
        },
        { state, token },
      );
      await page.goto(origin, { waitUntil: 'domcontentloaded' });
    };
    await start({ hasOnboarded: true, isAuthenticated: true });
    await page.getByText('Find your people.').waitFor();
    console.log('Legacy authentication flag ignored');
    for (const provider of ['Google', 'Apple']) {
      await page.getByText('Continue with ' + provider, { exact: true }).click();
      await page
        .getByText(provider + ' sign-in is unavailable. Please continue with email.', {
          exact: true,
        })
        .waitFor();
    }
    await page.getByText('Create with a provider', { exact: true }).click();
    await page.getByText('Continue with Apple', { exact: true }).click();
    await page.getByText(/Enter your name/).waitFor();
    assert.equal(await page.evaluate(() => sessionStorage.getItem('silm.session.v1')), null);
    console.log('Unconfigured providers and empty provider signup cannot authenticate');
    await start({ hasOnboarded: true }, 'invalid');
    await page.getByText('Find your people.').waitFor();
    assert.equal(await page.evaluate(() => sessionStorage.getItem('silm.session.v1')), null);
    console.log('Invalid session cleared');
    await start({
      hasOnboarded: true,
      isGuest: true,
      posts: [{ id: 'p1', caption: 'Legacy demo' }],
    });
    await page.getByText('Explore Karaktar first').click();
    await page.getByText('Your circle is getting started').waitFor();
    assert.equal(await page.getByText('Legacy demo').count(), 0);
    await page.getByText('For you', { exact: true }).first().waitFor();
    console.log('Guest route passed');
    if (process.env.KARAKTAR_TEST_TOKEN) {
      await page.route('**/api/v1/me', (route) => route.abort(), { times: 1 });
      await start({ hasOnboarded: true }, process.env.KARAKTAR_TEST_TOKEN);
      await page.getByText('Try again', { exact: true }).click();
      await page.getByText('For you', { exact: true }).first().waitFor();
      console.log('Network retry and valid session passed');
    }
  } finally {
    await browser.close();
  }
};
main().catch((e) => {
  console.error(e.message.slice(0, 500));
  process.exitCode = 1;
});
