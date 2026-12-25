/**
 * Rounds played one after another, with the app closed between them: what a game asks comes back only
 * when there is nothing else, and what went wrong comes back the next day.
 */
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useGameEngine } from '../../hooks/useGameEngine';
import { pairsIn } from '../../engine/magpieMemory';
import { createRng } from '../../engine/rng';
import { localDay, readableFor, suitsStage } from '../../meta/path';
import type { ParentFocus } from '../../meta/types';
import { LANGUAGE_VOCABULARY_ET_PACK } from '../../curriculum/packs/language/vocabulary';
import type { SchoolStage } from '../../learner';
import { useGameStore } from '../../stores/gameStore';
import { PATH_CANDIDATES } from '../pathCandidates';
import { livingOf } from '../magpieMemory/pictures';
import { gameRegistry } from '../registry';
import '../registrations';

const HOUR = 60 * 60 * 1000;
const start = new Date(2026, 0, 5, 9).getTime();

/** The items of a round, each asked as the child comes to it. */
function playRound(gameId: string, level: number): string[] {
  const { result } = renderHook(() => useGameEngine());
  const entry = gameRegistry.get(gameId)!;
  const asked: string[] = [];
  const problems = entry.nextProblem || entry.round.size <= 1 ? 1 : entry.round.size;
  for (let i = 0; i < problems; i++) {
    vi.advanceTimersByTime(1000);
    const items = entry.itemsOf!(result.current.generateProblemForGame(gameId, level)!);
    useGameStore.getState().noteAsked(gameId, items);
    asked.push(...items.map((item) => item.toLowerCase()));
  }
  return asked;
}

/** As if the app was closed and opened: only what is stored comes along. */
const reopen = () => useGameStore.setState(JSON.parse(JSON.stringify(useGameStore.getState())));

beforeEach(() => {
  vi.useFakeTimers({ now: start });
  useGameStore.getState().resetGame();
});
afterEach(() => vi.useRealTimers());

describe('a game that deals from a pool', () => {
  const POOLS: readonly (readonly [string, number])[] = [
    ['word_builder', 1],
    ['word_builder', 7],
    ['word_builder', 9],
    ['word_builder', 19],
    ['syllable_builder', 1],
    ['syllable_builder', 17],
    ['letter_match', 3],
    ['letter_match', 9],
    ['letter_match', 15],
    ['star_mapper', 1],
    ['word_cascade_long', 1],
  ];

  it.each(POOLS)('%s at level %i asks all it has before anything comes again', (gameId, level) => {
    const seen = new Set<string>();
    const rounds = Array.from({ length: 24 }, () => {
      reopen();
      return playRound(gameId, level);
    });
    const pool = new Set(rounds.flat()).size;
    for (const item of rounds.flat()) {
      if (seen.size < pool)
        expect(seen, `${item} after ${seen.size} of ${pool}`).not.toContain(item);
      seen.add(item);
    }
    expect(pool).toBeGreaterThan(5);
  });

  it.each(POOLS)('%s at level %i asks a missed one the next day', (gameId, level) => {
    const missed = playRound(gameId, level)[1]!;
    vi.advanceTimersByTime(1000);
    useGameStore.getState().noteAnswer(gameId, missed, false);
    vi.advanceTimersByTime(24 * HOUR);
    expect(playRound(gameId, level)).toContain(missed);
  });
});

describe('Haraka mälumäng', () => {
  it('goes through all its words, but for the animals that are alive, before one comes again', () => {
    const alive = new Set(
      LANGUAGE_VOCABULARY_ET_PACK.items.filter(({ e }) => livingOf(e)).map(({ w }) => w),
    );
    const words = LANGUAGE_VOCABULARY_ET_PACK.items.length - alive.size;
    const seen = new Set<string>();
    while (seen.size < words - 60) {
      reopen();
      for (const item of playRound('picture_pairs', 9)) {
        if (alive.has(item.toUpperCase())) continue;
        expect(seen, `${item} after ${seen.size} of ${words}`).not.toContain(item);
        seen.add(item);
      }
    }
  });
});

describe('Haraka summad', () => {
  it('lays other sums on the board after a lost one', () => {
    for (let i = 0; i < 6; i++) playRound('memory_math', 3);
    const { result } = renderHook(() => useGameEngine());
    const problem = result.current.generateProblemForGame('memory_math', 3)!;
    if (problem.type !== 'memory_math') throw new Error('no sums');
    const [first, second] = problem.boards.map(pairsIn);
    expect(second!.filter((sum) => first!.includes(sum)).length).toBeLessThan(first!.length / 2);
  });
});

describe('every game that names what it asks', () => {
  const games = gameRegistry.getAll().filter((entry) => 'itemsOf' in entry);

  it.each(games.map(({ id }) => id))('%s repeats less than it would by chance', (gameId) => {
    const entry = gameRegistry.get(gameId)!;
    for (const level of [3, 9]) {
      useGameStore.getState().resetGame();
      const kept = new Set(Array.from({ length: 8 }, () => playRound(gameId, level)).flat());
      const problems = entry.nextProblem || entry.round.size <= 1 ? 8 : 8 * entry.round.size;
      const rng = createRng(7919 * level);
      const chance = new Set<string>();
      for (let i = 0; i < problems; i++) {
        const problem = entry.generator(level, rng, { contentPackId: entry.contentPackId });
        for (const item of entry.itemsOf!(problem)) chance.add(item.toLowerCase());
      }
      expect(kept.size, `level ${level}`).toBeGreaterThanOrEqual(chance.size);
    }
  });
});

