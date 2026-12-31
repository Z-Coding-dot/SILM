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
    page.setDefaultTimeout(30000);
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
    await text('Your saved posts live here').waitFor();
    await label('Go back').click();
    const media_ids = [];
    for (const size of [64, 80]) {
      const buffer = await page.screenshot({ clip: { x: 0, y: 0, width: size, height: size } });
      const upload = await page.request.post(api + '/media', {
        headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
        multipart: { purpose: 'post', file: { name: 'photo.png', mimeType: 'image/png', buffer } },
      });
      assert.ok(upload.ok());
      media_ids.push((await upload.json()).data.id);
    }
    const { id } = await call('POST', '/posts', {
      caption: 'QA bookmark',
      media_ids,
      client_id: require('node:crypto').randomUUID(),
    });
    await call('PUT', '/posts/' + id + '/bookmark');
    // The bookmark was created outside the app. Trigger a cold load to exercise offline retry.
    await page.reload({waitUntil:'domcontentloaded',timeout:90000});
    await text('Changes are saved to your account.').waitFor({timeout:60000});
    await page.route('**/me/bookmarks', (r) => r.abort(), { times: 1 });
    await text('Saved posts').click();
    await text('Could not load items. Try again.').click();
    await text('QA bookmark').click();
    await text('Start a kind conversation.').waitFor();
    const extraFetch = (r) => {
      if (r.url().endsWith('/posts/' + id)) throw Error('Unexpected post refetch');
    };
    page.on('request', extraFetch);
    await label('Open post photo').click();

    await page.getByText(/Swipe to browse/).waitFor();
    assert.ok(!page.url().includes('signature'));
    page.off('request', extraFetch);
    await require('./swipe.cjs')(page);
    await text('Start a kind conversation.').waitFor();
    console.log('Cached photo viewer, multiple images and swipe passed');
    await label('Comment').fill('QA reply');
    await label('Add an emoji').click();
    await label('Add 😊').click();
    await label('Send comment').click();
    await label('Like comment').click();
    await label('Unlike comment').click();
    await label('Like comment').waitFor();
    assert.equal(await text('Reply').count(), 0);
    await text('QA reply😊').click({ delay: 650 });
    await text('Reply').click();
    await label('Send comment').click();
    await text('Comments · 2').waitFor();
    const rows = await call('GET', '/posts/' + id + '/comments');
    assert.equal(rows[0].parent_id, rows[1].id);
    assert.equal(rows[1].body, 'QA reply😊');
    console.log('Bookmark load, retry, comment, heart and reply passed');
    await label('More post options').click();
    await text('Edit post').click();
    await page.locator('textarea:visible').last().fill('QA changed');
    await text('Save changes').click();
    await page
      .getByText(/QA changed/)
      .first()
      .waitFor();
    await label('More post options').click();
    const removed = page.waitForResponse(
      (r) => r.url().endsWith('/bookmark') && r.request().method() === 'DELETE',
    );
    await text('Remove from saved').click();
    assert.ok((await removed).ok());
    await label('Go back').click();
    await text('Your saved posts live here').waitFor();
    assert.equal((await call('GET', '/posts/' + id)).caption, 'QA changed');
    console.log('Caption edit, bookmark removal and refresh passed');
    await call('PUT', '/posts/' + id + '/bookmark');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await text('QA changed').click();
    await text('Comments · 2').waitFor();
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'share', { value: undefined });
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (value) => {
            window.testShare = value;
          },
        },
      });
    });
    await label('More post options').click();
    const shared = page.waitForResponse(
      (r) => r.url().endsWith('/shares') && r.request().method() === 'POST',
    );
    await text('Share post').click();
    assert.ok((await shared).ok());
    assert.ok(
      (await page.evaluate(() => window.testShare)).endsWith('QA changed\nkaraktar://post/' + id),
    );
    await label('More post options').click();
    await text('Delete post').click();
    await text('Delete permanently').click();
    await text('Your saved posts live here').waitFor();
    console.log('Reload, simulated clipboard, recorded share and deletion passed');
  } catch (e) {
    console.error(e.message.slice(-1100), (await page.locator('body').innerText()).slice(-400));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
run();
