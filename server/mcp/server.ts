import { createMcpHandler } from 'agents/mcp/server';
import { z } from 'zod';
import type { User } from '../../shared/domain';
import { resolveLanguage, translate } from '../../shared/locale';
import type { Env, Principal } from '../env';
import { allowedProjectIds } from '../features/projects/project-access';
import { getMcpConnectionSettings, selectMcpProjects } from './connection-settings';
import type { McpContext } from './oauth';
import { linkedPrincipals } from './accounts';
import { result } from './results';
import { createToolContext, type McpToolContext, type AccountTools } from './tool-context';
import { id, read } from './tool-schemas';
import { registerCommentsTools } from './tools/comments';
import { registerGuidelineTools } from './tools/guideline';
import { registerMemoryTools } from './tools/memory';
import { registerProjectsTools } from './tools/projects';
import { registerPufuTools } from './tools/pufu';
import { registerQuestionReadTools } from './tools/question-read';
import { registerQuestionWriteTools } from './tools/question-write';
import { registerStocksTools } from './tools/stocks';
function registerDataTools(context: McpToolContext) {
  registerCommentsTools(context);
  registerProjectsTools(context);
  registerMemoryTools(context);
  registerStocksTools(context);
  registerQuestionReadTools(context);
  registerPufuTools(context);
  registerQuestionWriteTools(context);
}

function createServer(
  env: Env,
  ctx: McpContext,
  principal: Principal,
  onRateLimit: (retryAfter: string) => void,
  accounts?: Map<string, Principal>,
) {
  // 操作ごとに専用の principal を閉じ込めた関数を選ぶ。一括要求でも選択状態は共有しない。
  const routes = accounts ? new Map<string, AccountTools>() : undefined;
  const context = createToolContext(env, ctx, principal, onRateLimit, { routes });
  if (accounts && routes) {
    for (const [accountId, target] of accounts) {
      const handlers: AccountTools = new Map();
      registerDataTools(createToolContext(env, ctx, target, onRateLimit, { handlers }));
      routes.set(accountId, handlers);
    }
    context.register(
      'list_accounts',
      {
        title: 'mcp.accountsTitle',
        description: 'mcp.accountsList',
        inputSchema: z.object({}),
        annotations: read,
        _meta: { securitySchemes: [{ type: 'oauth2', scopes: [] }] },
      },
      () =>
        result({
          accounts: Array.from(accounts, ([account_id, { user }]) => ({
            account_id,
            name: user.name,
          })),
        }),
    );
  }
  registerGuidelineTools(context);
  registerDataTools(context);
  context.server.server.setRequestHandler('tools/list', async () => ({
    tools: context.exposedTools,
  }));
  return context.server;
}

// 旧プロトコルの配列には成功済みの書き込みも含まれ得る。HTTP 429は
// 単一のJSON-RPCオブジェクトに限る。画像等を含む本文全体の再パースは避ける。
async function isSingleRequest(request: Request) {
  if (request.method !== 'POST' || !request.body) return false;
  const reader = request.clone().body!.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return false;
      const first = value.find((byte) => byte > 0x20);
      if (first !== undefined) return first === 0x7b; // {
    }
  } finally {
    void reader.cancel();
  }
}

export async function handleMcp(request: Request, env: Env, executionCtx: ExecutionContext) {
  const ctx = executionCtx as McpContext;
  const parsed = z
    .object({
      userId: id,
      accountGroup: z.uuid().optional(),
      projectId: id.nullable(),
      projectIds: z.array(id).nullable().optional(),
    })
    .safeParse(ctx.props);
  if (!parsed.success || !ctx.auth) return new Response('認証が必要です。', { status: 401 });
  const user = await env.DB.prepare(
    'SELECT id,name,bio,onboarding_completed_at,avatar_url,language FROM users WHERE id=?',
  )
    .bind(parsed.data.userId)
    .first<User>();
  if (!user) return new Response('ユーザーが見つかりません。', { status: 401 });
  const t = (message: string) => translate(resolveLanguage(user.language), message);
  if (!user.onboarding_completed_at)
    return new Response(t('Web画面でニックネームの登録と規約への同意を完了してください。'), {
      status: 403,
    });
  // Resolve the grant through the provider; never trust a client-supplied grant ID.
  const token = await env.OAUTH_PROVIDER?.unwrapToken(ctx.auth.token);
  if (!token || token.userId !== user.id)
    return new Response(t('認証が必要です。'), { status: 401 });
  const current = await getMcpConnectionSettings(env, user.id, [token.grantId]);
  const settings = current.byGrant.get(token.grantId);
  if (settings?.revoked) return new Response(t('認証が必要です。'), { status: 401 });
  if (settings) {
    const allowed = JSON.parse(settings.scopes) as string[];
    ctx.auth.scope = ctx.auth.scope.filter((scope) => allowed.includes(scope));
  }
  const principal: Principal = {
    user,
    kind: 'mcp',
    tokenProjectId: null,
    tokenProjectIds: settings
      ? settings.project_ids === null
        ? settings.project_id
          ? [settings.project_id]
          : null
        : (JSON.parse(settings.project_ids) as string[])
      : parsed.data.projectIds === undefined
        ? parsed.data.projectId
          ? [parsed.data.projectId]
          : null
        : parsed.data.projectIds,
  };
  const permitted = allowedProjectIds(principal);
  const projects = selectMcpProjects(current.projects, permitted);
  const group = parsed.data.accountGroup;
  const accounts = group ? await linkedPrincipals(env, user.id, group) : undefined;
  if (group && accounts && (permitted === null || projects.length)) accounts.set(group, principal);
  if (!accounts && permitted !== null && !projects.length)
    return new Response(t('許可されたプロジェクトが見つかりません。'), { status: 403 });
  // 全件許可でも実際にアクセスできるIDを限定する。明示選択と区別して一覧設定を守る。
  principal.mcpAllProjects = permitted === null;
  principal.tokenProjectIds = projects.map((project) => project.id);
  let retryAfter: string | undefined;
  const handler = createMcpHandler(
    () =>
      createServer(
        env,
        ctx,
        principal,
        (seconds) => {
          retryAfter = seconds;
        },
        accounts,
      ),
    {
      corsOptions: false,
      allowedHostnames: [new URL(env.APP_URL).hostname],
      allowedOriginHostnames: [new URL(env.APP_URL).hostname, 'chatgpt.com'],
    },
  );
  const single = await isSingleRequest(request);
  const response = await handler(request, env, ctx);
  if (!single) return response;
  // 旧SDKはツール実行前にSSEの200応答を生成する。接続維持用コメントを
  // 飛ばし、最初のイベントまでヘッダーの確定を待つ。本文はそのまま返す。
  if (response.body && response.headers.get('Content-Type')?.includes('text/event-stream')) {
    const reader = response.clone().body!.getReader();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done || value[0] !== 0x3a) break; // ": keepalive"
      }
    } finally {
      void reader.cancel();
    }
  }
  if (!retryAfter) return response;
  const headers = new Headers(response.headers);
  headers.set('Retry-After', retryAfter);
  return new Response(response.body, { status: 429, headers });
}
