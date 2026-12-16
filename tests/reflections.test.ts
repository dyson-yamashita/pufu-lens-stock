import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../server/api/app';
import type { Env } from '../server/env';
import { articleMemoryStatements } from '../server/infrastructure/db';
import { scheduledMaintenance } from '../server/infrastructure/jobs/jobs';
import { ArticleWorkflow } from '../server/infrastructure/jobs/workflows';
import { queueDueReflections } from '../server/features/questions/reflection-repository';
import { reflectionPeriodEnd, type ReflectionList } from '../shared/reflections';
import type { QuestionDetail, User } from '../shared/domain';
import { mockEvent, mockStep, testApp } from './helpers';

const day = 86400000;
const apiPath = '/api/v1/reflections';
const discovery = {
  insight: '手順の共有と例外時の判断理由の共有を分けて考えられそうだ。',
  reason: '手順を共有した記録と、同じ手順でも対応が分かれた観察を照合した。',
  uncertainty: '担当者の役割の違いが判断に影響したかは分からない。',
  next_check: '同じ事例で、各担当者が判断の手がかりにしたことを聞く。',
};
const otherDiscovery = {
  insight: '例外を伝えるタイミングでも、判断に使われる情報が変わりそうだ。',
  reason: '報告の時点が異なる記録を比べた。',
  uncertainty: '同じ担当者でも報告時点によって判断が変わるかは分からない。',
  next_check: '同じ担当者に報告の時点を変えた事例を提示して判断を比べる。',
};
function proposal(
  text: string,
  stocks: number[],
  {
    pufus = [],
    context = discovery,
    memoryRef = null,
  }: {
    pufus?: number[];
    context?: typeof discovery;
    memoryRef?: number | null;
  } = {},
) {
  return {
    question: { text, stocks, pufus, discovery_context: { ...context, memory_ref: memoryRef } },
  };
}

