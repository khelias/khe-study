import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../../stores/gameStore';
import { en } from '../../i18n/locales/en';
import { et } from '../../i18n/locales/et';
import { getMechanicIdForGame, GAME_CONFIG } from '../data';
import { PATH_CANDIDATES } from '../pathCandidates';
import { pickPath } from '../../meta/path';
import { startLevel } from '../startLevels';
import { createRng } from '../../engine/rng';
import { gameRegistry } from '../registry';
import '../registrations';
import type { BattleLearnProblem } from '../../types/game';

const store = () => useGameStore.getState();
const levels = (game: string) => store().getLevelProgress(game);

describe('where a child begins', () => {
  beforeEach(() => {
    store().resetGame();
    store().setActiveLearner(store().addLearner({ displayName: 'x' }));
  });

  it('is level 1 for the small ones and for whom no age is known, and no lower as they grow', () => {
    for (const game of Object.keys(GAME_CONFIG)) {
      expect([undefined, 4, 6].map((age) => startLevel(game, age))).toEqual([1, 1, 1]);
      const starts = [6, 7, 8, 9, 10].map((age) => startLevel(game, age));
      expect(starts).toEqual([...starts].sort((a, b) => a - b));
    }
  });

  it('raises games played so far and games not played yet, and lowers none', () => {
    store().recordMechanicLevelUp('unit_conversion', 2);
    store().recordMechanicLevelUp('pattern', 12);
    store().setLearnerAge(9);
    expect(levels('unit_conversion')).toMatchObject({ level: 9, highestLevel: 9 });
    expect(levels('time_match')).toMatchObject({ level: 9, highestLevel: 9 });
    expect(levels('pattern')).toMatchObject({ level: 12, highestLevel: 12 });
    // The six snakes are one mechanic.
    expect(levels('addition_big_snake').level).toBe(startLevel('math_snake', 9));
  });

  it('leaves every lower level open, and a lower pick keeps the highest', () => {
    store().setLearnerAge(9);
    store().setLevel('time_match', 2);
    expect(levels('time_match')).toMatchObject({ level: 2, highestLevel: 9 });
    store().setMechanicVariant('picture_pairs', 'emoji_only');
    expect(levels('picture_pairs').level).toBe(startLevel('picture_pairs', 9));
  });

  it('begins a game played before at a start that is raised later, once', () => {
    store().recordMechanicLevelUp('unit_conversion', 2);
    store().setLearnerAge(7);
    expect(levels('unit_conversion').level).toBe(3);
    store().setLevel('unit_conversion', 1);
    expect(levels('unit_conversion')).toMatchObject({ level: 1, highestLevel: 3 });
    store().setLearnerAge(8);
    expect(levels('unit_conversion')).toMatchObject({ level: 5, highestLevel: 5 });
  });

  it("leaves outgrown games out of today's path, unless a parent asks for them", () => {
    const days = Array.from({ length: 60 }, (_, i) => `2026-01-${i}`);
    const learner = { id: 'x', ageHint: 9, skills: {}, focus: null, lastDays: {} };
    const picked = (more: object) =>
      new Set(days.flatMap((day) => pickPath({ ...learner, ...more }, PATH_CANDIDATES, day)));
    expect(picked({ ageHint: 7 })).toContain('letter_match');
    expect(picked({})).not.toContain('letter_match');
    const skillId = PATH_CANDIDATES.find((c) => c.gameId === 'letter_match')!.skillIds[0]!;
    expect(picked({ focus: { kind: 'skill', skillId } })).toContain('letter_match');
  });

  it('has the same news in both languages, for games there are, in the order of levels', () => {
    const shape = (news: object) =>
      Object.entries(news).map(([id, byLevel]) => [id, Object.keys(byLevel as object)]);
    expect(shape(en.news)).toEqual(shape(et.news));
    const games = Object.keys(GAME_CONFIG);
    const known = new Set([...games, ...games.map(getMechanicIdForGame)]);
    for (const [id = ''] of shape(et.news)) expect(known).toContain(String(id).split(':')[0]);
  });

  it('deals something else at every level that has news', () => {
    // What a leaf or a snake meets is not in the deal; their own tests hold those levels.
    const onTheWay: Record<string, readonly number[]> = {
      word_cascade: [3, 4, 7, 8, 9, 11, 13, 15, 17, 19],
      word_cascade_long: [3, 4, 7, 8, 9, 11, 15, 17, 19],
      math_snake: [5, 6, 7, 9, 11, 19],
      star_mapper: [3, 5, 9],
    };
    const dealt = (game: string, level: number, variant?: string) => {
      const { generator, contentPackId } = gameRegistry.get(game)!;
      return Array.from({ length: 12 }, (_, seed) => {
        const deal = generator(level, createRng(seed * 7919 + 13), { contentPackId, variant });
        return JSON.stringify({ ...deal, uid: 0, level: 0, pace: 0, seed: 0 });
      }).join();
    };
    const same: string[] = [];
    for (const [id, byLevel] of Object.entries(et.news)) {
      const [mechanic = '', variant] = id.split(':');
      const game = Object.keys(GAME_CONFIG).find(
        (one) => one === mechanic || getMechanicIdForGame(one) === mechanic,
      )!;
      for (const level of Object.keys(byLevel).map(Number)) {
        if (onTheWay[id]?.includes(level)) continue;
        if (dealt(game, level, variant) === dealt(game, level - 1, variant))
          same.push(`${id} ${level}`);
      }
    }
    expect(same).toEqual([]);
  }, 30_000);

  it('tells of the ships and the mist that each game of ships has', () => {
    for (const id of [
      'battlelearn',
      'battlelearn_multiplication',
      'battlelearn_multiplication_1_5',
    ]) {
      const { generator, contentPackId } = gameRegistry.get(id)!;
      const at = (level: number) => {
        const deal = generator(level, createRng(5), { contentPackId }) as BattleLearnProblem;
        return [deal.gridSize, deal.ships.length];
      };
      const byLevel: Record<number, string> = et.news[id as 'battlelearn'];
      for (let level = 2; level <= 20; level++) {
        const changes = String(at(level)) !== String(at(level - 1));
        expect(/laev|udu/.test(byLevel[level] ?? ''), `${id} ${level}`).toBe(changes);
      }
    }
  });
});
