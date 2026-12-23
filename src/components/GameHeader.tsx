/**
 * The game's one bar, the same on every width: the way home, how far the round is, its lives and
 * the game menu. Level, sound and the rest are in the menu; the score waits for the round's end.
 */

import React, { useState } from 'react';
import { Home, Menu } from 'lucide-react';
import { useTranslation } from '../i18n/useTranslation';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useProfileText } from '../hooks/useProfileText';
import { GAME_CONFIG } from '../games/data';
import { isTimedRound, ROUND_LIVES, roundHasLives, type RoundState } from '../engine/round';
import { gameTitle } from '../features/menu/gameTitle';
import type { GameHeaderObjective } from '../types/game';
import { Thing } from './pictures/Thing';

interface GameHeaderProps {
  stars: number;
  /** The round being played: how far it is and its lives. */
  round: RoundState | null;
  gameType: string;
  sessionObjective?: GameHeaderObjective | null;
  onReturnToMenu: () => void;
  onMenuClick: () => void;
}

/** More tasks than this are a strip instead of a dot each. */
const MOST_DOTS = 10;

export const GameHeader: React.FC<GameHeaderProps> = ({
  stars,
  round,
  gameType,
  sessionObjective,
  onReturnToMenu,
  onMenuClick,
}) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const roomForStars = useMediaQuery('(min-width: 480px)');

  const counted =
    round &&
    round.spec.size > 1 &&
    !isTimedRound(round.spec) &&
    GAME_CONFIG[gameType]?.stage !== 'raft'
      ? { done: round.progress, size: round.spec.size }
      : null;
  const dots = !sessionObjective && counted && counted.size <= MOST_DOTS ? counted : null;
  const goal =
    sessionObjective ??
    (counted && {
      label: formatText(t.gameScreen.roundLabel),
      value: `${counted.done}/${counted.size}`,
      percent: (counted.done / counted.size) * 100,
      ariaLabel: undefined,
    });

  const lives = round && roundHasLives(round.spec) ? round.lives : null;
  // The heart that just emptied pulses once; a gained life does not.
  const [livesSeen, setLivesSeen] = useState(lives);
  const [lostHeart, setLostHeart] = useState<number | null>(null);
  if (livesSeen !== lives) {
    setLivesSeen(lives);
    setLostHeart(lives !== null && livesSeen !== null && lives < livesSeen ? lives : null);
  }

  return (
    <div
      data-testid="game-bar"
      className="game-bar relative z-20 mx-auto flex w-full max-w-5xl shrink-0 items-center gap-2 pb-1 pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] pt-[calc(0.5rem+env(safe-area-inset-top))]"
    >
      <button
        type="button"
        onClick={onReturnToMenu}
        aria-label={formatText(t.gameScreen.returnToMenu)}
        className="ui-icon-btn shrink-0"
      >
        <Home size={22} strokeWidth={2.5} aria-hidden />
      </button>

      <div
        data-star-counter={roomForStars ? undefined : ''}
        className="flex min-w-0 flex-1 justify-center"
      >
        {goal ? (
          <div
            data-testid="round-goal"
            className="flex h-12 min-w-0 max-w-full items-center gap-2 rounded-full bg-surface px-3.5"
          >
            <span className="sr-only">{goal.ariaLabel ?? `${goal.label} ${goal.value}`}</span>
            {dots ? (
              <span aria-hidden className="flex min-w-0 items-center gap-1 sm:gap-1.5">
                {Array.from({ length: dots.size }, (_, i) => (
                  <span
                    key={i}
                    data-dot
                    className={`aspect-square w-2.5 min-w-0 shrink rounded-full sm:w-3 ${i < dots.done ? 'bg-study' : i === dots.done ? 'bg-sun' : 'bg-rule'}`}
                  />
                ))}
              </span>
            ) : (
              <>
                <span aria-hidden className="shrink-0 text-lg font-bold tabular-nums">
                  {goal.value}
                </span>
                <span
                  aria-hidden
                  className="h-2.5 w-16 min-w-6 shrink overflow-hidden rounded-full bg-rule sm:w-36"
                >
                  <span
                    className="block h-full rounded-full bg-study transition-[width] duration-500 ease-out"
                    style={{ width: `${Math.max(0, Math.min(100, goal.percent))}%` }}
                  />
                </span>
              </>
            )}
          </div>
        ) : (
          <span className="flex h-12 min-w-0 items-center rounded-full bg-surface px-3.5 text-base font-bold sm:text-lg">
            <span className="truncate">{formatText(gameTitle(t, gameType))}</span>
          </span>
        )}
      </div>

      {lives !== null && (
        <div
          data-testid="round-lives"
          role="img"
          aria-label={formatText(t.gameScreen.roundLives).replace('{count}', String(lives))}
          className={`flex h-12 shrink-0 items-center rounded-full bg-surface px-2 ${lives === 1 ? 'lives-last' : ''}`}
        >
          {Array.from({ length: ROUND_LIVES }, (_, i) => {
            const justLost = lostHeart === i;
            return (
              <span
                key={justLost ? `${i}-lost` : i}
                data-heart={i < lives ? 'full' : 'empty'}
                className={justLost ? 'heart-lost' : undefined}
                onAnimationEnd={justLost ? () => setLostHeart(null) : undefined}
              >
                <Thing name={i < lives ? 'heart-full' : 'heart-empty'} size={26} />
              </span>
            );
          })}
        </div>
      )}

      {roomForStars && (
        <div
          data-star-counter=""
          role="img"
          aria-label={`${formatText(t.menu.stars)} ${stars}`}
          className="flex h-12 shrink-0 items-center gap-1 rounded-full bg-surface pl-2 pr-4 text-lg font-bold tabular-nums"
        >
          <Thing name="star-gold" size={30} />
          {stars}
        </div>
      )}

      <button
        type="button"
        onClick={onMenuClick}
        aria-label={formatText(t.menu.settings)}
        className="ui-icon-btn shrink-0"
      >
        <Menu size={24} strokeWidth={2.5} aria-hidden />
      </button>
    </div>
  );
};
