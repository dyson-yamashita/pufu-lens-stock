import { readFile } from 'node:fs/promises';
import { expect } from 'e2e';
import type { ResonanceResult } from '../../../shared/resonance-tags.ts';
import { requestId, test } from '../src/fixtures.ts';

test('PUBLIC-002 公開中の項目と表示中のプ譜局面を共有する', async ({
  app,
  screen,
  browser,
  fixture,
}) => {
  const share = screen.getByRole('button', '共有', { exact: true });
  const link = screen.getByLabel('公開リンク', { exact: true });
  const draft = screen.getByLabel('共有文', { exact: true });
  const settings = `/projects/${fixture.projectId}/publication`;
  const publicationUrl = `${fixture.url}/api/v1${settings}?include_view_stats=false`;

  async function expectPrivatePublicationAfter(action: () => Promise<unknown>) {
    const [response] = await Promise.all([browser.waitForResponse(publicationUrl), action()]);
    expect(await response.json()).toMatchObject({ publication: { is_public: false } });
    // 公開状態の応答を読んでから画面に反映されるまで待つ。
    await browser.evaluate(
      () =>
        new Promise<null>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve(null)));
        }),
    );
  }

  async function expectShareAlignedLeft() {
    const offset = await browser.evaluate(() => {
      const button = document.querySelector('.share-link');
      const anchor = button?.closest('.share-anchor');
      if (!button || !anchor) return null;
      return button.getBoundingClientRect().left - anchor.getBoundingClientRect().left;
    });
    expect(offset).toBe(0);
  }

  const stock = await fixture.request('/stocks', 'POST', {
    project_id: fixture.projectId,
    type: 'text',
    title: '共有するストック',
    text: '共有するストックの本文',
    skip_summary: true,
  });
  const { question } = (await fixture.request('/questions', 'POST', {
    project_id: fixture.projectId,
    stock_ids: [stock.id],
    text: '共有する問い',
  })) as { question: { id: string } };
  const score = JSON.parse(
    await readFile(new URL('../../../tests/fixtures/pufu-sparse.json', import.meta.url), 'utf8'),
  );
  const { pufu } = (await fixture.request('/pufus', 'POST', {
    project_id: fixture.projectId,
    question_id: question.id,
    title: '共有するプ譜',
    request_id: requestId(),
    score,
  })) as { pufu: { id: string } };
  await fixture.request(`/pufus/${pufu.id}/phases`, 'POST', { revision: 1, phase: 1, score });

  const projectPage = `/#project/${fixture.projectId}`;
  const stockPage = `/#stock/${stock.id}`;
  const questionPage = `/#question/${question.id}`;
  const pufuPage = `/#pufu/${pufu.id}`;
  const projectHeading = screen.getByRole('heading', `${fixture.projectName}のストック`);
  for (const [page, content] of [
    [projectPage, projectHeading],
    [stockPage, screen.getByRole('heading', '共有するストック')],
    [questionPage, screen.getByText('共有する問い', { exact: true })],
    [pufuPage, browser.locator('.pufu-phase-number')],
  ] as const) {
    await expectPrivatePublicationAfter(() => app.open(page));
    await expect(content).toBeVisible();
    await expect(share).toHaveCount(0);
  }

  const { publication } = (await fixture.request(settings, 'PATCH', {
    is_public: true,
    public_description: '',
  })) as {
    publication: { public_id: string };
  };
  const base = `/p/${publication.public_id}`;
  const pufuPath = `${base}/pufus/${pufu.id}`;
  const emptyGoalScore = { ...score, gainingGoal: { ...score.gainingGoal, text: '' } };
  const untitled = (await fixture.request('/pufus', 'POST', {
    project_id: fixture.projectId,
    question_id: question.id,
    request_id: requestId(),
    score: emptyGoalScore,
  })) as { pufu: { id: string } };
  await fixture.request(`/pufus/${untitled.pufu.id}/phases`, 'POST', {
    revision: 1,
    phase: 1,
    score: emptyGoalScore,
  });
  await fixture.request(`/pufus/${untitled.pufu.id}`, 'PATCH', { revision: 2, phase: 2, score });
  const untitledPath = `${base}/pufus/${untitled.pufu.id}`;
  const projectTitle = fixture.projectName;
  const pages = [
    [projectPage, `${base}?view=questions&page=2`, base, projectTitle],
    [
      stockPage,
      `${base}/stocks/${stock.id}?page=2`,
      `${base}/stocks/${stock.id}`,
      '共有するストック',
    ],
    [
      questionPage,
      `${base}/questions/${question.id}?page=2`,
      `${base}/questions/${question.id}`,
      '共有する問い',
    ],
    [
      `/#pufu/${untitled.pufu.id}`,
      untitledPath,
      `${untitledPath}?phase=2`,
      `${score.gainingGoal.text}\n第2局面`,
    ],
    [pufuPage, `${pufuPath}?from=pufus`, `${pufuPath}?phase=2`, '共有するプ譜\n第2局面'],
  ];
  for (const [owner, , canonical, heading] of pages) {
    await app.open(owner);
    await share.click();
    await expect(link).toHaveValue(`${fixture.url}${canonical}`);
    await expect(draft).toHaveValue(`${heading}\n\n${fixture.url}${canonical}`);
    await expectShareAlignedLeft();
  }
  const firstPhaseUrl = `${fixture.url}${pufuPath}?phase=1`;
  const firstPhaseText = `共有するプ譜\n第1局面\n\n${firstPhaseUrl}`;
  await screen.getByRole('button', '前の局面へ').click();
  await expect(screen.getByRole('heading', '第1局面を共有')).toBeVisible();
  await expect(link).toHaveValue(firstPhaseUrl);
  await expect(draft).toHaveValue(firstPhaseText);

  const unlinked = (await fixture.request('/pufus', 'POST', {
    project_id: fixture.projectId,
    request_id: requestId(),
    score,
  })) as { pufu: { id: string } };
  await app.open(`/#pufu/${unlinked.pufu.id}`);
  await share.click();
  await expect(screen.getByText('公開されているページが見つかりません。')).toBeVisible();
  await expect(link).toHaveCount(0);

  const cookies = await browser.cookies();
  await app.clearState();
  await app.open(`${untitledPath}?phase=1`);
  await share.click();
  await expect(draft).toHaveValue(`第1局面\n\n${fixture.url}${untitledPath}?phase=1`);

  const copyLink = screen.getByRole('button', 'リンクをコピー', { exact: true });
  const copyText = screen.getByRole('button', '共有文をコピー', { exact: true });
  const nativeShare = screen.getByRole('button', '別のアプリで共有', { exact: true });
  const xShare = screen.getByRole('link', 'Xで共有', { exact: true });
  for (const [, publicPage, canonical, heading] of pages) {
    await app.open(publicPage);
    await expect(share).toHaveCount(1);
    await share.click();
    await expect(link).toHaveValue(`${fixture.url}${canonical}`);
    await expect(draft).toHaveValue(`${heading}\n\n${fixture.url}${canonical}`);
    await expectShareAlignedLeft();
    expect(
      await browser.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    if (canonical === base) {
      const lastAction = (await nativeShare.isVisible()) ? nativeShare : xShare;
      await lastAction.press('Tab');
      await expect(link).toHaveCount(0);
    }
  }

  await browser.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (url: string) => {
          document.documentElement.dataset.copied = url;
        },
      },
    });
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data: ShareData) => {
        document.documentElement.dataset.shared = JSON.stringify(data);
      },
    });
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    return null;
  });
  await screen.getByRole('button', '前の局面へ').click();
  await expect(screen.getByRole('heading', '第1局面を共有')).toBeVisible();
  await expect(link).toHaveValue(firstPhaseUrl);

  expect(
    await browser.evaluate(() => {
      const panel = document.querySelector('.share-panel');
      const fields = [
        [panel?.querySelector<HTMLInputElement>('input[type="url"]'), 'リンクをコピー'],
        [panel?.querySelector<HTMLTextAreaElement>('textarea'), '共有文をコピー'],
      ] as const;
      return fields.map(([field, name]) => {
        const label = field?.labels?.[0];
        const button = panel?.querySelector(`button[aria-label="${name}"]`);
        const icon = button?.querySelector('svg');
        if (!label || !button || !icon) return null;
        const heading = label.getBoundingClientRect();
        const glyph = icon.getBoundingClientRect();
        const gap = glyph.left - heading.right;
        return {
          name,
          besideLabel:
            gap >= 0 && gap <= 18 && glyph.top < heading.bottom && glyph.bottom > heading.top,
          text: button.textContent?.trim(),
        };
      });
    }),
  ).toEqual([
    { name: 'リンクをコピー', besideLabel: true, text: '' },
    { name: '共有文をコピー', besideLabel: true, text: '' },
  ]);
  await copyLink.press('Enter');
  await expect(browser.locator('html')).toHaveAttribute('data-copied', firstPhaseUrl);
  await expect(
    browser.locator('.share-panel button[aria-label="リンクをコピー"] + [role="status"]'),
  ).toHaveText('コピーしました');
  expect(
    await browser.evaluate(() => {
      const button = document.querySelector('.share-panel button[aria-label="リンクをコピー"]');
      const copy = button?.getBoundingClientRect();
      const status = button?.nextElementSibling?.getBoundingClientRect();
      return Boolean(
        button === document.activeElement &&
        copy &&
        status &&
        status.left >= copy.right - 1 &&
        status.left - copy.right <= 24 &&
        status.top < copy.bottom &&
        status.bottom > copy.top,
      );
    }),
  ).toBe(true);
  await nativeShare.click();
  await expect(browser.locator('html')).toHaveAttribute(
    'data-shared',
    JSON.stringify({ text: firstPhaseText }),
  );
  await browser.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    return null;
  });
  await copyLink.click();
  await expect(screen.getByText('選択されたリンクをコピーしてください。')).toBeVisible();
  expect(
    await browser.evaluate(() => {
      const input = document.activeElement;
      return input instanceof HTMLInputElement
        ? input.value.slice(input.selectionStart ?? 0, input.selectionEnd ?? 0)
        : null;
    }),
  ).toBe(firstPhaseUrl);
  await copyText.click();
  await expect(screen.getByText('選択された共有文をコピーしてください。')).toBeVisible();
  expect(
    await browser.evaluate(() => {
      const field = document.activeElement;
      return field instanceof HTMLTextAreaElement
        ? field.value.slice(field.selectionStart, field.selectionEnd)
        : null;
    }),
  ).toBe(firstPhaseText);
  await screen.getByRole('button', '共有を閉じる', { exact: true }).click();
  await expect(link).toHaveCount(0);

  await app.open(`${pufuPath}?phase=1`);
  await expect(browser.locator('.pufu-phase-number')).toHaveText('第1局面');
  await browser.setCookies(cookies);
  await app.open(projectPage);
  await share.click();
  await expect(link).toHaveValue(`${fixture.url}${base}`);

  await expect(screen.getByText(/ハッシュタグを生成できませんでした/)).toBeVisible();
  const newTag = screen.getByLabel('新しいタグ', { exact: true });
  await newTag.fill('問いからはじめる');
  await newTag.press('Enter');
  const projectDraft = `${projectTitle}\n\n${fixture.url}${base}\n#問いからはじめる`;
  await expect(draft).toHaveValue(projectDraft);
  const regenerate = screen.getByRole('button', '再生成', { exact: true });
  await expect(regenerate).toBeEnabled();
  await regenerate.click();
  await expect(screen.getByText(/ハッシュタグを生成できませんでした/)).toBeVisible();
  await expect(draft).toHaveValue(projectDraft);
  await Promise.all([
    browser.waitForResponse(publicationUrl),
    browser.waitForResponse(`${fixture.url}/api/public/projects/${publication.public_id}`),
    browser.evaluate(() => {
      window.dispatchEvent(new Event('focus'));
      return null;
    }),
  ]);
  await expect(draft).toHaveValue(projectDraft);
  await expect(copyLink).toBeEnabled();

  await fixture.request(settings, 'PATCH', { is_public: false, public_description: '' });
  expect((await fetch(firstPhaseUrl)).status).toBe(404);
  await expectPrivatePublicationAfter(() =>
    browser.evaluate(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      return null;
    }),
  );
  await expect(share).toHaveCount(0);
  await expect(link).toHaveCount(0);
});

