import { THINGS } from '../../engine/hideAndSeek';
import { et } from '../../i18n/locales/et';
import { en } from '../../i18n/locales/en';
import { describe, it, expect } from 'vitest';

import '../index'; // side-effect registration
import { contentPackRegistry, getPackItems, getPackItemsForLocale, skillRegistry } from '../index';
import {
  ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK,
  getConstellationById,
  getConstellationsByDifficulty,
  getConstellationsForLevel,
} from '../packs/astronomy/visibleFromEstonia';
import { ASTRONOMY_VISIBLE_CONSTELLATIONS_SKILL } from '../skills/astronomy';
import {
  LANGUAGE_LONG_VOCABULARY_SKILL,
  LANGUAGE_SPATIAL_SENTENCES_SKILL,
  LANGUAGE_SYLLABIFICATION_SKILL,
  LANGUAGE_VOCABULARY_SKILL,
} from '../skills/language';
import { LANGUAGE_SYLLABIFICATION_ET_PACK } from '../packs/language/syllables_et';
import { LANGUAGE_SYLLABIFICATION_EN_PACK } from '../packs/language/syllables_en';
import { getSyllableWordsForLevel } from '../packs/language/types';
import type { SyllableWord, VocabularyWord } from '../packs/language/types';
import { estonianWords } from '../packs/language/words_et';
import {
  LANGUAGE_SPATIAL_SENTENCES_PACK,
  itemsOf,
  placeWords,
} from '../packs/language/spatialSentences';
import {
  getVocabularyWordsAvailableForLevel,
  LANGUAGE_LONG_VOCABULARY_EN_PACK,
  LANGUAGE_LONG_VOCABULARY_ET_PACK,
  LANGUAGE_VOCABULARY_EN_PACK,
  LANGUAGE_VOCABULARY_ET_PACK,
} from '../packs/language/vocabulary';
import {
  MATH_ADDITION_WITHIN_20_SKILL,
  MATH_ADDITION_WITHIN_100_SKILL,
  MATH_SUBTRACTION_WITHIN_20_SKILL,
  MATH_SUBTRACTION_WITHIN_100_SKILL,
  MATH_MULTIPLICATION_1_TO_5_SKILL,
  MATH_MULTIPLICATION_1_TO_10_SKILL,
  MATH_GEOMETRY_SHAPES_VERBAL_SKILL,
  MATH_PATTERN_SEQUENCES_SKILL,
  MATH_UNIT_CONVERSIONS_SKILL,
  MATH_COMPARE_NUMBERS_SKILL,
  MATH_TIME_READING_SKILL,
  MATH_BALANCE_EQUATIONS_SKILL,
  MATH_ADDITION_MEMORY_SKILL,
  MATH_GRID_NAVIGATION_SKILL,
  MATH_MIXED_PROBLEM_SOLVING_SKILL,
} from '../skills/math';
import { MATH_ADDITION_WITHIN_20_PACK } from '../packs/math/addition_within_20';
import { MATH_ADDITION_WITHIN_100_PACK } from '../packs/math/addition_within_100';
import { MATH_SUBTRACTION_WITHIN_20_PACK } from '../packs/math/subtraction_within_20';
import { MATH_SUBTRACTION_WITHIN_100_PACK } from '../packs/math/subtraction_within_100';
import { MATH_MULTIPLICATION_1_5_PACK } from '../packs/math/multiplication_1_5';
import { MATH_MULTIPLICATION_1_10_PACK } from '../packs/math/multiplication_1_10';
import { MATH_GEOMETRY_SHAPES_PACK, obeys } from '../packs/math/geometry_shapes';
import { MATH_PATTERN_SEQUENCES_PACK, cyclesFor } from '../packs/math/pattern_sequences';
import {
  MATH_UNIT_CONVERSIONS_PACK,
  getUnitConversionItems,
  getUnitConversionStage,
  getUnitConversionsByCategory,
  unitsOf,
} from '../packs/math/unit_conversions';
import { MATH_COMPARE_NUMBERS_PACK, getCompareNumberStage } from '../packs/math/compare_numbers';
import {
  MATH_TIME_READING_PACK,
  getTimeReadingStage,
  stageMinutes,
} from '../packs/math/time_reading';
import {
  MATH_BALANCE_EQUATIONS_PACK,
  getBalanceEquationProgression,
} from '../packs/math/balance_equations';
import { MATH_ADDITION_MEMORY_PACK } from '../packs/math/addition_memory';
import { MATH_GRID_NAVIGATION_PACK, roboRoundAt } from '../packs/math/grid_navigation';
import {
  MATH_BATTLELEARN_PACK,
  MATH_BATTLELEARN_MULTIPLICATION_PACK,
  MATH_BATTLELEARN_MULTIPLICATION_1_5_PACK,
  getBattleLearnCellDistribution,
  findTables,
  getBattleLearnBoardStage,
  getBattleLearnQuestionStage,
  getShipStories,
} from '../packs/math/battlelearn';
import { GEOMETRY_FIGURES_PACK } from '../packs/geometry/figures';
import { drawingOf, fits } from '../../engine/blocks';
import { sizeOf, wholeOf } from '../../engine/blockTasks';
import type { Constellation } from '../../types/game';

