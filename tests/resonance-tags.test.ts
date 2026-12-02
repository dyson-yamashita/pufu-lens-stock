import { readFile } from 'node:fs/promises';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../server/api/app';
import type { Env } from '../server/env';
import * as auth from '../server/features/auth/auth';
import * as security from '../server/infrastructure/security';
import type { PufuScore } from '../shared/pufu';
import { pauseOperation, testApp } from './helpers';

const suggestions = ['小さく試して学ぶ', '速さと品質の両立', '正しさをどう確かめるか'];
const alternatives = ['早めに違いを見つける', 'いつ立ち止まるか', '学びをチームに残す'];
const ready = (tags: string[]) => ({ status: 'ready', tags });
const provider = (tags: string[]) => ({ response: { tags } });
const score: PufuScore = JSON.parse(
  await readFile(new URL('./fixtures/pufu-sparse.json', import.meta.url), 'utf8'),
);
const newScore = (text: string) =>
  JSON.stringify({
    ...score,
    gainingGoal: { ...score.gainingGoal, text },
  });

describe('公開共有の共鳴タグ', () => {
  let app: Awaited<ReturnType<typeof testApp>>;
  let ai: ReturnType<typeof vi.fn<NonNullable<Env['AI']>['run']>>;
  const project = { kind: 'project' };
  const stock = { kind: 'stock', id: 'stock' };
  const endpoint = (key: string) => `/api/public/projects/${key}/resonance-tags`;
  const anonymous = { Cookie: '' };
  const owner = { Cookie: 'stock_session=alice-session' };
  const request = (
    target: object = project,
    mode = 'auto',
    key = 'public-example',
    headers: Record<string, string> = anonymous,
  ) => app.request(endpoint(key), { method: 'POST', body: { ...target, mode }, headers });
  // This calls the same app as testApp without draining its shared waitUntil queue.
  const requestWithoutDraining = async (target: object, mode: string) =>
    createApp().fetch(
      new Request(app.env.APP_URL + endpoint('public-example'), {
        method: 'POST',
        body: JSON.stringify({ ...target, mode }),
        headers: { Origin: app.env.APP_URL, 'Content-Type': 'application/json' },
      }),
      app.env,
      app.ctx,
    );
  const attemptCount = () =>
    app.env.DB.prepare('SELECT COUNT(*) AS count FROM public_resonance_attempts').first('count');

  function occupyBudget(count: number, projectId: string | null, active: boolean) {
    return app.env.DB.prepare(
      `WITH RECURSIVE sequence(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM sequence WHERE n<?)
       INSERT INTO public_resonance_attempts(token,project_id,active_until)
       SELECT lower(hex(randomblob(16))),?,? FROM sequence`,
    )
      .bind(count, projectId, active ? '2099-01-01' : '2000-01-01')
      .run();
  }

  beforeEach(async () => {
    app = await testApp();
    ai = vi.fn(async () => provider(suggestions));
    app.env.AI = { run: ai };
    const DB = app.env.DB;
    await DB.batch([
      DB.prepare(`UPDATE projects SET is_public=1,public_id='public-example',
        public_description='判断の根拠を共有する取り組み',description='SECRET_PROJECT_DESCRIPTION'
        WHERE id='alice-project'`),
      DB.prepare("UPDATE projects SET public_id='private-example' WHERE id='alice-second'"),
      DB.prepare(
        `INSERT INTO articles(id,user_id,canonical_url,source_url,title,domain,status,summary_json,input_text)
        VALUES ('article','alice','https://example.com/a','https://example.com/a','小さな実験の記録','example.com','ready',?,'SECRET_STOCK_BODY')`,
      ).bind(
        JSON.stringify({
          overview: '先に一部の人と試した',
          keyPoints: ['事前に判断基準を決める'],
          private_extra: 'SECRET_SUMMARY_EXTRA',
        }),
      ),
      DB.prepare(`INSERT INTO stocks(id,user_id,project_id,article_id,note) VALUES
        ('stock','alice','alice-project','article','SECRET_STOCK_NOTE'),
        ('private-stock','alice','alice-second','article','SECRET_STOCK_NOTE')`),
      DB.prepare(`INSERT INTO questions(id,project_id,source,status,text,note) VALUES
        ('question','alice-project','user','ready','速さと品質をどう両立するか','SECRET_QUESTION_NOTE'),
        ('pending','alice-project','user','queued','SECRET_PENDING_QUESTION',''),
        ('private-question','alice-second','user','ready','SECRET_PRIVATE_QUESTION','')`),
      DB.prepare(
        `INSERT INTO pufu_scores(id,user_id,project_id,task,input_json,score_json,editor_version,status,current_phase)
        VALUES ('pufu','alice','alice-project','検証の進め方','{"memory":"SECRET_PUFU_CONTEXT"}',?,'0.9.20','ready',2),
        ('unlinked','alice','alice-project','SECRET_UNLINKED_TASK','{}',?,'0.9.20','ready',1)`,
      ).bind(newScore('次の局面を見直す'), newScore('SECRET_UNLINKED_SCORE')),
      DB.prepare("INSERT INTO pufu_questions(pufu_id,question_id) VALUES ('pufu','question')"),
      DB.prepare(
        `INSERT INTO pufu_phases(pufu_id,number,score_json,created_at,updated_at)
        VALUES ('pufu',1,?,'2026-11-01','2026-11-01')`,
      ).bind(newScore('最初の局面を小さく試す')),
      DB.prepare(`INSERT INTO memories(id,user_id,project_id,revision,text,data_json,article_count,model)
        VALUES ('memory','alice','alice-project',1,'SECRET_MEMORY','{}',0,'test')`),
    ]);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await app.dispose();
  });

  it('匿名で対象の公開フィールドから3件生成し、公開対象・局面別に再利用する', async () => {
    const cases = [
      [project, {}],
      [
        stock,
        {
          title: '小さな実験の記録',
          overview: '先に一部の人と試した',
          keyPoints: ['事前に判断基準を決める'],
        },
      ],
      [{ kind: 'question', id: 'question' }, { text: '速さと品質をどう両立するか' }],
      [{ kind: 'pufu', id: 'pufu', phase: 1 }, { goal: '最初の局面を小さく試す' }],
      [{ kind: 'pufu', id: 'pufu', phase: 2 }, { goal: '次の局面を見直す' }],
    ] as const;
    for (const [index, [target, content]] of cases.entries()) {
      const response = await request(target);
      expect(response.status).toBe(200);
      expect(response.headers.get('Cache-Control')).toBe('no-store');
      expect(await response.json()).toEqual(ready(suggestions));
      const prompt = ai.mock.calls[index][1].messages[1].content;
      expect(prompt).not.toContain('SECRET_');
      expect(JSON.parse(prompt)).toMatchObject({
        project: {
          description: '判断の根拠を共有する取り組み',
          questions: ['速さと品質をどう両立するか'],
        },
        target: content,
      });
    }
    for (const [target] of cases)
      expect(await (await request(target, 'auto', 'public-example', anonymous)).json()).toEqual(
        ready(suggestions),
      );
    expect(ai).toHaveBeenCalledTimes(cases.length);
    expect(await attemptCount()).toBe(cases.length);
    expect(await app.env.DB.prepare('SELECT * FROM ai_attempts').first()).toBeNull();
  });

  it('非公開・他プロジェクト・未公開の対象と、入力原文や別Originの要求を拒否する', async () => {
    for (const target of [
      { kind: 'stock', id: 'private-stock' },
      { kind: 'question', id: 'private-question' },
      { kind: 'question', id: 'pending' },
      { kind: 'pufu', id: 'unlinked', phase: 1 },
      { kind: 'pufu', id: 'pufu', phase: 3 },
    ])
      expect((await request(target)).status).toBe(404);
    expect((await request(project, 'auto', 'private-example')).status).toBe(404);
    expect((await request({ ...stock, text: '任意のAI入力' })).status).toBe(400);
    expect((await request(stock, 'check')).status).toBe(400);
    expect((await request({ kind: 'pufu', id: 'pufu', phase: 0 })).status).toBe(400);
    expect(
      (
        await app.request(endpoint('public-example'), {
          method: 'POST',
          body: { ...project, mode: 'auto' },
          headers: { Origin: 'https://other.example' },
        })
      ).status,
    ).toBe(403);
    expect(ai).not.toHaveBeenCalled();
    expect(await app.env.DB.prepare('SELECT * FROM public_resonance_tags').first()).toBeNull();
    expect(await attemptCount()).toBe(0);
  });

  it('公開入力が変わるまでキャッシュを再利用し、新しい入力での失敗は保存しない', async () => {
    expect(await (await request(stock)).json()).toEqual(ready(suggestions));
    expect(await (await request(stock)).json()).toEqual(ready(suggestions));

    await app.env.DB.prepare("UPDATE stocks SET title='公開タイトルを更新' WHERE id='stock'").run();
    ai.mockResolvedValueOnce(provider(['#タグ', 'タグ', '<script>']));
    expect(await (await request(stock)).json()).toEqual({ status: 'unavailable' });
    expect(ai.mock.lastCall?.[1].messages[1].content).toContain('公開タイトルを更新');
    expect(await (await request(stock)).json()).toEqual(ready(suggestions));
    await app.env.DB.prepare(
      "UPDATE projects SET public_description='新しい紹介' WHERE id='alice-project'",
    ).run();
    expect(await (await request(stock)).json()).toEqual(ready(suggestions));
    expect(ai.mock.lastCall?.[1].messages[1].content).toContain('新しい紹介');
    expect(ai).toHaveBeenCalledTimes(4);

    await app.env.DB.prepare("DELETE FROM stocks WHERE id='private-stock'").run();
    await app.env.DB.prepare("UPDATE stocks SET project_id='alice-second' WHERE id='stock'").run();
    expect((await request(stock)).status).toBe(404);
    expect(
      await app.env.DB.prepare("SELECT * FROM public_resonance_tags WHERE kind='stock'").first(),
    ).toBeNull();
  });

  it('未登録の利用者も共有の生成枠を使い、個人のAI利用記録を作らない', async () => {
    await app.env.DB.prepare(
      "UPDATE users SET onboarding_completed_at=NULL WHERE id='alice'",
    ).run();
    expect(
      await (
        await request(project, 'auto', 'public-example', { Cookie: 'stock_session=alice-session' })
      ).json(),
    ).toEqual(ready(suggestions));
    expect(await (await request()).json()).toEqual(ready(suggestions));
    expect(ai).toHaveBeenCalledTimes(1);
    expect(await app.env.DB.prepare('SELECT * FROM ai_attempts').first()).toBeNull();
  });

  it('登録済みの所有者は再生成でき、公開キャッシュを更新する', async () => {
    expect(await (await request()).json()).toEqual(ready(suggestions));
    for (const headers of [
      anonymous,
      { Cookie: 'stock_session=bob-session' },
      { ...owner, Authorization: 'Bearer fake-token' },
    ]) {
      expect(
        await (await request(project, 'regenerate', 'public-example', headers)).json(),
      ).toEqual({ status: 'unavailable' });
    }
    expect(ai).toHaveBeenCalledTimes(1);
    expect(await app.env.DB.prepare('SELECT * FROM ai_attempts').first()).toBeNull();

    ai.mockResolvedValueOnce({
      ...provider(alternatives),
      usage: { prompt_tokens: 100, completion_tokens: 40 },
    });
    expect(await (await request(project, 'regenerate', 'public-example', owner)).json()).toEqual(
      ready(alternatives),
    );
    expect(await (await request()).json()).toEqual(ready(alternatives));
    app.env.AI_CALL_DAILY_LIMIT = '1';
    expect(await (await request(project, 'regenerate', 'public-example', owner)).json()).toEqual({
      status: 'unavailable',
    });
    expect(await (await request(stock)).json()).toEqual(ready(suggestions));
    expect(await attemptCount()).toBe(2);
    expect(
      await app.env.DB.prepare(
        'SELECT user_id,usage_model,usage_complete FROM ai_attempts',
      ).first(),
    ).toEqual({ user_id: 'alice', usage_model: app.env.AI_MODEL, usage_complete: 1 });
    expect(await app.env.DB.prepare('SELECT status FROM ai_calls').first('status')).toBe('done');
    expect(ai).toHaveBeenCalledTimes(3);
  });

  it.each([
    "DELETE FROM sessions WHERE user_id='alice'",
    "UPDATE users SET onboarding_completed_at=NULL WHERE id='alice'",
  ])('再生成の予約前にセッションや登録状態が失効したら拒否する（%s）', async (sql) => {
    const paused = pauseOperation<void>('セッションの照会');
    const authenticate = auth.authenticate;
    vi.spyOn(auth, 'authenticate').mockImplementationOnce(async (context) => {
      const principal = await authenticate(context);
      await paused.pause();
      return principal;
    });
    const running = request(project, 'regenerate', 'public-example', owner);
    await paused.waitForPause(running);
    try {
      await app.env.DB.prepare(sql).run();
    } finally {
      paused.resume();
    }
    expect(await (await running).json()).toEqual({ status: 'unavailable' });
    expect(await attemptCount()).toBe(0);
    expect(await app.env.DB.prepare('SELECT * FROM ai_attempts').first()).toBeNull();
    expect(ai).not.toHaveBeenCalled();
  });

  it.each([
    ['プロジェクトの24時間枠', 19, 'alice-project', false],
    ['全体の24時間枠', 99, null, false],
    ['同時処理枠', 5, null, true],
  ] as const)(
    '%sに達してもキャッシュを返し、新規生成は開始しない',
    async (_, count, projectId, active) => {
      expect(await (await request()).json()).toEqual(ready(suggestions));
      await occupyBudget(count, projectId, active);
      expect(await (await request(stock)).json()).toEqual({ status: 'unavailable' });
      expect(await (await request()).json()).toEqual(ready(suggestions));
      delete app.env.AI;
      expect(await (await request()).json()).toEqual(ready(suggestions));
      expect(await (await request(stock)).json()).toEqual({ status: 'unavailable' });
      expect(await attemptCount()).toBe(count + 1);
      expect(ai).toHaveBeenCalledTimes(1);
    },
  );

  it('残り1件の全体枠を並行要求で取り合い、プロジェクトを削除しても件数を保持する', async () => {
    await occupyBudget(99, null, false);
    const responses = await Promise.all([
      requestWithoutDraining(project, 'auto'),
      requestWithoutDraining(stock, 'auto'),
    ]);
    const results = await Promise.all(responses.map((response) => response.json()));
    expect(results).toEqual(
      expect.arrayContaining([ready(suggestions), { status: 'unavailable' }]),
    );
    expect(ai).toHaveBeenCalledTimes(1);
    expect(await attemptCount()).toBe(100);

    expect((await app.request('/api/v1/projects/alice-project', { method: 'DELETE' })).status).toBe(
      200,
    );
    expect(await attemptCount()).toBe(100);
    expect(await app.env.DB.prepare('SELECT * FROM public_resonance_tags').first()).toBeNull();
    expect(
      await app.env.DB.prepare(
        'SELECT * FROM public_resonance_attempts WHERE project_id IS NOT NULL',
      ).first(),
    ).toBeNull();
    await app.env.DB.prepare("UPDATE projects SET is_public=1 WHERE id='alice-second'").run();
    expect(await (await request(project, 'auto', 'private-example')).json()).toEqual({
      status: 'unavailable',
    });
    expect(ai).toHaveBeenCalledTimes(1);
    await app.env.DB.prepare("UPDATE public_resonance_attempts SET created_at='2000-01-01'").run();
    expect(await (await request(project, 'auto', 'private-example')).json()).toEqual(
      ready(suggestions),
    );
    expect(ai).toHaveBeenCalledTimes(2);
  });

  it.each(['unpublish', 'change'] as const)(
    '予約前に%sが確定したらAIを呼ばず利用記録を追加しない',
    async (mutation) => {
      const paused = pauseOperation<void>('公開入力の照会');
      const hash = security.hash;
      vi.spyOn(security, 'hash').mockImplementationOnce(async (value) => {
        const fingerprint = await hash(value);
        await paused.pause();
        return fingerprint;
      });
      const running = request();
      await paused.waitForPause(running);
      try {
        const actions = {
          unpublish: "UPDATE projects SET is_public=0 WHERE id='alice-project'",
          change: "UPDATE projects SET public_description='新しい紹介' WHERE id='alice-project'",
        };
        await app.env.DB.prepare(actions[mutation]).run();
      } finally {
        paused.resume();
      }
      const response = await running;
      if (mutation === 'unpublish') expect(response.status).toBe(404);
      else expect(await response.json()).toEqual({ status: 'unavailable' });
      expect(await attemptCount()).toBe(0);
      expect(ai).not.toHaveBeenCalled();
    },
  );

  it.each(['success', 'failure'] as const)(
    '応答期限後も生成枠を保持し、同じ試行の結果を取得する（%s）',
    async (outcome) => {
      const failed = outcome === 'failure';
      const paused = pauseOperation<void>('Workers AIの応答');
      ai.mockImplementationOnce(async () => {
        await paused.pause();
        if (failed) throw new Error('provider unavailable');
        return provider(suggestions);
      });
      await occupyBudget(4, null, true);
      const running = requestWithoutDraining(project, 'auto');
      await paused.waitForPause(running);
      let attempt: string;
      try {
        const waiting = (await (await running).json()) as { status: string; attempt: string };
        expect(waiting).toEqual({ status: 'pending', attempt: expect.any(String) });
        attempt = waiting.attempt;
        expect(
          await (await requestWithoutDraining({ ...project, attempt }, 'check')).json(),
        ).toEqual(waiting);
        expect(await (await requestWithoutDraining(stock, 'auto')).json()).toEqual({
          status: 'unavailable',
        });
        expect(
          await app.env.DB.prepare(
            "SELECT COUNT(*) AS count FROM public_resonance_attempts WHERE active_until>strftime('%Y-%m-%dT%H:%M:%fZ','now')",
          ).first('count'),
        ).toBe(5);
      } finally {
        paused.resume();
      }
      await app.request('/api/config');
      const result = await request({ ...project, attempt }, 'check', 'public-example', anonymous);
      expect(await result.json()).toEqual(failed ? { status: 'unavailable' } : ready(suggestions));
      expect(await (await request(project, 'auto', 'public-example', anonymous)).json()).toEqual(
        ready(suggestions),
      );
      expect(
        await app.env.DB.prepare(
          "SELECT COUNT(*) AS count FROM public_resonance_attempts WHERE token=? AND active_until<=strftime('%Y-%m-%dT%H:%M:%fZ','now')",
        )
          .bind(attempt)
          .first('count'),
      ).toBe(1);
      expect(await attemptCount()).toBe(failed ? 6 : 5);
      expect(ai).toHaveBeenCalledTimes(failed ? 2 : 1);
    },
  );

  it.each(['unpublish', 'change', 'expiry'] as const)(
    '生成中の重複呼び出しを防ぎ、%s後は旧入力の応答を返さない',
    async (mutation) => {
      const paused = pauseOperation<void>('共鳴タグの生成');
      ai.mockImplementationOnce(async () => {
        await paused.pause();
        return provider(alternatives);
      });
      const running = request();
      await paused.waitForPause(running);
      try {
        const parallel = await requestWithoutDraining(project, 'auto');
        expect(await parallel.json()).toEqual({ status: 'pending', attempt: expect.any(String) });
        expect(ai).toHaveBeenCalledTimes(1);
        if (mutation === 'expiry') {
          await app.env.DB.batch([
            app.env.DB.prepare("UPDATE public_resonance_tags SET lease_until='2000-01-01'"),
            app.env.DB.prepare("UPDATE public_resonance_attempts SET active_until='2000-01-01'"),
          ]);
          expect(await (await requestWithoutDraining(project, 'auto')).json()).toEqual(
            ready(suggestions),
          );
        } else {
          await app.env.DB.prepare(
            mutation === 'unpublish'
              ? "UPDATE projects SET is_public=0 WHERE id='alice-project'"
              : "UPDATE questions SET text='変化をどう確かめるか' WHERE id='question'",
          ).run();
        }
      } finally {
        paused.resume();
      }
      expect(await (await running).json()).toEqual({ status: 'unavailable' });
      if (mutation === 'unpublish') {
        expect(await app.env.DB.prepare('SELECT * FROM public_resonance_tags').first()).toBeNull();
        expect((await request()).status).toBe(404);
      } else {
        expect(await (await request()).json()).toEqual(ready(suggestions));
        if (mutation === 'change')
          expect(ai.mock.lastCall?.[1].messages[1].content).toContain('変化をどう確かめるか');
        expect(ai).toHaveBeenCalledTimes(2);
      }
    },
  );
});
