/**
 * Võidujooks's race over rows of three stones, each with a number: the right answer is a leap towards
 * the finish, a wrong one a stumble and a leap back, and an animal goes there at an even pace. Who wins meets a faster one next. Pure: the view holds the race.
 */
import type { FactStats } from '../learner/types';
import type { SchoolStage } from '../learner/schoolStage';
import type { FactDrillProblem, RngFunction } from '../types/game';
import { buildFactForOperator, buildFactPool, factPairKey, pickNextFact } from './factDrill';
import type { FactOperator } from './factDrill';
import { shuffle } from './rng';

/** The rivals from the slowest on, and how many answers a child gives in the time each one needs. */
export const RIVALS = [
  { animal: 'snail', answers: 6 },
  { animal: 'duck', answers: 8 },
  { animal: 'hedgehog', answers: 10 },
  { animal: 'frog', answers: 12 },
  { animal: 'owl', answers: 14 },
  { animal: 'mouse', answers: 16 },
  { animal: 'rooster', answers: 18 },
  { animal: 'rabbit', answers: 21 },
  { animal: 'fox', answers: 24 },
] as const;
export type RivalAnimal = (typeof RIVALS)[number]['animal'];
export interface Rival {
  animal: RivalAnimal;
  answers: number;
}

/** Seconds every rival takes to the finish. */
export const RACE_S = 60;
/** The fox, once beaten, comes back this many answers faster. */
const FASTER = 2;

export function rivalAt(rung: number): Rival {
  const last = RIVALS.length - 1;
  if (rung <= last) return RIVALS[Math.max(0, rung)]!;
  return { animal: 'fox', answers: RIVALS[last]!.answers + FASTER * (rung - last) };
}

/** Whom a child of a school stage meets first; one whose stage is not known, the slowest. */
export const firstRung = (stage: SchoolStage | undefined): number => Math.max(0, (stage ?? 0) - 1);

/** A race won before the rival is this far skips one. */
const EASY_WIN = 0.6;

/** Whom the child meets next; `time` is the share of the way the rival has made. A lost race goes one back. */
export function nextRung(rung: number, won: boolean, time: number): number {
  if (!won) return Math.max(0, rung - 1);
  return rung + (time < EASY_WIN ? 2 : 1);
}

/** How long a wrong stone holds the squirrel, with the right one shown; then it is a leap further back. */
export const STUMBLE_S = 1.6;
/** Stones in a row. */
export const STONES = 3;
/** A missed fact comes back after this many others, and no fact comes twice within them. */
const BACK_AFTER = 2;
const RECENT = 4;

export interface Race {
  rival: Rival;
  fact: FactDrillProblem;
  /** The numbers on the next row, the answer among them. */
  stones: number[];
  /** Rows behind the squirrel, and seconds the rival has run. */
  leaps: number;
  seconds: number;
  /** Seconds left of a stumble, during which no stone is taken. */
  stumble: number;
  recent: string[];
  /** Missed facts, and how many others come before each of them. */
  owed: { fact: FactDrillProblem; after: number }[];
}

/** The answer and two numbers a child comes to by a slip, in any order. */
export function stonesFor(
  { factorA: a, factorB: b, opSymbol, answer }: FactDrillProblem,
  rng: RngFunction,
): number[] {
  const slips =
    opSymbol === '×'
      ? [answer - a, answer + a, answer - b, answer + b, answer + 1, answer - 1]
      : [
          answer - 1,
          answer + 1,
          answer - 2,
          answer + 2,
          ...(answer > 20 ? [answer - 10, answer + 10] : []),
        ];
  const near = [...new Set(slips)].filter((n) => n !== answer && n >= 0);
  return shuffle([answer, ...shuffle(near, rng).slice(0, STONES - 1)], rng);
}

export const startRace = (fact: FactDrillProblem, rung: number, rng: RngFunction): Race => ({
  rival: rivalAt(rung),
  fact,
  stones: stonesFor(fact, rng),
  leaps: 0,
  seconds: 0,
  stumble: 0,
  recent: [pairOf(fact)],
  owed: [],
});

/** The key under which the pool knows a fact, whichever way round it is asked. */
function pairOf({ opSymbol, answer, factorA, factorB }: FactDrillProblem): string {
  return opSymbol === '÷' ? factPairKey(answer, factorB) : factPairKey(factorA, factorB);
}

/** The fact as it is asked, which is also what the learner's record calls it. */
export const factName = ({ factorA, opSymbol, factorB }: FactDrillProblem): string =>
  `${factorA}${opSymbol}${factorB}`;

function nextFact(
  race: Race,
  rng: RngFunction,
  factsKnown?: Readonly<Record<string, FactStats>>,
): Pick<Race, 'fact' | 'stones' | 'recent' | 'owed'> {
  const { factorRange, opSymbol } = race.fact;
  const owed = race.owed.map((one) => ({ ...one, after: one.after - 1 }));
  const due = owed.find(({ after }) => after < 0);
  if (due) {
    return {
      fact: due.fact,
      stones: stonesFor(due.fact, rng),
      recent: race.recent,
      owed: owed.filter((one) => one !== due),
    };
  }
  const pair = pickNextFact(buildFactPool(factorRange), new Set(race.recent), rng, factsKnown);
  const fact = buildFactForOperator(
    opSymbol as FactOperator,
    pair ?? factorRange,
    factorRange,
    rng,
  );
  return {
    fact,
    stones: stonesFor(fact, rng),
    recent: [...race.recent, pairOf(fact)].slice(-RECENT),
    owed,
  };
}

export const isWon = ({ leaps, rival }: Race): boolean => leaps >= rival.answers;
/** Whether the squirrel is at least as far as the rival. */
export const isAhead = ({ leaps, rival, seconds }: Race): boolean =>
  leaps / rival.answers >= seconds / RACE_S;
export const isLost = ({ seconds }: Race): boolean => seconds >= RACE_S;

/**
 * Leaps a minute in a won race. The clock starts with the first leap, so the time is that of the ones
 * after it, and an even pace is the same against every rival, though their ways are not equally long.
 */
export const paceOf = ({ rival, seconds }: Race): number =>
  seconds > 0 ? Math.round(((rival.answers - 1) / seconds) * 60) : 0;

/** The race after an answer: a leap and the next fact, or a stumble over this one. */
export function answerFact(
  race: Race,
  value: number,
  rng: RngFunction,
  factsKnown?: Readonly<Record<string, FactStats>>,
): Race {
  if (value === race.fact.answer) {
    return { ...race, leaps: race.leaps + 1, ...nextFact(race, rng, factsKnown) };
  }
  return {
    ...race,
    stumble: STUMBLE_S,
    owed: [...race.owed, { fact: race.fact, after: BACK_AFTER }],
  };
}

/** The race `dt` seconds on; after a stumble the squirrel is a leap further back, at another fact. */
export function runOn(
  race: Race,
  dt: number,
  rng: RngFunction,
  factsKnown?: Readonly<Record<string, FactStats>>,
): Race {
  const seconds = Math.min(RACE_S, race.seconds + dt);
  if (race.stumble <= 0) return { ...race, seconds };
  const stumble = Math.max(0, race.stumble - dt);
  return stumble > 0
    ? { ...race, seconds, stumble }
    : {
        ...race,
        seconds,
        stumble,
        leaps: Math.max(0, race.leaps - 1),
        ...nextFact(race, rng, factsKnown),
      };
}
