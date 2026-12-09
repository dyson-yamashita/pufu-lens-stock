ALTER TABLE reflections ADD COLUMN discovery_context_json TEXT
  CHECK (discovery_context_json IS NULL OR json_valid(discovery_context_json));
