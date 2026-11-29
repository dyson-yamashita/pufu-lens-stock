const pendingInterval = 5000;
const idleInterval = 30_000;

export function pollWhileVisible(load: () => Promise<boolean | undefined>) {
  let timer: number | undefined;
  let pending = false;
  let inFlight = false;
  let stopped = false;

  const refresh = () => {
    if (document.visibilityState === 'visible') void run();
  };

  async function run() {
    if (stopped || inFlight) return;
    window.clearTimeout(timer);
    inFlight = true;
    try {
      pending = (await load()) ?? pending;
    } finally {
      inFlight = false;
      if (!stopped) timer = window.setTimeout(refresh, pending ? pendingInterval : idleInterval);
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
