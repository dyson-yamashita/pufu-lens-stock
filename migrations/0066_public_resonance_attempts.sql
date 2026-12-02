CREATE TABLE public_resonance_attempts (
  token TEXT PRIMARY KEY NOT NULL,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  active_until TEXT NOT NULL
);
-- statement-breakpoint
CREATE INDEX public_resonance_attempts_created_at ON public_resonance_attempts(created_at);
-- statement-breakpoint
CREATE INDEX public_resonance_attempts_project_created_at ON public_resonance_attempts(project_id,created_at);
-- statement-breakpoint
CREATE INDEX public_resonance_attempts_active_until ON public_resonance_attempts(active_until);