describe('curriculum', () => {
  describe('registry', () => {
    it('registers the astronomy skill on import', () => {
      expect(skillRegistry.has(ASTRONOMY_VISIBLE_CONSTELLATIONS_SKILL.id)).toBe(true);
    });

    it('registers the astronomy pack on import', () => {
      expect(contentPackRegistry.has(ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK.id)).toBe(true);
    });

    it('resolves pack items by id', () => {
      const items = getPackItems<Constellation>(ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK.id);
      expect(Array.isArray(items)).toBe(true);
      expect(items.length).toBe(38);
    });

    it('throws for unknown pack', () => {
      expect(() => getPackItems('does.not.exist')).toThrow(/not registered/);
    });

    it('can look up packs by skill id', () => {
      const packs = contentPackRegistry.getBySkill(ASTRONOMY_VISIBLE_CONSTELLATIONS_SKILL.id);
      expect(packs).toHaveLength(1);
      expect(packs[0]?.id).toBe(ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK.id);
    });

    it('resolves one pack per locale for a multi-locale skill', () => {
      const etPack = contentPackRegistry.findBySkillAndLocale(
        LANGUAGE_SYLLABIFICATION_SKILL.id,
        'et',
      );
      const enPack = contentPackRegistry.findBySkillAndLocale(
        LANGUAGE_SYLLABIFICATION_SKILL.id,
        'en',
      );
      expect(etPack?.id).toBe(LANGUAGE_SYLLABIFICATION_ET_PACK.id);
      expect(enPack?.id).toBe(LANGUAGE_SYLLABIFICATION_EN_PACK.id);
    });

    it('registers vocabulary packs per locale', () => {
      const etPack = contentPackRegistry.findBySkillAndLocale(LANGUAGE_VOCABULARY_SKILL.id, 'et');
      const enPack = contentPackRegistry.findBySkillAndLocale(LANGUAGE_VOCABULARY_SKILL.id, 'en');
      expect(etPack?.id).toBe(LANGUAGE_VOCABULARY_ET_PACK.id);
      expect(enPack?.id).toBe(LANGUAGE_VOCABULARY_EN_PACK.id);
    });

    it('registers long vocabulary packs per locale', () => {
      const etPack = contentPackRegistry.findBySkillAndLocale(
        LANGUAGE_LONG_VOCABULARY_SKILL.id,
        'et',
      );
      const enPack = contentPackRegistry.findBySkillAndLocale(
        LANGUAGE_LONG_VOCABULARY_SKILL.id,
        'en',
      );
      expect(etPack?.id).toBe(LANGUAGE_LONG_VOCABULARY_ET_PACK.id);
      expect(enPack?.id).toBe(LANGUAGE_LONG_VOCABULARY_EN_PACK.id);
    });

    it('getPackItemsForLocale returns locale-specific items', () => {
      const et = getPackItemsForLocale<SyllableWord>(LANGUAGE_SYLLABIFICATION_SKILL.id, 'et');
      const en = getPackItemsForLocale<SyllableWord>(LANGUAGE_SYLLABIFICATION_SKILL.id, 'en');
      expect(et.length).toBeGreaterThan(0);
      expect(en.length).toBeGreaterThan(0);
      expect(et).not.toBe(en);
      // Estonian words contain Estonian-only letters somewhere in the set
      const hasEstonianLetter = et.some((w) => w.syllables.some((s) => /[ÕÄÖÜŠŽ]/.test(s)));
      expect(hasEstonianLetter).toBe(true);
    });

    it('getPackItemsForLocale throws when skill has no packs', () => {
      expect(() => getPackItemsForLocale('does.not.exist', 'et')).toThrow(
        /No content pack registered/,
      );
    });
  });

  describe('astronomy pack shape', () => {
    const items = ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK.items;

    it('binds to the astronomy skill', () => {
      expect(ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK.skillId).toBe(
        ASTRONOMY_VISIBLE_CONSTELLATIONS_SKILL.id,
      );
    });

    it('has 10 easy, 13 medium and 15 hard constellations', () => {
      expect(getConstellationsByDifficulty(items, 'easy')).toHaveLength(10);
      expect(getConstellationsByDifficulty(items, 'medium')).toHaveLength(13);
      expect(getConstellationsByDifficulty(items, 'hard')).toHaveLength(15);
    });

    it('getConstellationsForLevel includes easier tiers', () => {
      expect(getConstellationsForLevel(items, 'easy')).toHaveLength(10);
      expect(getConstellationsForLevel(items, 'medium')).toHaveLength(23);
      expect(getConstellationsForLevel(items, 'hard')).toHaveLength(38);
    });

    it('finds a known constellation by id', () => {
      const orion = getConstellationById(items, 'orion');
      expect(orion?.iau).toBe('Ori');
      expect(orion?.lines.length).toBeGreaterThan(0);
    });

    it('has unique constellation ids', () => {
      const ids = items.map((c) => c.id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it('every constellation has a figure and a dark evening in a season', () => {
      for (const c of items) {
        expect(c.lines.length).toBeGreaterThan(0);
        expect(c.bestEvening.month).toBeGreaterThanOrEqual(1);
        expect(['winter', 'spring', 'summer', 'autumn']).toContain(c.season);
      }
    });

    it('every constellation has a name and a description in both locales', () => {
      for (const locale of [et, en]) {
        const names = locale.starMapper.constellations as Record<
          string,
          { name: string; desc: string }
        >;
        for (const c of items) {
          expect(names[c.id]?.name, c.id).toBeTruthy();
          expect(names[c.id]?.desc, c.id).toBeTruthy();
        }
      }
    });

    it('every folk name or story has a source, and every source a folk name', () => {
      for (const locale of [et, en]) {
        const entries = locale.starMapper.constellations as Record<
          string,
          { folk?: string; story?: string }
        >;
        for (const [id, entry] of Object.entries(entries)) {
          const item = getConstellationById(items, id);
          if (entry.folk || entry.story) expect(item?.folkSource, id).toBeDefined();
          if (item?.folkSource) expect(entry.folk, id).toBeTruthy();
        }
      }
    });
  });

  describe('syllabification packs shape', () => {
    it('both packs bind to the same skill', () => {
      expect(LANGUAGE_SYLLABIFICATION_ET_PACK.skillId).toBe(LANGUAGE_SYLLABIFICATION_SKILL.id);
      expect(LANGUAGE_SYLLABIFICATION_EN_PACK.skillId).toBe(LANGUAGE_SYLLABIFICATION_SKILL.id);
    });

    it('declare distinct locales', () => {
      expect(LANGUAGE_SYLLABIFICATION_ET_PACK.locale).toBe('et');
      expect(LANGUAGE_SYLLABIFICATION_EN_PACK.locale).toBe('en');
    });

    it('every item has at least 2 syllables and an emoji', () => {
      for (const pack of [LANGUAGE_SYLLABIFICATION_ET_PACK, LANGUAGE_SYLLABIFICATION_EN_PACK]) {
        for (const w of pack.items) {
          expect(w.syllables.length).toBeGreaterThanOrEqual(2);
          expect(w.emoji.length).toBeGreaterThan(0);
          expect(['easy', 'medium', 'hard']).toContain(w.difficulty);
          expect(w.minLevel).toBeGreaterThanOrEqual(1);
          expect(w.learningOutcome.et).not.toBe('');
          expect(w.learningOutcome.en).not.toBe('');
        }
      }
    });

    it('divides Estonian words before the last consonant between two vowels', () => {
      const wrong = estonianWords.filter(({ parts, syllables }) => {
        const starts = parts.map((_, i) => parts.slice(0, i).join('').length);
        return syllables.some((syllable, i) => {
          const at = syllables.slice(0, i).join('').length;
          return !starts.includes(at) && !/^([^AEIOUÕÄÖÜ][AEIOUÕÄÖÜ]|[AEIOUÕÄÖÜ])/.test(syllable);
        });
      });
      expect(wrong.map(({ word }) => word)).toEqual([]);
      const seams = estonianWords.filter(({ parts, syllables }) => {
        const ends = syllables.map((_, i) => syllables.slice(0, i + 1).join(''));
        return parts.some((_, i) => !ends.includes(parts.slice(0, i + 1).join('')));
      });
      expect(seams).toEqual([]);
    });

    it('covers 2-, 3-, and 4-syllable words in each locale', () => {
      for (const pack of [LANGUAGE_SYLLABIFICATION_ET_PACK, LANGUAGE_SYLLABIFICATION_EN_PACK]) {
        const counts = new Set(pack.items.map((w) => w.syllables.length));
        expect(counts.has(2)).toBe(true);
        expect(counts.has(3)).toBe(true);
        expect(counts.has(4)).toBe(true);
      }
    });

    it('gives longer words as the level rises, then compounds', () => {
      const et = LANGUAGE_SYLLABIFICATION_ET_PACK.items;
      const counts = (level: number) => [
        ...new Set(getSyllableWordsForLevel(et, level).map((word) => word.syllables.length)),
      ];
      expect(counts(1)).toEqual([2]);
      expect(counts(5)).toEqual([3]);
      expect(counts(9).sort()).toEqual([3, 4]);
      expect(counts(13)).toEqual([3]);
      expect(counts(17)).toEqual([4]);
      for (let level = 1; level <= 20; level++) {
        const words = getSyllableWordsForLevel(et, level);
        expect(words.length, `level ${level}`).toBeGreaterThanOrEqual(25);
        if (level >= 13) expect(words.every((word) => word.compound)).toBe(true);
        expect(
          getSyllableWordsForLevel(LANGUAGE_SYLLABIFICATION_EN_PACK.items, level).length,
        ).toBeGreaterThanOrEqual(6);
      }
    });

    it('has no word whose syllables make another one', () => {
      const key = (syllables: readonly string[]) => [...syllables].sort().join('-');
      const keys = LANGUAGE_SYLLABIFICATION_ET_PACK.items.map((word) => key(word.syllables));
      expect(keys.filter((one, i) => keys.indexOf(one) !== i)).toEqual([]);
    });
  });

  describe('vocabulary packs shape', () => {
    it('both packs bind to the vocabulary skill', () => {
      expect(LANGUAGE_VOCABULARY_ET_PACK.skillId).toBe(LANGUAGE_VOCABULARY_SKILL.id);
      expect(LANGUAGE_VOCABULARY_EN_PACK.skillId).toBe(LANGUAGE_VOCABULARY_SKILL.id);
      expect(skillRegistry.has(LANGUAGE_VOCABULARY_SKILL.id)).toBe(true);
    });

    it('declare distinct locales', () => {
      expect(LANGUAGE_VOCABULARY_ET_PACK.locale).toBe('et');
      expect(LANGUAGE_VOCABULARY_EN_PACK.locale).toBe('en');
    });

    it('has words of every length that a level asks', () => {
      const count = (pack: typeof LANGUAGE_VOCABULARY_ET_PACK, letters: number) =>
        pack.items.filter((word) => word.w.length === letters).length;
      for (const letters of [3, 4, 5, 6, 7]) {
        expect(count(LANGUAGE_VOCABULARY_ET_PACK, letters)).toBeGreaterThan(18);
        expect(count(LANGUAGE_VOCABULARY_EN_PACK, letters)).toBeGreaterThan(5);
      }
    });

    it('annotates words with difficulty, level, and learning outcomes', () => {
      for (const pack of [LANGUAGE_VOCABULARY_ET_PACK, LANGUAGE_VOCABULARY_EN_PACK]) {
        for (const word of pack.items) {
          expect(['easy', 'medium', 'hard']).toContain(word.difficulty);
          expect(word.minLevel).toBeGreaterThanOrEqual(1);
          expect(word.learningOutcome.et).not.toBe('');
          expect(word.learningOutcome.en).not.toBe('');
        }
      }
    });

    it('keeps vocabulary words unique, uppercase, and visually anchored', () => {
      for (const pack of [LANGUAGE_VOCABULARY_ET_PACK, LANGUAGE_VOCABULARY_EN_PACK]) {
        const words = pack.items.map((word) => word.w);

        expect(new Set(words).size).toBe(words.length);
        for (const word of pack.items) {
          expect(word.w).toBe(word.w.toUpperCase());
          expect(word.e).not.toBe('');
        }
      }
    });

    it('keeps Estonian vocabulary age-appropriate and picture-pair safe', () => {
      const reviewedOutWords = new Set([
        'JOOKSMINE',
        'KAELKIRJAK',
        'KAKAO',
        'KIRJUTUS',
        'KLASS',
        'KLOTSID',
        'KORK',
        'KROKODILL',
        'LOODUS',
        'NUGA',
        'PIPAR',
        'PLOOM',
        'RIIUL',
        'SUHKUR',
        'TELEVIISOR',
        'TROLLIBUSS',
        'TÕRU',
        'VIKERKAAR',
        'VIINAMARI',
        'ÕIS',
      ]);
      const emojiToWords = new Map<string, string[]>();

      for (const word of LANGUAGE_VOCABULARY_ET_PACK.items) {
        const wordsForEmoji = emojiToWords.get(word.e) ?? [];
        wordsForEmoji.push(word.w);
        emojiToWords.set(word.e, wordsForEmoji);

        expect(word.w.length).toBeLessThanOrEqual(8);
        expect(word.w).toMatch(/^[A-ZÕÄÖÜŠŽ]+$/);
        expect(reviewedOutWords.has(word.w)).toBe(false);
      }

      const duplicateEmojiAnchors = Array.from(emojiToWords.entries())
        .filter(([, words]) => words.length > 1)
        .map(([emoji, words]) => `${emoji}:${words.join(',')}`);
      expect(duplicateEmojiAnchors).toEqual([]);
    });

    it('keeps English vocabulary age-appropriate and picture-pair safe', () => {
      const reviewedOutWords = new Set(['GARDEN', 'PIGEON', 'SPRING']);
      const emojiToWords = new Map<string, string[]>();

      for (const word of LANGUAGE_VOCABULARY_EN_PACK.items) {
        const wordsForEmoji = emojiToWords.get(word.e) ?? [];
        wordsForEmoji.push(word.w);
        emojiToWords.set(word.e, wordsForEmoji);

        expect(word.w.length).toBeLessThanOrEqual(7);
        expect(word.w).toMatch(/^[A-Z]+$/);
        expect(reviewedOutWords.has(word.w)).toBe(false);
      }

      const duplicateEmojiAnchors = Array.from(emojiToWords.entries())
        .filter(([, words]) => words.length > 1)
        .map(([emoji, words]) => `${emoji}:${words.join(',')}`);
      expect(duplicateEmojiAnchors).toEqual([]);
    });

    it('opens longer words as the level rises', () => {
      const at = (level: number) =>
        getVocabularyWordsAvailableForLevel(LANGUAGE_VOCABULARY_ET_PACK.items, level);
      expect(at(1).every((word) => word.w.length <= 4)).toBe(true);
      expect(at(10).some((word) => word.difficulty === 'hard')).toBe(true);
    });

    it('returns locale-specific vocabulary through registry lookup', () => {
      const et = getPackItemsForLocale<VocabularyWord>(LANGUAGE_VOCABULARY_SKILL.id, 'et');
      const en = getPackItemsForLocale<VocabularyWord>(LANGUAGE_VOCABULARY_SKILL.id, 'en');
      expect(et).toBe(LANGUAGE_VOCABULARY_ET_PACK.items);
      expect(en).toBe(LANGUAGE_VOCABULARY_EN_PACK.items);
      expect(et.some((word) => /[ÕÄÖÜŠŽ]/.test(word.w))).toBe(true);
      expect(en.every((word) => /^[A-Z]+$/.test(word.w))).toBe(true);
    });

    it('keeps long vocabulary packs scoped to longer word lengths from level 1', () => {
      for (const pack of [LANGUAGE_LONG_VOCABULARY_ET_PACK, LANGUAGE_LONG_VOCABULARY_EN_PACK]) {
        expect(pack.skillId).toBe(LANGUAGE_LONG_VOCABULARY_SKILL.id);
        expect(pack.items.length).toBeGreaterThanOrEqual(20);
        expect(pack.items.every((word) => word.w.length >= 8 && word.w.length <= 11)).toBe(true);
        expect(pack.items.every((word) => word.focus === 'longer_words')).toBe(true);
        expect(pack.items.every((word) => word.minLevel === 1)).toBe(true);
      }
    });
  });

  describe('spatial sentence pack shape', () => {
    it('binds to the spatial sentence skill and registers on import', () => {
      expect(LANGUAGE_SPATIAL_SENTENCES_PACK.skillId).toBe(LANGUAGE_SPATIAL_SENTENCES_SKILL.id);
      expect(skillRegistry.has(LANGUAGE_SPATIAL_SENTENCES_SKILL.id)).toBe(true);
      expect(contentPackRegistry.has(LANGUAGE_SPATIAL_SENTENCES_PACK.id)).toBe(true);
    });

    it('has a word in both languages for every thing, way and animal of the meadow', () => {
      const { items } = LANGUAGE_SPATIAL_SENTENCES_PACK;
      expect(itemsOf(items, 'thing').map(({ id }) => id)).toEqual(Object.keys(THINGS));
      expect(itemsOf(items, 'animal').length).toBeGreaterThanOrEqual(9);
      for (const { name } of [...itemsOf(items, 'thing'), ...itemsOf(items, 'animal')]) {
        expect(name.et).not.toBe('');
        expect(name.en).not.toBe('');
      }
      const ways = new Set(Object.values(THINGS).flatMap((thing) => thing.ways));
      expect(itemsOf(items, 'way').map(({ id }) => id)).toEqual(
        expect.arrayContaining([...ways, 'between']),
      );
    });

    it('tells where someone is from where someone looks', () => {
      expect(placeWords({ thing: 'rock', way: 'behind' }, 'at', 'et')).toBe('kivi taga');
      expect(placeWords({ thing: 'rock', way: 'behind' }, 'into', 'et')).toBe('kivi taha');
      expect(placeWords({ thing: 'stump', way: 'on' }, 'into', 'et')).toBe('kännu peale');
      expect(placeWords({ thing: 'house', way: 'front' }, 'at', 'en')).toBe(
        'in front of the house',
      );
      const middle = { thing: 'rock', way: 'between', other: 'stump' } as const;
      expect(placeWords(middle, 'at', 'et')).toBe('kivi ja kännu vahel');
      expect(placeWords(middle, 'into', 'en')).toBe('between the rock and the stump');
    });
  });

  describe('math packs shape', () => {
    const packBindings = [
      { pack: MATH_ADDITION_WITHIN_20_PACK, skill: MATH_ADDITION_WITHIN_20_SKILL },
      { pack: MATH_ADDITION_WITHIN_100_PACK, skill: MATH_ADDITION_WITHIN_100_SKILL },
      { pack: MATH_SUBTRACTION_WITHIN_20_PACK, skill: MATH_SUBTRACTION_WITHIN_20_SKILL },
      { pack: MATH_SUBTRACTION_WITHIN_100_PACK, skill: MATH_SUBTRACTION_WITHIN_100_SKILL },
      { pack: MATH_MULTIPLICATION_1_5_PACK, skill: MATH_MULTIPLICATION_1_TO_5_SKILL },
      { pack: MATH_MULTIPLICATION_1_10_PACK, skill: MATH_MULTIPLICATION_1_TO_10_SKILL },
      { pack: MATH_PATTERN_SEQUENCES_PACK, skill: MATH_PATTERN_SEQUENCES_SKILL },
      { pack: MATH_UNIT_CONVERSIONS_PACK, skill: MATH_UNIT_CONVERSIONS_SKILL },
      { pack: MATH_COMPARE_NUMBERS_PACK, skill: MATH_COMPARE_NUMBERS_SKILL },
      { pack: MATH_TIME_READING_PACK, skill: MATH_TIME_READING_SKILL },
      { pack: MATH_BALANCE_EQUATIONS_PACK, skill: MATH_BALANCE_EQUATIONS_SKILL },
      { pack: MATH_ADDITION_MEMORY_PACK, skill: MATH_ADDITION_MEMORY_SKILL },
      { pack: MATH_GRID_NAVIGATION_PACK, skill: MATH_GRID_NAVIGATION_SKILL },
      { pack: MATH_BATTLELEARN_PACK, skill: MATH_MIXED_PROBLEM_SOLVING_SKILL },
      { pack: MATH_BATTLELEARN_MULTIPLICATION_PACK, skill: MATH_MULTIPLICATION_1_TO_10_SKILL },
      { pack: MATH_BATTLELEARN_MULTIPLICATION_1_5_PACK, skill: MATH_MULTIPLICATION_1_TO_5_SKILL },
    ];

    it('every math pack binds to its declared skill', () => {
      for (const { pack, skill } of packBindings) {
        expect(pack.skillId).toBe(skill.id);
      }
    });

    it('addition packs contain only add_* specs', () => {
      for (const pack of [MATH_ADDITION_WITHIN_20_PACK, MATH_ADDITION_WITHIN_100_PACK]) {
        for (const spec of pack.items) {
          expect(spec.op.startsWith('add_')).toBe(true);
        }
      }
    });

    it('subtraction packs contain only sub_* specs', () => {
      for (const pack of [MATH_SUBTRACTION_WITHIN_20_PACK, MATH_SUBTRACTION_WITHIN_100_PACK]) {
        for (const spec of pack.items) {
          expect(spec.op.startsWith('sub_')).toBe(true);
        }
      }
    });

    it('multiplication packs contain only mul_* specs', () => {
      for (const pack of [MATH_MULTIPLICATION_1_5_PACK, MATH_MULTIPLICATION_1_10_PACK]) {
        for (const spec of pack.items) {
          expect(spec.op.startsWith('mul_')).toBe(true);
        }
      }
    });

    it('addition_within_20 caps values at 20', () => {
      for (const spec of MATH_ADDITION_WITHIN_20_PACK.items) {
        expect(spec.within).toBe(20);
      }
    });

    it('addition_within_100 caps values at 100', () => {
      for (const spec of MATH_ADDITION_WITHIN_100_PACK.items) {
        expect(spec.within).toBe(100);
      }
    });

    it('multiplication_1_5 holds the tables to 5', () => {
      for (const spec of MATH_MULTIPLICATION_1_5_PACK.items) {
        expect(spec.upTo).toBe(5);
      }
    });

    it('multiplication_1_10 holds the tables to 10', () => {
      for (const spec of MATH_MULTIPLICATION_1_10_PACK.items) {
        expect(spec.upTo).toBe(10);
      }
    });

    it('pattern pack asks for longer patterns as the level rises', () => {
      const { items } = MATH_PATTERN_SEQUENCES_PACK;
      expect(cyclesFor(items, 1)).toHaveLength(2);
      expect(cyclesFor(items, 4)).toHaveLength(3);
      expect(cyclesFor(items, 5)).toHaveLength(4);
      expect(cyclesFor(items, 11)).toContainEqual([0, 1, 0, 2]);
      expect(cyclesFor(items, 13)).toContainEqual([0, 0, 0, 1]);
      // Up to four cars a train of eight shows it twice; longer ones come last.
      for (const { cycle, minLevel } of items)
        if (minLevel < 15) expect(cycle.length).toBeLessThanOrEqual(4);
      expect(cyclesFor(items, 15).some((cycle) => cycle.length === 5)).toBe(true);
    });

    it('unit conversion pack groups supported measurement categories', () => {
      const byCategory = getUnitConversionsByCategory(MATH_UNIT_CONVERSIONS_PACK.items);
      const conversions = getUnitConversionItems(MATH_UNIT_CONVERSIONS_PACK.items);
      const level1 = getUnitConversionStage(MATH_UNIT_CONVERSIONS_PACK.items, 1);
      const level18 = getUnitConversionStage(MATH_UNIT_CONVERSIONS_PACK.items, 18);

      expect(byCategory.length.map((item) => item.from)).toEqual(['m', 'km', 'cm']);
      expect(byCategory.mass.map((item) => item.from)).toEqual(['kg', 't']);
      expect(byCategory.volume.map((item) => item.from)).toEqual(['l', 'l']);
      expect(level1.conversionIds).toEqual(['length_m_cm', 'mass_kg_g']);
      expect(unitsOf(MATH_UNIT_CONVERSIONS_PACK.items, level1)).toEqual(['m', 'cm', 'kg', 'g']);
      expect(level18.conversionIds).toHaveLength(conversions.length);
    });

    it('compare number pack defines staged comparison difficulty', () => {
      const level1 = getCompareNumberStage(MATH_COMPARE_NUMBERS_PACK.items, 1);
      const level4 = getCompareNumberStage(MATH_COMPARE_NUMBERS_PACK.items, 4);

      expect(level1.symbolOptions).toEqual(['left', 'right']);
      expect(level1.equalChance).toBe(0);
      expect(level4.symbolOptions).toEqual(['left', 'right', 'equal']);
      expect(level4.showNumbers).toBe(true);
      const most = [4, 5, 9, 13].map(
        (level) => getCompareNumberStage(MATH_COMPARE_NUMBERS_PACK.items, level).maxValue,
      );
      expect(most).toEqual([10, 100, 1000, 10_000]);
    });

    it('time reading pack defines learning outcomes, minute precision and how a time is said', () => {
      const at = (level: number) => getTimeReadingStage(MATH_TIME_READING_PACK.items, level);

      expect(MATH_TIME_READING_PACK.items).toHaveLength(8);
      const focuses = [1, 3, 5, 7, 9, 11, 13, 17].map((level) => at(level).focus);
      expect(focuses).toEqual([
        'full_hour',
        'half_hour',
        'quarter_hour',
        'ten_minutes',
        'five_minutes',
        'digital',
        'later',
        'earlier',
      ]);
      expect(stageMinutes(at(5))).toEqual([0, 15, 30, 45]);
      expect(stageMinutes(at(7))).toEqual([0, 10, 20, 30, 40, 50]);
      expect(MATH_TIME_READING_PACK.items.every((item) => 60 % item.stepMinutes === 0)).toBe(true);
      expect(MATH_TIME_READING_PACK.items.every((item) => item.learningOutcome.et.length > 0)).toBe(
        true,
      );
    });

    it('balance equation pack defines level stages, rules and distractor settings', () => {
      const progression = (level: number) =>
        getBalanceEquationProgression(MATH_BALANCE_EQUATIONS_PACK.items, level);

      expect(progression(1)).toMatchObject({ maxSum: 7, weights: [1, 2, 5], hiddenSide: 'right' });
      expect(progression(4)).toMatchObject({ maxSum: 10 });
      expect(progression(5)).toMatchObject({ minSum: 11, weights: [1, 2, 5, 10] });
      expect(progression(6)).toMatchObject({ hiddenSide: 'either', fullPanWeights: 2 });
      expect(progression(8)).toMatchObject({ maxSum: 20, fullPanWeights: 3, hiddenWeights: 1 });
      expect(progression(9)).toMatchObject({ hiddenWeights: 2 });
      expect(progression(13)).toMatchObject({ hiddenWeights: 3 });
      expect(progression(15)).toMatchObject({ hiddenWeights: 2, knownBeside: true });
      expect(progression(17)).toMatchObject({ hiddenWeights: 1, product: true });
      expect(progression(20)).toMatchObject({ hiddenWeights: 2, product: true });

      for (const stage of MATH_BALANCE_EQUATIONS_PACK.items) {
        expect(stage.maxSum).toBeGreaterThanOrEqual(stage.minSum);
        expect(stage.minSum).toBeGreaterThanOrEqual(stage.minVisibleWeight * stage.fullPanWeights);
        // With a 1 on the pier every whole answer can be built.
        expect(stage.weights).toContain(1);
      }
    });

    it('should give robo_path five boards a round, larger ones later', () => {
      const { items } = MATH_GRID_NAVIGATION_PACK;
      for (const { wishes } of items) expect(wishes).toHaveLength(5);
      expect(roboRoundAt(items, 1).board.width).toBe(4);
      expect(roboRoundAt(items, 7)).toBe(roboRoundAt(items, 6));
      expect(roboRoundAt(items, 20).board.width).toBe(6);
    });

    it('battlelearn pack defines board and question progression', () => {
      const { items } = MATH_BATTLELEARN_PACK;
      expect(getBattleLearnBoardStage(items, 1)).toMatchObject({
        gridSize: 4,
        shipLengths: [2],
      });
      expect(getBattleLearnBoardStage(items, 16)).toMatchObject({
        gridSize: 7,
        shipLengths: [4, 3, 3, 2],
      });
      expect(getBattleLearnCellDistribution(items).weights.map(({ cell }) => cell)).toEqual([
        'empty',
        'star',
        'heart',
      ]);
      const kindsAt = (level: number) => getBattleLearnQuestionStage(items, level).questionKinds;
      expect(kindsAt(1)).toContain('count_ships');
      expect(kindsAt(4)).toContain('one_step');
      expect(kindsAt(12)).toContain('two_steps');
      expect(kindsAt(20)).toEqual(['two_steps_times']);
      expect(findTables(items)).toBeUndefined();
    });

    it('battlelearn multiplication packs keep to their tables', () => {
      for (const [pack, upTo, skill] of [
        [MATH_BATTLELEARN_MULTIPLICATION_PACK, 10, MATH_MULTIPLICATION_1_TO_10_SKILL],
        [MATH_BATTLELEARN_MULTIPLICATION_1_5_PACK, 5, MATH_MULTIPLICATION_1_TO_5_SKILL],
      ] as const) {
        expect(pack.skillId).toBe(skill.id);
        expect(contentPackRegistry.has(pack.id)).toBe(true);
        expect(findTables(pack.items)).toMatchObject({ upTo });
        expect(getShipStories(pack.items).every(({ op }) => op === 'a*b' || op === 'a/b')).toBe(
          true,
        );
      }
    });

    it('a word problem names the same numbers in both languages and fits a small phone', () => {
      const stories = getShipStories(MATH_BATTLELEARN_PACK.items);
      expect(new Set(stories.map(({ id }) => id)).size).toBe(stories.length);
      for (const { id, op, text } of stories) {
        const named = (words: string) => [...new Set(words.match(/\{[abcd]\}/g))].sort();
        const used = op.match(/[abcd]/g)!.map((name) => `{${name}}`);
        expect(named(text.et), id).toEqual([...new Set(used)].sort());
        expect(named(text.en), id).toEqual(named(text.et));
        for (const words of [text.et, text.en])
          expect(words.replace(/\{.\}/g, '99').length, words).toBeLessThanOrEqual(80);
      }
    });
  });

  describe('geometry shapes pack shape', () => {
    const questions = MATH_GEOMETRY_SHAPES_PACK.items;

    it('binds to the verbal-geometry skill and registers on import', () => {
      expect(MATH_GEOMETRY_SHAPES_PACK.skillId).toBe(MATH_GEOMETRY_SHAPES_VERBAL_SKILL.id);
      expect(skillRegistry.has(MATH_GEOMETRY_SHAPES_VERBAL_SKILL.id)).toBe(true);
      expect(contentPackRegistry.has(MATH_GEOMETRY_SHAPES_PACK.id)).toBe(true);
    });

    it('asks each question once, and for each a rule holds for some shapes and not for others', () => {
      const ids = questions.flatMap((item) => ('id' in item ? [item.id] : []));
      expect(new Set(ids).size).toBe(ids.length);
      for (const item of questions) {
        if (item.kind === 'number') {
          expect(new Set([item.answer, ...item.wrong]).size, item.id).toBe(3);
        }
        if (item.kind !== 'shape') continue;
        const right = item.among.filter((shape) => obeys(shape, item.rule));
        // A plate that is right too, but not the one meant, never stands at the gate.
        if (item.answer) expect(right, item.id).toContain(item.answer);
        expect(right.length, item.id).toBeGreaterThan(0);
        expect(item.among.length - right.length, item.id).toBeGreaterThan(1);
      }
    });

    it('takes a square for a rectangle, but not a rectangle for a square', () => {
      const rule = (id: string) => {
        const item = questions.find((one) => 'id' in one && one.id === id);
        return item?.kind === 'shape' ? item.rule : {};
      };
      expect(obeys('square', rule('pick_rectangle'))).toBe(true);
      expect(obeys('rectangle', rule('pick_square'))).toBe(false);
      expect(obeys('cube', rule('pick_cuboid'))).toBe(true);
      expect(obeys('hexagon', rule('more_corners'))).toBe(true);
      expect(obeys('circle', rule('fewer_corners'))).toBe(true);
    });
  });

  describe('block figures', () => {
    it('are of blocks that do not lie over each other, with an eye each but the pinwheel', () => {
      expect(contentPackRegistry.has(GEOMETRY_FIGURES_PACK.id)).toBe(true);
      expect(skillRegistry.has(GEOMETRY_FIGURES_PACK.skillId)).toBe(true);
      for (const figure of GEOMETRY_FIGURES_PACK.items) {
        const blocks = wholeOf(figure);
        blocks.forEach((block, i) => {
          expect(fits(block, blocks.slice(0, i), sizeOf(blocks)), `${figure.id} ${i}`).toBe(true);
        });
        // From the grid's corner, or the marks would miss the mirror image.
        expect(Math.min(...blocks.map(({ x }) => x)), figure.id).toBe(0);
        expect(Math.min(...blocks.map(({ y }) => y)), figure.id).toBe(0);
        const eyes = figure.marks.filter((mark) => mark.kind === 'eye');
        if (figure.id !== 'pinwheel') expect(eyes, figure.id).not.toHaveLength(0);
        // The butterfly's are on the body that is drawn with them.
        for (const eye of figure.id === 'butterfly' ? [] : eyes) {
          const under = blocks.some((block) => {
            const { points } = drawingOf(block);
            return points.every(([ax, ay], i) => {
              const [bx, by] = points[(i + 1) % points.length]!;
              const [x, y] = [eye.x - block.x, eye.y - block.y];
              return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= -1e-9;
            });
          });
          expect(under, `${figure.id}'s eye is on a block`).toBe(true);
        }
      }
    });

    it('have ids of their own', () => {
      const ids = GEOMETRY_FIGURES_PACK.items.map(({ id }) => id);
      expect(new Set(ids).size).toBe(ids.length);
    });
  });
});
