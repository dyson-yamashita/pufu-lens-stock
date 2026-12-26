import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProjectScoreModel } from '@goto-lab/pufu-editor';
import type { Tool } from '@modelcontextprotocol/server';
import { elementKeys, type PufuScore } from '../shared/pufu';
import worker from '../server/index';
import { testApp, mockEvent, mockStep } from './helpers';
import { ArticleWorkflow } from '../server/infrastructure/jobs/workflows';
import type { Job } from '../server/env';
import * as ingest from '../server/features/stocks/ingest';
import { mcpToken } from './mcp-helpers';
import { searchBindings } from './search-helpers';
import { syncSearchIndex } from '../server/infrastructure/ai/search-index';
import * as imageRenderer from '../server/features/pufu/images/pufu-renderer';
import { readFile } from 'node:fs/promises';
import imageScore from './fixtures/pufu-sparse.json';

type Result = {
  result: {
    isError?: boolean;
    structuredContent: Record<string, unknown>;
    content?: { type: string; text: string; data?: string; mimeType?: string }[];
    tools?: Tool[];
  };
};
describe('MCPによるストックと問いの取得・追加', () => {
  let app: Awaited<ReturnType<typeof testApp>>;
  beforeEach(async () => {
    app = await testApp();
  });
  afterEach(async () => {
    await app.dispose();
  });
  let id = 0;
  function postBody(token: string, message: unknown) {
    return worker.fetch(
      new Request(`${app.env.APP_URL}/mcp`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Host: new URL(app.env.APP_URL).host,
          'Content-Type': 'application/json',
          Accept: 'application/json, text/event-stream',
        },
        body: JSON.stringify(message),
      }),
      app.env,
      app.ctx,
    );
  }
  function post(token: string, method: string, params: unknown) {
    return postBody(token, { jsonrpc: '2.0', id: ++id, method, params });
  }
  async function rpc(token: string, method: string, params: unknown = {}) {
    const response = await post(token, method, params);
    expect(response.status, response.status === 200 ? '' : await response.clone().text()).toBe(200);
    if (response.headers.get('Content-Type')?.includes('application/json'))
      return (await response.json()) as Result;
    const messages = (await response.text())
      .split('\n')
      .filter((line) => line.startsWith('data: '))
      .map((line) => JSON.parse(line.slice(6)) as Result & { id?: number });
    return messages.find((message) => message.id === id)!;
  }
  const call = (token: string, name: string, args: unknown = {}) =>
    rpc(token, 'tools/call', { name, arguments: args });
  it('ガイドラインの全詳細を追加の閲覧権限なしで取得し、保存済みデータを変更しない', async () => {
    const token = await mcpToken(app, 'alice-project', ['pufus:write']);
    await call(token, 'create_pufu', {
      project_id: 'alice-project',
      projectScore: score(),
      request_id: crypto.randomUUID(),
    });
    const snapshot = async () =>
      (
        await app.env.DB.batch([
          app.env.DB.prepare('SELECT * FROM pufu_scores ORDER BY id'),
          app.env.DB.prepare('SELECT * FROM pufu_phases ORDER BY pufu_id, number'),
          app.env.DB.prepare('SELECT * FROM projects ORDER BY id'),
        ])
      ).map((row) => row.results);
    const before = await snapshot();
    const response = (await call(token, 'get_pufu_guideline')).result;
    expect(response, 'ガイドライン取得ツールの応答').toBeDefined();
    expect(response.isError).not.toBe(true);
    expect(response.structuredContent).toMatchObject({
      version: '1.0.0',
      language: 'ja',
      section: 'all',
      detail: 'full',
    });
    const guidelines = response.structuredContent.guidelines as Record<string, unknown>;
    expect(Object.keys(guidelines).sort()).toEqual(
      [
        'principles',
        'gainingGoal',
        'winCondition',
        'purposes',
        'measures',
        'elements',
        'review',
      ].sort(),
    );
    expect(guidelines.gainingGoal).toMatchObject({
      label: '獲得目標',
      definition: expect.any(String),
      guidance: expect.any(Array),
      examples: expect.any(Array),
      checks: expect.any(Array),
    });
    expect(response.structuredContent.sources).toHaveLength(7);
    expect(JSON.parse(response.content![0].text)).toEqual(response.structuredContent);
    expect(await snapshot()).toEqual(before);
    const listed = await rpc(token, 'tools/list');
    expect(listed.result.tools).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'get_pufu_guideline',
          annotations: expect.objectContaining({ readOnlyHint: true, openWorldHint: false }),
          securitySchemes: [{ type: 'oauth2', scopes: [] }],
          inputSchema: expect.objectContaining({ additionalProperties: false }),
        }),
      ]),
    );
  });
  it('ガイドラインは全section/detailで対象項目だけを返し、要約でも八要素の定義を保持する', async () => {
    const token = await mcpToken(app, null, ['stocks:read']);
    const sections = {
      all: [
        'principles',
        'gainingGoal',
        'winCondition',
        'purposes',
        'measures',
        'elements',
        'review',
      ],
      principles: ['principles'],
      goals: ['gainingGoal', 'winCondition'],
      purposes: ['purposes'],
      measures: ['measures'],
      elements: ['elements'],
      review: ['review'],
    };
    type Entry = {
      definition: string;
      guidance: string[];
      examples?: string[];
      checks?: string[];
      items?: Record<string, Entry>;
      process?: string[];
    };
    for (const [section, keys] of Object.entries(sections)) {
      const responses: Record<string, unknown>[] = [];
      for (const detail of ['summary', 'full']) {
        const response = (await call(token, 'get_pufu_guideline', { section, detail })).result;
        expect(response, `${section}/${detail}のツール応答`).toBeDefined();
        expect(response.isError, `${section}/${detail}`).not.toBe(true);
        const data = response.structuredContent;
        expect(data).toMatchObject({ section, detail });
        const guidelines = data.guidelines as Record<string, Entry>;
        expect(Object.keys(guidelines).sort()).toEqual([...keys].sort());
        const entries = Object.values(guidelines).flatMap((entry) => [
          entry,
          ...Object.values(entry.items ?? {}),
        ]);
        for (const entry of entries) {
          expect(entry.definition.length).toBeGreaterThan(0);
          expect(entry.guidance.length).toBeGreaterThan(0);
          if (detail === 'summary') {
            expect(entry).not.toHaveProperty('examples');
            expect(entry).not.toHaveProperty('checks');
            expect(entry).not.toHaveProperty('process');
          } else {
            expect(entry.checks!.length).toBeGreaterThan(0);
          }
        }
        if (section === 'all' || section === 'elements')
          expect(Object.keys(guidelines.elements.items!).sort()).toEqual(
            [
              'people',
              'money',
              'time',
              'quality',
              'businessScheme',
              'environment',
              'rival',
              'foreignEnemy',
            ].sort(),
          );
        expect((data.sources as string[]).length).toBeGreaterThan(0);
        responses.push(data);
      }
      expect(JSON.stringify(responses[0]).length).toBeLessThan(JSON.stringify(responses[1]).length);
    }
    const goals = (await call(token, 'get_pufu_guideline', { section: 'goals' })).result;
    expect(goals.structuredContent).toMatchObject({ detail: 'full' });
    expect(goals.structuredContent.sources).toEqual([
      'https://scrapbox.io/ProjectScore/獲得目標',
      'https://scrapbox.io/ProjectScore/勝利条件',
    ]);
    expect(
      (await call(token, 'get_pufu_guideline', { detail: 'summary' })).result.structuredContent,
    ).toMatchObject({ section: 'all', detail: 'summary' });
  });
  it('ガイドラインは不正なsection/detail・null・余分な引数を拒否する', async () => {
    const token = await mcpToken(app);
    for (const args of [
      { section: 'unknown' },
      { detail: 'verbose' },
      { section: null },
      { detail: 1 },
      { project_id: 'bob-project' },
    ]) {
      const response = (await call(token, 'get_pufu_guideline', args)).result;
      expect(response, '不正引数に対するツール応答').toBeDefined();
      expect(response.isError, JSON.stringify(args)).toBe(true);
    }
  });
  it('ガイドライン取得にもMCPの認証が必要', async () => {
    const response = await worker.fetch(
      new Request(`${app.env.APP_URL}/mcp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name: 'get_pufu_guideline', arguments: {} },
        }),
      }),
      app.env,
      app.ctx,
    );
    expect(response.status).toBe(401);
  });
  it('192KiBを超えるプ譜もMCPの作成で保存できる', async () => {
    const token = await mcpToken(app, 'alice-project', ['pufus:write']);
    const projectScore = score();
    const node = () => ({
      uuid: crypto.randomUUID(),
      text: 'a'.repeat(1200),
      comment: { color: 'blue' as const, text: 'b'.repeat(600) },
    });
    projectScore.purposes = Array.from({ length: 12 }, () => ({
      ...node(),
      measures: Array.from({ length: 8 }, () => ({ ...node(), color: 'white' as const })),
    }));
    const args = { project_id: 'alice-project', projectScore, request_id: crypto.randomUUID() };
    expect(Buffer.byteLength(JSON.stringify(args))).toBeGreaterThan(196608);
    expect(Buffer.byteLength(JSON.stringify(args))).toBeLessThan(262144);
    const saved = (await call(token, 'create_pufu', args)).result;
    expect(saved.isError).not.toBe(true);
    expect(saved.structuredContent.pufu).toMatchObject({ status: 'ready' });
  });
  it('MCPから問いなしのプ譜を作成・取得・編集し、再送と競合を検証する', async () => {
    const token = await mcpToken(app, 'alice-project', ['questions:read', 'pufus:write']);
    const projectScore = score();
    const args = { project_id: 'alice-project', projectScore, request_id: crypto.randomUUID() };
    const created = (await call(token, 'create_pufu', args)).result;
    expect(created.isError).not.toBe(true);
    const pufu = created.structuredContent.pufu as { id: string };
    expect((await call(token, 'list_pufus')).result.structuredContent).toMatchObject({
      pufus: [{ id: pufu.id, question_id: null }],
      total: 1,
    });
    expect(
      (await call(token, 'get_pufu', { pufu_id: pufu.id })).result.structuredContent,
    ).toMatchObject({ pufu_id: pufu.id, question_id: null, revision: 1, phase: 1, projectScore });
    projectScore.gainingGoal.text = 'MCPで更新';
    const updated = (
      await call(token, 'update_pufu', { pufu_id: pufu.id, revision: 1, projectScore })
    ).result;
    expect(updated.isError).not.toBe(true);
    expect(updated.structuredContent).toMatchObject({ revision: 2 });
    expect(
      (await call(token, 'update_pufu', { pufu_id: pufu.id, revision: 1, projectScore })).result
        .structuredContent,
    ).toMatchObject({
      status: 409,
      error: expect.stringMatching(/get_pufu.*revision.*phase.*Web/),
    });
    expect(
      (await call(token, 'create_pufu', { ...args, projectScore: score() })).result
        .structuredContent,
    ).toMatchObject({ status: 409 });
    const oldToken = await mcpToken(app, 'alice-project');
    expect((await call(oldToken, 'create_pufu', args)).result.structuredContent).toMatchObject({
      status: 403,
    });
    expect(
      (await call(oldToken, 'update_pufu', { pufu_id: pufu.id, revision: 2, projectScore })).result
        .structuredContent,
    ).toMatchObject({ status: 403 });
    expect(
      (
        await call(token, 'create_pufu', {
          ...args,
          project_id: 'alice-second',
          request_id: crypto.randomUUID(),
        })
      ).result.structuredContent,
    ).toMatchObject({ status: 404 });
    const elsewhere = await app.request('/api/v1/pufus', {
      method: 'POST',
      body: { project_id: 'alice-second', score: projectScore, request_id: crypto.randomUUID() },
    });
    const other = ((await elsewhere.json()) as { pufu: { id: string } }).pufu;
    expect(
      (await call(token, 'get_pufu', { pufu_id: other.id })).result.structuredContent,
    ).toMatchObject({ status: 404 });
    expect(
      (await call(token, 'update_pufu', { pufu_id: other.id, revision: 1, projectScore })).result
        .structuredContent,
    ).toMatchObject({ status: 404 });
    app.env.ASSETS = {
      fetch: async () =>
        new Response(await readFile(new URL('../public/fonts/pufu-jp.otf', import.meta.url))),
    } as unknown as Fetcher;
    const displayed = (await call(token, 'show_pufu', { pufu_id: pufu.id })).result;
    expect(displayed.isError).not.toBe(true);
    expect(displayed.structuredContent).toMatchObject({
      status: 'ready',
      question_id: null,
      pufu_id: pufu.id,
    });
    const imagePath = new URL(String(displayed.structuredContent.image_url)).pathname;
    expect((await app.request(imagePath, { headers: { Cookie: '' } })).status).toBe(200);
    await call(token, 'update_pufu', { pufu_id: pufu.id, revision: 2, projectScore });
    expect((await app.request(imagePath, { headers: { Cookie: '' } })).status).toBe(404);
  });
  async function seedStock(
    name: string,
    savedAt: string,
    owner = 'alice',
    projectId = `${owner}-project`,
  ) {
    const summary = {
      overview: '😀'.repeat(210),
      keyPoints: ['要点だけの検索語'],
      topics: ['トピックだけの検索語'],
    };
    await app.env.DB.batch([
      app.env.DB.prepare(
        "INSERT INTO articles (id,user_id,canonical_url,source_url,title,domain,source_type,input_text,status,summary_json) VALUES (?,?,?,'',?,'','text',?,'ready',?)",
      ).bind(
        name,
        owner,
        `text:${name}`,
        `MCP資料 ${name}`,
        '本文だけの検索語',
        JSON.stringify(summary),
      ),
      app.env.DB.prepare(
        'INSERT INTO stocks (id,user_id,project_id,article_id,note,is_favorite,created_at) VALUES (?,?,?,?,?,1,?)',
      ).bind(`stock-${name}`, owner, projectId, name, 'メモだけの検索語', savedAt),
    ]);
  }

  function score(): PufuScore & ProjectScoreModel {
    const node = (text: string) => ({
      uuid: crypto.randomUUID(),
      text,
      comment: { color: 'blue' as const, text: '保存済みのコメント\n改行も保持' },
    });
    return {
      gainingGoal: node('獲得目標'),
      winCondition: node('勝利条件'),
      purposes: [
        {
          ...node('2番目という名前の最初の目的'),
          measures: ['red', 'green', 'yellow', 'blue', 'white'].map((color, index) => ({
            ...node(`施策${5 - index}`),
            color: color as PufuScore['purposes'][number]['measures'][number]['color'],
            comment: { color: index % 2 ? 'green' : 'red', text: `コメント${index}` },
            ...(index === 0 ? { id: 'saved-id', progress: 0 } : {}),
            ...(index === 1 ? { progress: 100 } : {}),
            ...(index === 2 ? { progress: 42.5 } : {}),
          })),
        },
        { ...node('1番目という名前の最後の目的'), measures: [] },
      ],
      elements: Object.fromEntries(
        elementKeys.map((key) => [key, node(key)]),
      ) as PufuScore['elements'],
    };
  }
  async function seedPufu(
    questionId: string,
    json: string | null,
    options: { id?: string; status?: string; phase?: number; createdAt?: string } = {},
  ) {
    const pufuId = options.id ?? crypto.randomUUID();
    await app.env.DB.prepare(
      `INSERT INTO pufu_scores(id,user_id,question_id,task,input_json,generated_json,score_json,
      editor_version,status,current_phase,created_at,updated_at)
      SELECT ?,p.user_id,q.id,'課題','{"userMemory":"SECRET_CONTEXT"}','SECRET_GENERATED',?,
      '0.9.15',?,?,?,'2026-10-20T09:00:00Z' FROM questions q JOIN projects p ON p.id=q.project_id WHERE q.id=?`,
    )
      .bind(
        pufuId,
        json,
        options.status ?? 'ready',
        options.phase ?? 1,
        options.createdAt ?? '2026-10-20T08:00:00Z',
        questionId,
      )
      .run();
    return pufuId;
  }

  it('プ譜画像をリクエスト時に1回生成し、PNGのimage contentだけに返す', async () => {
    const token = await mcpToken(app, 'alice-project');
    const question = (
      await call(token, 'add_question', {
        project_id: 'alice-project',
        text: '画像で確認',
        request_id: crypto.randomUUID(),
      })
    ).result.structuredContent.question as { id: string };
    expect(
      (await call(token, 'get_pufu_image', { question_id: question.id })).result.structuredContent,
    ).toMatchObject({ status: 'not_created' });
    await seedPufu(question.id, JSON.stringify(imageScore));
    app.env.ASSETS = {
      fetch: async () =>
        new Response(await readFile(new URL('../public/fonts/pufu-jp.otf', import.meta.url))),
    } as unknown as Fetcher;
    const snapshot = () =>
      app.env.DB.batch([
        app.env.DB.prepare('SELECT * FROM pufu_scores'),
        app.env.DB.prepare('SELECT * FROM pufu_phases'),
        app.env.DB.prepare('SELECT * FROM processing_jobs'),
      ]).then((results) => results.map((r) => r.results));
    const before = await snapshot();
    const render = vi.spyOn(imageRenderer, 'renderSavedPufu');
    const run = vi.fn();
    app.env.AI = { run };
    const result = (await call(token, 'get_pufu_image', { question_id: question.id })).result;
    expect(result.isError).not.toBe(true);
    expect(result.structuredContent).toMatchObject({
      status: 'ready',
      mime_type: 'image/png',
      phase: 1,
    });
    const image = result.content?.find((item) => item.type === 'image');
    expect(image?.mimeType).toBe('image/png');
    expect(Buffer.from(image!.data!, 'base64').subarray(0, 8).toString('hex')).toBe(
      '89504e470d0a1a0a',
    );
    expect(JSON.stringify(result.structuredContent)).not.toContain(image!.data!);
    expect(JSON.stringify(result)).not.toContain('/mcp-pufu-images/');
    const imageUrl = String(result.structuredContent.image_url);
    expect(imageUrl).toMatch(/^http:\/\/localhost:5173\/api\/pufu-images\/[A-Za-z0-9_-]{43}\.png$/);
    const anonymous = { headers: { Cookie: '', Origin: '' } };
    const preview = await app.request(new URL(imageUrl).pathname, anonymous);
    expect(preview.status).toBe(200);
    expect(Buffer.from(await preview.arrayBuffer())).toEqual(Buffer.from(image!.data!, 'base64'));
    const downloadUrl = new URL(String(result.structuredContent.download_url));
    const download = await app.request(downloadUrl.pathname + downloadUrl.search, anonymous);
    expect(download.headers.get('Content-Disposition')).toContain('attachment');
    expect(
      result.content?.some(
        (item) =>
          item.type === 'text' && item.text.includes('show_pufu') && item.text.includes(imageUrl),
      ),
    ).toBe(true);
    expect(
      result.content
        ?.filter((item) => item.type === 'text')
        .map((item) => item.text)
        .join('\n'),
    ).not.toMatch(/!\[[^\]]*\]\(/);
    expect(JSON.stringify(result)).not.toContain('SECRET_');
    expect(await snapshot()).toEqual(before);
    expect(render).toHaveBeenCalledTimes(1);
    render.mockRestore();
    expect(run).not.toHaveBeenCalled();
    const other = await mcpToken(app, 'alice-second');
    expect(
      (await call(other, 'get_pufu_image', { question_id: question.id })).result,
    ).toMatchObject({ isError: true, structuredContent: { status: 404 } });
    const noRead = await mcpToken(app, null, ['projects:read']);
    expect(
      (await call(noRead, 'get_pufu_image', { question_id: question.id })).result,
    ).toMatchObject({ isError: true, structuredContent: { status: 403 } });
  });

  it('問い詳細のプ譜一覧からIDを選び、複数のプ譜のJSON・PNGを取得できる', async () => {
    const token = await mcpToken(app, 'alice-project');
    const create = async (text: string) =>
      (
        await call(token, 'add_question', {
          project_id: 'alice-project',
          text,
          request_id: crypto.randomUUID(),
        })
      ).result.structuredContent.question as { id: string };
    const question = await create('複数のプ譜を選ぶ');
    const unrelated = await create('別の問い');
    const original = score();
    const newer = score();
    newer.gainingGoal.text = '別のプ譜の目標';
    await seedPufu(question.id, JSON.stringify(original), {
      id: 'chosen-pufu',
      createdAt: '2026-10-19',
    });
    await seedPufu(question.id, JSON.stringify(newer), {
      id: 'newer-pufu',
      createdAt: '2026-10-20',
    });
    const detail = (await call(token, 'get_question', { question_id: question.id })).result
      .structuredContent;
    expect(detail.pufus).toMatchObject([
      { id: 'newer-pufu', status: 'ready' },
      { id: 'chosen-pufu', status: 'ready' },
    ]);
    expect(JSON.stringify(detail)).not.toContain('SECRET_');
    const selected = { question_id: question.id, pufu_id: 'chosen-pufu' };
    const json = (await call(token, 'get_pufu', selected)).result;
    expect(json.isError).not.toBe(true);
    expect(json.structuredContent).toMatchObject({ ...selected, projectScore: original });
    expect(
      (await call(token, 'get_pufu', { ...selected, pufu_id: 'newer-pufu' })).result
        .structuredContent,
    ).toMatchObject({ pufu_id: 'newer-pufu', projectScore: newer });
    app.env.ASSETS = {
      fetch: async () =>
        new Response(await readFile(new URL('../public/fonts/pufu-jp.otf', import.meta.url))),
    } as unknown as Fetcher;
    const render = vi.spyOn(imageRenderer, 'renderSavedPufu');
    try {
      const image = (await call(token, 'get_pufu_image', selected)).result;
      expect(image.isError).not.toBe(true);
      expect(image.structuredContent).toMatchObject({
        ...selected,
        status: 'ready',
        mime_type: 'image/png',
      });
      expect(
        image.content?.some((item) => item.type === 'image' && item.mimeType === 'image/png'),
      ).toBe(true);
      expect(render).toHaveBeenCalledExactlyOnceWith(app.env, original, 'ja');
      for (const tool of ['get_pufu', 'get_pufu_image']) {
        expect(
          (await call(token, tool, { ...selected, question_id: unrelated.id })).result,
        ).toMatchObject({ isError: true, structuredContent: { status: 404 } });
        for (const pufu_id of ['missing', 'image'])
          expect((await call(token, tool, { ...selected, pufu_id })).result).toMatchObject({
            isError: true,
            structuredContent: { status: 404 },
          });
        const restricted = await mcpToken(app, 'alice-second');
        expect((await call(restricted, tool, selected)).result).toMatchObject({
          isError: true,
          structuredContent: { status: 404 },
        });
      }
      expect(render).toHaveBeenCalledTimes(1);
    } finally {
      render.mockRestore();
    }
  });
  it('問いIDから保存済みの最新局面をEditor形式のまま取得し、DB更新・生成を行わない', async () => {
    const token = await mcpToken(app, 'alice-project');
    const question = (
      await call(token, 'add_question', {
        project_id: 'alice-project',
        text: '保存したプ譜をレビューしたい',
        request_id: crypto.randomUUID(),
      })
    ).result.structuredContent.question as { id: string };
    expect(
      (await call(token, 'get_question', { question_id: question.id })).result.structuredContent
        .question,
    ).toMatchObject(question);
    const questions = (await call(token, 'list_questions')).result.structuredContent.questions as {
      id: string;
    }[];
    expect(questions.map((item) => item.id)).toContain(question.id);
    await seedPufu(question.id, JSON.stringify(score()), { id: 'old', createdAt: '2026-10-19' });
    const pufuId = await seedPufu(question.id, JSON.stringify(score()));
    await seedPufu(question.id, null, { status: 'queued', createdAt: '2026-10-21' });
    const saved = score();
    expect(
      (
        await app.request(`/api/v1/pufus/${pufuId}/phases`, {
          method: 'POST',
          body: { revision: 1, phase: 1, score: saved },
        })
      ).status,
    ).toBe(201);
    saved.purposes.reverse();
    saved.purposes[1].measures.reverse();
    expect(
      (
        await app.request(`/api/v1/pufus/${pufuId}`, {
          method: 'PATCH',
          body: { revision: 2, phase: 2, score: saved },
        })
      ).status,
    ).toBe(200);
    const snapshot = () =>
      app.env.DB.batch<Record<string, unknown>>([
        app.env.DB.prepare('SELECT * FROM pufu_scores ORDER BY id'),
        app.env.DB.prepare('SELECT * FROM pufu_phases ORDER BY pufu_id,number'),
        app.env.DB.prepare('SELECT * FROM processing_jobs ORDER BY id'),
        app.env.DB.prepare('SELECT * FROM ai_calls ORDER BY id'),
        app.env.DB.prepare('SELECT * FROM question_stocks ORDER BY question_id,stock_id'),
        app.env.DB.prepare('SELECT * FROM pufu_questions ORDER BY pufu_id,question_id'),
        app.env.DB.prepare('SELECT * FROM pufu_stocks ORDER BY pufu_id,stock_id'),
      ]).then((results) => results.map((item) => item.results));
    const before = await snapshot();
    const run = vi.fn();
    app.env.AI = { run };
    vi.mocked(app.env.ARTICLE_WORKFLOW.create).mockClear();
    const response = (await call(token, 'get_pufu', { question_id: question.id })).result;
    expect(response.isError).not.toBe(true);
    expect(response.structuredContent).toEqual({
      question_id: question.id,
      question_ids: [question.id],
      stock_ids: [],
      questions: [{ id: question.id, source: 'user', text: '保存したプ譜をレビューしたい' }],
      stocks: [],
      project_id: 'alice-project',
      updated_at: before[0].find((row) => row.id === pufuId)!.updated_at,
      projectScore: saved,
    });
    expect(JSON.parse(response.content![0].text)).toEqual(response.structuredContent);
    expect(JSON.stringify(response)).not.toContain('SECRET_');
    expect(await snapshot()).toEqual(before);
    expect(run).not.toHaveBeenCalled();
    expect(app.env.ARTICLE_WORKFLOW.create).not.toHaveBeenCalled();
  });

  it.each([undefined, 'queued', 'generating', 'failed'])(
    '完成したプ譜がない問いはnullを返す（状態: %s）',
    async (status) => {
      const question = await app.request('/api/v1/questions', {
        method: 'POST',
        body: { project_id: 'alice-project', text: '未作成' },
      });
      const questionId = ((await question.json()) as { question: { id: string } }).question.id;
      if (status) await seedPufu(questionId, null, { status });
      const token = await mcpToken(app, 'alice-project', ['questions:read']);
      expect((await call(token, 'get_pufu', { question_id: questionId })).result).toMatchObject({
        structuredContent: {
          question_id: questionId,
          question_ids: [],
          stock_ids: [],
          questions: [],
          stocks: [],
          project_id: 'alice-project',
          updated_at: null,
          projectScore: null,
        },
      });
      expect(
        (await app.env.DB.prepare('SELECT COUNT(*) AS count FROM pufu_phases').first())!.count,
      ).toBe(0);
    },
  );

  it('局面行が未作成の旧データも移行せず取得し、更新日時が不明ならnullを返す', async () => {
    const created = await app.request('/api/v1/questions', {
      method: 'POST',
      body: { project_id: 'alice-project', text: '旧データ' },
    });
    const { question } = (await created.json()) as { question: { id: string } };
    const saved = score();
    const pufuId = await seedPufu(question.id, JSON.stringify(saved));
    await app.env.DB.prepare('UPDATE pufu_scores SET updated_at=? WHERE id=?')
      .bind('unknown', pufuId)
      .run();
    const response = await app.request(`/api/v1/questions/${question.id}/pufu`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      question_id: question.id,
      question_ids: [question.id],
      stock_ids: [],
      questions: [{ id: question.id, source: 'user', text: '旧データ' }],
      stocks: [],
      project_id: 'alice-project',
      updated_at: null,
      projectScore: saved,
    });
    expect(await app.env.DB.prepare('SELECT COUNT(*) AS count FROM pufu_phases').first()).toEqual({
      count: 0,
    });
    const token = await mcpToken(app, null, ['questions:read']);
    expect(
      (await call(token, 'get_pufu', { question_id: question.id })).result.structuredContent,
    ).toMatchObject({ projectScore: saved, updated_at: null });
  });

  it('存在しない問い・許可外プロジェクト・他ユーザー・scope不足を既存方針で拒否する', async () => {
    for (const project_id of ['alice-second', 'bob-project']) {
      const owner = project_id === 'bob-project' ? 'bob' : 'alice';
      const response = await app.request('/api/v1/questions', {
        method: 'POST',
        user: owner,
        body: { project_id, text: '非公開' },
      });
      const { question } = (await response.json()) as { question: { id: string } };
      await seedPufu(question.id, '{broken');
      const token = await mcpToken(app, 'alice-project', ['questions:read']);
      expect((await call(token, 'get_pufu', { question_id: question.id })).result).toMatchObject({
        isError: true,
        structuredContent: { status: 404 },
      });
    }
    const token = await mcpToken(app, null, ['questions:read']);
    expect((await call(token, 'get_pufu', { question_id: 'missing' })).result).toMatchObject({
      isError: true,
      structuredContent: { status: 404 },
    });
    const noRead = await mcpToken(app, null, ['stocks:read']);
    expect((await call(noRead, 'get_pufu', { question_id: 'missing' })).result).toMatchObject({
      isError: true,
      structuredContent: { status: 403 },
    });
    for (const args of [{}, { question_id: '' }, { question_id: 1 }])
      expect((await call(token, 'get_pufu', args)).result.isError).toBe(true);
  });

  it.each([
    'broken-json',
    'null',
    'progress',
    'unknown-field',
    'missing-phase',
    'missing-score',
    'oversized',
  ])('破損・不整合・サイズ超過をnullや切り詰めで隠さない: %s', async (kind) => {
    const response = await app.request('/api/v1/questions', {
      method: 'POST',
      body: { project_id: 'alice-project', text: '形式検証' },
    });
    const { question } = (await response.json()) as { question: { id: string } };
    const document: Record<string, unknown> = { ...score() };
    if (kind === 'progress') (document as PufuScore).purposes[0].measures[0].progress = 101;
    if (kind === 'unknown-field') document.risks = [];
    if (kind === 'oversized') {
      const purposes = Array.from({ length: 12 }, () => ({
        ...score().purposes[0],
        uuid: crypto.randomUUID(),
        measures: Array.from({ length: 12 }, () => ({
          ...score().purposes[0].measures[0],
          uuid: crypto.randomUUID(),
          id: 'saved',
          text: 'あ'.repeat(1200),
          comment: { color: 'blue', text: 'あ'.repeat(600) },
        })),
      }));
      document.purposes = purposes;
    }
    const json =
      kind === 'broken-json'
        ? '{broken'
        : kind === 'null'
          ? 'null'
          : kind === 'missing-score'
            ? null
            : JSON.stringify(document);
    await seedPufu(question.id, json, { phase: kind === 'missing-phase' ? 2 : 1 });
    const token = await mcpToken(app, null, ['questions:read']);
    expect((await call(token, 'get_pufu', { question_id: question.id })).result).toMatchObject({
      isError: true,
      structuredContent: { status: kind === 'oversized' ? 413 : 500 },
    });
  });

  async function exhaustStockQuota() {
    await app.env.DB.prepare(
      "WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i<200) INSERT INTO stock_usage (stock_id,user_id) SELECT 'history-'||i,'alice' FROM n",
    ).run();
  }

  it.each(['add_stock', 'list_stocks'])(
    '%s の上限をHTTP 429とRetry-Afterで通知し、他のツールは成功する',
    async (name) => {
      const token = await mcpToken(app, 'alice-project');
      const save = {
        project_id: 'alice-project',
        request_id: crypto.randomUUID(),
        type: 'text',
        text: '保存上限テスト',
      };
      const search = { q: '確認', mode: 'semantic' };
      if (name === 'add_stock') {
        await exhaustStockQuota();
      } else {
        searchBindings(app.env);
        await seedStock('limited', new Date().toISOString());
        await syncSearchIndex(app.env);
        app.env.AI_SEARCH_DAILY_LIMIT = '1';
        expect((await call(token, name, search)).result.structuredContent).toMatchObject({
          search: { mode: 'semantic' },
        });
      }
      const response = await post(token, 'tools/call', {
        name,
        arguments: name === 'add_stock' ? save : search,
      });
      const body = await response.text();
      expect(response.status, body).toBe(429);
      expect(Number(response.headers.get('Retry-After'))).toBeGreaterThan(0);
      const data = body.split('\n').find((line) => line.startsWith('data: '));
      expect(JSON.parse(data ? data.slice(6) : body).result).toMatchObject({
        isError: true,
        structuredContent: { status: 429, error: expect.stringContaining('再試行') },
      });
      expect((await call(token, 'list_projects')).result.isError).not.toBe(true);
      if (name === 'add_stock')
        expect(await app.env.DB.prepare('SELECT id FROM stocks').first()).toBeNull();
    },
  );

  it('旧プロトコルの一括要求では上限に達した操作だけをエラーにする', async () => {
    const token = await mcpToken(app, 'alice-project');
    await exhaustStockQuota();
    const operation = (id: number, name: string, extra = {}) => ({
      jsonrpc: '2.0',
      id,
      method: 'tools/call',
      params: {
        name,
        arguments: {
          project_id: 'alice-project',
          text: '一括のテスト',
          request_id: crypto.randomUUID(),
          ...extra,
        },
      },
    });
    const stock = operation(1, 'add_stock', { type: 'text' });
    for (const batch of [[stock], [stock, operation(2, 'add_question')]]) {
      const response = await postBody(token, batch);
      const body = await response.text();
      expect(response.status, body).toBe(200);
      expect(response.headers.has('Retry-After')).toBe(false);
      const results = body
        .split('\n')
        .filter((line) => line.startsWith('data: '))
        .map((line) => JSON.parse(line.slice(6)) as Result & { id: number });
      expect(results.find((m) => m.id === 1)?.result).toMatchObject({
        isError: true,
        structuredContent: { status: 429 },
      });
      if (batch.length === 2)
        expect(results.find((m) => m.id === 2)?.result.structuredContent).toMatchObject({
          question: { text: '一括のテスト' },
        });
    }
  });

  it('長い日本語のハイブリッド検索でもOAuthの読み取り権限と保存先の制限を維持する', async () => {
    const bindings = searchBindings(app.env);
    await seedStock('hybrid', '2026-10-20T00:00:00.000Z');
    await seedStock('outside', '2026-10-20T00:00:00.000Z', 'alice', 'alice-second');
    await syncSearchIndex(app.env);
    const token = await mcpToken(app, 'alice-project');
    const response = (
      await call(token, 'list_stocks', {
        q: 'AIエージェントの安全性と品質を保つ方法',
        mode: 'hybrid',
        limit: 1,
      })
    ).result;
    expect(response.isError).not.toBe(true);
    expect(response.structuredContent).toMatchObject({
      stocks: [{ id: 'stock-hybrid' }],
      total: 1,
      search: { requested_mode: 'hybrid', mode: 'hybrid' },
      sort_by: 'relevance',
    });
    bindings.run.mockClear();
    const denied = (
      await call(token, 'list_stocks', { q: '関連', mode: 'semantic', project_id: 'alice-second' })
    ).result;
    expect(denied.isError).toBe(true);
    expect(denied.structuredContent).toMatchObject({
      status: 403,
      error: expect.stringContaining('外部連携 → MCP → 接続中のサービス'),
    });
    expect(bindings.run).not.toHaveBeenCalled();
    const noRead = await mcpToken(app, 'alice-project', ['questions:read']);
    expect((await call(noRead, 'list_stocks', { q: '関連', mode: 'hybrid' })).result.isError).toBe(
      true,
    );
    expect(bindings.run).not.toHaveBeenCalled();
  });

  it('既定の一覧は短い抜粋だけを返し、必要な詳細と本文は明示して取得できる', async () => {
    await seedStock('only', '2026-10-17T00:00:00.000Z');
    const token = await mcpToken(app, 'alice-project');
    const response = (
      await call(token, 'list_stocks', { limit: 5, sort_by: 'created_at', order: 'desc' })
    ).result;
    const data = response.structuredContent as {
      stocks: Record<string, unknown>[];
      pageSize: number;
      detail: string;
    };
    expect(data).toMatchObject({
      pageSize: 5,
      detail: 'compact',
      sort_by: 'created_at',
      order: 'desc',
      has_more: false,
    });
    const stock = data.stocks[0];
    expect(stock).toEqual({
      id: 'stock-only',
      title: 'MCP資料 only',
      project_id: 'alice-project',
      project_name: 'Alice project',
      created_at: '2026-10-17T00:00:00.000Z',
      status: 'ready',
      summary_excerpt: '😀'.repeat(199) + '…',
      summary_truncated: true,
    });
    expect(response.content?.[0].type).toBe('text');
    expect(JSON.parse(response.content![0].text)).toEqual(data);
    const full = (await call(token, 'list_stocks', { detail: 'full' })).result
      .structuredContent as { stocks: Record<string, unknown>[] };
    expect(full.stocks[0]).toMatchObject({
      is_favorite: 1,
      note: 'メモだけの検索語',
      summary: { overview: '😀'.repeat(210), keyPoints: ['要点だけの検索語'] },
    });
    const detail = (await call(token, 'get_stock', { stock_id: 'stock-only' })).result
      .structuredContent;
    const { image_previews, ...fullStock } = full.stocks[0];
    expect(image_previews).toEqual([]);
    expect(detail.stock).toEqual(fullStock);
    expect(detail).not.toHaveProperty('content');
    expect(
      (await call(token, 'get_stock', { stock_id: 'stock-only', include_content: true })).result
        .structuredContent,
    ).toMatchObject({ content: '本文だけの検索語', content_truncated: false });
    const rest = (await (await app.request('/api/v1/stocks')).json()) as {
      stocks: unknown[];
      pageSize: number;
    };
    expect(rest.pageSize).toBe(24);
    expect(rest.stocks[0]).toEqual(full.stocks[0]);
  });

  it('件数・保存日時順・同時刻のID順でページを分割し、許可された保存先だけを返す', async () => {
    await seedStock('z', '2026-10-15T00:00:00.000Z');
    await seedStock('m', '2026-10-16T00:00:00.000Z');
    await seedStock('a', '2026-10-17T00:00:00.000Z');
    await seedStock('b', '2026-10-17T00:00:00.000Z');
    await seedStock('outside', '2026-10-19T00:00:00.000Z', 'alice', 'alice-second');
    await seedStock('bob', '2026-10-20T00:00:00.000Z', 'bob');
    const token = await mcpToken(app, 'alice-project');
    async function list(args = {}) {
      const data = (
        await call(token, 'list_stocks', {
          limit: 2,
          source: 'user',
          favorite: true,
          status: 'ready',
          ...args,
        })
      ).result.structuredContent as { stocks: { id: string }[] };
      return { ...data, ids: data.stocks.map((stock) => stock.id) };
    }
    expect(await list()).toMatchObject({
      ids: ['stock-b', 'stock-a'],
      total: 4,
      page: 1,
      pageSize: 2,
      has_more: true,
    });
    expect(await list({ page: 2 })).toMatchObject({
      ids: ['stock-m', 'stock-z'],
      total: 4,
      page: 2,
      pageSize: 2,
      has_more: false,
    });
    expect(await list({ limit: 1 })).toMatchObject({ ids: ['stock-b'], total: 4, pageSize: 1 });
    expect(await list({ order: 'asc' })).toMatchObject({ ids: ['stock-z', 'stock-m'], total: 4 });
    expect(await list({ order: 'asc', page: 2 })).toMatchObject({
      ids: ['stock-a', 'stock-b'],
      total: 4,
      has_more: false,
    });
  });

  it('軽量表示でも要点・メモを検索し、本文だけの語は検索対象にしない', async () => {
    await seedStock('search', '2026-10-17T00:00:00.000Z');
    const token = await mcpToken(app, 'alice-project');
    for (const q of ['MCP資料', '要点だけの検索語', 'トピックだけの検索語', 'メモだけの検索語'])
      expect(
        (await call(token, 'list_stocks', { q, limit: 1 })).result.structuredContent,
      ).toMatchObject({ total: 1, stocks: [{ id: 'stock-search' }] });
    expect(
      (await call(token, 'list_stocks', { q: '本文だけの検索語' })).result.structuredContent.total,
    ).toBe(0);
  });

  it.each([
    { limit: 0 },
    { limit: 25 },
    { limit: 1.5 },
    { sort_by: 'title' },
    { order: 'desc; DROP TABLE stocks' },
    { detail: 'unknown' },
  ])('不正な一覧オプションを拒否する: %j', async (args) => {
    const token = await mcpToken(app, 'alice-project');
    expect((await call(token, 'list_stocks', args)).result.isError).toBe(true);
  });

  it('軽量表示と詳細表示のどちらも読み取り権限を要求する', async () => {
    const token = await mcpToken(app, null, ['projects:read']);
    for (const detail of ['compact', 'full'])
      expect((await call(token, 'list_stocks', { detail, limit: 1 })).result).toMatchObject({
        isError: true,
        structuredContent: { status: 403 },
      });
  });

  it.each(['text', 'url'] as const)(
    'skip_summaryで%sの本文全体をそのまま採用し、要約せず通常保存と独立して再送・再処理できる',
    async (type) => {
      const token = await mcpToken(app, 'alice-project');
      const text =
        '\n  本文をそのまま採用する。  \n\n' +
        '長い資料の内容と条件を省略しない。'.repeat(300) +
        '\n  ';
      const fetchArticle = vi
        .spyOn(ingest, 'fetchArticle')
        .mockResolvedValue({ title: '資料', text });
      const ai = vi.fn().mockRejectedValue(new Error('要約AIを呼んではいけません'));
      app.env.AI = { run: ai };
      try {
        const input = {
          project_id: 'alice-project',
          ...(type === 'text' ? { type, text } : { type, url: 'https://example.com/verbatim' }),
          skip_summary: true,
          request_id: crypto.randomUUID(),
        };
        const saved = (await call(token, 'add_stock', input)).result;
        expect(saved.isError).not.toBe(true);
        const stockId = saved.structuredContent.id as string;
        const article = await app.env.DB.prepare('SELECT article_id FROM stocks WHERE id = ?')
          .bind(stockId)
          .first<{ article_id: string }>();
        const runArticle = async () => {
          const job = await app.env.DB.prepare(
            "SELECT * FROM processing_jobs WHERE kind = 'article' AND target_id = ? ORDER BY revision DESC LIMIT 1",
          )
            .bind(article!.article_id)
            .first<Job>();
          await new ArticleWorkflow(app.ctx, app.env).run(mockEvent(job!.id), mockStep());
        };
        await runArticle();
        const detail = async () =>
          (await call(token, 'get_stock', { stock_id: stockId, include_content: true })).result
            .structuredContent;
        expect(await detail()).toMatchObject({
          stock: {
            status: 'ready',
            model: 'source-verbatim',
            title: type === 'text' ? '本文をそのまま採用する。' : '資料',
            summary: { overview: text, keyPoints: [], topics: [], verbatim: true },
          },
          content: text,
          content_truncated: false,
        });
        expect(ai).not.toHaveBeenCalled();
        expect(fetchArticle).toHaveBeenCalledTimes(type === 'url' ? 1 : 0);
        expect((await call(token, 'add_stock', input)).result.structuredContent).toMatchObject({
          id: stockId,
          duplicate: true,
        });
        expect(
          (await call(token, 'add_stock', { ...input, skip_summary: false })).result,
        ).toMatchObject({ isError: true, structuredContent: { status: 409 } });
        const normal = (
          await call(token, 'add_stock', {
            ...input,
            skip_summary: false,
            request_id: crypto.randomUUID(),
          })
        ).result;
        expect(normal.isError).not.toBe(true);
        expect(normal.structuredContent.id).not.toBe(stockId);
        const ordinary = await app.env.DB.prepare(
          'SELECT a.skip_summary FROM articles a JOIN stocks s ON s.article_id = a.id WHERE s.id = ?',
        )
          .bind(normal.structuredContent.id)
          .first();
        expect(ordinary).toEqual({ skip_summary: 0 });
        // 取得失敗後の明示再試行でも保存時の本文採用設定を維持する。
        await app.env.DB.prepare(
          "UPDATE articles SET status = 'failed', error = '再試行用の取得失敗' WHERE id = ?",
        )
          .bind(article!.article_id)
          .run();
        expect(
          (await app.request(`/api/v1/stocks/${stockId}/retry`, { method: 'POST' })).status,
        ).toBe(202);
        await runArticle();
        expect(await detail()).toMatchObject({
          stock: { summary: { overview: text, verbatim: true } },
          content: text,
        });
        expect(ai).not.toHaveBeenCalled();
        expect(
          await app.env.DB.prepare(
            "SELECT kind FROM processing_jobs WHERE kind = 'question' AND target_id = ?",
          )
            .bind(stockId)
            .first(),
        ).toBeNull();
        expect(
          await app.env.DB.prepare(
            "SELECT kind FROM processing_jobs WHERE kind = 'project_memory' AND target_id = 'alice-project' LIMIT 1",
          ).first(),
        ).toEqual({ kind: 'project_memory' });
      } finally {
        fetchArticle.mockRestore();
      }
    },
  );

  it('skip_summary省略時は従来どおりAIで要約する', async () => {
    const token = await mcpToken(app, 'alice-project');
    const text = '通常の要約を必要とする本文です。'.repeat(20);
    const summary = { overview: '通常の要約', keyPoints: ['要点'], topics: [] };
    const ai = vi.fn().mockResolvedValue({ response: summary });
    app.env.AI = { run: ai };
    const saved = (
      await call(token, 'add_stock', {
        type: 'text',
        project_id: 'alice-project',
        text,
        request_id: crypto.randomUUID(),
      })
    ).result;
    expect(saved.isError).not.toBe(true);
    const job = await app.env.DB.prepare(
      "SELECT j.* FROM processing_jobs j JOIN stocks s ON s.article_id = j.target_id WHERE s.id = ? AND j.kind = 'article'",
    )
      .bind(saved.structuredContent.id)
      .first<Job>();
    await new ArticleWorkflow(app.ctx, app.env).run(mockEvent(job!.id), mockStep());
    const detail = (await call(token, 'get_stock', { stock_id: saved.structuredContent.id }))
      .result;
    expect(detail.structuredContent).toMatchObject({ stock: { status: 'ready', summary } });
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it.each([{ skip_summary: 'true' }, { skip_summary: true, text: ' \n ' }])(
    '本文採用でも不正な入力を拒否する: %j',
    async (invalid) => {
      const token = await mcpToken(app, 'alice-project');
      expect(
        (
          await call(token, 'add_stock', {
            type: 'text',
            project_id: 'alice-project',
            text: '本文',
            request_id: crypto.randomUUID(),
            ...invalid,
          })
        ).result.isError,
      ).toBe(true);
    },
  );

  it.each([
    {
      language: 'ja',
      publicPage: '公開ページ',
      publicQuestion: '本文は、公開ページに表示されます',
      privateMemo: 'メモは公開ページやAIのメモリに含めません',
      privateComment: '本人用に保存します',
    },
    {
      language: 'en',
      publicPage: 'public page',
      publicQuestion:
        'The text of questions or insights saved to a public project appears on its public page',
      privateMemo: 'note (up to 2,000 characters) is excluded from public pages',
      privateComment: 'private chronological comment',
    },
  ])(
    '公開範囲と本人用のメモ・コメントを $language のツール説明で案内する',
    async ({ language, publicPage, publicQuestion, privateMemo, privateComment }) => {
      await app.env.DB.prepare("UPDATE users SET language=? WHERE id='alice'").bind(language).run();
      const token = await mcpToken(app, 'alice-project');
      const {
        result: { tools },
      } = await rpc(token, 'tools/list');
      const descriptions = new Map(tools!.map(({ name, description }) => [name, description]));
      for (const name of [
        'add_stock',
        'add_stock_image',
        'add_comment',
        'add_question',
        'create_pufu',
        'update_pufu',
        'add_pufu_phase',
      ]) {
        expect(descriptions.get(name), name).toContain(publicPage);
      }
      expect(descriptions.get('add_stock')).toContain('skip_summary=true');
      expect(descriptions.get('add_stock')).toContain(language === 'ja' ? '先頭行' : 'first line');
      expect(descriptions.get('add_stock')).toContain(
        language === 'ja' ? '短い本文は要約や要点に全文' : 'a short body in full',
      );
      expect(descriptions.get('add_stock')).toContain(
        language === 'ja' ? '自動生成された公開の問い' : 'publicly visible AI-generated question',
      );
      expect(descriptions.get('add_stock_image')).toContain(
        language === 'ja' ? 'ファイル名' : 'filename',
      );
      expect(descriptions.get('add_question')).toContain(publicQuestion);
      expect(descriptions.get('add_question')).toContain(privateMemo);
      expect(descriptions.get('add_pufu_phase')).toContain(privateComment);
    },
  );

  it('初期化・ツール列挙・検索・URL/テキスト保存・独立した問いの追加と再送が動く', async () => {
    const token = await mcpToken(app, 'alice-project');
    const initialized = await rpc(token, 'initialize', {
      protocolVersion: '2025-11-25',
      capabilities: {},
      clientInfo: { name: 'test', version: '1' },
    });
    expect(initialized.result).toHaveProperty('serverInfo');
    const listed = await rpc(token, 'tools/list');
    const tools = listed.result.tools!;
    expect(tools.map((tool) => tool.name).sort()).toEqual([
      'add_comment',
      'add_pufu_phase',
      'add_question',
      'add_stock',
      'add_stock_image',
      'create_pufu',
      'get_project_memory',
      'get_pufu',
      'get_pufu_guideline',
      'get_pufu_image',
      'get_question',
      'get_stock',
      'list_comments',
      'list_project_memory_versions',
      'list_projects',
      'list_pufus',
      'list_questions',
      'list_stocks',
      'show_pufu',
      'update_pufu',
    ]);
    const publicWrites = new Set([
      'add_pufu_phase',
      'add_question',
      'add_stock',
      'add_stock_image',
      'create_pufu',
      'update_pufu',
    ]);
    const privateNonIdempotentTools = new Set(['get_pufu_image', 'list_stocks', 'show_pufu']);
    for (const { name, annotations } of tools) {
      expect(annotations, name).toMatchObject({
        readOnlyHint:
          !publicWrites.has(name) && !privateNonIdempotentTools.has(name) && name !== 'add_comment',
        destructiveHint: name === 'update_pufu',
        openWorldHint: publicWrites.has(name),
      });
      if (privateNonIdempotentTools.has(name))
        expect(annotations?.idempotentHint, name).toBe(false);
    }
    expect(tools.find((tool) => tool.name === 'get_pufu')).toMatchObject({
      securitySchemes: [{ type: 'oauth2', scopes: ['questions:read'] }],
    });
    expect(tools.find((tool) => tool.name === 'add_question')).toHaveProperty('securitySchemes', [
      { type: 'oauth2', scopes: ['questions:write'] },
    ]);
    expect(tools.find((tool) => tool.name === 'get_stock')).toHaveProperty('inputSchema.required', [
      'stock_id',
    ]);
    const projects = await call(token, 'list_projects');
    expect(projects.result.structuredContent.projects).toEqual([
      expect.objectContaining({ id: 'alice-project' }),
    ]);
    const input = {
      type: 'text',
      project_id: 'alice-project',
      title: 'MCPの検討',
      text: '会話から保存した本文',
      request_id: crypto.randomUUID(),
    };
    const saved = await call(token, 'add_stock', input);
    expect(saved.result.isError).not.toBe(true);
    const stockId = saved.result.structuredContent.id;
    expect((await call(token, 'add_stock', input)).result.structuredContent).toMatchObject({
      id: stockId,
      duplicate: true,
    });
    const detail = (await call(token, 'get_stock', { stock_id: stockId, include_content: true }))
      .result.structuredContent;
    expect(detail.content).toBe('会話から保存した本文');
    expect((await call(token, 'list_stocks', { q: 'MCP' })).result.structuredContent.total).toBe(1);
    expect(
      (
        await call(token, 'add_stock', {
          type: 'url',
          project_id: 'alice-project',
          url: 'https://example.com/mcp',
          request_id: crypto.randomUUID(),
        })
      ).result.isError,
    ).not.toBe(true);
    const questionInput = {
      project_id: 'alice-project',
      text: '会話から問いを保存できるか？',
      request_id: crypto.randomUUID(),
    };
    const question = (await call(token, 'add_question', questionInput)).result.structuredContent
      .question as { id: string };
    expect(
      (await call(token, 'add_question', questionInput)).result.structuredContent.question,
    ).toMatchObject({ id: question.id });
    expect(
      (await call(token, 'get_question', { question_id: question.id })).result.structuredContent
        .question,
    ).toMatchObject({ stock_id: null });
    expect(
      (await call(token, 'list_questions', { q: '会話' })).result.structuredContent.total,
    ).toBe(1);
  });
  it.each([false, true])(
    'メモ付きの問いを登録し、登録結果と詳細から取得できる（記事あり=%s）',
    async (withStock) => {
      const token = await mcpToken(app, 'alice-project');
      if (withStock) await seedStock('note-source', '2026-10-24T00:00:00Z');
      const note = '  気になった理由\n次に試すこと  ';
      const args = {
        project_id: 'alice-project',
        ...(withStock ? { stock_id: 'stock-note-source' } : {}),
        text: 'メモと一緒に考えたい問い',
        note,
        request_id: crypto.randomUUID(),
      };
      const result = (await call(token, 'add_question', args)).result;
      expect(result.isError).not.toBe(true);
      expect(result.structuredContent.question).toMatchObject({
        note,
        text: 'メモと一緒に考えたい問い',
        stock_id: withStock ? 'stock-note-source' : null,
      });
      const { id } = result.structuredContent.question as { id: string };
      expect(
        (await call(token, 'get_question', { question_id: id })).result.structuredContent.question,
      ).toMatchObject({ note });
      expect(
        (await call(token, 'add_question', args)).result.structuredContent.question,
      ).toMatchObject({ id, note });
      expect(
        await app.env.DB.prepare(
          "SELECT COUNT(*) AS count FROM questions WHERE source='user'",
        ).first(),
      ).toEqual({ count: 1 });
      if (withStock)
        expect(
          await app.env.DB.prepare("SELECT note FROM stocks WHERE id='stock-note-source'").first(),
        ).toEqual({ note: 'メモだけの検索語' });
    },
  );

  it('問いの登録メモは2,000文字まで受け付け、超過・不正な型では問いも保存しない', async () => {
    const token = await mcpToken(app, 'alice-project');
    const args = { project_id: 'alice-project', text: '長さを確かめる問い' };
    const accepted = (
      await call(token, 'add_question', {
        ...args,
        note: 'あ'.repeat(2000),
        request_id: crypto.randomUUID(),
      })
    ).result;
    expect(accepted.isError).not.toBe(true);
    expect(accepted.structuredContent.question).toMatchObject({ note: 'あ'.repeat(2000) });
    for (const note of ['あ'.repeat(2001), null, 123])
      expect(
        (await call(token, 'add_question', { ...args, note, request_id: crypto.randomUUID() }))
          .result.isError,
      ).toBe(true);
    expect(await app.env.DB.prepare('SELECT COUNT(*) AS count FROM questions').first()).toEqual({
      count: 1,
    });
  });

  it('メモが異なる再送を拒否し、省略と空文字の再送では1件に保つ', async () => {
    const token = await mcpToken(app, 'alice-project');
    const args = {
      project_id: 'alice-project',
      text: '再送を確認する問い',
      request_id: crypto.randomUUID(),
    };
    const first = (await call(token, 'add_question', { ...args, note: '元のメモ' })).result;
    expect(first.isError).not.toBe(true);
    const { id } = first.structuredContent.question as { id: string };
    for (const extra of [{ note: '別のメモ' }, {}])
      expect((await call(token, 'add_question', { ...args, ...extra })).result).toMatchObject({
        isError: true,
        structuredContent: { status: 409 },
      });
    expect(
      (await call(token, 'get_question', { question_id: id })).result.structuredContent.question,
    ).toMatchObject({ note: '元のメモ' });
    const empty = { ...args, request_id: crypto.randomUUID() };
    for (const extra of [{ note: '' }, {}]) {
      const result = (await call(token, 'add_question', { ...empty, ...extra })).result;
      expect(result.isError).not.toBe(true);
      expect(result.structuredContent.question).toMatchObject({ note: '' });
    }
    expect(await app.env.DB.prepare('SELECT COUNT(*) AS count FROM questions').first()).toEqual({
      count: 2,
    });
  });

  it('全体一覧の非表示設定を反映し、プロジェクト指定・接続先限定では表示する', async () => {
    await seedStock('hidden', '2026-10-20');
    await seedStock('visible', '2026-10-19', 'alice', 'alice-second');
    await app.env.DB.batch([
      app.env.DB.prepare("UPDATE projects SET show_in_all_lists=0 WHERE id='alice-project'"),
      app.env.DB.prepare(
        "INSERT INTO questions(id,project_id,text,source,status) VALUES ('hidden-question','alice-project','隠す問い','user','ready'), ('visible-question','alice-second','表示する問い','user','ready')",
      ),
    ]);
    const token = await mcpToken(app);
    const scoped = await mcpToken(app, 'alice-project');
    expect((await call(token, 'list_projects')).result.structuredContent.projects).toContainEqual(
      expect.objectContaining({ id: 'alice-project', show_in_all_lists: false }),
    );
    for (const [tool, key, visibleId, hiddenId] of [
      ['list_stocks', 'stocks', 'stock-visible', 'stock-hidden'],
      ['list_questions', 'questions', 'visible-question', 'hidden-question'],
    ]) {
      expect((await call(token, tool)).result.structuredContent).toMatchObject({
        [key]: [{ id: visibleId }],
        total: 1,
      });
      for (const [selectedToken, args] of [
        [token, { project_id: 'alice-project' }],
        [scoped, {}],
      ] as const)
        expect((await call(selectedToken, tool, args)).result.structuredContent).toMatchObject({
          [key]: [{ id: hiddenId }],
          total: 1,
        });
    }
  });
  it('ID指定・検索・追加のどれも許可プロジェクト外と他ユーザーを拒否する', async () => {
    const otherStock = await app.request('/api/v1/stocks', {
      method: 'POST',
      body: { project_id: 'alice-second', url: 'https://example.com/private' },
    });
    const stockId = ((await otherStock.json()) as { id: string }).id;
    const otherQuestion = await app.request('/api/v1/questions', {
      method: 'POST',
      body: { project_id: 'alice-second', text: '非公開の問い' },
    });
    const questionId = ((await otherQuestion.json()) as { question: { id: string } }).question.id;
    const token = await mcpToken(app, 'alice-project');
    for (const [name, args] of [
      ['list_stocks', { project_id: 'alice-second' }],
      ['list_questions', { project_id: 'bob-project' }],
      ['get_stock', { stock_id: stockId, include_content: true }],
      ['get_question', { question_id: questionId }],
      [
        'add_question',
        {
          project_id: 'alice-second',
          text: '禁止',
          note: '禁止されたメモ',
          request_id: crypto.randomUUID(),
        },
      ],
      [
        'add_question',
        {
          project_id: 'alice-project',
          stock_id: stockId,
          text: '不一致',
          note: '別の保存先へのメモ',
          request_id: crypto.randomUUID(),
        },
      ],
      [
        'add_stock',
        {
          type: 'url',
          project_id: 'bob-project',
          url: 'https://example.com/a',
          request_id: crypto.randomUUID(),
        },
      ],
    ] as const)
      expect((await call(token, name, args)).result.isError, name).toBe(true);
    expect((await call(token, 'list_stocks')).result.structuredContent.total).toBe(0);
    expect((await call(token, 'list_questions')).result.structuredContent.total).toBe(0);
  });
  it('読み取り専用の認可では追加できず、CookieやショートカットトークンもMCPでは使えない', async () => {
    const token = await mcpToken(app, null, ['projects:read', 'stocks:read', 'questions:read']);
    expect((await call(token, 'list_projects')).result.isError).not.toBe(true);
    const denied = await call(token, 'add_question', {
      project_id: 'alice-project',
      text: '許可なし',
      note: '読み取り専用では保存できないメモ',
      request_id: crypto.randomUUID(),
    });
    expect(denied.result.isError).toBe(true);
    expect(denied.result).toHaveProperty('_meta');
    expect(
      (
        await worker.fetch(
          new Request(`${app.env.APP_URL}/mcp`, {
            headers: { Cookie: 'stock_session=alice-session' },
          }),
          app.env,
          app.ctx,
        )
      ).status,
    ).toBe(401);
    const issued = await app.request('/api/v1/tokens', {
      method: 'POST',
      body: { name: 'shortcut' },
    });
    const shortcut = ((await issued.json()) as { token: string }).token;
    expect(
      (
        await worker.fetch(
          new Request(`${app.env.APP_URL}/mcp`, {
            headers: { Authorization: `Bearer ${shortcut}` },
          }),
          app.env,
          app.ctx,
        )
      ).status,
    ).toBe(401);
  });
});
