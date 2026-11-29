const pendingInterval = 5000;

export function pollWhileVisible(load: () => Promise<boolean | undefined>) {
  let timer: number | undefined;
  let pending: boolean | undefined;
  let inFlight = false;
  let stopped = false;

  const refresh = () => {
    if (document.visibilityState === 'visible') void run();
  };

  async function run() {
    if (stopped || inFlight) return;
    window.clearTimeout(timer);
    inFlight = true;
    let retryInitial = false;
    try {
      const result = await load();
      retryInitial = pending === undefined && result === undefined;
      pending = result ?? pending ?? false;
    } finally {
      inFlight = false;
      if (!stopped && (pending || retryInitial))
        timer = window.setTimeout(refresh, pendingInterval);
    }
  }

  void run();
  window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', refresh);
  return () => {
    stopped = true;
    window.clearTimeout(timer);
    window.removeEventListener('focus', refresh);
    document.removeEventListener('visibilitychange', refresh);
  };
}
