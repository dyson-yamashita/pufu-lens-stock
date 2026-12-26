import { beginFeedbackRequest } from '../features/feedback/feedback-events';
import { applicationError, intlLocale, t } from '../i18n/i18n';
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
// 試用はページ単位。遅れて動く処理にも適用し、解除は通常のページ遷移に任せる。
let trialActive = false;
// ページを開いた時の本人を固定し、別タブで切り替えた後も古い入力を新しい本人に送らない。
let pageAccount: string | undefined;
export function blockApiForTrial() {
  trialActive = true;
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (trialActive) throw new ApiError(t('trial.unavailable'), 403);
  const finish = beginFeedbackRequest(path, (options.method ?? 'GET').toUpperCase());
  try {
    const response = await fetch(path, {
      credentials: 'same-origin',
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
        ...(pageAccount && path.startsWith('/api/') ? { 'X-Pufu-Account': pageAccount } : {}),
      },
    });
    const data: unknown = await response.json().catch((error: unknown) => {
      if (response.ok) throw error;
      return null;
    });
    const errorData = data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
    if (!response.ok) {
      finish(
        response.status === 401
          ? 'ignore'
          : [400, 422].includes(response.status)
            ? 'validation'
            : response.status === 408 || response.status >= 500
              ? 'network'
              : 'operation',
      );
      throw new ApiError(
        (typeof errorData.error === 'string' && errorData.error
          ? applicationError(errorData.error)
          : t('ui.api.the_operation_failed')) +
          (response.status === 429 && typeof errorData.retry_at === 'string' && errorData.retry_at
            ? t('ui.api.retry_around_value', {
                value0: new Date(errorData.retry_at).toLocaleString(intlLocale()),
              })
            : ''),
        response.status,
      );
    }
    if (path === '/api/v1/me' && (!options.method || options.method === 'GET')) {
      const user = (data as { user?: { id?: string } })?.user;
      if (user?.id) pageAccount ??= user.id;
    }
    if (path === '/api/v1/logout' || path === '/api/v1/logout?scope=all') pageAccount = undefined;
    finish('success');
    return data as T;
  } catch (error) {
    finish(
      error instanceof Error && error.name === 'AbortError'
        ? 'ignore'
        : error instanceof TypeError
          ? 'network'
          : 'operation',
    );
    throw error;
  }
}
export const send = <T>(path: string, data: unknown = {}, method = 'POST') =>
  api<T>(path, { method, body: JSON.stringify(data) });
export function createRequestId(): string {
  if (crypto.randomUUID) return crypto.randomUUID();
  // 同じWi-Fi内のHTTP接続ではrandomUUIDが利用できないため、ランダム値からUUID v4を作る。
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (value) => value.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
