import { assessment } from '../../features/mcp-safety/assessment';
import { runFootprint } from '../../features/memory/footprint-generation';
import { footprintJobPrefix } from '../../features/memory/footprint-repository';
import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from 'cloudflare:workers';
import type { ArticleSummary, MemoryData } from '../../../shared/domain';
import { resolveLanguage } from '../../../shared/locale';
import { isYouTubeUrl, youtubeUnavailableMessage } from '../../../shared/youtube';
import type { Env, Job } from '../../env';
import { isDemo } from '../../env';
import { cleanupIfAccountDeleted } from '../../features/auth/account';
import {
  loadMemoryInputPage,
  memoryUpdateState,
  type MemoryInput,
} from '../../features/memory/memory';
import { saveMemoryWithHistory } from '../../features/memory/memory-history';
import { runPufu } from '../../features/pufu/pufu';
import { runReflection } from '../../features/questions/reflection-generation';
import { ogImageKey, storeOgImage } from '../../features/stocks/og-image';
import { fetchArticle } from '../../features/stocks/ingest';
import { aiStep, deferLimitedJob } from '../../features/usage/usage';
import {
  buildMemory,
  generateQuestion,
  memoryText,
  modelName,
  summarize,
  topicCounts,
  updateMemory,
  type AiCall,
} from '../ai/ai';
import {
  articleMemoryStatements,
  jobFailureStatements,
  now,
  queueQuestionJobStatement,
} from '../db';
import { dispatchJobs } from './jobs';

