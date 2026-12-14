import type { MemoryCoverage, MemoryData } from '../../../shared/domain';
import { defaultLanguage, resolveLanguage, type Language } from '../../../shared/locale';
import { isYouTubeUrl } from '../../../shared/youtube';
import type { Env } from '../../env';
import { summaryForAi, type Source } from '../../infrastructure/ai/ai';
import { hash } from '../../infrastructure/security';

export type MemoryContext = { name: string; description: string; scope: string };
type Approval = { id: string; version: string };
export type MemoryInput = { source: Source; hash: string; approvals?: Approval[] };
export const memoryId = (userId: string, projectId: string | null) =>
  projectId ? `project-${projectId}` : `user-${userId}`;

// 承認に依存した版は、出典の削除・移動・編集後に再び読めるようにしない。
export const mcpApprovalsCurrent = `NOT EXISTS (
  SELECT 1 FROM json_each(v.mcp_approvals) ref
  WHERE NOT EXISTS (SELECT 1 FROM mcp_safe_stocks ok
    WHERE ok.id=json_extract(ref.value,'$.id') AND ok.mcp_version=json_extract(ref.value,'$.version')
      AND ok.user_id=v.user_id AND ok.project_id=v.project_id AND ok.mcp_approved=1)
)`;

// 関心・問いにも出典が混ざるため、同じプロジェクトで取り込んだ記事のうち
// 現在ブロック中のものがあればその版全体を除外する。追跡開始前の版は変更しない。
export const mcpSafeMemory = `NOT EXISTS (
  SELECT 1 FROM memory_sources src JOIN stocks s ON s.article_id=src.article_id
  WHERE src.memory_id=m.id AND s.project_id=m.project_id AND s.user_id=m.user_id
    AND NOT EXISTS (SELECT 1 FROM mcp_safe_stocks ok WHERE ok.id=s.id)
) AND NOT EXISTS (
  SELECT 1 FROM memory_versions v WHERE v.memory_id=m.id AND v.revision=m.revision
    AND NOT (${mcpApprovalsCurrent})
)`;

export async function loadMemoryInputPage(
  env: Env,
  userId: string,
  projectId: string | null,
  page?: number,
): Promise<{ inputs: MemoryInput[]; waitingCount: number; hasMore: boolean }> {
  const rows = await env.DB.prepare(
    `SELECT a.id, a.title, a.summary_json, a.source_type, a.source_url, a.status,
      json_group_array(json_object('projectId',p.id,'name',p.name,'note',s.note,'savedAt',s.created_at,
        'id',s.id,'approvedVersion',CASE WHEN s.mcp_approved=1 THEN s.mcp_version END)) AS memberships
    FROM articles a JOIN mcp_safe_stocks s ON s.article_id=a.id JOIN projects p ON p.id=s.project_id
    WHERE a.user_id=? AND ((? IS NULL AND p.include_in_user_memory=1) OR s.project_id=?)
    GROUP BY a.id ORDER BY a.id ${page === undefined ? '' : 'LIMIT 25 OFFSET ?'}`,
  )
    .bind(userId, projectId, projectId, ...(page === undefined ? [] : [page * 25]))
    .all<{
      id: string;
      title: string;
      summary_json: string | null;
      source_type: string;
      source_url: string;
      status: string;
      memberships: string;
    }>();
  let waitingCount = 0;
  const inputs = await Promise.all(
    rows.results.map(async (row) => {
      const youtube = row.source_type === 'url' && isYouTubeUrl(row.source_url);
      const approvals: Approval[] = [];
      const memberships = (
        JSON.parse(row.memberships) as {
          id: string;
          approvedVersion: string | null;
          projectId: string;
          name: string;
          note: string;
          savedAt: string;
        }[]
      )
        .filter((item) => !youtube || item.note.trim())
        .sort((a, b) => a.projectId.localeCompare(b.projectId))
        .map(({ id, approvedVersion, ...entry }) => {
          if (approvedVersion !== null) approvals.push({ id, version: approvedVersion });
          return entry;
        });
      if (!memberships.length) return null;
      if (!youtube && row.status !== 'ready') {
        waitingCount++;
        return null;
      }
      const note = [...new Set(memberships.map((item) => item.note))].sort().join(',');
      const source: Source = {
        articleId: row.id,
        title: youtube ? 'YouTube' : row.title,
        // 動画情報・旧要約は参照せず、利用者のメモだけを既存の入力形式に載せる。
        summary: youtube
          ? { overview: '利用者が記入したメモ', keyPoints: [note.slice(0, 500)], topics: [] }
          : summaryForAi(JSON.parse(row.summary_json!)),
        note,
        project: [...new Set(memberships.map((item) => item.name))].sort().join(','),
        savedAt: memberships.map((item) => item.savedAt).sort()[0],
      };
      return {
        source,
        approvals,
        hash: await hash(
          JSON.stringify({
            source,
            memberships,
            ...(approvals.length ? { approvals } : {}),
            ...(source.summary.verbatim ? { body: row.summary_json } : {}),
          }),
        ),
      };
    }),
  );
  return {
    inputs: inputs.filter((input) => input !== null),
    waitingCount,
    // 除外後の件数で終端判定すると、後続ページのメモを取りこぼす。
    hasMore: page !== undefined && rows.results.length === 25,
  };
}

