/**
 * Content packs: vocabulary words used by word-based language mechanics.
 *
 * The Estonian words are in `words_et.ts`. The mechanics pick by length for a level; the packs stay
 * flat so they can later move to external content storage unchanged.
 */

import type { ContentPack } from '../../types';
import { LANGUAGE_LONG_VOCABULARY_SKILL, LANGUAGE_VOCABULARY_SKILL } from '../../skills/language';
import type { VocabularyWord, VocabularyWordBase, VocabularyWordMetadata } from './types';
import { estonianWords } from './words_et';

const RAW_ENGLISH_WORDS: readonly VocabularyWordBase[] = [
  // 3-letter words
  { w: 'CAT', e: '🐱' },
  { w: 'DOG', e: '🐶' },
  { w: 'BAT', e: '🦇' },
  { w: 'BEE', e: '🐝' },
  { w: 'FOX', e: '🦊' },
  { w: 'PIG', e: '🐷' },
  { w: 'COW', e: '🐄' },
  { w: 'OWL', e: '🦉' },
  { w: 'ANT', e: '🐜' },
  { w: 'SUN', e: '☀️' },
  { w: 'SEA', e: '🌊' },
  { w: 'ICE', e: '🧊' },
  { w: 'EGG', e: '🥚' },
  { w: 'PIE', e: '🥧' },
  { w: 'TEA', e: '☕' },

  // 4-letter words
  { w: 'BIRD', e: '🐦' },
  { w: 'FISH', e: '🐟' },
  { w: 'LION', e: '🦁' },
  { w: 'BEAR', e: '🐻' },
  { w: 'FROG', e: '🐸' },
  { w: 'DUCK', e: '🦆' },
  { w: 'CRAB', e: '🦀' },
  { w: 'DEER', e: '🦌' },
  { w: 'GOAT', e: '🐐' },
  { w: 'TREE', e: '🌳' },
  { w: 'LEAF', e: '🍃' },
  { w: 'ROSE', e: '🌹' },
  { w: 'SNOW', e: '❄️' },
  { w: 'RAIN', e: '🌧️' },
  { w: 'MOON', e: '🌙' },
  { w: 'STAR', e: '⭐' },
  { w: 'CAKE', e: '🍰' },
  { w: 'MILK', e: '🥛' },
  { w: 'PEAR', e: '🍐' },
  { w: 'CORN', e: '🌽' },
  { w: 'BALL', e: '⚽' },
  { w: 'BOOK', e: '📖' },
  { w: 'LAMP', e: '💡' },
  { w: 'DOOR', e: '🚪' },

  // 5-letter words
  { w: 'APPLE', e: '🍎' },
  { w: 'BREAD', e: '🍞' },
  { w: 'PIZZA', e: '🍕' },
  { w: 'LEMON', e: '🍋' },
  { w: 'GRAPE', e: '🍇' },
  { w: 'PEACH', e: '🍑' },
  { w: 'WATER', e: '💧' },
  { w: 'HONEY', e: '🍯' },
  { w: 'HORSE', e: '🐴' },
  { w: 'MOUSE', e: '🐭' },
  { w: 'WHALE', e: '🐋' },
  { w: 'SHARK', e: '🦈' },
  { w: 'SNAKE', e: '🐍' },
  { w: 'SHEEP', e: '🐑' },
  { w: 'TIGER', e: '🐯' },
  { w: 'ZEBRA', e: '🦓' },
  { w: 'CLOUD', e: '☁️' },
  { w: 'RIVER', e: '🏞️' },
  { w: 'PLANT', e: '🪴' },
  { w: 'CHAIR', e: '🪑' },
  { w: 'HOUSE', e: '🏡' },
  { w: 'CLOCK', e: '🕰️' },

  // 6-letter words
  { w: 'BANANA', e: '🍌' },
  { w: 'ORANGE', e: '🍊' },
  { w: 'CARROT', e: '🥕' },
  { w: 'POTATO', e: '🥔' },
  { w: 'BURGER', e: '🍔' },
  { w: 'COOKIE', e: '🍪' },
  { w: 'CHEESE', e: '🧀' },
  { w: 'BUTTER', e: '🧈' },
  { w: 'RABBIT', e: '🐰' },
  { w: 'TURTLE', e: '🐢' },
  { w: 'MONKEY', e: '🐵' },
  { w: 'PARROT', e: '🦜' },
  { w: 'SPIDER', e: '🕷️' },
  { w: 'DRAGON', e: '🐉' },
  { w: 'FLOWER', e: '🌸' },
  { w: 'TOMATO', e: '🍅' },
  { w: 'ROCKET', e: '🚀' },
  { w: 'PENCIL', e: '✏️' },

  // 7-letter words
  { w: 'CHICKEN', e: '🐔' },
  { w: 'DOLPHIN', e: '🐬' },
  { w: 'GIRAFFE', e: '🦒' },
  { w: 'PENGUIN', e: '🐧' },
  { w: 'OCTOPUS', e: '🐙' },
  { w: 'RAINBOW', e: '🌈' },
  { w: 'COCONUT', e: '🥥' },
  { w: 'CABBAGE', e: '🥬' },
  { w: 'PUMPKIN', e: '🎃' },
  { w: 'AVOCADO', e: '🥑' },
  { w: 'PRETZEL', e: '🥨' },
];

