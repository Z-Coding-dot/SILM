const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const url = 'http://localhost:18117/privacy';
const api = 'http://127.0.0.1:18118/api/v1/me/preferences';
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(90000);
  const text = (s) => page.getByText(s, { exact: true });
  const field = (s) => page.getByLabel(s, { exact: true });
  const ready = () => text('Changes are saved to your account.').waitFor();
  const token = process.env.KARAKTAR_TEST_TOKEN;
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 200000 });
    await text('Sign in to change your account preferences.').waitFor({ timeout: 160000 });
    assert.equal(await field('Private account').isDisabled(), true);
    console.log('Guest switches disabled');
    await page.evaluate((t) => sessionStorage.setItem('silm.session.v1', t), token);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await ready();
    await page.route('**/api/v1/me/preferences', (r) => r.abort(), { times: 1 });
    await field('Private account').click();
    await text('Try again').waitFor();
    assert.equal(await field('Private account').isChecked(), false);
    await text('Try again').click();
    await ready();
    const options = {
      'Private account': true,
      'Show activity status': false,
      'Allow mentions': false,
      'Message requests': false,
    };
    for (const key of Object.keys(options)) {
      const result = page.waitForResponse(
        (r) => r.url() === api && r.request().method() === 'PATCH',
      );
      await field(key).click();
      assert.ok((await result).ok());
      await text('Saved to your account.').waitFor();
    }
    const { data } = await (
      await page.request.get(api, { headers: { Authorization: 'Bearer ' + token } })
    ).json();
    assert.deepEqual(
      [data.privateAccount, data.showActivity, data.allowMentions, data.messageRequests],
      Object.values(options),
    );
    await page.reload({ waitUntil: 'domcontentloaded' });
    await ready();
    for (const [key, value] of Object.entries(options))
      assert.equal(await field(key).isChecked(), value);
    await page.locator('[aria-label="Go back"]:visible').first().click();
    await page.waitForURL((u) => u.pathname !== '/privacy');
    console.log('Rollback, retry, all four persisted switches and Back passed');
  } catch (e) {
    console.error(e.message.slice(0, 500), (await page.locator('body').innerText()).slice(0, 240));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
run();
