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
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 140));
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

    const thread = await call(viewer, 'POST', '/conversations', { peer_id: me.id });
    const base = '/conversations/' + thread.id;
    const deliver = (body) =>
      call(viewer, 'POST', base + '/messages', { body, client_id: require('crypto').randomUUID() });
    await deliver('Hello there');
    await page.addInitScript(() => {
      window.incomingSounds = 0;
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        if (this instanceof HTMLAudioElement && this.src.includes('incoming'))
          this.addEventListener('playing', () => window.incomingSounds++, { once: true });
        return play.call(this);
      };
    });
    await page.goto(origin + '/messages', { waitUntil: 'domcontentloaded' });
    await text('Hello there').click();
    await text('Offline').waitFor();
    const second = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await second.addInitScript((t) => sessionStorage.setItem('silm.session.v1', t), viewer);
    await second.goto(origin + '/profile', {
      waitUntil: 'domcontentloaded',
      timeout: 90000,
    });
    await text('Online').waitFor();
    await second.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await text('Offline').waitFor();
    await second.close();
    console.log('Authorized presence join and leave passed');
    await text('Hello there').waitFor();
    await call(viewer, 'POST', base + '/typing', { typing: true });
    await text('Typing…').waitFor();
    await deliver('Incoming message');
    await text('Incoming message').waitFor();
    await page.waitForFunction(() => window.incomingSounds === 1, null, { timeout: 6000 });
    console.log('One incoming sound played');
    const input = page.getByPlaceholder('Write a message…');
    await input.fill('Delivered once');
    await page.route(
      '**' + base + '/messages',
      async (route) => {
        if (route.request().method() !== 'POST') return route.continue();
        await route.fetch();
        await route.abort();
      },
      { times: 1 },
    );
    await label('Send message').click();
    await page
      .getByText(/Refresh/)
      .last()
      .waitFor();
    await label('Send message').click();
    await label('Sending message').waitFor({ state: 'hidden' });
    await text('Delivered once').waitFor();
    const rows = await call(viewer, 'GET', base + '/messages');
    assert.equal(rows.length, 3);
    assert.ok(rows[1].read_at);
    await call(viewer, 'PUT', base + '/read', { message_id: rows[0].id });
    await page
      .getByText(/· Read/)
      .last()
      .waitFor();
    assert.equal(await page.evaluate(() => window.incomingSounds), 1);
    await text('Incoming message').click({ delay: 700 });
    await text('Reply').click();
    assert.equal(await input.inputValue(), '');
    await label('Cancel reply').waitFor();
    await input.fill('Linked answer');
    await label('Send message').click();
    await label('Sending message').waitFor({ state: 'hidden' });
    const [answer] = await call(viewer, 'GET', base + '/messages');
    assert.equal(answer.body, 'Linked answer');
    assert.equal(answer.reply_to.body, 'Incoming message');
    await label('Go to original message').click();
    await page.getByTestId('reply-target').waitFor();
    console.log('Separate reply preview, persisted link and highlighted original passed');
    console.log('Live message, retry, typing and reads passed');
    let release;
    const held = new Promise((resolve) => {
      release = resolve;
    });
    await page.route(
      '**' + base + '/messages',
      async (route) => {
        await held;
        await route.continue();
      },
      { times: 1 },
    );
    await input.fill('Queue first');
    await label('Send message').click();
    await input.fill('Queue second');
    await label('Send message').click();
    await text('Queue first').waitFor({ timeout: 2000 });
    await text('Queue second').waitFor({ timeout: 2000 });
    release();
    await label('Sending message').waitFor({ state: 'hidden' });
    const latest = await call(viewer, 'GET', base + '/messages');
    assert.deepEqual(
      latest.slice(0, 2).map((item) => item.body),
      ['Queue second', 'Queue first'],
    );
    await text('Queue second').click({ delay: 700 });
    page.once('dialog', (dialog) => dialog.accept());
    const deleted = page.waitForResponse(
      (r) => r.url().endsWith('/messages/' + latest[0].id) && r.request().method() === 'DELETE',
    );
    await text('Delete for everyone').click();
    assert.ok((await deleted).ok());
    await text('Queue second').waitFor({ state: 'hidden' });
    console.log('Instant queued messages, ordering and delete for everyone passed');
    await input.blur();
    await page.waitForFunction(
      () =>
        document.querySelector('[aria-label="Add photo"]')?.getAttribute('aria-disabled') !==
        'true',
    );
    const buffer = await page.screenshot({ clip: { x: 0, y: 0, width: 80, height: 144 } });
    const picking = page.waitForEvent('filechooser', { timeout: 12000 }).catch(() => null);
    await label('Add photo').click({ timeout: 8000 });
    const picker = await picking;
    assert.ok(picker);
    const uploaded = page.waitForResponse(
      (r) => r.url().endsWith(base + '/messages') && r.request().method() === 'POST',
    );
    await picker.setFiles({ name: 'chat.png', mimeType: 'image/png', buffer });
    assert.ok((await uploaded).ok());
    await label('View full photo').click();
    await label('Full screen photo').waitFor();
    await require('./swipe.cjs')(page, false);
    await label('Full screen photo').waitFor({ state: 'hidden' });
    await label('Back to messages').click();
    const searched = page.waitForResponse(
      (r) => r.url().includes('/conversations?q=' + encodeURIComponent(peer.name)) && r.ok(),
    );
    await label('Search people').fill(peer.name);
    await searched;
    const archived = page.waitForResponse((r) => r.url().endsWith(base + '/archive'), {
      timeout: 10000,
    });
    page.once('dialog', (dialog) => dialog.accept());
    await label('Open chat with ' + peer.name).click({ delay: 800 });
    await text('Archive chat').click();
    assert.ok((await archived).ok());
    await text('No conversations yet.').waitFor();
    assert.equal((await call(token, 'GET', '/conversations')).length, 0);
    console.log('Photo, search and archive passed');
  } catch (e) {
    console.error(e.message.slice(-380), (await page.locator('body').innerText()).slice(-240));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
run();
