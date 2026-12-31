// Browser-only provider simulation. No live provider request or application bypass.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const origin = 'http://localhost:18117';
const api = 'http://127.0.0.1:18118/api/v1';
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const token = process.env.KARAKTAR_TEST_TOKEN;
    const me = await browser.newContext();
    const user = (
      await (
        await me.request.get(api + '/me', {
          headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
        })
      ).json()
    ).data;
    assert.ok(user.id);
    await me.close();
    for (const [provider, host] of [
      ['Google', 'accounts.google.com'],
      ['Apple', 'appleid.apple.com'],
    ]) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      page.setDefaultTimeout(30000);
      page.on('console', (m) => {
        if (m.type() === 'error') console.log(m.text().slice(0, 100));
      });
      page.on('popup', (p) => console.log('Provider popup', new URL(p.url()).pathname));
      page.on('response', (r) => {
        if (r.url().includes('/auth/')) console.log(r.status(), new URL(r.url()).pathname);
      });

      const path = api + '/auth/' + provider.toLowerCase();
      await page.addInitScript(() =>
        localStorage.setItem(
          'koprik-local-state',
          JSON.stringify({ version: 0, state: { hasOnboarded: true } }),
        ),
      );
      // Route the popup back through the real Expo web redirect handler.
      await ctx.route(/^https:\/\//, (r) =>
        new URL(r.request().url()).hostname === host
          ? r.fulfill({ status: 302, headers: { location: origin + '/?ticket=qa-ticket' } })
          : r.abort(),
      );
      await page.route(path + '/start', (r) =>
        r.fulfill({
          json: {
            data: {
              url: 'https://' + host + '/qa?state=test',
              return_url: origin + '/',
              proof: 'qa-proof',
            },
          },
        }),
      );
      const exchanges = [];
      for (const suffix of ['', '/link'])
        await page.route(path + suffix, (r) => {
          const req = r.request();
          if (req.method() === 'OPTIONS') return r.fulfill({ status: 204 });
          const body = req.postDataJSON();
          exchanges.push([
            suffix,
            body.proof,
            body.ticket,
            req.headers().authorization === (suffix ? 'Bearer ' + token : undefined),
          ]);
          return r.fulfill(
            suffix ? { status: 204, body: '' } : { json: { data: { user, token } } },
          );
        });
      await page.goto(origin, { waitUntil: 'domcontentloaded' });
      await page.getByText('Continue with ' + provider, { exact: true }).click();
      await page.getByText('For you', { exact: true }).first().waitFor();
      const ready = page.waitForResponse((r) => r.url() === api + '/me/preferences' && r.ok());
      await page.goto(origin + '/settings', { waitUntil: 'domcontentloaded' });
      await ready;
      await page.getByRole('button', { name: new RegExp('Link ' + provider + ' account') }).click();
      await page
        .getByText(provider + ' account linked.', { exact: true })
        .waitFor()
        .catch(async (e) => {
          console.log(exchanges.length, (await page.locator('body').innerText()).slice(0, 480));
          throw e;
        });
      assert.deepEqual(exchanges, [
        ['', 'qa-proof', 'qa-ticket', true],
        ['/link', 'qa-proof', 'qa-ticket', true],
      ]);
      assert.ok(await page.evaluate((t) => sessionStorage.getItem('silm.session.v1') === t, token));
      console.log(provider + ' simulated popup, sign-in and linking passed');
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e.message.slice(0, 400));
  process.exitCode = 1;
});
