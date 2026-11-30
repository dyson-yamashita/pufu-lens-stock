import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import worker from '../server';
import { testApp } from './helpers';

let app: Awaited<ReturnType<typeof testApp>>;
beforeEach(async () => {
  app = await testApp();
});
afterEach(async () => {
  vi.restoreAllMocks();
  await app.dispose();
});

async function tick(time: string) {
  const work: Promise<unknown>[] = [];
  worker.scheduled(
    { cron: '* * * * *', scheduledTime: Date.parse(time) } as ScheduledController,
    app.env,
    { ...app.ctx, waitUntil: (task) => work.push(task) },
  );
  await Promise.all(work);
}

it('正時に旧世代の失敗履歴を対応するWorkflowの削除確認後に整理する', async () => {
  const db = app.env.DB;
  const old = new Date(Date.now() - 31 * 86400000).toISOString();
  const recent = new Date().toISOString();
  await db.batch([
    db.prepare(
      `INSERT INTO articles (id,user_id,canonical_url,source_url,title,domain,status,error,generation)
       VALUES ('article','alice','https://example.com/story','https://example.com/story',
         '記事','example.com','failed','取得に失敗しました',2)`,
    ),
    ...[
      ['obsolete', 'article', 'article', 1, old],
      ['current', 'article', 'article', 2, old],
      ['recent', 'article', 'removed', 1, recent],
      ['missing', 'article', 'removed', 1, old],
      ['running', 'article', 'removed', 1, old],
      ['delete-failed', 'article', 'removed', 1, old],
      ['lookup-failed', 'article', 'removed', 1, old],
      ['other-kind', 'question', 'removed', 1, old],
    ].map(([id, kind, target, revision, at]) =>
      db
        .prepare(
          `INSERT INTO processing_jobs (id,user_id,kind,target_id,revision,status,updated_at)
           VALUES (?,'alice',?,?,?,'failed',?)`,
        )
        .bind(id, kind, target, revision, at),
    ),
    db.prepare("INSERT INTO job_dispatch_attempts(job_id) VALUES ('obsolete'),('delete-failed')"),
    db
      .prepare(
        `INSERT INTO ai_calls (id,job_id,user_id,status,result_json,updated_at) VALUES
          ('old-cache','obsolete','alice','done','{}',?),
          ('unconfirmed','obsolete','alice','running',NULL,?)`,
      )
      .bind(old, recent),
  ]);
  const deleted = vi.fn(async (id: string) => {
    expect(await db.prepare('SELECT id FROM processing_jobs WHERE id=?').bind(id).first()).toEqual({
      id,
    });
    if (id === 'delete-failed') throw new Error('temporary API failure');
  });
  const get = vi.fn(async (id: string) => {
    if (id === 'missing') throw new Error('workflows.api.error.instance.not_found');
    if (id === 'lookup-failed') throw new Error('temporary API failure');
    return {
      status: async () => ({ status: id === 'running' ? 'running' : 'errored' }),
      delete: () => deleted(id),
    };
  });
  app.env.ARTICLE_WORKFLOW.get = get as unknown as typeof app.env.ARTICLE_WORKFLOW.get;
  vi.spyOn(console, 'error').mockImplementation(() => {});

  await tick('2026-11-28T00:59Z');
  expect(get).not.toHaveBeenCalled();

  await tick('2026-11-28T01:00Z');
  expect(get.mock.calls.flat().sort()).toEqual([
    'delete-failed',
    'lookup-failed',
    'missing',
    'obsolete',
    'running',
  ]);
  expect(deleted.mock.calls.flat().sort()).toEqual(['delete-failed', 'obsolete']);
  const jobs = await db.prepare('SELECT id FROM processing_jobs ORDER BY id').all();
  expect(jobs.results.map(({ id }) => id)).toEqual([
    'current',
    'delete-failed',
    'lookup-failed',
    'other-kind',
    'recent',
    'running',
  ]);
  expect(
    await db.prepare("SELECT status,error,generation FROM articles WHERE id='article'").first(),
  ).toEqual({ status: 'failed', error: '取得に失敗しました', generation: 2 });
  expect((await db.prepare('SELECT job_id FROM job_dispatch_attempts').all()).results).toEqual([
    { job_id: 'delete-failed' },
  ]);
  expect((await db.prepare('SELECT id,status,retry_blocked FROM ai_calls').all()).results).toEqual([
    { id: 'unconfirmed', status: 'failed', retry_blocked: 1 },
  ]);
});

it('実測のWorkflowインスタンス不存在エラーに対応する失敗履歴だけを整理する', async () => {
  const db = app.env.DB;
  const old = new Date(Date.now() - 31 * 86400000).toISOString();
  const lookupErrors = new Map([
    ['gone-instance', '(instance.not_found) Instance not found'],
    ['gone-workflow', '(workflow.not_found) Workflow not found'],
    ['invalid-id', '(instance.invalid_id) Invalid instance ID'],
    ['similar-code', '(instance.not_found_other) Instance not found'],
    ['embedded-code', 'Lookup failed: (instance.not_found) Instance not found'],
    ['unseparated-code', '(instance.not_found)Unexpected lookup failure'],
  ]);
  await db.batch(
    [...lookupErrors.keys()].map((id) =>
      db
        .prepare(
          `INSERT INTO processing_jobs (id,user_id,kind,target_id,revision,status,updated_at)
           VALUES (?,'alice','article','removed',1,'failed',?)`,
        )
        .bind(id, old),
    ),
  );
  const get = vi.fn(async (id: string) => {
    throw new Error(lookupErrors.get(id));
  });
  app.env.ARTICLE_WORKFLOW.get = get;
  vi.spyOn(console, 'error').mockImplementation(() => {});

  await tick('2026-11-28T01:00Z');

  expect(get.mock.calls.flat().sort()).toEqual([...lookupErrors.keys()].sort());
  const jobs = await db.prepare('SELECT id FROM processing_jobs ORDER BY id').all();
  expect(jobs.results.map(({ id }) => id)).toEqual([
    'embedded-code',
    'gone-workflow',
    'invalid-id',
    'similar-code',
    'unseparated-code',
  ]);
});

it('前の10件が確認待ちでも次の正時に後続の失敗履歴を整理する', async () => {
  const db = app.env.DB;
  const old = new Date(Date.now() - 31 * 86400000).toISOString();
  const blocked = Array.from({ length: 10 }, (_, index) => `blocked-${index}`);
  await db.batch(
    [...blocked, 'later'].map((id) =>
      db
        .prepare(
          `INSERT INTO processing_jobs (id,user_id,kind,target_id,revision,status,updated_at)
           VALUES (?,'alice','article','removed',1,'failed',?)`,
        )
        .bind(id, old),
    ),
  );
  const get = vi.fn(async (id: string) => {
    if (id === 'later') throw new Error('workflows.api.error.instance.not_found');
    return { status: async () => ({ status: 'running' }) };
  });
  app.env.ARTICLE_WORKFLOW.get = get as unknown as typeof app.env.ARTICLE_WORKFLOW.get;

  await tick('2026-11-28T00:00Z');
  expect(get.mock.calls.flat()).toEqual(blocked);
  expect(await db.prepare("SELECT id FROM processing_jobs WHERE id='later'").first('id')).toBe(
    'later',
  );

  get.mockClear();
  await tick('2026-11-28T01:00Z');
  expect(get.mock.calls.flat()).toEqual(['later']);
  expect(await db.prepare("SELECT id FROM processing_jobs WHERE id='later'").first()).toBeNull();
});
