/**
 * Draft: who asks for help in the forest, with what, and what the book gets for it. The forest goes through
 * its year by the child's own helps: three by day, three in the dark, and then the next season.
 */
import { seasonOf, type Season } from '../../../engine/ownForest';
import type { RngFunction } from '../../../types/game';
import { callsIn } from './calls';
import { aboutIn, CAST } from './cast';
import { dietOf } from './foods';
import { hasTrail, PARTS, partsOf, type Part } from './pages';
import { drawnYoung } from './pictures';

export const KINDS = [
  'tracks',
  'young',
  'storm',
  'hungry',
  'riddle',
  'voice',
  'night',
  'dam',
  'acorns',
  'hunt',
  'glide',
  'dig',
  'honey',
] as const;
export type Kind = (typeof KINDS)[number];

export interface Need {
  id: string;
  kind: Kind;
  done?: boolean;
}

/** What each kind of help brings to the book. */
export const BRINGS: Readonly<Record<Kind, Part>> = {
  tracks: 'track',
  young: 'family',
  storm: 'home',
  hungry: 'food',
  riddle: 'fact',
  voice: 'voice',
  night: 'fact',
  dam: 'home',
  acorns: 'food',
  hunt: 'food',
  glide: 'home',
  dig: 'food',
  honey: 'food',
};
/** Games of one animal alone; each is rarely in turn, so it goes before the others then. */
const OWN: readonly Kind[] = ['dam', 'acorns', 'hunt', 'glide', 'dig', 'honey'];
/** The child leads an animal by the finger in these; one such among three is enough. */
const LEADS: readonly Kind[] = ['young', 'storm'];

/** A month for each season in which everyone of that season is about, first by day and then in the dark. */
export const YEAR: readonly { month: number; dark: boolean }[] = [1, 5, 7, 9].flatMap((month) => [
  { month, dark: false },
  { month, dark: true },
]);
const SEASONS: readonly Season[] = ['winter', 'spring', 'summer', 'autumn'];
export const stepAt = (month: number, dark: boolean): number =>
  SEASONS.indexOf(seasonOf(month)) * 2 + (dark ? 1 : 0);

export interface Kept {
  /** Its place in the forest's year; none before the first visit. */
  step?: number;
  needs: readonly Need[];
  /** The parts won, by animal. */
  book: Readonly<Record<string, readonly Part[]>>;
  /** How many helps of each kind have been played to the end. */
  helps: Readonly<Partial<Record<Kind, number>>>;
  /** The last helps, the latest first. */
  last: readonly Need[];
  met: readonly string[];
  /** Whom the last nights brought. */
  lately: readonly string[];
  oaks: number;
  lodge: boolean;
}
export const NOTHING: Kept = {
  needs: [],
  book: {},
  helps: {},
  last: [],
  met: [],
  lately: [],
  oaks: 0,
  lodge: false,
};

export const levelOf = ({ helps }: Kept, kind: Kind): number =>
  Math.min(6, 1 + Math.floor((helps[kind] ?? 0) / 2));

const lives = (parts: readonly Part[] | undefined, part: Part) => parts?.includes(part) ?? false;
export const hasPart = ({ book }: Kept, id: string, part: Part): boolean => lives(book[id], part);

export const canPlay = (kind: Kind, id: string, step: number): boolean => {
  const { month, dark } = YEAR[step]!;
  switch (kind) {
    case 'tracks':
      return hasTrail(id);
    case 'young':
      return drawnYoung(id) && (month === 5 || month === 7);
    case 'storm':
    case 'riddle':
      return true;
    case 'voice':
      return callsIn(id, month);
    case 'hungry':
      return dietOf(id, month).eats.length > 0;
    case 'night':
      return dark;
    case 'dam':
      return id === 'beaver';
    case 'acorns':
      return id === 'jay' && month === 9;
    case 'hunt':
      return id === 'fox';
    case 'glide':
      return id === 'flying-squirrel';
    case 'dig':
      return id === 'mole' && month !== 1;
    case 'honey':
      return id === 'bear' && month > 5;
  }
};

/** A second help of the same animal brings what is worth telling others. */
export function brings(kept: Kept, { kind, id }: Need): Part | null {
  const part = BRINGS[kind];
  if (partsOf(id).includes(part) && !hasPart(kept, id, part)) return part;
  return hasPart(kept, id, 'fact') ? null : 'fact';
}

/** The parts that can be won by now, all told and won. */
export function countOf(kept: Kept): { won: number; all: number } {
  const all = CAST.map(({ id }) => winnable(id));
  return {
    won: CAST.reduce(
      (sum, { id }, i) => sum + all[i]!.filter((part) => hasPart(kept, id, part)).length,
      0,
    ),
    all: all.reduce((sum, parts) => sum + parts.length, 0),
  };
}
const isAbout = (id: string, step: number) => {
  const { month, dark } = YEAR[step]!;
  return aboutIn(month, dark).some((one) => one.id === id);
};
/** The parts of a page that some game can bring; the others wait for one that does not exist yet. */
export const winnable = (id: string): readonly Part[] => {
  const kinds = KINDS.filter((kind) =>
    YEAR.some((_, step) => isAbout(id, step) && canPlay(kind, id, step)),
  );
  return partsOf(id).filter((part) =>
    part === 'fact' ? kinds.length > 0 : kinds.some((kind) => BRINGS[kind] === part),
  );
};

