/**
 * Shared item types for the `language.*` skill family.
 */

import { stageAt } from '../../levelLadder';
import type { LocaleCode } from '../../types';
import type { Difficulty } from '../../../types/game';

export type SyllableWordFocus =
  'two_syllable_words' | 'three_syllable_words' | 'four_syllable_words';

export interface SyllableWordBase {
  syllables: string[];
  emoji: string;
  /** Made of two words. */
  compound?: boolean;
}

export interface SyllableWordMetadata {
  difficulty: Difficulty;
  minLevel: number;
  maxLevel?: number;
  focus: SyllableWordFocus;
  learningOutcome: Record<LocaleCode, string>;
}

export type SyllableWord = SyllableWordBase & SyllableWordMetadata;

export type VocabularyWordFocus = 'short_words' | 'core_words' | 'longer_words';

export interface VocabularyWordBase {
  w: string;
  e: string;
}

export interface VocabularyWordMetadata {
  difficulty: Difficulty;
  minLevel: number;
  maxLevel?: number;
  focus: VocabularyWordFocus;
  learningOutcome: Record<LocaleCode, string>;
}

export type VocabularyWord = VocabularyWordBase & VocabularyWordMetadata;

const SYLLABLE_METADATA_BY_COUNT: Record<number, SyllableWordMetadata> = {
  2: {
    difficulty: 'easy',
    minLevel: 1,
    focus: 'two_syllable_words',
    learningOutcome: {
      et: 'Kahe silbiga tuttavate sõnade kokkupanek',
      en: 'Build familiar two-syllable words',
    },
  },
  3: {
    difficulty: 'medium',
    minLevel: 5,
    focus: 'three_syllable_words',
    learningOutcome: {
      et: 'Kolme silbiga sõnade järjestamine',
      en: 'Sequence three-syllable words',
    },
  },
  4: {
    difficulty: 'hard',
    minLevel: 9,
    focus: 'four_syllable_words',
    learningOutcome: {
      et: 'Pikemate neljasilbiliste sõnade kokkupanek',
      en: 'Build longer four-syllable words',
    },
  },
};

function getSyllableMetadata(syllableCount: number): SyllableWordMetadata {
  const metadata = SYLLABLE_METADATA_BY_COUNT[syllableCount];
  if (!metadata) {
    throw new Error(`No syllable word metadata found for ${syllableCount} syllables`);
  }
  return metadata;
}

export function withSyllableWordMetadata(
  words: readonly SyllableWordBase[],
): readonly SyllableWord[] {
  return words.map((word) => ({
    ...word,
    ...getSyllableMetadata(word.syllables.length),
  }));
}

const lettersOf = ({ syllables }: SyllableWord) => syllables.join('').length;

/** The words of a level, from the last stage it has reached. */
const SYLLABLE_STAGES: readonly {
  fromLevel: number;
  syllables: readonly number[];
  fits: (word: SyllableWord) => boolean;
}[] = [
  { fromLevel: 1, syllables: [2], fits: (word) => !word.compound && lettersOf(word) <= 4 },
  { fromLevel: 3, syllables: [2], fits: (word) => lettersOf(word) > 4 },
  { fromLevel: 5, syllables: [3], fits: (word) => !word.compound && lettersOf(word) <= 7 },
  { fromLevel: 7, syllables: [3], fits: (word) => !word.compound && lettersOf(word) >= 7 },
  { fromLevel: 9, syllables: [3, 4], fits: (word) => !word.compound && lettersOf(word) >= 8 },
  { fromLevel: 13, syllables: [3], fits: (word) => word.compound === true },
  { fromLevel: 17, syllables: [4], fits: (word) => word.compound === true },
];
/** A pack with fewer words of a stage than a round asks gives the stage's words by syllables alone. */
const ROUND = 6;

export function getSyllableWordsForLevel(
  words: readonly SyllableWord[],
  level: number,
): SyllableWord[] {
  const stage = stageAt(SYLLABLE_STAGES, level) ?? SYLLABLE_STAGES[0]!;
  const by = (counts: readonly number[]) =>
    words.filter(({ syllables }) => counts.includes(syllables.length));
  const pools = [
    by(stage.syllables).filter(stage.fits),
    by(stage.syllables),
    by([stage.syllables[0]! - 1, ...stage.syllables]),
  ];
  return pools.find((pool) => pool.length >= ROUND) ?? [...words];
}
