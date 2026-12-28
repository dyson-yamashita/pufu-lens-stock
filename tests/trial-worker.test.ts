import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { Miniflare } from 'miniflare';
import { expect, it, vi } from 'vitest';
import { trialWorker, stockWorker } from '../cloudflare.config';
import worker, { jstDay } from '../server/trial-metrics';
import { trialEvents } from '../shared/trial-metrics';

const origin = 'https://app.example.org';
const url = origin + '/api/trial-metrics';
const headers = {
  'sec-fetch-site': 'same-origin',
  origin: 'null',
  'content-type': 'application/x-trial-event',
};
it('本体の診断を維持し、計測だけを専用経路に隔離し、既定は停止', () => {
  const env = {
    APP_URL: origin,
    D1_DATABASE_ID: '11111111-1111-4111-8111-111111111111',
    OAUTH_KV_ID: '1'.repeat(32),
  };
  expect(stockWorker('prod', env).observability).toMatchObject({
    logs: { invocationLogs: true },
    traces: { enabled: true },
  });
  expect(trialWorker(env)).toMatchObject({
    workersDev: false,
    previewUrls: false,
    observability: {
      logs: { enabled: false, invocationLogs: false, persist: false },
      traces: { enabled: false, persist: false },
    },
    triggers: expect.arrayContaining([{ type: 'fetch', pattern: origin + '/api/trial-metrics*' }]),
    env: { ENABLED: { value: 'false' }, DB: { id: env.D1_DATABASE_ID } },
  });
});

it('専用Workerは許可した固定値だけをD1で競合なく集計する', async () => {
  const bundle = await build({
    entryPoints: ['server/trial-metrics.ts'],
    bundle: true,
    write: false,
    format: 'esm',
  });
  const runtime = new Miniflare({
    modules: true,
    script: bundle.outputFiles[0].text,
    compatibilityDate: '2026-07-30',
    bindings: { ENABLED: 'true', APP_URL: origin },
    d1Databases: ['DB'],
    ratelimits: { LIMITER: { namespace_id: '1002', simple: { limit: 16, period: 60 } } },
  });
  try {
    const db = await runtime.getD1Database('DB');
    const migration = await readFile('migrations/0073_trial_metrics.sql', 'utf8');
    await db.prepare(migration).run();
    const send = async (body: string, extra: Record<string, string> = {}, path = url) =>
      (
        await runtime.dispatchFetch(path, {
          method: 'POST',
          body,
          headers: { ...headers, ...extra },
        })
      ).status;
    expect((await runtime.dispatchFetch(url)).status).toBe(405);
    for (const extra of [
      { origin: 'https://other.example' },
      { 'sec-fetch-site': 'same-site' },
      { 'content-type': 'text/plain' },
      { cookie: 'private-trial' },
      { authorization: 'private-trial' },
      { referer: origin },
    ] as Record<string, string>[])
      expect(await send('trial_started', extra)).toBeGreaterThanOrEqual(400);
    expect(await send('trial_started', {}, url + '?private-trial')).toBe(400);
    for (const invalid of [
      'trial_edit_started:applied',
      'trial_login_click',
      'trial_login_click:other',
      'trial_started\n',
      'private-trial',
      'x'.repeat(1000),
    ])
      expect(await send(invalid)).toBeGreaterThanOrEqual(400);
    const day = jstDay(Date.now());
    expect(
      await Promise.all(
        [...trialEvents, ...Array<string>(5).fill('trial_started')].map((event) => send(event)),
      ),
    ).toEqual(Array(11).fill(204));
    const { results } = await db.prepare('SELECT * FROM trial_metrics').all();
    expect(results).toHaveLength(6);
    for (const wire of trialEvents) {
      const [event, segment = ''] = wire.split(':');
      expect(results).toContainEqual({
        day,
        event,
        segment,
        total: event === 'trial_started' ? 6 : 1,
      });
    }
    // 固定したJST日曜日時点で完了した2週を比較。開始0はNULL。
    await db.prepare('DELETE FROM trial_metrics').run();
    await db
      .prepare(
        `INSERT INTO trial_metrics VALUES
       ('2026-06-14','trial_started','',8),
       ('2026-06-15','trial_login_click','unapplied',1),
       ('2026-06-22','trial_started','',4),
       ('2026-06-28','trial_login_click','applied',1),
       ('2026-06-29','trial_started','',9)`,
      )
      .run();
    const sql = (await readFile('docs/trial-metrics.sql', 'utf8')).replace(
      "date('now', '+9 hours')",
      "date('2026-07-05')",
    );
    const report = (await db.prepare(sql).all()).results;
    expect(report).toHaveLength(16);
    expect(report[0]).toMatchObject({
      grain: 'week',
      start_day: '2026-06-15',
      starts: 0,
      login_unapplied: 1,
      login_click_pct: null,
    });
    expect(report[1]).toMatchObject({
      grain: 'week',
      start_day: '2026-06-22',
      starts: 4,
      login_applied: 1,
      login_click_pct: 25,
    });
    expect(report[15]).toMatchObject({ grain: 'day', start_day: '2026-06-28', login_clicks: 1 });
  } finally {
    await runtime.dispose();
  }
});

it('JSTの日付境界と停止中の90日保持。障害時も生データをログに書かない', async () => {
  const now = Date.parse('2026-06-29T15:00:00Z');
  expect(jstDay(now - 1)).toBe('2026-06-29');
  expect(jstDay(now)).toBe('2026-06-30');
  const run = vi.fn();
  const bind = vi.fn(() => ({ run }));
  const env = {
    APP_URL: origin,
    ENABLED: 'false',
    DB: { prepare: vi.fn(() => ({ bind })) } as unknown as D1Database,
    LIMITER: { limit: vi.fn(async () => ({ success: false })) },
  };
  const request = () => new Request(url, { method: 'POST', headers, body: 'trial_started' });
  expect((await worker.fetch(request(), env)).status).toBe(404);
  env.ENABLED = 'true';
  expect((await worker.fetch(request(), env)).status).toBe(429);
  expect(run).not.toHaveBeenCalled();
  env.LIMITER.limit.mockRejectedValue(new Error('private-trial'));
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    expect((await worker.fetch(request(), env)).status).toBe(503);
    expect(log).not.toHaveBeenCalled();
  } finally {
    log.mockRestore();
  }
  env.ENABLED = 'false';
  await worker.scheduled({ scheduledTime: now }, env);
  expect(bind).toHaveBeenCalledWith('2026-04-02');
  expect(run).toHaveBeenCalledOnce();
});
