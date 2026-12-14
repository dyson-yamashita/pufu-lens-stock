-- 既存の保存内容は移行時に再走査しない。新規入力の判定は保存と同じ文で確定する。
ALTER TABLE articles ADD COLUMN mcp_checked INTEGER NOT NULL DEFAULT 0 CHECK(mcp_checked IN (0,1));
-- statement-breakpoint
ALTER TABLE stocks ADD COLUMN mcp_legacy INTEGER NOT NULL DEFAULT 0 CHECK(mcp_legacy IN (0,1));
-- statement-breakpoint
ALTER TABLE articles ADD COLUMN mcp_status TEXT NOT NULL DEFAULT 'safe' CHECK(mcp_status IN ('safe','pending','review','blocked'));
-- statement-breakpoint
ALTER TABLE articles ADD COLUMN mcp_reasons TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(mcp_reasons));
-- statement-breakpoint
ALTER TABLE stocks ADD COLUMN mcp_status TEXT NOT NULL DEFAULT 'safe' CHECK(mcp_status IN ('safe','pending','review','blocked'));
-- statement-breakpoint
ALTER TABLE stocks ADD COLUMN mcp_reasons TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(mcp_reasons));
-- statement-breakpoint
ALTER TABLE stocks ADD COLUMN mcp_version TEXT NOT NULL DEFAULT '';
-- statement-breakpoint
ALTER TABLE stocks ADD COLUMN mcp_approved INTEGER NOT NULL DEFAULT 0 CHECK(mcp_approved IN (0,1));
-- statement-breakpoint
CREATE TRIGGER mcp_init_stocks AFTER INSERT ON stocks
BEGIN
  UPDATE stocks SET mcp_version=lower(hex(randomblob(16))) WHERE id=NEW.id;
END;
-- statement-breakpoint
CREATE TRIGGER mcp_reset_stocks AFTER UPDATE OF title, note, article_id, project_id ON stocks
WHEN OLD.mcp_version=NEW.mcp_version AND (OLD.title IS NOT NEW.title OR OLD.note IS NOT NEW.note OR OLD.article_id IS NOT NEW.article_id OR OLD.project_id IS NOT NEW.project_id)
BEGIN
  UPDATE stocks SET mcp_approved=0,mcp_version=lower(hex(randomblob(16))) WHERE id=NEW.id;
END;
-- statement-breakpoint
ALTER TABLE questions ADD COLUMN mcp_status TEXT NOT NULL DEFAULT 'safe' CHECK(mcp_status IN ('safe','pending','review','blocked'));
-- statement-breakpoint
ALTER TABLE questions ADD COLUMN mcp_reasons TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(mcp_reasons));
-- statement-breakpoint
ALTER TABLE questions ADD COLUMN mcp_version TEXT NOT NULL DEFAULT '';
-- statement-breakpoint
ALTER TABLE questions ADD COLUMN mcp_approved INTEGER NOT NULL DEFAULT 0 CHECK(mcp_approved IN (0,1));
-- statement-breakpoint
CREATE TRIGGER mcp_init_questions AFTER INSERT ON questions
BEGIN
  UPDATE questions SET mcp_version=lower(hex(randomblob(16))) WHERE id=NEW.id;
END;
-- statement-breakpoint
CREATE TRIGGER mcp_reset_questions AFTER UPDATE OF text, note, stock_id, project_id, generation, mcp_status ON questions
WHEN OLD.mcp_status IS NOT NEW.mcp_status OR OLD.text IS NOT NEW.text OR OLD.note IS NOT NEW.note OR OLD.stock_id IS NOT NEW.stock_id OR OLD.project_id IS NOT NEW.project_id OR OLD.generation IS NOT NEW.generation
BEGIN
  UPDATE questions SET mcp_approved=0,mcp_version=lower(hex(randomblob(16))) WHERE id=NEW.id;
END;
-- statement-breakpoint
CREATE TRIGGER mcp_reset_article AFTER UPDATE OF generation,summary_json,content_key,title,mcp_status ON articles
WHEN OLD.generation IS NOT NEW.generation OR OLD.summary_json IS NOT NEW.summary_json
  OR OLD.content_key IS NOT NEW.content_key OR OLD.title IS NOT NEW.title
  OR OLD.mcp_status IS NOT NEW.mcp_status
BEGIN
  UPDATE stocks SET mcp_approved=0,mcp_version=lower(hex(randomblob(16))) WHERE article_id=NEW.id;
END;
-- statement-breakpoint
CREATE VIEW mcp_safe_stocks AS
SELECT s.* FROM stocks s JOIN articles a ON a.id=s.article_id AND a.user_id=s.user_id
WHERE s.mcp_status<>'pending' AND a.mcp_status<>'pending'
  AND (s.mcp_approved=1 OR (s.mcp_status='safe' AND a.mcp_status='safe' AND (s.mcp_legacy=0 OR a.mcp_checked=1)));
-- statement-breakpoint
CREATE VIEW mcp_safe_questions AS
SELECT q.* FROM questions q
WHERE q.mcp_status<>'pending' AND (q.mcp_status='safe' OR q.mcp_approved=1)
  AND (q.source<>'ai' OR q.stock_id IS NULL OR EXISTS (
    SELECT 1 FROM mcp_safe_stocks s WHERE s.id=q.stock_id AND s.project_id=q.project_id
  ));
-- statement-breakpoint
-- 本人の承認を使った版だけ、その保存先と承認の版を記録する。
ALTER TABLE memory_versions ADD COLUMN mcp_approvals TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(mcp_approvals));
