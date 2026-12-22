/**
 * Core game type definitions
 */

import type { FactStats } from '../learner/types';

// Category definition
export interface Category {
  id: string;
  name: string;
  emoji: string;
  description: string;
  color: string;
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
  icon: string; // emoji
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
  icon: string;
  emoji?: string; // Game emoji used in menu/favourites (e.g. 🧠, 🐍)
  desc: string;
  difficulty: Difficulty;
  category: string;
  paidHints?: PaidHint[]; // Optional star-based hints
  /**
   * Optional mechanic id this binding belongs to. Bindings sharing a mechanic
   * are collapsed into one menu card; tapping it opens a content-pack picker
   * listing the underlying bindings. Mechanics are declared in `MECHANICS`
   * (data.ts). Singleton bindings (no shared mechanic) leave this unset.
   */
  mechanic?: string;
  /** The game asks the child to read words or sentences, so today's path leaves it out under 7. */
  needsReading?: boolean;
  /**
   * Session model for `useAnswerHandler`. Defaults to `'single'`. See
   * `SessionMode` doc for the contract.
   */
  sessionMode?: SessionMode;
  /**
   * Session duration in seconds for timed game modes. Read by views that
   * implement a session timer (e.g. fact_drill). Ignored otherwise.
   */
  timerDuration?: number;
  /**
   * `false` keeps the tips in the "How to play" modal only: no tip toast and
   * no replay button. The toast does not auto-dismiss and can cover the
   * answer area of a timed sprint. Defaults to `true`.
   */
  tipToast?: boolean;
  /**
   * Where the tip replay button sits: `'fixed'` floats it over the screen,
   * `'inline'` puts it below the game view. Defaults to `'fixed'`.
   */
  tipPlacement?: 'fixed' | 'inline';
  /**
   * `'immersive'` gives the play area the whole height under the header, edge
   * to edge, without the light stage; the game paints its own look
   * (ADR-0007). Defaults to `'boxed'`, the light stage of ADR-0004. `'raft'` is
   * that stage with the view on the raft (board 2A): its buoys are the round's
   * goal, so the game bar shows the game's name instead.
   */
  stage?: 'boxed' | 'immersive' | 'raft';
  /**
   * The round crosses water (`useCrossing`), on the raft or in the lit world: the view stays mounted
   * from task to task, and a reached round docks before its end screen.
   */
  crossing?: boolean;
  /** Where a tip opens: `'top'` for a game with its controls at the bottom edge. Defaults to `'bottom'`. */
  tipSlot?: 'top' | 'bottom';
  /** An immersive stage on the light values in either theme, for a paper look (Numbrimadu). */
  lightStage?: boolean;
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
  icon: string;
  emoji?: string;
  category: string;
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

// Scene subject for sentence logic games
export interface SceneSubject {
  n: string;
  e: string;
}

// Scene anchor for sentence logic games
export interface SceneAnchor {
  n: string;
  adess: string;
  iness: string;
  genitive: string; // Genitive case for postpositions (all, peal, kõrval, ees, taga)
  e: string;
}

// Scene definition
export interface Scene {
  bg: string;
  name: string;
  subjects: SceneSubject[];
  anchors: SceneAnchor[];
  positions: string[];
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
    hidden: { side: 'left' | 'right'; count: 1 | 2 };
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
  shuffled: LetterObject[];
  preFilledPositions?: number[]; // Indices of pre-filled positions for longer words
}

// Pattern problem
export type PatternRuleId =
  'repeat_ab' | 'repeat_abc' | 'repeat_abcd' | 'repeat_aab' | 'repeat_aabb' | 'repeat_aabc';

export interface PatternProblem extends BaseProblem {
  type: 'pattern';
  sequence: string[];
  answer: string;
  options: string[];
  patternRule: PatternRuleId;
  patternCycle: string[];
}

// Sentence logic problem
export interface SentenceLogicProblem extends BaseProblem {
  type: 'sentence_logic';
  scene: string;
  sceneName?: string;
  subject: SceneSubject;
  anchor: SceneAnchor;
  position: string;
  caseType: 'adess' | 'iness';
  sentence: string;
  display?: string;
  options: Array<string | { text: string; pos?: string; answer?: boolean }>;
  answer: string;
}

// Memory math problem
export interface MemoryMathProblem extends BaseProblem {
  type: 'memory_math';
  cards: Array<{
    id: string;
    content: string;
    matched?: boolean;
    flipped?: boolean;
    solved?: boolean;
    matchId?: string;
    type?: string;
  }>;
  pairs: Array<{ eq: string; ans: number }>;
}

// Picture Pairs problem (emoji–word matching memory game)
export interface PicturePairsCard {
  id: string;
  content: string;
  matchId: string;
  cardType: 'emoji' | 'word';
  matched?: boolean;
  flipped?: boolean;
  solved?: boolean;
}

export interface PicturePairsProblem extends BaseProblem {
  type: 'picture_pairs';
  cards: PicturePairsCard[];
  pairs: Array<{ word: string; emoji: string }>;
}

// Robo path problem
export interface RoboPathProblem extends BaseProblem {
  type: 'robo_path';
  grid: number[][];
  gridSize: number;
  start: [number, number];
  goal: [number, number];
  end?: [number, number];
  obstacles: Array<[number, number]>;
  correctPath: string[];
  options: string[];
  maxCommands?: number;
  optimalMoves?: number;
  coal?: [number, number];
  coins?: Array<[number, number]>;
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
  /** Override multiplication factor range (caps engine's level scaling). */
  factorRange?: [number, number];
  /** Override add/sub value range (caps engine's level scaling). */
  valueRange?: [number, number];
}

// Math snake problem
export type SnakeCell = [number, number];

/** One answer lying on the board; `marked` is the right one after a wrong eat. */
export interface SnakeApple {
  cell: SnakeCell;
  value: number;
  marked?: boolean;
}

/** The sum on the board now, and the answers its apples carry. */
export interface MathSnakeTask {
  equation: string;
  answer: number;
  options: number[];
  /** The fact this task practices, in the key the weak-fact pick reads. */
  fact: string;
}

export interface MathSnakeProblem extends BaseProblem {
  type: 'math_snake';
  cols: number;
  rows: number;
  /** Head first. */
  snake: SnakeCell[];
  direction: Direction;
  /** One turn waits here until the next step. */
  queuedDirection: Direction | null;
  apples: SnakeApple[];
  walls: SnakeCell[];
  /** The snake holds still until the child's next input. */
  waiting: boolean;
  /** The round's first step has been made, so the board is no longer re-fitted. */
  started: boolean;
  /** Changes with every sum; the answer timer restarts on it. */
  taskId: string;
  /** The learner's very first task: one apple, the right one, straight ahead. */
  firstTask: boolean;
  /** Time of one step, from the level the board was made at. */
  stepMs: number;
  math: MathSnakeTask;
  /** Spec pool that drives the sums. Supplied at problem creation. */
  specs: readonly ArithmeticSpec[];
}

// Time match problem
export interface TimeMatchProblem extends BaseProblem {
  type: 'time_match';
  minutes: number;
  display: { hour: number; minute: number };
  /** Canonical 12-hour times ("3:05"); the view turns them into labels. */
  options: string[];
  answer: string;
  /** Spoken labels ("pool 4") or the digital face ("3:05"). */
  labelStyle: 'spoken' | 'digital';
}

// Syllable builder problem
export interface SyllableBuilderProblem extends BaseProblem {
  type: 'syllable_builder';
  target: string;
  emoji: string;
  hint?: string;
  parts?: number;
  syllables: string[];
  shuffled: Array<{ text: string; id: string }>;
}

// Letter match problem
export interface LetterMatchProblem extends BaseProblem {
  type: 'letter_match';
  /** The capital letter shown. */
  display: string;
  /** Lowercase letters to choose from. */
  options: string[];
  answer: string;
}

// Unit conversion problem
export interface UnitConversionProblem extends BaseProblem {
  type: 'unit_conversion';
  value: number;
  fromUnit: string;
  toUnit: string;
  category: string;
  answer: number;
  options: number[];
}

// Compare sizes problem
export interface CompareSizesProblem extends BaseProblem {
  type: 'compare_sizes';
  leftItem: { value: number; display: string; visual?: string };
  rightItem: { value: number; display: string; visual?: string };
  answer: 'left' | 'right' | 'equal';
  options: Array<'left' | 'right' | 'equal'>;
  showNumbers: boolean;
  showSymbols: boolean;
}

// Word cascade problem (arcade word builder)
export interface WordCascadeProblem extends BaseProblem {
  type: 'word_cascade';
  target: string; // curated dictionary word (Estonian by default)
  emoji: string;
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

export type SkySeason = 'winter' | 'spring' | 'summer' | 'autumn';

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
  /** The season ring it fills in Minu taevas, from its best evening. */
  season: SkySeason;
  /** Never sets from 59° N; its scene is tonight's dark hour. */
  circumpolar: boolean;
  /** Where the folk names and story in the locales come from. */
  folkSource?: { title: string; url: string };
}

/**
 * Joonista (draw with rings and guides), Joonista ja nimeta (then pick the
 * name), Mälu järgi (draw from memory), Leia taevast (find it, then draw).
 */
export type StarMapperMode = 'draw' | 'draw_name' | 'memory' | 'find';

export interface StarMapperProblem extends BaseProblem {
  type: 'star_mapper';
  mode: StarMapperMode;
  constellation: Constellation;
  /** Tappable stars: the figure's own and the real neighbours brighter than 4.5 in its field. */
  stars: SkyStar[];
  /** Rings on the figure's stars and dashed guide lines. */
  showGuide: boolean;
  /** Naming step: four constellation ids, one of them the answer. */
  options?: string[];
  correctAnswer: string;
  /** The scene's moment, UTC milliseconds. */
  sceneUtc: number;
  /** Where the camera starts, as azimuth and altitude in degrees. */
  cameraStart: { yaw: number; pitch: number };
  /** Angular radius of the figure around its centre, degrees. */
  figureRadius: number;
  /** Constellations this learner has traced, for Minu taevas. */
  tracedIds: string[];
  /** The hidden treasure near the target, if one is in its field (`treasures.ts`). */
  treasureId?: string;
  /** The level the problem was made for (the adaptive one); the night clock's budget comes from it. */
  level: number;
}

// Shape shift problem (geometric puzzle game)
export type ShapeType =
  'triangle' | 'half_square' | 'square' | 'rectangle' | 'hexagon' | 'diamond' | 'circle';

export interface ShapePiece {
  id: string;
  type: ShapeType;
  color: string; // Tailwind color: 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange' | 'pink' | 'cyan'
  size: number; // Legacy square size in grid units; used when width/height are omitted
  width?: number; // Optional rectangular footprint in grid units
  height?: number; // Optional rectangular footprint in grid units
  correctPosition: { x: number; y: number }; // Target grid position
  correctRotation: number; // Target rotation (0, 90, 180, 270)
  isDecoy?: boolean; // For expert mode - piece doesn't belong
}

export interface Puzzle {
  id: string;
  nameEt: string;
  nameEn: string;
  category: 'shapes' | 'animals' | 'objects' | 'letters' | 'abstract';
  difficulty: 'easy' | 'medium' | 'hard';
  gridSize: number; // e.g., 6 = 6x6 grid
  pieces: ShapePiece[];
}

export interface ShapeShiftProblem extends BaseProblem {
  type: 'shape_shift';
  mode: 'match' | 'rotate' | 'build' | 'expert';
  puzzle: Puzzle;
  pieces: PieceState[]; // Pieces with current position/rotation state
  showHints: boolean; // Match mode shows placement hints
}

export interface PieceState extends ShapePiece {
  currentPosition: { x: number; y: number } | null; // null = in tray
  currentRotation: number;
}

// BattleLearn problem (Battleship-inspired educational game)
/** Cell types: only 'problem' cells open the question modal; others are gameplay-only */
export type BattleLearnCellType = 'empty' | 'problem' | 'ship' | 'star' | 'heart';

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
}

