/**
 * What Laevade uputamine asks: ships to count, bare sums and word problems out of the pack, with
 * numbers from the level (`src/engine/numberLadder.ts`).
 */

import { getPackItems } from '../../curriculum';
import {
  MATH_BATTLELEARN_PACK,
  findTables,
  getShipStories,
  questionKindsAt,
  type BattleLearnCurriculumItem,
  type BattleLearnQuestionKind,
} from '../../curriculum/packs/math/battlelearn';
import type { ShipStoryItem, StoryOp } from '../../curriculum/packs/math/shipStories';
import { factsAt, pairsOf, sumBandAt, tablesAt, type Pair } from '../../engine/numberLadder';
import { leastMet, nothingMet, type Rested } from '../../engine/rested';
import { getRandom, randomInt, shuffle } from '../../engine/rng';
import { getLocale, getTranslations } from '../../i18n/index';
import { STAGE, type SchoolStage } from '../../learner/schoolStage';
import type {
  BattleLearnProblem,
  BattleLearnQuestion,
  GeneratorContext,
  RngFunction,
} from '../../types/game';
import { fill } from '../../utils/fill';

type Items = readonly BattleLearnCurriculumItem[];

interface Asked {
  prompt: string;
  answer: number;
  /** What a likely slip gives, put among the answers first. */
  slips?: readonly number[];
  shipsToCount?: number;
  story?: string;
}

/** Two numbers that a level adds or takes apart, of two or more: "1 laev" is another form of the word. */
const twoAt = (level: number, rng: RngFunction): Pair =>
  getRandom(
    pairsOf(sumBandAt(20, level)).filter(([a, b]) => a > 1 && b > 1),
    rng,
  ) ?? [3, 2];

/** How many there are and how many in each. A times-table pack asks its newest table every other time. */
const groupsAt = (items: Items, level: number, rng: RngFunction): Pair => {
  const tables = findTables(items);
  // The mixed pack multiplies from grade two, by all tables from grade three.
  let facts = tables ? factsAt(tables.upTo, level) : factsAt(10, level < 13 ? 9 : 20);
  if (tables && rng() < 0.5) {
    const newest = tablesAt(tables.upTo, level).pop() ?? [];
    facts = facts.filter((pair) => newest.some((table) => pair.includes(table)));
  }
  const [a, b] = getRandom(facts, rng) ?? [2, 5];
  return rng() < 0.5 ? [a, b] : [b, a];
};

/** Notes and what they may be paid with. */
const NOTES = [20, 50, 100];

/** The numbers of a word problem in the order `{a}`, `{b}`, `{c}`, `{d}`, with the answer and its slips. */
function storyNumbers(
  op: StoryOp,
  items: Items,
  level: number,
  rng: RngFunction,
): { numbers: readonly number[]; answer: number; slips: readonly number[] } {
  const small = () => randomInt(2, level < 11 ? 9 : 20, rng);
  switch (op) {
    case 'a+b': {
      const [a, b] = twoAt(level, rng);
      return { numbers: [a, b], answer: a + b, slips: [Math.abs(a - b)] };
    }
    case 'a-b': {
      const [left, b] = twoAt(level, rng);
      return { numbers: [left + b, b], answer: left, slips: [left + 2 * b] };
    }
    case 'a+b+c': {
      const [a, b, c] = [randomInt(11, 60, rng), small(), small()];
      return { numbers: [a, b, c], answer: a + b + c, slips: [a + b, a + c] };
    }
    case 'a+b-c': {
      const [a, b, c] = [randomInt(20, 79, rng), small(), small()];
      return { numbers: [a, b, c], answer: a + b - c, slips: [a + b, a + b + c] };
    }
    case 'a-b-c': {
      const [left, b, c] = [randomInt(5, 59, rng), small(), small()];
      return { numbers: [left + b + c, b, c], answer: left, slips: [left + c, left + 2 * c] };
    }
    case 'a-b+c': {
      const [left, b, c] = [randomInt(5, 59, rng), small(), small()];
      return { numbers: [left + b, b, c], answer: left + c, slips: [left, left + 2 * b + c] };
    }
    case 'a+(a+b)': {
      const [a, b] = [randomInt(5, 40, rng), small()];
      return { numbers: [a, b], answer: 2 * a + b, slips: [a + b, 2 * a] };
    }
    default: {
      const [a, b] = groupsAt(items, level, rng);
      return timesNumbers(op, a, b, rng);
    }
  }
}

function timesNumbers(
  op: Exclude<StoryOp, 'a+b' | 'a-b' | 'a+b+c' | 'a+b-c' | 'a-b-c' | 'a-b+c' | 'a+(a+b)'>,
  a: number,
  b: number,
  rng: RngFunction,
) {
  const all = a * b;
  const c = randomInt(2, 9, rng);
  switch (op) {
    case 'a*b':
      return { numbers: [a, b], answer: all, slips: [all + b, all - b, a + b] };
    case 'a/b':
      return { numbers: [all, b], answer: a, slips: [a + 1, a - 1] };
    case 'a*b+c':
      return { numbers: [a, b, c], answer: all + c, slips: [all, a + b + c] };
    case 'a*b-c': {
      const eaten = Math.min(c, all - 2);
      return { numbers: [a, b, eaten], answer: all - eaten, slips: [all, all + eaten] };
    }
    case 'c-a*b': {
      const paid = NOTES.find((note) => note > all) ?? 200;
      return { numbers: [a, b, paid], answer: paid - all, slips: [paid - b, all] };
    }
    case 'b+a*b':
      return { numbers: [a, b], answer: b + all, slips: [all, a + 2 * b] };
    case 'a/b-c': {
      // Each gets enough to eat two and have two left.
      const each = Math.max(a, 4);
      const eaten = randomInt(2, each - 2, rng);
      return { numbers: [each * b, b, eaten], answer: each - eaten, slips: [each, each + eaten] };
    }
    case 'a*b+c*d': {
      // The small boats have fewer seats than the big ones.
      const [boats, seats] = [Math.max(2, Math.min(a, 6)), Math.max(b, 4)];
      const [few, less] = [randomInt(2, 5, rng), randomInt(2, seats - 1, rng)];
      return {
        numbers: [boats, seats, few, less],
        answer: boats * seats + few * less,
        slips: [boats * seats, (boats + few) * seats],
      };
    }
  }
}

