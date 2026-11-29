import { isDemo, type Env } from '../../env';
import { logDiagnosticError } from '../diagnostics';
import { isWorkflowInstanceNotFound } from './workflow-instance';

const obsoleteFailedArticle = `status='failed' AND kind='article'
  AND updated_at<strftime('%Y-%m-%dT%H:%M:%fZ','now','-30 days')
  AND NOT EXISTS (SELECT 1 FROM articles a
    WHERE a.id=processing_jobs.target_id AND a.user_id=processing_jobs.user_id
      AND a.generation<=processing_jobs.revision)`;
const jobsPerHour = 10;

async function removeTerminalWorkflow(env: Env, id: string): Promise<boolean> {
  try {
    const instance = await env.ARTICLE_WORKFLOW.get(id);
    const { status } = await instance.status();
    if (!['complete', 'errored', 'terminated'].includes(status)) return false;
    await instance.delete();
    return true;
  } catch (error) {
    if (isWorkflowInstanceNotFound(error)) return true;
    throw error;
  }
}

export async function cleanupFailedArticleJobs(env: Env, scheduledAt: number): Promise<void> {
  if (isDemo(env)) return;
  let jobs;
  try {
    // Rotate the candidate page so unconfirmed Workflows cannot block later rows.
    const candidates = await env.DB.prepare(
      `WITH candidates AS MATERIALIZED (
         SELECT id,user_id,updated_at FROM processing_jobs WHERE ${obsoleteFailedArticle}
       )
       SELECT id,user_id,updated_at FROM candidates ORDER BY updated_at,id LIMIT ?1
       OFFSET (SELECT (?2 % MAX(1,(COUNT(*)+?1-1)/?1))*?1 FROM candidates)`,
    )
      .bind(jobsPerHour, Math.floor(scheduledAt / 3600000))
      .all<{ id: string; user_id: string; updated_at: string }>();
    jobs = candidates.results;
  } catch (error) {
    logDiagnosticError('failed_article_job_cleanup', error);
    return;
  }

  for (const job of jobs) {
    try {
      // Account deletion discovers Workflow IDs in processing_jobs. Remove external state first.
      if (!(await removeTerminalWorkflow(env, job.id))) continue;
      await env.DB.batch([
        env.DB.prepare(
          `DELETE FROM processing_jobs WHERE id=? AND user_id=? AND updated_at=?
             AND ${obsoleteFailedArticle}`,
        ).bind(job.id, job.user_id, job.updated_at),
        env.DB.prepare(
          `UPDATE ai_calls SET status='failed',retry_blocked=1
           WHERE user_id=? AND status='running' AND job_id=? AND changes()=1`,
        ).bind(job.user_id, job.id),
      ]);
    } catch (error) {
      logDiagnosticError('failed_article_job_cleanup', error);
    }
  }
}
