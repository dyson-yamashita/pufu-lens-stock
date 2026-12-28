-- JSTの完了した直近2週。月曜からの経過日数を引いて今週の月曜を求める。
WITH RECURSIVE
  today(d) AS (SELECT date('now', '+9 hours')),
  boundary(monday) AS (
    SELECT date(d, '-' || ((CAST(strftime('%w', d) AS INTEGER) + 6) % 7) || ' days') FROM today
  ),
  calendar(day, i) AS (
    SELECT date(monday, '-14 days'), 0 FROM boundary
    UNION ALL SELECT date(day, '+1 day'), i + 1 FROM calendar WHERE i < 13
  ),
  periods(grain, start_day, day) AS (
    SELECT 'day', day, day FROM calendar
    UNION ALL SELECT 'week', date(day, '-' || (i % 7) || ' days'), day FROM calendar
  ),
  counts AS (
    SELECT grain, start_day,
      SUM(CASE WHEN event = 'trial_entry_click' THEN total ELSE 0 END) AS entry_clicks,
      SUM(CASE WHEN event = 'trial_started' THEN total ELSE 0 END) AS starts,
      SUM(CASE WHEN event = 'trial_edit_started' THEN total ELSE 0 END) AS edit_starts,
      SUM(CASE WHEN event = 'trial_edit_applied' THEN total ELSE 0 END) AS edit_applied,
      SUM(CASE WHEN event = 'trial_login_click' AND segment = 'applied' THEN total ELSE 0 END) AS login_applied,
      SUM(CASE WHEN event = 'trial_login_click' AND segment = 'unapplied' THEN total ELSE 0 END) AS login_unapplied
    FROM periods LEFT JOIN trial_metrics USING (day)
    GROUP BY grain, start_day
  )
SELECT *, login_applied + login_unapplied AS login_clicks,
  ROUND(100.0 * edit_starts / NULLIF(starts, 0), 1) AS edit_start_pct,
  ROUND(100.0 * edit_applied / NULLIF(starts, 0), 1) AS edit_applied_pct,
  ROUND(100.0 * (login_applied + login_unapplied) / NULLIF(starts, 0), 1) AS login_click_pct
FROM counts ORDER BY grain DESC, start_day;
