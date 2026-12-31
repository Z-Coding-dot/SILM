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
  try {
    await page.addInitScript((t) => sessionStorage.setItem('silm.session.v1', t), token);
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 150000 });
    await text('Your circle is getting started').waitFor();
    page.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 105));
    });
    page.setDefaultTimeout(45000);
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

    async function checkCenteredEditor(name) {
      const input = label(name);
      const layout = await input.evaluate((field) => {
        const box = field.getBoundingClientRect();
        const preview = field.parentElement.parentElement.getBoundingClientRect();
        return {
          offset: Math.abs(box.top + box.height / 2 - preview.top - preview.height / 2),
          alignment: getComputedStyle(field).textAlign,
          bottom: box.bottom,
        };
      });
      assert.ok(layout.offset < 2);
      assert.equal(layout.alignment, 'center');
      assert.ok(layout.bottom < (await text('Share story').boundingBox()).y);
    }
    await label('Create your story').click();
    await label('Close story creator').click();
    await label('Add to your story').click();
    await text('Share story').click();
    await text('Choose a photo before sharing.').waitFor();
    for (const title of ['Open photo library', 'Change photo']) {
      const buffer = await page.screenshot({ clip: { x: 0, y: 0, width: 80, height: 144 } });
      const [picker] = await Promise.all([page.waitForEvent('filechooser'), text(title).click()]);
      await picker.setFiles({ name: 'story.png', mimeType: 'image/png', buffer });
    }
    await label('Story caption').fill('Test story');
    await checkCenteredEditor('Story caption');
    let uploads = 0;
    page.on('request', (r) => {
      if (r.url() === api + '/media' && r.method() === 'POST') uploads++;
    });
    await page.route('**/api/v1/stories', (r) =>
      r.request().method() === 'POST' ? r.abort() : r.continue(),
    );
    await text('Share story').click();
    await text('Could not confirm publication. Tap Share to retry.').waitFor();
    await page.unroute('**/api/v1/stories');
    await text('Share story').click();
    await label('View your story').waitFor();
    assert.equal(uploads, 1);
    const stories = await call('GET', '/stories');
    assert.equal(stories.length, 1);
    assert.equal(stories[0].caption, 'Test story');
    assert.equal((await page.request.get(stories[0].image)).status(), 200);
    console.log('Story cancel, validation, pick, change, upload, retry and Home refresh passed');
    const id = stories[0].id;
    const viewer = await browser.newPage({ viewport: { width: 390, height: 844 } });
    viewer.setDefaultTimeout(45000);
    await viewer.addInitScript(
      (t) => sessionStorage.setItem('silm.session.v1', t),
      process.env.KARAKTAR_VIEWER_TOKEN,
    );
    const action = (name) => viewer.getByLabel(name, { exact: true }).last();
    const viewed = viewer.waitForResponse(
      (r) => r.url().endsWith('/view') && r.request().method() === 'PUT',
    );
    await viewer.goto('http://localhost:18117/stories/' + id, { waitUntil: 'domcontentloaded' });
    await viewer.getByText('Reply to ' + stories[0].author.name, { exact: true }).click();
    assert.ok((await viewed).ok());
    await action('Like story').click();
    await action('Unlike story').click();
    await action('Like story').waitFor();
    await action('Story reply').fill('A story reply');
    await action('Send reply').click();
    await viewer.getByText('Reply sent').waitFor();
    await require('./swipe.cjs')(viewer);
    await viewer.waitForURL((u) => !u.pathname.includes('/stories/'));
    assert.equal((await call('GET', '/conversations/unread')).unread, 1);
    console.log('Direct view, like, unlike and linked reply passed');
    await label('View your story').click();
    await label('Delete story').click();
    await text('Cancel').click();
    await label('Delete story').click();
    await text('Delete permanently').click();
    await label('Create your story').waitFor();
    assert.equal((await call('GET', '/stories')).length, 0);
    console.log('Owner cancel and deletion passed');
    await label('Create your story').click();
    await label('Write text story').click();
    await label('Story text').fill('سلام دنیا');
    await page.setViewportSize({ width: 360, height: 365 });
    await label('Story text').focus();
    await page.waitForFunction(() => {
      const r = document.querySelector('[aria-label="Story text"]').getBoundingClientRect();
      return r.top >= 0 && r.bottom <= innerHeight;
    });
    await checkCenteredEditor('Story text');
    await page.setViewportSize({ width: 390, height: 844 });
    await text('Share story').click();
    await label('View your story').waitFor();
    const [words] = await call('GET', '/stories');
    assert.equal(words.caption, 'سلام دنیا');
    assert.equal(words.image, null);
    assert.equal(words.video, null);
    await label('View your story').click();
    await text('سلام دنیا').waitFor();
    await label('Delete story').click();
    await text('Delete permanently').click();
    await label('Create your story').waitFor();
    console.log('Text posting, small viewport, viewing and deletion passed');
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
    await label('Create your story').click();
    const [videoPicker] = await Promise.all([
      page.waitForEvent('filechooser'),
      label('Choose story video').click(),
    ]);
    await videoPicker.setFiles({ name: 'video.mp4', mimeType: 'video/mp4', buffer: clip });
    await text('Change video').waitFor();
    await label('Story caption').fill('Video story');
    await checkCenteredEditor('Story caption');
    await text('Share story').click();
    await label('View your story').waitFor();
    const [published] = await call('GET', '/stories');
    assert.ok(published.duration_ms > 0 && published.video);
    assert.equal((await page.request.get(published.video)).status(), 200);
    await label('View your story').click();
    await page.locator('video').last().waitFor();
    await page.waitForFunction(() =>
      Array.from(document.querySelectorAll('video')).some((v) => v.currentTime > 0),
    );
    console.log('Video story upload, processing, authorization and playback passed');
  } catch (e) {
    console.error(e.message.slice(-420), (await page.locator('body').innerText()).slice(-300));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
run();
