/**
 * The set of three games a child plays next (ADR 0005 point 6): picked for the learner, kept until
 * each has reached its goal, and dealt anew by home as soon as the last is done. Pure rules; the store
 * applies them to the active learner.
 */

import { createRng, seedOf, shuffle } from '../engine/rng';
import { STAGE, type SchoolStage } from '../learner/schoolStage';
import { afterSet, type Camps } from './camps';
import { nextBrings, type Guests, type SetBrings } from './guests';
import type { GamePath, LearnerMeta, ParentFocus, PathSlot } from './types';

export const PATH_LENGTH = 3;
/** The place where the child picks the game itself, once it has finished a set. */
const FREE_SLOT = PATH_LENGTH - 1;
/** A skill is weak below this share of right answers, once there are a few. */
const WEAK = { below: 0.9, answers: 5 };
/** A game that practises a weak skill comes back after this many days at the soonest. */
const WEAK_RESTS_DAYS = 3;
/** Without a focus on them, this many of the three are won by working out sums, and never the first. */
const SUMS_SLOTS = 1;
/**
 * Games for one weak skill could take turns in that slot for good. Once others with sums have been away
 * for this many days, every second path has one of them instead.
 */
const SUMS_WAIT_DAYS = 14;
/** With a focus, this many of the three rounds come from it: in the day's first set, and in later ones. */
const FOCUS_SLOTS = { first: 2, later: 1 };

/** A game the path may pick. */
export interface PathCandidate {
  gameId: string;
  /** The game family it is one of: the snakes, say. */
  mechanicId: string;
  /** The picker's subject: language, math, logic or memory. */
  subject: string;
  skillIds: readonly string[];
  needsReading: boolean;
  sums?: boolean;
  /** The school stage from which it suits a child, and the one from which it has nothing new. */
  suitsFrom?: SchoolStage;
  outgrownAt?: SchoolStage;
}

/** What the picker knows about the learner. */
export interface PathLearner {
  id: string;
  stage?: SchoolStage;
  /** Per skill: answers given and how many were right. */
  skills: Readonly<Record<string, { attempts: number; correct: number }>>;
  focus: ParentFocus | null;
  /** The day each game was last on a finished path. */
  lastDays: Readonly<Record<string, string>>;
  /** The games of the finished paths, each once, the latest last. */
  recent: readonly string[];
  /** How many paths the learner has finished. */
  sets: number;
  /** The game a child who is new here begins with. */
  first?: string | null;
}

/** The learner's local calendar day, `YYYY-MM-DD`. */
export function localDay(now: number): string {
  const d = new Date(now);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The local day before `day`. */
export function previousDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return localDay(new Date(y, m - 1, d - 1, 12).getTime());
}

const daysBefore = (day: string, days: number): string =>
  days === 0 ? day : daysBefore(previousDay(day), days - 1);

/** Whether two focuses (or two lacks of one) are the same choice. */
export const sameFocus = (a: ParentFocus | null, b: ParentFocus | null): boolean =>
  a === null || b === null
    ? a === b
    : a.kind === 'subject'
      ? b.kind === 'subject' && a.subject === b.subject
      : b.kind === 'skill' && a.skillId === b.skillId;

/** The candidates a learner of a stage can play: none that needs reading for one who does not read. */
export const readableFor = (
  candidates: readonly PathCandidate[],
  stage: SchoolStage | undefined,
): readonly PathCandidate[] =>
  candidates.filter((c) => !(c.needsReading && stage === STAGE.kindergarten));

/** Whether a game asks what a child of a stage learns. */
export const suitsStage = ({ suitsFrom, outgrownAt }: PathCandidate, stage: SchoolStage): boolean =>
  !(stage < (suitsFrom ?? 0) || stage >= (outgrownAt ?? Infinity));

const fitsFocus = (focus: ParentFocus, c: PathCandidate): boolean =>
  focus.kind === 'subject' ? c.subject === focus.subject : c.skillIds.includes(focus.skillId);

