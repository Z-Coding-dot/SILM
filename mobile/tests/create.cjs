const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const url = 'http://localhost:18117';
const api = 'http://127.0.0.1:18118/api/v1';
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(45000);
  const text = (s) => page.getByText(s, { exact: true }).filter({ visible: true }).last();
  const token = process.env.SILM_TEST_TOKEN;
  try {
    await page.addInitScript((t) => sessionStorage.setItem('silm.session.v1', t), token);
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 150000 });
    await text('Your circle is getting started').waitFor();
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

    const pick = async (target, files) => {
      const [picker] = await Promise.all([page.waitForEvent('filechooser'), target.click()]);
      await picker.setFiles(files);
    };
    const img = async (w) => ({
      name: 'crop' + w + '.png',
      mimeType: 'image/png',
      buffer: await page.screenshot({ clip: { x: 0, y: 0, width: w, height: 144 } }),
    });
    await label('Create').click();
    await text('Share').click();
    await text('Write a caption or choose a photo before sharing.').waitFor();
    await label('Post caption').fill('QA text post');
    await text('Share').click();
    await label('Like post').waitFor();
    await page
      .getByText(/QA text post/)
      .first()
      .waitFor();
    assert.equal((await call('GET', '/me/posts'))[0].caption, 'QA text post');
    console.log('Text-only publication passed');
    await label('Create').click();
    await pick(text('Add a photo'), [await img(128), await img(160)]);
    await label('Remove photo').click();
    await pick(text('Add a photo'), [await img(175)]);
    for (const step of ['Zoom in', 'Zoom out', 'Reset crop']) await label(step).click();
    await label('Post caption').fill('QA carousel');
    await text('Add a location').click();
    await label('City or place').fill('Kabul');
    await text('Use Kabul').click();
    await text('Followers').click();
    let count = 0;
    page.on('request', (r) => {
      if (r.url() === api + '/media' && r.method() === 'POST') count++;
    });
    await page.route('**/api/v1/posts', (r) =>
      r.request().method() === 'POST' ? r.abort() : r.continue(),
    );
    await text('Share with your community').click();
    await text('Unable to connect. Check your connection and try again.').waitFor();
    await page.unroute('**/api/v1/posts');
    await text('Share').click();
    await page.getByLabel('Like post', { exact: true }).nth(1).waitFor();
    await page
      .getByText(/QA carousel/)
      .first()
      .waitFor();
    assert.equal(count, 2);
    const [post] = await call('GET', '/me/posts');
    assert.equal(post.images.length, 2);
    assert.equal(post.place, 'Kabul');
    assert.equal(post.audience, 'Followers');
    console.log('Crop, photo removal, location, audience, multi-image retry passed');
    await label('Create').click();
    await text('Video reel').click();
    await text('Share').click();
    await text('Select a video up to 100 seconds long.').waitFor();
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
    await pick(text('Choose a video'), { name: 'test.mp4', mimeType: 'video/mp4', buffer: clip });
    await label('Choose Reel cover image').waitFor();
    await text('Share').click();
    await text('Choose a cover photo for this Reel.').waitFor();
    await pick(label('Choose Reel cover image'), await img(144));
    await label('Reel caption').fill('QA video');
    await text('Share').click();
    await page.waitForURL('**/reels/*', { timeout: 40000 });
    const [reel] = await call('GET', '/reels');
    assert.equal(reel.caption, 'QA video');
    assert.ok(reel.durationMs <= 100000);
    console.log('Reel video processing, cover and publication passed');
    for (const [on, off, prop] of [
      ['Like Reel', 'Unlike Reel', 'liked'],
      ['Save', 'Remove bookmark', 'saved'],
      ['Repost', 'Undo repost', 'reposted'],
    ]) {
      await label(on).click();
      await label(off).waitFor();
      assert.equal((await call('GET', '/reels/' + reel.id))[prop], true);
    }
    await label('Comments').click();
    await label('Reel comment').fill('QA reel reply');
    await label('Post comment').click();
    await label('Like comment').click();
    await label('Unlike comment').click();
    await label('Like comment').waitFor();
    await text('Reply').click();
    await label('Post comment').click();
    await text('Comments · 2 ×').waitFor();
    const replies = await call('GET', '/reels/' + reel.id + '/comments');
    assert.equal(replies[0].parent_id, replies[1].id);
    await label('Close comments').click();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await label('Unlike Reel').waitFor();
    await label('Remove bookmark').click();
    await label('Save').waitFor();
    await label('Undo repost').click();
    await label('Repost').waitFor();
    await label('Unlike Reel').click();
    await label('Like Reel').waitFor();
    console.log('Reel actions, comments, reload and undo passed');
    await label('More reel options').click();
    await text('Edit reel').click();
    await label('Edit reel caption').fill('QA edited');
    await text('Save changes').click();
    await text('QA edited').waitFor();
    await label('More reel options').click();
    await text('Delete reel').click();
    const removed = page.waitForResponse(
      (r) => r.request().method() === 'DELETE' && r.url().endsWith(reel.id),
    );
    await text('Delete permanently').click();
    assert.ok((await removed).ok());
    console.log('Reel edit and delete passed');
  } catch (e) {
    console.error(e.message.slice(-450), (await page.locator('body').innerText()).slice(-355));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
run();
