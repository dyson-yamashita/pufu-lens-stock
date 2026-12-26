import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { HTTPException } from 'hono/http-exception';
import * as oidc from 'openid-client';
import type { AppEnv, Principal } from '../../env';
import { isDemoOrigin } from '../../env';
import { dirtyMemoryStatements, now } from '../../infrastructure/db';
import { hash } from '../../infrastructure/security';
import { consumeMcpLogin } from '../../mcp/login';
import { cleanupDeletedAccounts } from './account';
import { seedDemo } from './demo';
import {
  activate,
  browserLogins,
  checkPageAccount,
  cookieName,
  cookieOptions,
  maxSaved,
  signOutBrowser,
} from './browser-accounts';

const oauthCookie = (c: Context<AppEnv>) =>
  new URL(c.env.APP_URL).protocol === 'https:' ? '__Host-stock_oauth' : 'stock_oauth';
export const googleConfigured = (c: Context<AppEnv>) =>
  Boolean(c.env.GOOGLE_CLIENT_ID && c.env.GOOGLE_CLIENT_SECRET);
async function google(c: Context<AppEnv>): Promise<oidc.Configuration> {
  if (!googleConfigured(c))
    throw new HTTPException(503, {
      message: 'Google認証の設定が必要です。READMEの設定手順を確認してください。',
    });
  return oidc.discovery(
    new URL('https://accounts.google.com'),
    c.env.GOOGLE_CLIENT_ID!,
    c.env.GOOGLE_CLIENT_SECRET!,
    undefined,
    { execute: [oidc.enableNonRepudiationChecks] },
  );
}
export async function googleLogin(c: Context<AppEnv>) {
  return c.redirect(await googleUrl(c));
}
export async function addGoogleAccount(c: Context<AppEnv>) {
  const principal = c.get('principal');
  if (principal.kind !== 'session' || !principal.sessionHash) throw new HTTPException(403);
  if ((await browserLogins(c)).saved.length >= maxSaved)
    throw new HTTPException(409, { message: 'ログインできるのは5件までです。' });
  return googleUrl(c, principal.sessionHash);
}
async function googleUrl(c: Context<AppEnv>, previous?: string) {
  const state = oidc.randomState();
  const verifier = oidc.randomPKCECodeVerifier();
  const nonce = oidc.randomNonce();
  const url = oidc.buildAuthorizationUrl(await google(c), {
    redirect_uri: `${c.env.APP_URL}/api/auth/google/callback`,
    scope: 'openid',
    ...(previous ? { prompt: 'select_account' } : {}),
    state,
    nonce,
    code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
    code_challenge_method: 'S256',
  });
  await c.env.DB.prepare(
    'INSERT INTO oauth_states (state_hash, code_verifier, nonce, expires_at) VALUES (?, ?, ?, ?)',
  )
    .bind(await hash(state), verifier, nonce, new Date(Date.now() + 600000).toISOString())
    .run();
  setCookie(c, oauthCookie(c), previous ? state + '.' + previous : state, {
    ...cookieOptions(c),
    maxAge: 600,
  });
  return url.href;
}
export async function googleCallback(c: Context<AppEnv>) {
  const state = c.req.query('state');
  const code = c.req.query('code');
  const [savedCookie, previousHash] = (getCookie(c, oauthCookie(c)) ?? '').split('.');
  deleteCookie(c, oauthCookie(c), cookieOptions(c));
  if (!state || !code || state !== savedCookie) return c.redirect('/?login_error=1');
  const saved = await c.env.DB.prepare(
    'DELETE FROM oauth_states WHERE state_hash = ? AND expires_at > ? RETURNING code_verifier, nonce',
  )
    .bind(await hash(state), now())
    .first<{ code_verifier: string; nonce: string }>();
  if (!saved) return c.redirect('/?login_error=1');
  try {
    const tokens = await oidc.authorizationCodeGrant(await google(c), new URL(c.req.url), {
      pkceCodeVerifier: saved.code_verifier,
      expectedState: state,
      expectedNonce: saved.nonce,
    });
    const payload = tokens.claims();
    if (!payload) throw new Error('missing_identity');
    if (payload.nonce !== saved.nonce || typeof payload.sub !== 'string' || !payload.sub)
      throw new Error('invalid_identity');
    // 別タブで切り替わっていたら未登録の利用者を作る前に中断する。activate でも再照合する。
    if (previousHash && (await browserLogins(c)).current?.token_hash !== previousHash)
      return c.redirect('/?login_error=1');
    const proposedId = crypto.randomUUID();
    await c.env.DB.prepare(
      "INSERT INTO users (id, google_sub, name) VALUES (?, ?, '') ON CONFLICT(google_sub) DO NOTHING",
    )
      .bind(proposedId, payload.sub)
      .run();
    const user = await c.env.DB.prepare(
      'SELECT id,onboarding_completed_at FROM users WHERE google_sub = ?',
    )
      .bind(payload.sub)
      .first<{ id: string; onboarding_completed_at: string | null }>();
    await activate(c, user!.id, { login: true, previousHash });
    return c.redirect(user!.onboarding_completed_at ? ((await consumeMcpLogin(c)) ?? '/') : '/');
  } catch {
    return c.redirect('/?login_error=1');
  }
}
export function assertSameOrigin(c: Context<AppEnv>) {
  const requestOrigin = new URL(c.req.url).origin;
  const expectedOrigin = isDemoOrigin(c.env, requestOrigin)
    ? requestOrigin
    : new URL(c.env.APP_URL).origin;
  if (c.req.header('Origin') !== expectedOrigin)
    throw new HTTPException(403, { message: 'この操作はアプリの画面から実行してください。' });
}
export async function demoLogin(c: Context<AppEnv>) {
  if (!isDemoOrigin(c.env, new URL(c.req.url).origin)) throw new HTTPException(404);
  assertSameOrigin(c);
  // ローカルでCronを実行していない場合も、前回の退会の後処理を進める。
  await cleanupDeletedAccounts(c.env);
  const demo = await seedDemo(c.env);
  if (demo.created)
    await c.env.DB.batch(dirtyMemoryStatements(c.env, demo.userId, demo.projectIds));
  await activate(c, demo.userId, { login: true });
  return c.json({ ok: true });
}
export async function authenticate(c: Context<AppEnv>): Promise<Principal> {
  const authorization = c.req.header('Authorization');
  if (authorization) {
    const match = /^Bearer ([A-Za-z0-9_-]{20,160})$/i.exec(authorization);
    if (!match) throw new HTTPException(401, { message: 'Bearerトークンを確認してください。' });
    const token = await c.env.DB.prepare(
      'SELECT t.id AS token_id, t.project_id, u.id, u.name, u.bio, u.language, u.onboarding_completed_at, u.avatar_url FROM api_tokens t JOIN users u ON u.id = t.user_id WHERE t.token_hash = ? AND t.revoked_at IS NULL AND (t.expires_at IS NULL OR t.expires_at > ?)',
    )
      .bind(await hash(match[1]), now())
      .first<{
        token_id: string;
        project_id: string | null;
        id: string;
        name: string;
        bio: string;
        language: Principal['user']['language'];
        onboarding_completed_at: string | null;
        avatar_url: string | null;
      }>();
    if (!token)
      throw new HTTPException(401, { message: 'トークンが無効、失効済み、または期限切れです。' });
    c.executionCtx.waitUntil(
      c.env.DB.prepare('UPDATE api_tokens SET last_used_at = ? WHERE id = ?')
        .bind(now(), token.token_id)
        .run(),
    );
    return {
      user: {
        id: token.id,
        name: token.name,
        bio: token.bio,
        language: token.language,
        onboarding_completed_at: token.onboarding_completed_at,
        avatar_url: token.avatar_url,
      },
      kind: 'token',
      tokenProjectId: token.project_id,
    };
  }
  const cookie = getCookie(c, cookieName(c));
  const user = cookie
    ? await c.env.DB.prepare(
        'SELECT u.id, u.name, u.bio, u.language, u.onboarding_completed_at, u.avatar_url FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?',
      )
        .bind(await hash(cookie), now())
        .first<Principal['user']>()
    : null;
  if (!user) throw new HTTPException(401, { message: 'ログインが必要です。' });
  checkPageAccount(c, user.id);
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) assertSameOrigin(c);
  return { user, kind: 'session', tokenProjectId: null, sessionHash: await hash(cookie!) };
}
export async function logout(c: Context<AppEnv>) {
  const scope = c.req.query('scope') ?? 'current';
  if (scope === 'all') {
    await signOutBrowser(c);
  } else if (scope === 'current') {
    const { sessionHash } = c.get('principal');
    if (!sessionHash) throw new HTTPException(403);
    // 別タブで先に切り替わっていたら新しい Cookie も待機セッションも変更しない。
    const result = await c.env.DB.prepare(
      'DELETE FROM sessions WHERE token_hash=? AND expires_at>?',
    )
      .bind(sessionHash, now())
      .run();
    if (!result.meta.changes)
      throw new HTTPException(409, {
        message: 'アカウントが切り替わりました。ページを再読み込みしてください。',
      });
  } else {
    throw new HTTPException(400);
  }
  clearSessionCookies(c);
  await consumeMcpLogin(c);
  return c.json({ ok: true });
}
export function clearSessionCookies(c: Context<AppEnv>) {
  deleteCookie(c, cookieName(c), cookieOptions(c));
  deleteCookie(c, oauthCookie(c), cookieOptions(c));
}
