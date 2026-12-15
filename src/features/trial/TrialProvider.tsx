import { useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { blockApiForTrial } from '../../lib/api';
import { TrialContext, trialHref } from './context';
import { createTrialData } from './data';
import './trial.css';

export default function TrialProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0);
  const [data, setData] = useState<ReturnType<typeof createTrialData>>();
  // 初期の設定・本人照会は完了済み。子の最初の描画より先に通信を止める。
  useLayoutEffect(() => {
    blockApiForTrial();
    setData(createTrialData());
  }, []);
  const trial = useMemo(
    () =>
      data && {
        ...data,
        reset() {
          window.history.replaceState(null, '', trialHref);
          setData(createTrialData());
          setVersion((current) => current + 1);
          window.scrollTo(0, 0);
        },
      },
    [data],
  );
  if (!trial) return null;
  return (
    <TrialContext.Provider key={version} value={trial}>
      {children}
    </TrialContext.Provider>
  );
}
