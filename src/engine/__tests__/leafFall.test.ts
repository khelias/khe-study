import { describe, expect, it } from 'vitest';
import '../../games/registrations';
import { gameRegistry } from '../../games/registry';
import { leadSquirrel } from '../../test/fallPlayer';
import type { WordCascadeProblem } from '../../types/game';
import {
  FALL_WORDS,
  freshFall,
  hidesLength,
  isBackwards,
  leafX,
  lettersIn,
  MOUTH,
  nextLetter,
  refitFall,
  sameLetter,
  seesNext,
  seesWord,
  stepFall,
  swingAt,
  type Fall,
  type FallHappening,
} from '../leafFall';
import { metBefore } from '../../test/metBefore';
import { createRng } from '../rng';

const PHONE = { width: 390, height: 560 };
const LOW = { width: 900, height: 330 };
const DT = 1 / 30;

const deal = (level: number, seed = 1, id = 'word_cascade') =>
  gameRegistry.get(id)!.generator(level, createRng(seed)) as WordCascadeProblem;

function playOut(problem: WordCascadeProblem, field: typeof PHONE) {
  const rng = createRng(problem.seed);
  const world = freshFall(problem, { ...field });
  const happened: FallHappening[] = [];
  let seconds = 0;
  for (; seconds < 400 && !(world.over && world.rest <= 0); seconds += DT) {
    happened.push(...stepFall(world, problem, DT, leadSquirrel(world, problem), rng));
  }
  return { world, happened, seconds };
}
const count = (happened: FallHappening[], what: FallHappening['what']) =>
  happened.filter((one) => one.what === what).length;

/** A world in which one leaf is just over the basket. */
function withLeaf(problem: WordCascadeProblem, letter: string, aside = 0): Fall {
  const world = freshFall(problem, { ...PHONE });
  Object.assign(world, { look: 0, nextLeaf: 99, nextChestnut: 99, led: true });
  world.leaves = [{ id: 90, letter, lane: world.x + aside, y: PHONE.height - MOUTH - 2, tint: 0 }];
  return world;
}

