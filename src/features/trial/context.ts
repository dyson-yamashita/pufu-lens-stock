import { createContext, useContext } from 'react';
import type { createTrialData } from './data';

export const trialHref = '?trial=1#questions/meeting';

type Trial = ReturnType<typeof createTrialData> & { reset: () => void };
export const TrialContext = createContext<Trial | null>(null);
export function useTrial() {
  return useContext(TrialContext);
}
