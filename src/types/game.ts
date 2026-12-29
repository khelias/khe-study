/**
 * Core game type definitions
 */

import type { PaintedBlock } from '../curriculum/packs/geometry/figures';
import type { FLAT, HALVES, SOLID } from '../curriculum/packs/math/geometry_shapes';
import type { Grid } from '../engine/blocks';
import type { BridgeTask } from '../engine/bridge';
import type { ChoirTask } from '../engine/forestChoir';
import type { FillTrain, SongTask } from '../engine/songTrain';
import type { FactOperator } from '../engine/factDrill';
import type { DayClock } from '../engine/dayClock';
import type { HideAndSeek, MeadowAnimal } from '../engine/hideAndSeek';
import type { BallState } from '../engine/lallipall';
import type { HiddenBoard, MagpieSkill } from '../engine/magpieMemory';
import type { NutPair } from '../engine/magpieRace';
import type { Rested } from '../engine/rested';
import type { FactStats } from '../learner/types';
import type { SchoolStage } from '../learner/schoolStage';

// Category definition
export interface Category {
  id: string;
  name: string;
}

// Game difficulty levels
export type Difficulty = 'easy' | 'medium' | 'hard';

// Direction helpers (grid-based games)
export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

// Position constants for sentence logic game (English keys, translated to Estonian in UI)
export const POSITION = {
  NEXT_TO: 'NEXT_TO', // KÕRVAL
  ON: 'ON', // PEAL
  UNDER: 'UNDER', // ALL
  IN_FRONT: 'IN_FRONT', // EES
  BEHIND: 'BEHIND', // TAGA
  INSIDE: 'INSIDE', // SEES
} as const;

export type PositionType = (typeof POSITION)[keyof typeof POSITION];

// Game configuration
/** Paid hint: must be game-specific and give a real advantage in that game (e.g. eliminate wrong option, show outline). */
export interface PaidHint {
  id: string;
  cost: number; // stars required
  labelKey: string; // translation key for label (e.g., 'games.shape_shift.hintOutlineCost')
}

/**
 * Session mode controls how `useAnswerHandler` treats successive answers.
 *
 * - `'single'` (default): each answer ends the question; the handler generates
 *   the next problem. Used by all classic mechanics where the registry owns
 *   problem rotation.
 * - `'continuous'`: the view owns a single play-session (e.g. timed sprint).
 *   The handler still records score/streak/high-score per answer but skips
 *   auto-generating the next problem. The view reports the end of its clock
 *   through `onTimeUp`.
 */
export type SessionMode = 'single' | 'continuous';

export interface GameConfig {
  id: string;
  title: string;
  desc: string;
  difficulty: Difficulty;
  category: string;
  /** Its own lamp, free, stands where the one of the tips would. */
  ownLamp?: boolean;
  paidHints?: PaidHint[]; // Optional star-based hints
  /**
   * Optional mechanic id this binding belongs to. Bindings sharing a mechanic
   * are collapsed into one menu card; tapping it opens a content-pack picker
   * listing the underlying bindings. Mechanics are declared in `MECHANICS`
   * (data.ts). Singleton bindings (no shared mechanic) leave this unset.
   */
  mechanic?: string;
  /** The card (`MECHANICS`) a game of its own mechanic shares in the picker; levels and records stay apart. */
  card?: string;
  /** The one kind of sum it asks and how far its numbers go, which its card in the pack picker shows. */
  drills?: { sign: FactOperator; to: number };
  /** The game asks the child to read words or sentences, so the path leaves it out under 7. */
  needsReading?: boolean;
  /** It is played by working out sums, of which the path has at most one in three. */
  sums?: boolean;
  /** How many of its items a learner's memory holds (`src/learner/seen.ts`), for a game with a large pool. */
  remembers?: number;
  /**
   * Session model for `useAnswerHandler`. Defaults to `'single'`. See
   * `SessionMode` doc for the contract.
   */
  sessionMode?: SessionMode;
  /**
   * The round crosses water (`useCrossing`): the view stays mounted
   * from task to task, and a reached round docks before its end screen.
   */
  crossing?: boolean;
  /** How long a reached round is seen before its end screen, for a game with more to show. */
  arrivalMs?: number;
  /** The same for a lost round, for a game that shows what would have been right. */
  lostMs?: number;
  /** Where a tip opens: `'top'` for a game with its controls at the bottom edge. Defaults to `'bottom'`. */
  tipSlot?: 'top' | 'bottom';
  /**
   * The first time, the game shows its first move (`FirstMove`, or its own way) and opens no sheet of
   * how to play.
   */
  showsFirstMove?: boolean;
  /** The play area goes to the screen's top edge and the game bar floats over it (ADR-0007). */
  barOver?: boolean;
  /** It is drawn in live 3D and cannot be played without WebGL, so there the path leaves it out. */
  needsWebgl?: boolean;
}

