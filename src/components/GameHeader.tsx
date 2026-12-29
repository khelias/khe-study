/**
 * The game's one bar, the same on every width: pause, how far the round is and its lives. The way
 * home, level, sound and the rest are behind the pause; the score waits for the round's end.
 */

import React, { useState } from 'react';
import { Sign } from './shared/Sign';
import { useTranslation } from '../i18n/useTranslation';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useProfileText } from '../hooks/useProfileText';
import { isTimedRound, ROUND_LIVES, roundHasLives, type RoundState } from '../engine/round';
import { gameTitle } from '../features/menu/gameTitle';
import type { GameHeaderObjective } from '../types/game';
import { usePlaySessionStore } from '../stores/playSessionStore';
import { fill } from '../utils/fill';
import { Thing } from './pictures/Thing';

interface GameHeaderProps {
  stars: number;
  /** The round being played: how far it is and its lives. */
  round: RoundState | null;
  gameType: string;
  sessionObjective?: GameHeaderObjective | null;
  onMenuClick: () => void;
}

/** More tasks than this are a strip instead of a dot each. */
const MOST_DOTS = 10;

export const GameHeader: React.FC<GameHeaderProps> = ({
  stars,
  round,
  gameType,
  sessionObjective,
  onMenuClick,
}) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const roomForStars = useMediaQuery('(min-width: 480px)');

  const climb = usePlaySessionStore((state) => state.climb);
  const toBeat = usePlaySessionStore((state) => state.best?.before ?? 0);
  const points = climb && {
    label: formatText(t.endless.points),
    value: String(climb.points),
    // The strip fills up to the child's own best.
    percent: toBeat > 0 ? (climb.points / toBeat) * 100 : null,
    ariaLabel:
      toBeat > 0
        ? formatText(fill(t.endless.pointsOf, { count: climb.points, best: toBeat }))
        : undefined,
  };
  const counted =
    !climb && round && round.spec.size > 1 && !isTimedRound(round.spec)
      ? { done: round.progress, size: round.spec.size }
      : null;
  const dots = !sessionObjective && counted && counted.size <= MOST_DOTS ? counted : null;
  const goal =
    points ??
    sessionObjective ??
    (counted && {
      label: formatText(t.gameScreen.roundLabel),
      value: `${counted.done}/${counted.size}`,
      percent: (counted.done / counted.size) * 100,
      ariaLabel: undefined,
    });

  // Where nothing costs one, hearts would only ask what they are for.
  const lives = round && roundHasLives(round.spec) && !round.spec.safe ? round.lives : null;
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
      className="game-bar relative z-20 mx-auto flex w-full shrink-0 items-center gap-2 pb-1 pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] pt-[calc(0.5rem+env(safe-area-inset-top))]"
    >
      <button
        type="button"
        onClick={onMenuClick}
        aria-label={formatText(t.menu.settings)}
        className="ui-icon-btn shrink-0"
      >
        <Sign name="pause" size={22} />
      </button>

      <div
        data-star-counter={roomForStars ? undefined : ''}
        className="flex min-w-0 flex-1 justify-center"
      >
        {goal ? (
          <div
            data-testid="round-goal"
            className="bar-pill flex h-12 min-w-0 max-w-full items-center gap-2 rounded-full bg-surface px-3.5 tablet:h-16 tablet:px-5"
          >
            <span className="sr-only">{goal.ariaLabel ?? `${goal.label} ${goal.value}`}</span>
            {dots ? (
              <span aria-hidden className="flex min-w-0 items-center gap-1 sm:gap-1.5">
                {Array.from({ length: dots.size }, (_, i) => (
                  <span
                    key={i}
                    data-dot
                    className={`aspect-square w-2.5 min-w-0 shrink rounded-full sm:w-3 tablet:w-4 ${i < dots.done ? 'bg-study' : i === dots.done ? 'bg-sun' : 'bg-rule'}`}
                  />
                ))}
              </span>
            ) : (
              <>
                <span
                  aria-hidden
                  className="shrink-0 text-lg font-bold tabular-nums tablet:text-2xl"
                >
                  {goal.value}
                </span>
                {goal.percent !== null && (
                  <span
                    aria-hidden
                    className="h-2.5 w-16 min-w-6 shrink overflow-hidden rounded-full bg-rule sm:w-36"
                  >
                    <span
                      className={`block h-full rounded-full transition-[width] duration-500 ease-out ${climb && goal.percent > 100 ? 'bg-sun' : 'bg-study'}`}
                      style={{ width: `${Math.max(0, Math.min(100, goal.percent))}%` }}
                    />
                  </span>
                )}
              </>
            )}
          </div>
        ) : (
          <span className="bar-pill flex h-12 min-w-0 items-center rounded-full bg-surface px-2.5 text-[15px] font-bold sm:px-3.5 sm:text-lg tablet:h-16 tablet:px-5 tablet:text-2xl">
            <span className="truncate">{formatText(gameTitle(t, gameType))}</span>
          </span>
        )}
      </div>

      {lives !== null && (
        <div
          data-testid="round-lives"
          role="img"
          aria-label={formatText(t.gameScreen.roundLives).replace('{count}', String(lives))}
          className={`bar-pill flex h-12 shrink-0 items-center rounded-full bg-surface px-2 tablet:h-16 tablet:px-4 ${lives === 1 ? 'lives-last' : ''}`}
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
          className="bar-pill flex h-12 shrink-0 items-center gap-1 rounded-full bg-surface pl-2 pr-4 text-lg font-bold tabular-nums tablet:h-16 tablet:pl-3 tablet:pr-5 tablet:text-2xl"
        >
          <Thing name="star-gold" size={30} />
          {stars}
        </div>
      )}
    </div>
  );
};