describe('a round of Sõnakosk', () => {
  it('can be played to its end at every level, on a phone and on a low screen', () => {
    for (const id of ['word_cascade', 'word_cascade_long']) {
      for (const level of [1, 3, 5, 8, 11, 14, 17, 20]) {
        for (const field of [PHONE, LOW]) {
          const { happened, seconds, world } = playOut(deal(level, level, id), field);
          const where = `${id} ${level} ${field.width}`;
          expect(world.over, where).toBe(true);
          expect(count(happened, 'done'), where).toBe(FALL_WORDS);
          expect(count(happened, 'wrong'), where).toBeLessThanOrEqual(2);
          expect(seconds, where).toBeLessThan(id === 'word_cascade' ? 130 : 190);
        }
      }
    }
  }, 30_000);

  it('brings what the news tell of: a hidden length, a storm, swinging leaves, more chestnuts', () => {
    expect([12, 13].map(hidesLength)).toEqual([false, true]);
    expect([16, 17].map((level) => swingAt(level) > 20)).toEqual([false, true]);
    /** How far aside the wind carries a leaf. */
    const reach = (level: number) => {
      const world = freshFall(deal(level), { ...PHONE });
      const leaf = { id: 1, letter: 'A', lane: 195, y: 0, tint: 0 };
      const xs = Array.from({ length: 200 }, (_, i) =>
        leafX(level, { ...world, time: i / 10 }, leaf),
      );
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(reach(2)).toBeLessThan(reach(3));
    expect(reach(14)).toBeLessThan(reach(15));
  });

  it('deals words the child has not met lately, as long as there are any', () => {
    for (const id of ['word_cascade', 'word_cascade_long']) {
      const { generator } = gameRegistry.get(id)!;
      let met: string[] = [];
      for (let round = 0; round < 3; round++) {
        const problem = generator(1, createRng(round), {
          rested: metBefore(...met),
        }) as WordCascadeProblem;
        const words = problem.words.map(({ word }) => word.toUpperCase());
        if (round < 2) expect(words.some((word) => met.includes(word))).toBe(false);
        met = [...words, ...met];
      }
    }
  });

  it('deals five different words, longer as the level rises', () => {
    const longest = (level: number) =>
      Math.max(...deal(level).words.map(({ word }) => Array.from(word).length));
    for (let level = 1; level <= 20; level++) {
      const { words } = deal(level, level);
      expect(new Set(words.map(({ word }) => word)).size).toBe(FALL_WORDS);
      for (const { word, given } of deal(level, level, 'word_cascade_long').words) {
        expect(word.length - given.length).toBeGreaterThanOrEqual(4);
      }
    }
    expect(longest(1)).toBeLessThan(longest(12));
  });
});

describe('what falls into the basket', () => {
  const problem = deal(1);
  const needed = problem.words[0]!.word[0]!;
  const other = [...problem.letters].find((one) => !sameLetter(one, needed))!;
  const next = (world: Fall) => stepFall(world, problem, DT, null, createRng(1));

  it('takes the needed letter, and a wrong one costs an answer', () => {
    const right = withLeaf(problem, needed);
    expect(next(right)).toEqual([{ what: 'catch', letter: needed }]);
    expect(lettersIn(problem, right)[0]).toBe(needed);
    const wrong = withLeaf(problem, other);
    expect(next(wrong)).toEqual([{ what: 'wrong', letter: other }]);
    expect(wrong).toMatchObject({ caught: 0, missed: true });
  });

  it('takes nothing wrong before the child has led the squirrel', () => {
    for (const letter of [other, '']) {
      const world = Object.assign(withLeaf(problem, letter), { led: false });
      expect(next(world)).toEqual([]);
    }
    const right = Object.assign(withLeaf(problem, needed), { led: false });
    expect(next(right)).toEqual([{ what: 'catch', letter: needed }]);
    const led = Object.assign(withLeaf(problem, other), { led: false });
    expect(stepFall(led, problem, DT, { to: led.x }, createRng(1))).toEqual([
      { what: 'wrong', letter: other },
    ]);
  });

  it('lets a right leaf in from further aside than a wrong one', () => {
    expect(next(withLeaf(problem, needed, 42))).toHaveLength(1);
    expect(next(withLeaf(problem, other, 42))).toEqual([]);
  });

  it('is made dizzy by a chestnut, which costs no answer', () => {
    const world = withLeaf(problem, '');
    expect(next(world)).toEqual([{ what: 'prick' }]);
    const { x } = world;
    stepFall(world, problem, DT, { to: 0 }, createRng(1));
    expect(world.x).toBe(x);
  });

  it('goes past when nobody catches it, and the letter comes again', () => {
    const world = withLeaf(problem, needed, 150);
    world.nextLeaf = 0;
    const rng = createRng(3);
    let again = 0;
    for (let s = 0; s < 6; s += DT) {
      stepFall(world, problem, DT, { to: 0 }, rng);
      again += world.leaves.some(({ id, letter }) => id !== 90 && sameLetter(letter, needed))
        ? 1
        : 0;
    }
    expect(again).toBeGreaterThan(0);
  });
});

describe('what a level shows', () => {
  it('shows the word always, then for a look, then never but its first letter', () => {
    const seen = (level: number, look = 0) => {
      const problem = deal(level);
      const world = { ...freshFall(problem, PHONE), look };
      return [seesWord(problem, world), seesNext(problem, world)];
    };
    expect(seen(1)).toEqual([true, false]);
    expect(seen(4, 2)).toEqual([true, false]);
    expect(seen(4)).toEqual([false, false]);
    expect(seen(8, 2)).toEqual([false, true]);
  });

  it('takes every other word from its end from level 11 on', () => {
    const problem = deal(12);
    const world = { ...freshFall(problem, PHONE), word: 1 };
    expect(isBackwards(12, 1)).toBe(true);
    expect(nextLetter(problem, world)).toBe(problem.words[1]!.word.slice(-1));
  });

  it('sends a magpie after a needed letter from level 9 on', () => {
    const { happened } = playOut(deal(10, 2), LOW);
    expect(count(happened, 'bird')).toBeGreaterThan(0);
    expect(count(playOut(deal(8, 2), LOW).happened, 'bird')).toBe(0);
  });
});

it('keeps every leaf within a screen that has turned', () => {
  const problem = deal(16);
  const world = freshFall(problem, { ...PHONE });
  const rng = createRng(2);
  for (let s = 0; s < 8; s += DT) stepFall(world, problem, DT, null, rng);
  refitFall(world, { ...LOW });
  for (const leaf of world.leaves) {
    expect(leafX(16, world, leaf)).toBeGreaterThan(0);
    expect(leafX(16, world, leaf)).toBeLessThan(LOW.width);
    expect(leaf.y).toBeLessThan(LOW.height + 31);
  }
});
