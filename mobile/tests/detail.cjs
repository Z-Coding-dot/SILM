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
    const peer = await call(viewer, 'GET', '/me');

    const post = await call(viewer, 'POST', '/posts', {
      caption: 'A post for testing',
      client_id: require('node:crypto').randomUUID(),
    });
    const path = '/posts/' + post.id;
    await call(viewer, 'PUT', path + '/like');
    await page.goto(origin + '/post/' + post.id, {
      waitUntil: 'domcontentloaded',
      timeout: 120000,
    });
    await text('Likes · 1').click();
    await text(peer.name).waitFor();
    await text('Done').click();
    await label('Comment').fill('Draft comment');
    await label('Send comment').click();
    await label('Like comment').waitFor();
    assert.equal(await text('Edit comment').count(), 0);
    await text('Draft comment').click({ delay: 850 });
    await text('Edit comment').click();
    await label('Edit comment text').fill('Edited content');
    await text('Save comment').click();
    await label('Edit comment text').waitFor({state: 'hidden'});
    await page.getByLabel('Dismiss comment actions').waitFor({state: 'hidden'});
    await page
      .getByText(/Edited content/)
      .first()
      .waitFor();
    await text('Edited content').click({ delay: 850 });
    await text('Delete comment').click();
    await text('Confirm delete').click();
    await text('Start a kind conversation.').waitFor();
    assert.equal((await call(token, 'GET', path + '/comments')).length, 0);
    console.log('Likers, edit and delete comment passed');
    await label('More post options').click();
    await text('Reply privately').click();
    await page.getByPlaceholder(/Write a message/).waitFor();
    await page.getByPlaceholder('Write a message…').fill('Hello privately');
    await label('Send message').click();
    await text('View post').waitFor();
    const [thread] = await call(viewer, 'GET', '/conversations');
    const [message] = await call(viewer, 'GET', '/conversations/' + thread.id + '/messages');
    assert.equal(message.post_id, post.id);
    assert.equal(message.sender, me.id);
    await label('View ' + peer.name + "'s profile").click();
    await label('Profile options').click();
    await text('Report').click();
    await text('Send report').click();
    await text('Reported').waitFor();
    console.log('Private reply, attribution and profile report passed');
    const guest = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await guest.goto(origin + '/post/' + post.id, {
      waitUntil: 'domcontentloaded',
      timeout: 120000,
    });
    await guest.getByLabel('Comment', { exact: true }).fill('No guest post');
    await guest.getByLabel('Send comment', { exact: true }).click();
    await guest.getByText('Welcome back', { exact: true }).waitFor();
    console.log('Guest routed to sign in');
  } catch (e) {
    console.error(e.message.slice(-380), (await page.locator('body').innerText()).slice(-240));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
run();
