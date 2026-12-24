import type { LearnerProfile } from './types';

export interface WeakSum {
  /** As it is written: `7 × 8`. */
  sum: string;
  attempts: number;
  correct: number;
}

const SUM = /^(\d+)([x×+−÷])(\d+)$/;
/** One slip says nothing yet, and a sum mostly right is known. */
const LEAST_ATTEMPTS = 2;
const KNOWN_FROM = 0.8;

/** The games write `7x8` and `8×7` for what is one sum to a parent. */
const sumOf = (a: number, sign: string, b: number): string =>
  (sign === '×' || sign === '+') && a > b ? `${b} ${sign} ${a}` : `${a} ${sign} ${b}`;

/** The sums a learner gets wrong the most, for the parent; other facts (constellations) are no sums. */
export function weakestSums(
  { skillMastery }: Pick<LearnerProfile, 'skillMastery'>,
  most = 8,
): WeakSum[] {
  const all = new Map<string, WeakSum>();
  for (const { factsKnown = {} } of Object.values(skillMastery)) {
    for (const [key, { attempts, correct }] of Object.entries(factsKnown)) {
      const [, a, sign, b] = SUM.exec(key) ?? [];
      if (!sign) continue;
      const sum = sumOf(Number(a), sign === 'x' ? '×' : sign, Number(b));
      const before = all.get(sum) ?? { sum, attempts: 0, correct: 0 };
      all.set(sum, {
        sum,
        attempts: before.attempts + attempts,
        correct: before.correct + correct,
      });
    }
  }
  const share = ({ correct, attempts }: WeakSum) => correct / attempts;
  return [...all.values()]
    .filter((one) => one.attempts >= LEAST_ATTEMPTS && share(one) < KNOWN_FROM)
    .sort((a, b) => share(a) - share(b) || b.attempts - a.attempts)
    .slice(0, most);
}