/** Deals the next path and wins its rounds. */
function finishPath(now: number): string[] {
  const { ensurePath, completePathSlot } = useGameStore.getState();
  const games = ensurePath(now).slots.map(({ gameId }) => gameId);
  games.forEach((gameId, slot) => completePathSlot(slot, gameId, now));
  return games;
}

describe('fifteen paths in one day', () => {
  const day = (stage: SchoolStage, focus: ParentFocus | null): string[][] => {
    const { resetGame, setParentFocus, setSchoolStage } = useGameStore.getState();
    resetGame();
    setSchoolStage(stage);
    setParentFocus(focus, start);
    return Array.from({ length: 15 }, () => finishPath(start));
  };
  const candidate = (id: string) => PATH_CANDIDATES.find((c) => c.gameId === id)!;
  const sharesSkill = (a: string, b: string) =>
    candidate(a).skillIds.some((id) => candidate(b).skillIds.includes(id));

  it.each([0, 1, 2, 3, 4] as const)(
    'bring stage %i a game again only when no other may come',
    (stage) => {
      const suiting = readableFor(PATH_CANDIDATES, stage).filter((c) => suitsStage(c, stage));
      const free = new Set(suiting.filter((c) => !c.sums).map((c) => c.mechanicId));
      const played = new Set<string>();
      for (const path of day(stage, null)) {
        expect(new Set(path).size).toBe(3);
        expect(path.filter((id) => candidate(id).sums).length).toBeLessThanOrEqual(1);
        for (const id of path) {
          const { mechanicId, sums } = candidate(id);
          // A game with or without sums comes again once all of its kind have been.
          if (played.has(mechanicId))
            expect(
              suiting
                .filter((c) => !!c.sums === !!sums)
                .filter((c) => !played.has(c.mechanicId) && !path.includes(c.gameId))
                // One for a skill the path already practises has to wait.
                .filter((c) => !path.some((one) => sharesSkill(one, c.gameId)))
                // Another length of a game that is on the path is no other game.
                .filter((c) => !path.some((one) => candidate(one).mechanicId === c.mechanicId))
                .map((c) => c.gameId),
            ).toEqual([]);
        }
        path.forEach((id) => played.add(candidate(id).mechanicId));
      }
      for (const family of free) expect(played).toContain(family);
    },
  );

  it.each([0, 1, 2, 3, 4] as const)(
    'keep one game of a narrow focus in each at stage %i',
    (stage) => {
      const focus = { kind: 'skill', skillId: 'math.multiplication_1_to_5' } as const;
      const fits = (id: string) => candidate(id).skillIds.includes(focus.skillId);
      const [first, ...later] = day(stage, focus);
      const count = Math.min(2, PATH_CANDIDATES.filter((c) => fits(c.gameId)).length);
      expect(first!.filter(fits)).toHaveLength(count);
      for (const path of later) {
        expect(path.filter(fits)).toHaveLength(1);
        expect(new Set(path).size).toBe(3);
      }
      // The other two go on round the games without sums: none twice within the first three paths.
      const others = [first!, ...later]
        .slice(0, 3)
        .flat()
        .filter((id) => !fits(id));
      expect(new Set(others).size).toBe(others.length);
    },
  );
});

describe('the path over 30 days', () => {
  /** A path finished each day for 30 days, for a child who gets every fifth answer wrong. */
  const month = (stage: SchoolStage): string[][] => {
    const { recordSkillAttempt, resetGame, setSchoolStage } = useGameStore.getState();
    resetGame();
    setSchoolStage(stage);
    return Array.from({ length: 30 }, (_, i) => {
      reopen();
      const path = finishPath(start + i * 24 * HOUR);
      for (const gameId of path)
        for (let answer = 0; answer < 10; answer++)
          recordSkillAttempt(gameId, answer % 5 !== 0, 1000);
      return path;
    });
  };

  // Each has a path of its own, by a new learner's id.
  const learners = Array.from({ length: 12 }, (_, i) => i);
  it.each([1, 2, 3, 4] as const)('goes round every game that suits stage %i', (stage) => {
    const suiting = PATH_CANDIDATES.filter((c) => suitsStage(c, stage));
    const familyOf = new Map(suiting.map((c) => [c.gameId, c.mechanicId]));
    for (const _ of learners) {
      const days = month(stage);
      for (const [i, path] of days.entries()) {
        expect(new Set(path).size).toBe(3);
        for (const gameId of path) {
          expect(familyOf.has(gameId), gameId).toBe(true);
          expect(days[i - 1] ?? [], `day ${i}`).not.toContain(gameId);
        }
      }
      const families = days.flat().map((gameId) => familyOf.get(gameId));
      for (const family of new Set(familyOf.values()))
        expect(families.filter((one) => one === family).length, family).toBeGreaterThanOrEqual(2);
    }
  });

  it('keeps yesterday away when the stage or the focus changes the path of a day', () => {
    const { ensurePath, setSchoolStage, setParentFocus } = useGameStore.getState();
    const games = () =>
      useGameStore.getState().activeLearnerProfile.meta.path!.slots.map(({ gameId }) => gameId);
    const yesterday = finishPath(start);
    ensurePath(start + 24 * HOUR);
    vi.setSystemTime(start + 24 * HOUR);
    const today = games();
    setSchoolStage(4);
    setParentFocus({ kind: 'subject', subject: 'memory' });
    setParentFocus(null);
    for (const gameId of [...today, ...games()]) expect(yesterday).not.toContain(gameId);
    const { pathDays } = useGameStore.getState().activeLearnerProfile.meta;
    expect(new Set(Object.values(pathDays))).toEqual(new Set([localDay(start)]));
  });
});