describe('プロジェクトの自動振り返り', () => {
  let app: Awaited<ReturnType<typeof testApp>>;
  beforeEach(async () => {
    app = await testApp();
  });
  afterEach(async () => {
    await app.dispose();
  });

  async function saveStock(id: string, at: number, project = 'alice-project', user = 'alice') {
    const db = app.env.DB;
    await db.batch([
      db
        .prepare(
          `INSERT INTO articles(id,user_id,canonical_url,source_url,source_type,domain,title,status,input_text)
        VALUES (?,?,?,'','text','',?,'ready',?)`,
        )
        .bind(id, user, `text:${id}`, id, `${id}の記録`),
      db
        .prepare(
          'INSERT INTO stocks(id,user_id,project_id,article_id,created_at,note) VALUES(?,?,?,?,?,?)',
        )
        .bind(id, user, project, id, new Date(at).toISOString(), `${id}を観察した`),
    ]);
  }
  const model = (output: unknown) => {
    const run = vi.fn<NonNullable<Env['AI']>['run']>(async () => ({ response: output }));
    app.env.AI = { run };
    return run;
  };
  async function runQueued() {
    const job = await app.env.DB.prepare(
      `SELECT id FROM processing_jobs WHERE purpose='reflection' AND status IN ('pending','dispatched')`,
    ).first<{ id: string }>();
    expect(job).not.toBeNull();
    await new ArticleWorkflow(app.ctx, app.env).run(mockEvent(job!.id), mockStep());
  }
  async function list(query = '', user = 'alice') {
    const response = await app.request(apiPath + query, { user });
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    return ((await response.json()) as ReflectionList).reflections;
  }
  const update = (id: string, body: object, user = 'alice') =>
    app.request(`${apiPath}/${id}`, { method: 'PATCH', body, user });
  async function detail(id: string) {
    const response = await app.request(`/api/v1/questions/reflection-${id}`);
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    return (await response.json()) as { question: QuestionDetail; pufus: { id: string }[] };
  }

  it('MCP 制限中のストックを振り返りの成立件数にも生成入力にも含めない', async () => {
    const end = reflectionPeriodEnd(Date.now(), 'weekly');
    for (const id of ['記録A', '記録B', 'SECRET']) await saveStock(id, end - day);
    await app.env.DB.prepare("UPDATE stocks SET mcp_status='review' WHERE id='SECRET'").run();
    await queueDueReflections(app.env, end + 1);
    expect(await app.env.DB.prepare('SELECT id FROM reflections').first()).toBeNull();
    await saveStock('記録C', end - day);
    await queueDueReflections(app.env, end + 1);
    const run = model({ question: null });
    await runQueued();
    expect(run).toHaveBeenCalled();
    expect(JSON.stringify(run.mock.calls)).not.toContain('SECRET');
  });

  it('生成中に根拠として選ばれなかった入力だけ再取得を始めても古い振り返りを保存しない', async () => {
    const end = reflectionPeriodEnd(Date.now(), 'weekly');
    await saveStock('old', end - 3 * day);
    await saveStock('second', end - 2 * day);
    await saveStock('recent', end - day);
    await queueDueReflections(app.env, end + 1);
    const db = app.env.DB;
    const run = model(null);
    run.mockImplementationOnce(async () => {
      // 再取得開始直後はプロジェクトのメモリ版が同じでも、入力の版は変わる。
      await db
        .prepare(
          "UPDATE articles SET generation=generation+1,mcp_status='pending',status='queued' WHERE id='old'",
        )
        .run();
      return { response: proposal('最新の記録を振り返ると？', [3]) };
    });
    await runQueued();
    expect(run).toHaveBeenCalledOnce();
    expect(await db.prepare('SELECT text,status FROM reflections').first()).toEqual({
      text: null,
      status: 'empty',
    });
  });

  it('週をまたいだ3件から自動追加し、前の問いが未回答でも次の期間に1件だけ追加する', async () => {
    const week = reflectionPeriodEnd(Date.now(), 'weekly') - 7 * day;
    const db = app.env.DB;
    await saveStock('最初の観察', week - 9 * day);
    await saveStock('次の観察', week - 8 * day);
    await saveStock('別の保存先', week - 8 * day, 'alice-second');
    await queueDueReflections(app.env, week - 1);
    expect(await db.prepare('SELECT id FROM reflections').first()).toBeNull();
    await saveStock('最後の観察', week - 1);
    const compared_memory = '手順が伝われば同じ対応ができるという見立て。';
    const memoryRevision = 3;
    const projectRevision = 7;
    await db.batch([
      db
        .prepare("UPDATE projects SET memory_revision=? WHERE id='alice-project'")
        .bind(projectRevision),
      db
        .prepare(
          `INSERT INTO memories(id,user_id,project_id,revision,text,data_json,article_count,model)
        VALUES ('memory','alice','alice-project',?,'',?,3,'test')`,
        )
        .bind(
          memoryRevision,
          JSON.stringify({
            interests: ['説明より観察を優先する'],
            knowledge: [
              { text: '観察を続ける。', articleIds: ['最初の観察'] },
              { text: compared_memory, articleIds: ['最後の観察'] },
            ],
            questions: [],
          }),
        ),
      db.prepare(
        `INSERT INTO pufu_scores(id,user_id,project_id,title,task,input_json,editor_version,status)
        VALUES ('score','alice','alice-project','説明を減らすプ譜','迷わず使えるようにする','{}','test','ready'),
        ('foreign-score','bob','bob-project','他人のプ譜','他人の目標','{}','test','ready')`,
      ),
      db.prepare(
        `INSERT INTO questions(id,stock_id,source,text,status)
        VALUES ('related-question','最初の観察','user','観察から得た問い','ready')`,
      ),
      db.prepare("INSERT INTO pufu_questions VALUES ('score','related-question')"),
      db.prepare(
        `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i<5)
        INSERT INTO pufu_scores(id,user_id,project_id,task,input_json,editor_version,status,updated_at)
        SELECT 'unrelated-'||i,'alice','alice-project','無関係の目標','{}','test','ready','2099-01-01' FROM n`,
      ),
    ]);
    const text = 'どの観察が説明文を減らす判断につながりましたか？';
    const ai = model(proposal(text, [1, 3], { pufus: [1], memoryRef: 2 }));
    await scheduledMaintenance(app.env, week);
    await queueDueReflections(app.env, week + 600000);
    await runQueued();
    const [question] = await list();
    expect(question).toMatchObject({
      status: 'ready',
      text,
      end_at: new Date(week).toISOString(),
      stocks: [{ id: '最初の観察' }, { id: '最後の観察' }],
      pufus: [{ id: 'score', title: '説明を減らすプ譜' }],
    });
    const cards = await app.request(
      `/api/v1/questions?include_reflections=true&project_id=alice-project&q=${encodeURIComponent(text)}`,
    );
    const cardList = (await cards.json()) as { questions: unknown[] };
    expect(cardList).toMatchObject({
      total: 1,
      questions: [
        {
          id: `reflection-${question.id}`,
          source: 'ai',
          status: 'ready',
          is_reflection: 1,
          text,
          stocks: [{ id: '最初の観察' }, { id: '最後の観察' }],
          has_pufu: 1,
        },
      ],
    });
    expect(cardList.questions[0]).not.toHaveProperty('discovery_context');
    expect(question).not.toHaveProperty('discovery_context');
    const savedDiscovery = {
      ...discovery,
      compared_memory,
      compared_memory_revision: memoryRevision,
    };
    expect(await detail(question.id)).toMatchObject({
      question: {
        note: '',
        reflection_generation: 1,
        discovery_context: savedDiscovery,
      },
      pufus: [{ id: 'score' }],
    });
    await db
      .prepare("UPDATE memories SET revision=?,data_json=? WHERE id='memory'")
      .bind(
        projectRevision,
        JSON.stringify({
          interests: [],
          knowledge: [{ text: '更新後の記述。', articleIds: ['最後の観察'] }],
          questions: [],
        }),
      )
      .run();
    expect((await detail(question.id)).question.discovery_context).toEqual(savedDiscovery);
    expect(ai).toHaveBeenCalledTimes(1);
    const context = JSON.parse(ai.mock.calls[0][1].messages[1].content);
    expect(context.stocks.map((stock: { title: string }) => stock.title)).toEqual([
      '最初の観察',
      '次の観察',
      '最後の観察',
    ]);
    expect(context.memory.interests).toEqual(['説明より観察を優先する']);
    expect(context.memory.knowledge[1]).toEqual({ ref: 2, text: compared_memory });
    expect(context.pufus[0]).toMatchObject({
      title: '説明を減らすプ譜',
      goal: '迷わず使えるようにする',
    });
    expect(JSON.stringify(context)).not.toContain('他人の目標');
    for (const [index, id] of ['週明け', '週の途中', '週末'].entries())
      await saveStock(id, week + index * day);
    const nextWeek = week + 7 * day;
    const nextText = '週明けの判断で何を優先しましたか？';
    model(proposal(nextText, [1, 2], { context: otherDiscovery }));
    await Promise.all([
      queueDueReflections(app.env, nextWeek),
      queueDueReflections(app.env, nextWeek),
    ]);
    expect(
      await db
        .prepare(
          "SELECT COUNT(*) AS count FROM processing_jobs WHERE purpose='reflection' AND status='pending'",
        )
        .first(),
    ).toEqual({ count: 1 });
    await runQueued();
    const reflections = await list();
    expect(reflections).toHaveLength(2);
    expect(reflections).toContainEqual(question);
    const next = reflections.find(({ id }) => id !== question.id);
    expect(next).toMatchObject({
      status: 'ready',
      text: nextText,
      start_at: question.end_at,
      end_at: new Date(nextWeek).toISOString(),
      stocks: [{ id: '週明け' }, { id: '週の途中' }],
    });
    const pages = await Promise.all(
      [1, 2].map(async (page) => {
        const response = await app.request(
          `/api/v1/questions?include_reflections=true&project_id=alice-project&limit=2&page=${page}`,
        );
        return (await response.json()) as { total: number; questions: { id: string }[] };
      }),
    );
    expect(pages.map(({ total }) => total)).toEqual([3, 3]);
    expect(pages.map((page) => page.questions.length)).toEqual([2, 1]);
    expect(pages.flatMap((page) => page.questions.map(({ id }) => id)).sort()).toEqual(
      ['related-question', ...reflections.map(({ id }) => `reflection-${id}`)].sort(),
    );
    expect((await update(question.id, { action: 'dismiss', generation: 1 })).status).toBe(200);
    expect(await list()).toEqual([next]);
  });

  it('AIなしのローカルデモでも次の期間の問いが届く', async () => {
    app.env.LOCAL_DEMO_ENABLED = 'true';
    app.env.AI = undefined;
    const currentWeek = reflectionPeriodEnd(Date.now(), 'weekly');
    for (const week of [currentWeek - 7 * day, currentWeek]) {
      for (const index of [1, 2, 3]) await saveStock(`記録${week}-${index}`, week - index * day);
      await queueDueReflections(app.env, week);
      await runQueued();
    }
    const reflections = await list();
    expect(reflections).toHaveLength(2);
    for (const { id } of reflections)
      expect((await detail(id)).question.discovery_context?.insight).toBeTruthy();
  });

  it('保存済みの振り返りを本人のカードに表示し、回答をメモとして扱う', async () => {
    const db = app.env.DB;
    await db.batch([
      db.prepare(
        "UPDATE projects SET is_public=1,public_id='reflection-public' WHERE id='alice-project'",
      ),
      db.prepare(
        `INSERT INTO reflections(id,project_id,start_at,end_at,status,text,answer,dismissed_at)
         VALUES ('old-answer','alice-project','2025-01-01','2025-01-06','ready','以前の問い？','保存済みの回答',NULL),
                ('old-dismissed','alice-project','2025-01-06','2025-01-13','ready','見送った問い？',NULL,'2025-01-14'),
                ('in-progress','alice-second','2025-01-13','2025-01-20','queued',NULL,NULL,NULL)`,
      ),
    ]);
    const path = '/api/v1/questions/reflection-old-answer';
    const collection = '/api/v1/questions?include_reflections=true';
    const projects = '/api/v1/projects?include_reflections=true';
    const result = await app.request(collection);
    expect(result.headers.get('cache-control')).toBe('no-store');
    expect(await result.json()).toMatchObject({
      total: 1,
      questions: [{ id: 'reflection-old-answer', text: '以前の問い？', is_favorite: 0 }],
    });
    expect(await (await app.request('/api/v1/questions')).json()).toMatchObject({ total: 0 });
    expect(await (await app.request(projects)).json()).toMatchObject({
      projects: expect.arrayContaining([
        expect.objectContaining({ id: 'alice-project', question_count: 1 }),
      ]),
    });
    const legacy = await detail('old-answer');
    expect(legacy.question.note).toBe('保存済みの回答');
    expect(legacy.question).not.toHaveProperty('discovery_context');
    const legacyDiscovery = { ...discovery, compared_memory: '以前のメモリの記述。' };
    await db
      .prepare("UPDATE reflections SET discovery_context_json=? WHERE id='old-answer'")
      .bind(JSON.stringify(legacyDiscovery))
      .run();
    expect((await app.request(path, { user: 'bob' })).status).toBe(404);
    expect((await app.request(path, { headers: { Cookie: '' } })).status).toBe(401);
    const publication = await app.request('/api/public/projects/reflection-public/questions', {
      headers: { Cookie: '' },
    });
    expect(await publication.json()).toMatchObject({ items: [] });
    expect(
      (
        await app.request(
          '/api/public/projects/reflection-public/questions/reflection-old-answer',
          {
            headers: { Cookie: '' },
          },
        )
      ).status,
    ).toBe(404);
    const { user } = (await (await app.request('/api/v1/me')).json()) as { user: User };
    const mcp = createApp({ kind: 'mcp', user, tokenProjectId: 'alice-project' });
    const mcpGet = (endpoint: string) =>
      mcp.fetch(new Request(`${app.env.APP_URL}${endpoint}`), app.env, app.ctx);
    expect(await (await mcpGet(collection)).json()).toMatchObject({ total: 0 });
    expect((await mcpGet(path)).status).toBe(404);
    expect(await (await mcpGet(projects)).json()).toMatchObject({
      projects: [{ id: 'alice-project', question_count: 0 }],
    });

    expect(
      (
        await app.request(path, {
          method: 'PATCH',
          body: { note: '他人の変更', generation: 1 },
          user: 'bob',
        })
      ).status,
    ).toBe(404);
    expect(
      (await app.request(path, { method: 'PATCH', body: { project_id: 'alice-second' } })).status,
    ).toBe(400);
    const edit = (generation: number, user = 'alice') =>
      app.request(path, {
        method: 'PATCH',
        user,
        body: { text: '次に何を試す？', previous_text: '以前の問い？', generation },
      });
    expect((await edit(1, 'bob')).status).toBe(404);
    const saveNote = (generation: number) =>
      app.request(path, {
        method: 'PATCH',
        body: { note: '追記した回答', generation },
      });
    await db
      .prepare("UPDATE reflections SET status='queued',generation=2 WHERE id='old-answer'")
      .run();
    expect(await (await app.request(path)).json()).toMatchObject({
      question: { note: '保存済みの回答', reflection_generation: 1 },
    });
    expect((await saveNote(2)).status).toBe(409);
    expect((await edit(2)).status).toBe(409);
    await db.prepare("UPDATE reflections SET status='ready' WHERE id='old-answer'").run();
    expect((await saveNote(1)).status).toBe(409);
    expect(await (await app.request(path)).json()).toMatchObject({
      question: { note: '保存済みの回答', reflection_generation: 2 },
    });
    expect((await edit(1)).status).toBe(409);
    expect(await (await edit(2)).json()).toMatchObject({
      question: {
        text: '次に何を試す？',
        note: '保存済みの回答',
        discovery_context: legacyDiscovery,
      },
    });
    expect((await edit(2)).status).toBe(409);
    const updated = await saveNote(2);
    expect(await updated.json()).toMatchObject({
      question: { note: '追記した回答', discovery_context: legacyDiscovery },
    });
    const favorite = await app.request(`${path}/favorite`, {
      method: 'PATCH',
      body: { is_favorite: true },
    });
    expect(await favorite.json()).toEqual({ id: 'reflection-old-answer', is_favorite: 1 });
    expect((await detail('old-answer')).question.discovery_context).toEqual(legacyDiscovery);
    expect(await db.prepare('SELECT id FROM memories').first()).toBeNull();
    expect(await (await app.request(`${collection}&favorite=true`)).json()).toMatchObject({
      total: 1,
      questions: [{ id: 'reflection-old-answer', is_favorite: 1 }],
    });
    expect((await app.request(path, { method: 'DELETE' })).status).toBe(200);
    expect((await app.request(path)).status).toBe(404);
    expect(await (await app.request(collection)).json()).toMatchObject({ total: 0 });
    expect(await (await app.request(projects)).json()).toMatchObject({
      projects: expect.arrayContaining([
        expect.objectContaining({ id: 'alice-project', question_count: 0 }),
      ]),
    });
  });

  it.each(['summary', 'note'])(
    '空の試行のあとに既存ストックの%sを使えるようになると再検討する',
    async (changed) => {
      const week = reflectionPeriodEnd(Date.now(), 'weekly') - 7 * day;
      const db = app.env.DB;
      for (const index of [1, 2, 3]) await saveStock(`記録${index}`, week - index * day);
      await saveStock('要約待ち', week - 1000);
      await db.batch([
        db.prepare("UPDATE articles SET input_text=NULL,status='queued' WHERE id='要約待ち'"),
        db.prepare("UPDATE stocks SET note='' WHERE id='要約待ち'"),
      ]);
      const ai = model(proposal('存在しない記録に基づく問い？', [4]));
      await queueDueReflections(app.env, week);
      await runQueued();
      expect(await list()).toEqual([]);
      const nextWeek = week + 7 * day;
      await queueDueReflections(app.env, nextWeek);
      expect(await db.prepare('SELECT COUNT(*) AS count FROM reflections').first()).toEqual({
        count: 1,
      });
      expect(ai).toHaveBeenCalledTimes(1);
      if (changed === 'summary') {
        await db.batch([
          ...articleMemoryStatements(app.env, 'alice', {
            id: '要約待ち',
            generation: 1,
            queue: true,
          }),
          db.prepare("UPDATE articles SET status='ready',summary_json=? WHERE id='要約待ち'").bind(
            JSON.stringify({
              overview: '要約完了後の記録',
              keyPoints: ['反応を観察'],
              topics: [],
            }),
          ),
        ]);
      } else {
        const edited = await app.request(`/api/v1/stocks/${encodeURIComponent('要約待ち')}`, {
          method: 'PATCH',
          body: { project_id: 'alice-project', note: '新しい観察メモ' },
        });
        expect(edited.status).toBe(200);
      }
      await queueDueReflections(app.env, nextWeek);
      model(proposal('観察の目の付け所はどう変わりましたか？', [1, 4]));
      await runQueued();
      expect((await list())[0].stocks.map(({ id }) => id)).toContain('要約待ち');
    },
  );

  it.each([
    ['weekly', '2025-02-09T15:00:00Z', 1],
    ['biweekly', '2025-02-16T15:00:00Z', 8],
    ['monthly', '2025-01-31T15:00:00Z', 8],
  ])('%sの日本時間の締めまで待ち、締め時刻のストックは次回へ回す', async (period, date, age) => {
    const end = Date.parse(date);
    const settings = await app.request('/api/v1/projects/alice-project', {
      method: 'PATCH',
      body: { name: '周期の確認', reflection_period: period },
    });
    expect(settings.status).toBe(200);
    for (const offset of [0, 1, 2]) await saveStock(`対象${offset}`, end - age * day + offset);
    await saveStock('次の期間', end);
    // 隔週の締めの1週前や、月末までの最終月曜を過ぎてもまだ作らない。
    await queueDueReflections(app.env, end - 1);
    expect(await app.env.DB.prepare('SELECT id FROM reflections').first()).toBeNull();
    const ai = model(proposal('記録の変化は何ですか？', [1, 2, 3]));
    await queueDueReflections(app.env, end);
    await runQueued();
    const [reflection] = await list();
    expect(reflection.end_at).toBe(new Date(end).toISOString());
    expect(reflection.stocks.map(({ id }) => id)).toEqual(['対象0', '対象1', '対象2']);
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it('周期を変えても、前に確認した締め以前には戻らない', async () => {
    const week = Date.parse('2025-02-09T15:00:00Z');
    for (const offset of [10, 11, 12]) await saveStock(`記録${offset}`, week - offset * day);
    model({ question: null });
    await queueDueReflections(app.env, week);
    await runQueued();
    // 空の確認後に材料の版も変わっており、過去の月初までに3件ある。
    await app.env.DB.prepare(
      "UPDATE projects SET memory_revision=memory_revision+1 WHERE id='alice-project'",
    ).run();
    await saveStock('追加の記録', week - 13 * day);
    expect(
      (
        await app.request('/api/v1/projects/alice-project', {
          method: 'PATCH',
          body: { name: '周期の確認', reflection_period: 'monthly' },
        })
      ).status,
    ).toBe(200);
    await queueDueReflections(app.env, week);
    expect(await app.env.DB.prepare('SELECT COUNT(*) AS count FROM reflections').first()).toEqual({
      count: 1,
    });
    const nextMonth = Date.parse('2025-02-28T15:00:00Z');
    await queueDueReflections(app.env, nextMonth);
    model(proposal('どの時点で考えが変わりましたか？', [1]));
    await runQueued();
    expect((await list())[0].end_at).toBe(new Date(nextMonth).toISOString());
  });

  it('周期の変更を生成開始前に反映し、合わない締めの予約を取り消す', async () => {
    const week = Date.parse('2025-02-09T15:00:00Z');
    for (const offset of [1, 2, 3]) await saveStock(`記録${offset}`, week - offset * day);
    await queueDueReflections(app.env, week);
    expect(
      (
        await app.request('/api/v1/projects/alice-project', {
          method: 'PATCH',
          body: { name: '月ごとに振り返る', reflection_period: 'monthly' },
        })
      ).status,
    ).toBe(200);
    const ai = model(proposal('どんな変化がありましたか？', [1]));
    await runQueued();
    expect(ai).not.toHaveBeenCalled();
    expect(await app.env.DB.prepare('SELECT id FROM reflections').first()).toBeNull();

    const month = Date.parse('2025-02-28T15:00:00Z');
    await queueDueReflections(app.env, month);
    await runQueued();
    expect(ai).toHaveBeenCalledTimes(1);
    expect((await list())[0].end_at).toBe(new Date(month).toISOString());
  });

  it('同時枠が1なら、別プロジェクトの再生成を同時に受けても1件だけ予約する', async () => {
    const week = reflectionPeriodEnd(Date.now(), 'weekly');
    for (const project of ['alice-project', 'alice-second'])
      for (const offset of [1, 2, 3])
        await saveStock(`${project}-${offset}`, week - offset * day, project);
    await queueDueReflections(app.env, week);
    model(proposal('設定した周期で何に気づきましたか？', [1]));
    await runQueued();
    await runQueued();
    const reflections = await list();
    expect(reflections).toHaveLength(2);
    app.env.AI_CONCURRENT_JOBS = '1';
    const responses = await Promise.all(
      reflections.map(({ id }) => update(id, { action: 'alternative', generation: 1 })),
    );
    expect(responses.map((res) => res.status).sort()).toEqual([202, 429]);
    expect((await list()).map(({ generation }) => generation).sort()).toEqual([1, 2]);
    expect(
      await app.env.DB.prepare(
        "SELECT COUNT(*) AS count FROM ai_operations WHERE user_id='alice' AND id LIKE 'reflection-regeneration-%'",
      ).first(),
    ).toEqual({ count: 1 });
  });

  it('設定がオフの期間には追加せず、自動で届いた問いの別案と回答を本人だけに保存する', async () => {
    const db = app.env.DB;
    await db
      .prepare(
        `UPDATE projects SET auto_generate_questions=0,is_public=1,public_id='reflection-public'
      WHERE id='alice-project'`,
      )
      .run();
    const week = reflectionPeriodEnd(Date.now(), 'weekly');
    for (const index of [1, 2, 3]) await saveStock(`記録${index}`, week - index * day);
    await saveStock('次の期間', week);
    await saveStock('他人のストック', week - day, 'bob-project', 'bob');
    await queueDueReflections(app.env, week);
    expect(await db.prepare('SELECT id FROM reflections').first()).toBeNull();
    expect(
      (
        await app.request(apiPath, {
          method: 'POST',
          body: {
            project_id: 'alice-project',
            from: '2025-01-01',
            to: '2025-01-31',
            request_id: crypto.randomUUID(),
          },
        })
      ).status,
    ).toBe(404);
    expect(await db.prepare('SELECT id FROM reflections').first()).toBeNull();

    expect(
      (
        await app.request('/api/v1/projects/alice-project', {
          method: 'PATCH',
          body: { name: '反映を確認する', auto_generate_questions: true },
        })
      ).status,
    ).toBe(200);
    await queueDueReflections(app.env, week);
    const ai = model(proposal('どこに注目しましたか？', [3]));
    await runQueued();
    const context = JSON.parse(ai.mock.calls[0][1].messages[1].content);
    expect(context.stocks).toMatchObject([
      { title: '記録3' },
      { title: '記録2' },
      { title: '記録1' },
    ]);
    const [original] = await list();
    const { id } = original;
    const originalCard = (await detail(id)).question;
    expect(originalCard.discovery_context).toEqual(discovery);
    expect(original.stocks).toMatchObject([{ id: '記録1' }]);
    app.env.AI_QUESTION_DAILY_LIMIT = '1';
    const limited = await update(id, { action: 'alternative', generation: 1 });
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(3600);
    expect(await limited.json()).toMatchObject({ retry_at: expect.any(String) });
    expect(await list()).toEqual([original]);
    app.env.AI_QUESTION_DAILY_LIMIT = undefined;
    expect((await update(id, { action: 'alternative', generation: 1 })).status).toBe(202);
    expect((await detail(id)).question).toEqual(originalCard);
    const alternative = '同じ場面でもう一度試すなら何を変えますか？';
    model(proposal(alternative, [1], { context: otherDiscovery }));
    await runQueued();
    const newCard = (await detail(id)).question;
    expect(newCard).toMatchObject({
      text: alternative,
      reflection_generation: 2,
      stocks: [{ id: '記録3' }],
      discovery_context: otherDiscovery,
    });
    expect(newCard.discovery_context).not.toHaveProperty('compared_memory');
    expect(newCard.discovery_context).not.toHaveProperty('compared_memory_revision');
    expect((await update(id, { action: 'alternative', generation: 2 })).status).toBe(202);
    model(
      proposal('どこに注目しましたか?', [2], { context: { ...discovery, insight: '別の観点' } }),
    );
    await runQueued();
    expect((await list())[0]).toMatchObject({
      status: 'empty',
      text: alternative,
      generation: 3,
    });
    expect((await detail(id)).question).toEqual({ ...newCard, reflection_generation: 3 });
    expect((await update(id, { action: 'answer', generation: 1, answer: '古い回答' })).status).toBe(
      409,
    );
    const reply = { action: 'answer', generation: 3, answer: '手順が変わったときの反応。' };
    expect((await update(id, reply, 'bob')).status).toBe(404);
    expect(
      (
        await app.request(`${apiPath}/${id}`, {
          method: 'PATCH',
          body: reply,
          headers: { Origin: 'https://example.com' },
        })
      ).status,
    ).toBe(403);
    expect((await update(id, reply)).status).toBe(200);
    expect((await list())[0]).toMatchObject({ answer: reply.answer, status: 'ready' });
    expect(await list('', 'bob')).toEqual([]);
    expect((await app.request(apiPath, { headers: { Cookie: '' } })).status).toBe(401);
    const issued = await app.request('/api/v1/tokens', {
      method: 'POST',
      body: { name: '振り返りの権限確認' },
    });
    expect(issued.status).toBe(201);
    const { token } = (await issued.json()) as { token: string };
    expect(
      (
        await app.request(apiPath, {
          headers: { Cookie: '', Authorization: `Bearer ${token}` },
        })
      ).status,
    ).toBe(403);
    const { user } = (await (await app.request('/api/v1/me')).json()) as { user: User };
    const mcp = createApp({ kind: 'mcp', user, tokenProjectId: 'alice-project' });
    expect(
      (await mcp.fetch(new Request(`${app.env.APP_URL}${apiPath}`), app.env, app.ctx)).status,
    ).toBe(403);
    const published = await app.request('/api/public/projects/reflection-public/questions', {
      headers: { Cookie: '' },
    });
    expect(await published.json()).toMatchObject({ items: [] });
  });

  it.each([
    ['候補なし', { question: null }],
    [
      '存在しないメモリ参照',
      proposal('新しい問い？', [2], { context: otherDiscovery, memoryRef: 1 }),
    ],
    [
      '既出の観点',
      proposal('新しい問い？', [2], {
        context: { ...otherDiscovery, insight: discovery.insight.replace('。', '') },
      }),
    ],
  ])('%sの場合は、再生成前の本文・根拠・文脈を保持する', async (_case, output) => {
    const week = reflectionPeriodEnd(Date.now(), 'weekly');
    for (const index of [1, 2, 3]) await saveStock(`記録${index}`, week - index * day);
    await queueDueReflections(app.env, week);
    model(proposal('手順と判断理由のどちらを残すと引き継ぎやすいですか？', [1, 3]));
    await runQueued();
    const [{ id }] = await list();
    const previous = await detail(id);
    expect((await update(id, { action: 'alternative', generation: 1 })).status).toBe(202);
    model(output);
    await runQueued();
    expect((await list())[0].status).toBe('empty');
    expect(await detail(id)).toEqual({
      ...previous,
      question: { ...previous.question, reflection_generation: 2 },
    });
  });

  it('別案の本文が異なっても、置き換え前の観点と同じ候補は採用しない', async () => {
    const week = reflectionPeriodEnd(Date.now(), 'weekly');
    for (const index of [1, 2, 3]) await saveStock(`記録${index}`, week - index * day);
    await queueDueReflections(app.env, week);
    model(proposal('例外対応を引き継ぐには何を残す必要がありますか？', [1, 2]));
    await runQueued();
    const [{ id }] = await list();
    expect((await update(id, { action: 'alternative', generation: 1 })).status).toBe(202);
    model(
      proposal('例外を共有するタイミングはいつがよいですか？', [2, 3], { context: otherDiscovery }),
    );
    await runQueued();
    const alternative = await detail(id);
    expect(alternative.question.discovery_context).toEqual(otherDiscovery);
    expect((await update(id, { action: 'alternative', generation: 2 })).status).toBe(202);
    const ai = model(proposal('例外時に判断した手がかりを共有できていますか？', [1, 3]));
    await runQueued();
    expect(JSON.parse(ai.mock.calls[0][1].messages[1].content).previousInsights).toEqual([
      otherDiscovery.insight,
      discovery.insight,
    ]);
    expect((await list())[0].status).toBe('empty');
    expect(await detail(id)).toEqual({
      ...alternative,
      question: { ...alternative.question, reflection_generation: 3 },
    });
  });

  it.each(['stock', 'pufu', 'project'])(
    '生成中に%sが元の保存先からなくなると結果を確定しない',
    async (target) => {
      const week = reflectionPeriodEnd(Date.now(), 'weekly');
      await saveStock('source', week - 3 * day);
      await saveStock('second-source', week - 2 * day);
      await saveStock('third-source', week - day);
      if (target === 'pufu') {
        await app.env.DB.prepare(
          `INSERT INTO pufu_scores(id,user_id,project_id,task,input_json,editor_version,status)
           VALUES ('source-pufu','alice','alice-project','観察する','{}','test','ready')`,
        ).run();
      }
      await queueDueReflections(app.env, week);
      app.env.AI = {
        run: async () => {
          const changed =
            target === 'stock'
              ? await app.request('/api/v1/stocks/source', {
                  method: 'PATCH',
                  body: { project_id: 'alice-second', note: 'メモ' },
                })
              : target === 'pufu'
                ? await app.request('/api/v1/pufus/source-pufu', { method: 'DELETE' })
                : await app.request('/api/v1/projects/alice-project', { method: 'DELETE' });
          expect(changed.status).toBe(200);
          return {
            response: proposal('前の記録からの問い？', [1], {
              pufus: target === 'pufu' ? [1] : [],
            }),
          };
        },
      };
      await runQueued();
      expect(await list()).toEqual([]);
      if (target !== 'project') {
        expect(
          await app.env.DB.prepare(
            'SELECT text,status,stock_ids,discovery_context_json FROM reflections',
          ).first(),
        ).toEqual({ text: null, status: 'empty', stock_ids: '[]', discovery_context_json: null });
      } else {
        const cached = await app.env.DB.prepare(
          "SELECT result_json FROM ai_calls WHERE job_id IN (SELECT id FROM processing_jobs WHERE purpose='reflection')",
        ).first();
        expect(cached).toEqual({ result_json: null });
      }
    },
  );
});
