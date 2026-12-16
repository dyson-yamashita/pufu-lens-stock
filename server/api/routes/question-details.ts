import { assessment } from '../../features/mcp-safety/assessment';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import {
  questionSchema,
  questionSettingsSchema,
  type QuestionDetail,
} from '../../../shared/domain';
import { type PufuSummary } from '../../../shared/pufu';
import { reflectionDiscoverySchema } from '../../../shared/reflections';
import type { AppEnv, Env } from '../../env';
import { readSources } from '../../features/relations/read-sources';
import { generateQuestionPufuImage } from '../../features/pufu/images/pufu-images';
import { readQuestionPufu } from '../../features/pufu/pufu-read';
import { firstPhaseTaskColumn } from '../../features/pufu/pufu-title';
import {
  ownedReflectionCard,
  reflectionIdForQuestion,
} from '../../features/questions/reflection-repository';
import {
  replaceRelations,
  validateRelations,
  withRelations,
} from '../../features/relations/relations';
import { now } from '../../infrastructure/db';
import { observeOperation } from '../../infrastructure/diagnostics';
import { dispatchJobs } from '../../infrastructure/jobs/jobs';
import { ownedProject, ownedQuestion } from '../context';
import { pufuColumns, questionCardColumns, reflectionQuestionJoins } from '../queries';
import { body } from '../validation';

// 旧データの mcp_version は初回更新まで空文字。
const questionPatchSchema = questionSettingsSchema.or(
  questionSchema.extend({ version: z.string().max(64) }).strict(),
);
const reflectionGeneration = z.number().int().positive();
const reflectionPatchSchema = z
  .strictObject({
    note: questionSettingsSchema.shape.note.unwrap(),
    generation: reflectionGeneration,
  })
  .or(
    questionSchema
      .extend({
        generation: reflectionGeneration,
        previous_text: z.string().max(500),
      })
      .strict(),
  );

async function readReflectionCard(env: Env, reflectionId: string, userId: string) {
  const row = await env.DB.prepare(
    `SELECT ${questionCardColumns},q.note,q.reflection_generation,q.discovery_context_json,
      q.reference_pufu_ids
    FROM ${reflectionQuestionJoins}
    WHERE q.reflection_id=? AND p.user_id=?`,
  )
    .bind(reflectionId, userId)
    .first<
      QuestionDetail & { discovery_context_json: string | null; reference_pufu_ids: string }
    >();
  if (!row) throw new HTTPException(404, { message: '問い・気づきが見つかりません。' });
  const { discovery_context_json, reference_pufu_ids, ...card } = row;
  const discovery = reflectionDiscoverySchema.safeParse(
    discovery_context_json === null ? null : JSON.parse(discovery_context_json),
  );
  return {
    question: withRelations({ ...card, discovery_context: discovery.data }),
    pufuIds: reference_pufu_ids,
  };
}