function tell(
  { id, op, text }: ShipStoryItem,
  items: Items,
  level: number,
  rng: RngFunction,
): Asked {
  const { numbers, answer, slips } = storyNumbers(op, items, level, rng);
  const prompt = fill(
    text[getLocale()],
    Object.fromEntries(numbers.map((n, i) => ['abcd'.charAt(i), n])),
  );
  return { prompt, answer, slips, story: id };
}

const bare = (prompt: string, answer: number, slips: readonly number[] = []): Asked => ({
  prompt: `${prompt} = ?`,
  answer,
  slips,
});

function ask(kind: BattleLearnQuestionKind, items: Items, level: number, rng: RngFunction): Asked {
  switch (kind) {
    case 'count_ships': {
      const ships = randomInt(2, Math.min(level + 4, 10), rng);
      return {
        prompt: getTranslations().battlelearn.countShips,
        answer: ships,
        shipsToCount: ships,
      };
    }
    case 'sum': {
      const [a, b] = twoAt(level, rng);
      return rng() < 0.5 ? bare(`${a} + ${b}`, a + b) : bare(`${a + b} − ${b}`, a, [a + 2 * b]);
    }
    case 'missing_number': {
      const [a, b] = twoAt(level, rng);
      return rng() < 0.5
        ? { prompt: `${a} + ? = ${a + b}`, answer: b, slips: [2 * a + b] }
        : { prompt: `${a + b} − ? = ${a}`, answer: b, slips: [2 * a + b] };
    }
    case 'times_fact': {
      const [a, b] = groupsAt(items, level, rng);
      return bare(`${a} × ${b}`, a * b, [a * b + b, a * b - b]);
    }
    case 'share_fact': {
      const [a, b] = groupsAt(items, level, rng);
      return bare(`${a * b} ÷ ${b}`, a);
    }
    default: {
      const stories = getShipStories(items).filter(({ asks }) => asks === kind);
      return tell(getRandom(stories, rng)!, items, level, rng);
    }
  }
}

/** What waits to be asked again, or else the least met question of a kind. */
function deal(
  items: Items,
  level: number,
  rng: RngFunction,
  rested: Rested,
  stage?: SchoolStage,
): Asked {
  const kinds = questionKindsAt(items, level, stage !== STAGE.kindergarten);
  const pickKind = () => getRandom(kinds, rng)!;
  const namesOf = (one: Asked) => [questionName(one)];
  if (rested.anyDue) {
    const any = () => ask(pickKind(), items, level, rng);
    const again = leastMet(any, namesOf, rested);
    if (rested.isDue(questionName(again))) return again;
  }
  // "How many ships?" has few numbers, so by the memory alone it would soon stay away: the kind is dealt first.
  const kind = pickKind();
  return leastMet(() => ask(kind, items, level, rng), namesOf, rested);
}

const ANSWERS = 4;

/** Four answers: the right one, one or two that a slip gives, and near ones. */
function answersTo({ answer, slips = [] }: Asked, rng: RngFunction): string[] {
  const all = new Set([answer]);
  for (const slip of shuffle([...slips], rng))
    if (slip > 0 && slip <= 200 && all.size < 3) all.add(slip);
  for (let far = 2; all.size < ANSWERS; far++) {
    const near = answer + randomInt(-far, far, rng);
    if (near > 0) all.add(near);
  }
  return shuffle([...all], rng).map(String);
}

/**
 * A question of the pack at a level, with its answers in the order they stand on the pier. A child of
 * the kindergarten who does not read gets no word problem.
 */
export function dealQuestion(
  items: Items,
  level: number,
  rng: RngFunction,
  rested: Rested,
  stage?: SchoolStage,
): BattleLearnQuestion {
  const asked = deal(items, level, rng, rested, stage);
  const options = answersTo(asked, rng);
  const { prompt, shipsToCount, story } = asked;
  return {
    prompt,
    shipsToCount,
    story,
    options,
    correctIndex: options.indexOf(String(asked.answer)),
  };
}

/**
 * What the learner's memory calls a question. A word problem is the same one with other numbers, and
 * "How many ships?" is asked in the same words for every count.
 */
export const questionName = ({
  prompt,
  shipsToCount,
  story,
}: Pick<BattleLearnQuestion, 'prompt' | 'shipsToCount' | 'story'>): string =>
  story ?? (shipsToCount === undefined ? prompt : `${prompt} ${shipsToCount}`);

/** The board as it is with another question, never the one just answered. */
export function generateBattleLearnQuestion(
  currentProblem: BattleLearnProblem,
  level: number,
  rng: RngFunction = Math.random,
  { contentPackId, rested = nothingMet(), stage }: GeneratorContext = {},
): BattleLearnProblem {
  const items = getPackItems<BattleLearnCurriculumItem>(contentPackId ?? MATH_BATTLELEARN_PACK.id);
  rested.note(questionName(currentProblem.question));
  // The uid stays, so the view keeps its board.
  return { ...currentProblem, question: dealQuestion(items, level, rng, rested, stage) };
}
