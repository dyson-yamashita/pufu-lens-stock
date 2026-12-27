import type { GrantSummary } from '@cloudflare/workers-oauth-provider';
import { z } from 'zod';
import { mcpConnectionNoteLimit } from '../../shared/mcp';
import type { Env } from '../env';

// HTML フォームは改行を CRLF で送る。textarea の maxlength と同じ長さで検証する。
export const connectionNote = z
  .string()
  .transform((value) => value.replace(/\r\n?/g, '\n'))
  .pipe(z.string().max(mcpConnectionNoteLimit).trim());

// 認可完了時には grant ID が返らない。許可画面から保存したメモだけに事前に ID を発行する。
export function noteId(grant: GrantSummary): string {
  return grant.metadata?.note_id ?? `grant:${grant.id}`;
}

export async function createConsentNote(env: Env, userId: string, note: string) {
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO mcp_connection_notes (user_id,note_id,note) VALUES (?,?,?)')
    .bind(userId, id, note)
    .run();
  return id;
}

export function deleteNote(env: Env, userId: string, id: string) {
  return env.DB.prepare('DELETE FROM mcp_connection_notes WHERE user_id=? AND note_id=?').bind(
    userId,
    id,
  );
}

// 権限設定と同じバッチで保存する。解除済みの接続にはメモだけの更新も許さない。
export function saveNote(env: Env, userId: string, grant: GrantSummary, note: string) {
  return env.DB.prepare(
    `INSERT INTO mcp_connection_notes (user_id,note_id,note)
      SELECT ?,?,? WHERE NOT EXISTS (
        SELECT 1 FROM mcp_connection_settings WHERE user_id=? AND grant_id=? AND revoked=1
      )
      ON CONFLICT(user_id,note_id) DO UPDATE SET note=excluded.note`,
  ).bind(userId, noteId(grant), note, userId, grant.id);
}

// MCP ツールやトークンの処理からは呼び出さない。
export async function listNotes(env: Env, userId: string, grants: GrantSummary[]) {
  if (!grants.length) return new Map<string, string>();
  const rows = await env.DB.prepare(
    'SELECT note_id,note FROM mcp_connection_notes WHERE user_id=? AND note_id IN (SELECT value FROM json_each(?))',
  )
    .bind(userId, JSON.stringify(grants.map(noteId)))
    .all<{ note_id: string; note: string }>();
  return new Map(rows.results.map((row) => [row.note_id, row.note]));
}
