import { expect } from 'e2e';
import { test } from '@e2e-dev/web';

test('ACCOUNT-001 プロフィールでアカウントを切り替え、片方だけログアウトする', async ({
  app,
  browser,
  screen,
}) => {
  const address = new URL(app.baseUrl ?? 'about:blank');
  if (address.protocol !== 'http:' || address.hostname !== '127.0.0.1' || !address.port)
    throw new Error('ローカル専用です。');
  await browser.route('**/*', async (route) => {
    if (new URL(route.request.url).origin === address.origin) await route.continue();
    else await route.abort();
  });
  await app.open('/');
  await screen.getByRole('button', 'ローカルデモを開く').click();
  await expect(browser.locator('.onboarding-page, .app-shell')).toBeVisible();
  if (await browser.locator('#onboarding-name').isVisible()) {
    await browser.locator('#onboarding-name').fill('E2E利用者');
    await browser.locator('#onboarding-terms').check();
    await browser.locator('#onboarding-privacy').check();
    await screen.getByRole('button', 'OK').click();
  }
  await expect(browser.locator('.app-shell')).toBeVisible();
  const original = await browser.evaluate(async () => {
    const identity = await (await fetch('/api/v1/me')).json();
    await fetch('/api/__e2e__/second-account', { method: 'POST' });
    return identity.user.name as string;
  });
  await browser.reload();
  await app.open('/#profile');
  const selector = browser.locator('.account-switcher button');
  const toggle = screen.getByText('他のアカウントに切り替えるには？', { exact: true });
  await expect(toggle).toBeVisible();
  await expect(selector).not.toBeVisible();
  await toggle.click();
  await expect(selector).toContainText('切替テスト');
  await expect(selector).toBeVisible();
  await browser.locator('#profile-name').fill(original + '変更');
  await expect(selector).toBeDisabled();
  await browser.locator('#profile-name').fill(original);
  await app.screenshot('account-switcher');
  await selector.click();
  await expect(browser.locator('.user-profile strong')).toHaveText('切替テスト');
  await expect(browser.locator('.sidebar')).toContainText('切替先専用');
  await app.open('/#profile');
  await expect(browser.locator('#profile-name')).toHaveValue('切替テスト');
  await expect(selector).not.toBeVisible();
  await toggle.click();
  await expect(selector).toContainText(original);
  await expect(browser.locator('.account-switcher input')).toHaveCount(0);
  const menu = screen.getByRole('button', 'メニューを開く', { exact: true });
  if (await menu.isVisible()) await menu.click();
  await screen.getByRole('button', 'ログアウト', { exact: true }).click();
  const dialog = browser.locator('dialog[open]');
  await expect(dialog).toContainText('切替テスト');
  await expect(dialog).toContainText('すべてのアカウントからログアウト');
  await app.screenshot('logout-choices');
  await screen.getByRole('button', 'このアカウントからログアウト', { exact: true }).click();
  await expect(browser.locator('.login-page')).toBeVisible();
  await expect(browser.locator('.app-shell')).toHaveCount(0);
  await expect(selector).toHaveCount(1);
  await expect(selector).toBeVisible();
  await expect(selector).toContainText(original);
  await expect(browser.locator('.account-switcher')).not.toContainText('切替テスト');
  await app.screenshot('choose-account');
  await selector.click();
  await expect(browser.locator('.user-profile strong')).toHaveText(original);
  await app.open('/#profile');
  await expect(browser.locator('#profile-name')).toHaveValue(original);
  await expect(browser.locator('.account-switcher')).toHaveCount(0);
  await expect(browser.locator('.sidebar')).not.toContainText('切替先専用');

  // ログイン候補が別タブで増えた場合も、現在の画面を読み直さずに全件終了できる。
  expect(
    await browser.evaluate(
      async () => (await fetch('/api/__e2e__/second-account', { method: 'POST' })).status,
    ),
  ).toBe(204);
  if (await menu.isVisible()) await menu.click();
  await screen.getByRole('button', 'ログアウト', { exact: true }).click();
  await screen.getByRole('button', 'すべてのアカウントからログアウト', { exact: true }).click();
  await expect(browser.locator('.login-page')).toBeVisible();
  await expect(browser.locator('.account-switcher')).toHaveCount(0);
  expect(
    await browser.evaluate(
      async () => (await (await fetch('/api/auth/accounts', { method: 'POST' })).json()).accounts,
    ),
  ).toEqual([]);
});
