/**
 * Laying blocks on a log until they read as the answer: the rules Sõnameister, Silbimeister and
 * Tähedetektiiv share. Pure; `components/oak/useLaying.ts` keeps the time.
 */
import type { RngFunction } from '../types/game';
import { shuffle } from './rng';

/**
 * Shuffles blocks of which the first `count` make the answer, so that they do not lie spelled out
 * from left to right.
 */
export function shuffleApart<T>(
  blocks: readonly T[],
  count: number,
  textOf: (block: T) => string,
  rng: RngFunction,
): T[] {
  const isSpelled = (loose: readonly T[]) =>
    blocks.slice(0, count).every((block, i) => textOf(block) === textOf(loose[i]!));
  // Shuffled again rather than turned: a turn would make one layout twice as likely as the others,
  // and a child who always taps it would win without reading.
  let loose = shuffle([...blocks], rng);
  for (let tries = 0; tries < 20 && isSpelled(loose); tries++) loose = shuffle([...blocks], rng);
  if (isSpelled(loose)) loose.push(loose.shift()!);
  return loose;
}

/** From the wrong answer that lost the round to its end screen: the right one lies on the log meanwhile. */
export const OAK_LOST_MS = 3400;

export interface Block {
  id: string;
  text: string;
}

export interface Laying {
  /** What the log should read, a block to a place. */
  readonly parts: readonly string[];
  readonly blocks: readonly Block[];
  /** The block on each place of the log. */
  readonly places: readonly (string | null)[];
  /** Blocks that stay where they lie: given at the start, by a hint, or found right. */
  readonly fixed: readonly string[];
}

/** `given` are the places already filled when the task starts, each with a block of its own. */
export function startLaying(
  parts: readonly string[],
  loose: readonly Block[],
  given: readonly number[] = [],
): Laying {
  const rest = [...loose];
  const laid = new Map<number, Block>();
  for (const place of given) {
    const text = parts[place];
    if (text === undefined) continue;
    // The pool holds the whole word, so the given block comes out of it, in its own case if it can.
    const exact = rest.findIndex((block) => block.text === text);
    const at = exact === -1 ? rest.findIndex((block) => same(block.text, text)) : exact;
    if (at === -1) laid.set(place, { id: `given-${place}`, text });
    else laid.set(place, ...(rest.splice(at, 1) as [Block]));
  }
  return {
    parts,
    blocks: [...laid.values(), ...rest],
    places: parts.map((_, place) => laid.get(place)?.id ?? null),
    fixed: [...laid.values()].map((block) => block.id),
  };
}

const same = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

const textOf = (laying: Laying, id: string | null): string | undefined =>
  laying.blocks.find((block) => block.id === id)?.text;

const isRight = (laying: Laying, place: number): boolean => {
  const text = textOf(laying, laying.places[place] ?? null);
  const part = laying.parts[place];
  return text !== undefined && part !== undefined && same(text, part);
};

export const isLaid = (laying: Laying, id: string): boolean => laying.places.includes(id);

export const isFull = (laying: Laying): boolean => laying.places.every((id) => id !== null);

/** The blocks that lie on a wrong place. */
export const wrongBlocks = (laying: Laying): string[] =>
  laying.places.flatMap((id, place) => (id === null || isRight(laying, place) ? [] : [id]));

/** Puts a block on a place; what lay there takes the block's old place, or goes back to the grass. */
export function putOn(laying: Laying, id: string, place: number): Laying {
  const there = laying.places[place];
  if (there === undefined || there === id) return laying;
  if (laying.fixed.includes(id) || (there !== null && laying.fixed.includes(there))) return laying;
  const from = laying.places.indexOf(id);
  const places = [...laying.places];
  if (from !== -1) places[from] = there;
  places[place] = id;
  return { ...laying, places };
}

/** A tap: onto the first free place, or off the log again. */
export function tap(laying: Laying, id: string): Laying {
  if (isLaid(laying, id)) return takeOff(laying, id);
  const free = laying.places.indexOf(null);
  return free === -1 ? laying : putOn(laying, id, free);
}

export function takeOff(laying: Laying, id: string): Laying {
  if (laying.fixed.includes(id) || !isLaid(laying, id)) return laying;
  return { ...laying, places: laying.places.map((there) => (there === id ? null : there)) };
}

/** After a wrong try: what is right stays for good, the rest goes back. */
export function keepRight(laying: Laying): Laying {
  const wrong = wrongBlocks(laying);
  const places = laying.places.map((id) => (id !== null && wrong.includes(id) ? null : id));
  return { ...laying, places, fixed: places.filter((id) => id !== null) };
}

/**
 * The hint: the right block on the first place that is not right yet, also out of a wrong place, and
 * there it stays. Null when there is nothing to show, so no star is taken.
 */
export function revealNext(laying: Laying, gone: readonly string[] = []): Laying | null {
  const place = laying.parts.findIndex((_, i) => !isRight(laying, i));
  const part = laying.parts[place];
  if (part === undefined) return null;
  const usable = laying.blocks.filter(
    (block) =>
      same(block.text, part) && !laying.fixed.includes(block.id) && !gone.includes(block.id),
  );
  // One that lies loose before one that a child has laid, and never one already right.
  const block =
    usable.find((one) => !isLaid(laying, one.id)) ??
    usable.find((one) => !isRight(laying, laying.places.indexOf(one.id)));
  if (!block) return null;
  const cleared = takeOff(laying, laying.places[place] ?? '');
  const next = putOn(takeOff(cleared, block.id), block.id, place);
  return { ...next, fixed: [...next.fixed, block.id] };
}

/** The log as it should read, once the round is lost. */
export function layRight(laying: Laying): Laying {
  const next = revealNext(laying);
  return next ? layRight(next) : laying;
}

/** Loose blocks the answer has no use for. */
export function extraBlocks(laying: Laying): string[] {
  const needed = laying.parts.map((part) => part.toLowerCase());
  return laying.blocks.flatMap((block) => {
    const at = needed.indexOf(block.text.toLowerCase());
    if (at !== -1) {
      needed.splice(at, 1);
      return [];
    }
    return isLaid(laying, block.id) ? [] : [block.id];
  });
}
