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
    page.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 105));
    });
    page.setDefaultTimeout(10000);
    const call = async (method, path, data) => {
      const r = await page.request.fetch(api + path, {
        method,
        data,
        headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
      });
      assert.ok(r.ok(), path + ' ' + r.status());
      return (await r.json()).data;
    };
    const label = (name) => page.getByLabel(name, { exact: true }).filter({ visible: true }).last();
    await text('Saved posts').click();
    await text('Load more').click();
    await text('Bookmark 20').click();
    await text('Start a kind conversation.').waitFor();
    const path = new URL(page.url()).pathname.replace('/post/', '/posts/');
    const action = async (title, endpoint, confirm) => {
      await label('More post options').click();
      const result = page.waitForResponse(
        (r) => r.url().endsWith(endpoint) && !['OPTIONS', 'GET'].includes(r.request().method()),
      );
      await text(title).click();
      if (confirm) await text(confirm).click();
      assert.ok((await result).ok());
    };
    for (const [title, value] of [
      ['Interested', 'more'],
      ['Undo interested', null],
      ['Not interested', 'less'],
    ]) {
      await action(title, '/interest');
      assert.equal((await call('GET', path)).interest, value);
    }
    await action('Report post', '/reports', 'Save report');
    assert.equal((await call('GET', path)).reported, true);
    await action('Remove from saved', '/bookmark');
    await action('Save post', '/bookmark');
    assert.equal((await call('GET', path)).saved, true);
    console.log('Second page, interest actions, report and save passed');
  } catch (e) {
    console.error(e.message.slice(-1100), (await page.locator('body').innerText()).slice(-400));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
run();
