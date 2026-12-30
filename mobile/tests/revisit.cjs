// Exercise real navigation, with local API fixtures and no account credentials.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  try {
    page.setDefaultTimeout(18000);
    await page.addInitScript(() => sessionStorage.setItem('silm.session.v1', 'revisit-test'));
    const users = ['Mine', 'Ada', 'Sam'].map((name) => ({
      name,
      id: name,
      username: name,
      handle: name,
      avatar: null,
    }));
    await page.addInitScript(() => {
      window.copies = [];
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (value) => window.copies.push(value) },
      });
    });
    const caption = 'A long caption with a hidden ending. '.repeat(5) + '\nسلام 👋';
    const requests = [];
    const time = new Date().toISOString();
    const row = (id, body, mine = false) => ({
      id,
      body,
      mine,
      attachments: [],
      created_at: time,
      read_at: null,
    });
    let release;
    await page.route('**/api/v1/**', async (r) => {
      const req = r.request();
      const path = new URL(req.url()).pathname.replace('/api/v1', '');
      requests.push(req.method() + ' ' + path);
      let data = [];
      if (path === '/feed')
        data = [
          {
            id: 'p',
            caption,
            author: users[1],
            created_at: time,
            images: [],
            likes: 0,
            comments: 0,
          },
        ];
      if (path === '/me') data = users[0];
      if (path === '/me/realtime') data = { key: null };
      if (path === '/search') data = { users: { items: users.slice(1) } };
      if (path === '/conversations')
        data =
          req.method() === 'POST'
            ? { id: req.postDataJSON().peer_id }
            : users.slice(1).map((peer) => ({
                id: peer.id,
                peer,
                updated_at: time,
                unread: 0,
                last_body: 'Hi',
              }));
      if (path.startsWith('/users/')) data = users.find((u) => path === '/users/' + u.id);
      if (path.endsWith('/messages'))
        data =
          req.method() === 'POST'
            ? row('sent', req.postDataJSON().body, true)
            : [row('old', 'Earlier ' + path.split('/')[2])];
      if (path === '/conversations/Sam/messages' && req.method() === 'POST')
        await new Promise((resolve) => {
          release = resolve;
        });
      await r.fulfill({ json: { data, meta: { next_cursor: null } } });
    });
    const label = (name) => page.getByLabel(name, { exact: true }).filter({ visible: true }).last();
    const open = async (name) => {
      await label('Open chat with ' + name).click();
      await page
        .getByText('Earlier ' + name, { exact: true })
        .last()
        .waitFor();
    };
    const back = async () => {
      await label('Back to messages').click();
      await label('Search people').waitFor();
    };
    const input = page.getByPlaceholder(/Write a message/).last();
    await page.goto('http://localhost:18117/', { waitUntil: 'domcontentloaded', timeout: 120000 });
    const copied = page.getByText('Copied', { exact: true }).last();
    const copies = () => page.evaluate(() => window.copies);
    const preview = page.getByText(/^A long caption/).first();
    await preview.waitFor({ timeout: 60000 });
    assert.ok((await preview.innerText()).endsWith('…'));
    const rect = await preview.boundingBox();
    await page.mouse.move(rect.x + 3, rect.y + 14);
    await page.mouse.down();
    await page.mouse.move(rect.x + 105, rect.y + 14, { steps: 8 });
    await page.waitForTimeout(550);
    await page.mouse.up();
    assert.ok(await page.evaluate(() => window.getSelection().toString().length > 0));
    assert.deepEqual(await copies(), []);
    await preview.click({ delay: 650 });
    await copied.waitFor();
    assert.deepEqual(await copies(), [caption]);
    await copied.waitFor({ state: 'hidden' });
    await label('See more from Ada').click();
    await page
      .getByText(/سلام 👋/)
      .last()
      .click({ delay: 650 });
    await copied.waitFor();
    assert.deepEqual(await copies(), [caption, caption]);
    await label('Close description').click();
    console.log('Partial selection, complete preview and reader copy, and toast passed');
    await label('Messages').click({ timeout: 60000 });
    await label('Message Ada').waitFor();
    await open('Ada');
    await page.getByText('Earlier Ada', { exact: true }).last().click({ delay: 650 });
    await copied.waitFor();
    assert.equal((await copies()).at(-1), 'Earlier Ada');
    await input.fill('Unsent\nسلام');
    await back();
    await open('Sam');
    assert.equal(await input.inputValue(), '');
    await input.fill('Other draft');
    await back();
    await open('Ada');
    assert.equal(await input.inputValue(), 'Unsent\nسلام');
    await label('Send message').click();
    await page.getByText('Unsent سلام', { exact: true }).last().waitFor();
    await page.getByLabel('Sending message').waitFor({ state: 'hidden' });
    await page.getByText('Unsent سلام', { exact: true }).last().click({ delay: 650 });
    assert.equal((await copies()).at(-1), 'Unsent\nسلام');
    console.log('Incoming and outgoing copy preserved text and newlines');
    await back();
    await open('Ada');
    assert.equal(await input.inputValue(), '');
    await page.getByText('Unsent سلام', { exact: true }).last().waitFor();
    await back();
    await open('Sam');
    assert.equal(await input.inputValue(), 'Other draft');
    await label('Send message').click();
    await label('Sending message').waitFor();
    await input.fill('Keep this next');
    await back();
    release();
    await open('Sam');
    await page.getByText('Other draft', { exact: true }).last().waitFor();
    assert.equal(await input.inputValue(), 'Keep this next');
    await back();
    await label('Go back').click();
    await label('Messages').waitFor();
    for (const [path, n] of Object.entries({
      'GET /feed': 1,
      'GET /stories': 1,
      'GET /reels': 1,
      'GET /search': 1,
      'GET /users/Ada': 1,
      'GET /users/Sam': 1,
      'POST /conversations': 2,
      'GET /conversations/Ada/messages': 1,
      'GET /conversations/Sam/messages': 1,
      'POST /conversations/Ada/messages': 1,
      'PUT /conversations/Ada/read': 1,
    })) {
      assert.equal(requests.filter((v) => v === path).length, n, path);
    }
    await page.evaluate(() => {
      const now = Date.now;
      Date.now = () => now() + 360000;
    });
    await label('Messages').click();
    await open('Sam');
    assert.equal(await input.inputValue(), 'Keep this next');
    console.log(
      'Draft isolation, reopen, send, history, read receipt and home request counts passed',
    );
  } catch (e) {
    console.log((await page.locator('body').innerText()).slice(-350));
    throw e;
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e.message.slice(0, 450));
  process.exitCode = 1;
});
