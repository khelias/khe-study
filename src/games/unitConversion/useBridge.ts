/**
 * A round of Sild: five gaps bridged to the exact length, and three times a bridge that holds only so
 * much or a trough to fill. All its time is the game loop's, so a sheet stops it.
 */
import { callOut, useVoices } from '../../components/animals/voices';
import { playMoment, playSound } from '../../engine/audio';
import { bridgeName, crossed, lay, mended, type BridgeTask, type Laid } from '../../engine/bridge';
import { useGameLoop } from '../../hooks/useGameLoop';
import { usePhases } from '../../hooks/usePhases';
import { keptOf, usePlaySessionStore } from '../../stores/playSessionStore';
import type { UnitConversionProblem } from '../../types/game';
import { setsOff, smooth } from '../../utils/smooth';
import type { GameViewProps } from '../registry';
import { splashAfter } from './layout';

/**
 * `pick` while the child lays, pours or sends animals, `over` when it was too much, `walk` as somebody
 * crosses or comes to the trough, where it `drinks`, `left` when both trips are gone and somebody still
 * waits, `done` with all over.
 */
type Phase = 'pick' | 'over' | 'walk' | 'drinks' | 'left' | 'done';

export interface Play extends Laid {
  phase: Phase;
  turn: number;
  missed: boolean;
  /** The hint says how much is missing. */
  hinted: boolean;
}

const LASTS: Record<Exclude<Phase, 'pick'>, number> = {
  over: 1.9,
  walk: 3,
  drinks: 1.6,
  left: 2.2,
  done: 1.1,
};
const TO_TROUGH = 1.6;
const LAID_SOUNDS = { gap: 'lay', boardwalk: 'lay', trough: 'splash', load: 'hop' } as const;

const fresh = (turn: number): Play => ({
  phase: 'pick',
  turn,
  taken: [],
  gone: [],
  missed: false,
  hinted: false,
});

/** A round left before its end: what was right is over, what was too much is mended. */
const goOn = (play: Play, tasks: readonly BridgeTask[]): Play => {
  const { phase, turn } = play;
  const task = tasks[turn]!;
  if (phase === 'over' || phase === 'left')
    return { ...play, phase: 'pick', ...mended(task, play) };
  if (phase === 'pick' || (phase === 'walk' && task.kind === 'load')) {
    return { ...play, phase: 'pick' };
  }
  return fresh(turn + 1);
};

/** `walk` moves who crosses, on every frame, past React. */
export function useBridge(
  { uid, tasks }: UnitConversionProblem,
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
  walk: (task: BridgeTask, taken: readonly number[], share: number) => void,
) {
  useVoices(tasks.flatMap((task) => (task.kind === 'trough' ? [task.who] : [])));
  const {
    now: play,
    nowRef: playRef,
    sinceRef,
    change,
  } = usePhases(
    () => {
      const kept = keptOf<Play>('round', uid);
      return kept ? goOn(kept, tasks) : fresh(0);
    },
    (now) => usePlaySessionStore.getState().keep('round', uid, now),
  );
  const taskNow = () => tasks[playRef.current.turn]!;

  const wrong = (phase: 'over' | 'left') => {
    const { missed } = playRef.current;
    const task = taskNow();
    change({ phase, missed: true });
    playMoment('wrong', soundEnabled);
    // One gap or trough costs one life at most: a child who tries on is not sent home from it.
    if (missed && task.kind !== 'load') return usePlaySessionStore.getState().noteMiss();
    onAnswer(false, { item: bridgeName(task) });
  };
  const right = () => {
    playMoment('right', soundEnabled);
    onAnswer(true, { revealed: playRef.current.missed, item: bridgeName(taskNow()) });
  };
  const next = () => {
    const turn = playRef.current.turn + 1;
    if (turn === tasks.length) return;
    change(fresh(turn));
    usePlaySessionStore.getState().restartProblemTimer();
  };

  const over = () => {
    const task = taskNow();
    if (task.kind === 'trough') {
      callOut(task.who, soundEnabled);
      return change({ phase: 'drinks' });
    }
    if (task.kind !== 'load') return next();
    const went = crossed(task, playRef.current);
    change({ gone: [...playRef.current.gone, ...playRef.current.taken], taken: [] });
    if (went === 'left') wrong('left');
    else {
      change({ phase: went === 'all' ? 'done' : 'pick' });
      if (went === 'all') right();
    }
  };

  useGameLoop(ready && !paused, (dt) => {
    const { phase, taken } = playRef.current;
    if (phase === 'pick') return;
    const task = taskNow();
    const before = sinceRef.current;
    const since = (sinceRef.current += dt);
    const splash = splashAfter(task) / 1000;
    if (phase === 'over' && before < splash && since >= splash) playSound('splash', soundEnabled);
    const share = since / (phase === 'walk' && task.kind === 'trough' ? TO_TROUGH : LASTS[phase]);
    if (phase === 'walk') walk(task, taken, (task.kind === 'trough' ? smooth : setsOff)(share));
    if (share < 1) return;
    if (phase === 'walk') over();
    else if (phase === 'done' || phase === 'drinks') next();
    else if (usePlaySessionStore.getState().round?.status !== 'lost') {
      // A lost round stays as it is until its end screen.
      change({ phase: 'pick', ...mended(task, playRef.current) });
    }
  });

  const picks = () => playRef.current.phase === 'pick' && !paused;
  return {
    play,
    /** Lays a piece, or takes it back. */
    toggle: (i: number) => {
      if (!picks() || playRef.current.gone.includes(i)) return;
      const task = taskNow();
      const { taken, comes } = lay(task, playRef.current.taken, i);
      change({ taken });
      playSound(comes === 'less' ? 'take' : LAID_SOUNDS[task.kind], soundEnabled);
      if (comes === 'over') wrong('over');
      else if (comes === 'fits') {
        change({ phase: 'walk' });
        right();
      }
    },
    /** Sends the animals on the bridge over it. */
    go: () => {
      if (picks() && taskNow().kind === 'load' && playRef.current.taken.length > 0) {
        change({ phase: 'walk' });
      }
    },
    /** Says how much is missing if `pay` goes through. */
    showRest: (pay: () => boolean) => {
      if (picks() && !playRef.current.hinted && pay()) change({ hinted: true });
    },
  };
}
