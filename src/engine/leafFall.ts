/**
 * Sõnakosk's fall of leaves: each carries a letter, and a squirrel that runs after a finger catches in
 * its basket the ones the word needs, in their order. Lengths are units, a leaf being about 70 wide;
 * time is seconds. It changes the world it is given and says what happened. Pure otherwise, and
 * without words.
 */
import type { FallingWord, RngFunction, WordCascadeProblem } from '../types/game';
import { clamp } from '../utils/clamp';

export const FALL_WORDS = 5;

/** What a level brings; the locales' `news` tell of it. */
export const WIND_LEVEL = 3;
export const HIDE_LEVEL = 4;
export const ALIKE_LEVEL = 5;
export const PICTURE_LEVEL = 7;
export const CHESTNUT_LEVEL = 8;
export const MAGPIE_LEVEL = 9;
export const BACKWARDS_LEVEL = 11;
export const COUNT_LEVEL = 13;
export const STORM_LEVEL = 15;
export const SWING_LEVEL = 17;
export const BUSY_LEVEL = 19;

/** Whether the word stands in its places all the time, for a look before the leaves, or never. */
export const showsWord = (level: number): 'always' | 'first' | 'never' =>
  level < HIDE_LEVEL ? 'always' : level < PICTURE_LEVEL ? 'first' : 'never';
/** From a level on the places are not shown before their letters are caught. */
export const hidesLength = (level: number): boolean => level >= COUNT_LEVEL;
/** The second and the fourth word are caught from their end. */
export const isBackwards = (level: number, word: number): boolean =>
  level >= BACKWARDS_LEVEL && word % 2 === 1;
/** How far a leaf leans to each side, in degrees. */
export const swingAt = (level: number): number => (level < SWING_LEVEL ? 9 : 62);

/** How far the wind takes a leaf to each side, and how fast it turns. */
const windAt = (level: number, width: number) =>
  level < WIND_LEVEL
    ? { reach: 0, turns: 0 }
    : level < STORM_LEVEL
      ? { reach: Math.min(44, width * 0.1, 20 + 3 * level), turns: 1.1 }
      : { reach: Math.min(64, width * 0.13), turns: 1.9 };
/** Seconds a leaf takes from the crown to the grass, and between two leaves. */
const fallAt = (level: number): number => Math.max(2.5, 4.3 - 0.11 * level);
const gapAt = (level: number): number => Math.max(0.5, 0.85 - 0.02 * level);

export interface Leaf {
  id: number;
  /** A chestnut has no letter. */
  letter: string;
  /** Its lane; the wind moves every leaf alike, so that they keep apart. */
  lane: number;
  y: number;
  /** Which of the drawn leaves it is. */
  tint: number;
}
export interface Bird {
  x: number;
  y: number;
  way: 1 | -1;
  /** The leaf it is after. */
  after: number;
  /** The letter in its beak. */
  has: Leaf | null;
}
export interface Field {
  width: number;
  height: number;
}
export interface Fall {
  field: Field;
  /** The squirrel, how fast it runs and the way it looks. */
  x: number;
  speed: number;
  way: 1 | -1;
  leaves: Leaf[];
  word: number;
  /** How many of the word's needed letters are in the basket. */
  caught: number;
  /** A wrong leaf was caught in this word. */
  missed: boolean;
  /** The next letter is told, for a paid hint. */
  told: boolean;
  /** Seconds left to look at the word, and of rest after it. */
  look: number;
  rest: number;
  /** Seconds it is still dizzy, and seconds nothing wrong can be caught. */
  stun: number;
  calm: number;
  /** The child has led the squirrel; until then no leaf is caught. */
  led: boolean;
  time: number;
  nextLeaf: number;
  nextChestnut: number;
  nextBird: number;
  /** Leaves since the last one that was needed. */
  since: number;
  bird: Bird | null;
  over: boolean;
  ids: number;
}
export type FallHappening =
  | { what: 'catch' | 'done' | 'wrong'; letter: string }
  | { what: 'prick' | 'bird' | 'steal' | 'fall' | 'deal' };
/** Where the child wants the squirrel: at a point, or going one way. */
export type FallAim = { to: number } | { way: number } | null;

const SPEED = 680;
/** From the ground up to the basket's mouth. */
export const MOUTH = 104;
/** How far from the squirrel's middle a leaf still falls in: a right one is let in more easily. */
const REACH = { right: 50, wrong: 32, chestnut: 34 };
const EDGE = 38;
/** Between two leaves of the same height, so that the squirrel can take one and not the other. */
const APART = { x: 92, y: 118 };
export const REST = 1.9;
const STUN = 1.1;
const CALM = 1;
const CAUGHT = 0.35;
const BIRD_SPEED = 430;

