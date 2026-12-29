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
    const token = process.env.SILM_TEST_TOKEN;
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
    await text('Load more').click();
    await page
      .getByText(/Bookmark 20/)
      .first()
      .waitFor();
    console.log('Home preview requests, failure retry and pagination passed');
    await label('Like post').click();
    await label('Unlike post').waitFor();
    await page
      .getByText(/Bookmark 20/)
      .first()
      .waitFor();
    await label('Unlike post').click();
    await label('Unlike post').waitFor({ state: 'hidden' });
    await text('Following').click();
    await text('Your circle is getting started').waitFor();
    await text('For you').click();
    await text('Follow').click();
    await text('Unfollow').click();
    await text('Follow').click();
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
      await label(on).click();
      await label(off).waitFor();
      assert.equal((await get('/posts/' + first.id))[key], true);
      await label(off).click();
      await label(off).waitFor({ state: 'hidden' });
      await page.waitForFunction(
        () => document.querySelectorAll('[aria-label="Like post"]').length === 20,
      );
      assert.equal((await get('/posts/' + first.id))[key], false);
    }
    console.log('Follow, filters, like, save, repost and undo passed');
    await page.context().grantPermissions(['clipboard-write', 'clipboard-read']);
    const shared = page.waitForResponse(
      (r) => r.url().endsWith('/shares') && r.request().method() === 'POST',
    );
    await label('Share post').click();
    assert.ok((await shared).ok());
    assert.ok(
      (await page.evaluate(() => navigator.clipboard.readText())).includes(
        'silm://post/' + first.id,
      ),
    );
    await label('Comments').click();
    await label('Write a comment').fill('QA home comment');
    await label('Post comment').click();
    await text('QA home comment').waitFor();
    assert.equal((await get('/posts/' + first.id + '/comments'))[0].body, 'QA home comment');
    console.log('Comment persisted and opened detail');
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e.message.slice(-500));
  process.exitCode = 1;
});