/** What a child who is new here begins with, unless a parent asked for something or it cannot be played here. */
const firstFor = (
  { first, focus }: PathLearner,
  candidates: readonly PathCandidate[],
): PathCandidate | undefined =>
  first && !focus ? candidates.find((c) => c.gameId === first) : undefined;

/**
 * The next three games. A parent's focus brings two of them in the day's first path and one in a later
 * one, whatever the child's stage or what was just played; without one a child who is new here begins
 * with the first game. Then comes a game for the weakest skill, if
 * one has rested, and then the games whose family was longest away, from different subjects and none
 * for the same skill. Beside the focus no more than one of the three has sums, those already `done`
 * counted too. The same learner gets the same path until one more is finished.
 */
export function pickPath(
  learner: PathLearner,
  candidates: readonly PathCandidate[],
  day: string,
  done: readonly string[] = [],
): string[] {
  const rng = createRng(seedOf(`${learner.id}:${day}:${learner.sets}`));
  const lastDay = ({ gameId }: PathCandidate): string => learner.lastDays[gameId] ?? '';
  // A day has several paths, so the order within it counts too.
  const lastTime = (c: PathCandidate): string =>
    lastDay(c) && `${lastDay(c)}:${String(learner.recent.indexOf(c.gameId) + 1).padStart(4, '0')}`;
  const familyTimes = new Map<string, string>();
  for (const c of candidates) {
    const before = familyTimes.get(c.mechanicId) ?? '';
    familyTimes.set(c.mechanicId, lastTime(c) > before ? lastTime(c) : before);
  }
  const familyTime = ({ mechanicId }: PathCandidate): string => familyTimes.get(mechanicId)!;
  // Times compare as text, and a game never on a path has an empty one.
  const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  const rested = shuffle([...readableFor(candidates, learner.stage)], rng).sort(
    (a, b) => byText(familyTime(a), familyTime(b)) || byText(lastTime(a), lastTime(b)),
  );
  // Until the stage is known, only what the youngest can begin with; a focus is asked for all the same.
  const stage = learner.stage ?? STAGE.kindergarten;
  const pool = readableFor(rested, stage).filter((c) => suitsStage(c, stage));

  const picked: PathCandidate[] = [];
  const summed = candidates.filter((c) => c.sums && done.includes(c.gameId));
  const hasRoom = (c: PathCandidate): boolean =>
    !c.sums || new Set([...summed, ...picked.filter((p) => p.sums)]).size < SUMS_SLOTS;
  const isFresh = (c: PathCandidate): boolean =>
    !picked.some((p) => p.mechanicId === c.mechanicId) &&
    !c.skillIds.some((skillId) => picked.some((p) => p.skillIds.includes(skillId)));
  const suits = (c: PathCandidate): boolean => hasRoom(c) && isFresh(c);
  const take = (
    from: readonly PathCandidate[],
    count: number,
    fits: (c: PathCandidate) => boolean,
  ) => {
    for (const c of from) {
      if (picked.length >= PATH_LENGTH || count <= 0) return;
      if (picked.includes(c) || !fits(c)) continue;
      picked.push(c);
      count--;
    }
  };

  const { focus } = learner;
  if (focus) {
    const fitting = rested.filter((c) => fitsFocus(focus, c));
    const first = !Object.values(learner.lastDays).includes(day);
    const slots = first ? FOCUS_SLOTS.first : FOCUS_SLOTS.later;
    take(fitting, slots, (c) => !picked.some((p) => p.mechanicId === c.mechanicId));
    take(fitting, slots - picked.length, () => true);
  }
  const firstGame = firstFor(learner, candidates);
  if (firstGame) picked.push(firstGame);

  const asked = [...picked];

  const weakDay = daysBefore(day, WEAK_RESTS_DAYS);
  const sumsDay = daysBefore(day, SUMS_WAIT_DAYS);
  const weakest = Object.entries(learner.skills)
    .map(([id, { attempts, correct }]) => ({ id, attempts, share: correct / attempts }))
    .filter(({ attempts, share }) => attempts >= WEAK.answers && share < WEAK.below)
    .sort((a, b) => a.share - b.share);
  const forWeak = weakest.flatMap(({ id }) =>
    pool.filter((c) => c.skillIds.includes(id) && lastDay(c) <= weakDay),
  );
  const weakGame = forWeak.find(suits);
  const waitingSum = pool.find(
    (c) => c.sums && suits(c) && familyTime(c).slice(0, day.length) <= sumsDay,
  );
  const givesWay = weakGame?.sums && waitingSum && learner.sets % 2 === 1;
  take(givesWay ? [waitingSum] : forWeak, 1, suits);

  // The weak skill's game does not take its subject's turn, or the other games of it would wait for long.
  const forWeakSkill = picked.find((c) => !asked.includes(c));
  const isNewSubject = (c: PathCandidate) =>
    suits(c) && !picked.some((p) => p !== forWeakSkill && p.subject === c.subject);
  // Several paths a day: what waits comes before what was already played today.
  const waiting = pool.filter((c) => !familyTime(c).startsWith(day));
  for (const from of [waiting, pool]) {
    take(from, PATH_LENGTH, isNewSubject);
    take(from, PATH_LENGTH, suits);
  }
  take(pool, PATH_LENGTH, hasRoom);
  take(pool, PATH_LENGTH, () => true);
  // A path begins with play, unless a parent asked for something first.
  const first = focus ? undefined : picked.find((c) => !c.sums);
  return (first ? [first, ...picked.filter((c) => c !== first)] : picked).map((c) => c.gameId);
}

