const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const net = require('node:net');
const codes = [];
const mailbox = net.createServer((socket) => {
  let message = '',
    buffer = '',
    data = false;
  socket.setEncoding('utf8');
  const send = (line) => socket.write(line + '\r\n');
  send('220 localhost');
  socket.on('data', (chunk) => {
    buffer += chunk;
    while (buffer.includes('\r\n')) {
      const i = buffer.indexOf('\r\n'),
        line = buffer.slice(0, i);
      buffer = buffer.slice(i + 2);
      if (data) {
        if (line !== '.') {
          message += line + '\n';
          continue;
        }
        const match = message.replace(/=\n/g, '').match(/Your code is (\d{6})/);
        if (match) codes.push(match[1]);
        data = false;
        message = '';
        send('250 delivered');
      } else if (line === 'DATA') {
        data = true;
        send('354 enter message');
      } else if (line === 'QUIT') {
        send('221 bye');
        socket.end();
      } else send('250 localhost');
    }
  });
});
const origin = 'http://localhost:18117';
const api = 'http://127.0.0.1:18118/api/v1';
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error(msg.text().slice(0, 300));
  });
  page.setDefaultTimeout(45000);
  try {
    await new Promise((resolve) => mailbox.listen(18119, '127.0.0.1', resolve));
    const email = process.env.KARAKTAR_TEST_EMAIL;
    if (process.env.KARAKTAR_SIGNUP_EMAIL) {
      await page.addInitScript(() =>
        localStorage.setItem(
          'koprik-local-state',
          JSON.stringify({ version: 0, state: { hasOnboarded: true } }),
        ),
      );
      await page.goto(origin, { waitUntil: 'domcontentloaded' });
      const text = (s) => page.getByText(s, { exact: true }).last();
      await text('Create an account').click();
      await text('Create account').click();
      await text('Enter your name (at least 2 characters).').waitFor();
      await page.getByPlaceholder('How should we call you?').fill('QA Registration');
      await page.getByPlaceholder('your.name').fill('@' + process.env.KARAKTAR_EXISTING_USER);
      await text('This username is already in use.').waitFor();
      const username = process.env.KARAKTAR_SIGNUP_EMAIL.split('@')[0];
      await page.getByPlaceholder('your.name').fill(username);
      await page.getByPlaceholder('you@example.com').fill(process.env.KARAKTAR_SIGNUP_EMAIL);
      await page.getByPlaceholder('Create a password').fill('NewPassword1');
      await page.getByLabel('Show password').click();
      await page.getByLabel('Hide password').click();
      await text('Create account').click();
      await text('Please accept the Terms and Privacy Policy to continue.').waitFor();
      for (const link of ['Terms', 'Privacy Policy']) {
        await text(link).click();
        await page.waitForURL('**/' + (link === 'Terms' ? 'terms' : 'privacy'));
        await page.locator('[aria-label="Go back"]:visible').first().click();
        await text('Join your community').waitFor();
      }
      const checkbox = page.getByRole('checkbox');
      assert.notEqual(await checkbox.getAttribute('aria-checked'), 'true');
      await checkbox.click({ position: { x: 10, y: 10 } });
      // Simultaneous server errors stay with their own inputs and clear independently.
      await page.route(
        '**/api/v1/auth/register',
        (r) =>
          r.fulfill({
            status: 422,
            json: {
              errors: { email: ['Choose another email.'], username: ['Choose another username.'] },
            },
          }),
        { times: 1 },
      );
      await text('Create account').click();
      const emailField = page.getByPlaceholder('you@example.com');
      const userField = page.getByPlaceholder('your.name');
      await emailField.locator('../..').getByText('Choose another email.').waitFor();
      await userField.locator('../..').getByText('Choose another username.').waitFor();
      await emailField.fill('test@example.test');
      await text('Choose another email.').waitFor({ state: 'hidden' });
      await text('Choose another username.').waitFor();
      await emailField.fill(process.env.KARAKTAR_SIGNUP_EMAIL);
      await userField.fill('@' + username);
      await text('Create account').click();
      await page.getByLabel('Verification code digit 1 of 6').waitFor();
      assert.equal(codes.length, 1);
      await page.getByLabel('Verification code digit 1 of 6').fill(codes[0]);
      await text('For you').waitFor();
      assert.ok(await page.evaluate(() => sessionStorage.getItem('silm.session.v1')));
      assert.equal(
        (
          await page.request.post(api + '/auth/login', {
            data: { email: process.env.KARAKTAR_SIGNUP_EMAIL, password: 'NewPassword1' },
          })
        ).status(),
        200,
      );
      console.log(
        'Registration, availability, policy links, consent and email verification passed',
      );
      return;
    }
    await page.goto(origin + '/forgot-password', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() =>
      Object.keys(document.querySelector('input') ?? {}).some((k) => k.startsWith('__reactFiber')),
    );
    const contact = page.getByPlaceholder('Your phone number or email');
    const next = () => page.getByText('Continue', { exact: true }).click();
    await next();
    await page.getByText('Enter the phone number or email on your account.').waitFor();
    await contact.fill('55555555');
    await next();
    await page
      .getByText('Enter your email or verified phone with country code.', { exact: true })
      .waitFor();
    await contact.fill(process.env.KARAKTAR_TEST_PHONE || email);
    await next();
    await page.getByLabel('Verification code digit 1 of 6').waitFor();
    assert.equal(codes.length, 1);
    const input = page.getByLabel('Verification code digit 1 of 6');
    const button = () => page.getByText('Verify code', { exact: true }).click();
    await page.waitForFunction(() =>
      Object.keys(document.querySelector('input') ?? {}).some((k) => k.startsWith('__reactFiber')),
    );
    assert.equal(await page.getByLabel(/^Verification code digit/).count(), 6);
    await input.focus();
    await page.keyboard.type('123');
    await page.keyboard.press('Backspace');
    assert.equal(await page.getByLabel('Verification code digit 3 of 6').inputValue(), '');
    await button();
    await page.getByText('Enter the 6-digit code to continue.').waitFor();
    await input.fill(codes[0] === '123456' ? '000000' : '123456');
    await page.getByText('Invalid or expired code.').waitFor();
    await page.getByText('Try again', { exact: true }).click();
    await page.getByText('Check your inbox for the new code.').waitFor();
    assert.equal(codes.length, 2);
    await input.fill(codes[1]);
    await page.getByPlaceholder('New password').fill('NewPassword1');
    await page.getByPlaceholder('Confirm password').fill('NoMatch1');
    await page.getByText('Reset password', { exact: true }).click();
    await page.getByText('Passwords do not match.').waitFor();
    await page.getByPlaceholder('Confirm password').fill('NewPassword1');
    await page.getByText('Reset password', { exact: true }).click();
    await page.getByText('Welcome back').waitFor();
    assert.equal(
      (
        await page.request.post(api + '/auth/login', { data: { email, password: 'NewPassword1' } })
      ).status(),
      200,
    );
    console.log('SMTP, failed code, resend, verification and reset passed');
  } catch (e) {
    console.error(e.message.slice(0, 1050), (await page.locator('body').innerText()).slice(0, 450));
    process.exitCode = 1;
  } finally {
    await browser.close();
    mailbox.close();
  }
}
run();
