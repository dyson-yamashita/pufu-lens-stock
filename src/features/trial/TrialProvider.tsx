import { useMemo, useState, type ReactNode } from 'react';
import { TrialContext, trialHref } from './context';
import { createTrialData } from './data';
import './trial.css';

// Only data and component lifetime change. Both modes mount the same App and router.
export default function TrialProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0);
  const [data, setData] = useState(createTrialData);
  const trial = useMemo(
    () => ({
      ...data,
      reset() {
        window.history.replaceState(null, '', trialHref);
        setData(createTrialData());
        setVersion((current) => current + 1);
        window.scrollTo(0, 0);
      },
    }),
    [data],
  );
  return (
    <TrialContext.Provider key={version} value={trial}>
      {children}
    </TrialContext.Provider>
  );
}
