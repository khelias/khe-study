/**
 * Lallipall (ADR 0007, 0008): a grinning ball is pulled back and let go, bounces, and knocks crates down
 * in three places. The view holds the live 3D, and what is played on it takes turns: the round, a game
 * for two, and the hats.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useGameLoop } from '../../hooks/useGameLoop';
import { useTranslation } from '../../i18n/useTranslation';
import type { LallipallProblem } from '../../types/game';
import { useGameStore } from '../../stores/gameStore';
import type { GameViewProps } from '../registry';
import { Duel } from './Duel';
import { Hats } from './Hats';
import type { Act, OnField } from './act';
import type { Match } from './play';
import { Round } from './Round';
import { fetchCalls } from './sounds';
import { useField } from './useField';
import './lallipall.css';

interface LallipallViewProps extends Omit<GameViewProps, 'problem'> {
  problem: LallipallProblem;
  stars?: number;
  spendStars?: (count: number) => boolean;
}

export const LallipallView: React.FC<LallipallViewProps> = ({
  problem,
  onAnswer,
  soundEnabled,
  stars = 0,
  spendStars,
  paused = false,
}) => {
  const text = useTranslation().games.lallipall;
  const [at, setAt] = useState<'round' | 'two' | 'hats'>('round');
  const actRef = useRef<Act | null>(null);
  const { holderRef, fieldRef, status, made, calm } = useField(actRef);
  const hat = useGameStore((state) => state.activeLearnerProfile.ball.hat);

  useEffect(fetchCalls, []);
  useGameLoop(status === 'ready' && !paused, (dt) => {
    actRef.current?.onFrame?.(dt);
    fieldRef.current?.frame(dt);
  });

  const common: OnField = { fieldRef, actRef, made, paused, calm, soundEnabled, hat };
  const matchRef = useRef<Match | null>(null);
  const leave = () => {
    matchRef.current = null;
    setAt('round');
  };
  return (
    // The hats and the game for two lie over the game's bar, since each has a way out of its own.
    <div
      data-testid="lallipall"
      data-at={at}
      className={`lalli absolute inset-0 isolate overflow-clip ${at === 'round' ? '' : 'z-30'}`}
    >
      <div ref={holderRef} className="absolute inset-0" />
      {status === 'loading' && (
        <Loader2 className="absolute left-1/2 top-1/3 -ml-6 animate-spin text-ink" size={48} />
      )}
      {(status === 'cannot' || status === 'missed') && (
        <div className="absolute inset-0 grid place-items-center p-6">
          <div role="alert" className="ui-card flex max-w-sm flex-col items-center gap-4 p-6">
            <p className="text-center text-xl font-bold">
              {status === 'cannot' ? text.noWebgl : text.notHere}
            </p>
            {status === 'missed' && (
              // A browser may remember that a file did not come, so the page is opened anew.
              <button
                type="button"
                className="ui-btn ui-btn-primary"
                onClick={() => window.location.reload()}
              >
                {text.tryAgain}
              </button>
            )}
          </div>
        </div>
      )}
      {status === 'ready' && at === 'round' && (
        <Round
          {...common}
          problem={problem}
          onAnswer={onAnswer}
          stars={stars}
          spendStars={spendStars}
          onTwo={() => setAt('two')}
          onHats={() => setAt('hats')}
        />
      )}
      {status === 'ready' && at === 'two' && (
        <Duel {...common} matchRef={matchRef} onQuit={leave} />
      )}
      {status === 'ready' && at === 'hats' && <Hats {...common} onQuit={leave} />}
    </div>
  );
};
