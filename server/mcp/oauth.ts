import type { GrantSummary, OAuthResourceContext } from '@cloudflare/workers-oauth-provider';
import OAuthProvider, {
  AuthorizationError,
  CimdFetchError,
  OAuthError,
} from '@cloudflare/workers-oauth-provider';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { getCookie } from 'hono/cookie';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import { resolveLanguage, translate } from '../../shared/locale';
import { mcpConnectionNoteLimit, mcpScopes, type McpConnection } from '../../shared/mcp';
import type { AppEnv, Env } from '../env';
import { cleanupIfAccountDeleted } from '../features/auth/account';
import { activate } from '../features/auth/browser-accounts';
import { consentAccounts, removeLinks, linksForUser, type ConsentAccounts } from './accounts';
import { addGoogleAccount, googleConfigured, authenticate } from '../features/auth/auth';
import { hash } from '../infrastructure/security';
import {
  activeMcpProjects,
  getMcpConnectionSettings,
  getMcpTokenSettings,
  selectMcpProjects,
} from './connection-settings';
import {
  connectionNote,
  createConsentNote,
  deleteNote,
  listNotes,
  noteId,
  saveNote,
} from './connection-notes';
import { mcpConsentStyle } from './consent-style';
import { rememberMcpLogin } from './login';

export type McpGrantProps = {
  userId: string;
  accountGroup?: string;
  projectId: string | null;
  projectIds?: string[] | null;
};
export type McpContext = OAuthResourceContext<McpGrantProps>;
const refreshLifetimeSeconds = 30 * 86400;
const escape = (value: string) => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

function grantProjectIds(grant: GrantSummary): string[] | null {
  return (
    grant.metadata?.project_ids ?? (grant.metadata?.project_id ? [grant.metadata.project_id] : null)
  );
}

