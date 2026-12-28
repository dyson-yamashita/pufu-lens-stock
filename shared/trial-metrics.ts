export const trialMetricsPath = '/api/trial-metrics';
export const trialMediaType = 'application/x-trial-event';
export const trialEvents = [
  'trial_entry_click',
  'trial_started',
  'trial_edit_started',
  'trial_edit_applied',
  'trial_login_click:applied',
  'trial_login_click:unapplied',
] as const;
export type TrialEvent = (typeof trialEvents)[number];
