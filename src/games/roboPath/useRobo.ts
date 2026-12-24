/** A round of Roborada: five boards. The child lays cards, lets the robot go, and mends what went wrong. */
import { useEffect, useRef } from 'react';
import { playMoment, playSound } from '../../engine/audio';
import {
  helpOn,
  MOST_STEPS,
  runCards,
  sameCard,
  sameCell,
  startOf,
  type RoboRun,
  type RoboState,
} from '../../engine/roboRun';
import { useGameLoop } from '../../hooks/useGameLoop';
import { usePhases } from '../../hooks/usePhases';
import { keptOf, usePlaySessionStore } from '../../stores/playSessionStore';
import type { Cell, RoboCard, RoboPathProblem, RoboTask, RoboWay } from '../../types/game';
import type { GameViewProps } from '../registry';

/** `lay` the cards, or tap where they lead; the robot will `run` them; it `stop`s short, or there is `joy`. */
type Phase = 'lay' | 'run' | 'stop' | 'joy';

export interface Robo {
  phase: Phase;
  turn: number;
  cards: RoboCard[];
  /** The card the next key replaces, and the one that counts on when its key is pressed again. */
  picked: number | null;
  counts: number | null;
  robot: RoboState;
  /** The card the robot does, and how it moves by it. */
  card: number | null;
  moves: number;
  how: 'steps' | 'slides' | 'bumps' | null;
  /** Why it stopped; `wrong` is the child's tap on the wrong slab. */
  why: RoboRun['how'] | 'wrong' | null;
  tapped: Cell | null;
  /** Where the child is to say where the robot stops: how many cards it has shown after wrong taps. */
  shown: number;
  /** Not right the first time. */
  helped: boolean;
  /** The row the robot did last, or the one laid for the child: playing it again changes nothing. */
  known: RoboCard[];
}

/** Seconds a move takes, and how long the end of a run is seen. */
export const LASTS = { steps: 0.34, slides: 0.16, bumps: 0.5, stop: 1.6, joy: 1.5 };

const fresh = (tasks: readonly RoboTask[], turn: number): Robo => ({
  phase: 'lay',
  turn,
  cards: tasks[turn]!.cards,
  picked: null,
  counts: null,
  robot: startOf(tasks[turn]!),
  card: null,
  moves: 0,
  how: null,
  why: null,
  tapped: null,
  shown: 0,
  helped: false,
  known: tasks[turn]!.cards,
});

/** Back to laying cards; where the child says where they lead, the robot stays where it has shown them. */
const layAgain = (now: Robo, task: RoboTask): Robo => ({
  ...now,
  phase: 'lay',
  card: null,
  how: null,
  why: null,
  tapped: null,
  robot: task.kind === 'where' ? runCards(task, now.cards.slice(0, now.shown)).end : startOf(task),
});

const goOn = (kept: Robo, tasks: readonly RoboTask[]): Robo =>
  kept.phase === 'joy' && kept.turn < tasks.length - 1
    ? fresh(tasks, kept.turn + 1)
    : layAgain(kept, tasks[kept.turn]!);

/** All places are filled with a row the robot has not done, so the next thing to press is play. */
export const waitsForPlay = ({ phase, cards, known }: Robo, { slots }: RoboTask): boolean =>
  phase === 'lay' && cards.length === slots && cards.some((card, i) => !sameCard(card, known[i]));

export type RoboKey =
  { kind: 'go'; way: RoboWay } | { kind: 'ahead' } | { kind: 'turn'; by: 1 | -1 };

export const isFor = (key: RoboKey, card: RoboKey | undefined): boolean => {
  if (key.kind === 'go') return card?.kind === 'go' && card.way === key.way;
  if (key.kind === 'turn') return card?.kind === 'turn' && card.by === key.by;
  return card?.kind === 'ahead';
};
const cardOf = (key: RoboKey): RoboCard => (key.kind === 'turn' ? key : { ...key, steps: 1 });

/** The key that brings the row nearer to the answer, `play` once it is there; null when it has gone astray. */
export function nextKey({ answer }: RoboTask, cards: readonly RoboCard[]): RoboKey | 'play' | null {
  for (const [i, wants] of answer.entries()) {
    const laid = cards[i];
    if (laid && !isFor(laid, wants)) return null;
    if (!laid) return wants;
    if (laid.kind === 'turn' || wants.kind === 'turn' || laid.steps === wants.steps) continue;
    return laid.steps < wants.steps ? wants : null;
  }
  return cards.length === answer.length ? 'play' : null;
}

/** The cards after a key: another step on the card that counts, the picked one replaced, or one more; null if nothing changes. */
export function pressed(
  { cards, picked, counts }: Robo,
  key: RoboKey,
  { numbers, slots }: RoboTask,
): Pick<Robo, 'cards' | 'picked' | 'counts'> | null {
  const room = cards.length < slots;
  const at = picked ?? counts;
  const old = at === null ? undefined : cards[at];
  const put = (index: number, card: RoboCard) => ({
    cards: cards.map((one, i) => (i === index ? card : one)),
    picked: null,
    counts: index,
  });
  if (at !== null && old && old.kind !== 'turn' && numbers && isFor(key, old)) {
    const most = old.steps === MOST_STEPS;
    if (picked !== null || !most || !room)
      return put(at, { ...old, steps: most ? 1 : old.steps + 1 });
  }
  if (picked !== null) return put(picked, cardOf(key));
  if (!room) return null;
  return { cards: [...cards, cardOf(key)], picked: null, counts: cards.length };
}