test('PUBLIC-003 ハッシュタグを確認・編集して公開ページを共有する', async ({
  app,
  screen,
  browser,
  fixture,
}) => {
  const { publication } = (await fixture.request(
    `/projects/${fixture.projectId}/publication`,
    'PATCH',
    { is_public: true, public_description: '小さな実験から次の問いを見つけます。' },
  )) as { publication: { public_id: string } };
  const publicPath = `/p/${publication.public_id}`;
  const url = fixture.url + publicPath;
  const baseText = `${fixture.projectName}\n\n${url}`;
  const requests: string[] = [];
  const initial = ['小さく試して学ぶ', '速さと品質の両立', '正しさをどう確かめるか'];
  const initialAttempt = requestId();
  const failedAttempt = requestId();
  let unavailable = false;
  await app.clearState();
  await browser.route(
    `${fixture.url}/api/public/projects/${publication.public_id}/resonance-tags`,
    (route) => {
      const { kind, mode, attempt } = JSON.parse(route.request.postData ?? '{}');
      requests.push(`${kind}:${mode}${attempt ? ':' + attempt : ''}`);
      let result: ResonanceResult;
      if (unavailable) {
        result =
          mode === 'auto'
            ? { status: 'pending', attempt: failedAttempt }
            : { status: 'unavailable' };
      } else if (requests.length === 1) result = { status: 'pending', attempt: initialAttempt };
      else result = { status: 'ready', tags: initial };
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(result),
      });
    },
  );
  await app.open(publicPath);
  await browser.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (value: string) => {
          document.documentElement.dataset.copied = value;
        },
      },
    });
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data: ShareData) => {
        document.documentElement.dataset.shared = JSON.stringify(data);
      },
    });
    return null;
  });
  const open = screen.getByRole('button', '共有', { exact: true });
  const copyUrl = screen.getByRole('button', 'リンクをコピー', { exact: true });
  const copyText = screen.getByRole('button', '共有文をコピー', { exact: true });
  const copyUrlStatus = browser.locator(
    '.share-panel button[aria-label="リンクをコピー"] + [role="status"]',
  );
  const copyTextStatus = browser.locator(
    '.share-panel button[aria-label="共有文をコピー"] + [role="status"]',
  );
  const nativeShare = screen.getByRole('button', '別のアプリで共有', { exact: true });
  const xShare = screen.getByRole('link', 'Xで共有', { exact: true });
  const include = screen.getByRole('checkbox', 'ハッシュタグを付ける', { exact: true });
  const text = screen.getByLabel('共有文', { exact: true });
  const tag = (number: number) => screen.getByLabel(`ハッシュタグ ${number}`, { exact: true });
  const newTag = screen.getByLabel('新しいタグ', { exact: true });
  const close = screen.getByRole('button', '共有を閉じる', { exact: true });
  const html = browser.locator('html');
  const shareText = (tags: string[]) => baseText + '\n' + tags.map((tag) => '#' + tag).join(' ');
  const expectIntent = async (value: string) => {
    const intent = new URL('https://x.com/intent/tweet');
    intent.searchParams.set('text', value);
    await expect(xShare).toHaveAttribute('href', intent.href);
    await expect(xShare).toHaveAttribute('target', '_blank');
  };

  await open.click();
  await expect(screen.getByText('ハッシュタグを生成しています。', { exact: true })).toBeVisible();
  await expect(screen.getByRole('group', 'ハッシュタグ', { exact: true })).toBeVisible();
  expect(
    await browser.evaluate(() => {
      const draft = document.querySelector('.share-panel textarea');
      const tags = document.querySelector('.share-panel fieldset');
      return Boolean(
        draft && tags && draft.getBoundingClientRect().bottom <= tags.getBoundingClientRect().top,
      );
    }),
  ).toBe(true);
  await expect(copyUrl).toBeEnabled();
  await expect(tag(3)).toHaveValue(initial[2]);
  await expect(screen.getByRole('button', '再生成', { exact: true })).toHaveCount(0);
  await expect(text).toHaveValue(shareText(initial));
  await tag(1).fill('正解のない仕事');
  await browser.evaluate(() => {
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true }),
    );
    return null;
  });
  await expect(tag(1)).toHaveValue('正解のない仕事');
  await screen.getByRole('button', 'ハッシュタグ 2 を削除', { exact: true }).click();
  await newTag.fill('#異なる視点から考える');
  await screen.getByRole('button', 'タグを追加', { exact: true }).click();
  const edited = shareText(['正解のない仕事', initial[2], '異なる視点から考える']);
  await expect(text).toHaveValue(edited);
  await expectIntent(edited);
  await copyText.click();
  await expect(html).toHaveAttribute('data-copied', edited);
  await expect(copyTextStatus).toHaveText('コピーしました');
  await expect(copyUrlStatus).toHaveText('');
  await copyUrl.click();
  await expect(html).toHaveAttribute('data-copied', url);
  await expect(copyUrlStatus).toHaveText('コピーしました');
  await expect(copyTextStatus).toHaveText('');
  await nativeShare.click();
  await expect(html).toHaveAttribute('data-shared', JSON.stringify({ text: edited }));

  await include.uncheck();
  await expect(text).toHaveValue(baseText);
  await expectIntent(baseText);
  await nativeShare.click();
  await expect(html).toHaveAttribute('data-shared', JSON.stringify({ text: baseText }));
  await include.check();
  await expect(text).toHaveValue(edited);

  for (const character of ['学', '問', '道', '考']) {
    await newTag.fill(character.repeat(32));
    await newTag.press('Enter');
  }
  await expect(screen.getByText(/Xの文字数制限を超えています/)).toBeVisible();
  await expect(screen.getByRole('button', 'Xで共有', { exact: true })).toBeDisabled();
  await expect(copyUrl).toBeEnabled();
  expect(
    await browser.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBe(true);

  await close.click();
  await open.click();
  await expect(text).toHaveValue(shareText(initial));
  await expectIntent(shareText(initial));

  unavailable = true;
  await close.click();
  await open.click();
  await expect(screen.getByText(/ハッシュタグを生成できませんでした/)).toBeVisible();
  await expect(screen.getByText(/ハッシュタグの生成にはログインと初回登録が必要です/)).toHaveCount(
    0,
  );
  await expect(text).toHaveValue(baseText);
  await expectIntent(baseText);
  await newTag.fill('問いからはじめる');
  await newTag.press('Enter');
  await copyText.click();
  await expect(html).toHaveAttribute('data-copied', shareText(['問いからはじめる']));
  expect(requests).toEqual([
    'project:auto',
    `project:check:${initialAttempt}`,
    'project:auto',
    'project:auto',
    `project:check:${failedAttempt}`,
  ]);

  const titleAtLimit = `${'長'.repeat(115)}a example.com/${'a'.repeat(50)}`;
  const stock = await fixture.request('/stocks', 'POST', {
    project_id: fixture.projectId,
    type: 'text',
    title: titleAtLimit,
    text: 'タイトルが長いストックの本文',
    skip_summary: true,
  });
  const stockPath = `${publicPath}/stocks/${stock.id}`;
  async function openStockShare() {
    await app.open(stockPath);
    await open.click();
    await include.uncheck();
  }
  await openStockShare();
  const stockDraft = `${titleAtLimit}\n\n${fixture.url}${stockPath}`;
  await expect(text).toHaveValue(stockDraft);
  await expectIntent(stockDraft);

  await fixture.request(`/stocks/${stock.id}/title`, 'PATCH', { title: `長${titleAtLimit}` });
  await openStockShare();
  await expect(screen.getByText(/Xの文字数制限を超えています（282 \/ 280）/)).toBeVisible();
  await expect(screen.getByRole('button', 'Xで共有', { exact: true })).toBeDisabled();
  await expect(copyText).toBeEnabled();

  const nonLinkTitle = `${'長'.repeat(123)}a Node.js`;
  await fixture.request(`/stocks/${stock.id}/title`, 'PATCH', { title: nonLinkTitle });
  await openStockShare();
  await expectIntent(`${nonLinkTitle}\n\n${fixture.url}${stockPath}`);
});
