-- 接続固有の識別子。OAuth の主アカウントと追加先のどちらが退会しても許可を削除する。
CREATE TABLE mcp_account_links (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  client_name TEXT NOT NULL,
  project_ids TEXT NOT NULL,
  scopes TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK(owner_id <> user_id),
  UNIQUE(group_id,user_id)
);
CREATE INDEX mcp_links_user ON mcp_account_links(user_id);
CREATE INDEX mcp_links_owner ON mcp_account_links(owner_id,group_id);