/** Session objective shown in the middle of the in-game header. */
export interface GameHeaderObjective {
  label: string;
  value: string;
  percent: number;
  ariaLabel?: string;
}

/**
 * Mechanic-level display config. A mechanic is the "how you play" — one
 * engine + view component — that may be bound to many skills/content packs.
 * The menu groups GameConfig entries sharing `mechanic` into one card whose
 * appearance is taken from this map. Click → pack-picker modal listing the
 * bindings inside.
 */
export interface MechanicConfig {
  id: string;
  /** Default English label; runtime resolves t.mechanics.<id>.title first. */
  title: string;
  /** Default English desc; runtime resolves t.mechanics.<id>.desc first. */
  desc: string;
  category: string;
  /** The game whose drawn thing the card shows, if none is drawn for the card itself. */
  thing?: string;
}

// Word object for word-based games
export interface WordObject {
  w: string;
  e: string;
}

// Letter object for word builder
export interface LetterObject {
  char: string;
  id: string;
}

// Base problem interface
export interface BaseProblem {
  type: string;
  uid: string;
}

// Balance scale problem
export interface BalanceScaleProblem extends BaseProblem {
  type: 'balance_scale';
  display: {
    /** The known weights on each pan. */
    left: number[];
    right: number[];
    /** The pan holding the unknown weights, and how many there are, each `answer`. */
    hidden: { side: 'left' | 'right'; count: 1 | 2 | 3 };
    /** What the first weight of the full pan is marked with in place of its number, as 3 × 4. */
    mark?: string;
  };
  /** What one unknown weighs. */
  answer: number;
  /** The weights on the pier, from which the child builds the unknown. */
  weights: number[];
}

// Word builder problem
export interface WordBuilderProblem extends BaseProblem {
  type: 'word_builder';
  target: string;
  emoji: string;
  /** What stands on the log, a block each; without it, a letter each. */
  parts?: string[];
  shuffled: LetterObject[];
  /** The places filled from the start. */
  preFilledPositions?: number[];
}

// Oma mets: the round is dealt from the learner's forest and the clock as it goes on
export interface OwnForestProblem extends BaseProblem {
  type: 'own_forest';
  level: number;
  /** For the round's own dealing. */
  seed: number;
}

// Öine metsakoor: a round of a night and its dawn
export interface ForestChoirProblem extends BaseProblem {
  type: 'forest_choir';
  tasks: ChoirTask[];
}

// Lallipall: a round of three tracks, by their ids in src/games/lallipall/tracks.ts
export interface LallipallProblem extends BaseProblem {
  type: 'lallipall';
  tracks: string[];
}

// Laulurong: a round of trains whose singers follow a pattern
export interface PatternProblem extends BaseProblem {
  type: 'pattern';
  tasks: SongTask[];
  /** For the draft (`?proov`), in place of the last trains to fill. */
  families?: FillTrain[];
}

