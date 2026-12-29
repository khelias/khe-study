/**
 * Who asks for help in the forest, with what, and what the book gets for it. The forest goes through
 * its year by the child's own helps: three by day, three in the dark, and then the next season.
 */
import {
  KINDS,
  stepAt,
  YEAR,
  type Forest,
  type ForestAnimal,
  type Kind,
  type Need,
  type Part,
} from '../../engine/ownForest';
import type { RngFunction } from '../../types/game';
import { callsIn } from './calls';
import { aboutIn, CAST } from './cast';
import { dietOf } from './foods';
import { hasTrail, partsOf } from './pages';
import { drawnYoung } from './pictures';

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

/**
 * How hard a help of this kind is, from 1 to 6: its first go is the easiest, and then it goes by the
 * learner's level, and one step up once it has been played twice.
 */
export const levelOf = ({ helps }: Forest, kind: Kind, level: number): number => {
  const played = helps[kind] ?? 0;
  if (played === 0) return 1;
  return Math.min(6, 1 + Math.floor((level - 1) / 3) + (played < 2 ? 0 : 1));
};

const lives = (parts: readonly Part[] | undefined, part: Part) => parts?.includes(part) ?? false;
export const hasPart = ({ book }: Forest, id: ForestAnimal, part: Part): boolean =>
  lives(book[id], part);

export const canPlay = (kind: Kind, id: ForestAnimal, step: number): boolean => {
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
export function brings(forest: Forest, { kind, id }: Need): Part | null {
  const part = BRINGS[kind];
  if (partsOf(id).includes(part) && !hasPart(forest, id, part)) return part;
  return hasPart(forest, id, 'fact') ? null : 'fact';
}

const isAbout = (id: ForestAnimal, step: number) => {
  const { month, dark } = YEAR[step]!;
  return aboutIn(month, dark).some((one) => one.id === id);
};
const findWinnable = (id: ForestAnimal): readonly Part[] => {
  const kinds = KINDS.filter((kind) =>
    YEAR.some((_, step) => isAbout(id, step) && canPlay(kind, id, step)),
  );
  return partsOf(id).filter((part) =>
    part === 'fact' ? kinds.length > 0 : kinds.some((kind) => BRINGS[kind] === part),
  );
};
/** Every season is gone through for it, so it is worked out once. */
const found = new Map<ForestAnimal, readonly Part[]>();
/** The parts of a page that some game can bring; the others wait for one that does not exist yet. */
export const winnable = (id: ForestAnimal): readonly Part[] => {
  let parts = found.get(id);
  if (!parts) found.set(id, (parts = findWinnable(id)));
  return parts;
};

/** The parts that can be won by now, all told and won. */
export function countOf(forest: Forest): { won: number; all: number } {
  const parts = CAST.flatMap(({ id }) => winnable(id).map((part) => ({ id, part })));
  return {
    won: parts.filter(({ id, part }) => hasPart(forest, id, part)).length,
    all: parts.length,
  };
}

export const NEEDS = 3;
/**
 * Three who ask, each for something else, and what the book lacks before anything else. The riddles
 * are words alone, so one who does not read yet is asked none.
 */
export function deal(
  forest: Forest,
  step: number,
  rng: RngFunction,
  reads = true,
  fixed: readonly Need[] = [],
): Need[] {
  const { month, dark } = YEAR[step]!;
  const about = aboutIn(month, dark);
  const options = KINDS.filter((kind) => reads || kind !== 'riddle')
    .flatMap((kind) =>
      about
        .filter(({ id }) => canPlay(kind, id, step))
        .map(({ id }) => {
          const lastKind = forest.last.findIndex((one) => one.kind === kind);
          const lastWho = forest.last.findIndex((one) => one.id === id);
          return {
            id,
            kind,
            weight:
              (brings(forest, { id, kind }) ? 100 : 0) +
              (OWN.includes(kind) && !forest.helps[kind] ? 35 : 0) -
              (lastKind < 0 ? 0 : Math.max(0, 40 - lastKind * 12)) -
              (lastWho < 0 ? 0 : Math.max(0, 40 - lastWho * 6)) +
              rng() * 30,
          };
        }),
    )
    .sort((a, b) => b.weight - a.weight);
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

const EASY_TRAILS: readonly ForestAnimal[] = [
  'rabbit',
  'moose',
  'fox',
  'capercaillie',
  'roe-deer',
  'lynx',
];
/** The forest as it opens: where it was left, or on the first visit where the real year is. */
export function opened(
  forest: Forest,
  month: number,
  dark: boolean,
  rng: RngFunction,
  reads = true,
): Forest {
  const step = forest.step ?? stepAt(month, dark);
  if (isOpen(forest)) {
    // A help that is no more, as when an animal lost its voice, gives way to another.
    const stands = forest.needs.filter(({ kind, id, done }) => done || canPlay(kind, id, step));
    if (stands.length === forest.needs.length) return forest;
    return { ...forest, needs: deal(forest, step, rng, reads, stands) };
  }
  if (forest.step !== undefined) return { ...forest, needs: deal(forest, step, rng, reads) };
  // The first of all is a trail of an animal that is easy to tell.
  const easy = EASY_TRAILS.find((id) => isAbout(id, step))!;
  return { ...forest, step, needs: deal(forest, step, rng, reads, [{ id: easy, kind: 'tracks' }]) };
}

const metIn = (forest: Forest, ids: readonly ForestAnimal[]) => [
  ...new Set([...forest.met, ...ids]),
];
export const met = (forest: Forest, ids: readonly ForestAnimal[]): Forest =>
  ids.every((id) => forest.met.includes(id)) ? forest : { ...forest, met: metIn(forest, ids) };

/** The first thing new that a help brings to the book: the asker's, or of another it finds. */
export function gainOf(
  forest: Forest,
  need: Need,
  alsoFound: readonly ForestAnimal[] = [],
): { id: ForestAnimal; part: Part } | null {
  const part = brings(forest, need);
  if (part) return { id: need.id, part };
  const id = alsoFound.find((one) => !hasPart(forest, one, 'fact'));
  return id ? { id, part: 'fact' } : null;
}

/** The book and the forest after a help that was played to its end, however it went. */
export function helped(
  forest: Forest,
  need: Need,
  alsoFound: readonly ForestAnimal[] = [],
): Forest {
  const part = brings(forest, need);
  const book = { ...forest.book };
  const add = (id: ForestAnimal, one: Part) => {
    if (!lives(book[id], one)) book[id] = [...(book[id] ?? []), one];
  };
  if (part) add(need.id, part);
  for (const id of alsoFound) add(id, 'fact');
  return {
    ...forest,
    book,
    helps: { ...forest.helps, [need.kind]: (forest.helps[need.kind] ?? 0) + 1 },
    last: [{ id: need.id, kind: need.kind }, ...forest.last].slice(0, 9),
    met: metIn(forest, [need.id, ...alsoFound]),
    needs: forest.needs.map((one) =>
      one.id === need.id && one.kind === need.kind ? { ...one, done: true } : one,
    ),
  };
}

export const allHelped = ({ needs }: Forest): boolean =>
  needs.length > 0 && needs.every(({ done }) => done);

/** It grows dark, or the next season's day comes. */
export function movedOn(forest: Forest, rng: RngFunction, reads = true): Forest {
  const step = ((forest.step ?? 0) + 1) % YEAR.length;
  return { ...forest, step, needs: deal(forest, step, rng, reads) };
}

/** Whether it has been opened, with three who ask. */
export const isOpen = ({ step, needs }: Forest): boolean =>
  step !== undefined && needs.length === NEEDS;