const lower = (letter: string): string => letter.toLowerCase();
export const sameLetter = (a: string, b: string): boolean => lower(a) === lower(b);

/** The places of a word's letters in the order they are caught. */
export function orderOf({ word, given }: FallingWord, backwards: boolean): number[] {
  const all = Array.from(word, (_, i) => i).filter((i) => !given.includes(i));
  return backwards ? all.reverse() : all;
}

/** The level of the word on its way. */
export const levelOf = (
  { level, words }: WordCascadeProblem,
  { word }: Pick<Fall, 'word'>,
): number => words[word]?.level ?? level;
const wordOf = ({ words }: WordCascadeProblem, world: Fall): FallingWord => words[world.word]!;
const orderNow = (problem: WordCascadeProblem, world: Fall): number[] =>
  orderOf(wordOf(problem, world), isBackwards(levelOf(problem, world), world.word));

/** The letter the basket needs now, or none when the word is ready. */
export function nextLetter(problem: WordCascadeProblem, world: Fall): string | undefined {
  const at = orderNow(problem, world)[world.caught];
  return at === undefined ? undefined : Array.from(wordOf(problem, world).word)[at];
}

/** What stands in each place of the word: caught or given, else nothing. */
export function lettersIn(problem: WordCascadeProblem, world: Fall): (string | null)[] {
  const one = wordOf(problem, world);
  const caught = orderNow(problem, world).slice(0, world.caught);
  return Array.from(one.word, (letter, i) =>
    one.given.includes(i) || caught.includes(i) ? letter : null,
  );
}

/** Whether the whole word stands faintly in its places: by the level, and after a wrong leaf. */
export const seesWord = (problem: WordCascadeProblem, world: Fall): boolean => {
  const shows = showsWord(levelOf(problem, world));
  return shows === 'always' || (shows === 'first' && world.look > 0) || world.missed;
};
/** Whether the next letter alone does: bought, or the first one of a word told by its picture. */
export const seesNext = (problem: WordCascadeProblem, world: Fall): boolean =>
  world.told || (showsWord(levelOf(problem, world)) === 'never' && world.caught === 0);

/** Where the wind has a leaf now, or some seconds on. */
export const leafX = (level: number, world: Fall, { lane, letter }: Leaf, on = 0): number => {
  const { reach, turns } = windAt(level, world.field.width);
  return letter ? lane + reach * Math.sin((world.time + on) * turns) : lane;
};

/** Letters a child mixes up, by their shape or their sound. */
const ALIKE: Readonly<Record<string, string>> = {
  a: 'äeo',
  ä: 'aeö',
  e: 'äaö',
  i: 'jlü',
  j: 'ig',
  o: 'öõa',
  ö: 'oõü',
  õ: 'öoä',
  u: 'üno',
  ü: 'uöi',
  k: 'gh',
  g: 'kqj',
  p: 'bd',
  b: 'pd',
  t: 'dl',
  d: 'tb',
  s: 'zšc',
  m: 'nw',
  n: 'mh',
  l: 'ti',
  r: 'ln',
  h: 'nk',
  v: 'wfu',
  f: 'vt',
  c: 'ks',
  w: 'vm',
  y: 'vi',
};

const pick = <T>(from: readonly T[], rng: RngFunction): T => from[Math.floor(rng() * from.length)]!;

/** A letter that is not the one needed. */
function decoyFor(
  problem: WordCascadeProblem,
  world: Fall,
  needed: string,
  rng: RngFunction,
): string {
  const others = Array.from(problem.letters).filter((one) => !sameLetter(one, needed));
  const letters = Array.from(wordOf(problem, world).word);
  const later = orderNow(problem, world)
    .slice(world.caught + 1)
    .map((at) => letters[at]!);
  const alike = Array.from(ALIKE[lower(needed)] ?? '').filter((one) =>
    others.some((other) => sameLetter(one, other)),
  );
  const fromWord = later.filter((one) => !sameLetter(one, needed));
  const kind = rng();
  const pool =
    kind < 0.4 && fromWord.length > 0
      ? // Mostly the one after it, which a quick child then catches at once.
        fromWord.slice(0, rng() < 0.7 ? 1 : 3)
      : levelOf(problem, world) >= ALIKE_LEVEL && kind < 0.75 && alike.length > 0
        ? alike
        : others;
  const letter = pick(pool, rng);
  return needed === lower(needed) ? lower(letter) : letter.toUpperCase();
}

