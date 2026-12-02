CREATE TABLE public_resonance_tags (
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('project','stock','question','pufu')),
  target_id TEXT NOT NULL,
  phase INTEGER NOT NULL,
  fingerprint TEXT,
  tags_json TEXT,
  result_token TEXT,
  lease_token TEXT,
  lease_until TEXT,
  PRIMARY KEY (project_id,kind,target_id,phase)
);
-- statement-breakpoint
CREATE TRIGGER clear_resonance_tags_on_unpublish AFTER UPDATE OF is_public,public_id ON projects
WHEN NEW.is_public=0 OR NEW.public_id IS NOT OLD.public_id
BEGIN
  DELETE FROM public_resonance_tags WHERE project_id=NEW.id;
END;
-- statement-breakpoint
CREATE TRIGGER clear_deleted_stock_resonance_tags AFTER DELETE ON stocks
BEGIN
  DELETE FROM public_resonance_tags WHERE project_id=OLD.project_id AND kind='stock' AND target_id=OLD.id;
END;
-- statement-breakpoint
CREATE TRIGGER clear_deleted_question_resonance_tags AFTER DELETE ON questions
BEGIN
  DELETE FROM public_resonance_tags WHERE project_id=OLD.project_id AND kind='question' AND target_id=OLD.id;
END;
-- statement-breakpoint
CREATE TRIGGER clear_deleted_pufu_resonance_tags AFTER DELETE ON pufu_scores
BEGIN
  DELETE FROM public_resonance_tags WHERE project_id=OLD.project_id AND kind='pufu' AND target_id=OLD.id;
END;
-- statement-breakpoint
CREATE TRIGGER clear_moved_stock_resonance_tags AFTER UPDATE OF project_id ON stocks
WHEN NEW.project_id<>OLD.project_id
BEGIN
  DELETE FROM public_resonance_tags WHERE project_id=OLD.project_id AND kind='stock' AND target_id=OLD.id;
END;
-- statement-breakpoint
CREATE TRIGGER clear_moved_question_resonance_tags AFTER UPDATE OF project_id ON questions
WHEN NEW.project_id<>OLD.project_id
BEGIN
  DELETE FROM public_resonance_tags WHERE project_id=OLD.project_id AND kind='question' AND target_id=OLD.id;
END;
-- statement-breakpoint
CREATE TRIGGER clear_moved_pufu_resonance_tags AFTER UPDATE OF project_id ON pufu_scores
WHEN NEW.project_id<>OLD.project_id
BEGIN
  DELETE FROM public_resonance_tags WHERE project_id=OLD.project_id AND kind='pufu' AND target_id=OLD.id;
END;
