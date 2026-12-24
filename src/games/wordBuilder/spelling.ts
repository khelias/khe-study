/** Sõnameister in Estonian from level 9: a word stands on the log but for the places that are hard to spell. */
import { stageAt } from '../../curriculum/levelLadder';
import {
  spelledWords,
  type Gap,
  type SpelledWord,
  type SpellingKind,
} from '../../curriculum/packs/language/spelling_et';
import { restedFirst, type Rested } from '../../engine/rested';
import { getRandom, shuffle, uid } from '../../engine/rng';
import type { RngFunction, WordBuilderProblem } from '../../types/game';

export const SPELLING_FROM = 9;
/** As many blocks as the longest log has places. */
const MOST_BLOCKS = 7;

interface Task {
  word: SpelledWord;
  gaps: Gap[];
}

type Way = (word: SpelledWord) => Gap[][];

const isDouble = ({ text }: Gap) => text.length === 2 && text[0] === text[1];
const ones = (word: SpelledWord, ...kinds: SpellingKind[]): Gap[][] =>
  word.gaps.filter(({ kind }) => kinds.includes(kind)).map((gap) => [gap]);

/** A vowel and the consonant after it, at least one of them long. */
const vowelAndNext = ({ gaps }: SpelledWord): Gap[][] =>
  gaps
    .filter(({ kind }) => kind === 'length')
    .flatMap((a) =>
      gaps
        .filter((b) => b.at === a.at + a.text.length && (b.kind === 'length' || b.kind === 'stop'))
        .filter((b) => isDouble(a) || isDouble(b))
        .map((b) => [a, b]),
    );

const clusterAndOther = (word: SpelledWord): Gap[][] =>
  ones(word, 'cluster', 'hidden').flatMap(([one]) =>
    word.gaps
      .filter(
        (other) => other.at + other.text.length < one!.at || other.at > one!.at + one!.text.length,
      )
      .map((other) => [one!, other].sort((a, b) => a.at - b.at)),
  );

/** What a level asks: one of its ways by chance, so that a kind with few words comes as often. */
const LEVELS: readonly { fromLevel: number; ways: readonly Way[] }[] = [
  { fromLevel: 9, ways: [(word) => ones(word, 'stop')] },
  { fromLevel: 11, ways: [(word) => ones(word, 'stop'), (word) => ones(word, 'h')] },
  {
    fromLevel: 13,
    ways: [
      (word) => ones(word, 'length').filter(([gap]) => isDouble(gap!)),
      (word) => ones(word, 'length').filter(([gap]) => !isDouble(gap!)),
    ],
  },
  { fromLevel: 15, ways: [vowelAndNext] },
  { fromLevel: 17, ways: [(word) => ones(word, 'cluster'), (word) => ones(word, 'hidden')] },
  { fromLevel: 19, ways: [clusterAndOther] },
];

/** The word cut into its blocks: a letter each, and each gap whole. */
export function blocksOf({ word, gaps }: { word: string; gaps: readonly Gap[] }): {
  parts: string[];
  given: number[];
} {
  const parts: string[] = [];
  const given: number[] = [];
  for (let at = 0; at < word.length;) {
    const gap = gaps.find((one) => one.at === at);
    if (!gap) given.push(parts.length);
    parts.push(gap?.text ?? word.charAt(at));
    at += gap?.text.length ?? 1;
  }
  return { parts, given };
}

/** Every word that the blocks can make, the right one among them. */
export function readings(word: string, gaps: readonly Gap[]): string[] {
  let made = [''];
  let from = 0;
  for (const { at, text, rivals } of gaps) {
    const before = word.slice(from, at);
    made = made.flatMap((start) => [text, ...rivals].map((one) => start + before + one));
    from = at + text.length;
  }
  return made.map((start) => start + word.slice(from));
}

const waysAt = (level: number): readonly Way[] => (stageAt(LEVELS, level) ?? LEVELS[0]!).ways;

/** The tasks of one way that fit the log and make no other word of the list. */
function tasksOf(way: Way): Task[] {
  const known = new Set(spelledWords().map(({ word }) => word));
  return spelledWords()
    .flatMap((word) => way(word).map((gaps) => ({ word, gaps })))
    .filter(
      ({ word: { word }, gaps }) =>
        blocksOf({ word, gaps }).parts.length <= MOST_BLOCKS &&
        readings(word, gaps).every((made) => made === word || !known.has(made)),
    );
}

/** The tasks of each way of a level. */
export const spellingTasks = (level: number): Task[][] => waysAt(level).map(tasksOf);

export function dealSpelling(level: number, rng: RngFunction, rested: Rested): WordBuilderProblem {
  const tasks = tasksOf(getRandom(waysAt(level), rng)!);
  const { word, gaps } = restedFirst(tasks, (task) => task.word.word, rested, rng)[0]!;
  const { parts, given } = blocksOf({ word: word.word, gaps });
  const loose = [...parts, ...gaps.flatMap(({ rivals }) => rivals)];
  return {
    type: 'word_builder',
    target: word.word,
    emoji: word.picture,
    parts,
    shuffled: shuffle(loose, rng).map((char, i) => ({ char, id: `block-${i}` })),
    preFilledPositions: given,
    uid: uid(rng),
  };
}
