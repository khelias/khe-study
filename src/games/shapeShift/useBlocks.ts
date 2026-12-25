/** A round of Klotsipildid: four figures. A block that is let go near a place it fits in lies there. */
import { useEffect } from 'react';
import { playMoment, playSound } from '../../engine/audio';
import { coverAll, fits, makes, turnOn, type Laid } from '../../engine/blocks';
import { helpWith, laidOf } from '../../engine/blockTasks';
import { useGameLoop } from '../../hooks/useGameLoop';
import { usePhases } from '../../hooks/usePhases';
import { keptOf, usePlaySessionStore } from '../../stores/playSessionStore';
import type { BlockTask, ShapeShiftProblem } from '../../types/game';
import type { GameViewProps } from '../registry';

type TrayBlock = BlockTask['tray'][number];
export interface MyBlock extends TrayBlock {
  id: number;
  /** Its cell on the board, or null in the tray. */
  at: { x: number; y: number } | null;
}
export interface Blocks {
  phase: 'build' | 'joy';
  turn: number;
  mine: MyBlock[];
  /** The last block let go fitted nowhere near. */
  misfit: boolean;
  helped: boolean;
}

/** Seconds a finished figure is seen alive. */
export const JOY = 2.6;
/** A block goes to a place at most this far from where it is let go, in cells. */
const NEAR = 0.95;

const fresh = (tasks: readonly BlockTask[], turn: number): Blocks => ({
  phase: 'build',
  turn,
  mine: tasks[turn]!.tray.map((block, id) => ({ ...block, id, at: null })),
  misfit: false,
  helped: false,
});

/** Every block the figure needs is used, and it is not the figure. */
export const isMuddled = (task: BlockTask, mine: readonly MyBlock[]): boolean =>
  mine.filter(({ at }) => at !== null).length >= mine.length - task.extra;

export function useBlocks(
  { uid, tasks }: ShapeShiftProblem,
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
  const { now, nowRef, sinceRef, change } = usePhases<Blocks>(
    () => {
      const kept = keptOf<Blocks>('round', uid);
      if (!kept) return fresh(tasks, 0);
      return kept.phase === 'joy' && kept.turn < tasks.length - 1
        ? fresh(tasks, kept.turn + 1)
        : { ...kept, misfit: false };
    },
    (blocks) => usePlaySessionStore.getState().keep('round', uid, blocks),
  );
  const taskNow = () => tasks[nowRef.current.turn]!;
  const builds = () => !paused && nowRef.current.phase === 'build';

  // The first answer is timed from when the child sees the task.
  useEffect(() => {
    if (ready) usePlaySessionStore.getState().restartProblemTimer();
  }, [ready]);

  useGameLoop(ready && !paused, (dt) => {
    const { phase, turn } = nowRef.current;
    const since = (sinceRef.current += dt);
    if (phase !== 'joy' || since < JOY || turn === tasks.length - 1) return;
    change(fresh(tasks, turn + 1));
    usePlaySessionStore.getState().restartProblemTimer();
  });

  /** The blocks after a move, and the joy if they are the figure now. */
  const settle = (mine: MyBlock[]) => {
    const task = taskNow();
    if (!makes([...task.given, ...laidOf(mine)], task.target))
      return change({ mine, misfit: false });
    change({ mine, misfit: false, phase: 'joy' });
    playMoment('right', soundEnabled);
    onAnswer(true, { revealed: nowRef.current.helped, item: task.figure });
  };
  const withOne = (id: number, more: Partial<MyBlock>) =>
    nowRef.current.mine.map((block) => (block.id === id ? { ...block, ...more } : block));

  return {
    now,
    /** Turns a block in the tray; one on the board goes back there. */
    tap: (id: number) => {
      const block = nowRef.current.mine.find((one) => one.id === id);
      if (!builds() || !block) return;
      if (block.at) {
        change({ mine: withOne(id, { at: null }), misfit: false });
        playSound('take', soundEnabled);
      } else if (taskNow().turned) {
        change({ mine: withOne(id, { turn: turnOn(block) }), misfit: false });
        playSound('tap', soundEnabled);
      }
    },
    /** A block let go with its corner at a point of the grid, in cells; `over` says it was over the board. */
    drop: (id: number, x: number, y: number, over: boolean) => {
      const block = nowRef.current.mine.find((one) => one.id === id);
      if (!builds() || !block) return;
      const { target, given, grid, kind } = taskNow();
      const others: Laid[] = [
        ...given,
        ...laidOf(nowRef.current.mine.filter((one) => one.id !== id)),
      ];
      const within = kind === 'fill' ? coverAll(target) : undefined;
      const [left, top] = [Math.floor(x), Math.floor(y)];
      const place = [0, 1, 2, 3]
        .map((i) => ({ x: left + (i % 2), y: top + (i >> 1) }))
        .filter((at) => Math.hypot(at.x - x, at.y - y) < NEAR)
        .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))
        .find(
          (at) =>
            (kind !== 'mirror' || at.x >= grid.width / 2) &&
            fits({ ...block, ...at }, others, grid, within),
        );
      if (place) {
        playSound('lay', soundEnabled);
        return settle(withOne(id, { at: place }));
      }
      change({ mine: withOne(id, { at: null }), misfit: over });
      if (over) playSound('tilt', soundEnabled);
    },
    /** Puts one block in its place, if `pay` goes through. */
    help: (pay: () => boolean) => {
      if (!builds() || !pay()) return;
      change({ helped: true });
      playSound('lay', soundEnabled);
      settle(helpWith(taskNow(), nowRef.current.mine));
    },
  };
}
