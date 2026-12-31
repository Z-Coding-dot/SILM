const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.setDefaultTimeout(45000);
    const text = (s) => page.getByText(s, { exact: true }).filter({ visible: true }).first();
    const label = (s) => page.getByLabel(s, { exact: true }).filter({ visible: true }).first();
    const api = 'http://127.0.0.1:18118/api/v1';
    const token = process.env.KARAKTAR_TEST_TOKEN;
    const get = async (path) =>
      (
        await (
          await page.request.get(api + path, {
            headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
          })
        ).json()
      ).data;
    await page.addInitScript((t) => sessionStorage.setItem('silm.session.v1', t), token);
    const loaded = ['/stories', '/reels', '/conversations/unread'].map((path) =>
      page.waitForResponse((r) => r.url() === api + path && r.status() === 200, { timeout: 90000 }),
    );
    await page.route('**/feed?filter=for-you', (r) => r.abort(), { times: 1 });
    await page.goto('http://localhost:18117', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await Promise.all(loaded);
    await text('Could not load items. Try again.').click();
    await label('Like post').waitFor();
    const refreshed = ['/feed?filter=for-you', '/stories', '/reels', '/conversations/unread'].map(
      (path) => page.waitForResponse((r) => r.url() === api + path && r.ok()),
    );
    // RN Web discards the native gesture. Exercise the actual bound callback in the QA build.
    await label('Like post').evaluate((node) => {
      let fiber = node[Object.keys(node).find((k) => k.startsWith('__reactFiber'))];
      while (fiber) {
        const control = fiber.memoizedProps?.refreshControl;
        if (control?.props?.onRefresh) {
          control.props.onRefresh();
          return;
        }
        fiber = fiber.return;
      }
      throw new Error('No Home refresh control found');
    });
    await Promise.all(refreshed);
    console.log('Home refresh callback reloaded all four endpoints');
    await text('Load more').click();
    await page
      .getByText(/Bookmark 20/)
      .first()
      .waitFor();
    const caption = text('Bookmark 0');
    const appearance = await caption.evaluate((node) => [
      parseFloat(getComputedStyle(node).fontSize),
      Number(getComputedStyle(node).fontWeight),
    ]);
    assert.ok(appearance[0] === 17 && appearance[1] >= 700);
    assert.ok((await caption.boundingBox()).y < (await label('Like post').boundingBox()).y);
    for (const [body, dir, align] of [
      ['Bookmark 0', 'ltr', 'left'],
      ['🌿 ۱۴۰۵ سلام دنیا!', 'rtl', 'right'],
      ['مرحبا بكم في Karaktar', 'rtl', 'right'],
      ['Hello کابل', 'ltr', 'left'],
    ]) {
      assert.deepEqual(
        await text(body).evaluate((node) => [
          getComputedStyle(node).direction,
          getComputedStyle(node).textAlign,
        ]),
        [dir, align],
      );
    }
    console.log('Dari, Arabic and mixed caption alignment passed');
    let visits = 0;
    page.on('request', (r) => {
      if (r.url() === api + '/feed?filter=for-you') visits++;
    });
    await label('Profile').click();
    await text('Edit profile').waitFor();
    await label('Home').click();
    await text('Bookmark 20').waitFor({ timeout: 5000 });
    assert.equal(visits, 0);
    console.log('Bold caption, action order, tab reuse and pagination passed');
    let release;
    const held = new Promise((resolve) => {
      release = resolve;
    });
    await page.route(
      '**/posts/*/like',
      async (route) => {
        await held;
        await route.continue();
      },
      { times: 1 },
    );
    await label('Like post').click();
    await label('Unlike post').waitFor({ timeout: 1500 });
    release();
    await label('Unlike post').waitFor();
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll('[data-testid="like-heart"]')].filter(
          (n) => Number(getComputedStyle(n).opacity) > 0.4,
        ).length === 1,
      null,
      { timeout: 3000 },
    );
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll('[data-testid="like-heart"]')].every(
          (n) => Number(getComputedStyle(n).opacity) === 0,
        ),
      null,
      { timeout: 3000 },
    );
    console.log('Single centered heart appeared and faded');
    await page
      .getByText(/Bookmark 20/)
      .first()
      .waitFor();
    await label('Unlike post').click();
    await label('Unlike post').waitFor({ state: 'hidden' });
    await text('Following').click();
    await text('Your circle is getting started').waitFor();
    await text('For you').click();
    for (const [action, method] of [
      ['Follow', 'PUT'],
      ['Unfollow', 'DELETE'],
      ['Follow', 'PUT'],
    ]) {
      const confirmed = page.waitForResponse(
        (r) => r.url().endsWith('/follow') && r.request().method() === method,
      );
      await text(action).click();
      assert.ok((await confirmed).ok());
    }
    await text('Follow').waitFor({ state: 'hidden' });
    await text('Following').click();
    await label('Like post').waitFor();
    const [first] = await get('/feed?filter=following');
    assert.equal(first.relationship, 'following');
    for (const [on, off, key] of [
      ['Like post', 'Unlike post', 'liked'],
      ['Bookmark post', 'Remove bookmark', 'saved'],
      ['Repost', 'Undo repost', 'reposted'],
    ]) {
      const endpoint =
        '/posts/' + first.id + '/' + { liked: 'like', saved: 'bookmark', reposted: 'repost' }[key];
      const applied = page.waitForResponse(
        (r) => r.url().endsWith(endpoint) && r.request().method() === 'PUT',
      );
      await label(on).click();
      await label(off).waitFor();
      assert.ok((await applied).ok(), endpoint);
      assert.equal((await get('/posts/' + first.id))[key], true, key);
      const undone = page.waitForResponse(
        (r) => r.url().endsWith(endpoint) && r.request().method() === 'DELETE',
      );
      await label(off).click();
      await label(off).waitFor({ state: 'hidden' });
      await page.waitForFunction(
        () => document.querySelectorAll('[aria-label="Like post"]').length === 20,
      );
      assert.ok((await undone).ok(), endpoint);
      assert.equal((await get('/posts/' + first.id))[key], false, key);
    }
    console.log('Follow, filters, like, save, repost and undo passed');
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
    const shared = page.waitForResponse(
      (r) => r.url().endsWith('/shares') && r.request().method() === 'POST',
    );
    await label('Share post').click();
    assert.ok((await shared).ok());
    assert.ok((await page.evaluate(() => window.testShare)).includes('karaktar://post/' + first.id));
    await label('Comments').click();
    await label('Close comments').waitFor();
    await label('Comment').waitFor();
    await text('Comments · 0').waitFor();
    await page.route(
      api + '/posts/' + first.id + '/comments',
      (r) => r.fulfill({ status: 422, json: { errors: { body: ['Check your comment.'] } } }),
      { times: 1 },
    );
    await label('Comment').fill('Rejected comment');
    await label('Send comment').click();
    await text('Check your comment.').waitFor();
    assert.ok(
      (await text('Check your comment.').boundingBox()).y >
        (await label('Comment').boundingBox()).y,
    );
    let releaseComment;
    const heldComment = new Promise((resolve) => {
      releaseComment = resolve;
    });
    await page.route(
      '**/posts/*/comments',
      async (r) => {
        await heldComment;
        await r.continue();
      },
      { times: 1 },
    );
    await label('Comment').fill('QA home comment');
    await text('Check your comment.').waitFor({ state: 'hidden' });
    await label('Send comment').click();
    await label('Sending reply').waitFor({ timeout: 1500 });
    assert.equal(await label('Comment').inputValue(), '');
    releaseComment();
    await label('Sending reply').waitFor({ state: 'hidden' });
    await page
      .getByText(/QA home comment/)
      .first()
      .waitFor();
    assert.equal((await get('/posts/' + first.id + '/comments'))[0].body, 'QA home comment');
    await label('Close comments').click();
    await label('Comments').waitFor();
    console.log('Post modal submission, validation and dismissal passed');
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e.message.slice(-500));
  process.exitCode = 1;
});