/** The learner's next path. The free place is dealt last, so it takes nothing from the other two. */
export const dealPath = (
  learner: PathLearner,
  candidates: readonly PathCandidate[],
  day: string,
): GamePath => ({
  day,
  slots: pickPath(learner, candidates, day).map((gameId, slot) => ({
    gameId,
    done: false,
    ...(slot === FREE_SLOT && learner.sets > 0 && { free: true as const }),
  })),
});

/** The first slot not yet done, or null when the path is finished. */
export function nextSlot(path: GamePath): number | null {
  const index = path.slots.findIndex((s) => !s.done);
  return index === -1 ? null : index;
}

/** Whether the child has still to pick this place's game. */
export const isOpenFree = (slot: PathSlot | undefined): boolean => !!slot?.free && !slot.done;

/** The path's place a won round fills: the free one if it was begun from there, else where its game waits. */
export const filledBy = (
  path: GamePath | null,
  gameId: string,
  begunFrom: number | null,
): number | null =>
  begunFrom !== null && isOpenFree(path?.slots[begunFrom]) ? begunFrom : openSlotOf(path, gameId);

/** Where a game still waits on the path, for a round of it begun from the picker; null when nowhere. */
export function openSlotOf(path: GamePath | null, gameId: string): number | null {
  const index = path?.slots.findIndex((s) => !s.done && !s.free && s.gameId === gameId) ?? -1;
  return index === -1 ? null : index;
}

export const isPathDone = (path: GamePath): boolean =>
  path.slots.length > 0 && nextSlot(path) === null;

export interface SlotResult {
  meta: LearnerMeta;
  camps: Camps;
  guests: Guests;
  /** Set when this round finished the path. */
  brings: SetBrings | null;
}

/**
 * A round of the game in slot `slot` reached its goal. The last slot finishes the path, which stays
 * finished until the next is dealt. A free slot takes any game and keeps which it was. Null when the
 * slot is not open (one already done, another game).
 */