function authorizationApp() {
  const app = new Hono<AppEnv>();
  app.use('*', bodyLimit({ maxSize: 16384 }), async (c, next) => {
    c.header('Cache-Control', 'no-store');
    c.header('X-Frame-Options', 'DENY');
    await next();
    // Apply after the provider's consent headers so its frame policy cannot replace ours.
    // Omit form-action: browsers also check OAuth's redirects to external client callbacks.
    c.header(
      'Content-Security-Policy',
      "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
    );
  });
  app.get('/oauth/authorize', async (c) => {
    const oauth = c.env.OAUTH_PROVIDER!;
    const authRequest = await oauth.parseAuthRequest(c.req.raw);
    let principal;
    try {
      principal = await authenticate(c);
    } catch (error) {
      if (!(error instanceof HTTPException) || error.status !== 401) throw error;
      await rememberMcpLogin(c);
      return c.redirect('/api/auth/google');
    }
    if (principal.kind !== 'session') throw new HTTPException(403);
    c.set('principal', principal);
    if (!principal.user.onboarding_completed_at) {
      await rememberMcpLogin(c);
      return c.redirect('/');
    }
    const language = resolveLanguage(principal.user.language);
    const t = (message: string, values?: Record<string, string | number>) =>
      translate(language, message, values);
    const details = await oauth.describeConsent(authRequest);
    const consent = await oauth.beginConsent(authRequest);
    const { additional, canAdd } = await consentAccounts(c);
    const showAdd = googleConfigured(c) && canAdd;
    const snapshot: ConsentAccounts = {
      userId: principal.user.id,
      url: c.req.url,
      additional: additional.map(({ id }) => ({ id })),
    };
    await c.env.OAUTH_KV!.put(
      `mcp-consent-user:${await hash(consent.handle)}`,
      JSON.stringify(snapshot),
      {
        expirationTtl: 600,
      },
    );
    const projects = await activeMcpProjects(c.env, principal.user.id, null);
    const scopes = Object.entries(mcpScopes)
      .map(
        ([scope, label]) =>
          `<label class="permission"><input type="checkbox" name="scope" value="${scope}"${details.scope.includes(scope) ? ' checked' : ''}><span>${escape(t(label))}</span></label>`,
      )
      .join('');
    const projectOptions = projects
      .map(
        (project) =>
          `<label class="permission"><input type="checkbox" name="project_id" value="${escape(project.id)}"><span>${escape(project.name)}</span></label>`,
      )
      .join('');
    for (const [name, value] of consent.headers) c.header(name, value);
    const preference = getCookie(c, 'pufu_lens_theme');
    const themeAttribute =
      preference === 'light' || preference === 'dark' ? ` data-theme="${preference}"` : '';
    return c.html(
      `<!doctype html>
<html lang="${language}"${themeAttribute}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escape(t('MCP連携の許可'))} | Pufu Lens</title>
  <style>${mcpConsentStyle}</style>
</head>
<body>
  <header class="page-header">
    <span class="brand-lockup">
      <img class="brand-mark" src="/pufu-lens-logo.jpg" alt="" width="38" height="38">
      <img class="brand-logo brand-logo-light" src="/pufu-lens-wordmark.svg" alt="Pufu Lens" width="1200" height="340">
      <img class="brand-logo brand-logo-dark" src="/pufu-lens-wordmark-dark.svg" alt="Pufu Lens" width="1200" height="340">
    </span>
    <p class="page-label">${escape(t('MCP連携'))}</p>
  </header>
  <main>
    <h1>${escape(t('mcp.consentTitle', { client: details.clientName }))}</h1>
    <p class="identity">${escape(t('mcp.consentIdentity', { name: principal.user.name }))}</p>
    ${
      additional.length || showAdd
        ? `<details class="account-menu">
      <summary>${escape(t('mcp.switchHelp'))}</summary>
      <form class="account-options" method="post" action="/oauth/authorize">
        <input type="hidden" name="handle" value="${escape(consent.handle)}">
        ${additional.map((a) => `<button class="button secondary" name="decision" value="switch:${escape(a.id)}">${escape(t('mcp.switchAccount', { name: a.name + ' · ' + a.id.slice(0, 8) }))}</button>`).join('')}
        ${showAdd ? `<button class="button secondary" name="decision" value="add">${escape(t('mcp.addAccount'))}</button>` : ''}
        <small>${escape(t('mcp.switchHint'))}</small>
      </form>
    </details>`
        : ''
    }
    <div class="connection-details">
      <p>${details.clientDomain ? escape(t('mcp.clientDomain', { domain: details.clientDomain })) : escape(t('クライアント名は接続元が登録した名称です。'))}</p>
      <p>${escape(t('mcp.redirectHost'))}: <strong>${escape(details.redirectHost)}</strong></p>
      ${details.redirectIsLoopback ? `<p>${escape(t('このコンピューター上のアプリへ接続します。自分で開始した接続であることを確認してください。'))}</p>` : ''}
    </div>
    <form method="post" action="/oauth/authorize">
      <input type="hidden" name="handle" value="${escape(consent.handle)}">
      <fieldset class="project-access">
        <legend>${escape(t('アクセスを許可するプロジェクト'))}</legend>
        <label class="permission"><input type="radio" name="project_access" value="all" checked><span>${escape(t('すべてのプロジェクト'))}</span></label>
        <label class="permission"><input type="radio" name="project_access" value="selected"><span>${escape(t('選択したプロジェクト'))}</span></label>
        <div class="project-options">
          <strong>${escape(t('mcp.projectsFor', { name: principal.user.name }))}</strong>
          ${projectOptions || `<small>${escape(t('mcp.noProjects'))}</small>`}
        </div>
        <small>${escape(t('プロジェクトを複数選択できます。すべてを選ぶと、今後作成するプロジェクトにもアクセスできます。'))}</small>
      </fieldset>
      <fieldset>
        <legend>${escape(t('許可する操作'))}</legend>
        <small class="scope-hint">${escape(t('mcp.requestedScopes'))}</small>
        ${scopes}
      </fieldset>
      <div class="connection-note">
        <label for="connection-note">${escape(t('mcp.note'))}</label>
        <textarea id="connection-note" name="note" maxlength="${mcpConnectionNoteLimit}" rows="3" autocomplete="off" placeholder="${escape(t('mcp.noteExample'))}" aria-describedby="note-hint"></textarea>
        <small id="note-hint">${escape(t('mcp.noteHint', { limit: mcpConnectionNoteLimit }))}</small>
      </div>
      <p class="selection-required">${escape(t('アクセスを許可するプロジェクトを選択してください。'))}</p>
      <div class="actions">
        <button class="button primary selection-required" type="button" disabled>${escape(t('連携を許可'))}</button>
        <button class="button primary approve" name="decision" value="approve">${escape(t('連携を許可'))}</button>
        <button class="button secondary" name="decision" value="deny">${escape(t('許可しない'))}</button>
      </div>
    </form>
  </main>
</body>
</html>`,
    );
  });
  app.post('/oauth/authorize', async (c) => {
    const principal = await authenticate(c);
    if (principal.kind !== 'session') throw new HTTPException(403);
    c.set('principal', principal);
    if (!principal.user.onboarding_completed_at) throw new HTTPException(403);
    const form = await c.req.parseBody({ all: true });
    const handle = typeof form.handle === 'string' ? form.handle : '';
    const key = `mcp-consent-user:${await hash(handle)}`;
    const snapshot = await c.env.OAUTH_KV!.get<ConsentAccounts>(key, 'json');
    if (snapshot?.userId !== principal.user.id)
      throw new HTTPException(403, {
        message: '認可画面を開いたアカウントで、接続をやり直してください。',
      });
    const oauth = c.env.OAUTH_PROVIDER!;
    if (
      typeof form.decision === 'string' &&
      (form.decision === 'add' || form.decision.startsWith('switch:'))
    ) {
      const url = new URL(snapshot.url);
      if (url.origin !== new URL(c.env.APP_URL).origin || url.pathname !== '/oauth/authorize')
        throw new HTTPException(403);
      await c.env.OAUTH_KV!.delete(key);
      if (form.decision === 'add') {
        const start = await addGoogleAccount(c);
        await rememberMcpLogin(c, url.href);
        return c.redirect(start, 303);
      }
      const account = form.decision.slice('switch:'.length);
      if (!snapshot.additional.some((a) => a.id === account)) throw new HTTPException(403);
      await activate(c, account);
      return c.redirect(url.pathname + url.search, 303);
    }
    if (form.decision !== 'approve') {
      const denied = await oauth.denyConsent(c.req.raw, handle);
      await c.env.OAUTH_KV!.delete(key);
      return new Response(null, { status: 302, headers: denied.headers });
    }
    // 旧画面からの追加許可も受け付けない。新しい認可は表示中の本人に限る。
    if (form.additional_project !== undefined) throw new HTTPException(403);
    if (
      form.project_access !== undefined &&
      !['all', 'selected'].includes(String(form.project_access))
    )
      throw new HTTPException(400, { message: '連携の設定を確認してください。' });
    const values = (Array.isArray(form.project_id) ? form.project_id : [form.project_id]).filter(
      (value) => value !== undefined && value !== '',
    );
    const selection =
      form.project_access === 'all' || (form.project_access === undefined && !values.length)
        ? null
        : values;
    const parsedProjects = z
      .array(z.string().min(1).max(200))
      .min(1)
      .max(100)
      .nullable()
      .safeParse(selection);
    if (!parsedProjects.success)
      throw new HTTPException(400, {
        message: 'アクセスを許可するプロジェクトを選択してください。',
      });
    const projectIds = parsedProjects.data === null ? null : [...new Set(parsedProjects.data)];
    const projects =
      projectIds === null ? [] : await activeMcpProjects(c.env, principal.user.id, projectIds);
    if (projectIds !== null && projects.length !== projectIds.length)
      throw new HTTPException(404, { message: 'プロジェクトが見つかりません。' });
    const projectId = projectIds?.length === 1 ? projectIds[0] : null;
    const scope = (Array.isArray(form.scope) ? form.scope : [form.scope]).filter(
      (value): value is string => typeof value === 'string',
    );
    const note = connectionNote.optional().safeParse(form.note);
    if (!note.success) throw new HTTPException(400, { message: '連携の設定を確認してください。' });
    const approved = await oauth.approveConsent(c.req.raw, handle, { scope });
    await c.env.OAUTH_KV!.delete(key);
    const details = await oauth.describeConsent(approved.request);
    const consentNoteId = note.data
      ? await createConsentNote(c.env, principal.user.id, note.data)
      : undefined;
    const { redirectTo } = await oauth
      .completeAuthorization({
        request: approved.request,
        userId: principal.user.id,
        scope: approved.request.scope,
        metadata: {
          ...(consentNoteId ? { note_id: consentNoteId } : {}),
          client_name: details.clientName,
          project_id: projectId,
          project_name: projectId
            ? (projects.find((project) => project.id === projectId)?.name ?? null)
            : null,
          project_ids: projectIds,
        },
        props: {
          userId: principal.user.id,
          projectId,
          projectIds,
        } satisfies McpGrantProps,
      })
      .catch(async (error: unknown) => {
        if (consentNoteId) await deleteNote(c.env, principal.user.id, consentNoteId).run();
        throw error;
      });
    if (await cleanupIfAccountDeleted(c.env, principal.user.id))
      throw new HTTPException(401, { message: '退会済みのアカウントでは連携できません。' });
    approved.headers.set('Location', redirectTo);
    return new Response(null, { status: 302, headers: approved.headers });
  });
  app.use('/api/v1/mcp/*', async (c, next) => {
    const principal = await authenticate(c);
    if (principal.kind !== 'session') throw new HTTPException(403);
    if (!principal.user.onboarding_completed_at) throw new HTTPException(403);
    c.set('principal', principal);
    await next();
  });
  const grants = async (c: import('hono').Context<AppEnv>) => {
    const result: GrantSummary[] = [];
    let cursor: string | undefined;
    do {
      const page = await c.env.OAUTH_PROVIDER!.listUserGrants(c.get('principal').user.id, {
        cursor,
        limit: 100,
      });
      result.push(...page.items);
      cursor = page.cursor;
    } while (cursor);
    return result;
  };
  const managementSettings = async (env: Env, userId: string, items: GrantSummary[]) => {
    const [settings, notes] = await Promise.all([
      getMcpConnectionSettings(
        env,
        userId,
        items.map((grant) => grant.id),
      ),
      listNotes(env, userId, items),
    ]);
    return { ...settings, notes };
  };
  const connection = (
    c: import('hono').Context<AppEnv>,
    grant: GrantSummary,
    current: Awaited<ReturnType<typeof managementSettings>>,
  ): McpConnection => {
    const settings = current.byGrant.get(grant.id);
    const projectIds: string[] | null = settings
      ? settings.project_ids === null
        ? settings.project_id
          ? [settings.project_id]
          : null
        : (JSON.parse(settings.project_ids) as string[])
      : grantProjectIds(grant);
    const projects = projectIds === null ? [] : selectMcpProjects(current.projects, projectIds);
    const projectId = projects.length === 1 ? projects[0].id : null;
    return {
      id: grant.id,
      note: current.notes.get(noteId(grant)) ?? '',
      ...(grant.metadata?.accountGroup ? { multi_account: true } : {}),
      client_name:
        settings?.client_name ??
        grant.metadata?.client_name ??
        translate(resolveLanguage(c.get('principal').user.language), 'MCPクライアント'),
      project_id: projectId,
      project_name: projectId ? projects[0].name : null,
      project_ids: projectIds === null ? null : projects.map((project) => project.id),
      projects,
      scopes: settings
        ? grant.scope.filter((scope) => (JSON.parse(settings.scopes) as string[]).includes(scope))
        : grant.scope,
      authorized_scopes: grant.scope,
      created_at: new Date(grant.createdAt * 1000).toISOString(),
      expires_at: grant.expiresAt ? new Date(grant.expiresAt * 1000).toISOString() : null,
    };
  };
  app.get('/api/v1/mcp/connections', async (c) => {
    const enabled = !!c.env.OAUTH_PROVIDER;
    const url = `${c.env.APP_URL}/mcp`;
    if (!enabled) return c.json({ enabled, url, connections: [] });
    const items = await grants(c);
    const current = await managementSettings(c.env, c.get('principal').user.id, items);
    return c.json({
      enabled,
      url,
      linked: await linksForUser(c.env, c.get('principal').user.id, current.projects),
      connections: items.map((grant) => connection(c, grant, current)),
      projects: c.req.query('include_projects') === 'true' ? current.projects : undefined,
    });
  });
  app.patch('/api/v1/mcp/connections/:id', async (c) => {
    const grant = (await grants(c)).find((grant) => grant.id === c.req.param('id'));
    if (!grant) throw new HTTPException(404);
    const parsed = z
      .object({
        client_name: z.string().trim().min(1).max(100),
        note: connectionNote.optional(),
        keep_projects: z.literal(true).optional(),
        project_id: z.string().min(1).max(200).nullable().optional(),
        project_ids: z.array(z.string().min(1).max(200)).min(1).max(100).nullable().optional(),
        scopes: z
          .array(
            z.enum(
              Object.keys(mcpScopes) as [keyof typeof mcpScopes, ...(keyof typeof mcpScopes)[]],
            ),
          )
          .max(Object.keys(mcpScopes).length),
      })
      .strict()
      .refine(
        (value) =>
          [value.project_id, value.project_ids, value.keep_projects].filter(
            (field) => field !== undefined,
          ).length === 1,
      )
      .or(z.object({ note: connectionNote }).strict())
      .safeParse(await c.req.json().catch(() => null));
    if (!parsed.success)
      throw new HTTPException(400, { message: '連携の設定を確認してください。' });
    const data = parsed.data;
    const userId = c.get('principal').user.id;
    const changes: D1PreparedStatement[] = [];
    if ('client_name' in data) {
      if (data.scopes.some((scope) => !grant.scope.includes(scope)))
        throw new HTTPException(400, {
          message: '権限を追加するには、接続先から連携をやり直してください。',
        });
      // 名前・権限だけの編集では、アーカイブ中の選択も含めて保持する。
      // 初回保存は元の認可を継承し、既存設定は同じUPSERTで対象列の上書きを避ける。
      const projectIds = data.keep_projects
        ? grantProjectIds(grant)
        : data.project_ids !== undefined
          ? data.project_ids === null
            ? null
            : [...new Set(data.project_ids)]
          : data.project_id
            ? [data.project_id]
            : null;
      if (!data.keep_projects && projectIds !== null) {
        const projects = await activeMcpProjects(c.env, userId, projectIds);
        if (projects.length !== projectIds.length)
          throw new HTTPException(404, { message: 'プロジェクトが見つかりません。' });
      }
      changes.push(
        c.env.DB.prepare(
          `INSERT INTO mcp_connection_settings (user_id,grant_id,client_name,project_id,scopes,project_ids) VALUES (?,?,?,?,?,?)
      ON CONFLICT(user_id,grant_id) DO UPDATE SET client_name=excluded.client_name,scopes=excluded.scopes
      ${data.keep_projects ? '' : ', project_id=excluded.project_id, project_ids=excluded.project_ids'}
      WHERE mcp_connection_settings.revoked=0`,
        ).bind(
          userId,
          grant.id,
          data.client_name,
          projectIds?.length === 1 ? projectIds[0] : null,
          JSON.stringify([...new Set(data.scopes)]),
          projectIds === null ? null : JSON.stringify(projectIds),
        ),
      );
    }
    if (data.note !== undefined) changes.push(saveNote(c.env, userId, grant, data.note));
    const [saved] = await c.env.DB.batch(changes);
    if (!saved.meta.changes) throw new HTTPException(404);
    const current = await managementSettings(c.env, userId, [grant]);
    return c.json({ connection: connection(c, grant, current) });
  });
  app.delete('/api/v1/mcp/linked/:id', async (c) => {
    const removed = await c.env.DB.prepare('DELETE FROM mcp_account_links WHERE user_id=? AND id=?')
      .bind(c.get('principal').user.id, c.req.param('id'))
      .run();
    if (!removed.meta.changes) throw new HTTPException(404);
    return c.json({ ok: true });
  });
  app.delete('/api/v1/mcp/connections/:id', async (c) => {
    const id = c.req.param('id');
    const grant = (await grants(c)).find((g) => g.id === id);
    if (!grant) throw new HTTPException(404);
    // Retain a tombstone: a request authenticated before KV revocation must
    // never fall back to the original, possibly broader grant permissions.
    const userId = c.get('principal').user.id;
    await c.env.DB.batch([
      c.env.DB.prepare(
        `INSERT INTO mcp_connection_settings (user_id,grant_id,client_name,project_id,scopes,revoked)
      VALUES (?,?,'',NULL,'[]',1) ON CONFLICT(user_id,grant_id) DO UPDATE SET revoked=1,scopes='[]'`,
      ).bind(userId, id),
      deleteNote(c.env, userId, noteId(grant)),
    ]);
    if (grant.metadata?.accountGroup) await removeLinks(c.env, userId, grant.metadata.accountGroup);
    await c.env.OAUTH_PROVIDER!.revokeGrant(id, userId);
    return c.json({ ok: true });
  });
  app.onError((error, c) => {
    const language = resolveLanguage(c.get('principal')?.user.language);
    const t = (message: string) => translate(language, message);
    if (error instanceof AuthorizationError && error.redirectTo)
      return c.redirect(error.redirectTo);
    if (error instanceof AuthorizationError || error instanceof CimdFetchError)
      return c.json(
        { error: t('認可要求が無効か期限切れです。接続先からやり直してください。') },
        400,
      );
    if (error instanceof HTTPException) return c.json({ error: t(error.message) }, error.status);
    console.error('mcp_authorization_failed');
    return c.json({ error: t('連携の認可処理に失敗しました。') }, 500);
  });
  return app;
}
export const mcpAuthorizationApp = authorizationApp();

