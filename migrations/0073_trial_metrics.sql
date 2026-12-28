CREATE TABLE trial_metrics (
  day TEXT NOT NULL,
  event TEXT NOT NULL,
  segment TEXT NOT NULL,
  total INTEGER NOT NULL CHECK (total > 0),
  PRIMARY KEY (day, event, segment),
  CHECK (
    (event IN ('trial_entry_click', 'trial_started', 'trial_edit_started', 'trial_edit_applied') AND segment = '')
    OR (event = 'trial_login_click' AND segment IN ('applied', 'unapplied'))
  )
);