export function completeSlot(
  { meta, camps, guests }: Omit<SlotResult, 'brings'>,
  slot: number,
  gameId: string,
  day: string,
): SlotResult | null {
  const target = meta.path?.slots[slot];
  if (!meta.path || !target || target.done || !(target.free || target.gameId === gameId))
    return null;
  const slots = meta.path.slots.map((s, i) => (i === slot ? { ...s, gameId, done: true } : s));
  const path: GamePath = { ...meta.path, slots };
  if (!isPathDone(path)) return { meta: { ...meta, path }, camps, guests, brings: null };
  const games = [...new Set(slots.map((s) => s.gameId))];
  const pathDays = { ...meta.pathDays, ...Object.fromEntries(games.map((id) => [id, day])) };
  const brings = nextBrings(camps, guests);
  return {
    meta: { ...meta, path, pathDays },
    camps: afterSet(camps, games),
    guests: brings === 'guest' ? { ...guests, owed: guests.owed + 1 } : guests,
    brings,
  };
}

/** The path's own games already won, without the one the child chose. */
const doneGames = (path: GamePath): string[] =>
  path.slots.filter((s) => s.done && !s.free).map((s) => s.gameId);

/**
 * The path after a parent changed the focus: rounds already done stay,
 * the open ones take the new pick's games in order. What the child chose itself takes no game from them.
 */
export function refocusPath(path: GamePath, picked: readonly string[]): GamePath {
  const done = new Set(doneGames(path));
  const fresh = picked.filter((gameId) => !done.has(gameId));
  return {
    ...path,
    slots: path.slots.map((slot) =>
      slot.done ? slot : { ...slot, gameId: fresh.shift() ?? slot.gameId },
    ),
  };
}

/** A path slot from the `?path=` of a game's address, or null. */
export function parsePathSlot(param: string | null): number | null {
  if (param === null || !/^\d+$/.test(param)) return null;
  const slot = Number(param);
  return slot < PATH_LENGTH ? slot : null;
}

/** What the end screen's main button does after a round. */
export type AfterRound =
  | { kind: 'home' }
  | { kind: 'slot'; slot: number; gameId: string }
  | { kind: 'choose'; slot: number }
  | { kind: 'again'; pathSlot: number | null };

/**
 * After a round: a finished path leads home, where its thing is picked, a filled slot leads to the
 * path's next round or to the page of games when that one is the child's choice, and otherwise the same game plays again, a lost path
 * round on its own slot.
 */
export function nextAfterRound(round: {
  path: GamePath | null;
  pathSlot: number | null;
  reached: boolean;
  filled: boolean;
  pathDone: boolean;
}): AfterRound {
  if (round.pathDone) return { kind: 'home' };
  const slot = round.filled && round.path ? nextSlot(round.path) : null;
  if (slot !== null) {
    const next = round.path!.slots[slot]!;
    return next.free ? { kind: 'choose', slot } : { kind: 'slot', slot, gameId: next.gameId };
  }
  return { kind: 'again', pathSlot: round.reached ? null : round.pathSlot };
}

/** The path after a parent changed the focus, picked again for its open rounds. */
export function pathAfterFocus(
  meta: LearnerMeta,
  learner: PathLearner,
  candidates: readonly PathCandidate[],
  day: string,
): GamePath | null {
  if (!meta.path || isPathDone(meta.path)) return meta.path;
  return refocusPath(meta.path, pickPath(learner, candidates, day, doneGames(meta.path)));
}

/**
 * The path that waits for the learner now: the one there is until it is won, else the next. The day's
 * first path was dealt the day before, so one not begun is dealt again for what a parent's focus asks of
 * a new day, or when a child who is new here has another game first; and a game that is no longer there
 * gives its open place to another.
 */
export function waitingPath(
  meta: LearnerMeta,
  learner: PathLearner,
  candidates: readonly PathCandidate[],
  day: string,
): GamePath {
  const { path } = meta;
  const begun = path?.slots.some((s) => s.done);
  const firstGame = firstFor(learner, candidates);
  const isStale = learner.focus
    ? path?.day !== day
    : firstGame && path?.slots[0]?.gameId !== firstGame.gameId;
  if (!path || isPathDone(path) || (isStale && !begun)) return dealPath(learner, candidates, day);
  const gone = path.slots.some(
    (s) => !s.done && !s.free && !candidates.some((c) => c.gameId === s.gameId),
  );
  return gone ? pathAfterFocus(meta, learner, candidates, day)! : path;
}
