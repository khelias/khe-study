/** A round of Tehtesprint: the race (`engine/race.ts`), its clock, and whom the child meets next. */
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

/** What React draws; where the rival is by now is painted past it. */
export interface Shown {
  race: Race;
  typed: string;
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
  paint: (race: Race) => void,
) {
  const skillId = LEGACY_GAME_SKILL_IDS[gameType]?.[0];
  const [rung] = useState(() => {
    const learner = useGameStore.getState().activeLearnerProfile;
    return learner.meta.races[gameType] ?? firstRung(stageOf(learner));
  });
  const [rng] = useState(() => createRng(Date.now()));
  const [shown, setShown] = useState<Shown>(() => ({
    race: startRace(problem, rung),
    typed: '',
    started: false,
    over: null,
  }));
  /** The race as it is now, which the clock moves without a render. */
  const nowRef = useRef(shown);
  const show = (more: Partial<Shown>) => {
    nowRef.current = { ...nowRef.current, ...more };
    setShown(nowRef.current);
  };

  /** A tip lies over the sum: the rival waits, and the first digit puts it away. */
  const tip = usePlaySessionStore((state) => state.notifications.find((n) => n.type === 'tip')?.id);
  // The learner's weak facts come more often, as they were when the race began.
  const [factsKnown] = useState(() =>
    skillId
      ? useGameStore.getState().activeLearnerProfile.skillMastery[skillId]?.factsKnown
      : undefined,
  );

  const finish = (race: Race, won: boolean) => {
    show({ race, typed: '', over: won ? 'won' : 'lost' });
    const next = nextRung(rung, won, race.seconds / RACE_S);
    useGameStore.getState().setRace(gameType, next);
    usePlaySessionStore.getState().noteRace({ rival: race.rival, next: rivalAt(next) });
    onTimeUp?.(won);
  };

  const answer = (value: number) => {
    const { race } = nowRef.current;
    const right = value === race.fact.answer;
    const { factorA, opSymbol, factorB } = race.fact;
    const asked = { label: `${factorA} ${opSymbol} ${factorB}`, fact: factName(race.fact) };
    const next = answerFact(race, value, rng, factsKnown);
    playMoment(right ? 'right' : 'wrong', soundEnabled);
    onAnswer(right, { asked });
    usePlaySessionStore.getState().restartProblemTimer();
    if (isWon(next)) finish(next, true);
    else show({ race: next, typed: right ? '' : String(value) });
  };

  const type = (digit: string) => {
    const { race, typed, started, over } = nowRef.current;
    if (!ready || paused || over || race.stumble > 0) return;
    if (!started) usePlaySessionStore.getState().restartProblemTimer();
    if (tip) usePlaySessionStore.getState().removeNotification(tip);
    const now = typed + digit;
    playSound('tap', soundEnabled);
    show({ typed: now, started: true });
    // As many digits as the answer has are the answer; no key is needed to say so.
    if (now.length >= String(race.fact.answer).length) answer(Number(now));
  };
  const erase = () => {
    const { race, typed, over } = nowRef.current;
    if (ready && !paused && !over && race.stumble <= 0) show({ typed: typed.slice(0, -1) });
  };

  const keysRef = useRef({ type, erase });
  useEffect(() => {
    keysRef.current = { type, erase };
  });
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest('[role="dialog"]')) return;
      // A key held down must not answer the next fact too.
      if (/^\d$/.test(event.key)) {
        if (!event.repeat) keysRef.current.type(event.key);
      } else if (event.key === 'Backspace') keysRef.current.erase();
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, []);

  useGameLoop(ready && !paused && !tip && shown.started && !shown.over, (dt) => {
    const before = nowRef.current.race;
    const race = runOn(before, dt, rng, factsKnown);
    if (isLost(race)) finish(race, false);
    else if (before.stumble > 0 && race.stumble <= 0) show({ race, typed: '' });
    else if (isAhead(before) !== isAhead(race)) show({ race });
    else nowRef.current = { ...nowRef.current, race };
    paint(race);
  });

  return { shown, type, erase, raceRef: nowRef };
}
