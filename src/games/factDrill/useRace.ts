/** A round of Võidujooks: the race (`engine/race.ts`), its clock, and whom the child meets next. */
import { useEffect, useRef, useState } from 'react';
import { playMoment, playSound } from '../../engine/audio';
import {
  answerFact,
  factName,
  firstRung,
  isAhead,
  isLost,
  isWon,
  nextRung,
  paceOf,
  RACE_S,
  rivalAt,
  runOn,
  startRace,
  type Race,
} from '../../engine/race';
import { createRng } from '../../engine/rng';
import { useGameLoop } from '../../hooks/useGameLoop';
import { LEGACY_GAME_SKILL_IDS, stageOf } from '../../learner';
import { useGameStore } from '../../stores/gameStore';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import type { FactDrillProblem } from '../../types/game';
import type { GameViewProps } from '../registry';

/** For the stones from the left. A digit would be read as the answer itself. */
const KEYS = ['ArrowLeft', 'ArrowUp', 'ArrowRight'];

/** What React draws; where the rival is by now is painted past it. */
export interface Shown {
  race: Race;
  /** The stones the squirrel stepped on, a column for each row, and the wrong one it tried. */
  steps: number[];
  tried: number | null;
  /** The column it leapt from last; null before the first leap. */
  from: number | null;
  started: boolean;
  over: 'won' | 'lost' | null;
}

export function useRace(
  problem: FactDrillProblem,
  {
    gameType,
    ready,
    paused,
    soundEnabled,
    onAnswer,
    onTimeUp,
  }: {
    gameType: string;
    ready: boolean;
    paused: boolean;
    soundEnabled: boolean;
    onAnswer: GameViewProps['onAnswer'];
    onTimeUp?: (won: boolean) => void;
  },
  paint: (race: Race, dt: number) => void,
) {
  const skillId = LEGACY_GAME_SKILL_IDS[gameType]?.[0];
  const [rung] = useState(() => {
    const learner = useGameStore.getState().activeLearnerProfile;
    return learner.meta.races[gameType] ?? firstRung(stageOf(learner));
  });
  const [rng] = useState(() => createRng(Date.now()));
  const [shown, setShown] = useState<Shown>(() => ({
    race: startRace(problem, rung, rng),
    steps: [1],
    tried: null,
    from: null,
    started: false,
    over: null,
  }));
  /** The race as it is now, which the clock moves without a render. */
  const nowRef = useRef(shown);
  const show = (more: Partial<Shown>) => {
    nowRef.current = { ...nowRef.current, ...more };
    setShown(nowRef.current);
  };

  /** A tip lies over the sum: the rival waits, and the first stone puts it away. */
  const tip = usePlaySessionStore((state) => state.notifications.find((n) => n.type === 'tip')?.id);
  // The learner's weak facts come more often, as they were when the race began.
  const [factsKnown] = useState(() =>
    skillId
      ? useGameStore.getState().activeLearnerProfile.skillMastery[skillId]?.factsKnown
      : undefined,
  );

  const finish = (race: Race, won: boolean) => {
    show({ race, over: won ? 'won' : 'lost' });
    const next = nextRung(rung, won, race.seconds / RACE_S);
    useGameStore.getState().setRace(gameType, next);
    const { noteRace, noteRecord } = usePlaySessionStore.getState();
    noteRace({ rival: race.rival, next: rivalAt(next) });
    if (won) noteRecord(paceOf(race));
    onTimeUp?.(won);
  };

  const answer = (value: number) => {
    const { race, steps } = nowRef.current;
    const right = value === race.fact.answer;
    const next = answerFact(race, value, rng, factsKnown);
    playMoment(right ? 'right' : 'wrong', soundEnabled);
    onAnswer(right, { asked: { fact: factName(race.fact) } });
    usePlaySessionStore.getState().restartProblemTimer();
    const at = race.stones.indexOf(value);
    show(
      right
        ? { race: next, steps: [...steps, at], from: steps[race.leaps] ?? null }
        : { race: next, tried: at },
    );
    if (isWon(next)) finish(next, true);
  };

  /** Leaps to one of the row's stones, from the left. */
  const step = (at: number) => {
    const { race, started, over } = nowRef.current;
    const value = race.stones[at];
    if (!ready || paused || over || race.stumble > 0 || value === undefined) return;
    if (!started) usePlaySessionStore.getState().restartProblemTimer();
    if (tip) usePlaySessionStore.getState().removeNotification(tip);
    show({ started: true });
    playSound('hop', soundEnabled);
    answer(value);
  };

  const stepRef = useRef(step);
  useEffect(() => {
    stepRef.current = step;
  });
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      if (event.target instanceof Element && event.target.closest('[role="dialog"]')) return;
      const at = KEYS.indexOf(event.key);
      if (at < 0) return;
      stepRef.current(at);
      event.preventDefault();
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, []);

  useGameLoop(ready && !paused && !tip && shown.started && !shown.over, (dt) => {
    const before = nowRef.current.race;
    const race = runOn(before, dt, rng, factsKnown);
    if (isLost(race)) finish(race, false);
    else if (before.stumble > 0 && race.stumble <= 0) {
      const { steps } = nowRef.current;
      show({
        race,
        tried: null,
        steps: steps.slice(0, race.leaps + 1),
        from: steps[before.leaps] ?? null,
      });
    } else if (isAhead(before) !== isAhead(race)) show({ race });
    else nowRef.current = { ...nowRef.current, race };
    paint(race, dt);
  });

  return { shown, step, raceRef: nowRef };
}
