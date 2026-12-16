import { expect } from 'e2e';
import { test } from '../src/fixtures.ts';

test('REFLECTION-001 振り返りの問いが届き、見えてきたことと根拠を確認できる', async ({
  app,
  browser,
  screen,
  fixture,
}) => {
  const settingsPath = `/#settings/${fixture.projectId}`;
  await app.open(settingsPath);
  const projectName = screen.getByRole('textbox', 'プロジェクト名', { exact: true });
  await expect(projectName).toBeVisible();
  await expect(projectName).not.toBeFocused();
  const advanced = browser.locator('.project-advanced summary');
  await advanced.click();
  const frequency = screen.getByRole('combobox', '振り返りの周期', { exact: true });
  await expect(frequency).toHaveValue('weekly');
  await frequency.selectOption({ label: '毎月' });
  await screen.getByRole('button', '保存', { exact: true }).click();
  await expect(screen.getByText('プロジェクトの設定を保存しました。')).toBeVisible();
  await browser.reload();
  await advanced.click();
  await expect(frequency).toHaveValue('monthly');

  const title = '説明の変化を観察した記録';
  const records = [
    [title, '操作を観察して、説明文を短くした。'],
    ['説明を短くした後の反応', '初回に迷った人が減った。'],
    ['もう一度見た操作の順番', '最後に確認の画面を開いた。'],
  ];
  const stockIds = [];
  for (const [title, text] of records) {
    const { id } = await fixture.request('/stocks', 'POST', {
      project_id: fixture.projectId,
      type: 'text',
      title,
      text,
    });
    stockIds.push(id);
  }
  await app.open(`/#questions/${fixture.projectId}`);
  await expect(screen.getByRole('heading', '振り返り', { exact: true })).toHaveCount(0);
  const jstOffset = 9 * 3600000;
  const today = new Date(Date.now() + jstOffset);
  const cutoff = Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 1) - jstOffset;
  const { projects } = (await fixture.request('/projects')) as {
    projects: { id: string; name: string; description: string; auto_generate_questions: boolean }[];
  };
  const otherProjects = projects.filter(
    (project) => project.id !== fixture.projectId && project.auto_generate_questions,
  );
  const setOtherSchedules = (enabled: boolean) =>
    Promise.all(
      otherProjects.map(({ id, name, description }) =>
        fixture.request(`/projects/${id}`, 'PATCH', {
          name,
          description,
          auto_generate_questions: enabled,
        }),
      ),
    );
  try {
    await setOtherSchedules(false);
    const scheduled = await fetch(`${fixture.url}/api/__e2e__/scheduled?time=${cutoff}`, {
      method: 'POST',
    });
    expect(scheduled.status).toBe(204);
  } finally {
    await setOtherSchedules(true);
  }

  await expect
    .poll(
      async () => {
        const result = (await fixture.request(
          `/questions?project_id=${fixture.projectId}&include_reflections=true`,
        )) as { questions: { is_reflection: number }[] };
        return result.questions.some(({ is_reflection }) => is_reflection === 1);
      },
      { timeout: 30000 },
    )
    .toBe(true);
  await browser.reload();
  const card = browser.locator('.question-grid .question-card');
  const source = card.getByRole('button', title, { exact: true });
  await expect(source).toBeVisible({ timeout: 30000 });
  await expect(browser.locator('.question-grid .question-text')).toContainText(title);
  await source.click();
  await expect(screen.getByRole('heading', title, { exact: true })).toBeVisible();
  await browser.back();
  await expect(source).toBeVisible();

  await card.getByRole('button', /問い・気づきの詳細を開く/).click();
  await expect(screen.getByRole('heading', '見えてきたこと', { exact: true })).toBeVisible();
  await expect(screen.getByText('AIによる見方の提案', { exact: true })).toBeVisible();
  await expect(screen.getByRole('heading', '次に確かめること', { exact: true })).toBeVisible();
  const reason = screen.getByRole('heading', 'そう考えた理由', { exact: true });
  await expect(reason).not.toBeVisible();
  await app.screenshot('reflection-discovery');
  const evidence = browser.locator('.reflection-discovery summary');
  await evidence.click();
  await expect(reason).toBeVisible();
  await expect(
    screen.getByRole('heading', 'まだ確かめていないこと', { exact: true }),
  ).toBeVisible();
  await expect(screen.getByRole('heading', '比較したメモリの記述', { exact: true })).toHaveCount(0);
  const citedStock = screen.getByRole('button', title, { exact: true });
  await expect(citedStock).toBeVisible();
  await expect(screen.getByRole('button', records[2][0], { exact: true })).toBeVisible();
  expect(await browser.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
    true,
  );
  await browser.evaluate(() => {
    document.querySelector('.reflection-discovery')?.scrollIntoView({ block: 'start' });
    return null;
  });
  await app.screenshot('reflection-evidence');
  await citedStock.click();
  await expect(screen.getByRole('heading', title, { exact: true })).toBeVisible();
  await browser.back();
  await expect(screen.getByRole('heading', '見えてきたこと', { exact: true })).toBeVisible();
  await screen.getByRole('button', '編集', { exact: true }).click();
  const edited = '迷った場所をどう確かめる？';
  await screen.getByLabel('問い・気づき', { exact: true }).fill(edited);
  await screen.getByRole('button', '変更を保存', { exact: true }).click();
  await expect(screen.getByRole('heading', edited, { exact: true })).toBeVisible();
  const noteTab = screen.getByRole('tab', 'メモ', { exact: true });
  await noteTab.click();
  const note = '説明を短くする前に、最初の操作で迷う場所を見ておく。';
  const input = screen.getByRole('textbox', 'メモ', { exact: true });
  await input.fill(note);
  await screen.getByRole('button', '変更を保存', { exact: true }).click();
  await expect(screen.getByText('メモを保存しました。', { exact: true })).toBeVisible();
  await browser.reload();
  await expect(screen.getByRole('heading', edited, { exact: true })).toBeVisible();
  await noteTab.click();
  await expect(input).toHaveValue(note);
  const result = await fixture.request(
    `/questions?project_id=${fixture.projectId}&include_reflections=true`,
  );
  const [saved] = result.questions as {
    id: string;
    is_reflection: number;
    stocks: { id: string }[];
  }[];
  expect(saved.is_reflection).toBe(1);
  expect(saved.stocks.map(({ id }) => id)).toEqual([stockIds[0], stockIds[2]]);
  const { question } = (await fixture.request(`/questions/${saved.id}`)) as {
    question: { note: string; discovery_context: { insight: string } };
  };
  expect(question.note).toBe(note);
  await screen.getByRole('tab', '本文', { exact: true }).click();
  await expect(screen.getByText(question.discovery_context.insight, { exact: true })).toBeVisible();

  // 別タブで一覧から外した場合と同じAPIを呼び、開いている詳細の再取得を拒否する。
  await fixture.request(`/questions/${saved.id}`, 'DELETE');
  await expect(screen.getByRole('alert')).toHaveText('問い・気づきが見つかりません。', {
    timeout: 10000,
  });
  await expect(browser.locator('.question-detail-card')).toHaveCount(0);
});
