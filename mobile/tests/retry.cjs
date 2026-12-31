const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const api = 'http://127.0.0.1:18118/api/v1';
const origin = 'http://localhost:18117';
const token = process.env.KARAKTAR_TEST_TOKEN;
const viewer = process.env.KARAKTAR_VIEWER_TOKEN;
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(45000);
  page.on('response', (r) => {
    if (r.status() >= 400 || r.url().includes('cursor='))
      console.log(r.status(), new URL(r.url()).pathname);
  });
  page.on('requestfailed', (r) =>
    console.log('Failed', new URL(r.url()).pathname, r.failure().errorText),
  );
  page.on('pageerror', (e) => console.log(e.message.slice(0, 100)));
  const text = (s) => page.getByText(s, { exact: true }).filter({ visible: true }).last();
  const label = (s) => page.getByLabel(s, { exact: true }).filter({ visible: true }).last();
  async function call(auth, method, path, data) {
    const r = await page.request.fetch(api + path, {
      method,
      data,
      headers: { Authorization: 'Bearer ' + auth, Accept: 'application/json' },
    });
    assert.ok(r.ok(), method + ' ' + path + ' ' + r.status());
    return r.status() === 204 ? null : (await r.json()).data;
  }
  try {
    await page.addInitScript((t) => sessionStorage.setItem('silm.session.v1', t), token);
    const me = await call(token, 'GET', '/me');
    const peer = await call(viewer, 'GET', '/me');

    const visit = async (path) => {
      const res = await page.goto(origin + path, {
        waitUntil: 'domcontentloaded',
        timeout: 120000,
      });
      let response = res;
      for (let attempt = 0; attempt < 4 && response.status() === 500; attempt++) {
        const body = await response.text();
        if (!body.includes('Requiring unknown module')) break;
        response = await page.reload({ waitUntil: 'domcontentloaded' });
      }
      assert.ok(response.ok(), path + ' ' + response.status());
    };
    const click = async (s) => {
      console.log('Press', s);
      await text(s).click();
    };
    const retry = 'Could not load items. Try again.';

    const failGet = async (pattern) =>
      page.route('**/api/v1' + pattern, (r) =>
        r.request().method() === 'GET' ? r.abort() : r.continue(),
      );
    const resume = (pattern) => page.unroute('**/api/v1' + pattern);
    if (!process.env.KARAKTAR_SKIP_HOME) {
      const post = await call(viewer, 'POST', '/posts', {
        caption: 'A pending request',
        client_id: require('node:crypto').randomUUID(),
      });
      await call(token, 'PUT', '/users/' + peer.id + '/follow');
      await failGet('/conversations/unread');
      await failGet('/stories');
      await failGet('/reels');
      await visit('/');
      await text('Could not check messages. Retry').waitFor();
      await page.getByText(retry, { exact: true }).nth(1).waitFor();
      await resume('/stories');
      await resume('/reels');
      await click(retry);
      await text('No Reels yet. Create the first one.').waitFor();
      await click(retry);
      await text(retry).waitFor({ state: 'hidden' });
      await resume('/conversations/unread');
      await click('Could not check messages. Retry');
      await text('Could not check messages. Retry').waitFor({ state: 'hidden' });
      await text('Unfollow').waitFor();
      await call(viewer, 'PATCH', '/me/preferences', { privateAccount: true });
      await click('Unfollow');
      await click('Follow');
      await click('Requested');
      await text('Follow').waitFor();
      await call(viewer, 'PATCH', '/me/preferences', { privateAccount: false });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await label('Write a comment').fill('From keyboard');
      await label('Write a comment').press('Enter');
      assert.ok((await label('Write a comment').inputValue()).endsWith('\n'));
      await label('Post comment').click();
      await label('Sending reply').waitFor({ state: 'hidden' });
      await page
        .getByText(/From keyboard/)
        .first()
        .waitFor();
      assert.equal(
        (await call(token, 'GET', '/posts/' + post.id + '/comments'))[0].body,
        'From keyboard',
      );
      console.log('Home retries, request cancellation and multiline comment passed');
    }
    const prefs = page.waitForResponse(
      (r) => r.url().endsWith('/me/preferences') && r.status() === 200,
    );
    await visit('/settings');
    await prefs;
    for (const provider of ['Google', 'Apple']) {
      await page.getByRole('button', { name: new RegExp('Link ' + provider + ' account') }).click();
      await text(provider + ' sign-in is unavailable. Please continue with email.').waitFor();
    }
    assert.equal((await call(token, 'GET', '/me')).id, me.id);
    console.log('Unconfigured account links preserve the session');
    await failGet('/conversations?*');
    await visit('/messages');
    await text(retry + ' Retry').waitFor();
    await resume('/conversations?*');
    await click(retry + ' Retry');
    await text('No conversations yet.').waitFor();
    await failGet('/conversations/*/messages');
    await visit('/messages/' + peer.id);
    await page.getByPlaceholder(/Write a message/).waitFor();
    await text(retry + ' Retry').waitFor();
    await resume('/conversations/*/messages');
    await click(retry + ' Retry');
    await text('A good conversation starts anywhere.').waitFor();
    await page.getByPlaceholder('Write a message…').fill('Retry chat');
    await page.route('**/api/v1/conversations/*/messages', (r) => r.abort(), { times: 1 });
    await label('Send message').click();
    await page.getByText(/try again. Refresh/i).click();
    await text('A good conversation starts anywhere.').waitFor();
    await label('Send message').click();
    await text('Retry chat').waitFor();
    console.log('Inbox, history and message retries passed');
  } catch (e) {
    console.error(e.message.slice(-380), (await page.locator('body').innerText()).slice(-240));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
run();
