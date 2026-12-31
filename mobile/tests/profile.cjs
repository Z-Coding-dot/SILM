const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const url = 'http://localhost:18117/settings';
const api = 'http://127.0.0.1:18118/api/v1';
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(45000);
  const text = (s) => page.getByText(s, { exact: true }).filter({ visible: true }).last();
  const token = process.env.KARAKTAR_TEST_TOKEN;
  try {
    await page.addInitScript((t) => sessionStorage.setItem('silm.session.v1', t), token);
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 150000 });
    await text('Changes are saved to your account.').waitFor();
    page.setDefaultTimeout(12000);
    const label = (s) => page.getByLabel(s, { exact: true }).last();
    const name = label('Display name');
    await page.route('**/api/v1/me', (r) => r.abort(), { times: 1 });
    await text('Edit profile').click();
    await text('Try again').click();
    await name.fill('Discard me');
    await label('Close editor').click();
    await text('Changes are saved to your account.').waitFor();
    await text('Edit profile').click();
    assert.notEqual(await name.inputValue(), 'Discard me');
    await name.fill('A');
    await text('Save').click();
    await text('Enter your name (at least 2 characters).').waitFor();
    await name.fill('QA Editor');
    await label('Username').fill('ab');
    await text('Save changes').click();
    await page.getByText(/Username must/).waitFor();
    const username = 'e' + process.env.KARAKTAR_EXISTING_USER;
    await label('Username').fill(username);
    await label('Bio').fill('QA profile');
    const buffer = await page.screenshot({ clip: { x: 0, y: 0, width: 64, height: 64 } });
    for (const trigger of [label('Choose profile photo'), text('Change photo')]) {
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), trigger.click()]);
      await chooser.setFiles({ name: 'avatar.png', mimeType: 'image/png', buffer });
    }
    let uploads = 0;
    page.on('request', (r) => {
      if (r.url() === api + '/media' && r.method() === 'POST') uploads++;
    });
    page.on('response', (r) => {
      if (r.status() >= 400) console.log(r.status(), new URL(r.url()).pathname);
    });
    await page.route('**/api/v1/me', (r) =>
      r.request().method() === 'PATCH' ? r.abort() : r.continue(),
    );
    await text('Save changes').click();
    await text('Unable to connect. Check your connection and try again.').waitFor();
    await page.unroute('**/api/v1/me');
    await text('Save changes').click();
    await text('Changes are saved to your account.').waitFor();
    assert.equal(uploads, 1);
    const get = async () =>
      (
        await (
          await page.request.get(api + '/me', { headers: { Authorization: 'Bearer ' + token } })
        ).json()
      ).data;
    const account = await get();
    assert.equal(account.name, 'QA Editor');
    assert.equal(account.username, username);
    assert.equal(account.bio, 'QA profile');
    assert.ok(account.avatar);
    assert.equal((await page.request.get(account.avatar)).headers()['content-type'], 'image/webp');
    await text('Edit profile').click();
    assert.equal(await name.inputValue(), 'QA Editor');
    await name.fill('QA Updated');
    await text('Save').click();
    await text('Changes are saved to your account.').waitFor();
    assert.equal((await get()).name, 'QA Updated');
    console.log('Editor load retry, cancel, validation, avatar, retry and both saves passed');
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
