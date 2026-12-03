import { expect } from 'e2e';
import { test, requestId } from '../src/fixtures.ts';

test('STOCK-002 URL記事の取得中・完了と取得失敗後の本文補完による再試行を確認する', async ({
  app,
  screen,
  browser,
  fixture,
}) => {
  const key = requestId();
  const sourceUrl = `https://example.com/pufu-e2e/article?key=${key}`;
  await app.open(`/#project/${fixture.projectId}`);
  await screen.getByRole('button', '記事をストック', { exact: true }).click();
  await screen.getByLabel('投稿URL').fill(sourceUrl);
  await screen.getByRole('button', 'ストックする', { exact: true }).click();
  // The first reload may still be queued; allow the UI's 5s polling cycle to observe extraction.
  await expect(browser.locator('.article-card .status')).toHaveText('本文を取得中', {
    timeout: 15000,
  });
  const released = await fetch(`${fixture.url}/api/__e2e__/articles/${key}/release`, {
    method: 'POST',
  });
  expect(released.ok).toBe(true);
  await expect(browser.locator('.article-card .article-title')).toHaveText('E2EのURL記事', {
    timeout: 15000,
  });
  await expect(browser.locator('.article-card .status')).toHaveCount(0, { timeout: 15000 });
  await expect(browser.locator('.article-card .stock-og-image')).toBeVisible();
  expect(
    await browser.evaluate(async () => {
      const image = document.querySelector<HTMLImageElement>('.article-card .stock-og-image')!;
      await image.decode();
      return image.naturalWidth > 0 && document.documentElement.scrollWidth <= window.innerWidth;
    }),
  ).toBe(true);
  await screen.getByRole('button', 'E2EのURL記事', { exact: true }).click();
  await expect(browser.locator('.detail-summary .stock-og-image')).toBeVisible();
  await expect(browser.locator('.detail-summary')).toContainText(
    '保存と要約を分離し、失敗後も同じストックで再試行します。',
  );
  await screen.getByRole('button', '取得した本文', { exact: true }).click();
  await expect(browser.locator('.article-body')).toContainText('URLから取得した記事です。');
  await expect(screen.getByRole('button', '本文を編集')).toHaveCount(0);
  await browser.reload();
  await expect(browser.locator('.stock-detail-page')).toBeVisible();
  await expect(browser.locator('.detail-summary .stock-og-image')).toBeVisible();
  await expect(browser.locator('.detail-summary')).toContainText(
    '保存と要約を分離し、失敗後も同じストックで再試行します。',
  );
  await screen.getByRole('button', '前の画面に戻る', { exact: true }).click();

  const failedUrl = `https://example.com/pufu-e2e/article?key=${requestId()}&fail=true`;
  await screen.getByRole('button', '記事をストック', { exact: true }).click();
  await screen.getByLabel('投稿URL').fill(failedUrl);
  await screen.getByRole('button', 'ストックする', { exact: true }).click();
  await expect(browser.locator('.article-card .status')).toHaveText('取得失敗', { timeout: 30000 });
  const before = (await fixture.request(`/stocks?project_id=${fixture.projectId}`)) as {
    stocks: { id: string; source_url: string; status: string }[];
  };
  const failed = before.stocks.find((stock) => stock.source_url === failedUrl)!;
  expect(failed.status).toBe('failed');
  await screen.getByRole('button', 'example.com', { exact: true }).click();
  await expect(browser.locator('.detail-summary')).toContainText('robots.txt でクロールが禁止');
  // Prime the old/null body cache before retrying; the page stays mounted after success.
  await screen.getByRole('button', '取得した本文', { exact: true }).click();
  await expect(browser.locator('.article-body')).toBeVisible();
  await screen.getByRole('button', '要約', { exact: true }).click();
  const supplemental =
    '取得できなかった記事の本文を補完します。\n同じストックで再試行し、重複保存しません。'.repeat(
      8,
    );
  await screen.getByLabel('本文を補完して再試行（任意）').fill(supplemental);
  await screen.getByRole('button', 'この本文で再試行', { exact: true }).click();
  await expect(screen.getByRole('dialog')).toHaveCount(0);
  await expect(browser.locator('.stock-detail-page')).toBeVisible();
  // Retry completion is asynchronous; allow the next 5s detail poll plus request latency.
  await expect(browser.locator('.detail-summary')).toContainText(
    '同じストックで再試行し、重複保存しません。',
    { timeout: 15000 },
  );
  await screen.getByRole('button', '取得した本文', { exact: true }).click();
  await expect(browser.locator('.article-body')).toHaveText(supplemental);
  await browser.reload();
  await expect(browser.locator('.stock-detail-page')).toBeVisible();
  await expect(browser.locator('.detail-summary')).toContainText(
    '同じストックで再試行し、重複保存しません。',
  );
  await screen.getByRole('button', '取得した本文', { exact: true }).click();
  await expect(browser.locator('.article-body')).toHaveText(supplemental);
  const after = (await fixture.request(`/stocks?project_id=${fixture.projectId}`)) as {
    stocks: { id: string; source_url: string; project_id: string; status: string }[];
  };
  expect(after.stocks).toHaveLength(2);
  expect(after.stocks.find((stock) => stock.source_url === sourceUrl)).toMatchObject({
    project_id: fixture.projectId,
    status: 'ready',
  });
  expect(after.stocks.find((stock) => stock.source_url === failedUrl)).toMatchObject({
    id: failed.id,
    project_id: fixture.projectId,
    status: 'ready',
  });

  await screen.getByRole('button', '前の画面に戻る', { exact: true }).click();
  await screen.getByRole('button', '記事をストック', { exact: true }).click();
  const shortUrl = `https://example.com/pufu-e2e/article?key=${requestId()}&short=true`;
  await screen.getByLabel('投稿URL').fill(shortUrl);
  await screen.getByRole('button', 'ストックする', { exact: true }).click();
  await expect(browser.locator('.article-card .status')).toHaveText('取得失敗', { timeout: 30000 });
  await browser.locator('.article-card:has(.status-failed) .article-title').click();
  await browser.reload();
  await screen.getByRole('button', '取得した本文', { exact: true }).click();
  await expect(browser.locator('.article-body')).toHaveText('取得できた短い本文です。');

  await screen.getByRole('button', '前の画面に戻る', { exact: true }).click();
  await screen.getByRole('button', '記事をストック', { exact: true }).click();
  const deckUrl = `https://speakerdeck.com/pufu-e2e/deck?key=${requestId()}&slide=7`;
  await screen.getByLabel('投稿URL').fill(deckUrl);
  await screen.getByRole('button', 'ストックする', { exact: true }).click();
  const deckButton = screen.getByRole('button', 'E2EのSpeaker Deck資料', { exact: true });
  await expect(deckButton).toBeVisible({ timeout: 15000 });
  await deckButton.click();
  await screen.getByRole('button', '取得した本文', { exact: true }).click();
  await expect(browser.locator('.article-body')).toHaveText(
    Array.from(
      { length: 7 },
      (_, index) =>
        `${index + 1}枚目。公開Transcriptのテスト用本文です。ストックの詳細から確認します。`,
    ).join('\n\n'),
  );

  await screen.getByRole('button', '前の画面に戻る', { exact: true }).click();
  await screen.getByRole('button', '記事をストック', { exact: true }).click();
  const artifactUrl = `https://pufue2e123.artifactshare.link/?key=${requestId()}`;
  await screen.getByLabel('投稿URL').fill(artifactUrl);
  await screen.getByRole('button', 'ストックする', { exact: true }).click();
  const artifactButton = screen.getByRole('button', 'E2EのArtifact Share記事', { exact: true });
  await expect(artifactButton).toBeVisible({ timeout: 15000 });
  await artifactButton.click();
  await expect(screen.getByRole('link', '元の記事を開く', { exact: true })).toHaveAttribute(
    'href',
    artifactUrl,
  );
  await screen.getByRole('button', '取得した本文', { exact: true }).click();
  await expect(browser.locator('.article-body')).toHaveText(
    'Artifact Shareの埋め込みHTMLから取得した、スキル設計の資料本文です。'.repeat(8),
  );

  const { publication } = (await fixture.request(
    `/projects/${fixture.projectId}/publication`,
    'PATCH',
    {
      is_public: true,
      public_description: '',
    },
  )) as { publication: { public_id: string } };
  await app.clearState();
  await app.open(`/p/${publication.public_id}`);
  const preview = browser.locator('.public-stock-card .public-summary + .article-og-preview img');
  const stockId = after.stocks.find((stock) => stock.source_url === sourceUrl)!.id;
  await expect(preview).toHaveAttribute(
    'src',
    `/api/public/projects/${publication.public_id}/stocks/${stockId}/og-image`,
  );
  const publicPreview = await browser.evaluate(async () => {
    const image = document.querySelector<HTMLImageElement>('.public-stock-card .stock-og-image')!;
    image.scrollIntoView({ block: 'center' });
    await image.decode();
    const { x, y, width, height } = image.getBoundingClientRect();
    return {
      x: x + width / 2,
      y: y + height / 2,
      displayed: image.naturalWidth > 0 && width > 0 && width <= 320,
    };
  });
  expect(publicPreview.displayed).toBe(true);
  await browser.mouse.move(publicPreview.x, publicPreview.y);
  await browser.mouse.down();
  await browser.mouse.up();
  await expect(browser.locator('.public-stock-detail .stock-og-image')).toBeVisible();
});