// Peitus: a round of finding who the sentence names, then of hiding from the fox
export interface SentenceLogicProblem extends BaseProblem, HideAndSeek {
  type: 'sentence_logic';
  /** Who hides in each of the heaps the child looks in. */
  animals: MeadowAnimal[];
  /** How a place is told: a new player sees it, and a reader comes to read it. */
  tells: 'picture' | 'both' | 'words';
}

// Pairs under heaps of leaves, against a magpie
export interface HiddenPairsProblem extends BaseProblem {
  /** A round is won on one board; each lost one costs a life. */
  boards: HiddenBoard[];
  skill: MagpieSkill;
  /** For what the magpie remembers and where it goes. */
  seed: number;
}

/** A sum and its answer. */
export interface MemoryMathProblem extends HiddenPairsProblem {
  type: 'memory_math';
}

/** A picture and its word, or two of one picture. */
export interface PicturePairsProblem extends HiddenPairsProblem {
  type: 'picture_pairs';
}

// Robo path problem
export interface Cell {
  x: number;
  y: number;
}
/** To the right, down, left, up. */
export type RoboWay = 0 | 1 | 2 | 3;
/** What one card tells the robot: so many steps one way or straight on, or a turn to its right (1) or left. */
export type RoboCard =
  | { kind: 'go'; way: RoboWay; steps: number }
  | { kind: 'ahead'; steps: number }
  | { kind: 'turn'; by: 1 | -1 };
export interface RoboTask {
  /** Lay the cards, put right the ones laid wrong, or say where they lead. */
  kind: 'go' | 'mend' | 'where';
  width: number;
  height: number;
  start: Cell;
  facing: RoboWay;
  /** The charger; none where the child is to say where the robot stops. */
  goal: Cell | null;
  stones: Cell[];
  ice: Cell[];
  nuts: Cell[];
  key: Cell | null;
  gate: Cell | null;
  /** The robot turns and goes ahead, instead of going any of the four ways. */
  turns: boolean;
  /** A card can count more than one step. */
  numbers: boolean;
  /** How many times over the cards are run. */
  laps: number;
  /** Cards laid from the start, how many of them are wrong, and how many there is room for. */
  cards: RoboCard[];
  faults: number;
  slots: number;
  answer: RoboCard[];
}
export interface RoboPathProblem extends BaseProblem {
  type: 'robo_path';
  /** All the tasks of a round. */
  tasks: RoboTask[];
}

// Math snake — arithmetic DSL shared between engine and curriculum/packs/math
export type EquationOp =
  | 'add_result'
  | 'add_missing'
  | 'sub_result'
  | 'sub_missing_minuend'
  | 'sub_missing_subtrahend'
  | 'mul_result'
  | 'mul_missing'
  | 'div_result'
  | 'div_missing';

export interface ArithmeticSpec {
  op: EquationOp;
  /** Minimum engine level at which this spec becomes available. Defaults to 1. */
  unlockLevel?: number;
  /** The largest table of a × or ÷ spec; 5 when left out. */
  upTo?: 5 | 10;
  /** The largest number of a + or − spec; 20 when left out. */
  within?: 20 | 100;
}

/** One thing Numbrimadu asks; `values` are the numbers on the apples, in no order. */
export type SnakeTask = { values: number[] } & (
  | {
      kind: 'answer';
      /** With a `?` where the answer goes, unless it goes at the end. */
      equation: string;
      answer: number;
      /** The fact this task practices, in the key the weak-fact pick reads. */
      fact: string;
    }
  /** Some of the numbers that make the target together, eaten as they are written: the larger first for a difference. */
  | { kind: 'pick'; op: '+' | '−' | '×'; count: number; target: number }
  /** Numbers to eat in this order: by `step`, or just by size. */
  | { kind: 'row'; order: number[]; step: number | null }
);

