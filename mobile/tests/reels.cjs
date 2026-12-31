const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const url = 'http://localhost:18117';
const api = 'http://127.0.0.1:18118/api/v1';
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(45000);
  const text = (s) => page.getByText(s, { exact: true }).filter({ visible: true }).last();
  const token = process.env.KARAKTAR_TEST_TOKEN;
  page.on('pageerror', (e) => console.log(e.message.slice(0, 190)));
  try {
    await page.addInitScript((t) => sessionStorage.setItem('silm.session.v1', t), token);
    page.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 105));
    });
    page.setDefaultTimeout(22000);
    const call = async (method, path, data) => {
      const r = await page.request.fetch(api + path, {
        method,
        data,
        headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
      });
      assert.ok(r.ok(), path + ' ' + r.status());
      return (await r.json()).data;
    };
    const label = (name) => page.getByLabel(name, { exact: true }).filter({ visible: true }).last();

    const clip = require('node:child_process').execFileSync('ffmpeg', [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=c=red:s=144x256:r=24',
      '-t',
      '2',
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      'frag_keyframe+empty_moov',
      '-f',
      'mp4',
      'pipe:1',
    ]);

    const response = await page.request.post(api + '/media/videos', {
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
      multipart: {
        purpose: 'reel',
        file: { name: 'clip.mp4', mimeType: 'video/mp4', buffer: clip },
      },
    });
    assert.equal(response.status(), 202);
    const { data } = await response.json();
    const reel = await call('POST', '/reels', {
      video_id: data.id,
      client_id: require('node:crypto').randomUUID(),
      caption: 'QA video',
    });
    await page.route('**/api/v1/reels/' + reel.id, (r) => r.abort(), { times: 1 });
    await page.goto(url + '/reels/' + reel.id, { waitUntil: 'domcontentloaded' });
    await text('Could not load items. Try again.').click();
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
    console.log('Reel video processing, cover and publication passed');
    for (const [on, off, prop] of [
      ['Like Reel', 'Unlike Reel', 'liked'],
      ['Save', 'Remove bookmark', 'saved'],
      ['Repost', 'Undo repost', 'reposted'],
    ]) {
      const suffix = { liked: 'like', saved: 'bookmark', reposted: 'repost' }[prop];
      const confirmed = page.waitForResponse(
        (r) =>
          r.request().method() === 'PUT' && r.url().endsWith('/reels/' + reel.id + '/' + suffix),
      );
      await label(on).click();
      await label(off).waitFor();
      if (prop === 'liked') {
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
        console.log('Reel heart appeared and faded');
      }
      assert.ok((await confirmed).ok());
      assert.equal((await call('GET', '/reels/' + reel.id))[prop], true);
    }
    await label('View Reel likes').click();
    await text('Done').click();
    const shared = page.waitForResponse(
      (r) => r.url().endsWith('/shares') && r.request().method() === 'POST',
    );
    await label('Share').click();
    assert.ok((await shared).ok());
    assert.ok((await page.evaluate(() => window.testShare)).endsWith('karaktar://reels/' + reel.id));
    await page.route('**/reels/' + reel.id + '/comments', (r) => r.abort(), { times: 1 });
    await label('Comments').click();
    await text('Could not load items. Try again.').click();
    await text('Start the conversation.').waitFor();
    console.log('Reel retry, likes list, share and comment retry passed');
    await label('Reel comment').fill('QA reel reply');
    await label('Reel comment').press('Enter');
    assert.ok((await label('Reel comment').inputValue()).endsWith('\n'));
    await label('Post comment').click();
    await label('Like comment').click();
    await label('Unlike comment').click();
    await label('Like comment').waitFor();
    assert.equal(await text('Reply').count(), 0);
    await text('QA reel reply').click({ delay: 850 });
    await text('Reply').click();
    await label('Post comment').click();
    await text('Comments · 2 ×').waitFor();
    await label('Sending reply').waitFor({ state: 'hidden' });
    const replies = await call('GET', '/reels/' + reel.id + '/comments');
    assert.equal(replies[0].parent_id, replies[1].id);
    assert.equal(await text('Edit comment').count(), 0);
    await text('QA reel reply').click({ delay: 850 });
    await text('Edit comment').click();
    await label('Edit comment text').fill('Updated test');
    await text('Save comment').click();
    await label('Edit comment text').waitFor({ state: 'hidden' });
    await page.getByLabel('Dismiss comment actions').waitFor({ state: 'hidden' });
    await page
      .getByText(/Updated test/)
      .first()
      .waitFor();
    await text('Updated test').click({ delay: 850 });
    await text('Delete comment').click();
    await text('Confirm delete').click();
    await label('Close comments').click();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await label('Unlike Reel').waitFor();
    await label('Remove bookmark').click();
    await label('Save').waitFor();
    await label('Undo repost').click();
    await label('Repost').waitFor();
    await label('Unlike Reel').click();
    await label('Like Reel').waitFor();
    await page
      .getByLabel(/^(Play|Pause) reel$/)
      .last()
      .dblclick();
    await label('Unlike Reel').waitFor();
    await label('Unlike Reel').click();
    await label('Like Reel').waitFor();
    console.log('Reel actions, comments, reload and undo passed');
    await label('More reel options').click();
    await text('Edit reel').click();
    await label('Edit reel caption').fill('QA edited');
    await text('Save changes').click();
    await text('QA edited').waitFor();
    await label('More reel options').click();
    const other = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await other.addInitScript(
      (t) => sessionStorage.setItem('silm.session.v1', t),
      process.env.KARAKTAR_VIEWER_TOKEN,
    );
    await other.goto(url + '/reels/' + reel.id, { waitUntil: 'domcontentloaded' });
    const button = (name) => other.getByText(name, { exact: true }).last();
    await button('Follow').click();
    await button('Following').click();
    await button('Follow').waitFor();
    await other.getByLabel('More reel options').click();
    await button('Interested').click();
    const check = async () =>
      (
        await (
          await other.request.get(api + '/reels/' + reel.id, {
            headers: { Authorization: 'Bearer ' + process.env.KARAKTAR_VIEWER_TOKEN },
          })
        ).json()
      ).data;
    await other.waitForFunction(() => !document.querySelector('[aria-label="Close reel options"]'));
    await other.getByLabel('More reel options').click();
    await button('Undo interested').waitFor();
    assert.equal((await check()).interest, 'more');
    await button('Report reel').click();
    const reported = other.waitForResponse(
      (r) => r.url().endsWith('/reports') && r.request().method() === 'POST',
    );
    await button('Save report').click();
    assert.ok((await reported).ok());
    assert.equal((await check()).reported, true);
    await other.close();
    console.log('Viewer follow, unfollow, interest and report passed');
    await text('Delete reel').click();
    const removed = page.waitForResponse(
      (r) => r.request().method() === 'DELETE' && r.url().endsWith(reel.id),
    );
    await text('Delete permanently').click();
    assert.ok((await removed).ok());
    console.log('Reel edit and delete passed');
  } catch (e) {
    console.log(
      await page
        .locator('[aria-label]')
        .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('aria-label')).slice(-12)),
    );
    await page.screenshot({ path: '.expo/reels-failure.png' });
    console.error(e.message.slice(-450), (await page.locator('body').innerText()).slice(-355));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
run();
