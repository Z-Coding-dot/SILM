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
    if (r.status() >= 400) console.log(r.status(), new URL(r.url()).pathname);
  });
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

    const followed = '/users/' + me.id + '/follow';
    const connected = page.waitForResponse(
      (r) =>
        r.url().endsWith('/broadcasting/auth') &&
        r.request().method() === 'POST' &&
        r.status() === 200,
    );
    await page.goto(origin + '/notifications', { waitUntil: 'domcontentloaded' });
    await connected;
    await text('No activity yet').waitFor();
    await call(viewer, 'PUT', followed);
    await text('Follow back').click();
    await text('Following').click();
    await text('Follow back').waitFor();
    await text('Mark all read').click();
    await text('All caught up').waitFor();
    assert.ok((await call(token, 'GET', '/notifications'))[0].read);
    await label('Dismiss notification').click();
    await text('No activity yet').waitFor();
    console.log('Live follow, reciprocal follows, read all and delete passed');
    await call(viewer, 'DELETE', followed);
    await call(token, 'PATCH', '/me/preferences', { privateAccount: true });
    for (const choice of ['Decline', 'Accept']) {
      await call(viewer, 'PUT', followed);
      await text(choice).click();
      await text('No activity yet').waitFor();
    }
    const post = await call(token, 'POST', '/posts', {
      caption: 'Activity destination',
      client_id: require('node:crypto').randomUUID(),
    });
    await text('Your post is live.').waitFor();
    await call(viewer, 'PUT', '/posts/' + post.id + '/like');
    await text('Someone liked your post.').waitFor();
    await label('Dismiss banner').click();
    await label('Open like from QA Viewer').click();
    await text('Conversation').waitFor();
    assert.equal(new URL(page.url()).pathname, '/post/' + post.id);
    assert.ok((await call(token, 'GET', '/notifications'))[0].read);
    await call(viewer, 'POST', '/posts/' + post.id + '/comments', {
      body: 'Lovely',
      client_id: require('node:crypto').randomUUID(),
    });
    await text('Someone commented on your post.').waitFor();
    console.log('Private follow request decisions and single read with deep link passed');
  } catch (e) {
    console.error(e.message.slice(-380), (await page.locator('body').innerText()).slice(-240));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
run();