export interface MathSnakeProblem extends BaseProblem {
  type: 'math_snake';
  level: number;
  seed: number;
  tasks: SnakeTask[];
  /** Another task is dealt as each is done (`engine/climb.ts`). */
  endless?: boolean;
}

// Time match problem
export interface TimeMatchProblem extends BaseProblem, DayClock {
  type: 'time_match';
  /** A small clock shows where the hands go. */
  showsGoal: boolean;
}

// Syllable builder problem
export interface SyllableBuilderProblem extends BaseProblem {
  type: 'syllable_builder';
  target: string;
  emoji: string;
  syllables: string[];
  shuffled: Array<{ text: string; id: string }>;
}

// Letter match problem
export interface LetterMatchProblem extends BaseProblem {
  type: 'letter_match';
  /** The capital whose small letter is looked for. Without one the log holds a stretch of the alphabet. */
  display?: string;
  /** What the log should read, and its places that are filled from the start. */
  parts: string[];
  given: number[];
  /** The loose letters: every missing one and wrong ones. */
  options: string[];
}

// Sild: the round's gaps, herds and troughs
export interface UnitConversionProblem extends BaseProblem {
  type: 'unit_conversion';
  tasks: BridgeTask[];
}

// Kiirem kui harakas: the round's pairs of heaps, with spare ones for those the child does not get
export interface CompareSizesProblem extends BaseProblem {
  type: 'compare_sizes';
  pairs: NutPair[];
  /** The child can also say that two heaps are equal. */
  canBeEqual: boolean;
}

// Word cascade problem (arcade word builder)
export interface FallingWord {
  word: string;
  emoji: string;
  /** The places whose letters stand there from the start, in a long word. */
  given: number[];
  /** In the endless game every word has its own; else the problem's. */
  level?: number;
}
export interface WordCascadeProblem extends BaseProblem {
  type: 'word_cascade';
  level: number;
  seed: number;
  /** All the words of a round. */
  words: FallingWord[];
  /** The letters of the language, for the leaves that are not needed. */
  letters: string;
  /** Another word is dealt as each is done (`engine/climb.ts`). */
  endless?: boolean;
}

// Star Mapper (Tähistaevas) types
/** A real star: Hipparcos number, right ascension and declination in degrees, magnitude. */
export interface SkyStar {
  hip: number;
  ra: number;
  dec: number;
  mag: number;
}

/** One line of a constellation figure, as two Hipparcos numbers. */
export type FigureLine = readonly [number, number];

export interface Constellation {
  /** Stable content id, also the key under `starMapper.constellations` in the locales. */
  id: string;
  /** IAU abbreviation (`UMa`). */
  iau: string;
  difficulty: 'easy' | 'medium' | 'hard';
  /** The game's figure: a simple asterism for the easy tier, else the IAU lines. */
  lines: readonly FigureLine[];
  /** Mean direction of the figure's stars. */
  centre: { ra: number; dec: number };
  /** Month (1-12) and local hour it stands highest in a dark evening sky from Estonia. */
  bestEvening: { month: number; hour: number };
  /** Where the folk names and story in the locales come from. */
  folkSource?: { title: string; url: string };
}

/** One of a Tähistaevas round's tasks. */
export interface StarTask {
  constellation: Constellation;
  /** Carry the figure home to its stars, or find where in the sky it is. */
  kind: 'carry' | 'find';
  /** How far to the side of its stars the sky starts, in degrees; below 0 to the left. */
  turn: number;
}

export interface StarMapperProblem extends BaseProblem {
  type: 'star_mapper';
  /** The round's three. */
  tasks: StarTask[];
  /** The evening's moment, UTC milliseconds. */
  sceneUtc: number;
  /** A carried figure's stars are lit from the start and sparks lead to them, or they light up as it nears. */
  lit: 'always' | 'near';
  /** How little a finding task shows to begin with (`rungs.ts`). */
  rung: number;
  /** What else stands in the sky to be found, by constellation. */
  others: Constellation[];
  /** Constellations this learner has found before, for Minu taevas. */
  foundIds: string[];
}

