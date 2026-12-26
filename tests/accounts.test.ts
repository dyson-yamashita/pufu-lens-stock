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
    (await app.request('/api/v1/logout', { method: 'POST', headers: { Cookie: both } })).status,
  ).toBe(200);
  expect(await app.env.DB.prepare('SELECT COUNT(*) AS n FROM sessions').first('n')).toBe(0);
});
it('ログインしていない他人・異なるOrigin・Bearer・失効済みを拒否する', async () => {
  expect((await select('bob', { Cookie: 'stock_session=alice-session' })).status).toBe(403);
  expect((await select('bob', { Cookie, Origin: 'https://other.example' })).status).toBe(403);
  expect((await select('bob', { Cookie, Authorization: 'Bearer xyz' })).status).toBe(403);
  await app.env.DB.prepare("UPDATE sessions SET expires_at='2000' WHERE user_id='bob'").run();
  expect((await select('bob')).status).toBe(403);
  expect((await app.request('/api/v1/me')).status).toBe(200);
});
it('別タブの全件ログアウトが認証済みなら、切替の応答が遅れても再利用できない', async () => {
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
        if (!sql.includes('DELETE FROM sessions WHERE token_hash IN')) return statement;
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
  const logout = app.request('/api/v1/logout', { method: 'POST', headers: { Cookie } });
  await authenticated;
  const switched = await select('bob').finally(resume);
  expect((await logout).status).toBe(200);
  expect(switched.status).toBe(200);
  const late = switched.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
  expect((await app.request('/api/v1/me', { headers: { Cookie: late } })).status).toBe(401);
  expect((await select('alice', { Cookie: late })).status).toBe(403);
  expect(await database.prepare('SELECT count(*) AS n FROM sessions').first('n')).toBe(0);
});
