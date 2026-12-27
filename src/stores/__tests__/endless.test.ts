import { beforeEach, describe, expect, it } from 'vitest';
import { createRng } from '../../engine/rng';
import { factAt, pairOf, startRace, answerFact, runOn, STUMBLE_S } from '../../engine/race';
import { hasEndless } from '../../games/registry';
import '../../games/registrations';
import { everyThing } from '../../meta/__tests__/full';
import { FULL_CAMPS_STARS } from '../../meta/camps';
import { GUESTS } from '../../meta/guests';
import { nextAfterRound } from '../../meta/path';
import { bestOf } from '../../meta/records';
import { missedBefore } from '../../games/factDrill/useRace';
import type { FactDrillProblem, MathSnakeProblem, WordCascadeProblem } from '../../types/game';
import { countAsRound } from '../../hooks/useRoundFlow';
import { endlessUrl } from '../../utils/gameSlug';
import { dealEndless, dealProblem } from '../dealing';
import { useGameStore } from '../gameStore';
import { usePlaySessionStore } from '../playSessionStore';

const session = () => usePlaySessionStore.getState();

beforeEach(() => {
  useGameStore.getState().resetGame();
  session().resetSessionState();
});

describe('an endless game', () => {
  it('has no goal to reach, only lives to lose', () => {
    session().startGame('addition_snake', { endless: true });
    for (let i = 0; i < 50; i++) session().recordRoundAnswer(true);
    expect(session().round?.status).toBe('playing');
    for (let i = 0; i < 3; i++) session().loseRoundLife();
    expect(session().round?.status).toBe('lost');
  });

  it('keeps the best points per game and starts the next one from none', () => {
    session().startGame('addition_snake', { endless: true });
    session().climbOn(true);
    session().climbOn(true);
    const { points } = session().climb!;
    const best = (id: string) => bestOf(useGameStore.getState().activeLearnerProfile, 'climb', id);
    expect(best('addition_snake')).toBe(points);
    expect(best('word_cascade')).toBe(0);
    session().startNextRound(null);
    expect(session().climb?.points).toBe(0);
    expect(session().best?.before).toBe(points);
  });

  it("does not touch the usual rounds' longest snake", () => {
    session().startGame('addition_snake', { endless: true });
    session().noteRecord(60);
    expect(useGameStore.getState().activeLearnerProfile.meta.stats.maxSnakeLength || 0).toBe(0);
  });

  it('is another round than the usual one of the same game', () => {
    session().startGame('addition_snake', { endless: true });
    session().setProblem(dealEndless(null, 'addition_snake', 1, createRng(1)));
    session().recordRoundAnswer(true);
    session().climbOn(true);
    session().keep('round', session().problem!.uid, {});
    session().returnToMenu();
    expect(session().startGame('addition_snake')).toBe(false);
    expect(session().climb).toBeNull();
    expect(session().startGame('addition_snake', { endless: true })).toBe(true);
    expect(session().climb?.right).toBe(1);
  });

  it('is there for the snake, the falling words and the race', () => {
    const ids = ['addition_snake', 'word_cascade', 'division_fact_drill_1_10', 'pattern'];
    expect(ids.map(hasEndless)).toEqual([true, true, true, false]);
  });
});

describe('its next task', () => {
  it('is added to the snake at the level asked for', () => {
    const rng = createRng(3);
    const first = dealEndless(null, 'addition_snake', 1, rng) as MathSnakeProblem;
    expect(first.tasks).toHaveLength(1);
    const more = dealEndless(first, 'addition_snake', 8, rng) as MathSnakeProblem;
    expect(more.uid).toBe(first.uid);
    expect(more.tasks[0]).toBe(first.tasks[0]);
    expect(more.tasks).toHaveLength(2);
  });

  it('is a word with a level of its own', () => {
    const rng = createRng(3);
    const first = dealEndless(null, 'word_cascade', 1, rng) as WordCascadeProblem;
    const more = dealEndless(first, 'word_cascade', 9, rng) as WordCascadeProblem;
    expect(more.words.map(({ level }) => level)).toEqual([1, 9]);
    expect(more.words[1]!.word.length).toBeGreaterThan(more.words[0]!.word.length);
  });
});

describe('the race without a rival', () => {
  const problem = (id: string) => dealProblem(id, 1, createRng(5)) as FactDrillProblem;

  it.each([
    ['addition_fact_drill_within_20', 5, 20],
    ['subtraction_fact_drill_within_20', 5, 20],
    ['multiplication_fact_drill_1_10', 20, 100],
    ['division_fact_drill_1_10', 20, 100],
  ])('%s asks small numbers at level 1 and larger ones later', (id, low, high) => {
    const rng = createRng(7);
    const largest = (level: number) =>
      Math.max(
        ...Array.from({ length: 60 }, () => {
          const { factorA, answer } = factAt(problem(id), level, new Set(), rng);
          return Math.max(factorA, answer);
        }),
      );
    expect(largest(1)).toBeLessThanOrEqual(id.includes('drill_1_10') ? 100 : low);
    expect(largest(20)).toBeGreaterThan(low);
    expect(largest(20)).toBeLessThanOrEqual(high);
  });

  it.each(['multiplication_fact_drill_1_5', 'division_fact_drill_1_5'])(
    '%s asks only the numbers its description names, at every level',
    (id) => {
      const rng = createRng(4);
      for (let level = 1; level <= 20; level++)
        for (let i = 0; i < 20; i++) {
          const key = pairOf(factAt(problem(id), level, new Set(), rng));
          expect(key).toMatch(/^[2-5]x[2-5]$/);
        }
    },
  );

  it('is neither won nor lost by time, and a missed sum comes back marked as such', () => {
    const rng = createRng(9);
    const fact = problem('addition_fact_drill_within_20');
    let race = startRace(fact, null, rng);
    race = answerFact(race, fact.answer + 1, rng, { level: () => 3 });
    race = runOn(race, STUMBLE_S, rng, { level: () => 3 });
    const asked = [race];
    for (let i = 0; i < 3; i++) {
      race = answerFact(race, race.fact.answer, rng, { level: () => 3 });
      asked.push(race);
    }
    expect(asked.filter(({ again }) => again).map((one) => one.fact)).toEqual([fact]);
    expect(runOn(race, 1000, rng).seconds).toBe(0);
  });
});

