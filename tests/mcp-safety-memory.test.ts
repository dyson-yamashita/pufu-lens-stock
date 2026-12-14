import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { dirtyMemoryStatements } from '../server/infrastructure/db';
import { MemoryWorkflow } from '../server/infrastructure/jobs/workflows';
import { mockEvent, mockStep, testApp } from './helpers';
import { callMcpTool, mcpToken } from './mcp-helpers';

let app: Awaited<ReturnType<typeof testApp>>;
const projectId = 'alice-project';
const prompts: string[] = [];
beforeEach(async () => {
  app = await testApp();
  prompts.length = 0;
  app.env.AI = {
    run: vi.fn(async (_model, options) => {
      const prompt = options.messages[1].content;
      prompts.push(prompt);
      // 出典を明示しない「関心」にもブロック対象が残り得る。
      return {
        response: {
          interests: [prompt.includes('SECRET') ? 'SECRET' : '公開可能'],
          knowledge: [],
          questions: [],
        },
      };
    }),
  };
  const { DB } = app.env;
  await DB.batch([
    ...['safe', 'blocked', 'pending', 'review'].map((status) =>
      DB.prepare(
        `INSERT INTO articles(id,user_id,canonical_url,source_url,title,domain,status,summary_json,mcp_status)
         VALUES (?,'alice',?,'',?,'','ready',?,?)`,
      ).bind(
        status,
        status,
        status,
        JSON.stringify({
          overview: status === 'safe' ? '対象記事' : 'SECRET',
          keyPoints: [],
          topics: [],
        }),
        status,
      ),
    ),
    DB.prepare(`INSERT INTO stocks(id,user_id,project_id,article_id,note)
      SELECT id,'alice','alice-project',id,'本人のメモ' FROM articles`),
    DB.prepare(`INSERT INTO stocks(id,user_id,project_id,article_id,note,mcp_status)
      VALUES ('copy','alice','alice-second','safe','SECRET','blocked')`),
    ...dirtyMemoryStatements(app.env, 'alice', [projectId]),
  ]);
});
afterEach(async () => app.dispose());

async function execute(target = projectId, step = mockStep()) {
  const job = await app.env.DB.prepare(
    'SELECT id,revision FROM processing_jobs WHERE target_id=? AND kind=? ORDER BY revision DESC LIMIT 1',
  )
    .bind(target, target === projectId ? 'project_memory' : 'user_memory')
    .first<{ id: string; revision: number }>();
  await new MemoryWorkflow(app.ctx, app.env).run(mockEvent(job!.id), step);
  return job!.revision;
}

async function permit(allow: boolean) {
  const path = '/api/v1/stocks/blocked/mcp-safety';
  const { version } = (await (await app.request(path)).json()) as { version: string };
  expect((await app.request(path, { method: 'POST', body: { version, allow } })).status).toBe(200);
}

const call = (token: string, revision?: number, name = 'get_project_memory') =>
  callMcpTool(app, token, name, { project_id: projectId, revision });

it('自動更新と全件更新は許可済みの記事と保存先のメモだけを送る', async () => {
  await execute();
  await execute('alice');
  expect(
    (
      await app.request('/api/v1/memory/rebuild', {
        method: 'POST',
        body: { project_id: projectId, mode: 'full' },
      })
    ).status,
  ).toBe(202);
  await execute();
  expect(prompts).toHaveLength(3);
  for (const prompt of prompts) {
    expect(JSON.parse(prompt).sources).toMatchObject([{ articleId: 'safe', note: '本人のメモ' }]);
    expect(prompt).not.toContain('SECRET');
  }
});

it('許可取消直後からMCPの本文・履歴を隠し、差分更新で再利用せず、安全な版は保持する', async () => {
  const safe = await execute();
  await permit(true);
  const approved = await execute();
  const token = await mcpToken(app, projectId, ['memories:read']);
  expect(JSON.stringify(await call(token))).toContain('SECRET');
  await permit(false);
  const current = await call(token);
  expect(current.structuredContent).toMatchObject({ memory: null, coverage: { ready_count: 1 } });
  expect(JSON.stringify(current)).not.toContain('SECRET');
  expect((await call(token, approved)).structuredContent).toMatchObject({ status: 404 });
  expect(
    (await call(token, undefined, 'list_project_memory_versions')).structuredContent,
  ).toMatchObject({ versions: [{ revision: safe }] });
  expect((await call(token, safe)).structuredContent).toMatchObject({
    version: { revision: safe },
  });
  expect(
    await (await app.request(`/api/v1/memory/history/${approved}?project_id=${projectId}`)).text(),
  ).toContain('SECRET');
  prompts.length = 0;
  await execute();
  expect(prompts).toHaveLength(1);
  expect(prompts[0]).not.toMatch(/SECRET|currentMemory/);
  expect((await call(token)).structuredContent).toMatchObject({ memory: { article_count: 1 } });
  expect((await app.request('/api/v1/stocks/blocked', { method: 'DELETE' })).status).toBe(200);
  expect((await call(token, approved)).structuredContent).toMatchObject({ status: 404 });
});

it('入力取得後に許可が取り消されると旧版をAIに送信せず、履歴に残さない', async () => {
  await permit(true);
  await execute(
    projectId,
    mockStep(undefined, async (name) => {
      if (name.startsWith('memory-part-0')) await permit(false);
    }),
  );
  expect(prompts).toEqual([]);
  expect(await app.env.DB.prepare('SELECT 1 FROM memories').first()).toBeNull();
  expect((await app.env.MEMORY_HISTORY.list()).objects).toEqual([]);
});
