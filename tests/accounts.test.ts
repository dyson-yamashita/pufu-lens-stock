import { afterEach, beforeEach, expect, it } from 'vitest';
import { testApp } from './helpers';

let app: Awaited<ReturnType<typeof testApp>>;
beforeEach(async () => {
  app = await testApp();
  await app.env.DB.prepare(
    "UPDATE sessions SET token_hash='saved:' || token_hash WHERE user_id='bob'",
  ).run();
});
afterEach(async () => app.dispose());

const Cookie = 'stock_session=alice-session; stock_accounts=bob-session';
const select = (id: string, headers: Record<string, string> = { Cookie }) =>
  app.request('/api/auth/switch', { method: 'POST', headers, body: { account_id: id } });

it('この端末のセッション間で切り替え、古いタブからの書き込みを拒否し、全件ログアウトする', async () => {
  await app.env.DB.prepare(
    "INSERT INTO push_subscriptions(id,user_id,session_hash,endpoint,p256dh,auth) SELECT 'test',user_id,token_hash,'https://example.com/push','key','auth' FROM sessions WHERE user_id='alice'",
  ).run();
  const list = await app.request('/api/auth/accounts', { method: 'POST', headers: { Cookie } });
  expect(await list.json()).toEqual({ accounts: [{ id: 'bob', name: 'Bob' }] });
  const switched = await select('bob');
  expect(switched.status).toBe(200);
  expect(await app.env.DB.prepare('SELECT id FROM push_subscriptions').first()).toBeNull();
  const cookies = switched.headers.getSetCookie();
  expect(cookies.every((c) => c.includes('HttpOnly'))).toBe(true);
  const next = cookies.map((c) => c.split(';')[0]).join('; ');
  expect(
    await (await app.request('/api/v1/me', { headers: { Cookie: next } })).json(),
  ).toMatchObject({ user: { id: 'bob' } });
  expect(
    (
      await app.request('/api/v1/me', {
        method: 'PATCH',
        headers: { Cookie: next, 'X-Pufu-Account': 'alice' },
        body: { name: 'other', bio: '' },
      })
    ).status,
  ).toBe(409);
  expect(await app.env.DB.prepare("SELECT name FROM users WHERE id='bob'").first('name')).toBe(
    'Bob',
  );
  const back = await select('alice', { Cookie: next });
  expect(back.status).toBe(200);
  const both = back.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
  expect(
    (await app.request('/api/v1/logout?scope=all', { method: 'POST', headers: { Cookie: both } }))
      .status,
  ).toBe(200);
  expect(await app.env.DB.prepare('SELECT COUNT(*) AS n FROM sessions').first('n')).toBe(0);
});
it('切り替えでログアウトはできず、単独ログアウト後は残した本人を選ぶまで未認証になる', async () => {
  const switched = await app.request('/api/auth/switch', {
    method: 'POST',
    headers: { Cookie },
    body: { account_id: 'bob', sign_out: true },
  });
  expect(switched.status).toBe(200);
  const next = switched.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
  expect(next).toContain('stock_accounts=alice-session');
  const result = await app.request('/api/v1/logout', {
    method: 'POST',
    headers: { Cookie: next, 'X-Pufu-Account': 'bob' },
  });
  expect(result.status).toBe(200);
  expect(result.headers.getSetCookie().join(';')).toMatch(/stock_session=;.*Max-Age=0/i);
  expect(result.headers.getSetCookie().join(';')).not.toContain('stock_accounts=');
  expect((await app.request('/api/v1/me', { headers: { Cookie: next } })).status).toBe(401);
  const pending = { Cookie: 'stock_accounts=alice-session' };
  expect((await app.request('/api/v1/me', { headers: pending })).status).toBe(401);
  const list = await app.request('/api/auth/accounts', { method: 'POST', headers: pending });
  expect(await list.json()).toMatchObject({ accounts: [{ id: 'alice' }] });
  expect((await select('bob', pending)).status).toBe(403);
  const resumed = await select('alice', pending);
  expect(resumed.status).toBe(200);
  expect(
    await app.env.DB.prepare('SELECT user_id FROM sessions')
      .all()
      .then((r) => r.results),
  ).toEqual([{ user_id: 'alice' }]);
});

