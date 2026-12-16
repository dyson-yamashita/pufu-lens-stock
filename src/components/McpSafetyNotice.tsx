import { useEffect, useState } from 'react';
import type { McpSafety } from '../../shared/mcp-safety';
import { t, useLanguage } from '../i18n/i18n';
import { api, ApiError, send } from '../lib/api';

type Props = {
  kind: 'stocks' | 'questions';
  id: string;
  version: string;
  disabled: boolean;
  onVersionChange?: (version: string) => void;
};

// 表示内容の版が変わったら、開いていた許可確認もリセットする。
export default function McpSafetyNotice(props: Props) {
  const path = `/api/v1/${props.kind}/${encodeURIComponent(props.id)}/mcp-safety`;
  return <SafetyReview key={`${path}:${props.version}`} path={path} {...props} />;
}

function SafetyReview({
  kind,
  path,
  version,
  disabled,
  onVersionChange,
}: Pick<Props, 'kind' | 'version' | 'disabled' | 'onVersionChange'> & { path: string }) {
  useLanguage();
  const [safety, setSafety] = useState<McpSafety>();
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    async function check() {
      try {
        const result = await api<McpSafety>(path, { signal: controller.signal });
        if (controller.signal.aborted) return;
        if (result.version === version) setSafety(result);
        else setError('mcp_safety.changed');
      } catch {
        if (!controller.signal.aborted) setError('mcp_safety.unavailable');
      }
    }
    void check();
    return () => controller.abort();
  }, [path, version]);

  async function update(allow: boolean) {
    if (saving || disabled || !safety) return;
    setSaving(true);
    try {
      // 許可・取消のたびに版が進む。続けて操作する際は直前の応答の版を使う。
      const updated = await send<McpSafety>(path, { version: safety.version, allow });
      setSafety(updated);
      onVersionChange?.(updated.version);
      setConfirming(false);
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 409 ? 'mcp_safety.changed' : 'mcp_safety.unavailable',
      );
    } finally {
      setSaving(false);
    }
  }

  if (error)
    return (
      <p className="mcp-safety" role="alert">
        {t(error)}
      </p>
    );
  if (!safety || safety.status === 'safe') return null;
  const approved = safety.status === 'approved';
  const scope = approved
    ? kind === 'questions'
      ? t('mcp_safety.allowed_question')
      : t('mcp_safety.allowed_scope')
    : t('mcp_safety.restricted_scope');
  const canAllow =
    (safety.status === 'review' || safety.status === 'blocked') &&
    !safety.reasons.includes('source') &&
    !safety.reasons.includes('pending');
  return (
    <aside className="mcp-safety" data-status={safety.status} aria-live="polite">
      <strong>{t(`mcp_safety.${safety.status}`)}</strong>
      {safety.reasons.length > 0 && (
        <ul>
          {safety.reasons.map((reason) => (
            <li key={reason}>{t(`mcp_safety.reason.${reason}`)}</li>
          ))}
        </ul>
      )}
      <p>{scope}</p>
      {canAllow && confirming && <p>{t('mcp_safety.confirm')}</p>}
      {(approved || canAllow) && (
        <div className="mcp-safety-actions">
          {approved ? (
            <button
              type="button"
              className="button secondary"
              disabled={disabled || saving}
              onClick={() => update(false)}
            >
              {t('mcp_safety.revoke')}
            </button>
          ) : confirming ? (
            <>
              <button
                type="button"
                className="button secondary"
                disabled={saving}
                onClick={() => setConfirming(false)}
              >
                {t('mcp_safety.keep')}
              </button>
              <button
                type="button"
                className="button secondary"
                disabled={disabled || saving}
                onClick={() => update(true)}
              >
                {t('mcp_safety.allow')}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="button secondary"
              disabled={disabled}
              onClick={() => setConfirming(true)}
            >
              {t('mcp_safety.check')}
            </button>
          )}
        </div>
      )}
    </aside>
  );
}
