import type { Env } from '../env';

type ConnectionSettings = {
  grant_id: string;
  client_name: string;
  project_id: string | null;
  scopes: string;
  revoked: number;
  project_ids: string | null;
};
type ActiveProject = { id: string; name: string };

function settingsQuery(env: Env, userId: string, grants: string[]) {
  return env.DB.prepare(
    `SELECT grant_id,client_name,project_id,scopes,revoked,project_ids FROM mcp_connection_settings
     WHERE user_id=? AND grant_id IN (SELECT value FROM json_each(?))`,
  ).bind(userId, JSON.stringify(grants));
}

function projectsQuery(env: Env, userId: string) {
  return env.DB.prepare(
    'SELECT id,name FROM projects WHERE user_id=? AND archived=0 ORDER BY name,id',
  ).bind(userId);
}

export function getMcpTokenSettings(env: Env, userId: string, grantId: string) {
  return settingsQuery(env, userId, [grantId]).first<ConnectionSettings>();
}

// 許可先の変更と復元が重なっても、異なる時点の設定とプロジェクトを組み合わせない。
export async function getMcpConnectionSettings(env: Env, userId: string, grants: string[]) {
  const [settings, projects] = await env.DB.batch([
    settingsQuery(env, userId, grants),
    projectsQuery(env, userId),
  ]);
  return {
    byGrant: new Map((settings.results as ConnectionSettings[]).map((row) => [row.grant_id, row])),
    projects: projects.results as ActiveProject[],
  };
}

// 同意・設定・各ツール要求で同じ条件を使う。null は全件許可、空配列は許可なし。
export function selectMcpProjects(projects: ActiveProject[], ids: string[] | null) {
  if (ids === null) return projects;
  const byId = new Map(projects.map((project) => [project.id, project]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

export async function activeMcpProjects(env: Env, userId: string, ids: string[] | null) {
  const rows = await projectsQuery(env, userId).all<ActiveProject>();
  return selectMcpProjects(rows.results, ids);
}
