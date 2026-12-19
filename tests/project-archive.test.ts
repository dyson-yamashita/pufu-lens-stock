import { afterEach, beforeEach, expect, it } from 'vitest';
import type { Project } from '../shared/domain';
import { testApp } from './helpers';
import { callMcpTool, mcpToken } from './mcp-helpers';
import { searchStock } from './search-helpers';

let app: Awaited<ReturnType<typeof testApp>>;
beforeEach(async () => {
  app = await testApp();
});
afterEach(async () => app.dispose());

const archive = (archived: boolean, id = 'alice-project') =>
  app.request(`/api/v1/projects/${id}/archive`, { method: 'PATCH', body: { archived } });
async function projects(query = '') {
  return ((await (await app.request('/api/v1/projects' + query)).json()) as { projects: Project[] })
    .projects;
}

it('本人だけが状態を変更でき、再送・通常の設定保存・復元で内容を失わない', async () => {
  await searchStock(app, 'saved');
  const original = await projects();
  expect(original).toHaveLength(2);
  expect((await archive(true, 'bob-project')).status).toBe(404);
  const path = '/api/v1/projects/alice-project/archive';
  expect((await app.request(path, { method: 'PATCH', body: { archived: 'false' } })).status).toBe(
    400,
  );
  const { token } = (await (
    await app.request('/api/v1/tokens', { method: 'POST', body: { name: 'Shortcut' } })
  ).json()) as { token: string };
  expect(
    (
      await app.request(path, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: { archived: true },
      })
    ).status,
  ).toBe(403);
  const shortcutProjects = async () => {
    const response = await app.request('/api/v1/projects?include_archived=true', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(response.status).toBe(200);
    return ((await response.json()) as { projects: Project[] }).projects.map((p) => p.id);
  };
  expect(await projects()).toEqual(original);
  for (let i = 0; i < 2; i++) expect((await archive(true)).status).toBe(200);
  expect(
    (
      await app.request('/api/v1/projects/alice-project', {
        method: 'PATCH',
        body: { name: 'Alice project' },
      })
    ).status,
  ).toBe(200);
  expect(await shortcutProjects()).toEqual(['alice-second']);
  expect((await projects()).map((p) => p.id)).toEqual(['alice-second']);
  expect(await projects('?include_archived=true')).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: 'alice-project', archived: true, count: 1 }),
      expect.objectContaining({ id: 'alice-second', archived: false }),
    ]),
  );
  expect((await archive(false)).status).toBe(200);
  expect(await projects()).toEqual(original);
  expect(await shortcutProjects()).toEqual(original.map((p) => p.id));
});

it.each([{ selection: null }, { selection: ['alice-project', 'alice-second'] }])(
  '既存のMCP許可 %j でも一覧・詳細・書き込みを停止し、復元後に再開する',
  async ({ selection }) => {
    const stock_id = await searchStock(app, 'archived');
    await searchStock(app, 'hidden', { project: 'alice-second' });
    await app.env.DB.prepare(
      "UPDATE projects SET show_in_all_lists=0 WHERE id='alice-second'",
    ).run();
    const token = await mcpToken(app, selection);
    const call = (tool: string, args = {}) => callMcpTool(app, token, tool, args);
    const write = {
      project_id: 'alice-project',
      type: 'text',
      text: '保留',
      request_id: crypto.randomUUID(),
    };
    expect((await archive(true)).status).toBe(200);
    expect((await call('list_projects')).structuredContent).toMatchObject({
      projects: [{ id: 'alice-second' }],
    });
    expect((await call('list_stocks')).structuredContent?.total).toBe(selection ? 1 : 0);
    expect((await call('list_stocks', { project_id: 'alice-project' })).isError).toBe(true);
    expect((await call('get_stock', { stock_id })).isError).toBe(true);
    expect((await call('add_stock', write)).isError).toBe(true);
    expect(
      await app.env.DB.prepare(
        "SELECT COUNT(*) FROM stocks WHERE project_id='alice-project'",
      ).first('COUNT(*)'),
    ).toBe(1);
    if (selection === null) {
      expect((await archive(true, 'alice-second')).status).toBe(200);
      expect((await call('list_projects')).structuredContent).toMatchObject({ projects: [] });
      expect((await call('list_stocks')).structuredContent?.total).toBe(0);
      expect((await archive(false, 'alice-second')).status).toBe(200);
    }
    expect((await archive(false)).status).toBe(200);
    expect((await call('list_projects')).structuredContent?.projects).toHaveLength(2);
    expect((await call('get_stock', { stock_id })).isError).not.toBe(true);
    expect((await call('add_stock', write)).isError).not.toBe(true);
  },
);
