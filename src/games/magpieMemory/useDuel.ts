/**
 * A round of pairs against the magpie: one board, and another for each life when the magpie finds
 * more. All its time is the game loop's, so a sheet stops it.
 */
import { useRef } from 'react';
import { callOut, useVoices } from '../../components/animals/voices';
import { playMoment, playSinger, playSound } from '../../engine/audio';
import {
  faceAt,
  freshDuel,
  isGone,
  isOver,
  isPair,
  isWon,
  magpiePicks,
  partnerOf,
  seen,
  swapAfter,
  swapped,
  taken,
  type Duel,
  type HiddenBoard,
  type Player,
  pairsIn,
} from '../../engine/magpieMemory';
import { createRng, getRandom } from '../../engine/rng';
import { useGameLoop } from '../../hooks/useGameLoop';
import { usePhases } from '../../hooks/usePhases';
import { keptOf, usePlaySessionStore } from '../../stores/playSessionStore';
import type { HiddenPairsProblem } from '../../types/game';
import type { GameViewProps } from '../registry';
import { SINGERS } from '../../engine/songTrain';
import type { Perch } from './layout';
import { voiceOf } from './pictures';

const CALLERS = ['magpie', ...SINGERS];

/**
 * `mine` while the child picks, and the magpie may still be on its way home. Two that are no pair are
 * `seen` and covered again, two that are one are `taken`. On its turn the magpie `flies` from heap to
 * heap, at times it `swaps` two. The hint has two `shown`; the board is `over` when all are found, and once it
 * is told, one the magpie won is `lost`.
 */
type Phase = 'mine' | 'seen' | 'taken' | 'flies' | 'swaps' | 'shown' | 'over' | 'lost';

export interface Play extends Duel {
  phase: Phase;
  /** Which of the round's boards. */
  board: number;
  turn: Player;
  /** Whoever's turn it is has just found a pair. */
  again: boolean;
  /** The heaps turned over. */
  open: readonly number[];
  /** The heaps the magpie is after, the two it swaps, or the two the hint shows. */
  picks: readonly [number, number] | null;
  from: Perch;
  to: Perch;
  helped: boolean;
  /** The magpie shows what a pair is before the child begins. */
  shows: boolean;
}

/** Seconds. The magpie looks round before it leaves home, flies to a heap and lets it be seen. */
export const FLIES = { looks: 0.45, over: 0.5, all: 1.25 };
/** When there is anything on its way. */
export const MOVES: ReadonlySet<Phase> = new Set<Phase>(['mine', 'flies', 'swaps', 'over']);
export const SWAPS = { over: 0.8, all: 2.3 };
const LASTS = { seen: 1.4, taken: 1.5, shown: 2, over: 1.5, lost: 1.3 };

const fresh = (boards: readonly HiddenBoard[], board: number): Play => ({
  ...freshDuel(boards[board]!),
  phase: 'mine',
  board,
  turn: 'child',
  again: false,
  open: [],
  picks: null,
  from: 'home',
  to: 'home',
  helped: false,
  shows: false,
});

/** The heaps of the pair the magpie shows. */
export const pairShown = ({
  boards: [board = []],
  seed,
}: Pick<HiddenPairsProblem, 'boards' | 'seed'>): [number, number] => {
  const first = seed % Math.max(1, board.length);
  return [first, partnerOf(board, freshDuel(board), first)];
};

/** A round begins with the magpie turning over a pair, which is then covered again. */
const shown = (problem: HiddenPairsProblem): Play => {
  const picks = pairShown(problem);
  const play = fresh(problem.boards, 0);
  return { ...play, phase: 'flies', turn: 'magpie', picks, to: picks[0], shows: true };
};

const withFound = (play: Play, board: HiddenBoard): Duel['found'] =>
  taken(board, play, play.open[0]!, play.turn);

/** A board left before its end: a pair just found is kept, and it is the child's turn. */
const goOn = (play: Play, boards: readonly HiddenBoard[]): Play => {
  const board = boards[play.board]!;
  if (play.phase === 'over') return play;
  if (play.phase === 'lost') return fresh(boards, play.board + 1);
  const found = play.phase === 'taken' ? withFound(play, board) : play.found;
  return {
    ...play,
    phase: 'mine',
    turn: 'child',
    again: play.turn === 'child' && (play.again || play.phase === 'taken'),
    // The last pair is found with the child there, or nobody would see who won.
    found: isOver(board, { ...play, found }) ? play.found : found,
    open: play.phase === 'mine' || play.phase === 'shown' ? play.open : [],
    picks: null,
    from: 'home',
    to: 'home',
    shows: false,
  };
};

