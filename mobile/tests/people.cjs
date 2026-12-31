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

    const caption = 'Morning tea #karaktarqa';
    await call(viewer, 'POST', '/posts', { caption, client_id: require('crypto').randomUUID() });
    await page.goto(origin + '/explore', { waitUntil: 'domcontentloaded', timeout: 120000 });
    await text(peer.name).waitFor();
    await text('Food & recipes').click();
    await text('All interests').waitFor();
    await text(caption).waitFor();
    await text('All interests').click();
    for (const topic of [
      'Everyday life',
      'Community',
      'Family',
      'Art & craft',
      'Places to visit',
    ]) {
      console.log(topic);
      await text(peer.name).waitFor();
      await text(topic).click();
      await page.getByText('Searching…', { exact: true }).waitFor({ state: 'hidden' });
      await text('All interests').click();
    }
    const search = label('Search people, posts and reels');
    await search.fill('#karaktarqa');
    await text(caption).waitFor();
    await text('#karaktarqa').click();
    await search.fill(peer.username);
    await text('Follow').click();
    await text('Following').click();
    await text('Follow').waitFor();
    await call(viewer, 'PATCH', '/me/preferences', { privateAccount: true });
    await text('@' + peer.username).click();
    await text('This account is private.').waitFor();
    await text('Follow').click();
    await text('Requested').click();
    await text('Follow').waitFor();
    await text('Follow').click();
    await text('Requested').waitFor();
    await call(viewer, 'PUT', '/me/follow-requests/' + me.id);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await text(caption).waitFor();
    await text('followers').click();
    await text(me.name).waitFor();
    await text('Done').click();
    console.log('Search, topics, public and private follows and private posts passed');
    await label('Profile options').click();
    await text('Block account').click();
    await text('Confirm block').click();
    await text('Blocked accounts').click();
    await text('Unblock').click();
    await text('No accounts here.').waitFor();
    await text('Done').click();
    await call(token, 'PATCH', '/me/preferences', { privateAccount: true });
    await call(viewer, 'PUT', '/users/' + me.id + '/follow');
    await text('Follow requests').click();
    await text('Accept').click();
    await text('No accounts here.').waitFor();
    await text('Done').click();
    await text('Followers').click();
    await text(peer.name).waitFor();
    await text('Done').click();
    await text('Reposts').click();
    await text('Posts and reels you repost will appear here.').waitFor();
    await text('Saved').click();
    await text('Nothing saved just yet').waitFor();
    await label('Settings').click();
    await text('Delete account').click();
    await text('Stay here').click();
    await text('Delete account').click();
    await label('Confirm password').fill('incorrect');
    await text('Confirm deletion').click();
    await text('Deletion failed. Check your password and connection.').waitFor();
    await label('Confirm password').fill('password');
    const deleted = page.waitForResponse(
      (r) => r.url().endsWith('/me') && r.request().method() === 'DELETE' && r.status() === 204,
    );
    await text('Confirm deletion').click();
    await deleted;
    await page.waitForURL('**/sign-in');
    console.log('Verified deletion of the disposable account');
    console.log('Blocks, approval, followers, Reposts and Saved tabs passed');
  } catch (e) {
    console.error(e.message.slice(-380), (await page.locator('body').innerText()).slice(-240));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
run();