export async function loadMemoryInputs(env: Env, userId: string, projectId: string | null) {
  return (await loadMemoryInputPage(env, userId, projectId)).inputs;
}

export async function memoryUpdateState(
  env: Env,
  userId: string,
  projectId: string | null,
  context: MemoryContext,
  inputs: MemoryInput[],
  language: Language = defaultLanguage,
) {
  const id = memoryId(userId, projectId);
  // 別の更新が確定しても旧本文と新しい反映履歴を組み合わせない。
  const [stored, tracked] = await env.DB.batch([
    env.DB.prepare(
      'SELECT data_json,article_count,context_hash,force_full,language FROM memories WHERE id=? AND user_id=?',
    ).bind(id, userId),
    env.DB.prepare('SELECT article_id,source_hash FROM memory_sources WHERE memory_id=?').bind(id),
  ]);
  const memory = stored.results[0] as
    | {
        data_json: string;
        article_count: number;
        context_hash: string;
        force_full: number;
        language: string;
      }
    | undefined;
  // 名前のみのプロフィール変更は、従来どおり背景の意味の変更とみなさない。
  const contextHash = await hash(
    JSON.stringify({
      scope: context.scope,
      description: context.description,
      ...(context.scope === 'project' ? { name: context.name } : {}),
    }),
  );
  const sources = tracked.results as { article_id: string; source_hash: string }[];
  const previous = new Map(sources.map((row) => [row.article_id, row.source_hash]));
  const current = new Map(inputs.map((input) => [input.source.articleId, input.hash]));
  let fullReason: string | null = null;
  if (memory) {
    if (resolveLanguage(memory.language) !== language)
      fullReason = '生成言語が変更されたため、全件更新が必要です。';
    else if (!memory.context_hash || previous.size !== memory.article_count)
      fullReason = '以前のメモリの反映履歴がないため、全件更新が必要です。';
    else if (memory.force_full) fullReason = '全件更新の要求を受け付けています。';
    else if (memory.context_hash !== contextHash)
      fullReason = '自己紹介やプロジェクト情報が変更されたため、全件更新が必要です。';
    else if ([...previous].some(([articleId, sourceHash]) => current.get(articleId) !== sourceHash))
      fullReason = '反映済みの記事が削除・移動・変更されたため、全件更新が必要です。';
  }
  const addedIds = inputs
    .filter((input) => previous.get(input.source.articleId) !== input.hash)
    .map((input) => input.source.articleId);
  return {
    id,
    contextHash,
    fullReason,
    addedIds,
    current: memory && !fullReason ? (JSON.parse(memory.data_json) as MemoryData) : null,
    reflectedCount: fullReason ? 0 : inputs.length - addedIds.length,
  };
}

export async function memoryCoverage(
  env: Env,
  userId: string,
  projectId: string | null,
  context: MemoryContext,
  language: Language = defaultLanguage,
  includePending = true,
): Promise<MemoryCoverage> {
  // HTTPの読み取りは一括取得し、記事数に比例するDB往復を避ける。
  // Workflowからはpageを指定し、永続化するページのサイズを制限する。
  const { inputs, waitingCount } = await loadMemoryInputPage(env, userId, projectId);
  // Web では本文の判定が終わるまで従来どおり処理待ちに数える。入力や MCP には含めない。
  const pending = includePending
    ? await env.DB.prepare(
        `SELECT COUNT(DISTINCT a.id) AS n FROM articles a JOIN stocks s ON s.article_id=a.id
         JOIN projects p ON p.id=s.project_id WHERE a.user_id=? AND a.mcp_status='pending'
          AND a.status IN ('queued','extracting','summarizing') AND s.mcp_status='safe'
          AND ((? IS NULL AND p.include_in_user_memory=1) OR p.id=?)`,
      )
        .bind(userId, projectId, projectId)
        .first<number>('n')
    : 0;
  const state = await memoryUpdateState(env, userId, projectId, context, inputs, language);
  return {
    ready_count: inputs.length,
    reflected_count: state.reflectedCount,
    pending_count: inputs.length - state.reflectedCount,
    waiting_count: waitingCount + (pending ?? 0),
    full_rebuild_reason: state.fullReason,
  };
}

export function memorySourceStatements(
  env: Env,
  id: string,
  revision: number,
  inputs: MemoryInput[],
  contentKey: string,
): D1PreparedStatement[] {
  // memorySaveStatementと同じbatchで実行。古い結果はメモリと履歴の両方を公開しない。
  const current = `EXISTS (SELECT 1 FROM memories m WHERE m.id=? AND m.revision=?
    AND ((m.project_id IS NULL AND m.revision=(SELECT memory_revision FROM users WHERE id=m.user_id))
      OR (m.project_id IS NOT NULL AND m.revision=(SELECT memory_revision FROM projects WHERE id=m.project_id))))
    AND EXISTS (SELECT 1 FROM memory_versions WHERE content_key=?)`;
  return [
    env.DB.prepare(`DELETE FROM memory_sources WHERE memory_id=? AND ${current}`).bind(
      id,
      id,
      revision,
      contentKey,
    ),
    ...inputs.map((input) =>
      env.DB.prepare(
        `INSERT INTO memory_sources(memory_id,article_id,source_hash) SELECT ?,?,? WHERE ${current}`,
      ).bind(id, input.source.articleId, input.hash, id, revision, contentKey),
    ),
  ];
}