/** `paint` moves the magpie and the heaps it swaps, on every frame, past React. */
export function useDuel(
  problem: HiddenPairsProblem,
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
  paint: (play: Play, since: number) => void,
) {
  const { uid, boards, skill, seed } = problem;
  useVoices(CALLERS);
  const {
    now: play,
    nowRef: playRef,
    sinceRef,
    change,
  } = usePhases(
    () => {
      const kept = keptOf<Play>('round', uid);
      return kept ? goOn(kept, boards) : shown(problem);
    },
    (now) => usePlaySessionStore.getState().keep('round', uid, now),
  );
  const rngRef = useRef(createRng(seed));
  const boardNow = () => boards[playRef.current.board]!;

  /** Turns a heap over; both players see what comes up. */
  const turnOver = (heap: number) => {
    const now = playRef.current;
    const { knows } = now.shows ? now : seen(now, heap, skill, rngRef.current);
    change({ knows, open: [...now.open, heap] });
    playSound('leaves', soundEnabled);
    const { kind, text } = faceAt(boardNow(), now, heap);
    const voice = kind === 'picture' ? voiceOf(text) : undefined;
    if (voice && !callOut(voice, soundEnabled)) playSinger(voice, soundEnabled);
  };
  const judge = () => {
    const now = playRef.current;
    const [a, b] = now.open;
    // The magpie the child did not wait for is home by now.
    const from = now.to;
    if (now.shows) return change({ phase: 'seen', from });
    if (!isPair(boardNow(), now, a!, b!)) return change({ phase: 'seen', from });
    change({ phase: 'taken', from });
    if (now.turn === 'child') playSound('correct', soundEnabled);
    else callOut('magpie', soundEnabled);
  };
  const flyTo = (heap: number) => change({ phase: 'flies', from: playRef.current.to, to: heap });
  const magpieGoes = (more: Partial<Play> = {}) => {
    const picks = magpiePicks(boardNow(), playRef.current, rngRef.current);
    change({ ...more, phase: 'flies', open: [], picks, from: playRef.current.to, to: picks[0] });
  };
  /** The child need not wait until the magpie is home. */
  const flyHome = (more: Partial<Play> = {}) =>
    change({
      phase: 'mine',
      turn: 'child',
      open: [],
      picks: null,
      from: playRef.current.to,
      to: 'home',
      ...more,
    });

  const afterSeen = () => {
    if (playRef.current.shows) return flyHome({ shows: false });
    if (playRef.current.turn === 'child') {
      return magpieGoes({ turn: 'magpie', again: false });
    }
    const rest = { turns: playRef.current.turns + 1, again: false, open: [] };
    const picks = swapAfter(boardNow(), { ...playRef.current, ...rest }, skill, rngRef.current);
    if (!picks) return flyHome(rest);
    change({ ...rest, phase: 'swaps', picks, from: playRef.current.to, to: picks[0] });
    callOut('magpie', soundEnabled);
  };
  const afterTaken = () => {
    const now = playRef.current;
    playSound('nut', soundEnabled);
    change({ found: withFound(now, boardNow()), again: true, open: [] });
    if (!isOver(boardNow(), playRef.current)) {
      return now.turn === 'child' ? change({ phase: 'mine' }) : magpieGoes();
    }
    change({ phase: 'over', from: now.to, to: 'home' });
    const won = isWon(playRef.current);
    playMoment(won ? 'right' : 'wrong', soundEnabled);
    if (won) onAnswer(true, { revealed: now.helped, met: pairsIn(boardNow()) });
  };
  /** Who won is read before the heart goes, and with the last one the round. */
  const afterOver = () => {
    if (isWon(playRef.current)) return;
    change({ phase: 'lost', from: 'home' });
    onAnswer(false, { met: pairsIn(boardNow()) });
  };
  /** The next board is laid, unless that was the last life. */
  const afterLost = () => {
    if (usePlaySessionStore.getState().round?.status === 'lost') return;
    change(fresh(boards, playRef.current.board + 1));
    usePlaySessionStore.getState().startTask();
  };

  useGameLoop(ready && !paused, (dt) => {
    const { phase, from, open, picks } = playRef.current;
    if (phase === 'mine' && from === 'home') return;
    const before = sinceRef.current;
    const since = (sinceRef.current += dt);
    const passes = (at: number) => before < at && since >= at;
    if (MOVES.has(phase)) paint(playRef.current, since);
    switch (phase) {
      case 'flies': {
        const waits = from === 'home' ? FLIES.looks : 0;
        if (passes(waits + FLIES.over)) turnOver(playRef.current.to as number);
        if (since < waits + FLIES.all) return;
        return open.length === 1 ? flyTo(picks![1]) : judge();
      }
      case 'swaps':
        if (passes(SWAPS.over)) playSound('leaves', soundEnabled);
        if (since < SWAPS.all) return;
        return flyHome({ under: swapped(playRef.current, ...picks!).under, from: picks![1] });
      case 'seen':
        if (since >= LASTS.seen) afterSeen();
        return;
      case 'taken':
        if (since >= LASTS.taken) afterTaken();
        return;
      case 'over':
        if (since >= LASTS.over) afterOver();
        return;
      case 'lost':
        if (since >= LASTS.lost) afterLost();
        return;
      case 'mine':
        if (since >= FLIES.over) change({ from: 'home' });
        return;
      case 'shown':
        if (since >= LASTS.shown) change({ phase: 'mine', picks: null });
    }
  });

  const picking = () => playRef.current.phase === 'mine' && !paused;
  return {
    play,
    sinceRef,
    turn: (heap: number) => {
      const now = playRef.current;
      if (!picking() || now.open.includes(heap) || isGone(boardNow(), now, heap)) return;
      turnOver(heap);
      if (playRef.current.open.length === 2) judge();
    },
    /** Shows a pair for a moment, the one of the heap turned over if there is one, if `pay` goes through. */
    showPair: (pay: () => boolean) => {
      const now = playRef.current;
      if (!picking() || !pay()) return;
      const left = now.under.map((_, one) => one).filter((one) => !isGone(boardNow(), now, one));
      // Any pair, or the next hint would show the same one again.
      const heap = now.open[0] ?? getRandom(left, rngRef.current)!;
      change({
        phase: 'shown',
        helped: true,
        from: 'home',
        picks: [heap, partnerOf(boardNow(), now, heap)],
      });
      playSound('leaves', soundEnabled);
    },
  };
}
