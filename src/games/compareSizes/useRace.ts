/**
 * The race's course: two heaps are uncovered, the magpie flies, someone gets them, and after the
 * round's last pair both hoards are counted. All its time is the game loop's, so a sheet stops it.
 */
import { useRef, useState } from 'react';
import {
  answerOf,
  firstFlight,
  nextFlight,
  pairOf,
  PAIRS,
  shareOut,
  type Grab,
  type NutPair,
  type Shared,
  pairName,
} from '../../engine/magpieRace';
import { playMoment, playSound } from '../../engine/audio';
import { useGameLoop } from '../../hooks/useGameLoop';
import { useGameStore } from '../../stores/gameStore';
import { keptOf, usePlaySessionStore } from '../../stores/playSessionStore';
import type { GameViewProps } from '../registry';
import type { CompareSizesProblem } from '../../types/game';
import { nutsToOne } from './layout';

/**
 * `covered` before the leaves fly off, `flying` while the child can grab, `shared` as the nuts go to
 * whoever got them. After two late pairs in a row the magpie `rests` until the child is back.
 */
type Phase = 'covered' | 'flying' | 'shared' | 'rests' | 'counting';

export interface Race {
  turn: number;
  phase: Phase;
  pair: NutPair;
  grab: Grab | 'late' | null;
  shared: Shared | null;
  /** How much of its flight the magpie had flown when the nuts were shared. */
  flown: number;
  child: number;
  magpie: number;
  /** The hint holds the magpie where it is. */
  held: boolean;
  /** Steps of the count at the end. */
  counted: number;
}

const COVERED_S = { first: 1.8, next: 0.7 };
const SHARED_S = 1.7;
/** After the last pair, within the config's `arrivalMs`. */
const COUNT = { afterS: 1.1, stepS: 0.06 };
const LATE_IN_A_ROW = 2;

/** Seconds in this phase, the magpie's share of its flight, and how the child has done so far. */
interface Clock {
  since: number;
  part: number;
  flight: number;
  right: number;
  late: number;
}

/** A race left before its end: the heaps that lay open are covered again. */
const goOn = ({ race, clock }: { race: Race; clock: Clock }): { race: Race; clock: Clock } =>
  race.phase === 'flying'
    ? {
        race: { ...race, phase: 'covered' },
        clock: { ...clock, since: 0, part: 0 },
      }
    : { race, clock: { ...clock, since: 0 } };

const stepsOf = ({ child, magpie }: Race): number => {
  const most = Math.max(child, magpie);
  return Math.ceil(most / nutsToOne(most));
};

/** `move` puts the magpie at a share of its flight to a pair; it is called on every frame, past React. */
export function useRace(
  problem: CompareSizesProblem,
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
  move: (part: number, pair: NutPair) => void,
) {
  const [first] = useState((): { race: Race; clock: Clock } => {
    const kept = keptOf<{ race: Race; clock: Clock }>('round', problem.uid);
    if (kept) return goOn(kept);
    return {
      race: {
        turn: 0,
        phase: 'covered',
        pair: problem.pairs[0]!,
        grab: null,
        shared: null,
        flown: 0,
        child: 0,
        magpie: 0,
        held: false,
        counted: 0,
      },
      clock: { since: 0, part: 0, flight: firstFlight, right: 0, late: 0 },
    };
  });
  const [race, setRace] = useState(first.race);
  /** The race as the loop knows it: a frame may come before React has drawn the last change. */
  const raceRef = useRef(race);
  const clockRef = useRef(first.clock);

  const change = (to: Partial<Race>) => {
    if (to.phase) clockRef.current.since = 0;
    raceRef.current = { ...raceRef.current, ...to };
    setRace(raceRef.current);
    usePlaySessionStore
      .getState()
      .keep('round', problem.uid, { race: raceRef.current, clock: { ...clockRef.current } });
  };

  const settle = (grab: Grab | 'late') => {
    const { pair, child, magpie } = raceRef.current;
    const clock = clockRef.current;
    const right = grab === answerOf(pair);
    const shared = shareOut(pair, grab);
    clock.flight = nextFlight(clock.flight, right);
    clock.late = grab === 'late' ? clock.late + 1 : 0;
    if (right) clock.right += 1;
    change({
      phase: 'shared',
      grab,
      shared,
      flown: clock.part,
      child: child + shared.child,
      magpie: magpie + shared.magpie,
      held: false,
    });
    if (grab === 'late') {
      playSound('take', soundEnabled);
      // No answer, but the pair was shown.
      useGameStore.getState().noteAsked(problem.type, [pairName(pair)]);
      usePlaySessionStore.getState().noteMiss();
    } else {
      playMoment(right ? 'right' : 'wrong', soundEnabled);
      onAnswer(right, { item: pairName(pair) });
    }
  };

  const uncover = () => {
    change({ phase: 'flying' });
    playSound('lay', soundEnabled);
    usePlaySessionStore.getState().restartProblemTimer();
  };

  const next = () => {
    const turn = raceRef.current.turn + 1;
    const rests = clockRef.current.late >= LATE_IN_A_ROW;
    if (rests) clockRef.current.late = 0;
    clockRef.current.part = 0;
    change({
      phase: rests ? 'rests' : 'covered',
      turn,
      pair: pairOf(problem.pairs, turn) ?? raceRef.current.pair,
      grab: null,
      shared: null,
    });
    usePlaySessionStore.getState().startTask();
  };

  useGameLoop(ready && !paused, (dt) => {
    const clock = clockRef.current;
    const { phase, turn, pair, held, counted } = raceRef.current;
    clock.since += dt;
    if (phase === 'covered') {
      if (clock.since >= (turn === 0 ? COVERED_S.first : COVERED_S.next)) uncover();
    } else if (phase === 'flying') {
      if (!held) clock.part += dt / (clock.flight * pair.long);
      if (clock.part >= 1) settle('late');
    } else if (phase === 'shared') {
      if (clock.right >= PAIRS) {
        if (clock.since >= COUNT.afterS) change({ phase: 'counting' });
      } else if (clock.since >= SHARED_S) {
        // A lost round stays as it is until its end screen.
        if (usePlaySessionStore.getState().round?.status !== 'lost') next();
      }
    } else if (phase === 'counting') {
      const now = Math.min(stepsOf(raceRef.current), Math.floor(clock.since / COUNT.stepS));
      if (now > counted) {
        change({ counted: now });
        playSound('nut', soundEnabled);
      }
    }
    move(clock.part, raceRef.current.pair);
  });

  return {
    race,
    /** Both hoards are counted. */
    done: race.phase === 'counting' && race.counted >= stepsOf(race),
    grab: (what: Grab) => {
      if (raceRef.current.phase === 'flying' && !paused) settle(what);
    },
    /** Holds the magpie if there is one to hold and `pay` goes through. */
    hold: (pay: () => boolean) => {
      if (raceRef.current.phase === 'flying' && !raceRef.current.held && pay()) {
        change({ held: true });
      }
    },
    wake: () => change({ phase: 'covered' }),
  };
}