const RAW_LONG_ENGLISH_WORDS: readonly VocabularyWordBase[] = [
  { w: 'ELEPHANT', e: '🐘' },
  { w: 'DINOSAUR', e: '🦖' },
  { w: 'CROCODILE', e: '🐊' },
  { w: 'BUTTERFLY', e: '🦋' },
  { w: 'WATERMELON', e: '🍉' },
  { w: 'STRAWBERRY', e: '🍓' },
  { w: 'CHOCOLATE', e: '🍫' },
  { w: 'NOTEBOOK', e: '📓' },
  { w: 'COMPUTER', e: '💻' },
  { w: 'TELEPHONE', e: '☎️' },
  { w: 'TELESCOPE', e: '🔭' },
  { w: 'MICROSCOPE', e: '🔬' },
  { w: 'AMBULANCE', e: '🚑' },
  { w: 'FIRETRUCK', e: '🚒' },
  { w: 'MOTORCYCLE', e: '🏍️' },
  { w: 'SKATEBOARD', e: '🛹' },
  { w: 'HELICOPTER', e: '🚁' },
  { w: 'SUNFLOWER', e: '🌻' },
  { w: 'RAINCLOUD', e: '🌧️' },
  { w: 'AQUARIUM', e: '🐠' },
];

const VOCABULARY_METADATA_BY_FOCUS: Record<
  'short_words' | 'core_words' | 'longer_words',
  VocabularyWordMetadata
> = {
  short_words: {
    difficulty: 'easy',
    minLevel: 1,
    focus: 'short_words',
    learningOutcome: {
      et: 'Lühikeste 3-4-täheliste sõnade lugemine',
      en: 'Read short 3-4 letter words',
    },
  },
  core_words: {
    difficulty: 'medium',
    minLevel: 3,
    focus: 'core_words',
    learningOutcome: {
      et: '5-6-täheliste tuttavate sõnade lugemine',
      en: 'Read familiar 5-6 letter words',
    },
  },
  longer_words: {
    difficulty: 'hard',
    minLevel: 8,
    focus: 'longer_words',
    learningOutcome: {
      et: 'Pikemate sõnade lugemine ja tähtede järjestamine',
      en: 'Read and sequence longer words',
    },
  },
};

function vocabularyFocusForLength(length: number): VocabularyWordMetadata['focus'] {
  if (length <= 4) return 'short_words';
  if (length <= 6) return 'core_words';
  return 'longer_words';
}