export function useRobo(
  { uid, tasks }: RoboPathProblem,
  {
    ready,
    paused,
    soundEnabled,
    onAnswer,
  }: {
    ready: boolean;
    paused: boolean;
    soundEnabled: boolean;
    onAnswer: GameViewProps['onAnswer'];
  },
) {
  const { now, nowRef, sinceRef, change } = usePhases<Robo>(
    () => {
      const kept = keptOf<Robo>('round', uid);
      return kept ? goOn(kept, tasks) : fresh(tasks, 0);
    },
    (robo) => usePlaySessionStore.getState().keep('round', uid, robo),
  );
  /** The run under way, and how long its last move still takes. */
  const runRef = useRef<{ run: RoboRun; wait: number } | null>(null);
  const taskNow = () => tasks[nowRef.current.turn]!;

  const wrong = () => {
    change({ helped: true });
    playMoment('wrong', soundEnabled);
    onAnswer(false);
  };
  const start = () => {
    runRef.current = { run: runCards(taskNow(), nowRef.current.cards), wait: 0.15 };
    change({
      phase: 'run',
      robot: startOf(taskNow()),
      picked: null,
      counts: null,
      moves: 0,
      known: nowRef.current.cards,
    });
    playSound('take', soundEnabled);
  };

  /** The run is over. */
  const arrive = ({ how, at }: RoboRun) => {
    runRef.current = null;
    if (how === 'home' || taskNow().kind === 'where') {
      change({ phase: 'joy', card: null, how: null });
      playMoment('right', soundEnabled);
      onAnswer(true, nowRef.current.helped ? { revealed: true } : undefined);
      return;
    }
    // Among cards laid for the child the wrong one may lie before the bump, so none is pointed at.
    const picked = taskNow().kind === 'mend' ? null : at;
    change({ phase: 'stop', why: how, card: null, how: null, picked });
    if (how === 'bump') wrong();
    else {
      // Out of cards, or a nut left behind: nothing is lost, the cards wait to be mended.
      change({ helped: true });
      playSound('tilt', soundEnabled);
      usePlaySessionStore.getState().noteMiss();
    }
  };

  // The first answer is timed from when the child sees the task.
  useEffect(() => {
    if (ready) usePlaySessionStore.getState().restartProblemTimer();
  }, [ready]);

  useGameLoop(ready && !paused, (dt) => {
    const { phase, turn, moves } = nowRef.current;
    const since = (sinceRef.current += dt);
    if (phase === 'run' && runRef.current) {
      const { run } = runRef.current;
      if ((runRef.current.wait -= dt) > 0) return;
      const move = run.moves[moves];
      if (!move) return arrive(run);
      const how = move.bumps ? 'bumps' : move.slides ? 'slides' : 'steps';
      runRef.current.wait += LASTS[how];
      const { nuts, key } = nowRef.current.robot;
      change({ robot: move.to, card: move.card, moves: moves + 1, how });
      if (how === 'bumps') playSound('lay', soundEnabled);
      else if (move.to.nuts.length > nuts.length || (move.to.key && !key))
        playSound('nut', soundEnabled);
      else playSound('tap', soundEnabled);
    }
    if (phase === 'joy' && since >= LASTS.joy && turn < tasks.length - 1) {
      change(fresh(tasks, turn + 1));
      usePlaySessionStore.getState().restartProblemTimer();
    }
    // A lost round stays as it is until its end screen.
    if (phase !== 'stop' || since < LASTS.stop) return;
    if (usePlaySessionStore.getState().round?.status === 'lost') return;
    change(layAgain(nowRef.current, taskNow()));
  });

  const lays = () => !paused && nowRef.current.phase === 'lay';
  return {
    now,
    press: (key: RoboKey) => {
      const task = taskNow();
      if (!lays() || task.kind === 'where') return;
      const next = pressed(nowRef.current, key, task);
      if (!next) return;
      change(next);
      playSound('lay', soundEnabled);
    },
    pick: (at: number) => {
      if (!lays() || taskNow().kind === 'where') return;
      change({ picked: nowRef.current.picked === at ? null : at, counts: null });
      playSound('tap', soundEnabled);
    },
    erase: () => {
      const { cards, picked } = nowRef.current;
      if (!lays() || taskNow().kind !== 'go' || cards.length === 0) return;
      const at = picked ?? cards.length - 1;
      change({ cards: cards.filter((_, i) => i !== at), picked: null, counts: null });
      playSound('take', soundEnabled);
    },
    go: () => {
      if (lays() && taskNow().kind !== 'where' && nowRef.current.cards.length > 0) start();
    },
    /** Where the child says the robot will stop. */
    say: (cell: Cell) => {
      const task = taskNow();
      const { cards, shown } = nowRef.current;
      if (!lays() || task.kind !== 'where') return;
      change({ tapped: cell });
      if (sameCell(runCards(task, cards).end.cell, cell)) return start();
      change({ phase: 'stop', why: 'wrong', shown: Math.min(shown + 1, cards.length - 1) });
      wrong();
    },
    /** Puts the next card right, if `pay` goes through. */
    help: (pay: () => boolean) => {
      const task = taskNow();
      if (!lays() || task.kind === 'where' || !pay()) return;
      change({
        cards: helpOn(task, nowRef.current.cards),
        picked: null,
        counts: null,
        helped: true,
      });
      playSound('lay', soundEnabled);
    },
  };
}