export function registerQuestionDetailsRoutes(app: Hono<AppEnv>) {
  app.get('/api/v1/questions/:id', async (c) => {
    const principal = c.get('principal');
    const reflectionId = reflectionIdForQuestion(principal, c.req.param('id'));
    const reflection =
      reflectionId === null
        ? null
        : await readReflectionCard(c.env, reflectionId, principal.user.id);
    const question = reflection?.question ?? (await ownedQuestion(c));
    // プ譜の参照も、問い本文を読んだ時点の保存結果に揃える。
    const relatedPufus = reflection
      ? `status='ready' AND id IN (SELECT value FROM json_each(?))
        AND EXISTS (SELECT 1 FROM reflections r WHERE r.id=? AND r.dismissed_at IS NULL)`
      : 'EXISTS (SELECT 1 FROM pufu_questions pq WHERE pq.pufu_id=pufu_scores.id AND pq.question_id=?)';
    // 複数の問いを持つプ譜では、代表の問いが閲覧中の問いと異なることがある。
    const columns =
      principal.kind === 'mcp'
        ? pufuColumns
            .split(',')
            .map((column) =>
              column === 'question_id'
                ? `(SELECT id FROM ${readSources(principal).questions} WHERE id=pufu_scores.question_id) AS question_id`
                : column,
            )
            .join(',')
        : pufuColumns;
    const pufus = await c.env.DB.prepare(
      `SELECT ${columns},${firstPhaseTaskColumn('pufu_scores')} FROM pufu_scores
      WHERE ${relatedPufus} AND user_id=? AND project_id=? ORDER BY created_at DESC,id DESC`,
    )
      .bind(
        ...(reflection ? [reflection.pufuIds, reflectionId] : [question.id]),
        principal.user.id,
        question.project_id,
      )
      .all<PufuSummary>();
    if (
      principal.kind !== 'mcp' &&
      [question, ...pufus.results].some(
        ({ status }) => status === 'queued' || status === 'generating',
      )
    ) {
      c.executionCtx.waitUntil(
        observeOperation('background', 'dispatch_jobs', () => dispatchJobs(c.env)),
      );
    }
    return c.json({ question, pufus: pufus.results });
  });

  app.patch('/api/v1/questions/:id', async (c) => {
    const principal = c.get('principal');
    const { user } = principal;
    const reflectionId = reflectionIdForQuestion(principal, c.req.param('id'));
    if (reflectionId !== null) {
      const data = await body(c, reflectionPatchSchema);
      const guard = `${ownedReflectionCard} AND generation=? AND status<>'queued'`;
      const update =
        'text' in data
          ? c.env.DB.prepare(`UPDATE reflections SET text=? WHERE ${guard} AND text=?`).bind(
              data.text,
              reflectionId,
              user.id,
              data.generation,
              data.previous_text,
            )
          : c.env.DB.prepare(`UPDATE reflections SET answer=? WHERE ${guard}`).bind(
              data.note || null,
              reflectionId,
              user.id,
              data.generation,
            );
      const result = await update.run();
      const { question } = await readReflectionCard(c.env, reflectionId, user.id);
      if (!result.meta.changes)
        throw new HTTPException(409, {
          message:
            question.reflection_generation === data.generation &&
            (!('text' in data) || question.text === data.previous_text)
              ? 'このプロジェクトの振り返りを作成中です。完了後にお試しください。'
              : '振り返りが更新されました。再読み込みしてお試しください。',
        });
      return c.json({ question });
    }
    const data = await body(c, questionPatchSchema);
    const question = await ownedQuestion(c);
    if ('text' in data) {
      const updated =
        data.version === question.mcp_version &&
        (await c.env.DB.prepare(
          `UPDATE questions SET text_edited=CASE WHEN text IS NOT ? THEN 1 ELSE text_edited END,
             text=?, updated_at=?, mcp_status=?, mcp_reasons=?
           WHERE id=? AND status='ready' AND mcp_version=?
           AND EXISTS (SELECT 1 FROM projects WHERE id=questions.project_id AND user_id=?)`,
        )
          .bind(
            data.text,
            data.text,
            now(),
            ...assessment(data.text, question.note),
            question.id,
            data.version,
            user.id,
          )
          .run());
      if (!updated || !updated.meta.changes)
        throw new HTTPException(409, {
          message: '本文が更新されています。入力内容を控えてからページを再読み込みしてください。',
        });
      return c.json({ question: await ownedQuestion(c) });
    }
    const projectId = data.project_id ?? question.project_id;
    await ownedProject(c.env, user.id, projectId);
    if (question.stock_id && projectId !== question.project_id)
      throw new HTTPException(409, {
        message: '記事に紐づく問い・気づきの保存先は、元の記事で変更してください。',
      });
    if (data.stock_ids !== undefined) await validateRelations(c.env, projectId, [], data.stock_ids);
    if (projectId !== question.project_id && question.stocks?.length)
      throw new HTTPException(409, {
        message: '保存先を変更する前に、ストックの関連を解除してください。',
      });
    const condition =
      'SELECT 1 FROM questions q JOIN projects p ON p.id=q.project_id WHERE q.id=? AND q.project_id=? AND p.user_id=? AND q.stock_id IS ? AND q.mcp_version=?';
    const results = await c.env.DB.batch([
      ...replaceRelations(
        c.env,
        'question',
        question.id,
        { stock_ids: data.stock_ids },
        condition,
        [question.id, question.project_id, user.id, question.stock_id, question.mcp_version!],
      ),
      c.env.DB.prepare(
        `UPDATE questions SET stock_id=CASE WHEN source='user' AND ?=1 THEN ? ELSE stock_id END, note = COALESCE(?, note), project_id = ?, updated_at = ?,mcp_status=?,mcp_reasons=?
       WHERE id = ? AND project_id = ? AND stock_id IS ? AND mcp_version=?
       AND EXISTS (SELECT 1 FROM projects WHERE id = questions.project_id AND user_id = ?)
       AND EXISTS (SELECT 1 FROM projects WHERE id = ? AND user_id = ?) RETURNING id`,
      ).bind(
        data.stock_ids !== undefined ? 1 : 0,
        data.stock_ids?.[0] ?? null,
        data.note ?? null,
        projectId,
        now(),
        ...assessment(question.text, data.note ?? question.note),
        question.id,
        question.project_id,
        question.stock_id,
        question.mcp_version!,
        user.id,
        projectId,
        user.id,
      ),
    ]);
    if (!results.at(-1)!.results[0])
      throw new HTTPException(409, {
        message: '問い・気づきの保存先が変更されました。再読み込みしてお試しください。',
      });
    return c.json({ question: await ownedQuestion(c) });
  });

  app.get('/api/v1/questions/:id/pufu', async (c) =>
    c.json(await readQuestionPufu(c.env, c.get('principal'), c.req.param('id'))),
  );

  app.get('/api/v1/questions/:id/pufu/image', async (c) => {
    const image = await generateQuestionPufuImage(c.env, c.get('principal'), c.req.param('id'));
    if (!image.png) return c.json(image.metadata);
    return c.body(new Uint8Array(image.png), 200, { 'Content-Type': 'image/png' });
  });

  app.get('/api/v1/questions/:question_id/pufu/:pufu_id', async (c) =>
    c.json(
      await readQuestionPufu(
        c.env,
        c.get('principal'),
        c.req.param('question_id'),
        c.req.param('pufu_id'),
      ),
    ),
  );

  app.get('/api/v1/questions/:question_id/pufu/:pufu_id/image', async (c) => {
    const image = await generateQuestionPufuImage(
      c.env,
      c.get('principal'),
      c.req.param('question_id'),
      c.req.param('pufu_id'),
    );
    return c.body(new Uint8Array(image.png!), 200, { 'Content-Type': 'image/png' });
  });

  app.delete('/api/v1/questions/:id', async (c) => {
    const principal = c.get('principal');
    const { user } = principal;
    const reflectionId = reflectionIdForQuestion(principal, c.req.param('id'));
    if (reflectionId !== null) {
      const result = await c.env.DB.prepare(
        `UPDATE reflections SET dismissed_at=? WHERE ${ownedReflectionCard}`,
      )
        .bind(now(), reflectionId, user.id)
        .run();
      if (!result.meta.changes)
        throw new HTTPException(404, { message: '問い・気づきが見つかりません。' });
      return c.json({ ok: true });
    }
    const question = await ownedQuestion(c);
    const statements: D1PreparedStatement[] = [];
    if (question.source === 'ai') {
      statements.push(
        c.env.DB.prepare(
          'UPDATE stocks SET ai_question_dismissed = 1 WHERE id = ? AND user_id = ?',
        ).bind(question.stock_id, user.id),
        c.env.DB.prepare(
          "UPDATE processing_jobs SET status = 'done', error = NULL, updated_at = ? WHERE user_id = ? AND kind = 'question' AND target_id = ? AND status != 'done'",
        ).bind(now(), user.id, question.stock_id),
      );
    }
    statements.push(
      c.env.DB.prepare(
        'DELETE FROM questions WHERE id = ? AND EXISTS (SELECT 1 FROM projects WHERE id = questions.project_id AND user_id = ?)',
      ).bind(question.id, user.id),
    );
    await c.env.DB.batch(statements);
    return c.json({ ok: true });
  });
}