it('別タブで切り替わった後のログアウトや範囲の指定ミスでは両者のログインを維持する', async () => {
  for (const scope of ['', '?scope=all']) {
    const res = await app.request('/api/v1/logout' + scope, {
      method: 'POST',
      headers: { Cookie, 'X-Pufu-Account': 'bob' },
    });
    expect(res.status).toBe(409);
    expect(res.headers.getSetCookie()).toHaveLength(0);
  }
  expect(
    (await app.request('/api/v1/logout?scope=other', { method: 'POST', headers: { Cookie } }))
      .status,
  ).toBe(400);
  expect((await select('bob')).status).toBe(200);
});

it('ログインしていない他人・異なるOrigin・Bearer・失効済みを拒否する', async () => {
  expect((await select('bob', { Cookie: 'stock_session=alice-session' })).status).toBe(403);
  expect((await select('bob', { Cookie, Origin: 'https://other.example' })).status).toBe(403);
  expect((await select('bob', { Cookie, Authorization: 'Bearer xyz' })).status).toBe(403);
  await app.env.DB.prepare("UPDATE sessions SET expires_at='2000' WHERE user_id='bob'").run();
  expect((await select('bob')).status).toBe(403);
  expect((await app.request('/api/v1/me')).status).toBe(200);
});
async function logoutDuringSwitch(all: boolean) {
  let reached!: () => void;
  let resume!: () => void;
  const authenticated = new Promise<void>((resolve) => {
    reached = resolve;
  });
  const waiting = new Promise<void>((resolve) => {
    resume = resolve;
  });
  const database = app.env.DB;
  app.env.DB = new Proxy(database, {
    get(target, key) {
      if (key !== 'prepare') return Reflect.get(target, key);
      return (sql: string) => {
        const statement = target.prepare(sql);
        const deletion = all ? 'token_hash IN' : 'token_hash=? AND expires_at>?';
        if (!sql.includes('DELETE FROM sessions WHERE ' + deletion)) return statement;
        return {
          bind: (...args: unknown[]) => ({
            run: async () => {
              reached();
              await waiting;
              return statement.bind(...args).run();
            },
          }),
        };
      };
    },
  });
  const logout = app.request(all ? '/api/v1/logout?scope=all' : '/api/v1/logout', {
    method: 'POST',
    headers: { Cookie },
  });
  await authenticated;
  const switched = await select('bob').finally(resume);
  const result = await logout;
  expect(switched.status).toBe(200);
  const late = switched.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
  return { result, late, database };
}

it('別タブで切り替えが先に確定した場合、個別ログアウトは両方を保持して再読み込みを求める', async () => {
  const { result, late } = await logoutDuringSwitch(false);
  expect(result.status).toBe(409);
  expect(result.headers.getSetCookie()).toHaveLength(0);
  expect(
    await (await app.request('/api/v1/me', { headers: { Cookie: late } })).json(),
  ).toMatchObject({ user: { id: 'bob' } });
  expect((await select('alice', { Cookie: late })).status).toBe(200);
});

it('別タブの全件ログアウトが認証済みなら、切替の応答が遅れても再利用できない', async () => {
  const { result, late, database } = await logoutDuringSwitch(true);
  expect(result.status).toBe(200);
  expect((await app.request('/api/v1/me', { headers: { Cookie: late } })).status).toBe(401);
  expect((await select('alice', { Cookie: late })).status).toBe(403);
  expect(await database.prepare('SELECT count(*) AS n FROM sessions').first('n')).toBe(0);
});
it('残りが2件ある選択画面から同じCookieで別々の候補を選んでも、先に確定した1件だけを開く', async () => {
  await app.env.DB.prepare(
    "UPDATE sessions SET token_hash='saved:' || token_hash WHERE user_id='alice'",
  ).run();
  const choices = { Cookie: 'stock_accounts=alice-session.bob-session' };
  const first = await select('alice', choices);
  expect(first.status).toBe(200);
  const second = await select('bob', choices);
  expect(second.status).toBe(409);
  expect(second.headers.getSetCookie()).toHaveLength(0);
  const next = first.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
  expect((await select('bob', { Cookie: next })).status).toBe(200);
});