export interface BattleLearnProblem extends BaseProblem {
  type: 'battlelearn';
  gridSize: number; // Grid dimensions (e.g., 5 for 5x5)
  /** Per-cell type: only 'problem' cells open the question modal */
  cellGrid: BattleLearnCellType[][];
  ships: Ship[]; // Ship placements (hidden from UI initially)
  revealed: Array<[number, number]>; // Cells that have been shot
  hits: Array<[number, number]>; // Cells that were hits
  sunkShips: string[]; // IDs of ships that have been sunk
  shotAvailable: boolean; // Whether player can take a shot
  question: BattleLearnQuestion; // Current educational question
  gameWon: boolean; // All ships sunk
}

// Shape Dash (Geometry Dash–inspired runner with geometry checkpoints)
export interface ShapeDashObstacle {
  id: string;
  x: number; // World x position (pixels)
  type: 'spike' | 'block' | 'circle' | 'floating';
  height?: number; // Block height in px (spikes use default)
  /** Vertical offset from ground (floating obstacles hover in air) */
  offsetY?: number;
  /** Circle radius in px (for type 'circle') */
  radius?: number;
}

export interface ShapeDashCheckpointQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
}

export interface ShapeDashCheckpoint {
  id: string;
  x: number;
  question: ShapeDashCheckpointQuestion;
  contentItemId?: string; // Curriculum pack item id used for history/rotation
}

