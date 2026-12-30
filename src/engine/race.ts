/**
 * Võidujooks's race over rows of three stones, each with a number: the right answer is a leap towards
 * the finish, a wrong one a stumble and a leap back, and an animal goes there at an even pace. Who wins meets a faster one next. Pure: the view holds the race.
 */
import type { FactStats } from '../learner/types';
import type { SchoolStage } from '../learner/schoolStage';
import type { FactDrillProblem, RngFunction } from '../types/game';
import { buildFactForOperator, buildFactPool, factPairKey } from './factDrill';
import type { FactOperator } from './factDrill';
import { factsAt, pairsOf, sumBandAt } from './numberLadder';
import { getRandom, shuffle } from './rng';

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

interface Owed {
  fact: FactDrillProblem;
  /** How many others come before it. */
  after: number;
  /** It was missed in this race, so that a right answer now does not say it is known. */
  again: boolean;
}

export interface Race {
  /** None in the endless game, which is over when the lives are. */
  rival: Rival | null;
  fact: FactDrillProblem;
  /** The fact on the stones was missed in this race. */
  again: boolean;
  /** The numbers on the next row, the answer among them. */
  stones: number[];
  /** Rows behind the squirrel, and seconds the rival has run. */
  leaps: number;
  seconds: number;
  /** Seconds left of a stumble, during which no stone is taken. */
  stumble: number;
  recent: string[];
  /** Missed facts that come back, in this race or since an earlier day. */
  owed: Owed[];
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

/** `rung` is null for the endless game; `missed` are facts that went wrong on an earlier day. */
export const startRace = (
  fact: FactDrillProblem,
  rung: number | null,
  rng: RngFunction,
  missed: readonly FactDrillProblem[] = [],
): Race => ({
  rival: rung === null ? null : rivalAt(rung),
  fact,
  again: false,
  stones: stonesFor(fact, rng),
  leaps: 0,
  seconds: 0,
  stumble: 0,
  recent: [pairOf(fact)],
  owed: missed.map((one, i) => ({ fact: one, after: i * (BACK_AFTER + 1), again: false })),
});

/** The key under which the pool knows a fact, whichever way round it is asked. */
export function pairOf({ opSymbol, answer, factorA, factorB }: FactDrillProblem): string {
  return opSymbol === '÷' ? factPairKey(answer, factorB) : factPairKey(factorA, factorB);
}

/** The fact as it is asked, which is also what the learner's record calls it. */
export const factName = ({ factorA, opSymbol, factorB }: FactDrillProblem): string =>
  `${factorA}${opSymbol}${factorB}`;

const ASKED = /^(\d+)([×+−÷x])(\d+)$/;

interface Tally {
  attempts: number;
  correct: number;
}

/** The learner's record of one operator's facts by their pool keys (`pairOf`), as it names them as asked (`factName`). */
export function byPair(
  factsKnown: Readonly<Record<string, FactStats>> | undefined,
  op: string,
): Record<string, Tally> {
  const pairs: Record<string, Tally> = {};
  for (const [name, { attempts, correct }] of Object.entries(factsKnown ?? {})) {
    const [, left = '', sign, right = ''] = ASKED.exec(name) ?? [];
    // `3x7` is how other games keep a product.
    if (sign !== op && !(sign === 'x' && op === '×')) continue;
    const a = Number(left);
    const b = Number(right);
    // 21÷3 is Numbrimadu's way round of the race's 21÷7, one pair of 3 and 7.
    if (op === '÷' && (b === 0 || a % b !== 0)) continue;
    const key = op === '÷' ? factPairKey(a / b, b) : factPairKey(a, b);
    const before = pairs[key] ?? { attempts: 0, correct: 0 };
    pairs[key] = { attempts: before.attempts + attempts, correct: before.correct + correct };
  }
  return pairs;
}

/** How much likelier than a known pair one always missed is picked, and one not met yet. */
const MISSED_WEIGHT = 5;
const UNMET_WEIGHT = 2;

/** A pair of the pool, likelier the more often the learner missed it; one met just now waits. */
function weakPair(
  pool: ReadonlyArray<readonly [number, number]>,
  recent: ReadonlySet<string>,
  known: Readonly<Record<string, Tally>>,
  rng: RngFunction,
): readonly [number, number] | undefined {
  const fresh = pool.filter(([a, b]) => !recent.has(factPairKey(a, b)));
  const source = fresh.length > 0 ? fresh : pool;
  const weights = source.map(([a, b]) => {
    const tally = known[factPairKey(a, b)];
    return tally && tally.attempts > 0
      ? 1 + (MISSED_WEIGHT - 1) * (1 - tally.correct / tally.attempts)
      : UNMET_WEIGHT;
  });
  let left = rng() * weights.reduce((sum, w) => sum + w, 0);
  return source.find((_, i) => (left -= weights[i] ?? 0) < 0) ?? source[source.length - 1];
}

/** A sum of the level, in the order school teaches them, for the endless game. */
export function factAt(
  { opSymbol, factorRange }: FactDrillProblem,
  level: number,
  recent: ReadonlySet<string>,
  rng: RngFunction,
): FactDrillProblem {
  const op = opSymbol as FactOperator;
  const [least, most] = factorRange;
  const sums = op === '+' || op === '−';
  const pairs = sums
    ? pairsOf(sumBandAt(most > 20 ? 100 : 20, level)).map(([a, b]): [number, number] =>
        op === '+' ? [a, b] : [b, a + b],
      )
    : factsAt(most > 5 ? 10 : 5, level)
        // Only what the game says it asks.
        .filter(([a, b]) => Math.min(a, b) >= least && Math.max(a, b) <= most)
        .map(([a, b]): [number, number] => (rng() < 0.5 ? [a, b] : [b, a]));
  const fresh = pairs.filter(([a, b]) => !recent.has(factPairKey(a, b)));
  return buildFactForOperator(op, getRandom(fresh, rng) ?? pairs[0] ?? [2, 2], factorRange, rng);
}

/** How the race picks a fact that is not owed: by what the learner knows, or by the endless game's level. */
export interface Picks {
  factsKnown?: Readonly<Record<string, FactStats>>;
  level?: () => number;
}

function nextFact(
  race: Race,
  rng: RngFunction,
  { factsKnown, level }: Picks,
): Pick<Race, 'fact' | 'stones' | 'recent' | 'owed' | 'again'> {
  const { factorRange, opSymbol } = race.fact;
  const owed = race.owed.map((one) => ({ ...one, after: one.after - 1 }));
  const due = owed.find(({ after }) => after < 0);
  if (due) {
    return {
      fact: due.fact,
      again: due.again,
      stones: stonesFor(due.fact, rng),
      recent: race.recent,
      owed: owed.filter((one) => one !== due),
    };
  }
  const recent = new Set(race.recent);
  const pick = () =>
    buildFactForOperator(
      opSymbol as FactOperator,
      weakPair(buildFactPool(factorRange), recent, byPair(factsKnown, opSymbol), rng) ??
        factorRange,
      factorRange,
      rng,
    );
  const fact = level ? factAt(race.fact, level(), recent, rng) : pick();
  return {
    fact,
    again: false,
    stones: stonesFor(fact, rng),
    recent: [...race.recent, pairOf(fact)].slice(-RECENT),
    owed,
  };
}

export const isWon = ({ leaps, rival }: Race): boolean => rival !== null && leaps >= rival.answers;
/** Whether the squirrel is at least as far as the rival. */
export const isAhead = ({ leaps, rival, seconds }: Race): boolean =>
  rival === null || leaps / rival.answers >= seconds / RACE_S;
export const isLost = ({ rival, seconds }: Race): boolean => rival !== null && seconds >= RACE_S;

/**
 * Leaps a minute in a won race. The clock starts with the first leap, so the time is that of the ones
 * after it, and an even pace is the same against every rival, though their ways are not equally long.
 */
export const paceOf = ({ rival, seconds }: Race): number =>
  rival && seconds > 0 ? Math.round(((rival.answers - 1) / seconds) * 60) : 0;

/** The race after an answer: a leap and the next fact, or a stumble over this one. */
export function answerFact(race: Race, value: number, rng: RngFunction, picks: Picks = {}): Race {
  if (value === race.fact.answer) {
    return { ...race, leaps: race.leaps + 1, ...nextFact(race, rng, picks) };
  }
  return {
    ...race,
    stumble: STUMBLE_S,
    owed: [...race.owed, { fact: race.fact, after: BACK_AFTER, again: true }],
  };
}

/** The race `dt` seconds on; after a stumble the squirrel is a leap further back, at another fact. */
export function runOn(race: Race, dt: number, rng: RngFunction, picks: Picks = {}): Race {
  const seconds = race.rival ? Math.min(RACE_S, race.seconds + dt) : race.seconds;
  if (race.stumble <= 0) return { ...race, seconds };
  const stumble = Math.max(0, race.stumble - dt);
  return stumble > 0
    ? { ...race, seconds, stumble }
    : {
        ...race,
        seconds,
        stumble,
        leaps: Math.max(0, race.leaps - 1),
        ...nextFact(race, rng, picks),
      };
}
