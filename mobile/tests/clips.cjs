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
    await page.addInitScript(
      ([a, b]) =>
        sessionStorage.setItem(
          'silm.session.v1',
          location.pathname === '/profile' || location.pathname === '/reels' ? a : b,
        ),
      [token, viewer],
    );
    const me = await call(token, 'GET', '/me');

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

    const failGet = async (pattern) =>
      page.route('**/api/v1' + pattern, (r) =>
        r.request().method() === 'GET' ? r.abort() : r.continue(),
      );
    const resume = (pattern) => page.unroute('**/api/v1' + pattern);

    const [first] = await call(token, 'GET', '/stories');
    const mode = process.env.KARAKTAR_MEDIA || 'all';
    if (mode === 'all' || mode === 'stories') {
      await visit('/');
      await fail('/stories/' + first.id);
      await page
        .getByLabel('View ' + me.name.split(' ')[0] + "'s story", { exact: true })
        .first()
        .click();
      await click('Story unavailable. Try again.');
      await text('Story 0').waitFor();
      await label('Next story').click();
      await text('Story 1').waitFor();
      await label('Previous story').click();
      await text('Story 0').waitFor();
      await click('Reply to ' + me.name);
      await label('Story reply').fill('Story from keyboard');
      await label('Story reply').press('Enter');
      assert.ok((await label('Story reply').inputValue()).endsWith('\n'));
      await label('Send reply').click();
      await text('Reply sent').waitFor();
      console.log('Story retry, next, previous and multiline reply passed');
      await require('./swipe.cjs')(page,false);
      await page.waitForURL(origin + '/');
      await text('For you').waitFor();
      await fail('/stories/' + first.id + '/view');
      await visit('/stories/' + first.id);
      await click('View could not be saved. Try again. Retry');
      await text('Story 0').waitFor();
      console.log('View receipt retry passed');
    }
    if (mode === 'all' || mode === 'clips') {
      await visit('/profile');
      await click('Saved');
      await click('More reels');
      await page.waitForFunction(
        () => document.querySelectorAll('[aria-label^="Play reel by "]').length === 13,
      );
      console.log('Saved Reel pagination passed');
      await failGet('/reels?cursor=*');
      await visit('/reels');
      await text('Clip 0').waitFor();
      await page.mouse.move(180, 400);
      const bottom = async () => page.mouse.wheel(0, 850);
      for (let i = 0; i < 25 && !(await text(retry).isVisible()); i++) {
        await bottom();
        await page.waitForTimeout(500);
      }
      console.log('Visible reel nodes', await page.getByText(/^Clip [0-9]+$/).allTextContents());
      await text(retry).waitFor({ timeout: 10000 });
      await resume('/reels?cursor=*');
      const loaded = page.waitForResponse(
        (r) => r.url().includes('/reels?cursor=') && r.status() === 200,
      );
      await click(retry);
      assert.equal((await (await loaded).json()).data.length, 1);
      await bottom();
      await text('Clip 12').waitFor();
      console.log('Reel feed automatic pagination, error and retry passed');
    }
  } catch (e) {
    console.error(e.message.slice(-380), (await page.locator('body').innerText()).slice(-240));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
run();
