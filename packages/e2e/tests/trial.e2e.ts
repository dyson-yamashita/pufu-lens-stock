import { expect } from 'e2e';
import { test, type Browser } from '@e2e-dev/web';
import { test as signedInTest } from '../src/fixtures.ts';

async function watchTrial(browser: Browser, baseUrl: string | undefined, login = false) {
  let signedIn = false;
  const address = new URL(baseUrl ?? 'about:blank');
  if (address.protocol !== 'http:' || address.hostname !== '127.0.0.1' || !address.port)
    throw new Error('ローカル専用です。');
  const events: string[] = [];
  const unexpected: string[] = [];
  const bootstrap = ['/api/config', '/api/v1/me', '/api/public/featured-projects'];
  await browser.route('**/*', async (route) => {
    const request = route.request;
    const url = new URL(request.url);
    if (
      !signedIn &&
      url.href === address.origin + '/api/trial-metrics' &&
      request.method === 'POST'
    ) {
      const headers = new Headers(request.headers);
      if (
        headers.has('referer') ||
        headers.has('cookie') ||
        headers.has('authorization') ||
        headers.get('content-type') !== 'application/x-trial-event' ||
        JSON.stringify(request).includes('private-trial') ||
        !/^(trial_entry_click|trial_started|trial_edit_started|trial_edit_applied|trial_login_click:(applied|unapplied))$/.test(
          request.postData ?? '',
        )
      ) {
        unexpected.push('invalid metric');
        return route.abort();
      }
      events.push(request.postData!);
      // Even a failed measurement must leave editing and navigation usable.
      return route.fulfill({ status: 503 });
    }
    // トップHTMLの既存フォント取得も外部に出さない。
    const font = url.origin === 'https://fonts.googleapis.com' && url.pathname === '/css2';
    const loginLink = login && url.href === address.origin + '/api/auth/google';
    if (
      request.method !== 'GET' ||
      JSON.stringify(request).includes('private-trial') ||
      (url.origin !== address.origin && !font) ||
      (!signedIn &&
        url.pathname.startsWith('/api/') &&
        !loginLink &&
        (!bootstrap.includes(url.pathname) || url.search !== ''))
    ) {
      unexpected.push(request.method + ' ' + url.pathname);
      return route.abort();
    }
    if (font) return route.abort();
    if (loginLink)
      return route.fulfill({ contentType: 'text/html', body: '<h1>OAuth fixture</h1>' });
    // Googleボタンを有効にし、外部認証先には接続しない。
    if (url.pathname === '/api/config')
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          appUrl: address.origin,
          googleConfigured: true,
          demo: false,
          aiEnabled: true,
        }),
      });
    return route.continue();
  });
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
  return {
    verify,
    events,
    resumeAccount: () => {
      signedIn = true;
    },
  };
}

