import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { HTTPException } from 'hono/http-exception';
import type { AppEnv } from '../../env';
import { now } from '../../infrastructure/db';
import { hash, randomSecret } from '../../infrastructure/security';

type Browser = Context<AppEnv>;
const prefix = (c: Browser) => (new URL(c.env.APP_URL).protocol === 'https:' ? '__Host-' : '');
export const cookieName = (c: Browser) => prefix(c) + 'stock_session';
const savedName = (c: Browser) => prefix(c) + 'stock_accounts';
export const cookieOptions = (c: Browser) => ({
  httpOnly: true,
  secure: !!prefix(c),
  sameSite: 'Lax' as const,
  path: '/',
});
export const hasSavedAccounts = (c: Browser) => !!getCookie(c, savedName(c));
const maxSaved = 4;
function savedTokens(c: Browser) {
  return [...new Set((getCookie(c, savedName(c)) ?? '').split('.').filter(Boolean))].slice(
    0,
    maxSaved,
  );
}
type Login = {
  id: string;
  name: string;
  onboarding_completed_at: string | null;
  token_hash: string;
  expires_at: string;
};

// Cookie から取得した秘密を照合する。画面からの ID だけでは候補に加えない。
export async function browserLogins(c: Browser) {
  const active = getCookie(c, cookieName(c));
  const tokens = [active, ...savedTokens(c)].filter((v): v is string => !!v);
  const hashes = await Promise.all(tokens.map(hash));
  const rows = hashes.length
    ? (
        await c.env.DB.prepare(
          `SELECT u.id,u.name,u.onboarding_completed_at,s.token_hash,s.expires_at FROM sessions s
    JOIN users u ON u.id=s.user_id WHERE s.token_hash IN (SELECT value FROM json_each(?)) AND s.expires_at>?`,
        )
          .bind(JSON.stringify(hashes), now())
          .all<Login>()
      ).results
    : [];
  const logins = hashes.flatMap((key, i) => {
    const row = rows.find((r) => r.token_hash === key);
    return row ? [{ ...row, token: tokens[i] }] : [];
  });
  const current = logins.find((l) => l.token === active);
  const saved = logins.filter(
    (l, i) => l.id !== current?.id && logins.findIndex((other) => other.id === l.id) === i,
  );
  return { current, saved };
}

export function checkPageAccount(c: Browser, id?: string) {
  const expected = c.req.header('X-Pufu-Account');
  if (expected && expected !== id)
    throw new HTTPException(409, {
      message: 'アカウントが切り替わりました。ページを再読み込みしてください。',
    });
}

function writeSaved(c: Browser, saved: { token: string; expires_at: string }[]) {
  if (!saved.length) {
    if (hasSavedAccounts(c)) deleteCookie(c, savedName(c), cookieOptions(c));
    return;
  }
  const expires = new Date(Math.max(...saved.map((s) => Date.parse(s.expires_at))));
  setCookie(c, savedName(c), saved.map((l) => l.token).join('.'), { ...cookieOptions(c), expires });
}

// 切り替え元を同じ期限の新しい秘密に交換し、古いセッションに紐づく通知購読も解除する。
export async function activate(
  c: Browser,
  id: string,
  options: { login?: boolean; previousHash?: string; signOut?: boolean } = {},
) {
  const { current, saved } = await browserLogins(c);
  checkPageAccount(c, current?.id);
  if (options.previousHash && options.previousHash !== current?.token_hash)
    throw new HTTPException(403);
  const previous = saved.find((l) => l.id === id);
  if (!options.login && !previous) throw new HTTPException(403);
  const next = options.login
    ? { token: randomSecret(), expires_at: new Date(Date.now() + 30 * 86400000).toISOString() }
    : previous!;
  const remaining = saved.filter((l) => l.id !== id);
  const db = c.env.DB;
  const statements: D1PreparedStatement[] = [];
  if (current && current.id !== id && !options.signOut) {
    if (remaining.length >= maxSaved) throw new HTTPException(409);
    const token = randomSecret();
    statements.push(
      db
        .prepare(
          'INSERT INTO sessions(token_hash,user_id,expires_at) SELECT ?,user_id,expires_at FROM sessions WHERE token_hash=? AND expires_at>?',
        )
        .bind(await hash(token), current.token_hash, now()),
    );
    remaining.unshift({ ...current, token });
  }
  if (current)
    statements.push(db.prepare('DELETE FROM sessions WHERE token_hash=?').bind(current.token_hash));
  if (options.login) {
    if (previous)
      statements.push(
        db.prepare('DELETE FROM sessions WHERE token_hash=?').bind(previous.token_hash),
      );
    statements.push(
      db
        .prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
        .bind(await hash(next.token), id, next.expires_at),
    );
  }
  if (statements.length) await db.batch(statements);
  setCookie(c, cookieName(c), next.token, {
    ...cookieOptions(c),
    expires: new Date(next.expires_at),
  });
  writeSaved(c, remaining);
}

export async function signOutBrowser(c: Browser) {
  const tokens = [getCookie(c, cookieName(c)), ...savedTokens(c)].filter((v): v is string => !!v);
  if (tokens.length)
    await c.env.DB.prepare(
      'DELETE FROM sessions WHERE token_hash IN (SELECT value FROM json_each(?))',
    )
      .bind(JSON.stringify(await Promise.all(tokens.map(hash))))
      .run();
  writeSaved(c, []);
}
