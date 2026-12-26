import { ArrowRightLeft, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Config } from '../../../shared/domain';
import { applicationError, t } from '../../i18n/i18n';
import { send } from '../../lib/api';
import './accounts.css';

type Account = { id: string; name: string };
export default function AccountSwitcher({
  config,
  profile = false,
  disabled = false,
}: {
  config: Config;
  profile?: boolean;
  disabled?: boolean;
}) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [signOut, setSignOut] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!config.hasSavedAccounts) return;
    let active = true;
    send<{ accounts: Account[] }>('/api/auth/accounts')
      .then((data) => {
        if (active) setAccounts(data.accounts);
      })
      .catch((e) => {
        if (active) setError(applicationError(e.message));
      });
    return () => {
      active = false;
    };
  }, [config.hasSavedAccounts]);

  async function select(id?: string) {
    setBusy(true);
    setError('');
    try {
      if (id) {
        const { redirect_to } = await send<{ redirect_to: string | null }>('/api/auth/switch', {
          account_id: id,
          sign_out: signOut,
        });
        window.location.replace(redirect_to ?? '/');
      } else {
        const { url } = await send<{ url: string }>('/api/v1/accounts/add');
        window.location.assign(url);
      }
    } catch (e) {
      setError(applicationError((e as Error).message));
      setBusy(false);
    }
  }
  const add = profile && config.googleConfigured;
  if (!accounts.length && !add && !error) return null;
  return (
    <section className="account-switcher" aria-label={t('accounts.title')}>
      <h3>{t('accounts.title')}</h3>
      {accounts.map(({ id, name }) => (
        <button
          type="button"
          className="button secondary"
          key={id}
          disabled={busy || disabled}
          onClick={() => select(id)}
        >
          <ArrowRightLeft size={16} aria-hidden="true" />
          <span>
            {name || t('accounts.pending')} · {id.slice(0, 8)}
          </span>
        </button>
      ))}
      {profile && accounts.length > 0 && (
        <label>
          <input
            type="checkbox"
            checked={signOut}
            disabled={busy || disabled}
            onChange={(e) => setSignOut(e.target.checked)}
          />
          {t('accounts.signOutCurrent')}
        </label>
      )}
      {add &&
        (accounts.length < 4 ? (
          <button
            type="button"
            className="button secondary"
            disabled={busy || disabled}
            onClick={() => select()}
          >
            <UserPlus size={16} aria-hidden="true" />
            {t('accounts.add')}
          </button>
        ) : (
          <p>{t('accounts.limit')}</p>
        ))}
      {profile && <p className="profile-hint">{t('accounts.hint')}</p>}
      {disabled && profile && <p>{t('accounts.unsaved')}</p>}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </section>
  );
}
