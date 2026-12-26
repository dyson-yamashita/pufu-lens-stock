import { legalVersions } from '../shared/legal';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { testApp } from './helpers';
import type { User } from '../shared/domain';
import { mcpAuthorizationRequest } from './mcp-helpers';

const base64url = (value: Uint8Array) => Buffer.from(value).toString('base64url');
describe('Google OIDCのstate・nonce・署名検証（模擬Google応答）', () => {
  let app: Awaited<ReturnType<typeof testApp>>;
  let key: CryptoKeyPair;
  let nonce = '';
  let badNonce = false;
  let badSignature = false;
  let googleSub = 'google-alice';
  let extraProfile = false;
  beforeEach(async () => {
    app = await testApp();
    app.env.GOOGLE_CLIENT_ID = 'test-client';
    app.env.GOOGLE_CLIENT_SECRET = 'test-secret';
    nonce = '';
    badNonce = false;
    badSignature = false;
    googleSub = 'google-alice';
    extraProfile = false;
    key = await crypto.subtle.generateKey(
      {
        name: 'RSASSA-PKCS1-v1_5',
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: 'SHA-256',
      },
      true,
      ['sign', 'verify'],
    );
    const publicKey = await crypto.subtle.exportKey('jwk', key.publicKey);
    const original = globalThis.fetch;
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      const json = (data: unknown) =>
        new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });
      if (url.hostname === 'accounts.google.com')
        return json({
          issuer: 'https://accounts.google.com',
          authorization_endpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
          token_endpoint: 'https://oauth2.googleapis.com/token',
          jwks_uri: 'https://www.googleapis.com/oauth2/v3/certs',
          response_types_supported: ['code'],
          subject_types_supported: ['public'],
          id_token_signing_alg_values_supported: ['RS256'],
          token_endpoint_auth_methods_supported: ['client_secret_post', 'client_secret_basic'],
        });
      if (url.hostname === 'www.googleapis.com')
        return json({ keys: [{ ...publicKey, kid: 'test-key', alg: 'RS256', use: 'sig' }] });
      if (url.hostname === 'oauth2.googleapis.com') {
        const header = base64url(
          new TextEncoder().encode(JSON.stringify({ alg: 'RS256', kid: 'test-key' })),
        );
        const payload = base64url(
          new TextEncoder().encode(
            JSON.stringify({
              iss: 'https://accounts.google.com',
              aud: 'test-client',
              sub: googleSub,
              ...(extraProfile
                ? { name: 'Googleの本名', email: 'private@example.com', email_verified: true }
                : {}),
              nonce: badNonce ? 'wrong-nonce' : nonce,
              iat: Math.floor(Date.now() / 1000),
              exp: Math.floor(Date.now() / 1000) + 300,
            }),
          ),
        );
        const unsigned = `${header}.${payload}`;
        const signature = new Uint8Array(
          await crypto.subtle.sign(
            'RSASSA-PKCS1-v1_5',
            key.privateKey,
            new TextEncoder().encode(unsigned),
          ),
        );
        if (badSignature) signature[0] ^= 255;
        return json({
          access_token: 'test-access-token',
          token_type: 'Bearer',
          expires_in: 300,
          id_token: `${unsigned}.${base64url(signature)}`,
        });
      }
      return original(input, init);
    });
  });
  afterEach(async () => {
    vi.unstubAllGlobals();
    await app.dispose();
  });
  it('追加ログインはGoogleのアカウントを選び、元の利用者をこのブラウザーで再選択できる', async () => {
    googleSub = 'google-bob';
    const start = await app.request('/api/v1/accounts/add', { method: 'POST' });
    expect(start.status).toBe(200);
    const url = new URL(((await start.json()) as { url: string }).url);
    expect(url.searchParams.get('prompt')).toBe('select_account');
    nonce = url.searchParams.get('nonce')!;
    const cookie = start.headers
      .getSetCookie()
      .find((s) => s.startsWith('stock_oauth='))!
      .split(';')[0];
    const response = await app.request(
      '/api/auth/google/callback?state=' + url.searchParams.get('state') + '&code=test-code',
      {
        headers: { Cookie: 'stock_session=alice-session; ' + cookie },
      },
    );
    const Cookie = response.headers
      .getSetCookie()
      .map((s) => s.split(';')[0])
      .join('; ');
    expect(Cookie).toContain('stock_accounts=');
    expect(await (await app.request('/api/v1/me', { headers: { Cookie } })).json()).toMatchObject({
      user: { id: 'bob' },
    });
    expect(
      await (
        await app.request('/api/auth/accounts', { method: 'POST', headers: { Cookie } })
      ).json(),
    ).toEqual({ accounts: [{ id: 'alice', name: 'Alice' }] });
    expect((await app.request('/api/v1/me')).status).toBe(401);
  });
  it('追加ログイン中に開始元が変わった場合は未登録の利用者もセッションも作らない', async () => {
    googleSub = 'google-new-user';
    const start = await app.request('/api/v1/accounts/add', { method: 'POST' });
    const url = new URL(((await start.json()) as { url: string }).url);
    nonce = url.searchParams.get('nonce')!;
    const cookie = start.headers
      .getSetCookie()
      .find((s) => s.startsWith('stock_oauth='))!
      .split(';')[0];
    const sessions = () =>
      app.env.DB.prepare('SELECT * FROM sessions ORDER BY token_hash')
        .all()
        .then((r) => r.results);
    const before = await sessions();
    const response = await app.request(
      '/api/auth/google/callback?state=' + url.searchParams.get('state') + '&code=test-code',
      {
        headers: { Cookie: 'stock_session=bob-session; ' + cookie },
      },
    );
    expect(response.headers.get('Location')).toBe('/?login_error=1');
    expect(await sessions()).toEqual(before);
    expect(
      await app.env.DB.prepare('SELECT id FROM users WHERE google_sub=?').bind(googleSub).first(),
    ).toBeNull();
  });
  it('MCPの同意画面からGoogleアカウントを追加し、追加した本人だけのプロジェクトがある同意画面へ戻る', async () => {
    googleSub = 'google-bob';
    const { request, params } = await mcpAuthorizationRequest(app);
    const target = '/oauth/authorize?' + params;
    const cookies = (r: Response) =>
      r.headers
        .getSetCookie()
        .map((v) => v.split(';')[0])
        .join('; ');
    const original = 'stock_session=alice-session; ';
    const page = await request(target, { headers: { Cookie: original } });
    const handle = /name="handle" value="([^"]+)"/.exec(await page.text())![1];
    const start = await request('/oauth/authorize', {
      method: 'POST',
      headers: { Origin: app.env.APP_URL, Cookie: original + cookies(page) },
      body: new URLSearchParams({ handle, decision: 'add' }),
    });
    expect(start.status).toBe(303);
    const url = new URL(start.headers.get('Location')!);
    expect(url.searchParams.get('prompt')).toBe('select_account');
    nonce = url.searchParams.get('nonce')!;
    const response = await request(
      '/api/auth/google/callback?state=' + url.searchParams.get('state') + '&code=test-code',
      {
        headers: { Cookie: original + cookies(start) },
      },
    );
    expect(response.headers.get('Location')).toBe(target);
    const consent = await request(target, { headers: { Cookie: cookies(response) } });
    const html = await consent.text();
    expect(html).toContain('name="project_id" value="bob-project"');
    expect(html).toContain('value="switch:alice"');
    expect(html).not.toContain('alice-project');
    expect(html).not.toContain('Alice project');
    expect((await app.env.OAUTH_KV!.list({ prefix: 'grant:' })).keys).toHaveLength(0);
  });
  async function login(cookie = '') {
    const response = await app.request('/api/auth/google', { headers: { Cookie: cookie } });
    expect(response.status).toBe(302);
    const url = new URL(response.headers.get('Location')!);
    const state = url.searchParams.get('state')!;
    nonce = url.searchParams.get('nonce')!;
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('code_challenge')).toBeTruthy();
    expect(url.searchParams.get('scope')).toBe('openid');
    return { state, headers: { Cookie: `stock_oauth=${state}` } };
  }
  it('正常な署名とnonceでログインし、subに対応したユーザーのセッションを作る', async () => {
    const { state, headers } = await login();
    const response = await app.request(`/api/auth/google/callback?state=${state}&code=test-code`, {
      headers,
    });
    expect(response.headers.get('Location')).toBe('/');
    const session = response.headers
      .getSetCookie()
      .find((cookie) => cookie.startsWith('stock_session='))!;
    expect(session).toContain('HttpOnly');
    expect(session).toContain('SameSite=Lax');
    const identity = await app.request('/api/v1/me', {
      headers: { Cookie: session.split(';')[0] },
    });
    expect(((await identity.json()) as { user: { id: string } }).user.id).toBe('alice');
    const replay = await app.request(`/api/auth/google/callback?state=${state}&code=test-code`, {
      headers,
    });
    expect(replay.headers.get('Location')).toBe('/?login_error=1');
  });
  it('正しいstateでも異なるnonceを拒否する', async () => {
    const { state, headers } = await login();
    badNonce = true;
    const response = await app.request(`/api/auth/google/callback?state=${state}&code=test-code`, {
      headers,
    });
    expect(response.headers.get('Location')).toBe('/?login_error=1');
    expect(
      response.headers.getSetCookie().some((cookie) => cookie.startsWith('stock_session=')),
    ).toBe(false);
  });
  it.each(['existing', 'new'])(
    '未ログインで開始したMCP連携はログイン・登録後に同意画面へ一度だけ復帰する (%s)',
    async (kind) => {
      if (kind === 'new') googleSub = 'google-new-user';
      const { request, params } = await mcpAuthorizationRequest(app);
      params.set('state', 'mcp-state');
      const target = `/oauth/authorize?${params}`;
      const start = await request(target);
      expect(start.headers.get('Location')).toBe('/api/auth/google');
      const resume = start.headers
        .getSetCookie()
        .find((c) => c.startsWith('stock_mcp_login='))!
        .split(';')[0];
      const { state, headers } = await login(resume);
      const response = await request(`/api/auth/google/callback?state=${state}&code=test-code`, {
        headers: { Cookie: `${headers.Cookie}; ${resume}` },
      });
      const session = response.headers
        .getSetCookie()
        .find((c) => c.startsWith('stock_session='))!
        .split(';')[0];
      let redirect = response.headers.get('Location');
      if (kind === 'new') {
        expect(redirect).toBe('/');
        const onboarding = await request('/api/v1/onboarding', {
          method: 'POST',
          headers: {
            Cookie: `${session}; ${resume}`,
            Origin: app.env.APP_URL,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: 'ふくろう',
            terms_accepted: true,
            privacy_accepted: true,
            terms_version: legalVersions.terms,
            privacy_version: legalVersions.privacy,
          }),
        });
        expect(onboarding.status).toBe(200);
        redirect = ((await onboarding.json()) as { redirect_to: string }).redirect_to;
      }
      expect(redirect).toBe(target);
      const consent = await request(redirect!, { headers: { Cookie: session } });
      expect(consent.status).toBe(200);
      const page = await consent.text();
      expect(page).toContain('MCP integration test');
      expect(page).toContain('name="handle"');
      const next = await login();
      const replay = await request(`/api/auth/google/callback?state=${next.state}&code=test-code`, {
        headers: { Cookie: `${next.headers.Cookie}; ${resume}` },
      });
      expect(replay.headers.get('Location')).toBe('/');
    },
  );
  it('編集した名前と自己紹介をGoogle再ログインで上書きしない', async () => {
    extraProfile = true;
    expect(
      (
        await app.request('/api/v1/me', {
          method: 'PATCH',
          body: { name: '自分で決めた名前', bio: '自分の自己紹介' },
        })
      ).status,
    ).toBe(200);
    const { state, headers } = await login();
    const response = await app.request(`/api/auth/google/callback?state=${state}&code=test-code`, {
      headers,
    });
    expect(response.headers.get('Location')).toBe('/');
    const session = response.headers
      .getSetCookie()
      .find((cookie) => cookie.startsWith('stock_session='))!;
    const identity = await app.request('/api/v1/me', {
      headers: { Cookie: session.split(';')[0] },
    });
    expect(((await identity.json()) as { user: User }).user).toMatchObject({
      id: 'alice',
      name: '自分で決めた名前',
      bio: '自分の自己紹介',
    });
  });
  it('初回ログインで余分な名前・メールが返っても利用せず、未登録の状態を作る', async () => {
    googleSub = 'google-new-user';
    extraProfile = true;
    const { state, headers } = await login();
    const response = await app.request(`/api/auth/google/callback?state=${state}&code=test-code`, {
      headers,
    });
    expect(response.headers.get('Location')).toBe('/');
    const session = response.headers
      .getSetCookie()
      .find((cookie) => cookie.startsWith('stock_session='))!;
    const identity = await app.request('/api/v1/me', {
      headers: { Cookie: session.split(';')[0] },
    });
    const { user } = (await identity.json()) as { user: User };
    expect(user).toMatchObject({ name: '', bio: '', onboarding_completed_at: null });
    expect(user).not.toHaveProperty('email');
    expect(user.id).not.toBe('alice');
    const saved = await app.env.DB.prepare('SELECT * FROM users WHERE id=?').bind(user.id).first();
    expect(JSON.stringify(saved)).not.toContain('private@example.com');
    expect(JSON.stringify(saved)).not.toContain('Googleの本名');
  });
  it('改ざんされたIDトークンの署名を拒否する', async () => {
    const { state, headers } = await login();
    badSignature = true;
    const response = await app.request(`/api/auth/google/callback?state=${state}&code=test-code`, {
      headers,
    });
    expect(response.headers.get('Location')).toBe('/?login_error=1');
    expect(
      response.headers.getSetCookie().some((cookie) => cookie.startsWith('stock_session=')),
    ).toBe(false);
  });
  it('未同意で再ログインしても登録を要求し、OK後はニックネームで利用できる', async () => {
    await app.env.DB.prepare(
      "UPDATE users SET name='',onboarding_completed_at=NULL WHERE id='alice'",
    ).run();
    const signIn = async () => {
      const { state, headers } = await login();
      const response = await app.request(
        `/api/auth/google/callback?state=${state}&code=test-code`,
        { headers },
      );
      return {
        Cookie: response.headers
          .getSetCookie()
          .find((cookie) => cookie.startsWith('stock_session='))!
          .split(';')[0],
      };
    };
    await signIn();
    const session = await signIn();
    const before = await app.request('/api/v1/me', { headers: session });
    expect(await before.json()).toMatchObject({
      user: { name: '', onboarding_completed_at: null },
    });
    expect((await app.request('/api/v1/projects', { headers: session })).status).toBe(403);
    expect(
      (
        await app.request('/api/v1/onboarding', {
          method: 'POST',
          headers: session,
          body: {
            name: 'ふくろう',
            terms_accepted: true,
            privacy_accepted: true,
            terms_version: legalVersions.terms,
            privacy_version: legalVersions.privacy,
          },
        })
      ).status,
    ).toBe(200);
    const after = await app.request('/api/v1/me', { headers: await signIn() });
    expect(await after.json()).toMatchObject({
      user: { id: 'alice', name: 'ふくろう', onboarding_completed_at: expect.any(String) },
    });
  });
});