/** Collectible star for V3 scoring system */
export interface ShapeDashStar {
  id: string;
  x: number; // World x position (pixels)
  y: number; // World y position (pixels from ground)
  collected?: boolean; // Whether the star has been collected
}

/** Jump pad that auto-bounces the player higher */
export interface ShapeDashJumpPad {
  id: string;
  x: number; // World x position (pixels)
}

/** Speed boost zone that briefly accelerates the player */
export interface ShapeDashBoostZone {
  id: string;
  x: number; // World x position (pixels)
  width: number; // Zone width in pixels
}

/** Shape gate for inline geometry questions */
export interface ShapeDashShapeGate {
  id: string;
  x: number; // World x position (pixels) - center of gate zone
  contentItemId?: string; // Curriculum pack item id used for history/rotation
  prompt: string; // Question text (e.g., "4 sides?" or "Which is a triangle?")
  shapes: Array<{
    // 3 shape options displayed as gates
    type: 'triangle' | 'square' | 'pentagon' | 'hexagon' | 'circle';
    label: string; // Display label (e.g., "Triangle", "Square")
    isCorrect: boolean;
  }>;
  passed?: boolean; // Whether player has passed through this gate zone
  correctChoice?: boolean; // Whether player chose correctly (if passed)
}

/** Terrain segment for multi-level platforms */
export interface ShapeDashTerrainSegment {
  id: string;
  x: number; // World x position (start of segment)
  width: number; // Segment width in pixels
  height: number; // Platform height (0 = ground level, positive = raised)
  type: 'flat' | 'raised' | 'gap' | 'ramp';
  theme?: 'cave' | 'sky' | 'neon' | 'default'; // Visual theme
}