/** A lane clear of the leaves that are still high up, or none while it is crowded. */
function laneFor(problem: WordCascadeProblem, world: Fall, rng: RngFunction): number | null {
  const { width } = world.field;
  const edge = EDGE + windAt(levelOf(problem, world), width).reach;
  for (let i = 0; i < 14; i++) {
    const lane = edge + rng() * (width - 2 * edge);
    if (world.leaves.every((one) => one.y > APART.y - 40 || Math.abs(one.lane - lane) > APART.x)) {
      return lane;
    }
  }
  return null;
}

const TOP = -40;
export const fallSpeed = (level: number, { height }: Field): number =>
  (height - MOUTH - TOP) / fallAt(level);

function sendLeaf(problem: WordCascadeProblem, world: Fall, rng: RngFunction): void {
  const needed = nextLetter(problem, world);
  const lane = needed === undefined ? null : laneFor(problem, world, rng);
  if (needed === undefined || lane === null) {
    world.nextLeaf = 0.12;
    return;
  }
  const mouth = world.field.height - MOUTH;
  const comes = world.leaves.some((one) => one.y < mouth * 0.7 && sameLetter(one.letter, needed));
  const right = comes ? rng() < 0.12 : world.since >= 2 || rng() < 0.6;
  world.since = right ? 0 : world.since + 1;
  world.leaves.push({
    id: world.ids++,
    letter: right ? needed : decoyFor(problem, world, needed, rng),
    lane,
    y: TOP,
    tint: Math.floor(rng() * 4),
  });
  world.nextLeaf = gapAt(levelOf(problem, world)) * (0.8 + 0.4 * rng());
}

const lookFor = (problem: WordCascadeProblem, word: number): number =>
  showsWord(levelOf(problem, { word })) === 'first'
    ? 2.2 + 0.3 * Array.from(problem.words[word]!.word).length
    : 0.5;

export function freshFall(problem: WordCascadeProblem, field: Field): Fall {
  return {
    field,
    x: field.width / 2,
    speed: 0,
    way: 1,
    leaves: [],
    word: 0,
    caught: 0,
    missed: false,
    told: false,
    look: lookFor(problem, 0),
    rest: 0,
    stun: 0,
    calm: 0,
    led: false,
    time: 0,
    nextLeaf: 0,
    nextChestnut: 5,
    nextBird: 6,
    since: 0,
    bird: null,
    over: false,
    ids: 1,
  };
}

/** Fits a fall that is under way to a screen that has changed. */
export function refitFall(world: Fall, field: Field): void {
  const [across, down] = [field.width / world.field.width, field.height / world.field.height];
  world.field = field;
  world.x *= across;
  world.bird = null;
  for (const leaf of world.leaves) {
    leaf.lane *= across;
    leaf.y *= down;
  }
}

function run(world: Fall, dt: number, aim: FallAim): void {
  let speed = 0;
  if (aim && world.stun <= 0) {
    if ('way' in aim) speed = aim.way * SPEED;
    else speed = clamp((aim.to - world.x) / Math.max(dt, 0.05), -SPEED, SPEED);
  }
  world.speed = speed;
  if (Math.abs(speed) > 40) world.way = speed > 0 ? 1 : -1;
  world.x = clamp(world.x + speed * dt, EDGE, world.field.width - EDGE);
}

function fly(problem: WordCascadeProblem, world: Fall, dt: number, rng: RngFunction): boolean {
  const level = levelOf(problem, world);
  const { width, height } = world.field;
  if (!world.bird) {
    if (level < MAGPIE_LEVEL) return false;
    world.nextBird -= dt;
    const needed = nextLetter(problem, world);
    const target = world.leaves.find(
      ({ letter, y }) =>
        y > 30 && y < height * 0.3 && needed !== undefined && sameLetter(letter, needed),
    );
    if (world.nextBird > 0 || !target) return false;
    const way = target.lane > width / 2 ? -1 : 1;
    world.bird = { x: way > 0 ? -90 : width + 90, y: 40, way, after: target.id, has: null };
    world.nextBird = (level < BUSY_LEVEL ? 17 : 9) * (0.8 + 0.4 * rng());
    return true;
  }
  const { bird } = world;
  const target = world.leaves.find(({ id }) => id === bird.after);
  bird.x += bird.way * BIRD_SPEED * dt;
  if (target) {
    const left = (leafX(level, world, target) - bird.x) * bird.way;
    if (left > 0) bird.y += (target.y - bird.y) * Math.min(1, dt / Math.max(dt, left / BIRD_SPEED));
  } else bird.y -= 60 * dt;
  if (bird.x < -120 || bird.x > width + 120) world.bird = null;
  return false;
}