// Klotsipildid: figures of blocks, four a round
export interface BlockTask {
  /** Blocks into a shadow, the other half of a figure, or a figure after a model. */
  kind: 'fill' | 'mirror' | 'copy';
  figure: string;
  /** How the model shows it, against the one to be built. */
  look: 'same' | 'mirror' | 'side';
  grid: Grid;
  target: PaintedBlock[];
  /** Blocks that lie there from the start. */
  given: PaintedBlock[];
  tray: Pick<PaintedBlock, 'shape' | 'turn' | 'paint'>[];
  /** The shadow shows where one block ends and the next begins. */
  lines: boolean;
  /** Blocks may need to be turned. */
  turned: boolean;
  /** How many of them belong nowhere. */
  extra: number;
}

export interface ShapeShiftProblem extends BaseProblem {
  type: 'shape_shift';
  tasks: BlockTask[];
}

// BattleLearn problem (Battleship-inspired educational game)
export type BattleLearnCellType = 'empty' | 'ship' | 'star' | 'heart';

export interface Ship {
  id: string;
  length: number;
  positions: Array<[number, number]>; // Grid coordinates occupied by ship
  hits: number; // Number of hits on this ship
}

export interface BattleLearnQuestion {
  prompt: string; // Question text
  options: string[]; // Multiple choice options
  correctIndex: number; // Index of correct answer
  /** Ships to draw over the prompt, for a question that asks how many there are. */
  shipsToCount?: number;
  /** The word problem it is, whatever its numbers. */
  story?: string;
}

export interface BattleLearnProblem extends BaseProblem {
  type: 'battlelearn';
  gridSize: number; // Grid dimensions (e.g., 5 for 5x5)
  cellGrid: BattleLearnCellType[][];
  ships: Ship[]; // Ship placements (hidden from UI initially)
  revealed: Array<[number, number]>; // Cells that have been shot
  /** Cones left to shoot; at none the question waits for an answer. */
  cones: number;
  question: BattleLearnQuestion; // Current educational question
  gameWon: boolean; // All ships sunk
}

// Shape Dash: a run of five stretches with a move of their own, and a gate with a question about shapes after each
/** What lies on the boards: jumped over, run under for the branch, or bounced off for the mushroom. */
export type ShapeDashThingType = 'stump' | 'tallStump' | 'gap' | 'boulder' | 'branch' | 'mushroom';

/** Distances of the run are in its own units, along the walk from where the run starts. */
interface ShapeDashSpan {
  from: number;
  to: number;
}

export interface ShapeDashStumps extends ShapeDashSpan {
  kind: 'stumps';
  /** By their middles; a boulder rolls towards the squirrel from there. */
  things: { x: number; type: ShapeDashThingType }[];
}

export interface ShapeDashLeaves extends ShapeDashSpan {
  kind: 'leaves';
  /** One that dives goes under water and up again; `turn` is where in that it starts, in seconds. */
  leaves: { x: number; dives: boolean; turn: number }[];
  /** How fast they dive, in radians per second. */
  pace: number;
}

export interface ShapeDashRopes extends ShapeDashSpan {
  kind: 'ropes';
  ropes: { x: number; turn: number }[];
}

export interface ShapeDashSlope extends ShapeDashSpan {
  kind: 'slope';
  waves: 6 | 8;
}

export interface ShapeDashGlide extends ShapeDashSpan {
  kind: 'glide';
  bees: { x: number; y: number; turn: number }[];
}

export type ShapeDashStretch =
  ShapeDashStumps | ShapeDashLeaves | ShapeDashRopes | ShapeDashSlope | ShapeDashGlide;

/** A hazelnut to pick up on the way. */
export interface ShapeDashNut {
  id: string;
  x: number;
  /** Over the boards. */
  y: number;
}

