// Run against local Metro with simulated browser keyboard and mocked posts.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.setDefaultTimeout(13000);
    page.on('pageerror', (e) => console.error(e.message.slice(0, 150)));
    await page.addInitScript(() => sessionStorage.setItem('silm.session.v1', 'qa'));
    const author = { id: 'author', name: 'Test', username: 'test', handle: 'test', avatar: null };
    const post = {
      id: '1',
      author,
      created_at: new Date().toISOString(),
      caption: 'Post',
      place: 'Kabul',
      images: [],
      likes: 0,
      comments: 0,
    };
    const clip = require('node:child_process').execFileSync('ffmpeg', [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=s=144x256:r=24:d=2',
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
    const reel = {
      ...post,
      creator: author,
      caption: 'Short description',
      place: 'Herat',
      videoUri: 'data:video/mp4;base64,' + clip.toString('base64'),
      thumbnailUri: '',
      hashtags: [],
      audioTitle: '',
      views: 0,
      durationMs: 5000,
    };
    await page.route('**/api/v1/**', (route) => {
      const path = new URL(route.request().url()).pathname.replace('/api/v1', '');
      const data =
        {
          '/me': author,
          '/me/realtime': { key: null },
          '/feed': [post],
          '/posts/1': post,
          '/reels': [reel],
          '/reels/1': reel,
        }[path] ?? [];
      return route.fulfill({ json: { data, meta: { next_cursor: null } } });
    });
    const label = (name) =>
      page.getByLabel(name, { exact: true }).and(page.locator(':not([inert] *)')).first();
    await page.goto('http://localhost:18117', { waitUntil: 'domcontentloaded', timeout: 150000 });
    for (const [field, button] of [
      ['Comment', 'Send comment'],
      ['Reel comment', 'Post comment'],
    ]) {
      if (field === 'Reel comment')
        await page.goto('http://localhost:18117/reels/1', { waitUntil: 'domcontentloaded' });
      const isReel = field === 'Reel comment';
      const location = page.getByText(isReel ? 'Herat' : 'Kabul', { exact: true }).first();
      await location.waitFor({ state: 'visible' });
      const authorBox = await page
        .getByText(isReel ? '@test' : 'Test', { exact: true })
        .first()
        .boundingBox();
      const placeBox = await location.boundingBox();
      assert.ok(placeBox.y > authorBox.y && placeBox.y < authorBox.y + authorBox.height + 10);
      await label('Comments').click();
      if (isReel) {
        await label(field).waitFor({ state: 'visible' });
        await label('Close comments').click();
        await label(field).waitFor({ state: 'hidden' });
        await page.waitForFunction(() => document.querySelector('video')?.currentTime > 0);
        await label('Open reel description and comments').click();
        const profile = label('Open profile of Test');
        await profile.waitFor({ state: 'visible' });
        await profile.click({ trial: true });
        const elements = [
          profile,
          page.locator('video:visible').last(),
          page.getByText('Short description', { exact: true }).last(),
          page.getByText('Comments · 0', { exact: true }).last(),
        ];
        let lastY = -1;
        for (const item of elements) {
          const box = await item.boundingBox();
          assert.ok(box && box.y > lastY, JSON.stringify(box));
          lastY = box.y;
        }
      }
      const input = label(field);
      await input.click();
      await input.fill('First line\nSecond line\nThird line\nFourth line');
      for (const height of [460, 350, 844]) {
        await page.evaluate((h) => {
          Object.defineProperty(window.visualViewport, 'height', { configurable: true, value: h });
          window.visualViewport.dispatchEvent(new Event('resize'));
        }, height);
        await page.waitForFunction((h) => {
          const rect = document.activeElement.getBoundingClientRect();
          return rect.top >= 0 && rect.bottom <= h && rect.bottom > h - 150;
        }, height);
        for (const control of [input, label(button)]) {
          const box = await control.boundingBox();
          assert.ok(box.y >= 0 && box.y + box.height <= height, JSON.stringify(box));
        }
      }
      console.log(field + ' and Send stayed visible with a multiline draft');
      await label('Close comments').click();
      await input.waitFor({ state: 'hidden' });
    }
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
