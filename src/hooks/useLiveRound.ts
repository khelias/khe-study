/**
 * A round that moves by itself while the child leads somebody through it with a finger, the mouse or
 * the arrow keys (Numbrimadu, Sõnakosk). The game's engine moves the world, which is kept so that a
 * round left halfway goes on; here it waits for the child at the start, unless it moves `atOnce`, and again after a sheet or
 * another tab.
 */
import { useEffect, useRef, useState } from 'react';
import { keptOf, usePlaySessionStore } from '../stores/playSessionStore';
import type { RngFunction } from '../types/game';
import { createRng } from '../engine/rng';
import { useGameLoop } from './useGameLoop';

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

interface Sized {
  field: { width: number; height: number };
}

interface LiveRound<World extends Sized, Aim, More> {
  problem: { uid: string; seed: number };
  ready: boolean;
  paused: boolean;
  /** A new round moves before the child leads; one left halfway waits. */
  atOnce?: boolean;
  /** What React draws besides the world, at the start. */
  more: More;
  fresh: (field: World['field'], rng: RngFunction) => World;
  refit: (world: World, field: World['field']) => void;
  /** Something has happened in it, so it is not made anew for another size of screen. */
  begun: (world: World) => boolean;
  /** Where the arrow keys lead; null when they lead nowhere. */
  byKeys: (x: number, y: number) => Aim | null;
  /** The child leads for the first time, or again after a pause. */
  onStart?: (world: World) => void;
  tick: (world: World, dt: number) => void;
  paint: (world: World, seconds: number) => void;
}

export function useLiveRound<World extends Sized, Aim, More extends object>(
  game: LiveRound<World, Aim, More>,
) {
  const { problem, ready, paused } = game;
  const worldRef = useRef<World | null>(null);
  const [goes] = useState(() => !!game.atOnce && !keptOf<World>('round', problem.uid));
  const nowRef = useRef<More & { started: boolean }>({ ...game.more, started: goes });
  /** The world is copied, so that a view sees it has changed; where things are is painted past React. */
  const [shown, setShown] = useState<(More & { started: boolean; world: World }) | null>(null);
  const aimRef = useRef<Aim | null>(null);
  const heldRef = useRef(new Set<string>());
  const secondsRef = useRef(0);
  const rngRef = useRef(createRng(problem.seed));

  const show = (more: Partial<More & { started: boolean }> = {}) => {
    nowRef.current = { ...nowRef.current, ...more };
    if (worldRef.current) setShown({ ...nowRef.current, world: { ...worldRef.current } });
  };

  /** The world is made when its size is known, and fitted again when that changes. */
  const meet = (field: World['field']) => {
    const known = worldRef.current ?? keptOf<World>('round', problem.uid);
    const same = known?.field.width === field.width && known.field.height === field.height;
    if (known && known === worldRef.current && same) return;
    aimRef.current = null;
    if (known && (nowRef.current.started || game.begun(known))) {
      if (!same) game.refit(known, field);
      worldRef.current = known;
    } else {
      rngRef.current = createRng(problem.seed);
      worldRef.current = game.fresh(field, rngRef.current);
    }
    usePlaySessionStore.getState().keep('round', problem.uid, worldRef.current);
    show();
  };

  const wait = () => {
    aimRef.current = null;
    heldRef.current.clear();
    if (nowRef.current.started) show({ started: false } as Partial<More & { started: boolean }>);
  };
  const lead = (aim: Aim) => {
    if (paused || !worldRef.current) return;
    aimRef.current = aim;
    if (nowRef.current.started) return;
    show({ started: true } as Partial<More & { started: boolean }>);
    game.onStart?.(worldRef.current);
  };
  const byKeys = () => {
    let [x, y] = [0, 0];
    for (const code of heldRef.current) {
      x += KEYS[code]![0];
      y += KEYS[code]![1];
    }
    const aim = game.byKeys(x, y);
    if (aim !== null) lead(aim);
  };
  const latestRef = useRef({ wait, byKeys });
  useEffect(() => {
    latestRef.current = { wait, byKeys };
  });
  useEffect(() => {
    if (paused) latestRef.current.wait();
  }, [paused]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (!KEYS[event.code] || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest('[role="dialog"]')) return;
      event.preventDefault();
      heldRef.current.add(event.code);
      latestRef.current.byKeys();
    };
    const up = (event: KeyboardEvent) => {
      if (heldRef.current.delete(event.code)) latestRef.current.byKeys();
    };
    const hidden = () => document.hidden && latestRef.current.wait();
    // Another window gets the key that is let go, so a held one would lead on without the child.
    const away = () => heldRef.current.size > 0 && latestRef.current.wait();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', away);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', away);
      document.removeEventListener('visibilitychange', hidden);
    };
  }, []);

  useGameLoop(ready && !paused && (shown?.started ?? false), (dt) => {
    const world = worldRef.current;
    if (!world || usePlaySessionStore.getState().round?.status === 'lost') return;
    secondsRef.current += dt;
    game.tick(world, dt);
    game.paint(world, secondsRef.current);
  });

  return { shown, show, meet, lead, worldRef, nowRef, aimRef, rngRef, secondsRef };
}
