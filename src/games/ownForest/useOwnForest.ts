/**
 * A round in the forest: each task is dealt from the forest as it is by then and from the clock, and what
 * a right answer brings is the learner's at once, so that leaving the round loses none of it.
 */
import { useEffect, useRef, useState } from 'react';
import { ANIMAL_ITEMS } from '../../curriculum/packs/nature/forest';
import { playMoment, playSinger, playSound } from '../../engine/audio';
import {
  answerIn,
  askedBy,
  isNight,
  nextForestTask,
  stillAsked,
  withGuest,
  type Forest,
  type ForestAnimal,
  type ForestChange,
  type ForestTask,
  type ForestTime,
} from '../../engine/ownForest';
import { createRng } from '../../engine/rng';
import { SINGERS, type Singer } from '../../engine/songTrain';
import { useAnswerMarks } from '../../hooks/useAnswerMarks';
import { localDay } from '../../meta/path';
import { useGameStore } from '../../stores/gameStore';
import { keptOf, usePlaySessionStore } from '../../stores/playSessionStore';
import type { OwnForestProblem, RngFunction } from '../../types/game';
import type { GameViewProps } from '../registry';

/** How long an answer is seen and read before the next task. */
const TOLD_MS = { sign: 1500, need: 2800 };
const MINUTE = 60_000;

/** A task is asked, then what is true is told, and then whoever has moved in is met. */
export type Phase = 'ask' | 'told' | 'met';
interface Play {
  phase: Phase;
  task: ForestTask;
  day: string;
  /** What the last right answer changed. */
  change?: ForestChange;
}

export const timeAt = (now: number): ForestTime => {
  const date = new Date(now);
  return {
    day: localDay(now),
    month: date.getMonth() + 1,
    hour: date.getHours() + date.getMinutes() / 60,
  };
};

/** The learner's day and hour, for the light and for who is up. */
export function useForestTime(): ForestTime {
  const [time, setTime] = useState(() => timeAt(Date.now()));
  useEffect(() => {
    const look = () =>
      setTime((before) => {
        const now = timeAt(Date.now());
        // Only another day or the sun changes what is seen.
        return now.day === before.day && isNight(now) === isNight(before) ? before : now;
      });
    const clock = setInterval(look, MINUTE);
    document.addEventListener('visibilitychange', look);
    return () => {
      clearInterval(clock);
      document.removeEventListener('visibilitychange', look);
    };
  }, []);
  return time;
}

const forestNow = (): Forest => useGameStore.getState().activeLearnerProfile.forest;
const isSinger = (animal: string): animal is Singer =>
  (SINGERS as readonly string[]).includes(animal);

/** An animal's own voice, where it has one. */
export const callOut = (animal: ForestAnimal, on: boolean): void =>
  isSinger(animal) ? playSinger(animal, on) : playSound('hop', on);

function deal(level: number, rng: RngFunction): { play: Play; forest: Forest } {
  const time = timeAt(Date.now());
  const facts = ANIMAL_ITEMS;
  const forest = withGuest(forestNow(), time, facts, rng);
  const rested = useGameStore.getState().restedFor('own_forest');
  const task = nextForestTask(forest, { time, facts, level, rng }, rested);
  return { forest, play: { phase: 'ask', task, day: time.day } };
}

/** The task the child left, if it still is what the forest asks today. */
function leftTask(uid: string): Play | null {
  const kept = keptOf<Play>('round', uid);
  if (!kept || kept.phase !== 'ask' || kept.day !== localDay(Date.now())) return null;
  return stillAsked(forestNow(), kept.task, timeAt(Date.now()), ANIMAL_ITEMS) ? kept : null;
}

export function useOwnForest(
  problem: OwnForestProblem,
  {
    time,
    paused,
    soundEnabled,
    onAnswer,
  }: {
    time: ForestTime;
    paused: boolean;
    soundEnabled: boolean;
    onAnswer: GameViewProps['onAnswer'];
  },
) {
  const { uid, level, seed } = problem;
  const [rng] = useState(() => createRng(seed));
  const [start] = useState(() => {
    const left = leftTask(uid);
    return left ? { play: left, forest: forestNow() } : deal(level, rng);
  });
  const [play, setPlay] = useState(start.play);
  const { phase, task } = play;
  const forest = useGameStore((state) => state.activeLearnerProfile.forest);
  const setForest = useGameStore((state) => state.setForest);
  const { right } = task;
  const marks = useAnswerMarks<string>(task, right, soundEnabled, { showRight: false });

  // Whoever is to come is known from now on, so its tracks are still there when the child is back.
  useEffect(() => {
    if (start.forest !== forestNow()) setForest(start.forest);
  }, [start, setForest]);

  useEffect(() => {
    usePlaySessionStore.getState().keep('round', uid, play);
  }, [play, uid]);

  const goOn = () => {
    if (usePlaySessionStore.getState().round?.status !== 'playing') return;
    const next = deal(level, rng);
    if (next.forest !== forestNow()) setForest(next.forest);
    usePlaySessionStore.getState().startTask();
    setPlay(next.play);
  };

  const goOnRef = useRef(goOn);
  useEffect(() => {
    goOnRef.current = goOn;
  });
  // The sun has set or risen over the question.
  const over = phase === 'ask' && !stillAsked(forest, task, time, ANIMAL_ITEMS);
  useEffect(() => {
    if (over && !paused) goOnRef.current();
  }, [over, paused]);

  const comes = play.change?.movesIn;
  useEffect(() => {
    if (phase !== 'told' || paused) return;
    const timer = setTimeout(
      () => {
        if (!comes) {
          goOnRef.current();
          return;
        }
        callOut(comes, soundEnabled);
        setPlay((now) => ({ ...now, phase: 'met' }));
      },
      task.kind === 'home' || task.kind === 'food' ? TOLD_MS.need : TOLD_MS.sign,
    );
    return () => clearTimeout(timer);
  }, [phase, paused, comes, task, soundEnabled]);

  const pick = (option: string) => {
    if (phase !== 'ask' || marks.wrong.includes(option)) return;
    const item = askedBy(task);
    if (option !== right) {
      marks.markWrong(option);
      onAnswer(false, { item });
      return;
    }
    const revealed = marks.markRight(option);
    const change = answerIn(forestNow(), task, timeAt(Date.now()));
    if (change.forest !== forestNow()) setForest(change.forest);
    if (change.thing) playSound('lay', soundEnabled);
    if (change.movesIn) playMoment('streak', soundEnabled, 0.3);
    setPlay({ ...play, phase: 'told', change });
    onAnswer(true, { revealed, item });
  };

  return { forest, play, marks, pick, goOn };
}
