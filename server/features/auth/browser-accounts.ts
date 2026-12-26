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
export const maxSaved = 4;
// 待機中のキーは通常のセッション照合には一致しない。全件終了では両方のキーを消す。
const standbyKey = (digest: string) => 'saved:' + digest;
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
  const hashes = await Promise.all(
    tokens.map(async (token, i) => {
      const digest = await hash(token);
      return active && i === 0 ? digest : standbyKey(digest);
    }),
  );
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
  const current = logins.find((l) => l.token === active && !l.token_hash.startsWith('saved:'));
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

// 有効な待機キーを使用中に戻し、切り替え元の期限を維持して通知購読を解除する。
export async function activate(
  c: Browser,
  id: string,
  options: { login?: boolean; previousHash?: string } = {},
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
  const stamp = now();
  // 使用中のセッションがない選択画面でも、同じ候補から別タブが先に
  // 1件を有効化したら、古い Cookie による2件目の有効化を拒否する。
  const validSource = current
    ? 'EXISTS(SELECT 1 FROM sessions WHERE token_hash=? AND expires_at>?)'
    : 'NOT EXISTS(SELECT 1 FROM sessions WHERE token_hash IN (SELECT value FROM json_each(?)) AND expires_at>?)';
  const source = current?.token_hash ?? JSON.stringify(await Promise.all(savedTokens(c).map(hash)));
  const digest = await hash(next.token);
  // D1 の同一バッチで、開始元と切替先がまだ有効なときだけ後続の変更も行う。
  const statements = [
    options.login
      ? db
          .prepare(
            `INSERT INTO sessions(token_hash,user_id,expires_at) SELECT ?,?,? WHERE ${validSource}`,
          )
          .bind(digest, id, next.expires_at, source, stamp)
      : db
          .prepare(
            `UPDATE sessions SET token_hash=? WHERE token_hash=? AND expires_at>? AND ${validSource}`,
          )
          .bind(digest, previous!.token_hash, stamp, source, stamp),
  ];
  // 切り替えと明示した追加ログインでは必ず元のセッションを残す。
  if (current && current.id !== id && (!options.login || options.previousHash)) {
    if (remaining.length >= maxSaved) throw new HTTPException(409);
    statements.push(
      db
        .prepare(
          'INSERT INTO sessions(token_hash,user_id,expires_at) SELECT ?,user_id,expires_at FROM sessions WHERE token_hash=? AND changes()=1',
        )
        .bind(standbyKey(current.token_hash), current.token_hash),
    );
    remaining.unshift(current);
  }
  // 旧キーを削除すると通知購読も連鎖削除される。
  const remove = (key: string) =>
    db.prepare('DELETE FROM sessions WHERE token_hash=? AND changes()=1').bind(key);
  if (current) statements.push(remove(current.token_hash));
  if (options.login && previous) statements.push(remove(previous.token_hash));
  const [result] = await db.batch(statements);
  if (!result.meta.changes)
    throw new HTTPException(409, {
      message: 'アカウントが切り替わりました。ページを再読み込みしてください。',
    });
  setCookie(c, cookieName(c), next.token, {
    ...cookieOptions(c),
    expires: new Date(next.expires_at),
  });
  writeSaved(c, remaining);
  return { fromOnboarding: current?.onboarding_completed_at === null };
}

export async function signOutBrowser(c: Browser) {
  const tokens = [getCookie(c, cookieName(c)), ...savedTokens(c)].filter((v): v is string => !!v);
  if (tokens.length)
    await c.env.DB.prepare(
      'DELETE FROM sessions WHERE token_hash IN (SELECT value FROM json_each(?))',
    )
      .bind(
        JSON.stringify(
          (await Promise.all(tokens.map(hash))).flatMap((key) => [key, standbyKey(key)]),
        ),
      )
      .run();
  writeSaved(c, []);
}
