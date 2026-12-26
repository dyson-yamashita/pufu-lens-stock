import { afterEach, beforeEach, expect, it } from 'vitest';
import { testApp } from './helpers';
import { hash } from '../server/infrastructure/security';
import { allMcpScopes, callMcpTool, mcpAuthorizationRequest, mcpToken } from './mcp-helpers';
let app: Awaited<ReturnType<typeof testApp>>;
beforeEach(async () => {
  app = await testApp();
  await app.env.DB.prepare(
    "INSERT INTO sessions SELECT ?,user_id,expires_at FROM sessions WHERE user_id='bob'",
  )
    .bind('saved:' + (await hash('bob-standby')))
    .run();
});
afterEach(async () => app.dispose());
const both = 'stock_session=alice-session; stock_accounts=bob-standby';
async function consent(
  Cookie = both,
  scopes = allMcpScopes,
  client?: Awaited<ReturnType<typeof mcpAuthorizationRequest>>,
) {
  const { request, params, client_id, verifier } =
    client ?? (await mcpAuthorizationRequest(app, scopes));
  const target = '/oauth/authorize?' + params;
  const page = await request(target, { headers: { Cookie } });
  const html = await page.text();
  const handle = /name="handle" value="([^"]+)"/.exec(html)![1];
  const submit = (extra: string, session = Cookie, decision = 'approve') => {
    const form = new URLSearchParams({ handle, decision, project_id: 'alice-project' });
    if (extra) form.append('additional_project', extra);
    scopes.forEach((s) => form.append('scope', s));
    return request('/oauth/authorize', {
      method: 'POST',
      headers: {
        Origin: app.env.APP_URL,
        Cookie:
          session +
          '; ' +
          page.headers
            .getSetCookie()
            .map((c) => c.split(';')[0])
            .join('; '),
      },
      body: form,
    });
  };
  async function connect() {
    const response = await submit('bob-project');
    expect(response.status).toBe(302);
    const code = new URL(response.headers.get('Location')!).searchParams.get('code')!;
    const token = await request('/oauth/token', {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id,
        redirect_uri: 'https://chatgpt.com/callback',
        code_verifier: verifier,
        resource: app.env.APP_URL + '/mcp',
      }),
    });
    expect(token.status).toBe(200);
    return (await token.json()) as { access_token: string; refresh_token: string };
  }
  return { request, submit, connect, html, target, client_id };
}

it('未登録の待機分を含む5件のときはGoogleアカウント追加を提示しない', async () => {
  app.env.GOOGLE_CLIENT_ID = 'test-client';
  app.env.GOOGLE_CLIENT_SECRET = 'test-secret';
  expect((await consent()).html).toContain('value="add"');
  const pending = ['a', 'b', 'c'];
  for (const user of pending) {
    await app.env.DB.prepare("INSERT INTO users(id,google_sub,name) VALUES(?,?,'')")
      .bind(user, user)
      .run();
    await app.env.DB.prepare(
      "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,'2099')",
    )
      .bind('saved:' + (await hash(user)), user)
      .run();
  }
  const { html } = await consent(both + '.' + pending.join('.'));
  expect(html).not.toContain('value="add"');
  expect(html).toContain('value="switch:bob"');
  expect(html).not.toContain('value="switch:a"');
});
it('同意画面で他のログインに切り替え、同じ認可要求の確認をやり直す', async () => {
  const { html, submit, target, request } = await consent();
  expect(html).toContain('name="additional_project" value="bob-project">');
  const changed = await submit('', both, 'switch:bob');
  expect(changed.headers.get('Location')).toBe(target);
  const Cookie = changed.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
  const page = await request(target, { headers: { Cookie } });
  expect(await page.text()).toContain('name="project_id" value="bob-project"');
});
it('MCP連携中の初回登録画面で既存のログインを選ぶと、その本人の同意画面に戻る', async () => {
  await app.env.DB.prepare("UPDATE users SET onboarding_completed_at=NULL WHERE id='alice'").run();
  const { request, params } = await mcpAuthorizationRequest(app);
  const target = '/oauth/authorize?' + params;
  const start = await request(target, { headers: { Cookie: both } });
  expect(start.headers.get('Location')).toBe('/');
  const resume = start.headers
    .getSetCookie()
    .find((c) => c.startsWith('stock_mcp_login='))!
    .split(';')[0];
  const switched = await request('/api/auth/switch', {
    method: 'POST',
    headers: {
      Cookie: both + '; ' + resume,
      Origin: app.env.APP_URL,
      'Content-Type': 'application/json',
      'X-Pufu-Account': 'alice',
    },
    body: JSON.stringify({ account_id: 'bob' }),
  });
  expect(await switched.json()).toMatchObject({ redirect_to: target });
  const Cookie = switched.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
  const page = await request(target, { headers: { Cookie } });
  expect(await page.text()).toContain('name="project_id" value="bob-project"');
  expect((await app.env.OAUTH_KV!.list({ prefix: 'mcp-login:' })).keys).toHaveLength(0);
});
it('許可画面にない、同意時にログアウト済み、本人の追加先を拒否する', async () => {
  const first = await consent('stock_session=alice-session');
  expect((await first.submit('bob-project', both)).status).toBe(403);
  expect(
    (await (await consent()).submit('bob-project', 'stock_session=alice-session')).status,
  ).toBe(403);
  expect((await (await consent()).submit('alice-second')).status).toBe(403);
});
it('Web の主アカウントだけログアウトしても MCP の追加許可と対象一覧は維持する', async () => {
  const { access_token } = await (await consent()).connect();
  const list = async () =>
    (await callMcpTool(app, access_token, 'list_accounts')).structuredContent;
  const before = await list();
  expect(before).toMatchObject({ accounts: [expect.anything(), expect.anything()] });
  expect(
    (await app.request('/api/v1/logout', { method: 'POST', headers: { Cookie: both } })).status,
  ).toBe(200);
  expect(await list()).toEqual(before);
  expect(
    (
      await app.request('/api/auth/switch', {
        method: 'POST',
        headers: { Cookie: 'stock_accounts=bob-standby' },
        body: { account_id: 'bob' },
      })
    ).status,
  ).toBe(200);
});

