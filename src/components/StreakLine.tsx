/**
 * Right answers in a row, one line at the play area's top edge from the third
 * on (board 3A frame 4). It fades by itself and never covers the task.
 */

import React from 'react';
import { usePlaySessionStore } from '../stores/playSessionStore';
import { STREAK_LINE_FROM } from '../hooks/useAnswerHandler';
import { useTranslation } from '../i18n/useTranslation';
import { useProfileText } from '../hooks/useProfileText';

interface StreakLineProps {
  /** Over a game's picture the line has a ground of its own. */
  overPicture?: boolean;
  /** Where the game's prompt has the top edge, the line comes under it. */
  underPrompt?: boolean;
}

export const StreakLine: React.FC<StreakLineProps> = ({
  overPicture = false,
  underPrompt = false,
}) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const streak = usePlaySessionStore((state) => state.currentStreak);
  const playing = usePlaySessionStore((state) => state.round?.status === 'playing');
  // The live region stays mounted so a screen reader hears each new count.
  return (
    <div
      role="status"
      className={`pointer-events-none absolute inset-x-0 z-10 text-center text-sm font-semibold text-star ${underPrompt ? 'top-[calc(var(--bar,0px)+4.75rem)]' : 'top-[calc(var(--bar,0px)+0.25rem)]'}`}
    >
      {playing && streak >= STREAK_LINE_FROM && (
        <p
          key={streak}
          data-testid="streak-line"
          className={`streak-line ${overPicture ? 'mx-auto w-fit rounded-full bg-surface px-3 py-0.5' : ''}`}
        >
          {formatText(t.feedback.streakLine).replace('{count}', String(streak))}
        </p>
      )}
    </div>
  );
};
