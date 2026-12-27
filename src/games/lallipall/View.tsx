/**
 * Lallipall (ADR 0007, 0008): a grinning ball is pulled back and let go, bounces, and knocks crates down
 * in three places. The view holds the live 3D, and what is played on it takes turns: the round, a game
 * for two, a cleared track by itself, and the hats.
 */
import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { flyersOf, FRIENDS, type Flyer } from '../../engine/lallipall';
import { useGameLoop } from '../../hooks/useGameLoop';
import { useTranslation } from '../../i18n/useTranslation';
import type { LallipallProblem } from '../../types/game';
import { useGameStore } from '../../stores/gameStore';
import type { GameViewProps } from '../registry';
import { Duel } from './Duel';
import { Hats } from './Hats';
import type { Act, OnField } from './act';
import type { Match } from './play';
import { Solo } from './Solo';
import { TrackPage } from './TrackPage';
import { Round } from './Round';
import { fetchCalls } from './sounds';
import { useField } from './useField';
import { usePortraits } from './usePortraits';
import './lallipall.css';

const Powers = lazy(() => import('./Powers').then((one) => ({ default: one.Powers })));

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
  const [at, setAt] = useState<'round' | 'two' | 'hats' | 'tracks' | 'draft'>(() =>
    new URLSearchParams(window.location.search).has('proov') ? 'draft' : 'round',
  );
  /** The track played again from the page of them. */
  const [solo, setSolo] = useState<string | null>(null);
  const actRef = useRef<Act | null>(null);
  const { holderRef, fieldRef, status, made, calm } = useField(actRef);
  const ball = useGameStore((state) => state.activeLearnerProfile.ball);
  const flyers = useMemo<readonly Flyer[]>(
    () => (at === 'draft' ? ['lalli', ...FRIENDS] : flyersOf(ball)),
    [at, ball],
  );
  const portraits = usePortraits({ fieldRef, made, flyers, hat: ball.hat }, at === 'hats');

  useEffect(fetchCalls, []);
  // The page of tracks covers the field, which rests meanwhile.
  const isCovered = at === 'tracks' && !solo;
  useGameLoop(status === 'ready' && !paused && !isCovered, (dt) => {
    actRef.current?.onFrame?.(dt);
    fieldRef.current?.frame(dt);
  });

  const common: OnField = {
    fieldRef,
    actRef,
    made,
    paused,
    calm,
    soundEnabled,
    hat: ball.hat,
    flyers,
    portraits,
  };
  const matchRef = useRef<Match | null>(null);
  const leave = () => {
    matchRef.current = null;
    setAt('round');
  };
  const leaveDraft = () => {
    // The next round is a new view, which looks at the address again.
    const address = new URL(window.location.href);
    address.searchParams.delete('proov');
    window.history.replaceState(window.history.state, '', address);
    leave();
  };
  const isOver = at !== 'round' && (at !== 'draft' || status === 'ready');
  return (
    // All but the round lies over the game's bar, since each has a way out of its own.
    <div
      data-testid="lallipall"
      data-at={at}
      className={`lalli absolute inset-0 isolate overflow-clip ${isOver ? 'z-30' : ''}`}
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
          onTracks={() => setAt('tracks')}
        />
      )}
      {status === 'ready' && at === 'draft' && (
        <Suspense fallback={null}>
          <Powers {...common} onQuit={leaveDraft} />
        </Suspense>
      )}
      {status === 'ready' && at === 'two' && (
        <Duel {...common} matchRef={matchRef} onQuit={leave} />
      )}
      {status === 'ready' && at === 'tracks' && solo && (
        <Solo key={solo} {...common} id={solo} onPick={setSolo} />
      )}
      {status === 'ready' && at === 'tracks' && !solo && (
        <TrackPage
          soundEnabled={soundEnabled}
          portraits={portraits}
          onPick={setSolo}
          onQuit={leave}
        />
      )}
      {status === 'ready' && at === 'hats' && <Hats {...common} onQuit={leave} />}
    </div>
  );
};