it('再連携で追加許可の保存に失敗しても元の接続を使える', async () => {
  const client = await mcpAuthorizationRequest(app);
  const { access_token } = await (await consent(both, allMcpScopes, client)).connect();
  const before = (await callMcpTool(app, access_token, 'list_accounts')).structuredContent;
  await app.env.DB.prepare(
    "CREATE TRIGGER fail_link BEFORE INSERT ON mcp_account_links BEGIN SELECT RAISE(ABORT,'unavailable'); END",
  ).run();
  const retry = await consent(both, allMcpScopes, client);
  expect((await retry.submit('bob-project')).status).toBe(500);
  expect((await callMcpTool(app, access_token, 'list_accounts')).structuredContent).toEqual(before);
});
it('認可の保存に失敗したときは追加先に許可の記録を残さない', async () => {
  const { submit } = await consent();
  app.env.OAUTH_KV = new Proxy(app.env.OAUTH_KV!, {
    get(target, key) {
      if (key === 'put')
        return (...args: Parameters<KVNamespace['put']>) => {
          if (args[0].startsWith('grant:')) throw new Error('grant unavailable');
          return target.put(...args);
        };
      const value = Reflect.get(target, key);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
  expect((await submit('bob-project')).status).toBe(500);
  expect(await app.env.DB.prepare('SELECT id FROM mcp_account_links').first()).toBeNull();
});
it('単独の既存接続で別アカウントを指定しても本人への保存に読み替えない', async () => {
  const token = await mcpToken(app);
  const result = await callMcpTool(app, token, 'add_question', {
    account_id: 'unexpected',
    project_id: 'alice-project',
    text: '誤保存',
    request_id: crypto.randomUUID(),
  });
  expect(result.isError).toBe(true);
  expect(await app.env.DB.prepare('SELECT count(*) AS n FROM questions').first('n')).toBe(0);
});
it('複数許可では操作単位で対象を分離し、追加側での解除後も暗黙の保存を拒否する', async () => {
  const { connect, request } = await consent();
  const { access_token: token } = await connect();
  const call = (name: string, args = {}) => callMcpTool(app, token, name, args);
  const accounts = (await call('list_accounts')).structuredContent?.accounts as {
    account_id: string;
    name: string;
  }[];
  expect(accounts.map((a) => a.name).sort()).toEqual(['Alice', 'Bob']);
  const alice = accounts.find((a) => a.name === 'Alice')!.account_id;
  const bob = accounts.find((a) => a.name === 'Bob')!.account_id;
  expect((await call('list_projects')).isError).toBe(true);
  expect((await call('list_projects', { account_id: 'bob' })).isError).toBe(true);
  for (const [account_id, id] of [
    [bob, 'bob-project'],
    [alice, 'alice-project'],
  ]) {
    const result = await call('list_projects', { account_id });
    expect(result.structuredContent).toMatchObject({ projects: [{ id }] });
  }
  const question = {
    text: '検証する問い',
    project_id: 'bob-project',
    request_id: crypto.randomUUID(),
  };
  expect((await call('add_question', { ...question, account_id: alice })).isError).toBe(true);
  expect((await call('add_question', { ...question, account_id: bob })).isError).not.toBe(true);
  expect(
    (
      await app.env.DB.prepare(
        'SELECT p.user_id,q.project_id FROM questions q JOIN projects p ON p.id=q.project_id',
      ).all()
    ).results,
  ).toEqual([{ user_id: 'bob', project_id: 'bob-project' }]);
  const headers = { Origin: app.env.APP_URL, Cookie: 'stock_session=bob-session' };
  const list = await request('/api/v1/mcp/connections', { headers });
  expect(await list.json()).toMatchObject({
    linked: [{ id: bob, projects: [{ id: 'bob-project' }] }],
  });
  const path = '/api/v1/mcp/linked/' + bob;
  expect(
    (
      await request(path, {
        method: 'DELETE',
        headers: { ...headers, Cookie: 'stock_session=alice-session' },
      })
    ).status,
  ).toBe(404);
  expect((await request(path, { method: 'DELETE', headers })).status).toBe(200);
  expect((await call('list_projects', { account_id: bob })).isError).toBe(true);
  expect((await call('list_projects')).isError).toBe(true);
  expect((await call('list_accounts')).structuredContent?.accounts).toHaveLength(1);
  expect((await call('list_projects', { account_id: alice })).isError).not.toBe(true);
});
it('更新後も同じ識別子で対象を指定し、追加先だけの解除を反映する', async () => {
  const { connect, request, client_id } = await consent(both, ['projects:read', 'offline_access']);
  const initial = await connect();
  const before = (await callMcpTool(app, initial.access_token, 'list_accounts')).structuredContent;
  const session = (name: string) => ({
    Cookie: 'stock_session=' + name + '-session',
    Origin: app.env.APP_URL,
  });
  const listing = async (name: string) =>
    (await (await request('/api/v1/mcp/connections', { headers: session(name) })).json()) as {
      linked: { id: string }[];
    };
  expect((await listing('alice')).linked).toEqual([]);
  const [bob] = (await listing('bob')).linked;
  const exchange = await request('/oauth/token', {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: initial.refresh_token,
      client_id,
      resource: app.env.APP_URL + '/mcp',
    }),
  });
  expect(exchange.status).toBe(200);
  const { access_token } = (await exchange.json()) as { access_token: string };
  expect((await callMcpTool(app, access_token, 'list_accounts')).structuredContent).toEqual(before);
  const projects = (args = {}) => callMcpTool(app, access_token, 'list_projects', args);
  expect((await projects()).isError).toBe(true);
  expect((await projects({ account_id: bob.id })).structuredContent).toMatchObject({
    projects: [{ id: 'bob-project' }],
  });
  expect(
    (await request('/api/v1/mcp/linked/' + bob.id, { method: 'DELETE', headers: session('bob') }))
      .status,
  ).toBe(200);
  expect((await projects({ account_id: bob.id })).isError).toBe(true);
  expect((await projects()).isError).toBe(true);
});
it('一方のアーカイブは他方を妨げず、権限縮小と接続解除は追加先にも反映する', async () => {
  const { connect, request } = await consent();
  const { access_token: token } = await connect();
  const call = (name: string, args = {}) => callMcpTool(app, token, name, args);
  await app.env.DB.prepare("UPDATE projects SET archived=1 WHERE id='alice-project'").run();
  const accounts = (await call('list_accounts')).structuredContent?.accounts as {
    account_id: string;
    name: string;
  }[];
  expect(accounts.map((a) => a.name)).toEqual(['Bob']);
  const args = { account_id: accounts[0].account_id };
  expect((await call('list_projects', args)).isError).not.toBe(true);
  const headers = {
    Cookie: 'stock_session=alice-session',
    Origin: app.env.APP_URL,
    'Content-Type': 'application/json',
  };
  const listing = await request('/api/v1/mcp/connections', { headers });
  const { connections } = (await listing.json()) as { connections: { id: string }[] };
  const path = '/api/v1/mcp/connections/' + connections[0].id;
  expect(
    (
      await request(path, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ client_name: 'test', keep_projects: true, scopes: [] }),
      })
    ).status,
  ).toBe(200);
  expect((await call('list_projects', args)).isError).toBe(true);
  expect((await request(path, { method: 'DELETE', headers })).status).toBe(200);
  expect(await app.env.DB.prepare('SELECT COUNT(*) AS n FROM mcp_account_links').first('n')).toBe(
    0,
  );
});
