import { Hono, type MiddlewareHandler } from 'hono';
import type { AppEnv } from '../../env';
import { isDemoOrigin } from '../../env';
import { HTTPException } from 'hono/http-exception';
import {
  activate,
  browserLogins,
  checkPageAccount,
  hasSavedAccounts,
} from '../../features/auth/browser-accounts';
import { consumeMcpLogin } from '../../mcp/login';
import {
  assertSameOrigin,
  demoLogin,
  googleCallback,
  googleConfigured,
  googleLogin,
} from '../../features/auth/auth';
import { readPufuImageLink } from '../../features/pufu/images/pufu-image-links';
import { observeOperation } from '../../infrastructure/diagnostics';
import { dispatchJobs } from '../../infrastructure/jobs/jobs';

export function registerPublicEndpointsRoutes(app: Hono<AppEnv>) {
  app.on(['GET', 'HEAD'], '/api/pufu-images/:token', async (c) => {
    const image = await readPufuImageLink(c.env, c.req.param('token'), c.req.method === 'HEAD');
    return new Response(image.body, {
      headers: {
        'Content-Type': 'image/png',
        'Content-Length': String(image.size),
        'Content-Disposition': `${c.req.query('download') === '1' ? 'attachment' : 'inline'}; filename="pufu.png"`,
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
        'Access-Control-Allow-Origin': '*',
      },
    });
  });

  app.get('/api/config', (c) => {
    const origin = new URL(c.req.url).origin;
    const demo = isDemoOrigin(c.env, origin);
    return c.json({
      demo,
      ...(hasSavedAccounts(c) ? { hasSavedAccounts: true } : {}),
      appUrl: demo ? origin : new URL(c.env.APP_URL).origin,
      googleConfigured: googleConfigured(c),
      aiEnabled: Boolean(c.env.AI),
      aiModel: c.env.AI ? c.env.AI_MODEL : null,
    });
  });

  // 現在のセッションが期限切れでも、残りの有効なログインを明示的に選び直せる。
  const browserOnly: MiddlewareHandler<AppEnv> = async (c, next) => {
    assertSameOrigin(c);
    if (c.req.header('Authorization')) throw new HTTPException(403);
    await next();
  };
  app.post('/api/auth/accounts', browserOnly, async (c) => {
    const { current, saved } = await browserLogins(c);
    checkPageAccount(c, current?.id);
    return c.json({ accounts: saved.map(({ id, name }) => ({ id, name })) });
  });
  app.post('/api/auth/switch', browserOnly, async (c) => {
    const data = await c.req.json().catch(() => null);
    if (typeof data?.account_id !== 'string') throw new HTTPException(400);
    const { fromOnboarding } = await activate(c, data.account_id, {
      signOut: data.sign_out === true,
    });
    const pending = await consumeMcpLogin(c);
    return c.json({ ok: true, redirect_to: fromOnboarding ? pending : null });
  });

  app.get('/api/auth/google', googleLogin);

  app.get('/api/auth/google/callback', googleCallback);

  app.post('/api/auth/demo', async (c) => {
    const response = await demoLogin(c);
    c.executionCtx.waitUntil(
      observeOperation('background', 'dispatch_jobs', () => dispatchJobs(c.env)),
    );
    return response;
  });
}