const retry = {
  retries: { limit: 2, delay: '5 seconds' as const, backoff: 'exponential' as const },
  timeout: '3 minutes' as const,
};
function generationStep<T extends object>(
  env: Env,
  job: Job,
  step: WorkflowStep,
  name: string,
  operation: () => Promise<T>,
) {
  // モデル変更後に、旧モデルのWorkflow/DBキャッシュを新モデル名で保存しない。
  return aiStep(env, job, step, `${name}:${modelName(env)}`, operation);
}
async function claimJob(env: Env, id: string) {
  // 起動応答を失っても、開始済みのジョブはdispatcherの待機・失敗処理から保護する。
  // 停止が先に確定した場合は、遅れて起動したWorkflowをここで拒否する。
  return env.DB.prepare(
    "UPDATE processing_jobs SET status='running',updated_at=? WHERE id=? AND status NOT IN ('done','failed') RETURNING *",
  )
    .bind(now(), id)
    .first<Job>();
}
async function done(env: Env, id: string) {
  await env.DB.prepare(
    "UPDATE processing_jobs SET status = 'done', error = NULL, updated_at = ? WHERE id = ?",
  )
    .bind(now(), id)
    .run();
}
async function fail(env: Env, job: Job, message: string) {
  await env.DB.batch(jobFailureStatements(env, job, message));
}
async function runQuestion(env: Env, job: Job, step: WorkflowStep) {
  try {
    const source = await step.do('load-question-source', async () => {
      const row = await env.DB.prepare(
        "SELECT q.status,s.mcp_version,q.note AS question_note, a.title, a.summary_json, s.note, p.name AS project_name, p.description FROM questions q JOIN mcp_safe_stocks s ON s.id = q.stock_id JOIN projects p ON p.id = s.project_id JOIN articles a ON a.id = s.article_id WHERE q.stock_id = ? AND s.user_id = ? AND q.source = 'ai' AND q.generation = ? AND a.status = 'ready'",
      )
        .bind(job.target_id, job.user_id, job.revision)
        .first<{
          status: string;
          mcp_version: string;
          question_note: string;
          title: string;
          summary_json: string;
          note: string;
          project_name: string;
          description: string;
        }>();
      if (!row) {
        // 制限中に起動したジョブのIDが、再許可後の待機中の問いを塞がないようにする。
        await env.DB.batch([
          env.DB.prepare(
            `UPDATE questions SET generation=generation+1,updated_at=?
            WHERE stock_id=? AND generation=? AND source='ai' AND status='queued'
              AND EXISTS (SELECT 1 FROM stocks s WHERE s.id=questions.stock_id AND s.user_id=?)`,
          ).bind(now(), job.target_id, job.revision, job.user_id),
          env.DB.prepare(
            "UPDATE processing_jobs SET status='done',error=NULL,updated_at=? WHERE id=?",
          ).bind(now(), job.id),
          // 読み込みと世代更新の間に本人が許可していた場合にも再予約する。
          queueQuestionJobStatement(env, job.target_id),
        ]);
        return null;
      }
      if (row.status === 'ready') {
        await done(env, job.id);
        return null;
      }
      await env.DB.batch([
        env.DB.prepare(
          "UPDATE questions SET status = 'generating', error = NULL, updated_at = ? WHERE stock_id = ? AND source = 'ai' AND generation = ? AND status != 'ready'",
        ).bind(now(), job.target_id, job.revision),
        env.DB.prepare(
          "UPDATE processing_jobs SET status = 'running', updated_at = ? WHERE id = ?",
        ).bind(now(), job.id),
      ]);
      return {
        version: row.mcp_version,
        questionNote: row.question_note,
        title: row.title,
        summary: JSON.parse(row.summary_json) as ArticleSummary,
        note: row.note,
        project: { name: row.project_name, description: row.description },
      };
    });
    if (!source) return;
    const question = await generationStep(env, job, step, 'generate-question', async () => {
      const current = await env.DB.prepare(
        'SELECT 1 FROM mcp_safe_stocks WHERE id=? AND user_id=? AND mcp_version=?',
      )
        .bind(job.target_id, job.user_id, source.version)
        .first();
      if (!current) throw new Error('ストックが更新されました。');
      const { title, summary, note, project } = source;
      return generateQuestion(
        env,
        { title, summary, note, project },
        resolveLanguage(job.language),
      );
    });
    await step.do('save-question', async () => {
      await env.DB.batch([
        env.DB.prepare(
          "UPDATE questions SET text = ?,mcp_status=?,mcp_reasons=?, status = 'ready', error = NULL, model = ?, updated_at = ? WHERE stock_id = ? AND source = 'ai' AND generation = ? AND status != 'ready' AND EXISTS (SELECT 1 FROM mcp_safe_stocks WHERE id = questions.stock_id AND user_id = ? AND mcp_version=?) AND note=?",
        ).bind(
          question.text,
          ...assessment(question.text, source.questionNote),
          isDemo(env) && !env.AI ? 'local-question-template' : env.AI_MODEL,
          now(),
          job.target_id,
          job.revision,
          job.user_id,
          source.version,
          source.questionNote,
        ),
        env.DB.prepare(
          "UPDATE questions SET status='failed',error=?,updated_at=? WHERE stock_id=? AND source='ai' AND generation=? AND status='generating'",
        ).bind('ストックが更新されました。', now(), job.target_id, job.revision),
        env.DB.prepare(
          "UPDATE processing_jobs SET status = 'done', updated_at = ? WHERE id = ?",
        ).bind(now(), job.id),
      ]);
    });
  } catch (error) {
    if (await deferLimitedJob(env, job, error)) return;
    await step.do('record-question-failure', () =>
      fail(env, job, '問い・気づきを生成できませんでした。「再試行」からやり直せます。'),
    );
    throw error;
  }
}
export class ArticleWorkflow extends WorkflowEntrypoint<Env, { jobId: string }> {
  async run(event: WorkflowEvent<{ jobId: string }>, step: WorkflowStep) {
    const job = await step.do('load-job', () => claimJob(this.env, event.payload.jobId));
    if (!job || job.status === 'done') return;
    if (job.kind === 'pufu') return runPufu(this.env, job, step);
    if (job.purpose === 'reflection') return runReflection(this.env, job, step);
    if (job.id.startsWith(footprintJobPrefix)) return runFootprint(this.env, job, step);
    if (job.kind === 'question') return runQuestion(this.env, job, step);
    if (job.kind === 'cleanup') {
      await step.do('delete-orphan-body', retry, async () => {
        const referenced = await this.env.DB.prepare(
          'SELECT id FROM articles WHERE content_key = ?',
        )
          .bind(job.target_id)
          .first();
        if (!referenced) await this.env.CONTENT.delete([job.target_id, ogImageKey(job.target_id)]);
      });
      await step.do('finish-cleanup', () => done(this.env, job.id));
      return;
    }
    try {
      const article = await step.do('load-article', async () => {
        const row = await this.env.DB.prepare(
          'SELECT id, source_url, source_type, input_text, title, status, skip_summary FROM articles WHERE id = ? AND user_id = ? AND generation = ?',
        )
          .bind(job.target_id, job.user_id, job.revision)
          .first<{
            id: string;
            source_url: string;
            source_type: 'url' | 'text';
            input_text: string | null;
            skip_summary: number;
            title: string;
            status: string;
          }>();
        if (!row || row.status === 'ready') {
          await done(this.env, job.id);
          return null;
        }
        await this.env.DB.batch([
          this.env.DB.prepare(
            "UPDATE articles SET status = 'extracting', mcp_status=CASE WHEN source_type='url' THEN 'pending' ELSE mcp_status END, updated_at = ? WHERE id = ? AND generation = ?",
          ).bind(now(), row.id, job.revision),
          this.env.DB.prepare(
            "UPDATE processing_jobs SET status = 'running', updated_at = ? WHERE id = ?",
          ).bind(now(), job.id),
        ]);
        return row;
      });
      if (!article) return;
      if (article.source_type === 'url' && isYouTubeUrl(article.source_url))
        throw new Error(youtubeUnavailableMessage);
      const key = `${job.user_id}/${article.id}/${job.revision}.txt`;
      const title = await step.do('fetch-and-store-content', retry, async () => {
        // 世代交代や削除がR2書き込みと重なっても、古い本文の削除を後続ジョブで再試行できるようにする。
        const queueStaleContentCleanup = async () => {
          const result = await this.env.DB.prepare(
            "INSERT OR IGNORE INTO processing_jobs (id, user_id, kind, target_id, revision) SELECT ?, id, 'cleanup', ?, ? FROM users WHERE id = ?",
          )
            .bind(`gc-stale-${job.id}`, key, job.revision, job.user_id)
            .run();
          if (!result.meta.changes) await cleanupIfAccountDeleted(this.env, job.user_id);
          return null;
        };
        const current = await this.env.DB.prepare(
          'SELECT id, content_key FROM articles WHERE id = ? AND generation = ?',
        )
          .bind(article.id, job.revision)
          .first<{ id: string; content_key: string | null }>();
        if (!current) return queueStaleContentCleanup();
        if (article.source_type === 'text' && !article.input_text)
          throw new Error('保存したテキスト本文が見つかりません。');
        const content = article.input_text
          ? { title: article.title, text: article.input_text }
          : await fetchArticle(this.env, article.source_url, job.user_id, async (text) => {
              await this.env.DB.prepare(
                `UPDATE articles SET mcp_status='pending', short_retrieved_text = ?
                 WHERE id = ? AND user_id = ? AND generation = ? AND status = 'extracting'
                   AND source_type = 'url' AND input_text IS NULL
                   AND EXISTS (SELECT 1 FROM processing_jobs WHERE id = ? AND status = 'running')`,
              )
                .bind(text, article.id, job.user_id, job.revision, job.id)
                .run();
            });
        const pagesJson = 'pages' in content ? JSON.stringify(content.pages ?? []) : null;
        await this.env.CONTENT.put(key, content.text, {
          httpMetadata: { contentType: 'text/plain; charset=utf-8' },
          ...(pagesJson !== null && 'pages' in content
            ? {
                customMetadata: {
                  complete: String(content.complete),
                  pageCount: String(content.pages?.length ?? 1),
                  // 長いURLでも本文の保存を優先する。R2のメタ上限に余裕を残す。
                  ...(new TextEncoder().encode(pagesJson).length <= 3500
                    ? { pages: pagesJson }
                    : {}),
                },
              }
            : {}),
        });
        const hasOgImage = await storeOgImage(
          this.env,
          key,
          'ogImageUrl' in content ? content.ogImageUrl : undefined,
        );
        const statements = [
          this.env.DB.prepare(
            "UPDATE articles SET title = ?, content_key = ?, short_retrieved_text = NULL, has_og_image = ?, status = 'summarizing', mcp_status=CASE WHEN source_type='url' THEN 'pending' ELSE mcp_status END, updated_at = ? WHERE id = ? AND generation = ?",
          ).bind(content.title, key, Number(hasOgImage), now(), article.id, job.revision),
        ];
        if (current.content_key && current.content_key !== key) {
          statements.push(
            this.env.DB.prepare(
              "INSERT OR IGNORE INTO processing_jobs (id, user_id, kind, target_id, revision) SELECT ?, ?, 'cleanup', ?, ? WHERE EXISTS (SELECT 1 FROM articles WHERE id = ? AND generation = ? AND content_key = ?)",
            ).bind(
              `gc-old-${article.id}-${job.revision}`,
              job.user_id,
              current.content_key,
              job.revision,
              article.id,
              job.revision,
              key,
            ),
          );
        }
        const result = await this.env.DB.batch(statements);
        if (!result[0].meta.changes) return queueStaleContentCleanup();
        return content.title;
      });
      if (!title) {
        await step.do('finish-deleted-article', () => done(this.env, job.id));
        await step.do('dispatch-stale-content-cleanup', () => dispatchJobs(this.env));
        return;
      }
      const text = await step.do('read-article-body', async () => {
        const content = await this.env.CONTENT.get(key);
        if (!content) throw new Error('保存した本文が見つかりません。');
        return content.text();
      });
      const summary: ArticleSummary = article.skip_summary
        ? { overview: text, keyPoints: [], topics: [], verbatim: true }
        : await summarize(
            this.env,
            title,
            text,
            (name, operation) => generationStep(this.env, job, step, name, operation),
            resolveLanguage(job.language),
          );
      await step.do('commit-summary', async () => {
        const language = resolveLanguage(job.language);
        await this.env.DB.batch([
          ...articleMemoryStatements(
            this.env,
            job.user_id,
            { id: article.id, generation: job.revision, queue: true },
            language,
          ),
          this.env.DB.prepare(
            "UPDATE articles SET summary_json = ?,mcp_checked=1,mcp_status=?,mcp_reasons=?, model = ?, status = 'ready', error = NULL, updated_at = ? WHERE id = ? AND user_id = ? AND generation = ? AND status != 'ready'",
          ).bind(
            JSON.stringify(summary),
            ...assessment(
              article.source_url,
              title,
              text,
              summary.overview,
              ...summary.keyPoints,
              ...summary.topics,
            ),
            summary.verbatim
              ? 'source-verbatim'
              : summary.shortSource
                ? 'source-extract'
                : modelName(this.env),
            now(),
            article.id,
            job.user_id,
            job.revision,
          ),
          queueQuestionJobStatement(this.env, null, article.id, language, job.revision),
          this.env.DB.prepare(
            "UPDATE processing_jobs SET status = 'done', updated_at = ? WHERE id = ?",
          ).bind(now(), job.id),
        ]);
      });
      await step.do('dispatch-memory-updates', () => dispatchJobs(this.env));
    } catch (error) {
      if (await deferLimitedJob(this.env, job, error)) return;
      const message =
        error instanceof Error
          ? error.message.slice(0, 400)
          : '記事の処理に失敗しました。再試行してください。';
      await step.do('record-failure', () => fail(this.env, job, message));
      await step.do('dispatch-cleanup-after-failure', () => dispatchJobs(this.env));
      throw error;
    }
  }
}
class StaleMemoryRevision extends Error {}

