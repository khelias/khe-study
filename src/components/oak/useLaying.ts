/** A task of laying blocks in time: a full log is judged when its last block has landed. */
import { useEffect, useRef, useState } from 'react';
import { playMoment, playSound } from '../../engine/audio';
import {
  isFull,
  isLaid,
  keepRight,
  layRight,
  putOn,
  revealNext,
  startLaying,
  takeOff,
  tap,
  wrongBlocks,
  type Block,
  type Laying,
} from '../../engine/laying';
import type { GameViewProps } from '../../games/registry';
import { keptOf, usePlaySessionStore } from '../../stores/playSessionStore';

/** A block's way to its place; `.oak-block` in `index.css` moves it. */
export const LANDING_MS = 260;
/** How long the crosses show before the wrong blocks go back. */
export const WRONG_MS = 700;

export interface LayingTask {
  uid: string;
  parts: readonly string[];
  loose: readonly Block[];
  given?: readonly number[];
}

interface State {
  uid: string;
  laying: Laying;
  /**
   * Nothing answers a touch from a full log until the next task, or until the blocks are back. A
   * lost round ends with the right answer `shown`.
   */
  stage: 'open' | 'landing' | 'right' | 'wrong' | 'shown';
  /** Blocks tried in vain. */
  tried: readonly string[];
}

const start = ({ uid, parts, loose, given }: LayingTask): State => ({
  uid,
  laying: startLaying(parts, loose, given),
  stage: 'open',
  tried: [],
});

export function useLaying(
  task: LayingTask,
  onAnswer: GameViewProps['onAnswer'],
  soundEnabled: boolean,
) {
  const [held, setHeld] = useState(() => keptOf<State>('task', task.uid) ?? start(task));
  let state = held;
  if (held.uid !== task.uid) {
    state = start(task);
    setHeld(state);
  }

  useEffect(() => {
    // A log that is being judged is kept as the judging leaves it.
    if (held.stage === 'open') usePlaySessionStore.getState().keep('task', held.uid, held);
    else if (held.stage === 'wrong') {
      const after: State = { ...held, laying: keepRight(held.laying), stage: 'open' };
      usePlaySessionStore.getState().keep('task', held.uid, after);
    }
  }, [held]);

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), [task.uid]);
  // The handler is new on every render of the game screen; a judged log calls the last one.
  const answer = useRef(onAnswer);
  useEffect(() => {
    answer.current = onAnswer;
  }, [onAnswer]);

  const judge = (now: State, hinted: boolean) => {
    const wrong = wrongBlocks(now.laying);
    if (wrong.length === 0) {
      setHeld({ ...now, stage: 'right' });
      playMoment('right', soundEnabled);
      answer.current(true, { revealed: now.tried.length > 0 });
      return;
    }
    // The child did not finish the word, the hint did: no heart goes for it.
    if (hinted) {
      setHeld({ ...now, laying: keepRight(now.laying), stage: 'open' });
      playSound('take', soundEnabled);
      return;
    }
    const tried = [...now.tried, ...wrong];
    setHeld({ ...now, stage: 'wrong', tried });
    playMoment('wrong', soundEnabled);
    answer.current(false);
    timer.current = setTimeout(() => {
      const laying = keepRight(now.laying);
      const isLost = usePlaySessionStore.getState().round?.status === 'lost';
      setHeld(
        isLost
          ? { ...now, laying: layRight(laying), stage: 'shown', tried }
          : { ...now, laying, stage: 'open', tried },
      );
    }, WRONG_MS);
  };

  const move = (laying: Laying, { hinted = false } = {}): void => {
    if (laying === state.laying) return;
    const full = isFull(laying);
    const next: State = { ...state, laying, stage: full ? 'landing' : 'open' };
    setHeld(next);
    if (full) timer.current = setTimeout(() => judge(next, hinted), LANDING_MS);
  };

  const open = state.stage === 'open';
  const { laying } = state;
  return {
    laying,
    stage: state.stage,
    tried: state.tried,
    open,
    /** Where each block that was not given lies on the grass, by its order. */
    loose: laying.blocks.slice(task.given?.length ?? 0),
    tap: (id: string) => {
      if (!open) return;
      const next = tap(laying, id);
      if (next !== laying) playSound(isLaid(next, id) ? 'lay' : 'take', soundEnabled);
      move(next);
    },
    /** A block let go over a place, or over none. */
    drop: (id: string, place: number | null) => {
      if (!open) return;
      const next = place === null ? takeOff(laying, id) : putOn(laying, id, place);
      if (next !== laying) playSound(place === null ? 'take' : 'lay', soundEnabled);
      move(next);
    },
    /** What the hint would leave, or null when it has nothing to show. */
    hinted: (gone: readonly string[]) => (open ? revealNext(laying, gone) : null),
    takeHint: (next: Laying) => {
      playSound('lay', soundEnabled);
      move(next, { hinted: true });
    },
  };
}
