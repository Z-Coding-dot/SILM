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
    const fail = (path) => page.route('**/api/v1' + path, (r) => r.abort(), { times: 1 });
    const click = async (s) => {
      console.log('Press', s);
      await text(s).click();
    };
    const retry = 'Could not load items. Try again.';
    const next = async (name, part) => {
      const received = page.waitForResponse(
        (r) => r.url().includes(part) && r.url().includes('cursor=') && r.status() === 200,
      );
      await click(name);
      assert.ok((await (await received).json()).data);
    };
    const section = process.env.KARAKTAR_PART || 'all';
    if (section === 'all' || section === 'explore') {
      await fail('/search?*');
      await visit('/explore');
      await click('Search failed. Tap to retry.');
      await click('Follow');
      await click('Following');
      await label('Search people, posts and reels').fill('Connection');
      await next('More users', '/search?');
      await label('Clear search').click();
      await text('People to meet').waitFor();
      console.log('Search retry, suggestion follow, pagination and clear passed');
    }
    if (section === 'all' || section === 'profile') {
      await fail('/me/posts');
      await fail('/users/' + me.id);
      await visit('/profile');
      await click(retry);
      await text('Mine 0').waitFor();
      await click('Refresh profile');
      await text('Refresh profile').waitFor({ state: 'hidden' });
      await next('Load more', '/me/posts');
      await text('Mine 20').waitFor();
      await fail('/users/' + me.id + '/following');
      await click('Following');
      await click(retry + ' Retry');
      await next('More', '/following');
      await click('Done');
      await fail('/me/bookmarks/reels');
      await click('Saved');
      await click(retry + ' Retry');
      await text('Nothing saved just yet').waitFor();
      console.log('Profile refresh, items, connections and clip retry passed');
    }
    if (section === 'all' || section === 'user') {
      await fail('/users/' + peer.id);
      await visit('/user/' + peer.id);
      await fail('/users/' + peer.id + '/posts');
      await click('Profile unavailable. Tap to retry.');
      await click(retry + ' Retry');
      await next('More posts', '/posts');
      await text('Peer 20').waitFor();
      await click('following');
      await text('More').waitFor();
      await click('Done');
      const post = (await call(token, 'GET', '/users/' + peer.id + '/posts'))[0];
      await fail('/posts/' + post.id);
      await visit('/post/' + post.id);
      await click('Unable to load this post. Try again.');
      await next('More comments', '/comments');
      await page
        .getByText(/Comment number 25/)
        .first()
        .waitFor();
      console.log('User profile, posts, following, detail and comment pagination passed');
    }
    if (section === 'all' || section === 'chat') {
      await visit('/notifications');
      await next('Load more', '/notifications');
      await visit('/messages');
      await next('More conversations', '/conversations');
      await page.waitForFunction(
        () => document.querySelectorAll('[aria-label^="Open chat with "]').length === 27,
      );
      await fail('/users/' + peer.id);
      await visit('/messages/' + peer.id);
      await page.getByText(/This conversation is unavailable/).click();
      await page.getByPlaceholder(/Write a message/).waitFor();
      await next('Earlier messages', '/messages');
      await text('History 41').waitFor();
      const input = page.getByPlaceholder('Write a message…');
      await input.fill('Keyboard reply');
      await input.press('Enter');
      assert.equal(await input.inputValue(), 'Keyboard reply\n');
      await input.pressSequentially('Second line');
      await label('Send message').click();
      await text('Keyboard reply Second line').waitFor();
      console.log('Activity, inbox, chat retry, history pagination and multiline send passed');
    }
  } catch (e) {
    console.error(e.message.slice(-380), (await page.locator('body').innerText()).slice(-240));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
run();