function snatch(problem: WordCascadeProblem, world: Fall): boolean {
  const { bird } = world;
  if (!bird || bird.has) return false;
  const leaf = world.leaves.find(({ id }) => id === bird.after);
  // One about to be caught is the squirrel's.
  if (!leaf || leaf.y > world.field.height - MOUTH - 60) return false;
  if (Math.abs(leafX(levelOf(problem, world), world, leaf) - bird.x) > 26) return false;
  bird.has = leaf;
  world.leaves = world.leaves.filter((one) => one !== leaf);
  return true;
}

/** What falls into the basket as `leaf` passes its mouth, if anything does. */
function meet(problem: WordCascadeProblem, world: Fall, leaf: Leaf): FallHappening | null {
  if (!world.led) return null;
  const away = Math.abs(leafX(levelOf(problem, world), world, leaf) - world.x);
  const safe = world.calm > 0;
  const take = () => {
    world.leaves = world.leaves.filter((one) => one !== leaf);
  };
  if (!leaf.letter) {
    if (away > REACH.chestnut || safe) return null;
    take();
    world.stun = STUN;
    world.calm = STUN + CALM;
    return { what: 'prick' };
  }
  const needed = nextLetter(problem, world);
  if (needed === undefined || world.stun > 0) return null;
  if (sameLetter(leaf.letter, needed)) {
    if (away > REACH.right) return null;
    take();
    world.caught++;
    world.told = false;
    // What comes right behind it was on its way before the child could know.
    world.calm = Math.max(world.calm, CAUGHT);
    if (nextLetter(problem, world) !== undefined) return { what: 'catch', letter: leaf.letter };
    world.rest = REST;
    world.leaves = [];
    world.bird = null;
    world.over = !problem.endless && world.word === problem.words.length - 1;
    return { what: 'done', letter: leaf.letter };
  }
  if (away > REACH.wrong || safe) return null;
  take();
  world.missed = true;
  world.calm = CALM;
  return { what: 'wrong', letter: leaf.letter };
}

export function stepFall(
  world: Fall,
  problem: WordCascadeProblem,
  dt: number,
  aim: FallAim,
  rng: RngFunction,
): FallHappening[] {
  const happened: FallHappening[] = [];
  world.time += dt;
  if (aim) world.led = true;
  world.stun = Math.max(0, world.stun - dt);
  world.calm = Math.max(0, world.calm - dt);
  run(world, dt, aim);
  if (world.rest > 0) {
    world.rest -= dt;
    if (world.rest > 0 || world.over) return happened;
    world.word++;
    world.caught = 0;
    world.missed = false;
    world.told = false;
    world.since = 0;
    world.nextLeaf = 0;
    world.look = lookFor(problem, world.word);
    return [{ what: 'deal' }];
  }
  if (world.over) return happened;
  if (world.look > 0) {
    world.look -= dt;
    if (world.look <= 0) happened.push({ what: 'fall' });
    return happened;
  }
  const mouth = world.field.height - MOUTH;
  const level = levelOf(problem, world);
  const speed = fallSpeed(level, world.field);
  world.nextLeaf -= dt;
  if (world.nextLeaf <= 0) sendLeaf(problem, world, rng);
  if (level >= CHESTNUT_LEVEL) {
    world.nextChestnut -= dt;
    if (world.nextChestnut <= 0) {
      const lane = laneFor(problem, world, rng);
      if (lane !== null) {
        world.leaves.push({ id: world.ids++, letter: '', lane, y: TOP, tint: 0 });
        world.nextChestnut = (level < BUSY_LEVEL ? 6 : 3.5) * (0.7 + 0.6 * rng());
      }
    }
  }
  if (fly(problem, world, dt, rng)) happened.push({ what: 'bird' });
  for (const leaf of [...world.leaves]) {
    const before = leaf.y;
    leaf.y += speed * (leaf.letter ? 1 : 1.2) * dt;
    if (before >= mouth || leaf.y < mouth) continue;
    const what = meet(problem, world, leaf);
    if (what) happened.push(what);
    if (what?.what === 'done') return happened;
  }
  if (snatch(problem, world)) happened.push({ what: 'steal' });
  world.leaves = world.leaves.filter(({ y }) => y < world.field.height + 30);
  return happened;
}
