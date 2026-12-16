import { assessment } from '../../features/mcp-safety/assessment';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import { stockTextSchema, type Question, type Stock } from '../../../shared/domain';
import { isYouTubeUrl, youtubeUnavailableMessage } from '../../../shared/youtube';
import type { AppEnv } from '../../env';
import { readSources } from '../../features/relations/read-sources';
import { canAccessProject } from '../../features/projects/project-access';
import { withRelations } from '../../features/relations/relations';
import { ogImageResponse } from '../../features/stocks/og-image';
import { cleanupStockImages } from '../../features/stocks/stock-images';
import {
  textArticleCanonical,
  updateTextStockContent,
} from '../../features/stocks/text-stock-content';
import { assertOperation, reserveOperation } from '../../features/usage/usage';
import {
  dirtyMemoryStatements,
  now,
  orphanCleanupStatements,
  queueQuestionJobStatement,
} from '../../infrastructure/db';
import { observeOperation } from '../../infrastructure/diagnostics';
import { dispatchJobs } from '../../infrastructure/jobs/jobs';
import { ownedProject, ownedStock } from '../context';
import { questionColumns, questionJoins } from '../queries';
import { body } from '../validation';

const contentVersion = (id: string, generation: number) => `${id}:${generation}`;

// 保存時のタイトル・本文・要約設定を表すキーを残し、編集ごとに異なる末尾だけを除く。
const textKey = (alias: 'src' | 'dst') =>
  `substr(${alias}.canonical_url, 1, instr(${alias}.canonical_url || ':edited:', ':edited:') - 1)`;

