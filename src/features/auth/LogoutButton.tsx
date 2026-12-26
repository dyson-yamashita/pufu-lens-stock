import { LogOut } from 'lucide-react';
import { useState } from 'react';
import type { User } from '../../../shared/domain';
import { FormError } from '../../components/FormError';
import { Modal } from '../../components/Modal';
import { applicationError, t } from '../../i18n/i18n';
import { send } from '../../lib/api';
import './accounts.css';

export default function LogoutButton({
  user,
  multiple,
  icon = false,
  disabled = false,
  onLogout,
  onError,
}: {
  user: User;
  multiple: boolean;
  icon?: boolean;
  disabled?: boolean;
  onLogout: () => void;
  onError: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const title = t('ui.app.sign_out');
  async function logout(all: boolean) {
    setBusy(true);
    setError('');
    try {
      await send(all ? '/api/v1/logout?scope=all' : '/api/v1/logout');
      if (multiple) window.location.replace('/');
      else onLogout();
    } catch (caught) {
      const message = applicationError((caught as Error).message);
      if (multiple) setError(message);
      else onError(message);
      setBusy(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className={icon ? 'icon-button' : 'text-button onboarding-logout'}
        disabled={disabled || busy}
        aria-label={title}
        title={title}
        aria-haspopup={multiple ? 'dialog' : undefined}
        onClick={() => {
          if (multiple) setOpen(true);
          else void logout(false);
        }}
      >
        {icon ? <LogOut size={17} /> : title}
      </button>
      {open && (
        <Modal
          title={title}
          onClose={() => {
            if (!busy) {
              setOpen(false);
              setError('');
            }
          }}
        >
          <div className="logout-options">
            <strong>
              {user.name || t('accounts.pending')} · {user.id.slice(0, 8)}
            </strong>
            <p>{t('accounts.logoutHint')}</p>
            <button
              type="button"
              className="button primary"
              disabled={busy}
              onClick={() => void logout(false)}
            >
              {t('accounts.signOutCurrent')}
            </button>
            <button
              type="button"
              className="button secondary"
              disabled={busy}
              onClick={() => void logout(true)}
            >
              {t('accounts.signOutAll')}
            </button>
            <FormError error={error} />
          </div>
        </Modal>
      )}
    </>
  );
}
