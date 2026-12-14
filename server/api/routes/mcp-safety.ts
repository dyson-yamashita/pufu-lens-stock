import type { Hono, Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import type { McpSafety } from '../../../shared/mcp-safety';
import type { AppEnv } from '../../env';
import { dirtyMemoryStatements, queueQuestionJobStatement } from '../../infrastructure/db';
import { dispatchJobs } from '../../infrastructure/jobs/jobs';
import { body } from '../validation';

type Resource = 'stocks' | 'questions';
const change = z.strictObject({ version: z.string().min(1).max(64), allow: z.boolean() });
const sourceAllowed = `(source<>'ai' OR stock_id IS NULL OR EXISTS(
  SELECT 1 FROM mcp_safe_stocks s WHERE s.id=questions.stock_id AND s.project_id=questions.project_id))`;
const conflict = () =>
  new HTTPException(409, {
    message: '内容または判定が変わりました。再読み込みしてご確認ください。',
  });
async function readState(c: Context<AppEnv>, kind: Resource) {
  const principal = c.get('principal');
  if (principal.kind !== 'session') throw new HTTPException(403);
  const id = c.req.param('id');
  const row = await c.env.DB.prepare(
    kind === 'stocks'
      ? `SELECT s.project_id,s.mcp_version,s.mcp_approved,s.mcp_status,s.mcp_reasons,
          CASE WHEN s.mcp_legacy=1 AND a.mcp_checked=0 AND a.mcp_status='safe' THEN 'review' ELSE a.mcp_status END AS article_status,
          CASE WHEN s.mcp_legacy=1 AND a.mcp_checked=0 AND a.mcp_status='safe' THEN '["legacy"]' ELSE a.mcp_reasons END AS article_reasons,1 AS source_allowed
     FROM stocks s JOIN articles a ON a.id=s.article_id AND a.user_id=s.user_id WHERE s.id=? AND s.user_id=?`
      : `SELECT project_id,mcp_version,mcp_approved,mcp_status,mcp_reasons,
          'safe' AS article_status,'[]' AS article_reasons,${sourceAllowed} AS source_allowed
     FROM questions WHERE id=? AND EXISTS (SELECT 1 FROM projects p WHERE p.id=questions.project_id AND p.user_id=?)`,
  )
    .bind(id, principal.user.id)
    .first<{
      project_id: string;
      mcp_version: string;
      mcp_approved: number;
      mcp_status: string;
      mcp_reasons: string;
      article_status: string;
      article_reasons: string;
      source_allowed: number;
    }>();
  if (!row) throw new HTTPException(404);
  const flags = [row.mcp_status, row.article_status];
  const underlying = flags.includes('blocked')
    ? 'blocked'
    : flags.includes('review')
      ? 'review'
      : 'safe';
  const status: McpSafety['status'] = !row.source_allowed
    ? 'blocked'
    : flags.includes('pending')
      ? 'pending'
      : row.mcp_approved
        ? 'approved'
        : underlying;
  const reasons: string[] = row.source_allowed
    ? [...new Set<string>([...JSON.parse(row.mcp_reasons), ...JSON.parse(row.article_reasons)])]
    : ['source'];
  const safety: McpSafety = {
    version: row.mcp_version,
    status,
    reasons: status === 'pending' ? ['pending'] : reasons,
  };
  return { safety, underlying, id, userId: principal.user.id, projectId: row.project_id };
}

export function registerMcpSafety(app: Hono<AppEnv>) {
  for (const kind of ['stocks', 'questions'] as const) {
    const path = `/api/v1/${kind}/:id/mcp-safety` as const;
    app.get(path, async (c) => c.json((await readState(c, kind)).safety));
    app.post(path, async (c) => {
      const { version, allow } = await body(c, change);
      const { safety, underlying, id, userId, projectId } = await readState(c, kind);
      if (
        version !== safety.version ||
        safety.reasons.includes('source') ||
        (allow ? !['review', 'blocked'].includes(safety.status) : safety.status !== 'approved')
      )
        throw conflict();
      // 許可と取消も版を更新し、競合した要求では再生成や利用枠の変更も行わない。
      const next = crypto.randomUUID();
      const owner =
        kind === 'stocks'
          ? 'user_id=?'
          : `EXISTS(SELECT 1 FROM projects WHERE id=questions.project_id AND user_id=?) AND ${sourceAllowed}`;
      const [result] = await c.env.DB.batch([
        c.env.DB.prepare(
          `UPDATE ${kind} SET mcp_approved=?,mcp_version=? WHERE id=? AND mcp_version=? AND project_id=? AND ${owner}`,
        ).bind(Number(allow), next, id, version, projectId, userId),
        ...(kind === 'stocks'
          ? [
              ...dirtyMemoryStatements(c.env, userId, [projectId], id, next),
              queueQuestionJobStatement(c.env, id, null, undefined, undefined, next),
            ]
          : []),
      ]);
      if (!result.meta.changes) throw conflict();
      if (kind === 'stocks') c.executionCtx.waitUntil(dispatchJobs(c.env));
      return c.json({ ...safety, version: next, status: allow ? 'approved' : underlying });
    });
  }
}
