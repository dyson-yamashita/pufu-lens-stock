import { trialMediaType, trialMetricsPath, type TrialEvent } from '../../../shared/trial-metrics';

async function post(body: TrialEvent) {
  if (import.meta.env.PUFU_TRIAL_METRICS !== 'true') return;
  try {
    await fetch(trialMetricsPath, {
      method: 'POST',
      mode: 'same-origin',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
      keepalive: true,
      headers: { 'Content-Type': trialMediaType },
      body,
    });
  } catch {
    // Best effort. Never log, retry or delay navigation.
  }
}

// Owned by Login or TrialProvider, outside the resettable subtree.
export function createTrialMetrics() {
  const sent = new Set<TrialEvent>();
  function once(event: TrialEvent) {
    if (sent.has(event)) return;
    sent.add(event);
    void post(event);
  }
  const editStarted = () => once('trial_edit_started');
  return {
    entry: () => once('trial_entry_click'),
    started: () => once('trial_started'),
    editStarted,
    applied() {
      editStarted(); // Single-step changes such as favorites.
      once('trial_edit_applied');
    },
    login() {
      if (sent.has('trial_login_click:unapplied')) return;
      once(
        sent.has('trial_edit_applied')
          ? 'trial_login_click:applied'
          : 'trial_login_click:unapplied',
      );
    },
  };
}
