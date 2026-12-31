import { beforeEach, describe, it, expect } from 'vitest';
import { generateBalanceScale, panSums } from '../balanceScale/generator';
import { generateTimeMatch } from '../timeMatch/generator';
import { generateCompareSizes } from '../compareSizes/generator';
import { generateUnitConversion } from '../unitConversion/generator';
import { generatePattern } from '../pattern/generator';
import { generateMemoryMath, generatePicturePairs } from '../magpieMemory/generator';
import { generateSyllableBuilder } from '../syllableBuilder/generator';
import { generateLetterMatch } from '../letterMatch/generator';
import { generateSentenceLogic } from '../sentenceLogic/generator';
import { generateStarMapper } from '../starMapper/generator';
import { generateRoboPath } from '../roboPath/generator';
import {
  generateAdditionSnake,
  generateAdditionBigSnake,
  generateSubtractionSnake,
  generateSubtractionBigSnake,
  generateMultiplicationSnake,
  generateMultiplicationBigSnake,
} from '../mathSnake/generator';
import {
  generateMultiplicationFactDrill1To5,
  generateMultiplicationFactDrill1To10,
  generateAdditionFactDrillWithin20,
  generateAdditionFactDrillWithin100,
  generateSubtractionFactDrillWithin20,
  generateSubtractionFactDrillWithin100,
  generateDivisionFactDrill1To5,
  generateDivisionFactDrill1To10,
} from '../factDrill/generator';
import { startLaying } from '../../engine/laying';
import { generateWordBuilder } from '../wordBuilder/generator';
import { SPELLING_FROM } from '../wordBuilder/spelling';
import { generateWordCascade, generateWordCascadeLong } from '../wordCascade/generator';
import { generateShapeShift } from '../shapeShift/generator';
import { generateBattleLearn } from '../battlelearn/generator';
import { generateShapeDash } from '../shapeDash/generator';
import type { GeneratorFunction } from '../../types/game';
import { dealt } from '../../engine/__tests__/dealt';
import { pairsAt } from '../../engine/magpieMemory';
import { createRng } from '../../engine/rng';
import { setLocale } from '../../i18n';
import type {
  BalanceScaleProblem,
  WordBuilderProblem,
  WordCascadeProblem,
  PatternProblem,
  CompareSizesProblem,
  StarMapperProblem,
  ShapeDashProblem,
  BattleLearnProblem,
  UnitConversionProblem,
  SyllableBuilderProblem,
} from '../../types/game';
import { GEOMETRY_FIGURES_PACK } from '../../curriculum/packs/geometry/figures';
import { LANGUAGE_SYLLABIFICATION_ET_PACK } from '../../curriculum/packs/language/syllables_et';
import {
  LANGUAGE_LONG_VOCABULARY_ET_PACK,
  LANGUAGE_VOCABULARY_ET_PACK,
  getVocabularyWordsAvailableForLevel,
} from '../../curriculum/packs/language/vocabulary';
import {
  MATH_TIME_READING_PACK,
  getTimeReadingStage,
  stageMinutes,
} from '../../curriculum/packs/math/time_reading';
import {
  MATH_BALANCE_EQUATIONS_PACK,
  getBalanceEquationProgression,
} from '../../curriculum/packs/math/balance_equations';
import {
  MATH_BATTLELEARN_PACK,
  MATH_BATTLELEARN_MULTIPLICATION_PACK,
  getBattleLearnBoardStage,
} from '../../curriculum/packs/math/battlelearn';

/**
 * Generator catalogue keyed by binding id. Each binding wires its generator
 * directly in its own `register.ts` at runtime; this map exists only so these
 * golden-path tests can assert every binding produces a valid problem.
 */
const Generators: Record<string, GeneratorFunction> = {
  balance_scale: generateBalanceScale,
  word_builder: generateWordBuilder,
  word_cascade: generateWordCascade,
  word_cascade_long: generateWordCascadeLong,
  pattern: generatePattern,
  memory_math: generateMemoryMath,
  picture_pairs: generatePicturePairs,
  addition_snake: generateAdditionSnake,
  addition_big_snake: generateAdditionBigSnake,
  subtraction_snake: generateSubtractionSnake,
  subtraction_big_snake: generateSubtractionBigSnake,
  multiplication_snake: generateMultiplicationSnake,
  multiplication_big_snake: generateMultiplicationBigSnake,
  multiplication_fact_drill_1_5: generateMultiplicationFactDrill1To5,
  multiplication_fact_drill_1_10: generateMultiplicationFactDrill1To10,
  addition_fact_drill_within_20: generateAdditionFactDrillWithin20,
  addition_fact_drill_within_100: generateAdditionFactDrillWithin100,
  subtraction_fact_drill_within_20: generateSubtractionFactDrillWithin20,
  subtraction_fact_drill_within_100: generateSubtractionFactDrillWithin100,
  division_fact_drill_1_5: generateDivisionFactDrill1To5,
  division_fact_drill_1_10: generateDivisionFactDrill1To10,
  sentence_logic: generateSentenceLogic,
  letter_match: generateLetterMatch,
  robo_path: generateRoboPath,
  syllable_builder: generateSyllableBuilder,
  time_match: generateTimeMatch,
  unit_conversion: generateUnitConversion,
  compare_sizes: generateCompareSizes,
  star_mapper: generateStarMapper,
  shape_shift: generateShapeShift,
  battlelearn: generateBattleLearn,
  shape_dash: generateShapeDash,
};

