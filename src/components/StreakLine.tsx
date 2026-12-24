/**
 * Right answers in a row, one line at the play area's top edge from the third
 * on (board 3A frame 4). It fades by itself and never covers the task.
 */

import React from 'react';
import { usePlaySessionStore } from '../stores/playSessionStore';
import { STREAK_LINE_FROM } from '../hooks/useAnswerHandler';
import { useTranslation } from '../i18n/useTranslation';
import { useProfileText } from '../hooks/useProfileText';
import type { GameConfig } from '../types/game';

const FREE = 'top-[calc(var(--bar,0px)+0.25rem)]';
const UNDER =
  'top-[calc(var(--bar,0px)+4.75rem)] md:top-[calc(var(--bar,0px)+6.5rem)] low:top-[calc(var(--bar,0px)+4.75rem)]';
/** As `isLow` in `world/fit.ts`, with the bar. */
const FREE_SIDEWAYS =
  '[@media(orientation:landscape)_and_(max-height:519px)]:top-[calc(var(--bar,0px)+0.25rem)]';
/** Under a prompt with a second row, which stand side by side on a low screen. */
const UNDER_TWO =
  'top-[calc(var(--bar,0px)+8.5rem)] [@media(orientation:landscape)_and_(max-height:519px)]:top-[calc(var(--bar,0px)+4.75rem)]';

interface StreakLineProps {
  /** Over a game's picture the line has a ground of its own. */
  overPicture?: boolean;
  /** Whether the game leaves the top edge free; where its prompt is there, the line comes under it. */
  promptLow?: GameConfig['promptLow'];
}

export const StreakLine: React.FC<StreakLineProps> = ({
  overPicture = false,
  promptLow = false,
}) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const streak = usePlaySessionStore((state) => state.currentStreak);
  const playing = usePlaySessionStore((state) => state.round?.status === 'playing');
  // The live region stays mounted so a screen reader hears each new count.
  return (
    <div
      role="status"
      className={`pointer-events-none absolute inset-x-0 z-10 text-center text-sm font-semibold text-star ${promptLow === true ? FREE : promptLow === 'two-rows' ? UNDER_TWO : UNDER} ${promptLow === 'sideways' ? FREE_SIDEWAYS : ''}`}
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
