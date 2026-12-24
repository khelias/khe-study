/**
 * Today's path, its streak and the album (ADR 0005 point 6):
 * three rounds a day picked for a learner, a sticker for each one that
 * reaches its goal, and the days in a row with a finished path. Pure rules;
 * the store applies them to the active learner.
 */

import { createRng, shuffle } from '../engine/rng';
import { STAGE, type SchoolStage } from '../learner/schoolStage';
import type { AlbumSticker, LearnerMeta, ParentFocus, TodayPath } from './types';
import { PATH_STICKER_IDS } from './stickers';

export const PATH_LENGTH = 3;
/** A skill is weak below this share of right answers, once there are a few. */
const WEAK = { below: 0.9, answers: 5 };
/** A game that practises a weak skill comes back after this many days at the soonest. */
const WEAK_RESTS_DAYS = 3;
/** Without a focus on them, this many of the three are won by working out sums, and never the first. */
const SUMS_SLOTS = 1;
/** With a focus, this many of the three rounds come from it. */
export const FOCUS_SLOTS = 2;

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
  /** The day each game was last on a path before today. */
  lastDays: Readonly<Record<string, string>>;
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

const seedOf = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0) % 2147483646 || 1;
};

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

/** Whether a game asks what a child of a stage learns; a stage that is not known holds nothing back. */
export const suitsStage = (
  { suitsFrom, outgrownAt }: PathCandidate,
  stage: SchoolStage | undefined,
): boolean =>
  stage === undefined || !(stage < (suitsFrom ?? 0) || stage >= (outgrownAt ?? Infinity));

const fitsFocus = (focus: ParentFocus, c: PathCandidate): boolean =>
  focus.kind === 'subject' ? c.subject === focus.subject : c.skillIds.includes(focus.skillId);

/**
 * Today's three games. A parent's focus brings two of them, whatever the child's stage or what was
 * played yesterday. Then comes a game for the weakest skill, if one has rested, and then the games
 * whose family was longest away, from different subjects and none for the same skill. Beside the
 * focus no more than one of the day has sums, those already `done` counted too. The same learner on the
 * same day gets the same path.
 */
export function pickPath(
  learner: PathLearner,
  candidates: readonly PathCandidate[],
  day: string,
  done: readonly string[] = [],
): string[] {
  const rng = createRng(seedOf(`${learner.id}:${day}`));
  const lastDay = ({ gameId }: PathCandidate): string => learner.lastDays[gameId] ?? '';
  const familyDays = new Map<string, string>();
  for (const c of candidates) {
    const before = familyDays.get(c.mechanicId) ?? '';
    familyDays.set(c.mechanicId, lastDay(c) > before ? lastDay(c) : before);
  }
  const familyDay = ({ mechanicId }: PathCandidate): string => familyDays.get(mechanicId)!;
  // Days compare as text, and a game never on a path has an empty one.
  const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  const rested = shuffle([...readableFor(candidates, learner.stage)], rng).sort(
    (a, b) => byText(familyDay(a), familyDay(b)) || byText(lastDay(a), lastDay(b)),
  );
  const pool = rested.filter((c) => suitsStage(c, learner.stage));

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
    take(fitting, FOCUS_SLOTS, (c) => !picked.some((p) => p.mechanicId === c.mechanicId));
    take(fitting, FOCUS_SLOTS - picked.length, () => true);
  }

  const asked = [...picked];

  let weakDay = day;
  for (let i = 0; i < WEAK_RESTS_DAYS; i++) weakDay = previousDay(weakDay);
  const weakest = Object.entries(learner.skills)
    .map(([id, { attempts, correct }]) => ({ id, attempts, share: correct / attempts }))
    .filter(({ attempts, share }) => attempts >= WEAK.answers && share < WEAK.below)
    .sort((a, b) => a.share - b.share);
  const forWeak = weakest.flatMap(({ id }) =>
    pool.filter((c) => c.skillIds.includes(id) && lastDay(c) <= weakDay),
  );
  take(forWeak, 1, suits);

  // The weak skill's game does not take its subject's turn, or the other games of it would wait for long.
  const forWeakSkill = picked.find((c) => !asked.includes(c));
  const isNewSubject = (c: PathCandidate) =>
    suits(c) && !picked.some((p) => p !== forWeakSkill && p.subject === c.subject);
  take(pool, PATH_LENGTH, isNewSubject);
  take(pool, PATH_LENGTH, suits);
  take(pool, PATH_LENGTH, hasRoom);
  take(pool, PATH_LENGTH, () => true);
  // A day begins with play, unless a parent asked for something first.
  const first = focus ? undefined : picked.find((c) => !c.sums);
  return (first ? [first, ...picked.filter((c) => c !== first)] : picked).map((c) => c.gameId);
}

/** The days each game was last on a path before `day`, the stored path of an earlier day included. */
export const pathDaysBefore = (
  { path, pathDays }: Pick<LearnerMeta, 'path' | 'pathDays'>,
  day: string,
): Record<string, string> =>
  !path || path.day === day
    ? pathDays
    : { ...pathDays, ...Object.fromEntries(path.slots.map(({ gameId }) => [gameId, path.day])) };

