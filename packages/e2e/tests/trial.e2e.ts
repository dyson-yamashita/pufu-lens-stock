import { expect } from 'e2e';
import { test } from '@e2e-dev/web';

test('TRIAL-001 未ログインのまま通常のプロジェクト画面で問いとプ譜を編集する', async ({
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
    // トップHTMLの既存フォント取得も外部に出さない。
    const font = url.origin === 'https://fonts.googleapis.com' && url.pathname === '/css2';
    if (
      request.method !== 'GET' ||
      JSON.stringify(request).includes('private-trial') ||
      (url.origin !== address.origin && !font) ||
      (url.pathname.startsWith('/api/') && !bootstrap.includes(url.pathname))
    ) {
      unexpected.push(request.method + ' ' + url.pathname);
      return route.abort();
    }
    if (font) return route.abort();
    // Google認証に進まず、実際のログインリンクの遷移先を確認する。
    if (url.pathname === '/api/config')
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          appUrl: address.origin,
          googleConfigured: true,
          demo: false,
          aiEnabled: false,
        }),
      });
    return route.continue();
  });
  const button = (name: string) => screen.getByRole('button', name, { exact: true });
  const verify = async () => {
    expect(await browser.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    expect(
      await browser.evaluate(() =>
        JSON.stringify([
          location.href,
          history.state,
          localStorage,
          sessionStorage,
          document.cookie,
        ]),
      ),
    ).not.toContain('private-trial');
    expect(unexpected).toEqual([]);
  };
  await app.clearState();
  await app.open('/');
  await expect(browser.locator('.google-button')).toHaveAttribute('href', '/api/auth/google');
  await expect(browser.locator('.login-manual-link')).toHaveAttribute('href', '/manual');
  await screen.getByRole('link', 'ログインなしで試す', { exact: true }).click();
  const original = '名前を出さずに書けたら、案を出しやすい？';
  const questions = browser.locator('.questions-page .question-open');
  await expect(questions.last()).toHaveText(original);
  await expect(browser.locator('.app-shell .sidebar .project-nav')).toHaveCount(1);
  await expect(browser.locator('.breadcrumb-project')).toContainText('みんなで決めるイベント企画');
  await expect(browser.locator('.trial-banner')).toContainText('編集内容は保存されません');
  await expect(button('設定')).toBeDisabled();
  const search = browser.locator('.questions-page .search-field input');
  await search.fill('private-trial');
  await browser.keyboard.press('Enter');
  await expect(questions).toHaveCount(0);
  await verify();
  await button('検索をクリア').click();
  await expect(questions).toHaveCount(2);
  await button('ストック').click();
  await browser.locator('.article-open').first().click();
  await expect(browser.locator('.stock-detail')).toContainText('今日も話していたのは');
  await browser.locator('.stock-detail-page .back-link').click();
  await button('問い・気づき').click();
  await questions.last().click();
  await expect(screen.getByRole('tab', '本文')).toBeVisible();
  await verify();
  await button('問いを編集').click();
  const field = screen.getByLabel('問い・気づき', { exact: true });
  await expect(field).toHaveValue(original);
  await expect(browser.locator('#question-project')).toHaveCount(1);
  await expect(browser.locator('dialog #edit-question-project')).toBeVisible();
  await field.fill('   ');
  await expect(button('変更を反映')).toBeDisabled();
  const text = 'private-trial 匿名なら参加しやすい？';
  await field.fill(text);
  await browser.keyboard.press('Tab');
  await expect(button('変更を反映')).toBeFocused();
  await browser.keyboard.press('Enter');
  await expect(screen.getByRole('heading', text, { exact: true })).toBeVisible();
  await screen.getByRole('tab', 'プ譜', { exact: true }).click();
  await browser.locator('.question-detail-page .pufu-list-item').click();
  await expect(browser.locator('.pufu-related-questions')).toContainText(text);
  await button('編集する').click();
  const measure = screen.getByLabel('施策を入力', { exact: true });
  await expect(measure).toHaveValue('匿名でアイデアを書いた紙を箱に集める');
  await measure.fill('private-trial 前日にフォームを送る');
  await button('変更を反映').click();
  await expect(browser.locator('dialog .toast')).toContainText('この画面に変更を反映しました');
  await browser.keyboard.press('Escape');
  await expect(browser.locator('.pufu-image-open')).toContainText('private-trial');
  await expect(browser.locator('.trial-start')).toHaveAttribute('href', '/api/auth/google');
  await verify();
  await button('編集する').click();
  await expect(measure).toHaveValue('private-trial 前日にフォームを送る');
  expect(
    await browser.evaluate(() => {
      const field = document.querySelector('textarea[role="measure"]')!;
      const viewport = field.closest('[role="region"]');
      if (!viewport) return true;
      const rect = field.getBoundingClientRect();
      const bounds = viewport.getBoundingClientRect();
      return rect.left >= bounds.left && rect.right <= bounds.right;
    }),
  ).toBe(true);
  await browser.keyboard.press('Escape');
  await button('サンプルに戻す').click();
  await expect(questions.last()).toHaveText(original);
  await button('問い・気づきを追加').click();
  await screen.getByLabel('問い・気づき', { exact: true }).fill('private-trial 新しい問い');
  await browser.locator('dialog .form-actions .primary').click();
  await expect(questions.first()).toHaveText('private-trial 新しい問い');
  await questions.first().click();
  await screen.getByRole('tab', 'プ譜', { exact: true }).click();
  await screen.getByRole('link', 'サンプルのプ譜一覧を開く', { exact: true }).click();
  await expect(browser.locator('.pufu-list-open')).toHaveCount(2);
  await browser.locator('.pufu-list-open').last().click();
  await expect(browser.locator('.pufu-image-open')).toContainText('匿名でアイデア');
  await screen.getByRole('link', 'トップに戻る', { exact: true }).click();
  await expect(browser.locator('.google-button')).toHaveAttribute('href', '/api/auth/google');
  await app.open('/en');
  await screen.getByRole('link', 'Try without signing in', { exact: true }).click();
  await questions.first().click();
  await button('Edit question').click();
  await screen
    .getByLabel('Questions & insights', { exact: true })
    .fill('private-trial Time to think?');
  await button('Apply changes').click();
  await screen.getByRole('tab', 'Pufu', { exact: true }).click();
  await browser.locator('.question-detail-page .pufu-list-item').click();
  await expect(browser.locator('.pufu-related-questions')).toContainText(
    'private-trial Time to think?',
  );
  await button('Edit').click();
  await screen.getByLabel('Input measure', { exact: true }).fill('private-trial Write first');
  await button('Apply changes').click();
  await expect(browser.locator('dialog .toast')).toContainText('Changes applied');
  await browser.keyboard.press('Escape');
  await expect(browser.locator('.pufu-image-open')).toContainText('private-trial');
  await verify();
  await browser.reload();
  await expect(browser.locator('.pufu-related-questions')).toContainText(
    'Would time to think first make it easier to speak up?',
  );
  await expect(browser.locator('.pufu-image-open')).toContainText('Spend the first');
  await browser.evaluate(() => {
    window.location.hash = 'settings/meeting';
    return null;
  });
  await expect(questions.first()).toBeVisible();
  await expect(browser.locator('.project-settings')).toHaveCount(0);
  await verify();
});
