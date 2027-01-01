import { useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { inPlaceOfPage, windowsOver } from './windowSteps';

/** The state of a game's address when it was picked from the page of every game. */
export const FROM_CHOOSE = { from: 'choose' } as const;

/** Leaves the game for the page it was picked on: every game with its place kept, else home. */
export function useLeaveGame(): () => void {
  const navigate = useNavigate();
  const { state } = useLocation() as { state: Partial<typeof FROM_CHOOSE> | null };
  const picked = state?.from === FROM_CHOOSE.from;
  // A second tap before the page changes would go one page further back.
  const leftRef = useRef(false);
  return useCallback(() => {
    if (leftRef.current) return;
    leftRef.current = true;
    if (picked) void navigate(-1 - windowsOver());
    else inPlaceOfPage(() => void navigate('/', { replace: true }));
  }, [navigate, picked]);
}