export function createMcpOAuthProvider(
  env: Env,
  apiHandler: {
    fetch(request: Request, env: Env, ctx: ExecutionContext): Response | Promise<Response>;
  },
  fallback: typeof mcpAuthorizationApp,
) {
  return {
    async fetch(request: Request, bindings: Env, ctx: ExecutionContext): Promise<Response> {
      if (request.method === 'POST' && new URL(request.url).pathname === '/oauth/register') {
        let status: 429 | 503 | undefined;
        try {
          if (!bindings.OAUTH_REGISTRATION_RATE_LIMITER) throw new Error('missing_limiter');
          // Cloudflareが設定する接続元だけを使い、転送ヘッダーの自己申告は信用しない。
          // ローカルなどIPがない要求も共通の枠で制限し、IP未指定での回避を防ぐ。
          const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
          const { success } = await bindings.OAUTH_REGISTRATION_RATE_LIMITER.limit({
            key: await hash(`mcp-register:${ip}`),
          });
          if (!success) status = 429;
        } catch {
          status = 503;
        }
        if (status) {
          const origin = request.headers.get('Origin');
          return Response.json(
            {
              error: 'temporarily_unavailable',
              error_description:
                status === 429
                  ? '登録要求が多すぎます。1分ほど待ってから接続をやり直してください。'
                  : '事前登録を一時的に利用できません。時間をおいて接続をやり直してください。',
            },
            {
              status,
              headers: {
                'Cache-Control': 'no-store',
                'Retry-After': '60',
                // SDKによる通常の登録応答と同じCORS設定を、早期拒否にも付ける。
                ...(origin
                  ? {
                      'Access-Control-Allow-Origin': origin,
                      'Access-Control-Allow-Methods': '*',
                      'Access-Control-Allow-Headers': 'Authorization, *',
                      'Access-Control-Max-Age': '86400',
                      'Access-Control-Expose-Headers': 'WWW-Authenticate, Retry-After',
                      Vary: 'Origin',
                    }
                  : {}),
              },
            },
          );
        }
      }
      let exchangeUserId: string | undefined;
      const provider = new OAuthProvider<Env>({
        onError: () => {
          console.warn('oauth_request_failed');
        },
        apiRoute: '/mcp',
        apiHandler,
        authorizeEndpoint: '/oauth/authorize',
        tokenEndpoint: '/oauth/token',
        clientRegistrationEndpoint: '/oauth/register',
        clientRegistrationTTL: 90 * 86400,
        clientIdMetadataDocumentEnabled: true,
        // Preserve the pre-1.3 policy when the client metadata host is unavailable.
        clientIdMetadataDocumentFallback: false,
        scopesSupported: Object.keys(mcpScopes),
        requiredScopes: Object.keys(mcpScopes),
        accessTokenTTL: 3600,
        // The provider uses the initial TTL at code exchange and the idle TTL on rotation.
        refreshTokenTTL: refreshLifetimeSeconds,
        refreshTokenIdleTTL: refreshLifetimeSeconds,
        tokenExchangeCallback: async ({ scope, userId, grantId, grantType }) => {
          exchangeUserId = userId;
          const settings = await getMcpTokenSettings(bindings, userId, grantId);
          if (settings?.revoked)
            throw new OAuthError('invalid_grant', { description: 'Connection revoked.' });
          const allowed = settings ? (JSON.parse(settings.scopes) as string[]) : scope;
          if (scope.includes('offline_access') && allowed.includes('offline_access')) return;
          if (grantType === 'refresh_token')
            throw new OAuthError('invalid_scope', {
              description: 'Offline access has been disabled.',
            });
          return { refreshTokenTTL: 0 };
        },
        resourceMetadata: { resource: `${env.APP_URL}/mcp`, authorization_servers: [env.APP_URL] },
        defaultHandler: {
          fetch(request, bindings, ctx) {
            const path = new URL(request.url).pathname;
            return path.startsWith('/oauth/') || path.startsWith('/api/v1/mcp/')
              ? mcpAuthorizationApp.fetch(request, bindings, ctx)
              : fallback.fetch(request, bindings, ctx);
          },
        },
      });
      let deleted = false;
      let response: Response;
      try {
        response = await provider.fetch(request, bindings, ctx);
      } finally {
        if (exchangeUserId) deleted = await cleanupIfAccountDeleted(bindings, exchangeUserId);
      }
      if (deleted)
        return Response.json(
          { error: 'invalid_grant', error_description: '退会済みのアカウントでは連携できません。' },
          { status: 400, headers: { 'Cache-Control': 'no-store' } },
        );
      return response;
    },
  };
}
