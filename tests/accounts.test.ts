import { afterEach, beforeEach, expect, it } from 'vitest';
import { testApp } from './helpers';

let app: Awaited<ReturnType<typeof testApp>>;
beforeEach(async () => {
  app = await testApp();
});
afterEach(async () => app.dispose());

const Cookie = 'stock_session=alice-session; stock_accounts=bob-session';
const select = (id: string, headers: Record<string, string> = { Cookie }) =>
  app.request('/api/auth/switch', { method: 'POST', headers, body: { account_id: id } });

it('この端末のセッション間で切り替え、古いタブからの書き込みを拒否し、全件ログアウトする', async () => {
  const list = await app.request('/api/auth/accounts', { method: 'POST', headers: { Cookie } });
  expect(await list.json()).toEqual({ accounts: [{ id: 'bob', name: 'Bob' }] });
  const switched = await select('bob');
  expect(switched.status).toBe(200);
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