export interface ShapeDashProblem extends BaseProblem {
  type: 'shape_dash';
  obstacles: ShapeDashObstacle[];
  checkpoints: ShapeDashCheckpoint[]; // Shape gates are placed clear of these
  scrollSpeed: number; // px per second
  runLength: number; // Total world width in px (finish line)
  stars?: ShapeDashStar[]; // Collectible stars
  jumpPads?: ShapeDashJumpPad[];
  boostZones?: ShapeDashBoostZone[]; // Speed boost zones
  shapeGates?: ShapeDashShapeGate[]; // Shape gates for inline questions
  terrainSegments?: ShapeDashTerrainSegment[]; // Multi-level terrain
  contentItemIds?: string[]; // Curriculum pack item ids included in this generated run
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
  avoidContentIds?: string[];
  contentPackId?: string;
  /**
   * Per-learner mechanic variant ("emoji_only", "emoji_word", …).
   * Resolved by `useGameEngine` from `mechanicPreference[mechanicId].variant`
   * with an `ageHint`-driven fallback for first-time learners. Generators
   * decide what to do with it (currently only `picture_pairs` consumes it).
   */
  variant?: string;
  /**
   * Learner age hint (years). Used by generators as a tie-breaker
   * when `variant` is unset. Currently only `picture_pairs` reads it.
   */
  ageHint?: number;
  /**
   * Per-skill state for closed-set generators. The `factsKnown`
   * map enables spaced-repetition selection (weakest fact 70% of the time,
   * mastered facts 30% for retention). Open-set skills leave it undefined
   * and generators fall back to uniform random pool selection.
   */
  skillChallenge?: {
    factsKnown?: Readonly<Record<string, FactStats>>;
  };
  /** The learner has made no attempt at this binding's skill yet. */
  firstRound?: boolean;
}

export type GeneratorFunction = (
  level: number,
  rng?: RngFunction,
  context?: GeneratorContext,
) => Problem;