test('TRIAL-001 未ログインのまま通常のプロジェクト画面で問いとプ譜を編集する', async ({
  app,
  browser,
  screen,
}) => {
  const button = (name: string) => screen.getByRole('button', name, { exact: true });
  const { verify, events } = await watchTrial(browser, app.baseUrl);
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
  await expect(browser.locator('.trial-tabs-note')).toContainText('ログイン');
  const viewport = await browser.evaluate(() => ({ width: innerWidth, height: innerHeight }));
  if (viewport.width <= 760) {
    const menu = browser.locator('#sidebar-toggle');
    await menu.click();
    await expect(browser.locator('#sidebar-close')).toBeFocused();
    expect(
      await browser.evaluate(() => !!document.elementFromPoint(100, 120)?.closest('#sidebar')),
    ).toBe(true);
    await browser.setViewport({ width: 900, height: 500 });
    await expect(browser.locator('.nav-scrim')).toHaveCount(0);
    await browser.setViewport(viewport);
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await menu.click();
    await browser.locator('#sidebar-close').click();
    await expect(menu).toBeFocused();
  }
  const search = browser.locator('.questions-page .search-field input');
  const filters = browser.locator('.questions-page .filters');
  await expect(filters).toContainText('ユーザー 2');
  await filters.getByText('AI 0').click();
  await expect(questions).toHaveCount(0);
  await filters.getByText('すべて 2').click();
  await browser.evaluate(() => {
    return document
      .querySelector('.questions-page .search-field input')!
      .dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  });
  await search.fill('名前');
  // Wait past the automatic search delay while the IME still owns the text.
  expect(
    await browser.evaluate(async () => {
      await new Promise((resolve) => setTimeout(resolve, 450));
      return document.querySelectorAll('.questions-page .question-open').length;
    }),
  ).toBe(2);
  await browser.evaluate(() => {
    return document
      .querySelector('.questions-page .search-field input')!
      .dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
  });
  await expect(questions).toHaveCount(1);
  await expect(filters).toContainText('ユーザー 1');
  await search.fill('private-trial');
  await browser.keyboard.press('Enter');
  await expect(questions).toHaveCount(0);
  await verify();
  await button('検索をクリア').click();
  await expect(questions).toHaveCount(2);
  await browser.locator('.question-card .question-favorite').first().click();
  await expect(filters).toContainText('お気に入り 1');
  await browser.locator('.question-card .question-detail-source button').first().click();
  await expect(browser.locator('.stock-detail')).toBeVisible();
  await browser.locator('.stock-detail-page .back-link').click();
  await button('ストック').click();
  await expect(browser.locator('.trial-action-note')).toContainText('ログイン');
  const stockSearch = browser.locator('.stock-section .search-field input');
  await stockSearch.fill('private-trial');
  await expect(browser.locator('.article-open')).toHaveCount(0);
  await button('検索をクリア').click();
  await expect(browser.locator('.article-open')).toHaveCount(2);
  await browser.locator('.article-open').first().click();
  await expect(browser.locator('.stock-detail')).toContainText('今日も話していたのは');
  await expect(browser.locator('.stock-detail .detail-tabs button:disabled')).toContainText(
    'ログイン後',
  );
  await browser.locator('.stock-detail-page .back-link').click();
  await button('問い・気づき').click();
  await questions.last().click();
  await expect(screen.getByRole('tab', '本文')).toBeVisible();
  await verify();
  await button('編集').click();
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
  await expect(browser.locator('.pufu-toolbar-actions button:disabled')).toContainText(
    'ログイン後',
  );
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
  await expect(browser.locator('.question-card').first()).toContainText('新規');
  const padding = await browser.evaluate(() => {
    const card = document.querySelector('.question-card')!;
    card.scrollIntoView({ block: 'center' });
    const box = card.getBoundingClientRect();
    return { x: box.left + 12, y: box.top + 12 };
  });
  await browser.mouse.move(padding.x, padding.y);
  await browser.mouse.down();
  await browser.mouse.up();
  await screen.getByRole('tab', 'プ譜', { exact: true }).click();
  await screen.getByRole('link', 'サンプルのプ譜一覧を開く', { exact: true }).click();
  await expect(button('プ譜を追加')).toBeDisabled();
  await expect(browser.locator('.trial-action-note')).toContainText('ログイン');
  await expect(browser.locator('.pufu-list-open')).toHaveCount(2);
  await browser.locator('.pufu-list-open').last().click();
  await expect(browser.locator('.pufu-image-open')).toContainText('匿名でアイデア');
  await screen.getByRole('link', 'トップに戻る', { exact: true }).click();
  await expect(browser.locator('.google-button')).toHaveAttribute('href', '/api/auth/google');
  await app.open('/en');
  await screen.getByRole('link', 'Try without signing in', { exact: true }).click();
  await questions.first().click();
  await button('Edit').click();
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
  events.length = 0;
  await browser.reload();
  await expect(browser.locator('.pufu-related-questions')).toContainText(
    'Would time to think first make it easier to speak up?',
  );
  await expect(browser.locator('.pufu-image-open')).toContainText('Spend the first');
  await button('Edit').click();
  const freshMeasure = screen.getByLabel('Input measure', { exact: true });
  await expect(freshMeasure).toBeVisible();
  await button('Apply changes').click();
  await expect(browser.locator('dialog .toast')).toContainText('Changes applied');
  expect(events.slice().sort()).toEqual(['trial_edit_started', 'trial_started']);
  await freshMeasure.fill('private-trial fresh');
  await button('Apply changes').click();
  await browser.keyboard.press('Escape');
  await expect(browser.locator('.pufu-image-open')).toContainText('private-trial fresh');
  expect(events.sort()).toEqual(['trial_edit_applied', 'trial_edit_started', 'trial_started']);
  await browser.evaluate(() => {
    window.location.hash = 'settings/meeting';
    return null;
  });
  await expect(questions.first()).toBeVisible();
  await expect(browser.locator('.project-settings')).toHaveCount(0);
  await verify();
});