function getVocabularyMetadata(word: VocabularyWordBase): VocabularyWordMetadata {
  return VOCABULARY_METADATA_BY_FOCUS[vocabularyFocusForLength(word.w.length)];
}

function isUnlockedForLevel(word: VocabularyWord, level = 1): boolean {
  return level >= word.minLevel && (word.maxLevel === undefined || level <= word.maxLevel);
}

export function withVocabularyWordMetadata(
  words: readonly VocabularyWordBase[],
): readonly VocabularyWord[] {
  return words.map((word) => ({
    ...word,
    ...getVocabularyMetadata(word),
  }));
}

export function withLongVocabularyWordMetadata(
  words: readonly VocabularyWordBase[],
): readonly VocabularyWord[] {
  return withVocabularyWordMetadata(words).map((word) => ({
    ...word,
    minLevel: 1,
    learningOutcome: {
      et: 'Pikemate 8-11-täheliste sõnade lugemine Sõnakoses',
      en: 'Read longer 8-11 letter words in Word Cascade',
    },
  }));
}

export function getVocabularyWordsAvailableForLevel(
  items: readonly VocabularyWord[],
  level = 1,
): VocabularyWord[] {
  const unlocked = items.filter((word) => isUnlockedForLevel(word, level));
  return unlocked.length > 0 ? unlocked : [...items];
}

/** The longest word of Sõnameister, Haraka mälumäng and Sõnakosk; the long words start there too. */
const LONG = 8;
const ESTONIAN: readonly VocabularyWordBase[] = estonianWords.map(({ word, picture }) => ({
  w: word,
  e: picture,
}));
const ESTONIAN_WORDS = withVocabularyWordMetadata(ESTONIAN.filter(({ w }) => w.length <= LONG));
const ENGLISH_WORDS = withVocabularyWordMetadata(RAW_ENGLISH_WORDS);
const LONG_ESTONIAN_WORDS = withLongVocabularyWordMetadata(
  ESTONIAN.filter(({ w }) => w.length >= LONG),
);
const LONG_ENGLISH_WORDS = withLongVocabularyWordMetadata(RAW_LONG_ENGLISH_WORDS);

export const LANGUAGE_VOCABULARY_ET_PACK: ContentPack<VocabularyWord> = {
  id: 'language.vocabulary.et',
  skillId: LANGUAGE_VOCABULARY_SKILL.id,
  locale: 'et',
  version: '1.1.0',
  title: {
    et: 'Eesti sõnavara',
    en: 'Estonian vocabulary',
  },
  items: ESTONIAN_WORDS,
};

export const LANGUAGE_VOCABULARY_EN_PACK: ContentPack<VocabularyWord> = {
  id: 'language.vocabulary.en',
  skillId: LANGUAGE_VOCABULARY_SKILL.id,
  locale: 'en',
  version: '1.1.0',
  title: {
    et: 'Inglise sõnavara',
    en: 'English vocabulary',
  },
  items: ENGLISH_WORDS,
};

export const LANGUAGE_LONG_VOCABULARY_ET_PACK: ContentPack<VocabularyWord> = {
  id: 'language.vocabulary.long_words.et',
  skillId: LANGUAGE_LONG_VOCABULARY_SKILL.id,
  locale: 'et',
  version: '1.0.0',
  title: {
    et: 'Pikad sõnad',
    en: 'Long Estonian words',
  },
  items: LONG_ESTONIAN_WORDS,
};

export const LANGUAGE_LONG_VOCABULARY_EN_PACK: ContentPack<VocabularyWord> = {
  id: 'language.vocabulary.long_words.en',
  skillId: LANGUAGE_LONG_VOCABULARY_SKILL.id,
  locale: 'en',
  version: '1.0.0',
  title: {
    et: 'Pikad inglise sõnad',
    en: 'Long English words',
  },
  items: LONG_ENGLISH_WORDS,
};
