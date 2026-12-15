import { RefreshCw } from 'lucide-react';
import { useEffect } from 'react';
import { t, useLanguage } from '../../i18n/i18n';
import { useTrial } from '../trial/context';

const reloadKey = 'pufu-editor-load-retry';
export function clearPufuEditorLoadRetry() {
  try {
    window.sessionStorage.removeItem(reloadKey);
  } catch {
    // ストレージを使えない環境でもエディターの表示を妨げない。
  }
}
export default function PufuEditorLoadError() {
  useLanguage();
  const trial = useTrial();
  useEffect(() => {
    // 試用中の編集はページ内にしかないので、自動再読み込みで破棄しない。
    if (trial || navigator.onLine === false) return;
    try {
      const href = window.location.href;
      if (window.sessionStorage.getItem(reloadKey) === href) return;
      // 古いアプリが参照するファイルを取得し直す。再失敗しても再読込を繰り返さない。
      window.sessionStorage.setItem(reloadKey, href);
      window.location.reload();
    } catch {
      // 自動復帰できない場合は、画面内の再読み込みボタンを使えるようにする。
    }
  }, [trial]);
  return (
    <div className="empty-state" role="alert">
      <h2>{t('ui.pufu_editor_load_error.could_not_load_the_editor')}</h2>
      <p>
        {trial
          ? t('trial.editor_reload')
          : t('ui.pufu_editor_load_error.your_pufu_is_saved_reload_the_page_and_try')}
      </p>
      <button className="button secondary" onClick={() => window.location.reload()}>
        <RefreshCw size={17} aria-hidden="true" />
        {t('ui.pufu_editor_load_error.reload_page')}
      </button>
    </div>
  );
}
