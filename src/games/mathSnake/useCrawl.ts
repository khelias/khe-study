/**
 * A round of Numbrimadu: moves the meadow on (`engine/snakeMeadow.ts`), leads the snake after a finger,
 * a mouse or the arrow keys, and gives each task's answer. It waits for the child at the start, and
 * again after a sheet or another tab.
 */
import { useEffect, useRef, useState } from 'react';
import { playMoment, playSound } from '../../engine/audio';
import { labelOf } from '../../engine/mathSnake';
import { createRng } from '../../engine/rng';
import {
  freshMeadow,
  refit,
  step,
  takeDecoy,
  type Aim,
  type Field,
  type Happening,
  type Meadow,
  type Spot,
} from '../../engine/snakeMeadow';
import { useGameLoop } from '../../hooks/useGameLoop';
import { useGameStore } from '../../stores/gameStore';
import { keptOf, usePlaySessionStore } from '../../stores/playSessionStore';
import type { MathSnakeProblem } from '../../types/game';
import type { GameViewProps } from '../registry';

const KEYS: Record<string, readonly [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  KeyW: [0, -1],
  KeyS: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
};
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
/** What React draws; where it all is by now is painted past it. */
export interface Shown {
  world: Meadow;
  started: boolean;
  note: Note | null;
  burst: Burst | null;
}

const sameField = (a: Field, b: Field): boolean => a.width === b.width && a.height === b.height;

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
  const { uid, tasks, seed } = problem;
  const worldRef = useRef<Meadow | null>(null);
  const [shown, setShown] = useState<Shown | null>(null);
  const nowRef = useRef<Omit<Shown, 'world'>>({ started: false, note: null, burst: null });
  const aimRef = useRef<Aim>(null);
  const heldRef = useRef(new Set<string>());
  const secondsRef = useRef(0);
  const rngRef = useRef(createRng(seed));

  const show = (more: Partial<Omit<Shown, 'world'>> = {}) => {
    nowRef.current = { ...nowRef.current, ...more };
    if (worldRef.current) setShown({ world: { ...worldRef.current }, ...nowRef.current });
  };

  /** The meadow is made when its size is known, and fitted again when that changes. */
  const meet = (field: Field) => {
    const known = worldRef.current ?? keptOf<Meadow>('round', uid);
    if (known === worldRef.current && known && sameField(known.field, field)) return;
    aimRef.current = null;
    if (known && (nowRef.current.started || known.missed || known.numbers.length > 0)) {
      refit(known, field);
      worldRef.current = known;
    } else {
      // Nobody has played on it yet, so it is laid anew for the size it now has.
      rngRef.current = createRng(seed);
      worldRef.current = freshMeadow(problem, field, rngRef.current);
    }
    usePlaySessionStore.getState().keep('round', uid, worldRef.current);
    show();
  };

  const wait = () => {
    aimRef.current = null;
    heldRef.current.clear();
    if (nowRef.current.started) show({ started: false });
  };
  const waitRef = useRef(wait);
  useEffect(() => {
    waitRef.current = wait;
  });
  useEffect(() => {
    if (paused) waitRef.current();
  }, [paused]);

  const lead = (aim: Aim) => {
    if (paused || !worldRef.current) return;
    aimRef.current = aim;
    if (nowRef.current.started) return;
    show({ started: true });
    if (worldRef.current.eaten.length === 0) usePlaySessionStore.getState().restartProblemTimer();
  };
  const leadRef = useRef(lead);
  useEffect(() => {
    leadRef.current = lead;
  });

  useEffect(() => {
    const byKeys = () => {
      let [x, y] = [0, 0];
      for (const code of heldRef.current) {
        x += KEYS[code]![0];
        y += KEYS[code]![1];
      }
      // Let go, it still finishes the turn it was told to make.
      if (x !== 0 || y !== 0) leadRef.current({ way: Math.atan2(y, x) });
    };
    const down = (event: KeyboardEvent) => {
      if (!KEYS[event.code] || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest('[role="dialog"]')) return;
      event.preventDefault();
      heldRef.current.add(event.code);
      byKeys();
    };
    const up = (event: KeyboardEvent) => {
      if (heldRef.current.delete(event.code)) byKeys();
    };
    const hidden = () => document.hidden && waitRef.current();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      document.removeEventListener('visibilitychange', hidden);
    };
  }, []);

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
        usePlaySessionStore.getState().restartProblemTimer();
        return show({ note: null });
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

  const running = ready && !paused && (shown?.started ?? false);
  useGameLoop(running, (dt) => {
    const world = worldRef.current;
    if (!world || usePlaySessionStore.getState().round?.status === 'lost') return;
    secondsRef.current += dt;
    const aim = aimRef.current;
    if (aim && 'to' in aim) {
      const { x, y } = world.head;
      // There, it goes on straight ahead, until the finger leads it elsewhere.
      if (Math.hypot(aim.to.x - x, aim.to.y - y) < 14) aimRef.current = null;
    }
    const visits = world.magpie !== null;
    const out = world.hedgehogs.filter(({ away }) => away <= 0).length;
    for (const happening of step(world, problem, dt, aimRef.current, rngRef.current)) {
      tell(world, happening);
    }
    const { note } = nowRef.current;
    if (note) {
      note.left -= dt;
      if (note.left <= 0) show({ note: null });
    }
    if (
      visits !== (world.magpie !== null) ||
      out !== world.hedgehogs.filter(({ away }) => away <= 0).length
    ) {
      show();
    }
    paint(world, secondsRef.current);
  });

  return {
    shown,
    meet,
    lead,
    /** The meadow as it is now, for what paints it and for the scripts that play the game. */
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