test('TRIAL-002 試用中のメモ、コメント、関連、局面などの変更はサーバーに送らない', async ({
  app,
  browser,
  screen,
}) => {
  const { verify, events } = await watchTrial(browser, app.baseUrl);
  const button = (name: string) => screen.getByRole('button', name, { exact: true });
  const tab = (name: string) => screen.getByRole('tab', name, { exact: true });
  await app.clearState();
  await app.open('/');
  await screen.getByRole('link', 'ログインなしで試す').click();
  await button('ストック').click();
  await browser.locator('.article-open').first().click();
  await button('タイトルを編集').click();
  await browser.locator('.stock-title-form input').fill('private-trial 会議メモ');
  await button('変更を反映').click();
  await expect(browser.locator('.stock-detail')).toContainText('private-trial 会議メモ');
  await button('メモ・保存先').click();
  await browser.locator('#edit-note').fill('private-trial ストックメモ');
  await button('変更を反映').click();
  await browser.locator('.stock-detail-page .back-link').click();
  await browser.locator('.article-open').first().click();
  await button('メモ・保存先').click();
  await expect(browser.locator('#edit-note')).toHaveValue('private-trial ストックメモ');
  await browser.locator('.stock-detail-page .back-link').click();
  await button('問い・気づき').click();
  await browser.locator('.question-open').last().click();
  await button('お気に入りに追加').click();
  await expect(browser.locator('.question-detail-page .question-favorite')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await tab('メモ・保存先').click();
  await browser.locator('#question-note').fill('private-trial 問いのメモ');
  await button('変更を反映').click();
  await tab('コメント').click();
  await screen.getByLabel('コメントを追加', { exact: true }).fill('private-trial 問いのコメント');
  await button('コメントを追加').click();
  await expect(browser.locator('.question-detail-page .comments')).toContainText(
    'private-trial 問いのコメント',
  );
  await verify();

  await browser.back();
  await expect(browser.locator('.questions-page .question-open').last()).toBeVisible();
  await browser.forward();
  await tab('メモ・保存先').click();
  await expect(browser.locator('#question-note')).toHaveValue('private-trial 問いのメモ');
  await tab('プ譜').click();
  await browser.locator('.question-detail-page .pufu-list-item').click();
  await button('お気に入りに追加').click();
  await expect(browser.locator('.pufu-page .pufu-favorite')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await button('タイトルを編集').click();
  await browser.locator('.pufu-title-form input').fill('private-trial 匿名案');
  await button('変更を反映').click();
  await expect(browser.locator('.pufu-title-row')).toContainText('private-trial 匿名案');
  await browser.locator('.pufu-relations > summary').click();
  await browser.locator('.pufu-relations .relation-picker summary').click();
  await browser.locator('.pufu-relations input[value="time"]').click();
  await browser.locator('.pufu-relations input[value="summary"]').click();
  await browser.locator('.pufu-relations .primary').click();
  await expect(browser.locator('.pufu-related-questions')).toContainText('先に考える時間');
  await expect(browser.locator('.pufu-relations .relation-selected').last()).toContainText(
    '話し合う前に',
  );
  await browser.locator('.pufu-relations > summary').click();
  await button('局面を追加').click();
  await expect(browser.locator('.pufu-phase-number')).toHaveText('第2局面');
  await button('編集する').click();
  await screen.getByLabel('施策を入力', { exact: true }).fill('private-trial 第2局面の案');
  await button('変更を反映').click();
  await expect(browser.locator('dialog .toast')).toContainText('この画面に変更を反映しました');
  await browser.keyboard.press('Escape');
  await expect(browser.locator('.pufu-image-open')).toContainText('private-trial');
  await button('前の局面へ').click();
  await expect(browser.locator('.pufu-image-open')).toContainText('匿名でアイデア');
  await verify();
  await button('サンプルに戻す').click();
  await button('プ譜').click();
  await browser.locator('.pufu-list-open').last().click();
  await expect(browser.locator('.pufu-title-row')).toContainText('名前を出さずに意見を集める');
  await expect(browser.locator('.pufu-phase-number')).toHaveText('第1局面');
  await expect(button('次の局面へ')).toHaveCount(0);
  expect(events.sort()).toEqual([
    'trial_edit_applied',
    'trial_edit_started',
    'trial_entry_click',
    'trial_started',
  ]);
  await verify();
});

signedInTest(
  'TRIAL-003 試用中の履歴移動、別タブ、ログイン後でデータを分離する',
  async ({ app, browser, screen, fixture }) => {
    const cookies = await browser.cookies();
    await app.clearState();
    const { verify, events, resumeAccount } = await watchTrial(browser, app.baseUrl, true);
    const button = (name: string) => screen.getByRole('button', name, { exact: true });
    await app.open('/');
    await browser.locator('.google-button').click();
    await expect(screen.getByRole('heading', 'OAuth fixture')).toBeVisible();
    expect(events).toEqual([]);
    await app.open('/?trial=1#questions/meeting');
    await expect(browser.locator('.question-open').first()).toBeVisible();
    await browser.locator('.trial-start').click();
    await expect(screen.getByRole('heading', 'OAuth fixture')).toBeVisible();
    expect(events.splice(0).sort()).toEqual(['trial_login_click:unapplied', 'trial_started']);
    await app.open('/?trial=0');
    await expect(browser.locator('.trial-banner')).toHaveCount(0);
    await screen.getByRole('link', 'ログインなしで試す').click();
    await browser.locator('.question-open').last().click();
    const text = 'private-trial 自分で書き換えた問い';
    await button('編集').click();
    await browser.locator('#question-text').fill('private-trial draft');
    await browser.keyboard.press('Escape');
    await button('編集').click();
    await button('変更を反映').click();
    await expect(browser.locator('dialog')).toHaveCount(0);
    expect(events.splice(0).sort()).toEqual([
      'trial_edit_started',
      'trial_entry_click',
      'trial_started',
    ]);
    await button('編集').click();
    await browser.locator('#question-text').fill(text);
    await button('変更を反映').click();
    await expect(screen.getByRole('heading', text, { exact: true })).toBeVisible();
    await browser.back();
    await expect(browser.locator('.question-open').last()).toHaveText(text);
    await browser.forward();
    await expect(screen.getByRole('heading', text, { exact: true })).toBeVisible();
    // 同じブラウザーで同じURLを別タブに開く。表示の完了を待って本文を比較する。
    const other = await browser.evaluate(async () => {
      const tab = window.open(location.href, '_blank');
      if (!tab) throw new Error('別タブを開けませんでした。');
      try {
        for (let i = 0; i < 100; i++) {
          const heading = tab.document.querySelector(
            '.question-detail-page .question-detail-card h2',
          );
          if (heading?.textContent) return heading.textContent;
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
        throw new Error('別タブに問いの詳細が表示されません。');
      } finally {
        tab.close();
      }
    });
    expect(other).toBe('名前を出さずに書けたら、案を出しやすい？');
    await expect(screen.getByRole('heading', text, { exact: true })).toBeVisible();
    await verify();

    // OAuth往復だけをローカルのテストアカウントで代替する。
    await browser.locator('.trial-start').click();
    await expect(screen.getByRole('heading', 'OAuth fixture')).toBeVisible();
    expect(events.filter((event) => event !== 'trial_started').sort()).toEqual([
      'trial_edit_applied',
      'trial_login_click:applied',
    ]);
    await browser.setCookies(cookies);
    resumeAccount();
    await app.open('/?trial=1#questions/' + fixture.projectId);
    await expect(browser.locator('.breadcrumb-project')).toContainText(fixture.projectName);
    await expect(browser.locator('.trial-banner')).toHaveCount(0);
    await expect(browser.locator('.app-shell')).not.toContainText('private-trial');
    const query = '?project_id=' + encodeURIComponent(fixture.projectId);
    expect((await fixture.request('/questions' + query)).total).toBe(0);
    expect((await fixture.request('/pufus' + query)).total).toBe(0);
    await verify();
  },
);
