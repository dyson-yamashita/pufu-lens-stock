-- 本文は本人の接続管理画面専用。OAuth の認可情報には参照先だけを持たせる。
CREATE TABLE mcp_connection_notes (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note_id TEXT NOT NULL,
  note TEXT NOT NULL,
  PRIMARY KEY (user_id, note_id)
);
