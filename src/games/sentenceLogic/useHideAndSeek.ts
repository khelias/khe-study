/**
 * A round of Peitus: the child looks for whom the sentence names, then hides the squirrel from the
 * fox. All its time is the game loop's, so a sheet stops it.
 */
import { useRef, useState } from 'react';
import type { AnswerOptions } from '../../hooks/useAnswerHandler';
import { callOut, useVoices } from '../../components/animals/voices';
import { playMoment, playSound } from '../../engine/audio';
import { blownAway, clueName, FINDS, HIDES, isRight } from '../../engine/hideAndSeek';
import { useGameLoop } from '../../hooks/useGameLoop';
import { usePhases } from '../../hooks/usePhases';
import { keptOf, usePlaySessionStore } from '../../stores/playSessionStore';
import type { SentenceLogicProblem } from '../../types/game';
import type { GameViewProps } from '../registry';

/**
 * `ask` until the child looks in a heap, which holds the one it seeks (`found`) or an `other`. Then
 * the child is told that it hides (`turn`) and where the fox will look (`choose`), the squirrel
 * leaps into a heap (`leap`), the fox `hunts`, and the squirrel is `caught` or `safe`.
 */
type Phase = 'ask' | 'found' | 'other' | 'turn' | 'choose' | 'leap' | 'hunt' | 'caught' | 'safe';

export interface Play {
  phase: Phase;
  /** The child hides from the fox. */
  hiding: boolean;
  /** Which clue, or which go at hiding, a caught one counted too. */
  turn: number;
  /** The heap looked in, or hidden in. */
  heap: number | null;
  /** The wrong heaps the child looked in for this clue. */
  missed: number[];
  /** The heaps whose animals are found. */
  gone: number[];
  /** The heaps a hint took away for this task. */
  blown: number[];
  /** The heaps the fox goes through, and in how many of them it has looked. */
  path: number[];
  looked: number;
  /** Which heap of its path the fox goes to or stands at, and whether it still walks. */
  fox: { to: number; walks: boolean };
}

/** Seconds of the phases that end by themselves. */
const LASTS: Partial<Record<Phase, number>> = {
  found: 1.3,
  other: 1.5,
  turn: 1.4,
  leap: 1.05,
  caught: 2.6,
  safe: 2,
};
/** The fox on its way to a heap, nosing at it, and all of it until it goes on. */
const LOOK = { walk: 1.3, nose: 1.6, all: 2.2 };

/** `move` puts the squirrel and the fox at a share of their way; on every frame, past React. */
export function useHideAndSeek(
  problem: SentenceLogicProblem,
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
  move: (play: Play, look: number, share: number) => void,
) {
  useVoices(['fox', ...problem.animals]);
  /** A round left before its end goes on from here; `safe` is how many hides have gone well. */
  const [kept] = useState(() => keptOf<{ play: Play; safe: number }>('round', problem.uid));
  const safeRef = useRef(kept?.safe ?? 0);
  const {
    now: play,
    nowRef: playRef,
    sinceRef,
    change,
  } = usePhases<Play>(
    kept?.play ?? {
      phase: 'ask',
      hiding: false,
      turn: 0,
      heap: null,
      missed: [],
      gone: [],
      blown: [],
      path: [],
      looked: 0,
      fox: { to: 0, walks: true },
    },
    (now) =>
      usePlaySessionStore
        .getState()
        .keep('round', problem.uid, { play: now, safe: safeRef.current }),
  );

  /** A clue is asked, or the fox says where it looks. */
  const askNow = (to: Partial<Play>) => {
    change({ heap: null, blown: [], ...to });
    usePlaySessionStore.getState().startTask();
  };
  const answer = (right: boolean, options?: AnswerOptions) => {
    playMoment(right ? 'right' : 'wrong', soundEnabled);
    onAnswer(right, options);
  };

  const hunt = () => {
    const { path, looked, heap } = playRef.current;
    if (looked < path.length) {
      if (sinceRef.current < looked * LOOK.all + LOOK.nose) return;
      change({ looked: looked + 1 });
      if (path[looked] === heap) {
        change({ phase: 'caught' });
        callOut('fox', soundEnabled);
        answer(false);
      } else playSound('take', soundEnabled);
    } else if (sinceRef.current >= looked * LOOK.all) {
      safeRef.current += 1;
      change({ phase: 'safe' });
      answer(true);
    }
  };

  /** A phase that lasts so long is over. */
  const next = () => {
    const { phase, turn } = playRef.current;
    // A lost round stays as it is until its end screen, and so does one that is done.
    if (usePlaySessionStore.getState().round?.status === 'lost') return;
    if (phase === 'found') {
      if (turn + 1 < FINDS) askNow({ phase: 'ask', turn: turn + 1, missed: [] });
      else change({ phase: 'turn', hiding: true, turn: 0, heap: null, blown: [] });
    } else if (phase === 'other') change({ phase: 'ask', heap: null });
    else if (phase === 'turn') askNow({ phase: 'choose' });
    else if (phase === 'leap') {
      playSound('lay', soundEnabled);
      change({ phase: 'hunt' });
    } else if (phase === 'caught' || (phase === 'safe' && safeRef.current < HIDES)) {
      change({ phase: 'turn', turn: turn + 1, heap: null, blown: [], path: [], looked: 0 });
    }
  };

  useGameLoop(ready && !paused, (dt) => {
    sinceRef.current += dt;
    const { phase } = playRef.current;
    if (phase === 'hunt') hunt();
    else if (sinceRef.current >= (LASTS[phase] ?? Infinity)) next();
    const now = playRef.current;
    const since = sinceRef.current;
    if (now.phase === 'leap') move(now, 0, Math.min(1, since / LASTS.leap!));
    else if (now.phase === 'hunt') {
      const look = Math.min(now.path.length - 1, Math.floor(since / LOOK.all));
      const share = Math.min(1, (since - look * LOOK.all) / LOOK.walk);
      const walks = share < 1;
      if (now.fox.to !== look || now.fox.walks !== walks) change({ fox: { to: look, walks } });
      move(now, look, share);
    }
  });

  return {
    play,
    /** Looks in a heap, or hides the squirrel in it; the fox's way there is `pathTo` it. */
    tap: (heap: number, pathTo: (looks: readonly number[]) => number[]) => {
      const { phase, turn, gone, missed } = playRef.current;
      if (paused) return;
      if (phase === 'ask') {
        const found = isRight(problem, false, turn, heap);
        change(
          found
            ? { phase: 'found', heap, gone: [...gone, heap] }
            : { phase: 'other', heap, missed: [...missed, heap] },
        );
        const item = clueName(problem.seek, problem.seek.clues[turn]!);
        callOut(problem.animals[heap]!, soundEnabled);
        answer(found, { revealed: found && missed.length > 0, item });
      } else if (phase === 'choose') {
        change({ phase: 'leap', heap, path: pathTo(problem.hide.looks[turn] ?? []), looked: 0 });
        playSound('hop', soundEnabled);
      }
    },
    /** Blows half of the wrong heaps away, once a task and if `pay` goes through. */
    blow: (pay: () => boolean) => {
      const { phase, hiding, turn, gone, blown, missed } = playRef.current;
      if ((phase !== 'ask' && phase !== 'choose') || blown.length > 0 || !pay()) return;
      change({ blown: blownAway(problem, hiding, turn, gone, missed) });
      playSound('take', soundEnabled);
    },
  };
}