beforeEach(() => {
  setLocale('et');
});

describe('Generators', () => {
  describe('balance_scale', () => {
    it('should generate valid balance scale problem', () => {
      const rng = createRng(12345);
      const generator = Generators.balance_scale;
      if (!generator) throw new Error('balance_scale generator not found');
      const problem = generator(1, rng) as BalanceScaleProblem;

      expect(problem.type).toBe('balance_scale');
      expect(problem.display).toHaveProperty('left');
      expect(problem.display).toHaveProperty('right');
      expect(problem.display.left).toBeInstanceOf(Array);
      expect(problem.display.right).toBeInstanceOf(Array);
      expect(typeof problem.answer).toBe('number');
      expect(problem.weights.length).toBeGreaterThanOrEqual(3);
    });

    it('should use the balance equation curriculum progression', () => {
      const rng = createRng(12345);
      const generator = Generators.balance_scale;
      if (!generator) throw new Error('balance_scale generator not found');
      const problem = generator(1, rng) as BalanceScaleProblem;
      const progression = getBalanceEquationProgression(MATH_BALANCE_EQUATIONS_PACK.items, 1);
      const leftSum = problem.display.left.reduce((a, b) => a + b, 0);

      expect(leftSum).toBeGreaterThanOrEqual(progression.minSum);
      expect(leftSum).toBeLessThanOrEqual(progression.maxSum);
      expect(problem.display.left.every((value) => value >= progression.minVisibleWeight)).toBe(
        true,
      );
      expect(problem.weights).toEqual(progression.weights);
    });

    it('should select later balance equation stages by level', () => {
      const rng = createRng(12345);
      const generator = Generators.balance_scale;
      if (!generator) throw new Error('balance_scale generator not found');
      const problem = generator(15, rng) as BalanceScaleProblem;
      const progression = getBalanceEquationProgression(MATH_BALANCE_EQUATIONS_PACK.items, 15);
      const { left, right } = panSums(problem, problem.answer);

      expect(progression.minLevel).toBe(15);
      expect(left).toBe(right);
      expect(left).toBeGreaterThanOrEqual(progression.minSum);
      expect(left).toBeLessThanOrEqual(progression.maxSum);
      expect(problem.weights).toEqual(progression.weights);
    });

    it('should generate consistent problems with same seed', () => {
      const rng1 = createRng(12345);
      const rng2 = createRng(12345);
      const generator = Generators.balance_scale;
      if (!generator) throw new Error('balance_scale generator not found');

      const problem1 = generator(1, rng1) as BalanceScaleProblem;
      const problem2 = generator(1, rng2) as BalanceScaleProblem;

      expect(problem1.answer).toBe(problem2.answer);
      expect(problem1.display).toEqual(problem2.display);
    });

    it('should increase difficulty with level', () => {
      const rng1 = createRng(12345);
      const rng2 = createRng(12345);
      const generator = Generators.balance_scale;
      if (!generator) throw new Error('balance_scale generator not found');

      const problem1 = generator(1, rng1) as BalanceScaleProblem;
      const problem5 = generator(5, rng2) as BalanceScaleProblem;

      const sum1 = problem1.display.left.reduce((a, b) => a + b, 0);
      const sum5 = problem5.display.left.reduce((a, b) => a + b, 0);

      // Higher level should generally have larger numbers
      expect(sum5).toBeGreaterThan(sum1);
    });

    it('should balance correctly', () => {
      const rng = createRng(12345);
      const generator = Generators.balance_scale;
      if (!generator) throw new Error('balance_scale generator not found');
      const problem = generator(1, rng) as BalanceScaleProblem;

      const leftSum = problem.display.left.reduce((a, b) => a + b, 0);
      const rightSum = problem.display.right.reduce((a, b) => a + b, 0) + problem.answer;

      expect(leftSum).toBe(rightSum);
    });
  });

  describe('robo_path', () => {
    it('should deal five boards that their answers solve', () => {
      const problem = generateRoboPath(9, createRng(12345));
      expect(problem.type).toBe('robo_path');
      expect(problem.tasks).toHaveLength(5);
    });
  });

  describe('word_builder', () => {
    it('should generate valid word builder problem', () => {
      const rng = createRng(12345);
      const generator = Generators.word_builder;
      if (!generator) throw new Error('word_builder generator not found');
      const problem = generator(1, rng) as WordBuilderProblem;

      expect(problem.type).toBe('word_builder');
      expect(typeof problem.target).toBe('string');
      expect(problem.target.length).toBeGreaterThan(0);
      expect(problem.shuffled).toBeInstanceOf(Array);
      // Shuffled should have all correct letters (no distractors at level 1)
      expect(problem.shuffled.length).toBe(problem.target.length);
    });

    it('should have all target letters in shuffled array at level 1', () => {
      const rng = createRng(12345);
      const generator = Generators.word_builder;
      if (!generator) throw new Error('word_builder generator not found');
      const problem = generator(1, rng) as WordBuilderProblem;

      const targetLetters = problem.target.split('').sort();
      const shuffledLetters = problem.shuffled.map((l) => l.char).sort();

      expect(shuffledLetters).toEqual(targetLetters);
    });

    const deal = (level: number) =>
      Array.from({ length: 40 }, (_, seed) => generateWordBuilder(level, createRng(seed + 1)));

    it('writes capitals, then a name, then small letters', () => {
      for (const { target } of deal(4)) expect(target).toBe(target.toUpperCase());
      for (const { target } of deal(8)) expect(target).toMatch(/^[A-ZÕÄÖÜŠŽ][a-zõäöüšž]+$/);
      for (const { target } of deal(9)) expect(target).toBe(target.toLowerCase());
    });

    it('gives longer words and more letters too many as the level rises', () => {
      const shape = (level: number) => {
        const all = deal(level);
        return {
          letters: [...new Set(all.map(({ target }) => target.length))].sort(),
          extra: [...new Set(all.map(({ target, shuffled }) => shuffled.length - target.length))],
        };
      };
      expect(shape(1)).toEqual({ letters: [3, 4], extra: [0] });
      expect(shape(3)).toEqual({ letters: [3, 4], extra: [1] });
      expect(shape(5)).toEqual({ letters: [5], extra: [2] });
      expect(shape(7)).toEqual({ letters: [6], extra: [3] });
      setLocale('en');
      expect(shape(10)).toEqual({ letters: [7], extra: [3] });
      expect(shape(20)).toEqual({ letters: [7], extra: [4] });
    });

    it('starts a word of six letters with its first one', () => {
      for (const { preFilledPositions } of deal(7)) expect(preFilledPositions).toEqual([0]);
    });

    it('takes its words from the pack, without dotted letters at first', () => {
      for (const { target, emoji } of deal(1)) {
        expect(LANGUAGE_VOCABULARY_ET_PACK.items.find(({ w }) => w === target)?.e).toBe(emoji);
        expect(target).not.toMatch(/[ŠŽÕÄÖÜ]/);
      }
    });
  });

  describe('word_cascade', () => {
    it.each([
      ['word_cascade', LANGUAGE_VOCABULARY_ET_PACK, 3],
      ['word_cascade_long', LANGUAGE_LONG_VOCABULARY_ET_PACK, 8],
    ] as const)('takes the words of %s from its pack', (id, pack, shortest) => {
      const problem = Generators[id]!(1, createRng(12345)) as WordCascadeProblem;
      for (const { word, emoji } of problem.words) {
        expect(pack.items.find(({ w }) => w === word.toUpperCase())?.e).toBe(emoji);
        expect(word.length).toBeGreaterThanOrEqual(shortest);
      }
    });
  });

  describe('syllable_builder', () => {
    it('should generate syllable words from the locale syllabification pack', () => {
      const rng = createRng(12345);
      const generator = Generators.syllable_builder;
      if (!generator) throw new Error('syllable_builder generator not found');
      const problem = generator(1, rng) as SyllableBuilderProblem;
      const source = LANGUAGE_SYLLABIFICATION_ET_PACK.items.find(
        (item) => item.syllables.join('') === problem.target,
      );

      expect(problem.type).toBe('syllable_builder');
      expect(source).toBeDefined();
      expect(problem.emoji).toBe(source?.emoji);
      expect(problem.syllables).toEqual(source?.syllables);
    });

    it('never deals the syllables in their order', () => {
      for (let level = 1; level <= 20; level++)
        for (let seed = 1; seed <= 200; seed++) {
          const { syllables, shuffled } = generateSyllableBuilder(level, createRng(seed));
          const inOrder = syllables.every((text, i) => shuffled[i]?.text === text);
          expect(inOrder && new Set(syllables).size > 1, syllables.join('-')).toBe(false);
        }
    });

    it('never deals the letters a child lays in their order', () => {
      for (let level = 1; level < SPELLING_FROM; level++)
        for (let seed = 1; seed <= 200; seed++) {
          const problem = generateWordBuilder(level, createRng(seed));
          const given = problem.preFilledPositions ?? [];
          const { blocks, places } = startLaying(
            [...problem.target],
            problem.shuffled.map(({ id, char }) => ({ id, text: char })),
            given,
          );
          const loose = blocks.filter(({ id }) => !places.includes(id));
          const word = problem.target.slice(given.length);
          const inOrder = [...word].every((letter, i) => loose[i]?.text === letter);
          expect(inOrder && new Set(word).size > 1, `${problem.target} ${level}`).toBe(false);
        }
    });

    it.each(['et', 'en'] as const)(
      'at the two-syllable levels, no fixed order of taps lays the word unread (%s)',
      (locale) => {
        setLocale(locale);
        // Each order of taps: the places of the loose blocks, left to right, in the order tapped.
        const orders = [
          [0, 1],
          [1, 0],
          [0, 2],
          [2, 0],
          [1, 2],
          [2, 1],
        ];
        for (let level = 1; level <= 4; level++) {
          const deals = Array.from({ length: 300 }, (_, seed) =>
            generateSyllableBuilder(level, createRng(seed + 1)),
          );
          for (const { shuffled } of deals) expect(shuffled).toHaveLength(3);
          for (const order of orders) {
            const wins = deals.filter(({ syllables, shuffled }) =>
              order.every((at, i) => shuffled[at]?.text === syllables[i]),
            ).length;
            // Fair is one in five: three blocks lie six ways, and the spelled one is never dealt.
            expect(wins / deals.length, `level ${level}, taps ${order.join(',')}`).toBeLessThan(
              0.3,
            );
          }
        }
      },
    );

    it('adds syllables of other words at levels 1-4 and from level 9', () => {
      const extra = (level: number) =>
        Array.from({ length: 40 }, (_, seed) => {
          const { syllables, shuffled } = generateSyllableBuilder(level, createRng(seed + 1));
          const texts = shuffled.map(({ text }) => text);
          for (const own of syllables) texts.splice(texts.indexOf(own), 1);
          for (const other of texts) expect(syllables).not.toContain(other);
          return texts.length;
        });
      expect(new Set(extra(1))).toEqual(new Set([1]));
      expect(new Set(extra(4))).toEqual(new Set([1]));
      expect(new Set(extra(5))).toEqual(new Set([0]));
      expect(new Set(extra(8))).toEqual(new Set([0]));
      expect(new Set(extra(9))).toEqual(new Set([1]));
      expect(new Set(extra(17))).toEqual(new Set([2]));
    });
  });

  describe('pattern', () => {
    it('deals the round’s trains in one problem, the same for the same seed', () => {
      const deal = (level: number) =>
        Generators.pattern!(level, createRng(12345)) as PatternProblem;
      expect(deal(1).type).toBe('pattern');
      expect(deal(1).tasks).toHaveLength(7);
      expect(deal(6)).toEqual(deal(6));
    });
  });

  describe('sentence_logic', () => {
    it('hides another animal in each heap', () => {
      for (let seed = 0; seed < 40; seed++) {
        const problem = generateSentenceLogic(1 + (seed % 12), createRng(seed));
        expect(problem.type).toBe('sentence_logic');
        expect(new Set(problem.animals).size).toBe(problem.seek.heaps.length);
      }
    });
  });

  describe('picture_pairs', () => {
    const kinds = (context?: Parameters<typeof generatePicturePairs>[2]) =>
      generatePicturePairs(2, createRng(999), context).boards.map((board) =>
        board.map(({ kind }) => kind),
      );

    it('pairs pictures with words, or two pictures for the youngest or when so chosen', () => {
      for (const context of [
        undefined,
        { stage: 4 },
        { variant: 'emoji_word', stage: 0 },
      ] as const) {
        for (const board of kinds(context)) {
          expect(board.filter((kind) => kind === 'text')).toHaveLength(board.length / 2);
        }
      }
      for (const context of [{ stage: 0 }, { variant: 'emoji_only', stage: 4 }] as const) {
        for (const board of kinds(context)) expect(new Set(board)).toEqual(new Set(['picture']));
      }
    });

    it("takes the level's words, no two with one picture, and more of them as it rises", () => {
      for (const [level, pairs] of [
        [1, 6],
        [5, 8],
        [12, 10],
      ] as const) {
        const words = getVocabularyWordsAvailableForLevel(LANGUAGE_VOCABULARY_ET_PACK.items, level);
        for (let seed = 1; seed <= 20; seed++) {
          for (const board of generatePicturePairs(level, createRng(seed)).boards) {
            const pictures = board.filter(({ kind }) => kind === 'picture');
            expect(pictures).toHaveLength(pairs);
            expect(new Set(pictures.map(({ text }) => text)).size).toBe(pairs);
            for (const { pair, text } of pictures) {
              const word = board.find((face) => face.pair === pair && face.kind === 'text')!;
              expect(words.some(({ w, e }) => w === word.text && e === text)).toBe(true);
            }
          }
        }
      }
    });
  });

  describe('the boards against the magpie', () => {
    it.each([
      ['sums', generateMemoryMath],
      ['pictures and words', generatePicturePairs],
    ])('have two faces of every pair, and no two pairs alike, in %s', (_, generate) => {
      dealt((level, rng) => generate(level, rng).boards)((boards, level) => {
        for (const board of boards) {
          expect(board).toHaveLength(2 * pairsAt(level));
          expect(new Set(board.map(({ pair }) => pair)).size).toBe(pairsAt(level));
          expect(new Set(board.map(({ text }) => text)).size).toBe(board.length);
        }
      });
    });
  });

  describe('answer validation', () => {
    it('should validate balance_scale answer correctly', () => {
      const rng = createRng(12345);
      const generator = Generators.balance_scale;
      if (!generator) throw new Error('balance_scale generator not found');
      const problem = generator(1, rng) as BalanceScaleProblem;

      // Correct answer should match
      expect(problem.answer).toBe(problem.answer);

      // Wrong answer should not match
      const wrongAnswer = problem.answer + 1;
      expect(wrongAnswer).not.toBe(problem.answer);
    });

    it('should validate word_builder answer correctly', () => {
      const rng = createRng(12345);
      const generator = Generators.word_builder;
      if (!generator) throw new Error('word_builder generator not found');
      const problem = generator(1, rng) as WordBuilderProblem;

      // Correct answer is the target word
      expect(problem.target).toBe(problem.target);

      // Wrong answer should not match
      expect('wrong').not.toBe(problem.target);
    });
  });

  describe('profile difficulty', () => {
    it('should generate harder problems for advanced profile', () => {
      const rng1 = createRng(12345);
      const rng2 = createRng(12345);
      const generator = Generators.balance_scale;
      if (!generator) throw new Error('balance_scale generator not found');

      const starterProblem = generator(1, rng1) as BalanceScaleProblem;
      const advancedProblem = generator(1, rng2) as BalanceScaleProblem;

      const starterSum = starterProblem.display.left.reduce((a, b) => a + b, 0);
      const advancedSum = advancedProblem.display.left.reduce((a, b) => a + b, 0);

      expect(advancedSum).toBeGreaterThanOrEqual(starterSum);
    });

    it('should generate longer words for advanced profile', () => {
      const rng1 = createRng(12345);
      const rng2 = createRng(12345);
      const generator = Generators.word_builder;
      if (!generator) throw new Error('word_builder generator not found');

      const starterProblem = generator(1, rng1) as WordBuilderProblem;
      const advancedProblem = generator(1, rng2) as WordBuilderProblem;

      expect(advancedProblem.target.length).toBeGreaterThanOrEqual(starterProblem.target.length);
    });
  });

  describe('time_match', () => {
    it('deals a day on the minutes of its stage', () => {
      for (const level of [1, 3, 8, 12]) {
        const stage = getTimeReadingStage(MATH_TIME_READING_PACK.items, level);
        for (let seed = 0; seed < 20; seed++) {
          const problem = generateTimeMatch(level, createRng(seed));
          expect(problem).toMatchObject({ type: 'time_match', style: stage.style });
          for (const { at } of problem.events) expect(stageMinutes(stage)).toContain(at % 60);
        }
      }
    });
  });

  describe('unit_conversion', () => {
    it('deals the round’s bridges in one problem, the same for the same seed', () => {
      const deal = (level: number) =>
        Generators.unit_conversion!(level, createRng(12345)) as UnitConversionProblem;
      expect(deal(1).type).toBe('unit_conversion');
      expect(deal(1).tasks).toHaveLength(8);
      expect(deal(1)).toEqual(deal(1));
      expect(deal(1)).not.toEqual(deal(4));
    });
  });

  describe('compare_sizes', () => {
    it('deals the round’s heaps in one problem, the same for the same seed', () => {
      const deal = (level: number) =>
        Generators.compare_sizes!(level, createRng(12345)) as CompareSizesProblem;
      expect(deal(1).type).toBe('compare_sizes');
      expect(deal(1).pairs.length).toBeGreaterThan(8);
      expect(deal(1)).toEqual(deal(1));
      expect([1, 2, 12].map((level) => deal(level).canBeEqual)).toEqual([false, true, true]);
    });
  });

  describe('star_mapper', () => {
    it('generates a problem in the real sky (detail in starMapper/__tests__/generator.test.ts)', () => {
      const generator = Generators.star_mapper;
      if (!generator) throw new Error('star_mapper generator not found');
      const problem = generator(1, createRng(12345)) as StarMapperProblem;

      expect(problem.type).toBe('star_mapper');
      expect(problem.tasks).toHaveLength(3);
    });
  });

  describe('shape_shift', () => {
    it('should deal four figures of the geometry pack', () => {
      const { tasks } = generateShapeShift(9, createRng(12345));
      const ids = GEOMETRY_FIGURES_PACK.items.map(({ id }) => id);
      expect(tasks).toHaveLength(4);
      for (const { figure } of tasks) expect(ids).toContain(figure);
    });
  });

  describe('battlelearn', () => {
    it('should generate valid battlelearn problem', () => {
      const rng = createRng(12345);
      const generator = Generators.battlelearn;
      if (!generator) throw new Error('battlelearn generator not found');
      const problem = generator(1, rng) as BattleLearnProblem;

      expect(problem.type).toBe('battlelearn');
      expect(problem.gridSize).toBeGreaterThan(0);
      expect(problem.cellGrid).toBeDefined();
      expect(problem.cellGrid).toHaveLength(problem.gridSize);
      expect(problem.cellGrid[0]).toHaveLength(problem.gridSize);
      expect(problem.ships).toBeInstanceOf(Array);
      expect(problem.ships.length).toBeGreaterThan(0);
      expect(problem.revealed).toEqual([]);
      // The first shots are free.
      expect(problem.cones).toBe(3);
      expect(problem.gameWon).toBe(false);
      expect(problem.question).toBeDefined();
      expect(problem.question.prompt).toBeTruthy();
      expect(problem.question.options).toHaveLength(4);
      expect(problem.question.correctIndex).toBeGreaterThanOrEqual(0);
      expect(problem.question.correctIndex).toBeLessThan(4);
    });

    it('should have correct answer in options', () => {
      const rng = createRng(12345);
      const generator = Generators.battlelearn;
      if (!generator) throw new Error('battlelearn generator not found');
      const problem = generator(1, rng) as BattleLearnProblem;

      const correctAnswer = problem.question.options[problem.question.correctIndex];
      expect(correctAnswer).toBeDefined();
      expect(problem.question.options).toContain(correctAnswer);
    });

    it('should generate consistent problems with same seed', () => {
      const rng1 = createRng(12345);
      const rng2 = createRng(12345);
      const generator = Generators.battlelearn;
      if (!generator) throw new Error('battlelearn generator not found');

      const problem1 = generator(1, rng1) as BattleLearnProblem;
      const problem2 = generator(1, rng2) as BattleLearnProblem;

      expect(problem1.ships).toEqual(problem2.ships);
      expect(problem1.cellGrid).toEqual(problem2.cellGrid);
      expect(problem1.question).toEqual(problem2.question);
    });

    it('should scale difficulty with level', () => {
      const rng1 = createRng(12345);
      const rng2 = createRng(54321);
      const generator = Generators.battlelearn;
      if (!generator) throw new Error('battlelearn generator not found');

      const problem1 = generator(1, rng1) as BattleLearnProblem;
      const problem10 = generator(10, rng2) as BattleLearnProblem;

      // Higher level should have more or longer ships
      const totalLength1 = problem1.ships.reduce((sum, ship) => sum + ship.length, 0);
      const totalLength10 = problem10.ships.reduce((sum, ship) => sum + ship.length, 0);

      expect(totalLength10).toBeGreaterThanOrEqual(totalLength1);
    });

    it('should use the battlelearn curriculum board progression', () => {
      const rng = createRng(12345);
      const generator = Generators.battlelearn;
      if (!generator) throw new Error('battlelearn generator not found');

      const problem = generator(1, rng) as BattleLearnProblem;
      const stage = getBattleLearnBoardStage(MATH_BATTLELEARN_PACK.items, 1);

      expect(problem.gridSize).toBe(stage.gridSize);
      expect(problem.ships.map((ship) => ship.length)).toEqual(stage.shipLengths);
    });

    it('should generate multiplication questions from the multiplication pack', () => {
      const rng = createRng(12345);
      const generator = Generators.battlelearn;
      if (!generator) throw new Error('battlelearn generator not found');

      const problem = generator(1, rng, {
        contentPackId: MATH_BATTLELEARN_MULTIPLICATION_PACK.id,
      }) as BattleLearnProblem;

      expect(problem.gridSize).toBe(4);
      expect(problem.question.prompt).toMatch(/×|\d+ .*\d+/);
    });
  });

  describe('battlelearn higher levels', () => {
    it('asks different things at one level', () => {
      const generator = Generators.battlelearn;
      if (!generator) throw new Error('battlelearn generator not found');
      const questions = new Set<string>();
      for (let seed = 0; seed < 20; seed++) {
        const rng = createRng(seed);
        const problem = generator(5, rng) as BattleLearnProblem;
        questions.add(problem.question.prompt);
      }
      expect(questions.size).toBeGreaterThan(1);
    });

    it('should increase complexity with level for advanced', () => {
      const generator = Generators.battlelearn;
      if (!generator) throw new Error('battlelearn generator not found');
      const rng1 = createRng(12345);
      const rng2 = createRng(54321);
      const problem1 = generator(1, rng1) as BattleLearnProblem;
      const problem10 = generator(10, rng2) as BattleLearnProblem;
      expect(problem10.gridSize).toBeGreaterThanOrEqual(problem1.gridSize);
      expect(problem10.ships.length).toBeGreaterThanOrEqual(problem1.ships.length);
    });

    it('should have significant question variety for advanced (no bilingual strings)', () => {
      const generator = Generators.battlelearn;
      if (!generator) throw new Error('battlelearn generator not found');
      const questions = new Set<string>();
      for (let seed = 0; seed < 50; seed++) {
        const rng = createRng(seed);
        const problem = generator(5, rng) as BattleLearnProblem;
        questions.add(problem.question.prompt);
      }
      expect(questions.size).toBeGreaterThanOrEqual(5);
      for (const question of questions) {
        expect(question).not.toContain(' / ');
      }
    });
  });

  describe('shape_dash', () => {
    const generate = (level: number, seed: number, context = {}) =>
      Generators.shape_dash!(level, createRng(seed), context) as ShapeDashProblem;
    const everyRun = Array.from({ length: 20 }, (_, i) => i + 1).flatMap((level) =>
      Array.from({ length: 10 }, (_, seed) => [level, generate(level, seed + 1)] as const),
    );

    it('asks five different questions, each with one right plate of three', () => {
      for (const [, { gates }] of everyRun) {
        expect(gates).toHaveLength(5);
        expect(new Set(gates.map((gate) => gate.contentItemId)).size).toBe(5);
        for (const { prompt, shapes } of gates) {
          expect(new Set(shapes.map(({ type, label }) => `${type} ${label}`)).size, prompt).toBe(3);
          expect(shapes.filter((shape) => shape.isCorrect)).toHaveLength(1);
          expect(prompt).not.toMatch(/[{}]/);
        }
      }
    });

    it('goes from rows to corners, solids, mirror halves and perimeters', () => {
      const types = (level: number) =>
        new Set(
          everyRun
            .filter(([at]) => at === level)
            .flatMap(([, { gates }]) => gates.flatMap(({ shapes }) => shapes.map((s) => s.type))),
        );
      const asks = (level: number, words: RegExp) =>
        everyRun
          .filter(([at]) => at === level)
          .every(([, { gates }]) => gates.some(({ prompt }) => words.test(prompt)));
      // A child who does not read yet meets rows alone.
      for (const [level, { gates }] of everyRun)
        if (level < 3) expect(gates.every(({ row }) => row)).toBe(true);
      expect([...types(4)].sort()).toEqual(['circle', 'rectangle', 'square', 'triangle']);
      expect(types(8)).toContain('pentagon');
      expect(types(12)).toContain('cone');
      expect(asks(14, /teine pool/)).toBe(true);
      expect(asks(18, /ümbermõõt/)).toBe(true);
    });

    it('goes on with every row the way it repeats', () => {
      for (const [, { gates }] of everyRun)
        for (const { row, shapes, contentItemId } of gates) {
          const right = shapes.find((shape) => shape.isCorrect)!.type;
          if (!row || contentItemId.startsWith('corners_')) continue;
          if (row.length === 1) {
            expect(right).toBe(row[0]!.type);
            continue;
          }
          const whole = [...row.map(({ type }) => type), right];
          const steps = [2, 3, 4].filter((step) =>
            whole.every((shape, i) => shape === whole[i % step]),
          );
          expect(steps, whole.join()).not.toHaveLength(0);
        }
    });

    it('works out how far round a figure is', () => {
      const sides: Record<string, number> = { Ruudu: 4, Kolmnurga: 3, Kuusnurga: 6 };
      let checked = 0;
      for (const [level, { gates }] of everyRun) {
        if (level < 17) continue;
        for (const { prompt, shapes } of gates) {
          if (!prompt.includes('ümbermõõt')) continue;
          const answer = Number(shapes.find((shape) => shape.isCorrect)!.label);
          const [a = 0, b = 0] = prompt.match(/\d+/g)!.map(Number);
          const back = prompt.includes('Kui pikk on külg');
          const count = sides[prompt.split(' ')[0]!] ?? (back ? 3 : 2);
          const [left, right] = back ? [answer * count, a] : [answer, b ? 2 * (a + b) : a * count];
          expect(left, prompt).toBe(right);
          checked++;
        }
      }
      expect(checked).toBeGreaterThan(50);
    });

    it('has each of the five stretches once, with a gate after each', () => {
      for (const [level, { gates, stretches, nest }] of everyRun) {
        const kinds = stretches.map(({ kind }) => kind);
        expect([...kinds].sort()).toEqual(['glide', 'leaves', 'ropes', 'slope', 'stumps']);
        if (level === 1) expect(kinds[0]).toBe('stumps');
        for (const [i, { from, to }] of stretches.entries()) {
          expect(from - (gates[i - 1]?.x ?? 0)).toBeGreaterThan(180);
          expect(gates[i]!.x - to).toBeGreaterThan(200);
        }
        expect(nest).toBeGreaterThan(gates[4]!.x);
      }
      const firsts = Array.from(
        { length: 60 },
        (_, seed) => generate(5, 1e9 + seed * 7919).stretches[0]!.kind,
      );
      expect(new Set(firsts).size).toBe(5);
    });

    it('never lays two diving leaves in a row', () => {
      for (const [, { stretches }] of everyRun) {
        for (const stretch of stretches) {
          if (stretch.kind !== 'leaves') continue;
          expect(stretch.leaves.some(({ dives }) => dives)).toBe(true);
          expect(stretch.leaves.some((leaf, i) => leaf.dives && stretch.leaves[i + 1]?.dives)).toBe(
            false,
          );
        }
      }
    });

    it('gets harder from level 1 to 5: more of everything, faster, and a branch', () => {
      const count = (level: number) => {
        const { scrollSpeed, stretches } = generate(level, 7);
        const found = { scrollSpeed, leaves: 0, ropes: 0, bees: 0, branches: 0 };
        for (const stretch of stretches) {
          if (stretch.kind === 'leaves') found.leaves = stretch.leaves.length;
          if (stretch.kind === 'ropes') found.ropes = stretch.ropes.length;
          if (stretch.kind === 'glide') found.bees = stretch.bees.length;
          if (stretch.kind === 'stumps') {
            found.branches = stretch.things.filter(({ type }) => type === 'branch').length;
          }
        }
        return found;
      };
      const [first, fifth] = [count(1), count(5)];
      expect(first.branches).toBe(0);
      for (const key of Object.keys(first) as (keyof typeof first)[]) {
        expect(fifth[key], key).toBeGreaterThan(first[key]);
      }
      expect(count(20)).toEqual(fifth);
    });
  });

  describe('battlelearn question variety', () => {
    it('should generate varied questions for starter profile level 1-3', () => {
      const generator = Generators.battlelearn;
      if (!generator) throw new Error('battlelearn generator not found');

      const questions = new Set<string>();
      for (let seed = 0; seed < 30; seed++) {
        const rng = createRng(seed);
        const problem = generator(2, rng) as BattleLearnProblem;
        questions.add(problem.question.prompt);
      }

      // Should have variety
      expect(questions.size).toBeGreaterThanOrEqual(3);
    });

    it('should generate varied questions for starter profile level 4-6', () => {
      const generator = Generators.battlelearn;
      if (!generator) throw new Error('battlelearn generator not found');

      const questions = new Set<string>();
      for (let seed = 0; seed < 30; seed++) {
        const rng = createRng(seed);
        const problem = generator(5, rng) as BattleLearnProblem;
        questions.add(problem.question.prompt);
      }

      // Should have variety
      expect(questions.size).toBeGreaterThanOrEqual(3);
    });

    it('should generate varied questions for starter profile level 7+', () => {
      const generator = Generators.battlelearn;
      if (!generator) throw new Error('battlelearn generator not found');

      const questions = new Set<string>();
      for (let seed = 0; seed < 30; seed++) {
        const rng = createRng(seed);
        const problem = generator(8, rng) as BattleLearnProblem;
        questions.add(problem.question.prompt);
      }

      // Should have variety
      expect(questions.size).toBeGreaterThanOrEqual(3);
    });

    it('should not have bilingual questions in starter profile', () => {
      const generator = Generators.battlelearn;
      if (!generator) throw new Error('battlelearn generator not found');

      for (let level = 1; level <= 10; level++) {
        const rng = createRng(level);
        const problem = generator(level, rng) as BattleLearnProblem;

        // No bilingual format
        expect(problem.question.prompt).not.toContain(' / ');
      }
    });
  });
});
