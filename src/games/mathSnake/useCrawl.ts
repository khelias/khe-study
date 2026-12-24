/**
 * A round of Numbrimadu: moves the meadow on (`engine/snakeMeadow.ts`), leads the snake after a finger,
 * a mouse or the arrow keys, and gives each task's answer.
 */
import { playMoment, playSound } from '../../engine/audio';
import { labelOf } from '../../engine/mathSnake';
import {
  freshMeadow,
  refit,
  START_BEADS,
  step,
  takeDecoy,
  type Aim,
  type Happening,
  type Meadow,
  type Spot,
} from '../../engine/snakeMeadow';
import { useLiveRound } from '../../hooks/useLiveRound';
import { useGameStore } from '../../stores/gameStore';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import type { MathSnakeProblem } from '../../types/game';
import type { GameViewProps } from '../registry';

/** How long a note about what went wrong is read. */
const NOTE_S = 2.2;
/** The verdict comes after the bite, which is two crunches long. */
const AFTER_BITE_S = 0.18;

export interface Note {
  what: 'wrong' | 'prick';
  value: number;
  left: number;
}
/** Leaves thrown up where something was eaten. */
export interface Burst extends Spot {
  id: number;
}

const walking = ({ hedgehogs }: Meadow): number => hedgehogs.filter(({ away }) => away <= 0).length;

export function useCrawl(
  problem: MathSnakeProblem,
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
  paint: (world: Meadow, seconds: number) => void,
) {
  const { tasks } = problem;

  const keepLength = ({ longest }: Meadow) => {
    usePlaySessionStore.getState().trackSnakeLength(longest);
    useGameStore
      .getState()
      .updateStats((stats) =>
        longest > (stats.maxSnakeLength || 0) ? { ...stats, maxSnakeLength: longest } : stats,
      );
  };

  const tell = (world: Meadow, happening: Happening) => {
    const task = tasks[world.task]!;
    const asked = { label: labelOf(task), fact: task.kind === 'answer' ? task.fact : undefined };
    switch (happening.what) {
      case 'bite':
      case 'done': {
        playMoment('munch', soundEnabled);
        show({ note: null, burst: { id: world.ids++, ...happening.at } });
        if (happening.what === 'bite') return;
        playMoment('right', soundEnabled, AFTER_BITE_S);
        keepLength(world);
        return onAnswer(true, { asked, revealed: world.missed });
      }
      case 'burst':
        playMoment('munch', soundEnabled);
        playSound('leaves', soundEnabled);
        usePlaySessionStore.getState().restartProblemTimer();
        return show({ note: null, burst: { id: world.ids++, ...happening.at } });
      case 'wrong':
        playMoment('munch', soundEnabled);
        playMoment('wrong', soundEnabled, AFTER_BITE_S);
        show({ note: { what: 'wrong', value: happening.value, left: NOTE_S } });
        return onAnswer(false, { asked });
      case 'prick':
        playSound('wrong', soundEnabled);
        return show({ note: { what: 'prick', value: 0, left: NOTE_S } });
      case 'deal':
        playSound('leaves', soundEnabled);
        return show({ note: null });
      case 'ripe':
        // The berry before it shows it.
        return playSound('leaves', soundEnabled);
      case 'berry':
        playSound('tap', soundEnabled);
        return show();
      case 'burrow':
        // The point it went to lies behind it now.
        if (aimRef.current && 'to' in aimRef.current) aimRef.current = null;
        return playSound('leaves', soundEnabled);
      case 'drop':
        return playSound('leaves', soundEnabled);
      case 'magpie':
        playSound('magpie', soundEnabled);
        return show();
    }
  };

  const tick = (world: Meadow, dt: number) => {
    const aim = aimRef.current;
    if (aim && 'to' in aim) {
      const { x, y } = world.head;
      // There, it goes on straight ahead, until the finger leads it elsewhere.
      if (Math.hypot(aim.to.x - x, aim.to.y - y) < 14) aimRef.current = null;
    }
    const visits = world.magpie !== null;
    const out = walking(world);
    for (const happening of step(world, problem, dt, aimRef.current, rngRef.current)) {
      tell(world, happening);
    }
    const { note } = nowRef.current;
    if (note) {
      note.left -= dt;
      if (note.left <= 0) show({ note: null });
    }
    if (visits !== (world.magpie !== null) || out !== walking(world)) show();
  };

  const { shown, show, meet, lead, worldRef, nowRef, aimRef, rngRef, secondsRef } = useLiveRound<
    Meadow,
    NonNullable<Aim>,
    { note: Note | null; burst: Burst | null }
  >({
    problem,
    ready,
    paused,
    more: { note: null, burst: null },
    fresh: (field, rng) => freshMeadow(problem, field, rng),
    refit,
    begun: ({ longest }) => longest > START_BEADS,
    // Let go, it still finishes the turn it was told to make.
    byKeys: (x, y) => (x === 0 && y === 0 ? null : { way: Math.atan2(y, x) }),
    onStart: ({ eaten, apples }) => {
      if (eaten.length === 0 && apples.length > 0)
        usePlaySessionStore.getState().restartProblemTimer();
    },
    tick,
    paint,
  });

  return {
    shown,
    meet,
    lead,
    worldRef,
    secondsRef,
    /** Takes a needless apple away, if there is one and `pay` goes through. */
    clearOne: (pay: () => boolean) => {
      const world = worldRef.current;
      if (!world || paused || world.rest > 0) return;
      const task = tasks[world.task]!;
      if (!takeDecoy({ ...world }, task) || !pay()) return;
      const at = takeDecoy(world, task)!;
      playSound('leaves', soundEnabled);
      show({ burst: { id: world.ids++, ...at } });
    },
  };
}