export function registerStockDetailsRoutes(app: Hono<AppEnv>) {
  app.get('/api/v1/stocks/:id', async (c) => {
    const principal = c.get('principal');
    const version = principal.kind === 'session' ? ', s.mcp_version' : '';
    const row = await c.env.DB.prepare(
      `SELECT s.id${version}, s.is_favorite, s.article_id, s.project_id, p.name AS project_name, s.note, s.created_at, COALESCE(s.title, a.title) AS title, a.source_type, a.source_url, a.domain, a.has_og_image, a.status, a.summary_json, a.error, a.model FROM ${readSources(principal).stocks} s JOIN articles a ON a.id = s.article_id JOIN projects p ON p.id = s.project_id WHERE s.id = ? AND s.user_id = ?`,
    )
      .bind(c.req.param('id'), c.get('principal').user.id)
      .first<Record<string, unknown>>();
    if (!row || !canAccessProject(c.get('principal'), String(row.project_id)))
      throw new HTTPException(404, { message: '記事が見つかりません。' });
    const { summary_json, ...stock } = row;
    return c.json({
      stock: {
        ...stock,
        summary:
          stock.status !== 'failed' && summary_json ? JSON.parse(String(summary_json)) : null,
      },
    });
  });

  app.patch('/api/v1/stocks/:id/favorite', async (c) => {
    const data = await body(c, z.strictObject({ is_favorite: z.boolean() }));
    const stock = await c.env.DB.prepare(
      'UPDATE stocks SET is_favorite = ? WHERE id = ? AND user_id = ? RETURNING id, is_favorite',
    )
      .bind(Number(data.is_favorite), c.req.param('id'), c.get('principal').user.id)
      .first<Pick<Stock, 'id' | 'is_favorite'>>();
    if (!stock) throw new HTTPException(404, { message: '記事が見つかりません。' });
    return c.json(stock);
  });

  app.patch('/api/v1/stocks/:id/title', async (c) => {
    const data = await body(c, z.strictObject({ title: z.string().trim().min(1).max(200) }));
    const stock = await ownedStock(c);
    const { user } = c.get('principal');
    if (stock.title === data.title) return c.json({ id: stock.id, title: data.title });
    const next = crypto.randomUUID();
    const check = assessment(data.title, stock.note);
    const invalidate = stock.mcp_approved || stock.mcp_status !== check[0];
    const [updated] = await c.env.DB.batch([
      c.env.DB.prepare(
        'UPDATE stocks SET title = ?,mcp_version=?,mcp_approved=0,mcp_status=?,mcp_reasons=? WHERE id = ? AND user_id = ? AND mcp_version=? RETURNING id,title',
      ).bind(data.title, next, ...check, stock.id, user.id, stock.mcp_version),
      ...(invalidate
        ? dirtyMemoryStatements(c.env, user.id, [stock.project_id], stock.id, next)
        : []),
    ]);
    if (!updated.meta.changes) throw new HTTPException(409);
    if (invalidate) c.executionCtx.waitUntil(dispatchJobs(c.env));
    return c.json(updated.results[0]);
  });

  app.get('/api/v1/stocks/:id/question', async (c) => {
    await ownedStock(c);
    const sources = readSources(c.get('principal'));
    const rows = await c.env.DB.prepare(
      `SELECT ${questionColumns(sources)} FROM ${questionJoins(sources)} WHERE EXISTS (SELECT 1 FROM question_stocks qs WHERE qs.question_id=q.id AND qs.stock_id=?) AND p.user_id = ? ORDER BY q.created_at DESC, q.id DESC`,
    )
      .bind(c.req.param('id'), c.get('principal').user.id)
      .all<Question>();
    if (rows.results.some(({ status }) => status === 'queued' || status === 'generating')) {
      c.executionCtx.waitUntil(
        observeOperation('background', 'dispatch_jobs', () => dispatchJobs(c.env)),
      );
    }
    return c.json({
      question: rows.results[0]
        ? withRelations(
            rows.results.find((question) => question.source === 'ai') ?? rows.results[0],
          )
        : null,
      questions: rows.results.map(withRelations),
    });
  });

  app.post('/api/v1/stocks/:id/question/retry', async (c) => {
    const stock = await ownedStock(c);
    const question = await c.env.DB.prepare(
      "SELECT status, source, generation FROM questions WHERE stock_id = ? AND source = 'ai'",
    )
      .bind(stock.id)
      .first<{ status: string; source: string; generation: number }>();
    if (!question || question.source !== 'ai' || question.status !== 'failed')
      throw new HTTPException(409, { message: '生成に失敗した問い・気づきだけ再試行できます。' });
    if (stock.status !== 'ready')
      throw new HTTPException(409, { message: '先に記事の取得・要約を完了してください。' });
    if (
      !(await c.env.DB.prepare('SELECT 1 FROM mcp_safe_stocks WHERE id=?').bind(stock.id).first())
    )
      throw new HTTPException(409, { message: '先にストックの安全性を確認してください。' });
    const jobId = `q-${stock.id}-${question.generation + 1}`;
    await c.env.DB.batch([
      reserveOperation(c.env, { id: jobId, user_id: c.get('principal').user.id, kind: 'question' }),
      assertOperation(c.env, jobId),
      c.env.DB.prepare(
        "UPDATE questions SET status = 'queued', error = NULL, generation = generation + 1, updated_at = ? WHERE stock_id = ? AND source = 'ai' AND status = 'failed' AND generation = ?",
      ).bind(now(), stock.id, question.generation),
      queueQuestionJobStatement(c.env, stock.id),
    ]);
    c.executionCtx.waitUntil(
      observeOperation('background', 'dispatch_jobs', () => dispatchJobs(c.env)),
    );
    return c.json({ ok: true }, 202);
  });

  app.get('/api/v1/stocks/:id/og-image', async (c) => {
    const stock = await ownedStock(c);
    if (!stock.has_og_image) throw new HTTPException(404);
    return ogImageResponse(c.env, stock.content_key);
  });

  app.get('/api/v1/stocks/:id/content', async (c) => {
    const stock = await ownedStock(c);
    if (stock.source_type === 'url' && isYouTubeUrl(stock.source_url))
      return c.json({ content: null });
    if (
      stock.source_type === 'url' &&
      stock.status === 'failed' &&
      stock.input_text === null &&
      stock.short_retrieved_text !== null
    )
      return c.json({ content: stock.short_retrieved_text });
    // テキストでは要約処理中もD1の手入力本文を優先する。URL取得の本文は従来どおりR2を使う。
    const inputText = stock.source_type === 'text' ? stock.input_text : null;
    const object =
      inputText === null && stock.content_key ? await c.env.CONTENT.get(stock.content_key) : null;
    return c.json({
      content: object ? await object.text() : stock.input_text,
      ...(stock.source_type === 'text'
        ? { version: contentVersion(stock.article_id, stock.generation) }
        : {}),
    });
  });

  app.patch('/api/v1/stocks/:id/content', async (c) => {
    const stock = await ownedStock(c);
    if (stock.source_type !== 'text')
      throw new HTTPException(409, { message: 'テキストのストックだけ本文を編集できます。' });
    const { version, text } = await body(
      c,
      z.strictObject({ version: z.string().min(1).max(200), text: stockTextSchema }),
    );
    const currentVersion = contentVersion(stock.article_id, stock.generation);
    if (text === stock.input_text) return c.json({ content: text, version: currentVersion });

    const updated =
      version === currentVersion &&
      (await updateTextStockContent(c.env, {
        stockId: stock.id,
        articleId: stock.article_id,
        title: stock.article_title,
        generation: stock.generation,
        userId: c.get('principal').user.id,
        text,
        canonical: await textArticleCanonical(
          stock.article_title,
          text,
          Boolean(stock.skip_summary),
        ),
      }));
    if (!updated)
      throw new HTTPException(409, {
        message: '本文が更新されています。入力内容を控えてからページを再読み込みしてください。',
      });
    c.executionCtx.waitUntil(
      observeOperation('background', 'dispatch_jobs', () => dispatchJobs(c.env)),
    );
    return c.json(
      { content: text, version: contentVersion(updated.articleId, updated.generation) },
      202,
    );
  });

  app.patch('/api/v1/stocks/:id', async (c) => {
    const { user } = c.get('principal');
    const stock = await ownedStock(c);
    const data = await body(
      c,
      z.object({ note: z.string().max(2000), project_id: z.string().min(1).max(100) }),
    );
    await ownedProject(c.env, user.id, data.project_id);
    if (stock.note === data.note && stock.project_id === data.project_id)
      return c.json({ ok: true });
    const next = crypto.randomUUID();
    const [updated] = await c.env.DB.batch([
      // 移動と同じSQLで両方の記事を照合し、確認後の本文編集や保存との競合を防ぐ。
      c.env.DB.prepare(
        `UPDATE stocks SET note = ?, project_id = ?, mcp_version = ?, mcp_approved = 0, mcp_status = ?, mcp_reasons = ?
         WHERE id = ? AND user_id = ? AND mcp_version = ?
         AND (project_id = ? OR NOT EXISTS (
           SELECT 1 FROM stocks other
           JOIN articles dst ON dst.id = other.article_id
           JOIN articles src ON src.id = stocks.article_id
           WHERE other.project_id = ? AND other.user_id = stocks.user_id
           AND (dst.id = src.id OR (src.source_type = 'text' AND dst.source_type = 'text'
             AND ${textKey('src')} = ${textKey('dst')}))
         ))`,
      ).bind(
        data.note,
        data.project_id,
        next,
        ...assessment(stock.title, data.note),
        stock.id,
        user.id,
        stock.mcp_version,
        data.project_id,
        data.project_id,
      ),
      // 更新した版に限り、メモ変更に伴う問いの再生成を行う。
      ...(stock.note !== data.note
        ? [
            c.env.DB.prepare(
              `UPDATE questions SET status = 'queued', error = NULL, generation = generation + 1, updated_at = ?
            WHERE stock_id = ? AND source = 'ai' AND text_edited = 0
            AND EXISTS (
              SELECT 1 FROM stocks s JOIN articles a ON a.id = s.article_id JOIN projects p ON p.id = s.project_id
              WHERE s.id = questions.stock_id AND s.user_id = ? AND s.mcp_version = ?
              AND p.auto_generate_questions = 1 AND a.status = 'ready' AND json_extract(a.summary_json, '$.shortSource') = 1
            )`,
            ).bind(now(), stock.id, user.id, next),
          ]
        : []),
      queueQuestionJobStatement(c.env, stock.id, null, undefined, undefined, next),
      ...(!(stock.source_type === 'url' && isYouTubeUrl(stock.source_url)) ||
      stock.note.trim() ||
      data.note.trim()
        ? dirtyMemoryStatements(
            c.env,
            user.id,
            [...new Set([stock.project_id, data.project_id])],
            stock.id,
            next,
          )
        : []),
    ]);
    if (!updated.meta.changes) {
      if (
        stock.project_id !== data.project_id &&
        (await ownedStock(c)).mcp_version === stock.mcp_version
      )
        throw new HTTPException(409, { message: '移動先には同じ記事が保存されています。' });
      throw new HTTPException(409);
    }
    c.executionCtx.waitUntil(
      observeOperation('background', 'dispatch_jobs', () => dispatchJobs(c.env)),
    );
    return c.json({ ok: true });
  });

  app.delete('/api/v1/stocks/:id', async (c) => {
    const stock = await ownedStock(c);
    const { user } = c.get('principal');
    await c.env.DB.batch([
      c.env.DB.prepare('DELETE FROM stocks WHERE id = ? AND user_id = ?').bind(stock.id, user.id),
      ...orphanCleanupStatements(c.env, user.id),
      ...(!(stock.source_type === 'url' && isYouTubeUrl(stock.source_url)) || stock.note.trim()
        ? dirtyMemoryStatements(c.env, user.id, [stock.project_id])
        : []),
    ]);
    c.executionCtx.waitUntil(
      observeOperation('background', 'cleanup_stock_images', () => cleanupStockImages(c.env)),
    );
    c.executionCtx.waitUntil(
      observeOperation('background', 'dispatch_jobs', () => dispatchJobs(c.env)),
    );
    return c.json({ ok: true });
  });

  app.post('/api/v1/stocks/:id/retry', async (c) => {
    const stock = await ownedStock(c);
    if (stock.source_type === 'url' && isYouTubeUrl(stock.source_url))
      throw new HTTPException(409, { message: youtubeUnavailableMessage });
    const raw = await c.req.text();
    const parsed = z
      .strictObject({ supplemental_text: z.string().trim().min(1).max(20000).optional() })
      .safeParse(
        raw
          ? (() => {
              try {
                return JSON.parse(raw);
              } catch {
                return null;
              }
            })()
          : {},
      );
    if (!parsed.success)
      throw new HTTPException(400, { message: '補完本文は1〜20,000文字で入力してください。' });
    const supplemental = parsed.data.supplemental_text;
    if (supplemental !== undefined && stock.source_type === 'text')
      throw new HTTPException(400, { message: 'テキストの本文は詳細画面から編集してください。' });
    if (stock.status !== 'failed')
      throw new HTTPException(409, { message: '取得に失敗した記事だけ再試行できます。' });
    const article = await c.env.DB.prepare('SELECT generation FROM articles WHERE id=?')
      .bind(stock.article_id)
      .first<{ generation: number }>();
    const jobId = `a-${stock.article_id}-${article!.generation + 1}`;
    await c.env.DB.batch([
      reserveOperation(c.env, { id: jobId, user_id: c.get('principal').user.id, kind: 'article' }),
      assertOperation(c.env, jobId),
      c.env.DB.prepare(
        "UPDATE articles SET status = 'queued',mcp_status='pending',mcp_reasons='[]', error = NULL, input_text = COALESCE(?, input_text), generation = generation + 1, updated_at = ? WHERE id = ? AND user_id = ? AND status = 'failed' AND generation = ?",
      ).bind(
        supplemental ?? null,
        now(),
        stock.article_id,
        c.get('principal').user.id,
        article!.generation,
      ),
      c.env.DB.prepare(
        "INSERT OR IGNORE INTO processing_jobs (id, user_id, kind, target_id, revision) SELECT 'a-' || id || '-' || generation, user_id, 'article', id, generation FROM articles WHERE id = ? AND user_id = ? AND status = 'queued'",
      ).bind(stock.article_id, c.get('principal').user.id),
      c.env.DB.prepare(
        "UPDATE questions SET status = 'queued', error = NULL, updated_at = ? WHERE source = 'ai' AND status = 'failed' AND stock_id IN (SELECT s.id FROM stocks s JOIN articles a ON a.id = s.article_id WHERE a.id = ? AND s.user_id = ? AND a.status = 'queued')",
      ).bind(now(), stock.article_id, c.get('principal').user.id),
    ]);
    c.executionCtx.waitUntil(
      observeOperation('background', 'dispatch_jobs', () => dispatchJobs(c.env)),
    );
    return c.json({ ok: true }, 202);
  });
}
