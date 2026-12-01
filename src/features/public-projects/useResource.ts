import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../../lib/api';

export function useResource<T>(
  path: string,
  { keepPrevious = false, revision = 0 }: { keepPrevious?: boolean; revision?: number } = {},
) {
  const [state, setState] = useState<{
    path: string;
    data?: T;
    error?: string;
    request?: string;
  }>({ path });
  const [retry, setRetry] = useState(0);
  const reload = useCallback(() => setRetry((v) => v + 1), []);
  const request = `${revision}:${retry}`;
  useEffect(() => {
    const controller = new AbortController();
    if (!keepPrevious) setState({ path });
    api<T>(path, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setState({ path, data, request });
      })
      .catch((e: Error) => {
        if (controller.signal.aborted) return;
        const denied = e instanceof ApiError && [401, 403, 404, 410].includes(e.status);
        setState((previous) => ({
          path,
          request,
          error: e.message,
          data: keepPrevious && !denied && previous.path === path ? previous.data : undefined,
        }));
      });
    return () => controller.abort();
  }, [path, request, keepPrevious]);
  const currentPath = state.path === path;
  const refreshing = !currentPath || state.request !== request;
  return {
    data: currentPath ? state.data : undefined,
    error: currentPath && (!keepPrevious || !refreshing) ? state.error : undefined,
    refreshing,
    revision: retry,
    reload,
  };
}