describe('a usual race', () => {
  it.each([
    'addition_fact_drill_within_20',
    'subtraction_fact_drill_within_20',
    'division_fact_drill_1_10',
    'multiplication_fact_drill_1_10',
  ])('%s asks again what was missed on an earlier day, and not what was missed today', (id) => {
    const learner = useGameStore.getState().activeLearnerProfile;
    const yesterday = Date.now() - 26 * 3_600_000;
    const seen = {
      [id]: {
        '3x4': { at: yesterday, missed: yesterday },
        '2x5': { at: Date.now(), missed: Date.now() },
        '2x3': { at: yesterday },
      },
    };
    useGameStore.setState({ activeLearnerProfile: { ...learner, seen } });
    const rng = createRng(2);
    const asked = dealProblem(id, 1, rng) as FactDrillProblem;
    const missed = missedBefore(id, asked, rng);
    expect(missed.map(pairOf)).toEqual(['3x4']);
    let race = startRace(asked, 0, rng, missed);
    race = answerFact(race, race.fact.answer, rng);
    expect(pairOf(race.fact)).toBe('3x4');
  });
});

describe('its place on the path to the camp', () => {
  const slots = () => useGameStore.getState().activeLearnerProfile.meta.path!.slots;
  const waiting = () =>
    useGameStore
      .getState()
      .ensurePath()
      .slots.find((one) => !one.free)!.gameId;

  it('is filled while the game goes on, once', () => {
    const gameId = waiting();
    session().startGame(gameId, { endless: true });
    countAsRound();
    expect(session().round?.status).toBe('playing');
    expect(session().pathResult).toEqual({ brings: null });
    // The food too, should the child leave before the end.
    expect(useGameStore.getState().activeLearnerProfile.food.length).toBeGreaterThan(0);
    countAsRound();
    expect(slots().filter(({ done }) => done)).toHaveLength(1);
  });

  it('is the free one when it was begun for that, and the end screen keeps it until then', () => {
    const profile = useGameStore.getState().activeLearnerProfile;
    const path = useGameStore.getState().ensurePath();
    const free = { ...path, slots: path.slots.map((s, i) => (i === 2 ? { ...s, free: true } : s)) };
    useGameStore.setState({
      activeLearnerProfile: { ...profile, meta: { ...profile.meta, path: free as typeof path } },
    });
    session().startGame('division_fact_drill_1_10', { endless: true, pathSlot: 2 });
    const round = { path: free as typeof path, pathSlot: 2, reached: false, pathDone: false };
    expect(nextAfterRound({ ...round, filled: false })).toEqual({ kind: 'again', pathSlot: 2 });
    countAsRound();
    expect(slots()[2]).toMatchObject({ done: true, gameId: 'division_fact_drill_1_10' });
  });

  it('brings the stars of a finished path at once when every camp and guest is there', () => {
    const path = useGameStore.getState().ensurePath();
    const [last, ...rest] = path.slots;
    const learner = useGameStore.getState().activeLearnerProfile;
    const rich = {
      ...learner,
      camps: { ...learner.camps, things: everyThing, sets: 60, at: 3 },
      guests: { here: [...GUESTS], owed: 0 },
      meta: {
        ...learner.meta,
        path: { ...path, slots: [last!, ...rest.map((s) => ({ ...s, done: true }))] },
      },
    };
    useGameStore.setState({ learners: [rich], activeLearnerProfile: rich });
    const before = rich.meta.stars;
    session().startGame(last!.gameId, { endless: true, pathSlot: 0 });
    countAsRound();
    expect(session().pathResult).toEqual({ brings: 'stars' });
    expect(useGameStore.getState().activeLearnerProfile.meta.stars).toBe(before + FULL_CAMPS_STARS);
  });

  it('is told of once, not again in a game that was left and taken up', () => {
    const gameId = 'addition_snake';
    session().startGame(gameId, { endless: true });
    session().setProblem(dealEndless(null, gameId, 1, createRng(1)));
    session().recordRoundAnswer(true);
    session().notePath({ brings: 'pick' });
    session().keep('round', session().problem!.uid, {});
    session().returnToMenu();
    expect(session().startGame(gameId, { endless: true })).toBe(true);
    expect(session().pathResult).toBeNull();
  });

  it('is not filled by a game that does not wait there', () => {
    const path = useGameStore.getState().ensurePath();
    session().startGame('division_fact_drill_1_10', { endless: true });
    expect(path.slots.some((one) => one.gameId === 'division_fact_drill_1_10')).toBe(false);
    countAsRound();
    expect(session().pathResult).toBeNull();
  });

  it('is kept when the child changes to the endless game from the menu', () => {
    expect(endlessUrl('addition_snake', true, 2)).toBe('/games/addition-snake?endless&path=2');
    expect(endlessUrl('addition_snake', false)).toBe('/games/addition-snake');
  });
});
