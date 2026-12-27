/**
 * Right answers in a row, one line at the play area's top edge from the third
 * on (board 3A frame 4). It fades by itself and never covers the task: `WorldFrame` says how far
 * down that goes.
 */

import React from 'react';
import { COUNTS_AS_ROUND } from '../engine/climb';
import { usePlaySessionStore } from '../stores/playSessionStore';
import { STREAK_LINE_FROM } from '../hooks/useAnswerHandler';
import { useTranslation } from '../i18n/useTranslation';
import { useProfileText } from '../hooks/useProfileText';

interface StreakLineProps {
  /** Over a game's picture the line has a ground of its own. */
  overPicture?: boolean;
}

export const StreakLine: React.FC<StreakLineProps> = ({ overPicture = false }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const streak = usePlaySessionStore((state) => state.currentStreak);
  const playing = usePlaySessionStore((state) => state.round?.status === 'playing');
  /** The answer with which an endless game became one of the path's three. */
  const counted = usePlaySessionStore(
    ({ climb, pathResult, currentStreak }) =>
      pathResult !== null && climb?.right === COUNTS_AS_ROUND && currentStreak > 0,
  );
  // The live region stays mounted so a screen reader hears each new count.
  return (
    <div
      role="status"
      className="pointer-events-none absolute inset-x-0 top-[calc(var(--bar,0px)+var(--task-foot,0px)+0.25rem)] z-10 text-center text-sm font-semibold text-star"
    >
      {playing && (counted || streak >= STREAK_LINE_FROM) && (
        <p
          key={streak}
          data-testid="streak-line"
          className={`streak-line ${overPicture ? 'mx-auto w-fit rounded-full bg-surface px-3 py-0.5' : ''}`}
        >
          {counted
            ? formatText(t.endless.counted)
            : formatText(t.feedback.streakLine).replace('{count}', String(streak))}
        </p>
      )}
    </div>
  );
};
