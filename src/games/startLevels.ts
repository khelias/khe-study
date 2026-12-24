/**
 * Where a child of an age begins in each game, so that the first round makes it think: from 7, 8 and 9
 * years on, by what the levels ask (ADR 0005 point 3). A younger one, or one whose age is not known,
 * begins at level 1. Every lower level stays open in the level selector.
 */
import { getMechanicIdForGame } from './data';

const STARTS: Readonly<Record<string, readonly [seven: number, eight: number, nine: number]>> = {
  balance_scale: [5, 7, 9],
  time_match: [4, 6, 9],
  compare_sizes: [6, 9, 12],
  unit_conversion: [3, 5, 9],
  pattern: [3, 5, 7],
  memory_math: [4, 6, 9],
  picture_pairs: [4, 6, 9],
  syllable_builder: [3, 4, 6],
  letter_match: [3, 3, 3],
  sentence_logic: [4, 6, 8],
  star_mapper: [1, 2, 3],
  robo_path: [3, 5, 7],
  word_builder: [4, 6, 8],
  word_cascade: [4, 5, 7],
  shape_shift: [3, 5, 7],
  shape_dash: [3, 4, 6],
  math_snake: [3, 5, 7],
  battlelearn: [2, 3, 5],
};

/** Today's path brings a game from this age on, by when the national curriculum teaches what it asks. */
export const SUITS_FROM: Readonly<Record<string, number>> = {
  addition_big_snake: 8,
  subtraction_big_snake: 8,
  addition_fact_drill_within_100: 8,
  subtraction_fact_drill_within_100: 8,
  multiplication_snake: 8,
  multiplication_fact_drill_1_5: 8,
  battlelearn_multiplication_1_5: 8,
  division_fact_drill_1_5: 8,
  multiplication_big_snake: 9,
  multiplication_fact_drill_1_10: 9,
  battlelearn_multiplication: 9,
  division_fact_drill_1_10: 9,
  word_cascade_long: 8,
};

/** From this age on a game has nothing new for the child, so today's path leaves it out. */
export const OUTGROWN: Readonly<Record<string, number>> = {
  letter_match: 8,
  syllable_builder: 9,
  addition_snake: 9,
  subtraction_snake: 9,
  addition_fact_drill_within_20: 9,
  subtraction_fact_drill_within_20: 9,
};

export function startLevel(gameType: string, age: number | undefined): number {
  const starts = STARTS[getMechanicIdForGame(gameType)];
  if (!starts || age === undefined || age < 7) return 1;
  return starts[Math.min(age, 9) - 7] ?? 1;
}
