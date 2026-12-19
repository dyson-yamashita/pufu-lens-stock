import { expect } from 'e2e';
import { test } from '../src/fixtures.ts';

test('ARCHIVE-001 プロジェクトのアーカイブと復元を再読込後も反映する', async ({
  app,
  browser,
  screen,
  fixture,
}) => {
  const showSidebar = async () => {
    const menu = screen.getByRole('button', 'メニューを開く', { exact: true });
    if (await menu.isVisible()) await menu.click();
  };
  const sidebar = browser.locator('#sidebar');
  const project = sidebar.getByText(fixture.projectName, { exact: true });
  const archive = sidebar.getByText('アーカイブ', { exact: true });
  const normal = browser
    .locator('#sidebar nav > .project-nav')
    .filter({ hasText: fixture.projectName });
  const settings = screen.getByRole('button', '設定', { exact: true });

  await fixture.request('/projects', 'POST', { name: '通常の保存先' });
  await fixture.request('/questions', 'POST', {
    project_id: fixture.projectId,
    text: '以前の問い',
  });
  await app.open('/');
  await expect(screen.getByRole('heading', 'すべてのストック')).toBeVisible();
  await showSidebar();
  await expect(normal).toBeVisible();
  await expect(archive).toHaveCount(0);
  await project.click();
  await settings.click();
  let archiveRequests = 0;
  await browser.route(
    `${fixture.url}/api/v1/projects/${fixture.projectId}/archive`,
    async (route) => {
      if (route.request.method === 'PATCH') archiveRequests++;
      await route.continue();
    },
  );
  const archiveButton = screen.getByRole('button', 'アーカイブする', { exact: true });
  const confirmation = screen.getByRole('dialog', 'アーカイブしますか？', { exact: true });
  await archiveButton.click();
  await expect(confirmation).toContainText(fixture.projectName);
  await expect(confirmation).toContainText('MCP');
  await confirmation.getByRole('button', 'キャンセル').click();
  await expect(archiveButton).toBeFocused();
  await archiveButton.click();
  await expect(confirmation).toBeVisible();
  await browser.keyboard.press('Escape');
  await expect(confirmation).toHaveCount(0);
  expect(archiveRequests).toBe(0);
  await archiveButton.click();
  await confirmation.getByRole('button', 'アーカイブする', { exact: true }).click();
  await expect(screen.getByText('プロジェクトをアーカイブしました。')).toBeVisible();
  expect(archiveRequests).toBe(1);
  await browser.reload();
  await expect(screen.getByRole('heading', 'すべてのストック')).toBeVisible();
  await expect(
    browser.locator('#project-scope option').filter({ hasText: fixture.projectName }),
  ).toHaveCount(0);
  await showSidebar();
  await expect(archive).toBeVisible();
  await expect(normal).toHaveCount(0);
  await expect(project).toBeHidden();
  await archive.click();
  await expect(project).toBeVisible();
  await project.click();
  await expect(settings).toBeVisible();

  await app.open('/#questions');
  await browser.locator('.question-project').filter({ hasText: fixture.projectName }).click();
  await expect(settings).toBeVisible();
  await expect(browser.locator('#project-scope')).toHaveCount(0);
  await browser.locator('.header-actions .button.primary').click();
  await expect(browser.locator('#question-project')).toHaveValue(fixture.projectId);
  const text = '保存先を確認する問い';
  await browser.locator('#question-text').fill(text);
  await browser.locator('dialog .form-actions .button.primary').click();
  await expect(screen.getByText(text, { exact: true })).toBeVisible();
  const { questions } = (await fixture.request(`/questions?project_id=${fixture.projectId}`)) as {
    questions: { project_id: string; text: string }[];
  };
  expect(questions.find((question) => question.text === text)).toMatchObject({
    project_id: fixture.projectId,
    text,
  });

  await settings.click();
  await screen.getByRole('button', 'アーカイブから戻す', { exact: true }).click();
  await expect(screen.getByText('プロジェクトを一覧に戻しました。')).toBeVisible();
  expect(archiveRequests).toBe(2);
  await browser.reload();
  await expect(screen.getByRole('button', 'アーカイブする', { exact: true })).toBeVisible();
  await showSidebar();
  await expect(normal).toBeVisible();
  await expect(archive).toHaveCount(0);
});
