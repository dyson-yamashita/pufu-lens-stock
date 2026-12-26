import type { Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import type { User } from '../../shared/domain';
import type { AppEnv, Env, Principal } from '../env';
import { browserLogins, maxSaved } from '../features/auth/browser-accounts';
import { activeMcpProjects } from './connection-settings';

type Project = { id: string; name: string };
export type ConsentAccounts = {
  userId: string;
  url: string;
  additional: { id: string; projects: string[] }[];
};

export async function consentAccounts(c: Context<AppEnv>) {
  const { saved } = await browserLogins(c);
  const additional = await Promise.all(
    saved
      .filter((a) => a.onboarding_completed_at)
      .map(async (a) => ({
        id: a.id,
        name: a.name,
        projects: await activeMcpProjects(c.env, a.id, null),
      })),
  );
  return { additional, canAdd: saved.length < maxSaved };
}

// 画面表示時と承認時の両方で、本人の有効なセッション・許可候補・所有者を照合する。
export async function selectedAccounts(
  c: Context<AppEnv>,
  consent: ConsentAccounts,
  input: unknown,
) {
  if (input === undefined) return [];
  const result = z
    .array(z.string().min(1).max(200))
    .min(1)
    .max(50 * maxSaved)
    .safeParse(Array.isArray(input) ? input : [input]);
  if (!result.success) throw new HTTPException(400);
  const pending = new Set(result.data);
  const { additional: current } = await consentAccounts(c);
  const selected: { userId: string; projects: string[] }[] = [];
  for (const shown of consent.additional) {
    const account = current.find((account) => account.id === shown.id);
    if (!account) continue;
    const projects = account.projects.filter(
      (p) => shown.projects.includes(p.id) && pending.delete(p.id),
    );
    if (projects.length) selected.push({ userId: shown.id, projects: projects.map((p) => p.id) });
  }
  if (pending.size) throw new HTTPException(403);
  return selected;
}

export async function saveLinks(
  env: Env,
  group: string,
  owner: string,
  client: string,
  scopes: string[],
  accounts: Awaited<ReturnType<typeof selectedAccounts>>,
) {
  await env.DB.batch(
    accounts.map((account) =>
      env.DB.prepare(
        'INSERT INTO mcp_account_links(id,group_id,owner_id,user_id,client_name,project_ids,scopes) VALUES(?,?,?,?,?,?,?)',
      ).bind(
        crypto.randomUUID(),
        group,
        owner,
        account.userId,
        client,
        JSON.stringify(account.projects),
        JSON.stringify(scopes),
      ),
    ),
  );
}

export async function removeLinks(env: Env, owner: string, group: string) {
  await env.DB.prepare('DELETE FROM mcp_account_links WHERE owner_id=? AND group_id=?')
    .bind(owner, group)
    .run();
}

export async function linkedPrincipals(env: Env, owner: string, group: string) {
  const { results } = await env.DB.prepare(
    `SELECT l.id AS account_id,u.id,u.name,u.bio,u.language,u.onboarding_completed_at,u.avatar_url,p.id AS project_id
    FROM mcp_account_links l JOIN users u ON u.id=l.user_id
    JOIN projects p ON p.user_id=u.id AND p.archived=0 AND p.id IN (SELECT value FROM json_each(l.project_ids))
    WHERE l.owner_id=? AND l.group_id=? AND u.onboarding_completed_at IS NOT NULL ORDER BY l.id,p.id`,
  )
    .bind(owner, group)
    .all<User & { account_id: string; project_id: string }>();
  const accounts = new Map<string, Principal>();
  for (const { account_id, project_id, ...user } of results) {
    const principal = accounts.get(account_id);
    if (principal) principal.tokenProjectIds!.push(project_id);
    else
      accounts.set(account_id, {
        user,
        kind: 'mcp',
        tokenProjectId: null,
        tokenProjectIds: [project_id],
        mcpAllProjects: false,
      });
  }
  return accounts;
}

export async function linksForUser(env: Env, userId: string, projects: Project[]) {
  const { results } = await env.DB.prepare(
    'SELECT id,client_name,created_at,project_ids,scopes FROM mcp_account_links WHERE user_id=? ORDER BY created_at DESC',
  )
    .bind(userId)
    .all<{
      id: string;
      client_name: string;
      created_at: string;
      project_ids: string;
      scopes: string;
    }>();
  return results.map(({ project_ids, scopes, ...link }) => {
    const ids = new Set<string>(JSON.parse(project_ids));
    return {
      ...link,
      projects: projects.filter((p) => ids.has(p.id)),
      scopes: JSON.parse(scopes) as string[],
    };
  });
}
