import type { Env } from '../env';

export function getMcpConnectionSettings(env: Env, userId: string, grantId: string) {
  return env.DB.prepare(
    'SELECT client_name,project_id,scopes,revoked,project_ids FROM mcp_connection_settings WHERE user_id=? AND grant_id=?',
  )
    .bind(userId, grantId)
    .first<{
      client_name: string;
      project_id: string | null;
      scopes: string;
      revoked: number;
      project_ids: string | null;
    }>();
}

// 同意・設定・各ツール要求で同じ条件を使う。null は全件許可、空配列は許可なし。
export async function activeMcpProjects(env: Env, userId: string, ids: string[] | null) {
  const scope = ids === null ? null : JSON.stringify(ids);
  const rows = await env.DB.prepare(
    `SELECT id,name FROM projects WHERE user_id=? AND archived=0
     AND (? IS NULL OR id IN (SELECT value FROM json_each(?))) ORDER BY name,id`,
  )
    .bind(userId, scope, scope)
    .all<{ id: string; name: string }>();
  if (ids === null) return rows.results;
  const byId = new Map(rows.results.map((project) => [project.id, project]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}
