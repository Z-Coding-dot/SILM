const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const url = 'http://localhost:18117/settings';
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
    await text('Changes are saved to your account.').waitFor();
    for (const key of ['Email updates', 'Push notifications']) {
      const saved = page.waitForResponse(
        (r) => r.url() === api + '/me/preferences' && r.request().method() === 'PATCH',
      );
      await page.getByLabel(key, { exact: true }).click();
      assert.ok((await saved).ok());
      await text('Saved to your account.').waitFor();
    }
    const get = async () =>
      await page.request.get(api + '/me/preferences', {
        headers: { Authorization: 'Bearer ' + token },
      });
    const { data } = await (await get()).json();
    assert.equal(data.emailUpdates, true);
    assert.equal(data.pushNotifications, true);
    console.log('Account preference switches persisted');
    for (const mode of ['Dark', 'Light', 'System', 'Done']) {
      await text('Appearance').click();
      await text(mode).click();
      await text((mode === 'Done' ? 'System' : mode) + ' appearance').waitFor();
    }
    await text('Language').click();
    await text('English is active. Other languages coming soon.').waitFor();
    await text('Done').click();
    console.log('Appearance and language passed');
    const routes = {
      'Edit profile': 'profile/edit',
      Privacy: 'privacy',
      'Saved posts': 'saved',
      'Account security': 'forgot-password',
      'About Karaktar': 'about',
      'Help & support': 'help',
      'Terms of service': 'terms',
      'Privacy policy': 'privacy',
    };
    for (const [link, path] of Object.entries(routes)) {
      await text(link).click();
      await page.waitForURL('**/' + path);
      await page.goBack();
      await page.waitForURL(url);
      await text('Changes are saved to your account.').waitFor();
    }
    console.log('All eight settings links passed');
    await text('Log out').click();
    await text('Stay here').click();
    await text('Log out').click();
    await page.route('**/api/v1/auth/logout', (route) => route.abort(), { times: 1 });
    await page.getByRole('button', { name: 'Log out', exact: true }).last().click();
    await text('Unable to sign out. Check your connection and try again.').waitFor();
    await page.getByRole('button', { name: 'Log out', exact: true }).last().click();
    await text('Welcome back').waitFor();
    assert.equal((await get()).status(), 401);
    console.log('Cancel, failed logout and token revocation passed');
  } catch (e) {
    console.error(e.message.slice(0, 480), (await page.locator('body').innerText()).slice(0, 330));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
run();