export class MemoryWorkflow extends WorkflowEntrypoint<Env, { jobId: string }> {
  async run(event: WorkflowEvent<{ jobId: string }>, step: WorkflowStep) {
    const job = await step.do('load-job', () => claimJob(this.env, event.payload.jobId));
    if (!job || job.status === 'done') return;
    if (!isDemo(this.env)) await step.sleep('coalesce-saves', '30 seconds');
    try {
      const project = job.kind === 'project_memory';
      // 再開時は永続ステップに残る旧入力を信用しない。ブロック・承認変更も版を進める。
      const guard = project
        ? {
            sql: 'SELECT 1 FROM projects WHERE id=? AND user_id=? AND memory_revision=?',
            params: [job.target_id, job.user_id, job.revision],
          }
        : {
            sql: 'SELECT 1 FROM users WHERE id=? AND memory_revision=? AND onboarding_completed_at IS NOT NULL',
            params: [job.user_id, job.revision],
          };
      const current = () =>
        this.env.DB.prepare(guard.sql)
          .bind(...guard.params)
          .first();
      if (!(await current())) throw new StaleMemoryRevision();
      const owner = await step.do('load-current-revision', async () => {
        const row = project
          ? await this.env.DB.prepare(
              'SELECT memory_revision, name, description FROM projects WHERE id = ? AND user_id = ?',
            )
              .bind(job.target_id, job.user_id)
              .first<{ memory_revision: number; name: string; description: string }>()
          : await this.env.DB.prepare(
              'SELECT memory_revision, name, bio AS description FROM users WHERE id = ?',
            )
              .bind(job.user_id)
              .first<{ memory_revision: number; name: string; description: string }>();
        if (!row || row.memory_revision !== job.revision) {
          await done(this.env, job.id);
          return null;
        }
        await this.env.DB.prepare(
          "UPDATE processing_jobs SET status = 'running', error = NULL, updated_at = ? WHERE id = ?",
        )
          .bind(now(), job.id)
          .run();
        return row;
      });
      if (!owner) return;
      const inputs: MemoryInput[] = [];
      for (let page = 0; ; page++) {
        const rows = await step.do(`memory-input-page-${page}`, () =>
          loadMemoryInputPage(this.env, job.user_id, project ? job.target_id : null, page),
        );
        inputs.push(...rows.inputs);
        if (!rows.hasMore) break;
      }
      const context = {
        name: project ? owner.name : '',
        description: owner.description,
        scope: project ? 'project' : 'user',
      };
      const state = await step.do('load-memory-input-state', () =>
        memoryUpdateState(
          this.env,
          job.user_id,
          project ? job.target_id : null,
          context,
          inputs,
          resolveLanguage(job.language),
        ),
      );
      const full = job.memory_mode === 'full' || !state.current || Boolean(state.fullReason);
      if (!full && !state.addedIds.length) {
        await step.do('finish-unchanged-memory', () => done(this.env, job.id));
        return;
      }
      const call: AiCall<MemoryData> = async (name, operation) => {
        // 入力の読み込み後や分割生成の途中でも対象は変わる。再試行も送信直前に照合する。
        const result = await aiStep<MemoryData | { stale: true }>(
          this.env,
          job,
          step,
          `${name}:${modelName(this.env)}`,
          async () => ((await current()) ? operation() : { stale: true }),
          () => guard,
        );
        if (!result || 'stale' in result) throw new StaleMemoryRevision();
        return result;
      };
      // ステップに永続化するのはIDだけ。要約をまとめた戻り値の1MiB超過を防ぐ。
      const addedIds = new Set(state.addedIds);
      const memory = full
        ? await buildMemory(
            this.env,
            inputs.map((input) => input.source),
            context,
            call,
            resolveLanguage(job.language),
          )
        : await updateMemory(
            this.env,
            state.current!,
            inputs
              .filter((input) => addedIds.has(input.source.articleId))
              .map((input) => input.source),
            context,
            {
              articleCount: inputs.length,
              topicCounts: topicCounts(inputs.map((input) => input.source)).slice(0, 30),
            },
            call,
            resolveLanguage(job.language),
          );
      await step.do('save-if-revision-current', async () => {
        await saveMemoryWithHistory(
          this.env,
          {
            userId: job.user_id,
            projectId: project ? job.target_id : null,
            revision: job.revision,
            text: memoryText(memory, resolveLanguage(job.language)),
            dataJson: JSON.stringify(memory),
            articleCount: inputs.length,
            model: modelName(this.env),
            contextHash: state.contextHash,
            language: resolveLanguage(job.language),
          },
          inputs,
        );
        await done(this.env, job.id);
      });
    } catch (error) {
      if (error instanceof StaleMemoryRevision) return done(this.env, job.id);
      if (await deferLimitedJob(this.env, job, error)) return;
      await step.do('record-failure', () =>
        fail(this.env, job, 'メモリを更新できませんでした。「再生成」から再試行できます。'),
      );
      throw error;
    }
  }
}
