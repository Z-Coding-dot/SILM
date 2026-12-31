// Run against local Metro. No real messages or account credentials are used.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const origin = 'http://localhost:18117';
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion });
      page.on('pageerror', (e) => console.error(e.message.slice(0, 150)));
      await page.addInitScript(() => sessionStorage.setItem('silm.session.v1', 'qa'));
      const captions = ['🌿 ۱۴۰۵ سلام دنیا!', 'مرحبا بكم في Karaktar', 'Hello کابل'];
      const person = { name: 'Test', username: 'test', handle: 'test', id: 'person', avatar: null };
      const posts = captions.map((caption, i) => ({
        id: String(i),
        author: person,
        caption,
        created_at: new Date().toISOString(),
        images: [],
        likes: 0,
        comments: 0,
      }));
      const sent = [];
      const ids = [];
      let release;
      let failMessage = false;
      let failComment = true;
      let finishLike;
      const hold = () =>
        new Promise((resolve) => {
          release = resolve;
        });
      const padding = async (input) =>
        assert.deepEqual(
          await input.evaluate((n) => [
            getComputedStyle(n).paddingLeft,
            getComputedStyle(n).paddingRight,
          ]),
          ['16px', '16px'],
        );
      await page.route('**/api/v1/**', async (r) => {
        const path = new URL(r.request().url()).pathname.replace('/api/v1', '');
        let data =
          path === '/feed'
            ? posts
            : path === '/me' || path === '/users/person'
              ? person
              : path === '/conversations'
                ? { id: 'chat' }
                : path === '/me/realtime'
                  ? { key: null }
                  : [];
        if (path === '/posts/0/like') {
          await new Promise((resolve) => {
            finishLike = resolve;
          });
          data = { active: true, count: 1 };
        }
        if (path === '/posts/0/comments' && r.request().method() === 'POST') {
          const { body, client_id } = r.request().postDataJSON();
          ids.push(client_id);
          await hold();
          if (failComment)
            return r.fulfill({
              status: 422,
              json: { errors: { body: ['Try this comment again.'] } },
            });
          data = {
            id: 'comment',
            body,
            author: person,
            likes: 0,
            created_at: new Date().toISOString(),
          };
        }
        if (path === '/conversations/chat/messages' && r.request().method() === 'POST') {
          const { body } = r.request().postDataJSON();
          sent.push(body);
          ids.push(r.request().postDataJSON().client_id);
          await hold();
          if (failMessage) return r.abort();
          data = {
            id: String(sent.length),
            body,
            mine: true,
            created_at: new Date().toISOString(),
            attachments: [],
          };
        }
        return r.fulfill({ json: { data, meta: { next_cursor: null } } });
      });
      await page.goto(origin, { waitUntil: 'domcontentloaded', timeout: 150000 });
      const text = (s) => page.getByText(s, { exact: true }).first();
      await text(captions[0]).waitFor({ timeout: 60000 });
      for (const [i, caption] of captions.entries()) {
        const style = await text(caption).evaluate((n) => {
          const s = getComputedStyle(n);
          return [s.direction, s.textAlign, s.fontSize];
        });
        assert.deepEqual(style, [i === 2 ? 'ltr' : 'rtl', i === 2 ? 'left' : 'right', '17px']);
      }
      console.log('Dari, Arabic and English layout passed');
      await text(captions[0]).evaluate((n) => {
        window.framesSeen = 0;
        const pill = document.querySelector('[data-testid="active-tab-background"]');
        const center = (element) => {
          const rect = element.getBoundingClientRect();
          return rect.x + rect.width / 2;
        };
        window.pillSamples = [];
        window.initialHeight = pill.getBoundingClientRect().height;
        window.initialWidth = pill.getBoundingClientRect().width;
        window.fromTab = center(document.querySelector('[aria-label="Home"]'));
        window.toTab = center(document.querySelector('[aria-label="Reels"]'));
        const start = () => {
          const end = performance.now() + 650;
          function sample() {
            window.pillSamples.push([
              center(pill),
              pill.getBoundingClientRect().width,
              pill.getBoundingClientRect().height,
            ]);
            for (let a = n; a; a = a.parentElement) {
              const opacity = Number(getComputedStyle(a).opacity);
              if (opacity > 0 && opacity < 1) {
                window.framesSeen++;
                break;
              }
            }
            if (performance.now() < end) requestAnimationFrame(sample);
          }
          sample();
        };
        document
          .querySelector('[aria-label="Reels"]')
          .addEventListener('click', start, { once: true });
      });
      await page.getByLabel('Reels', { exact: true }).first().click();
      await text('No Reels to show').waitFor({ timeout: 10000 });
      await page.waitForTimeout(550);
      const frames = await page.evaluate(() => window.framesSeen);
      console.log(reducedMotion, 'transition frames', frames);
      assert.equal(frames > 0, reducedMotion === 'no-preference');
      const { samples, from, to, width, height } = await page.evaluate(() => ({
        samples: window.pillSamples,
        from: window.fromTab,
        to: window.toTab,
        width: window.initialWidth,
        height: window.initialHeight,
      }));
      const peak = Math.max(...samples.map((s) => s[1]));
      const traveled = samples.some(([x]) => x > from + 1 && x < to - 1);
      console.log('Tab highlight', { from, to, peak, width, end: samples.at(-1) });
      assert.ok(Math.abs(samples.at(-1)[0] - to) < 1 && Math.abs(samples.at(-1)[1] - width) < 1);
      assert.equal(traveled, reducedMotion === 'no-preference');
      assert.ok(samples.every(([, , h]) => Math.abs(h - height) < 0.5));
      assert.equal(peak > width * 1.35, reducedMotion === 'no-preference');
      await page.getByLabel('Home', { exact: true }).first().click();
      await text(captions[0]).waitFor();
      if (reducedMotion === 'no-preference') {
        const comment = page.getByLabel('Write a comment', { exact: true }).first();
        await padding(comment);
        const single = (await comment.boundingBox()).height;
        await comment.fill('سلام دنیا');
        await comment.press('Enter');
        await comment.pressSequentially('Second line');
        assert.equal(await comment.inputValue(), 'سلام دنیا\nSecond line');
        assert.equal(await comment.evaluate((n) => getComputedStyle(n).direction), 'rtl');
        assert.ok((await comment.boundingBox()).height > single);
        await comment.fill('');
        assert.equal((await comment.boundingBox()).height, single);
        console.log('Multiline RTL comment and shrink passed');
        const sendComment = page.getByLabel('Post comment', { exact: true }).first();
        const pendingComment = page.getByLabel('Sending reply', { exact: true });
        const likeStarted = page.waitForRequest((r) => r.url().endsWith('/posts/0/like'));
        await page.getByLabel('Like post', { exact: true }).first().click();
        await likeStarted;
        for (const fail of [true, false]) {
          failComment = fail;
          await comment.fill('Inline response');
          const sentRequest = page.waitForRequest(
            (r) => r.url().endsWith('/posts/0/comments') && r.method() === 'POST',
          );
          await sendComment.click();
          await sentRequest;
          await pendingComment.waitFor({ timeout: 3000 });
          assert.equal(await comment.inputValue(), '');
          release();
          await pendingComment.waitFor({ state: 'hidden' });
          if (fail) {
            await text('Try this comment again.').waitFor();
            assert.equal(await comment.inputValue(), 'Inline response');
          } else {
            await page
              .getByText(/Inline response/)
              .first()
              .waitFor();
            assert.equal(await comment.inputValue(), '');
          }
        }
        finishLike();
        assert.equal(ids.length, 2);
        const posted = text('Inline response');
        assert.deepEqual(
          await posted.evaluate((n) => [
            getComputedStyle(n).fontSize,
            getComputedStyle(n).fontWeight,
          ]),
          ['14px', '500'],
        );
        await posted.click({ delay: 650 });
        await text('Reply').waitFor();
        assert.equal(await text('Edit comment').count(), 0);
        assert.equal(await text('Delete comment').count(), 0);
        await text('Cancel').click();
        assert.equal(ids[0], ids[1]);
        console.log('Pending, failed and confirmed inline comment passed');
        await page.goto(origin + '/messages/person', { waitUntil: 'domcontentloaded' });
        const input = page.getByPlaceholder(/Write a message/);
        await input.waitFor();
        const height = async () => (await input.boundingBox()).height;
        await padding(input);
        const original = await height();
        await input.fill('First');
        await input.press('Enter');
        await input.pressSequentially('Second');
        assert.equal(await input.inputValue(), 'First\nSecond');
        assert.equal(sent.length, 0);
        const two = await height();
        await input.fill('A longer sentence with spaces '.repeat(4));
        const wrapped = await height();
        await input.fill('line\n'.repeat(15));
        const capped = await height();
        console.log({ original, two, wrapped, capped });
        assert.ok(two > original && wrapped > two && capped <= 164);
        assert.ok(await input.evaluate((n) => n.scrollHeight > n.clientHeight && n.scrollTop > 0));
        await input.fill('First\nSecond');
        const send = page.getByLabel('Send message', { exact: true });
        const pendingMessage = page.getByLabel('Sending message', { exact: true });
        for (const fail of [true, false]) {
          failMessage = fail;
          const sentRequest = page.waitForRequest(
            (r) => r.url().endsWith('/chat/messages') && r.method() === 'POST',
          );
          await send.click();
          await sentRequest;
          await pendingMessage.waitFor({ timeout: 3000 });
          assert.equal(await input.inputValue(), '');
          assert.equal(await height(), original);
          if (!fail) await input.fill('Next draft');
          release();
          await pendingMessage.waitFor({ state: 'hidden' });
          assert.equal(await input.inputValue(), fail ? 'First\nSecond' : 'Next draft');
        }
        assert.equal(ids[2], ids[3]);
        assert.deepEqual(sent, ['First\nSecond', 'First\nSecond']);
        console.log('Delayed message, failed send, stable retry ID and continuous typing passed');
        console.log('Newline, wrap, height limit, send and reset passed');
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error.message.slice(0, 500));
  process.exitCode = 1;
});
