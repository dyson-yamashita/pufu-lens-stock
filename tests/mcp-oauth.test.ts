import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as settings from '../server/mcp/connection-settings';
import worker from '../server/index';
import { callMcpTool } from './mcp-helpers';
import { testApp } from './helpers';
import { parseHTML } from 'linkedom';

describe('MCP OAuth連携', () => {
  let app: Awaited<ReturnType<typeof testApp>>;
  beforeEach(async () => {
    app = await testApp();
  });
  afterEach(async () => {
    vi.unstubAllGlobals();
    await app.dispose();
  });

  const request = (path: string, init: RequestInit = {}) =>
    worker.fetch(new Request(`${app.env.APP_URL}${path}`, init), app.env, app.ctx);
  const session = { Cookie: 'stock_session=alice-session', Origin: 'http://localhost:5173' };
  const scopes =
    'projects:read stocks:read stocks:write questions:read questions:write offline_access';
  it.each(['%0A', '%0D%0A'])(
    '改行を含む接続IDでも未認証のMCP管理アクセスを拒否する: %s',
    async (id) => {
      const response = await request(`/api/v1/mcp/connections/${id}`, { method: 'PATCH' });
      expect(response.status).toBe(401);
    },
  );
  it('OAuth用KVが未設定でも本人に接続URLと未設定状態を返す', async () => {
    delete app.env.OAUTH_KV;
    const response = await request('/api/v1/mcp/connections', { headers: session });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      enabled: false,
      url: 'http://localhost:5173/mcp',
      connections: [],
    });
    expect((await request('/api/v1/mcp/connections')).status).toBe(401);
    const { token } = (await (
      await app.request('/api/v1/tokens', { method: 'POST', body: { name: 'Shortcut' } })
    ).json()) as { token: string };
    expect(
      (await request('/api/v1/mcp/connections', { headers: { Authorization: `Bearer ${token}` } }))
        .status,
    ).toBe(403);
    expect((await request('/mcp')).status).toBe(503);
    expect((await request('/oauth/authorize')).status).toBe(503);
  });
  async function registerClient() {
    const registered = await request('/oauth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_name: '<ChatGPT>',
        redirect_uris: ['https://chatgpt.com/callback'],
        token_endpoint_auth_method: 'none',
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
      }),
    });
    expect(registered.status).toBe(201);
    return (await registered.json()) as { client_id: string };
  }
  async function authorize(
    options: {
      project?: string;
      projects?: string[];
      clientId?: string;
      note?: string;
      selectedScopes?: string;
      requestedScopes?: string;
      user?: string;
      decision?: string;
      noCookie?: boolean;
      theme?: string;
    } = {},
  ) {
    const client = options.clientId ? { client_id: options.clientId } : await registerClient();
    const verifier = 'a'.repeat(64);
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    const params = new URLSearchParams({
      client_id: client.client_id,
      redirect_uri: 'https://chatgpt.com/callback',
      response_type: 'code',
      scope: options.requestedScopes ?? scopes,
      state: 'original-state',
      code_challenge: Buffer.from(digest).toString('base64url'),
      code_challenge_method: 'S256',
      resource: `${app.env.APP_URL}/mcp`,
    });
    const page = await request(`/oauth/authorize?${params}`, {
      headers: {
        ...session,
        Cookie: `${session.Cookie}${options.theme ? `; pufu_lens_theme=${options.theme}` : ''}`,
      },
    });
    expect(page.status).toBe(200);
    expect(page.headers.get('Content-Security-Policy')).toBe(
      "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
    );
    const html = await page.text();
    const { document } = parseHTML(html);
    expect(document.documentElement.getAttribute('data-theme')).toBe(
      options.theme === 'dark' || options.theme === 'light' ? options.theme : null,
    );
    expect(document.querySelector('h1')?.textContent).toContain('<ChatGPT>');
    expect(document.querySelector('ChatGPT')).toBeNull();
    const handle = /name="handle" value="([^"]+)"/.exec(html)![1];
    const cookies = page.headers
      .getSetCookie()
      .map((value) => value.split(';')[0])
      .join('; ');
    const form = new URLSearchParams({
      handle,
      decision: options.decision ?? 'approve',
      project_id: options.project ?? '',
    });
    if (options.note !== undefined) form.set('note', options.note);
    if (options.projects) {
      form.set('project_access', 'selected');
      form.delete('project_id');
      options.projects.forEach((id) => form.append('project_id', id));
    }
    for (const scope of (options.selectedScopes ?? scopes).split(' ')) form.append('scope', scope);
    const approve = await request('/oauth/authorize', {
      method: 'POST',
      headers: {
        ...session,
        Cookie: `stock_session=${options.user ?? 'alice'}-session; ${options.noCookie ? '' : cookies}`,
      },
      body: form,
    });
    return { client, verifier, approve, params, form, cookies, html };
  }
  async function exchange(auth: Awaited<ReturnType<typeof authorize>>, verifier = auth.verifier) {
    const callback = new URL(auth.approve.headers.get('Location')!);
    expect(callback.searchParams.get('state')).toBe('original-state');
    return request('/oauth/token', {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: callback.searchParams.get('code')!,
        client_id: auth.client.client_id,
        redirect_uri: 'https://chatgpt.com/callback',
        code_verifier: verifier,
        resource: `${app.env.APP_URL}/mcp`,
      }),
    });
  }

  const idle = 30 * 86400;
  type Tokens = { access_token: string; refresh_token: string; expires_in: number; scope: string };

  const refreshToken = (clientId: string, token: string) =>
    request('/oauth/token', {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: token,
        client_id: clientId,
        resource: `${app.env.APP_URL}/mcp`,
      }),
    });

  async function connectForRefresh() {
    const auth = await authorize({
      project: 'alice-project',
      selectedScopes: 'projects:read offline_access',
    });
    const response = await exchange(auth);
    expect(response.status).toBe(200);
    const tokens = (await response.json()) as Tokens;
    const kv = app.env.OAUTH_KV!;
    const [key] = (await kv.list({ prefix: 'grant:alice:' })).keys;
    const grant = () => kv.get<{ expiresAt: number }>(key.name, 'json');
    const refresh = (token: string) => refreshToken(auth.client.client_id, token);
    return { tokens, refresh, grant, key };
  }

  it('既存の30日期限を更新ごとに延ばし、最後の更新から30日で失効する', async () => {
    const start = Math.floor(Date.now() / 1000);
    using clock = vi.spyOn(Date, 'now').mockReturnValue(start * 1000);
    const { tokens, refresh, grant, key } = await connectForRefresh();
    expect(tokens.expires_in).toBe(3600);
    expect((await grant())?.expiresAt).toBe(start + idle);
    let current = tokens;
    // 1.4.0 はKVの最小TTL（残り60秒）まで更新を受け付ける。
    for (const now of [start + idle - 60, start + 2 * (idle - 60)]) {
      clock.mockReturnValue(now * 1000);
      const response = await refresh(current.refresh_token);
      expect(response.status).toBe(200);
      const next = (await response.json()) as Tokens;
      expect(next.expires_in).toBe(3600);
      expect(next.refresh_token).not.toBe(current.refresh_token);
      expect(next.scope).toBe(tokens.scope);
      expect((await grant())?.expiresAt).toBe(now + idle);
      // grant内部の期限とKVキー自体の削除期限をともに更新する。
      const stored = await app.env.OAUTH_KV!.list({ prefix: key.name });
      expect(stored.keys).toMatchObject([{ name: key.name, expiration: now + idle }]);
      current = next;
    }
    expect(await callMcpTool(app, current.access_token, 'list_projects')).toMatchObject({
      structuredContent: { projects: [{ id: 'alice-project' }] },
    });
    const last = await grant();
    // MiniflareのKV自体は実時間で動く。レコードが残っていても期限で拒否する。
    for (const remaining of [59, 0]) {
      clock.mockReturnValue((last!.expiresAt - remaining) * 1000);
      const denied = await refresh(current.refresh_token);
      expect(denied.status).toBe(400);
      expect(await denied.json()).toMatchObject({ error: 'invalid_grant' });
      expect(await grant()).toEqual(last);
    }
  });

  it('更新トークンが残っていても元の認可にoffline_accessがなければ延長しない', async () => {
    const { tokens, refresh, grant, key } = await connectForRefresh();
    // 現在の設定だけにoffline_accessが残った不整合をローカルのKVで再現する。
    const listing = await request('/api/v1/mcp/connections', { headers: session });
    const { connections } = (await listing.json()) as { connections: { id: string }[] };
    const saved = await request(`/api/v1/mcp/connections/${connections[0].id}`, {
      method: 'PATCH',
      headers: { ...session, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_name: 'Reader',
        keep_projects: true,
        scopes: ['projects:read', 'offline_access'],
      }),
    });
    expect(saved.status).toBe(200);
    const before = { ...(await grant()), scope: ['projects:read'] };
    await app.env.OAUTH_KV!.put(key.name, JSON.stringify(before), { expiration: key.expiration });
    const denied = await refresh(tokens.refresh_token);
    expect(denied.status).toBe(400);
    expect(await denied.json()).toMatchObject({ error: 'invalid_scope' });
    expect(await grant()).toEqual(before);
  });

  it('更新処理中に元の期限を迎えた認可を復活させない', async () => {
    const { tokens, refresh, grant } = await connectForRefresh();
    const before = await grant();
    using clock = vi.spyOn(Date, 'now').mockReturnValue((before!.expiresAt - 60) * 1000);
    const original = settings.getMcpTokenSettings;
    using lookup = vi
      .spyOn(settings, 'getMcpTokenSettings')
      .mockImplementationOnce(async (...args) => {
        const result = await original(...args);
        clock.mockReturnValue(before!.expiresAt * 1000);
        return result;
      });
    const denied = await refresh(tokens.refresh_token);
    expect(lookup).toHaveBeenCalledOnce();
    expect(denied.status).toBe(400);
    expect(await denied.json()).toMatchObject({ error: 'invalid_grant' });
    expect(await grant()).toEqual(before);
  });

  it('並行更新後は最後に保存した系列だけが残り、応答紛失時の再送後も古い世代を拒否する', async () => {
    const { tokens, refresh, grant } = await connectForRefresh();
    const original = settings.getMcpTokenSettings;
    let concurrent: Tokens | undefined;
    // 一方がgrantを読んだ後、保存する前にもう一方を完了させる。
    using lookup = vi
      .spyOn(settings, 'getMcpTokenSettings')
      .mockImplementationOnce(async (...args) => {
        const result = await original(...args);
        concurrent = (await (await refresh(tokens.refresh_token)).json()) as Tokens;
        return result;
      });
    const rotated = (await (await refresh(tokens.refresh_token)).json()) as Tokens;
    expect(lookup).toHaveBeenCalledTimes(2);
    expect(concurrent?.refresh_token).toBeTruthy();
    expect(rotated.refresh_token).toBeTruthy();
    expect(rotated.refresh_token).not.toBe(concurrent!.refresh_token);
    expect((await refresh(concurrent!.refresh_token)).status).toBe(400);

    // 更新応答を受信できず、直前のトークンで再送する。
    const retry = await refresh(tokens.refresh_token);
    expect(retry.status).toBe(200);
    const next = (await retry.json()) as Tokens;
    expect(next.refresh_token).not.toBe(rotated.refresh_token);
    expect((await refresh(next.refresh_token)).status).toBe(200);
    const before = await grant();
    for (const stale of [tokens, rotated]) {
      const denied = await refresh(stale.refresh_token);
      expect(denied.status).toBe(400);
      expect(await denied.json()).toMatchObject({ error: 'invalid_grant' });
    }
    expect(await grant()).toEqual(before);
  });

  it('English consent preserves escaped client identity, scope IDs and approval flow', async () => {
    await app.env.DB.prepare(
      "UPDATE users SET language='en',name='<Alice>' WHERE id='alice'",
    ).run();
    const auth = await authorize();
    const { document } = parseHTML(auth.html);
    expect(document.documentElement.lang).toBe('en');
    expect(document.querySelector('h1')?.textContent).toBe('Allow connection to <ChatGPT>');
    expect(document.querySelector('Alice')).toBeNull();
    expect(document.querySelector('button[value="approve"]')?.textContent).toBe('Allow connection');
    expect(
      [...document.querySelectorAll('input[name="scope"]')].map((input) =>
        input.getAttribute('value'),
      ),
    ).toContain('pufus:write');
    expect(document.querySelector('input[name="handle"]')?.getAttribute('value')).toBeTruthy();
    expect(auth.approve.status).toBe(302);
    expect((await exchange(auth)).status).toBe(200);
  });
  it('連携メモは本人の管理画面だけに保存し、認可結果・トークン・ツールに含めない', async () => {
    const lines = ['毎朝の業務用 <非公開>', '2行目', '3行目'];
    const auth = await authorize({
      note: lines.join('\r\n'),
      requestedScopes: 'projects:read',
      selectedScopes: 'projects:read',
    });
    const { document } = parseHTML(auth.html);
    expect(document.querySelector('textarea[name="note"]')?.getAttribute('maxlength')).toBe('500');
    expect(auth.approve.status).toBe(302);
    expect(decodeURIComponent(auth.approve.headers.get('Location')!)).not.toContain('毎朝の業務用');
    const response = await exchange(auth);
    expect(response.status).toBe(200);
    const token = (await response.json()) as Tokens;
    expect(JSON.stringify(token)).not.toContain('毎朝の業務用');
    const grant = await app.env.OAUTH_PROVIDER!.unwrapToken(token.access_token);
    expect(JSON.stringify(grant)).not.toContain('毎朝の業務用');
    const list = await callMcpTool(app, token.access_token, 'list_projects');
    expect(list.isError).not.toBe(true);
    expect(JSON.stringify(list)).not.toContain('毎朝の業務用');
    const connections = async (Cookie: string) =>
      (await (
        await request('/api/v1/mcp/connections', { headers: { ...session, Cookie } })
      ).json()) as { connections: { id: string; note: string }[] };
    const {
      connections: [own],
    } = await connections(session.Cookie);
    expect(own.note).toBe(lines.join('\n'));
    expect(JSON.stringify(await connections('stock_session=bob-session'))).not.toContain(
      '毎朝の業務用',
    );
    const edit = async (note: string) =>
      request('/api/v1/mcp/connections/' + own.id, {
        method: 'PATCH',
        headers: { ...session, 'Content-Type': 'application/json' },
        body: JSON.stringify({ note }),
      });
    const updated = '新'.repeat(498) + '\n終';
    expect((await edit(updated)).status).toBe(200);
    expect((await connections(session.Cookie)).connections[0].note).toBe(updated);
    expect((await edit('')).status).toBe(200);
    expect((await connections(session.Cookie)).connections[0].note).toBe('');
  });

  it('拒否・上限超過・認可失敗では連携メモを残さない', async () => {
    expect((await authorize({ note: '取消', decision: 'deny' })).approve.status).toBe(302);
    expect((await authorize({ note: '長'.repeat(501) })).approve.status).toBe(400);
    const fail = vi
      .spyOn(app.env.OAUTH_PROVIDER!, 'completeAuthorization')
      .mockRejectedValueOnce(new Error('failed'));
    try {
      expect((await authorize({ note: '保存失敗' })).approve.status).toBe(500);
    } finally {
      fail.mockRestore();
    }
    expect(
      await app.env.DB.prepare('SELECT count(*) AS count FROM mcp_connection_notes').first('count'),
    ).toBe(0);
  });

  it('連携元は読み取りだけを初期選択でき、許可前に利用者が変更した操作だけを発行する', async () => {
    const read = ['projects:read', 'memories:read', 'stocks:read', 'questions:read'];
    const selected = ['projects:read', 'stocks:read', 'stocks:write'];
    const auth = await authorize({
      requestedScopes: read.join(' '),
      selectedScopes: selected.join(' '),
    });
    const { document } = parseHTML(auth.html);
    const boxes = [...document.querySelectorAll('input[name="scope"]')];
    expect(
      boxes.filter((box) => box.hasAttribute('checked')).map((box) => box.getAttribute('value')),
    ).toEqual(read);
    expect(boxes.some((box) => box.hasAttribute('disabled'))).toBe(false);
    expect(auth.approve.status).toBe(302);
    const tokens = (await (await exchange(auth)).json()) as Tokens;
    expect(tokens.scope.split(' ').sort()).toEqual(selected.sort());
    expect(tokens).not.toHaveProperty('refresh_token');
  });

  it('同意画面で読み取りだけを残すと一覧を取得でき、ストック追加は拒否される', async () => {
    const selectedScopes = 'projects:read stocks:read questions:read memories:read';
    const auth = await authorize({
      selectedScopes,
      requestedScopes: `${scopes} memories:read pufus:write`,
    });
    const { document } = parseHTML(auth.html);
    for (const name of ['stocks:write', 'questions:write', 'pufus:write']) {
      const checkbox = document.querySelector(
        `input[type="checkbox"][name="scope"][value="${name}"]`,
      );
      expect(checkbox?.hasAttribute('checked')).toBe(true);
      expect(checkbox!.hasAttribute('disabled') || checkbox!.hasAttribute('required')).toBe(false);
    }
    const tokens = (await (await exchange(auth)).json()) as { access_token: string; scope: string };
    expect(tokens.scope.split(' ').sort()).toEqual(selectedScopes.split(' ').sort());
    expect(tokens).not.toHaveProperty('refresh_token');
    expect(
      (
        await callMcpTool(app, tokens.access_token, 'list_project_memory_versions', {
          project_id: 'alice-project',
        })
      ).isError,
    ).not.toBe(true);
    for (const name of ['list_projects', 'list_stocks', 'list_questions', 'list_pufus']) {
      const result = await callMcpTool(app, tokens.access_token, name);
      expect(result.isError).not.toBe(true);
      expect(result.structuredContent).toBeDefined();
    }
    expect(
      await callMcpTool(app, tokens.access_token, 'add_stock', {
        project_id: 'alice-project',
        type: 'text',
        text: 'テスト',
        request_id: crypto.randomUUID(),
      }),
    ).toMatchObject({
      isError: true,
      structuredContent: { status: 403, error: expect.stringMatching(/stocks:write.*同意画面/) },
      _meta: { 'mcp/www_authenticate': [expect.stringContaining('scope="stocks:write"')] },
    });
  });
  it('認可情報を公開し未認証MCPを401で拒否する', async () => {
    const metadata = await request('/.well-known/oauth-protected-resource/mcp');
    expect(metadata.status).toBe(200);
    expect(await metadata.json()).toMatchObject({
      resource: `${app.env.APP_URL}/mcp`,
      authorization_servers: [app.env.APP_URL],
    });
    const response = await request('/mcp', { method: 'POST', body: '{}' });
    expect(response.status).toBe(401);
    expect(response.headers.get('WWW-Authenticate')).toContain('resource_metadata');
  });
  it.each(['light', 'dark', 'system', 'invalid'])(
    '許可画面にブラウザの表示設定を反映し、明暗以外はOSに従う（%s）',
    async (theme) => {
      const auth = await authorize({ theme, decision: 'deny' });
      expect(auth.approve.status).toBe(302);
    },
  );
  it('同意・PKCEでトークンを発行し、本人だけが連携を一覧・失効できる', async () => {
    const auth = await authorize({ project: 'alice-project' });
    expect(auth.approve.status).toBe(302);
    const response = await exchange(auth);
    expect(response.status).toBe(200);
    const tokens = (await response.json()) as { access_token: string; refresh_token: string };
    expect(tokens.refresh_token).toBeTruthy();
    const refreshed = await refreshToken(auth.client.client_id, tokens.refresh_token);
    expect(refreshed.status).toBe(200);
    expect(((await refreshed.json()) as { access_token: string }).access_token).toBeTruthy();
    const listing = await request('/api/v1/mcp/connections', { headers: session });
    expect(listing.status).toBe(200);
    const { enabled, url, connections } = (await listing.json()) as {
      enabled: boolean;
      url: string;
      connections: { id: string; project_id: string }[];
    };
    expect(enabled).toBe(true);
    expect(url).toBe('http://localhost:5173/mcp');
    expect(connections).toHaveLength(1);
    expect(connections[0].project_id).toBe('alice-project');
    const id = connections[0].id;
    expect(
      (
        await request(`/api/v1/mcp/connections/${id}`, {
          method: 'DELETE',
          headers: { ...session, Cookie: 'stock_session=bob-session' },
        })
      ).status,
    ).toBe(404);
    expect(
      (await request(`/api/v1/mcp/connections/${id}`, { method: 'DELETE', headers: session }))
        .status,
    ).toBe(200);
    expect(
      (await request('/mcp', { headers: { Authorization: `Bearer ${tokens.access_token}` } }))
        .status,
    ).toBe(401);
    expect((await refreshToken(auth.client.client_id, tokens.refresh_token)).status).toBe(400);
  });
  it.each(['CIMD', 'DCR'])('%s の二つの認可を独立して更新・解除できる', async (mode) => {
    const clientId = mode === 'CIMD' ? 'https://client.example.org/oauth/metadata' : undefined;
    // Node のテスト環境に、cloudflare.config.ts で有効な Workers のフラグを反映する。
    vi.stubGlobal('Cloudflare', { compatibilityFlags: { global_fetch_strictly_public: true } });
    using metadata = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (!clientId || String(url) !== clientId) throw new Error('Unexpected outbound request');
      return Response.json({
        client_id: clientId,
        client_name: '<ChatGPT>',
        redirect_uris: ['https://chatgpt.com/callback'],
        token_endpoint_auth_method: 'none',
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
      });
    });
    async function connect(selectedScopes: string) {
      const auth = await authorize({ clientId, selectedScopes, project: 'alice-project' });
      expect(auth.approve.status).toBe(302);
      const response = await exchange(auth);
      expect(response.status).toBe(200);
      return { id: auth.client.client_id, tokens: (await response.json()) as Tokens };
    }
    const refresh = (connection: Awaited<ReturnType<typeof connect>>) =>
      refreshToken(connection.id, connection.tokens.refresh_token);
    async function call(token: string, name: string, args: Record<string, unknown> = {}) {
      const response = await request('/mcp', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Host: new URL(app.env.APP_URL).host,
          'Content-Type': 'application/json',
          Accept: 'application/json, text/event-stream',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name, arguments: args },
        }),
      });
      expect(response.status).toBe(200);
      const body = await response.text();
      const data = body.split('\n').find((line) => line.startsWith('data: '));
      return JSON.parse(data ? data.slice(6) : body).result;
    }
    const readScopes = 'projects:read offline_access';
    const write = await connect(scopes);
    const read = await connect(readScopes);
    await app.drain();
    expect(write.id === read.id).toBe(mode === 'CIMD');
    expect(metadata.mock.calls.length > 0).toBe(mode === 'CIMD');
    const writeRefresh = await refresh(write);
    expect(writeRefresh.status).toBe(200);
    write.tokens = (await writeRefresh.json()) as Tokens;
    expect(write.tokens.scope.split(' ').sort()).toEqual(scopes.split(' ').sort());
    const projects = { structuredContent: { projects: [{ id: 'alice-project' }] } };
    expect(await call(read.tokens.access_token, 'list_projects')).toMatchObject(projects);
    const readRefresh = await refresh(read);
    expect(readRefresh.status).toBe(200);
    read.tokens = (await readRefresh.json()) as Tokens;
    expect(read.tokens.scope.split(' ').sort()).toEqual(readScopes.split(' ').sort());
    expect(
      await call(read.tokens.access_token, 'add_question', {
        project_id: 'alice-project',
        text: '合成データ',
        request_id: crypto.randomUUID(),
      }),
    ).toMatchObject({
      isError: true,
      _meta: { 'mcp/www_authenticate': [expect.stringContaining('scope="questions:write"')] },
    });
    expect(await call(write.tokens.access_token, 'list_projects')).toMatchObject(projects);
    const listing = await request('/api/v1/mcp/connections', { headers: session });
    const { connections } = (await listing.json()) as {
      connections: { id: string; scopes: string[] }[];
    };
    expect(connections).toHaveLength(2);
    const readGrant = connections.find((grant) => !grant.scopes.includes('questions:write'))!;
    expect(
      (
        await request(`/api/v1/mcp/connections/${readGrant.id}`, {
          method: 'DELETE',
          headers: session,
        })
      ).status,
    ).toBe(200);
    expect(
      (await request('/mcp', { headers: { Authorization: `Bearer ${read.tokens.access_token}` } }))
        .status,
    ).toBe(401);
    expect((await refresh(read)).status).toBe(400);
    const surviving = await refresh(write);
    expect(surviving.status).toBe(200);
    const next = (await surviving.json()) as Tokens;
    expect(
      await call(next.access_token, 'add_question', {
        project_id: 'alice-project',
        text: '合成データの問い',
        request_id: crypto.randomUUID(),
      }),
    ).toMatchObject({ structuredContent: { question: { id: expect.any(String) } } });
  });
  it('同じ DCR クライアントの再同意で以前のメモを引き継がず、退会でメモを削除する', async () => {
    const first = await authorize({ note: '前の接続用' });
    expect((await exchange(first)).status).toBe(200);
    const grants = async () => {
      const listing = await request('/api/v1/mcp/connections', { headers: session });
      expect(listing.status).toBe(200);
      return ((await listing.json()) as { connections: { id: string; note: string }[] })
        .connections;
    };
    const previous = await grants();
    expect(previous).toHaveLength(1);
    expect(previous[0].note).toBe('前の接続用');
    const renewed = await authorize({ clientId: first.client.client_id });
    expect((await exchange(renewed)).status).toBe(200);
    await app.drain();
    const current = await grants();
    expect(current).toHaveLength(1);
    expect(current[0].id).not.toBe(previous[0].id);
    expect(current[0].note).toBe('');
    expect((await request('/api/v1/me', { method: 'DELETE', headers: session })).ok).toBe(true);
    expect(
      await app.env.DB.prepare('SELECT count(*) AS count FROM mcp_connection_notes').first('count'),
    ).toBe(0);
  });
  it('誤ったPKCE・他ユーザーの保存先・同意時のアカウント切替を拒否する', async () => {
    const auth = await authorize();
    expect((await exchange(auth, 'b'.repeat(64))).status).toBe(400);
    expect((await authorize({ project: 'bob-project' })).approve.status).toBe(404);
    expect((await authorize({ user: 'bob' })).approve.status).toBe(403);
  });
  it('未ログイン時は認可要求を保持してログインに案内する', async () => {
    const auth = await authorize();
    const response = await request(`/oauth/authorize?${auth.params}`);
    expect(response.status).toBe(302);
    expect(response.headers.get('Location')).toBe('/api/auth/google');
    expect(response.headers.getSetCookie().join('')).toContain('stock_mcp_login=');
  });
  it('同意の拒否・再送・別ブラウザからの同意を検証する', async () => {
    const denied = await authorize({ decision: 'deny' });
    expect(new URL(denied.approve.headers.get('Location')!).searchParams.get('error')).toBe(
      'access_denied',
    );
    const approved = await authorize();
    expect(
      (
        await request('/oauth/authorize', {
          method: 'POST',
          headers: { ...session, Cookie: `stock_session=alice-session; ${approved.cookies}` },
          body: approved.form,
        })
      ).status,
    ).toBe(403);
    expect((await authorize({ noCookie: true })).approve.status).toBe(400);
  });
  it('アーカイブ済みの候補を表示せず、IDを直接送信しても認可しない', async () => {
    await app.request('/api/v1/projects/alice-project/archive', {
      method: 'PATCH',
      body: { archived: true },
    });
    const auth = await authorize({ projects: ['alice-project'] });
    const { document } = parseHTML(auth.html);
    expect(document.querySelector('input[value="alice-project"]')).toBeNull();
    expect(document.querySelector('input[value="alice-second"]')).not.toBeNull();
    expect(auth.approve.status).toBe(404);
  });
  it('初回の複数選択で空選択・他人のプロジェクトを拒否し本人の選択を保存する', async () => {
    expect((await authorize({ projects: [] })).approve.status).toBe(400);
    expect((await authorize({ projects: ['alice-project', 'bob-project'] })).approve.status).toBe(
      404,
    );
    const auth = await authorize({ projects: ['alice-project', 'alice-second'] });
    expect(auth.approve.status).toBe(302);
    const { document } = parseHTML(auth.html);
    expect(document.querySelector('button[value="approve"]')?.className).toBe(
      'button primary approve',
    );
    expect(document.querySelector('button[value="deny"]')?.className).toBe('button secondary');
    expect(document.querySelectorAll('input[type="checkbox"][name="project_id"]')).toHaveLength(2);
    expect((await exchange(auth)).status).toBe(200);
    const listing = await request('/api/v1/mcp/connections', { headers: session });
    expect(await listing.json()).toMatchObject({
      connections: [{ project_ids: ['alice-project', 'alice-second'] }],
    });
  });
});