export type ShapeDashShape =
  | (typeof FLAT)[number]
  | (typeof SOLID)[number]
  /** The right half of a figure; a gate's row shows the left one. */
  | (typeof HALVES)[number];

export interface ShapeDashNamedShape {
  /** `number` is a bare plate with its label written on it. */
  type: ShapeDashShape | 'number';
  label: string;
}

/** A gate the run stops at until the right one of its three shapes is picked. */
export interface ShapeDashGate {
  x: number;
  contentItemId: string;
  prompt: string;
  /** The row a "what comes next" question shows, or the half that waits for its other one. */
  row?: ShapeDashNamedShape[];
  shapes: (ShapeDashNamedShape & { isCorrect: boolean })[];
}

export interface ShapeDashProblem extends BaseProblem {
  type: 'shape_dash';
  /** Units per second. */
  scrollSpeed: number;
  stretches: ShapeDashStretch[];
  nuts: ShapeDashNut[];
  /** One after each stretch. */
  gates: ShapeDashGate[];
  /** Where the squirrel stops before its tree. */
  nest: number;
}

/**
 * Fact drill problem (timed-sprint mechanic).
 *
 * One equation rendered as `${a} ${opSymbol} ${b}` whose product/sum/diff is
 * `answer`. The view owns the session (timer, streak, next-fact selection);
 * the registry only seeds the first problem via the generator. Kept neutral
 * with respect to operation so the same mechanic can later host addition
 * and subtraction fact bindings without engine or view changes.
 */
export interface FactDrillProblem extends BaseProblem {
  type: 'fact_drill';
  factorA: number;
  factorB: number;
  opSymbol: string;
  equation: string;
  answer: number;
  factorRange: [number, number];
}

// Answer metadata for game-specific actions
// Union type for all problems
export type Problem =
  | BalanceScaleProblem
  | WordBuilderProblem
  | WordCascadeProblem
  | PatternProblem
  | SentenceLogicProblem
  | OwnForestProblem
  | ForestChoirProblem
  | LallipallProblem
  | MemoryMathProblem
  | PicturePairsProblem
  | RoboPathProblem
  | MathSnakeProblem
  | TimeMatchProblem
  | SyllableBuilderProblem
  | LetterMatchProblem
  | UnitConversionProblem
  | CompareSizesProblem
  | StarMapperProblem
  | ShapeShiftProblem
  | BattleLearnProblem
  | ShapeDashProblem
  | FactDrillProblem;

// RNG function type
export type RngFunction = () => number;

// Generator function type
export interface GeneratorContext {
  /** What the learner has met in this game, by the items of its `itemsOf`; without it nothing was. */
  rested?: Rested;
  contentPackId?: string;
  /**
   * Per-learner mechanic variant ("emoji_only", "emoji_word", …).
   * Resolved by `useGameEngine` from `mechanicPreference[mechanicId].variant`
   * with a fallback by `stage` for first-time learners. Generators
   * decide what to do with it (currently only `picture_pairs` consumes it).
   */
  variant?: string;
  /**
   * Where the learner goes to school. Read by `picture_pairs` when `variant` is unset, by
   * `sentence_logic` and by `battlelearn`.
   */
  stage?: SchoolStage;
  /** What the learner has won in Lallipall. Read by `lallipall` alone. */
  ball?: BallState;
  /**
   * Per-skill state for closed-set generators. The `factsKnown`
   * map enables spaced-repetition selection (weakest fact 70% of the time,
   * mastered facts 30% for retention). Open-set skills leave it undefined
   * and generators fall back to uniform random pool selection.
   */
  skillChallenge?: {
    factsKnown?: Readonly<Record<string, FactStats>>;
  };
}

export type GeneratorFunction = (
  level: number,
  rng?: RngFunction,
  context?: GeneratorContext,
) => Problem;
