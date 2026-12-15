import { expect } from 'e2e';
import { test } from '@e2e-dev/web';

test('SAMPLE-001 ログイン前に問いとプ譜を編集でき、保存や送信をしない', async ({
  app,
  browser,
  screen,
}) => {
  const address = new URL(app.baseUrl ?? 'about:blank');
  if (address.protocol !== 'http:' || address.hostname !== '127.0.0.1' || !address.port)
    throw new Error('ローカル専用です。');
  const unexpected: string[] = [];
  const bootstrap = ['/api/config', '/api/v1/me', '/api/public/featured-projects'];
  await browser.route('**/*', async (route) => {
    const request = route.request;
    const url = new URL(request.url);
    // index.html が読み込む既存のフォントCSSも、テスト中は外部へ接続させない。
    const fontCss = url.origin === 'https://fonts.googleapis.com' && url.pathname === '/css2';
    if (
      (url.origin !== address.origin && !fontCss) ||
      request.method !== 'GET' ||
      JSON.stringify(request).includes('guest-private') ||
      (url.pathname.startsWith('/api/') && !bootstrap.includes(url.pathname))
    ) {
      unexpected.push(`${request.method} ${url.pathname}`);
      return route.abort();
    }
    if (fontCss) return route.abort();
    // ローカルでGoogleへのリンクだけを有効にし、認証サービスには接続しない。
    if (url.pathname === '/api/config') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ appUrl: address.origin, demo: false, googleConfigured: true }),
      });
    }
    return route.continue();
  });
  const button = (name: string) => screen.getByRole('button', name, { exact: true });
  const checkPage = async () => {
    expect(await browser.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    expect(
      await browser.evaluate(() =>
        JSON.stringify([localStorage, sessionStorage, location.href, history.state]),
      ),
    ).not.toContain('guest-private');
    expect(unexpected).toEqual([]);
  };
  await app.clearState();
  await app.open('/');
  await expect(browser.locator('.google-button')).toHaveAttribute('href', '/api/auth/google');
  await expect(browser.locator('.login-manual-link')).toHaveAttribute('href', '/manual');
  await screen.getByRole('link', 'ログインなしで試す', { exact: true }).click();
  const questions = browser.locator('.sample-project .question-card');
  const original = '名前を出さずに書けたら、案を出しやすい？';
  await expect(questions.last()).toContainText(original);
  await expect(browser.locator('.demo-banner')).toContainText('編集内容は保存されません');
  await checkPage();
  await button('ストック').click();
  await expect(browser.locator('.article-grid')).toContainText('会議のあとに届いたアイデア');
  await button('問い・気づき').click();
  await button('問いを編集').last().click();
  const question = screen.getByLabel('問い・気づき', { exact: true });
  await expect(question).toHaveValue(original);
  await question.fill('   ');
  await expect(button('反映してプ譜を開く')).toBeDisabled();
  await question.fill('guest-private 匿名で答えられる？');
  await browser.keyboard.press('Tab');
  await expect(button('反映してプ譜を開く')).toBeFocused();
  await browser.keyboard.press('Enter');
  await expect(browser.locator('.pufu-context')).toContainText('guest-private 匿名で答えられる？');
  await button('編集する').click();
  const measure = screen.getByLabel('施策を入力', { exact: true });
  const initialMeasure = '匿名でアイデアを書いた紙を箱に集める';
  await expect(measure).toHaveValue(initialMeasure);
  await measure.fill('guest-private 前日にフォームを送る');
  await button('変更を反映').click();
  await expect(browser.locator('.pufu-image-open')).toContainText('guest-private');
  await expect(browser.locator('.sample-login')).toHaveAttribute('href', '/api/auth/google');
  await checkPage();
  await button('編集する').click();
  await expect(measure).toHaveValue('guest-private 前日にフォームを送る');
  expect(
    await browser.evaluate(() => {
      const field = document.querySelector('textarea[role="measure"]')!;
      const viewport = field.closest('[role="region"]');
      if (!viewport) return true;
      const { left, right } = field.getBoundingClientRect();
      const bounds = viewport.getBoundingClientRect();
      return left >= bounds.left && right <= bounds.right;
    }),
  ).toBe(true);
  await measure.fill('guest-private キャンセル');
  await browser.keyboard.press('Escape');
  await expect(browser.locator('.pufu-image-open')).toContainText('前日に');
  await button('サンプルに戻す').click();
  await expect(questions.last()).toContainText(original);
  await button('プ譜を開く').last().click();
  await button('編集する').click();
  await expect(measure).toHaveValue(initialMeasure);
  await browser.keyboard.press('Escape');
  await screen.getByRole('link', 'トップに戻る').click();
  await expect(browser.locator('.google-button')).toHaveAttribute('href', '/api/auth/google');
  await app.open('/en');
  await screen.getByRole('link', 'Try without signing in').click();
  await button('Edit question').first().click();
  await screen
    .getByLabel('Questions & insights', { exact: true })
    .fill('guest-private Can we write first?');
  await button('Apply and open Pufu').click();
  await button('Edit').click();
  const englishMeasure = screen.getByLabel('Input measure', { exact: true });
  await expect(englishMeasure).toHaveValue(
    'Spend the first three minutes writing ideas on sticky notes',
  );
  await englishMeasure.fill('guest-private Write before the meeting');
  await button('Apply changes').click();
  await expect(browser.locator('.pufu-image-open')).toContainText('guest-private');
  await checkPage();
  await browser.reload();
  await expect(questions.first()).toContainText(
    'Would time to think first make it easier to speak up?',
  );
  await button('Open Pufu').first().click();
  await expect(browser.locator('.pufu-image-open')).toContainText('Spend the first');
  await checkPage();
});
