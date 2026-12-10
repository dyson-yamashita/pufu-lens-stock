import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { publicDocumentRoutes } from '../shared/public-document-routes';
import { stockImageMcpMaxBytes } from '../shared/stock-images';
import { createApp } from './api/app';
import type { AppEnv, Env } from './env';
import { deliverAnnouncements } from './features/announcements/push-delivery';
import { publicPagesApp } from './features/public-projects/public-pages';
import { publicViewsCron, publishPublicViews } from './features/public-projects/public-views';
import {
  logDiagnosticError,
  requestDiagnostics,
  scheduledDiagnostics,
} from './infrastructure/diagnostics';
import { scheduledMaintenance } from './infrastructure/jobs/jobs';
import { createMcpOAuthProvider, mcpAuthorizationApp } from './mcp/oauth';
import { handleMcp } from './mcp/server';
export { ArticleWorkflow, MemoryWorkflow } from './infrastructure/jobs/workflows';

const app = createApp();
const entry = new Hono<AppEnv>();
entry.use('*', requestDiagnostics('worker'));
entry.onError((error, c) => {
  logDiagnosticError('worker_request', error);
  return c.json({ error: '処理に失敗しました。時間をおいて再度お試しください。' }, 500);
});
entry.use(
  '/mcp',
  bodyLimit({
    // 5MB画像のBase64にJSON-RPCとツール引数の余白を加える。各ツールの個別制限は維持。
    maxSize: stockImageMcpMaxBytes,
    onError: (c) => c.json({ error: '送信内容が大きすぎます。' }, 413),
  }),
);
entry.use(
  '/oauth/*',
  bodyLimit({ maxSize: 16384, onError: (c) => c.json({ error: '送信内容が大きすぎます。' }, 413) }),
);
const publicPages = publicPagesApp();
// Keep these aligned with cloudflare.config.ts assets.runWorkerFirst (see shared/public-document-routes.ts).
entry.on(
  ['GET', 'HEAD'],
  [...publicDocumentRoutes, '/p/*', '/robots.txt', '/sitemap.xml', '/sitemaps/*'],
  (c) => publicPages.fetch(c.req.raw, c.env, c.executionCtx),
);
entry.all('*', (c) => {
  // Unknown non-API navigations become hard 404s with the same document secure headers.
  if (
    ['GET', 'HEAD'].includes(c.req.method) &&
    !c.req.path.startsWith('/api/') &&
    c.req.path !== '/mcp' &&
    !c.req.path.startsWith('/oauth/') &&
    !c.req.path.startsWith('/.well-known/')
  ) {
    return publicPages.fetch(c.req.raw, c.env, c.executionCtx);
  }
  if (!c.env.OAUTH_KV) {
    if (c.req.method === 'GET' && c.req.path === '/api/v1/mcp/connections')
      return mcpAuthorizationApp.fetch(c.req.raw, c.env, c.executionCtx);
    if (
      c.req.path === '/mcp' ||
      c.req.path.startsWith('/oauth/') ||
      c.req.path.startsWith('/api/v1/mcp/')
    )
      return c.json({ error: 'MCP連携を利用するには、管理者による設定が必要です。' }, 503);
    return app.fetch(c.req.raw, c.env, c.executionCtx);
  }
  return createMcpOAuthProvider(c.env, { fetch: handleMcp }, app).fetch(
    c.req.raw,
    c.env,
    c.executionCtx as ExecutionContext,
  );
});
export default {
  fetch: entry.fetch,
  scheduled(event: ScheduledController, env: Env, ctx: ExecutionContext) {
    if (event.cron === publicViewsCron) {
      ctx.waitUntil(scheduledDiagnostics(() => publishPublicViews(env.DB, event.scheduledTime)));
      return;
    }
    ctx.waitUntil(scheduledDiagnostics(() => scheduledMaintenance(env, event.scheduledTime)));
    ctx.waitUntil(scheduledDiagnostics(() => deliverAnnouncements(env)));
  },
} satisfies ExportedHandler<Env>;
