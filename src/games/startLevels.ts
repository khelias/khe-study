/**
 * Where a child of a school stage begins in each game, so that the first round makes it think (ADR
 * 0005 point 3). The school games share one ladder: levels 1 to 4 are for the kindergarten, 5 to 8 for
 * grade 1, 9 to 12 for grade 2, and from 13 on for grade 3 and past it. One whose stage is not known
 * begins at level 1. Every lower level stays open in the level selector.
 */
import { STAGE, type SchoolStage } from '../learner/schoolStage';
import { getMechanicIdForGame } from './data';

/** By stage: kindergarten, kindergarten and reads, grades 1, 2 and 3. */
type Starts = readonly [number, number, number, number, number];
const SCHOOL: Starts = [1, 3, 5, 9, 13];

/** The games no school subject orders, whose levels bring tricks of their own. */
const OWN: Readonly<Record<string, Starts>> = {
  forest_choir: [1, 2, 3, 5, 7],
  lallipall: [1, 1, 2, 3, 4],
  own_forest: [1, 3, 5, 7, 9],
  pattern: [1, 2, 3, 5, 7],
  picture_pairs: [1, 3, 4, 6, 9],
  robo_path: [1, 2, 3, 5, 7],
  shape_shift: [1, 2, 3, 5, 7],
  star_mapper: [1, 1, 3, 3, 6],
  word_cascade: [1, 2, 4, 6, 8],
};

/** The path brings a game from this stage on, by when the curriculum teaches what it asks. */
export const SUITS_FROM: Readonly<Record<string, SchoolStage>> = {
  unit_conversion: STAGE.grade1,
  addition_fact_drill_within_20: STAGE.grade1,
  subtraction_fact_drill_within_20: STAGE.grade1,
  addition_big_snake: STAGE.grade2,
  subtraction_big_snake: STAGE.grade2,
  addition_fact_drill_within_100: STAGE.grade2,
  subtraction_fact_drill_within_100: STAGE.grade2,
  multiplication_snake: STAGE.grade2,
  multiplication_fact_drill_1_5: STAGE.grade2,
  battlelearn_multiplication_1_5: STAGE.grade2,
  division_fact_drill_1_5: STAGE.grade2,
  word_cascade_long: STAGE.grade2,
  multiplication_big_snake: STAGE.grade3,
  multiplication_fact_drill_1_10: STAGE.grade3,
  battlelearn_multiplication: STAGE.grade3,
  division_fact_drill_1_10: STAGE.grade3,
};

/** From this stage on a game has nothing new for the child, so the path leaves it out. */
export const OUTGROWN: Readonly<Record<string, SchoolStage>> = {
  addition_snake: STAGE.grade3,
  subtraction_snake: STAGE.grade3,
  addition_fact_drill_within_20: STAGE.grade3,
  subtraction_fact_drill_within_20: STAGE.grade3,
};

export const startLevel = (gameType: string, stage: SchoolStage | undefined): number =>
  stage === undefined ? 1 : (OWN[getMechanicIdForGame(gameType)] ?? SCHOOL)[stage];