/** The learner's path for `day`: today's if there is one, else a new one. */
export function pathForDay(
  meta: LearnerMeta,
  learner: PathLearner,
  candidates: readonly PathCandidate[],
  day: string,
): TodayPath {
  if (meta.path?.day === day) return meta.path;
  return {
    day,
    slots: pickPath(learner, candidates, day).map((gameId) => ({ gameId, stickerId: null })),
  };
}

/** The first slot not yet done, or null when the path is finished. */
export function nextSlot(path: TodayPath): number | null {
  const index = path.slots.findIndex((s) => s.stickerId === null);
  return index === -1 ? null : index;
}

/** Where a game still waits on the path, for a round of it begun from the picker; null when nowhere. */
export function openSlotOf(path: TodayPath | null, gameId: string): number | null {
  const index = path?.slots.findIndex((s) => s.stickerId === null && s.gameId === gameId) ?? -1;
  return index === -1 ? null : index;
}

export const isPathDone = (path: TodayPath): boolean =>
  path.slots.length > 0 && nextSlot(path) === null;

/** Days in a row with a finished path, as shown on `day`: a missed day ends it. */
export function streakOn(meta: LearnerMeta, day: string): number {
  const { lastDay, days } = meta.streak;
  return lastDay === day || lastDay === previousDay(day) ? days : 0;
}

export interface SlotResult {
  meta: LearnerMeta;
  sticker: AlbumSticker;
  /** Set when this round finished the day's path: the streak it reached. */
  dayDone: { streak: number } | null;
}

/**
 * A round of the game in slot `slot` of the path for `day` reached its goal: the
 * slot gets the next sticker of the set, which goes into the album; the last
 * slot finishes the day and grows the streak. Null when the slot is not open
 * (another day's path, a slot already done, another game).
 */
export function completeSlot(
  meta: LearnerMeta,
  path: TodayPath,
  slot: number,
  gameId: string,
  now: number,
  /** When the round began; a round started before midnight counts for its day. */
  startedAt: number = now,
): SlotResult | null {
  const target = path.slots[slot];
  if (!target || target.stickerId !== null || target.gameId !== gameId) return null;
  if (path.day !== localDay(startedAt)) return null;

  const stickerId = PATH_STICKER_IDS[meta.album.length % PATH_STICKER_IDS.length]!;
  const sticker: AlbumSticker = { stickerId, gameId, earnedAt: now };
  const slots = path.slots.map((s, i) => (i === slot ? { ...s, stickerId } : s));
  const nextPath: TodayPath = { ...path, slots };

  let streak = meta.streak;
  let dayDone: SlotResult['dayDone'] = null;
  if (isPathDone(nextPath) && meta.streak.lastDay !== path.day) {
    const days = streakOn(meta, path.day) + 1;
    streak = { days, lastDay: path.day };
    dayDone = { streak: days };
  }
  return {
    meta: { ...meta, path: nextPath, streak, album: [...meta.album, sticker] },
    sticker,
    dayDone,
  };
}

/**
 * Today's path after a parent changed the focus: rounds already done stay,
 * the open ones take the new pick's games in order.
 */
export function refocusPath(path: TodayPath, picked: readonly string[]): TodayPath {
  const done = new Set(path.slots.filter((s) => s.stickerId !== null).map((s) => s.gameId));
  const fresh = picked.filter((gameId) => !done.has(gameId));
  return {
    ...path,
    slots: path.slots.map((slot) =>
      slot.stickerId !== null ? slot : { gameId: fresh.shift() ?? slot.gameId, stickerId: null },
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
  | { kind: 'album' }
  | { kind: 'slot'; slot: number; gameId: string }
  | { kind: 'again'; pathSlot: number | null };

/**
 * After a round: a finished day opens the album, a filled slot leads to the
 * path's next round, and otherwise the same game plays again, a lost path
 * round on its own slot.
 */
export function nextAfterRound(round: {
  path: TodayPath | null;
  pathSlot: number | null;
  reached: boolean;
  filled: boolean;
  dayDone: boolean;
}): AfterRound {
  if (round.dayDone) return { kind: 'album' };
  const slot = round.filled && round.path ? nextSlot(round.path) : null;
  if (slot !== null) return { kind: 'slot', slot, gameId: round.path!.slots[slot]!.gameId };
  return { kind: 'again', pathSlot: round.reached ? null : round.pathSlot };
}

/** Today's path after a parent changed the focus, picked again for its open rounds. */
export function pathAfterFocus(
  meta: LearnerMeta,
  learner: PathLearner,
  candidates: readonly PathCandidate[],
  day: string,
): TodayPath | null {
  if (meta.path?.day !== day) return meta.path;
  const done = meta.path.slots.filter((s) => s.stickerId !== null).map((s) => s.gameId);
  return refocusPath(meta.path, pickPath(learner, candidates, day, done));
}