const NEEDS = 3;
/** Three who ask, each for something else, and what the book lacks before anything else. */
export function deal(
  kept: Kept,
  step: number,
  rng: RngFunction,
  fixed: readonly Need[] = [],
): Need[] {
  const { month, dark } = YEAR[step]!;
  const about = aboutIn(month, dark);
  const options = KINDS.flatMap((kind) =>
    about
      .filter(({ id }) => canPlay(kind, id, step))
      .map(({ id }) => {
        const lastKind = kept.last.findIndex((one) => one.kind === kind);
        const lastWho = kept.last.findIndex((one) => one.id === id);
        return {
          id,
          kind,
          weight:
            (brings(kept, { id, kind }) ? 100 : 0) +
            (OWN.includes(kind) && !kept.helps[kind] ? 35 : 0) -
            (lastKind < 0 ? 0 : Math.max(0, 40 - lastKind * 12)) -
            (lastWho < 0 ? 0 : Math.max(0, 40 - lastWho * 6)) +
            rng() * 30,
        };
      }),
  ).sort((a, b) => b.weight - a.weight);
  const needs: Need[] = [...fixed];
  const free = ({ id }: Need) => !needs.some((one) => one.id === id);
  const other = ({ kind }: Need) => !needs.some((one) => one.kind === kind);
  const led = ({ kind }: Need) =>
    !LEADS.includes(kind) || !needs.some((one) => LEADS.includes(one.kind));
  // Three kinds when there are three; else a kind comes again with another animal.
  for (const rule of [(one: Need) => other(one) && led(one), other, led, () => true])
    for (const { id, kind } of options)
      if (needs.length < NEEDS && free({ id, kind }) && rule({ id, kind }))
        needs.push({ id, kind });
  return needs;
}

/** The forest as it opens: where it was left, or on the first visit where the real year is. */
export function opened(kept: Kept, month: number, dark: boolean, rng: RngFunction): Kept {
  const known = kept.step !== undefined;
  const step = kept.step ?? stepAt(month, dark);
  if (known) return kept.needs.length === NEEDS ? kept : { ...kept, needs: deal(kept, step, rng) };
  // The first of all is a trail of an animal that is easy to tell.
  const easy = ['rabbit', 'moose', 'fox', 'capercaillie', 'roe-deer', 'lynx'].find((id) =>
    isAbout(id, step),
  )!;
  return { ...kept, step, needs: deal(kept, step, rng, [{ id: easy, kind: 'tracks' }]) };
}

/** The book and the forest after a help that was played to its end, however it went. */
export function helped(kept: Kept, need: Need, alsoFound: readonly string[] = []): Kept {
  const part = brings(kept, need);
  const book = { ...kept.book };
  const add = (id: string, one: Part) => {
    if (!lives(book[id], one)) book[id] = [...(book[id] ?? []), one];
  };
  if (part) add(need.id, part);
  for (const id of alsoFound) add(id, 'fact');
  return {
    ...kept,
    book,
    helps: { ...kept.helps, [need.kind]: (kept.helps[need.kind] ?? 0) + 1 },
    last: [{ id: need.id, kind: need.kind }, ...kept.last].slice(0, 9),
    met: [...new Set([...kept.met, need.id, ...alsoFound])],
    needs: kept.needs.map((one) =>
      one.id === need.id && one.kind === need.kind ? { ...one, done: true } : one,
    ),
  };
}

export const allHelped = ({ needs }: Kept): boolean =>
  needs.length > 0 && needs.every(({ done }) => done);

/** It grows dark, or the next season's day comes. */
export function movedOn(kept: Kept, rng: RngFunction): Kept {
  const step = ((kept.step ?? 0) + 1) % YEAR.length;
  return { ...kept, step, needs: deal(kept, step, rng) };
}

type Raw = Readonly<Record<string, unknown>>;
const isRaw = (one: unknown): one is Raw =>
  typeof one === 'object' && one !== null && !Array.isArray(one);
const list = (one: unknown): readonly unknown[] => (Array.isArray(one) ? one : []);
const parse = (text: string | null): Raw => {
  try {
    const one: unknown = JSON.parse(text ?? '{}');
    return isRaw(one) ? one : {};
  } catch {
    return {};
  }
};
const count = (one: unknown): number =>
  typeof one === 'number' && Number.isFinite(one) ? Math.max(0, Math.floor(one)) : 0;

/** What the browser kept, or what the draft before this one did; a field that makes no sense is left out alone. */
export function readKept(now: string | null, before: string | null): Kept {
  const raw = parse(now ?? before);
  const known = new Set(CAST.map(({ id }) => id));
  const isId = (one: unknown): one is string => typeof one === 'string' && known.has(one);
  const needsOf = (some: unknown): Need[] =>
    list(some).flatMap((one) => {
      if (!isRaw(one) || !isId(one.id)) return [];
      const kind = KINDS.find((it) => it === one.kind);
      return kind ? [{ id: one.id, kind, ...(one.done === true && { done: true }) }] : [];
    });
  const book: Record<string, readonly Part[]> = {};
  if (isRaw(raw.book))
    for (const [id, parts] of Object.entries(raw.book))
      if (isId(id)) book[id] = PARTS.filter((part) => list(parts).includes(part));
  const helps: Partial<Record<Kind, number>> = {};
  for (const kind of KINDS)
    if (isRaw(raw.helps) && count(raw.helps[kind]) > 0) helps[kind] = count(raw.helps[kind]);
  const step = raw.step;
  return {
    ...(typeof step === 'number' && YEAR[step] !== undefined && { step }),
    needs: needsOf(raw.needs),
    book,
    helps,
    last: needsOf(raw.last),
    met: list(raw.met).filter(isId),
    lately: list(raw.lately).filter(isId),
    oaks: Math.min(12, count(raw.oaks)),
    lodge: raw.lodge === true,
  };
}
