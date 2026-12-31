/**
 * Lallipall (ADR 0007, 0008): a grinning ball is pulled back and let go, bounces, and knocks crates down
 * in three places. The child climbs sixty tracks on a map, for up to three stars each, and a cleared level
 * brings a crate. The view holds the live 3D, which the map covers; two can play on it, and he tries on hats.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowRight, Loader2 } from 'lucide-react';
import { firstOf, withOpened } from '../../engine/lallipall';
import { passStart } from '../../stores/passedStart';
import { useLeaveGame } from '../../features/routing/useLeaveGame';
import { useGameLoop } from '../../hooks/useGameLoop';
import { fillPath } from '../../hooks/useRoundFlow';
import { useTranslation } from '../../i18n/useTranslation';
import { isNewHere } from '../../meta/newHere';
import { stageOf } from '../../learner/schoolStage';
import type { LallipallProblem } from '../../types/game';
import { useGameStore } from '../../stores/gameStore';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import { FIRST_PARAM } from '../firstGame';
import type { GameViewProps } from '../registry';
import { startLevel } from '../startLevels';
import type { Act, OnField } from './act';
import { Back } from './Back';
import { afterOf, levelOf, standsOn, withMiss, withStars } from './climbUp';
import { Duel } from './Duel';
import { Hats } from './Hats';
import { LADDER } from './ladder';
import { LadderMap, type Where } from './LadderMap';
import { LadderTrack } from './LadderTrack';
import type { Match } from './play';
import { fetchCalls } from './sounds';
import { useField } from './useField';
import { usePortraits } from './usePortraits';
import { useSitting } from './useSitting';
import './lallipall.css';

interface LallipallViewProps extends Omit<GameViewProps, 'problem'> {
  problem: LallipallProblem;
}

/**
 * Seconds that one frame may move the game. The physics takes them in ticks, so where frames are slow a throw
 * keeps its pace instead of being drawn out.
 */
const LONGEST = 0.1;

export const LallipallView: React.FC<LallipallViewProps> = ({
  problem,
  onAnswer,
  soundEnabled,
  paused = false,
}) => {
  const text = useTranslation().games.lallipall;
  const onQuit = useLeaveGame();
  const [params] = useSearchParams();
  /** The first throw of a child who is new here, which stays that once it is won. */
  const [isFirst] = useState(
    () => params.has(FIRST_PARAM) && isNewHere(useGameStore.getState().activeLearnerProfile),
  );
  /** The map, a track of it by its number, or what the map leads to besides. */
  const [at, setAt] = useState<'map' | Where>(isFirst ? 0 : 'map');
  const actRef = useRef<Act | null>(null);
  const { holderRef, fieldRef, status, made } = useField(actRef);
  const ladder = useGameStore((state) => state.activeLearnerProfile.ladder);
  const changeLadder = useGameStore((state) => state.changeLadder);
  const ensurePath = useGameStore((state) => state.ensurePath);
  const starts = useGameStore((state) =>
    firstOf(startLevel(problem.type, stageOf(state.activeLearnerProfile))),
  );
  /** An older child finds the first tracks open. */
  const climb = useMemo(
    () => (starts > ladder.from ? { ...ladder, from: starts } : ladder),
    [ladder, starts],
  );
  // Only those the child can choose on the track, taken while the map still shows.
  const ahead = at === 'map' ? standsOn(climb) : at;
  const portraits = usePortraits(
    { fieldRef, made },
    typeof ahead === 'number' ? LADDER[ahead]!.choice : [],
  );
  const heldEnd = usePlaySessionStore((state) => state.heldEnd);
  // The first throw of all is not told of: it comes before there is a parent to ask.
  const sittingRef = useSitting(problem.type, typeof at === 'number' && !isFirst ? at : null);

  useEffect(fetchCalls, []);
  useGameLoop(
    status === 'ready' && !paused && at !== 'map',
    (dt) => {
      actRef.current?.onFrame?.(dt);
      fieldRef.current?.frame(dt);
    },
    LONGEST,
  );

  const common: OnField = {
    fieldRef,
    actRef,
    made,
    paused,
    soundEnabled,
    hat: ladder.hat,
    portraits,
  };
  /** Home, where the child is asked its class. */
  const goHome = () => {
    passStart(useGameStore.getState().activeLearnerId);
    onQuit();
  };
  const matchRef = useRef<Match | null>(null);
  const toMap = () => {
    if (isFirst) return onQuit();
    matchRef.current = null;
    setAt('map');
  };
  const hasField = status === 'ready' || status === 'loading';
  return (
    // It lies over the game's bar, since all of it has a way out of its own; without the field the bar is that.
    <div
      data-testid="lallipall"
      className={`lalli absolute inset-0 isolate overflow-clip ${hasField ? 'z-30' : ''}`}
    >
      <div ref={holderRef} className="absolute inset-0" />
      {status === 'loading' && (
        <Loader2 className="absolute left-1/2 top-1/3 -ml-6 animate-spin text-ink" size={48} />
      )}
      {!hasField && (
        <div className="absolute inset-0 grid place-items-center p-6">
          <div role="alert" className="ui-card flex max-w-sm flex-col items-center gap-4 p-6">
            <p className="text-center text-xl font-bold">
              {status === 'cannot' ? text.noWebgl : text.notHere}
            </p>
            {status === 'missed' && (
              // A browser may remember that a file did not come, so the page is opened anew.
              <button
                type="button"
                className={`ui-btn ${isFirst ? '' : 'ui-btn-primary'}`}
                onClick={() => window.location.reload()}
              >
                {text.tryAgain}
              </button>
            )}
            {isFirst && (
              <button type="button" className="ui-btn ui-btn-primary" onClick={goHome}>
                {text.goOn}
                <ArrowRight size={24} strokeWidth={3} aria-hidden />
              </button>
            )}
          </div>
        </div>
      )}
      {hasField && at === 'map' && (
        <LadderMap climb={climb} soundEnabled={soundEnabled} onGo={setAt} onQuit={onQuit} />
      )}
      {/* Until the field is there, or there again, the way back is. */}
      {status === 'loading' && at !== 'map' && (
        <div className="lalli-top">
          <Back onClick={toMap} home={isFirst} />
        </div>
      )}
      {status === 'ready' && typeof at === 'number' && (
        <LadderTrack
          key={at}
          {...common}
          at={at}
          climb={climb}
          hasEnd={heldEnd !== null}
          isFirstOfAll={isFirst}
          sittingRef={sittingRef}
          onWon={(stars) => {
            if (isFirst) {
              // It is no round, so no end screen waits for it, but it is the first of the child's three games.
              ensurePath();
              fillPath(problem.type, null);
            }
            changeLadder((old) => withStars(old, at, stars));
            if (!isFirst) onAnswer(true);
          }}
          onMissed={() => changeLadder((old) => withMiss(old, at))}
          onOpen={() => changeLadder((old) => withOpened(old, levelOf(at)))}
          onOn={(from) => {
            if (isFirst) return goHome();
            if (from === 'card' && usePlaySessionStore.getState().showHeldEnd()) return;
            setAt(afterOf(climb, at) ?? at);
          }}
          onMap={toMap}
        />
      )}
      {status === 'ready' && at === 'two' && (
        <Duel {...common} matchRef={matchRef} onQuit={toMap} />
      )}
      {status === 'ready' && at === 'hats' && <Hats {...common} onQuit={toMap} />}
    </div>
  );
};
