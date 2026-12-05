import { describe, it, expect } from 'vitest';
import { ACHIEVEMENTS, CORE_GAME_TYPES_FOR_ALL_GAMES, checkAchievements } from '../achievements';
import { createTestStats } from '../../test/utils';

describe('ACHIEVEMENTS', () => {
  it('should have all required achievement properties', () => {
    Object.values(ACHIEVEMENTS).forEach((achievement) => {
      expect(achievement).toHaveProperty('id');
      expect(achievement).toHaveProperty('icon');
      expect(achievement).toHaveProperty('check');
      expect(typeof achievement.check).toBe('function');
    });
  });

  it('should have unique achievement IDs', () => {
    const ids = Object.values(ACHIEVEMENTS).map((a) => a.id);
    const uniqueIds = new Set(ids);

    expect(ids.length).toBe(uniqueIds.size);
  });
});

describe('checkAchievements', () => {
  it('should return empty array when no achievements are unlocked', () => {
    const stats = createTestStats();
    const unlocked: string[] = [];

    const newUnlocks = checkAchievements(stats, unlocked);

    expect(newUnlocks).toEqual([]);
  });

  it('should return first_game achievement when one game played', () => {
    const stats = createTestStats({ gamesPlayed: 1 });
    const unlocked: string[] = [];

    const newUnlocks = checkAchievements(stats, unlocked);

    expect(newUnlocks).toHaveLength(1);
    expect(newUnlocks[0]?.id).toBe('first_game');
  });

  it('should not return already unlocked achievements', () => {
    const stats = createTestStats({ gamesPlayed: 1 });
    const unlocked = ['first_game'];

    const newUnlocks = checkAchievements(stats, unlocked);

    expect(newUnlocks).toHaveLength(0);
  });

  it('should unlock perfect_5 with max streak of 5', () => {
    const stats = createTestStats({ maxStreak: 5 });
    const unlocked: string[] = [];

    const newUnlocks = checkAchievements(stats, unlocked);

    const perfect5 = newUnlocks.find((a) => a.id === 'perfect_5');
    expect(perfect5).toBeDefined();
  });

  it('should unlock word_master with word_builder level 5', () => {
    const stats = createTestStats({
      maxLevels: { word_builder: 5 },
    });
    const unlocked: string[] = [];

    const newUnlocks = checkAchievements(stats, unlocked);

    const wordMaster = newUnlocks.find((a) => a.id === 'word_master');
    expect(wordMaster).toBeDefined();
  });

  it('should unlock math_whiz with memory_math level 5', () => {
    const stats = createTestStats({
      maxLevels: { memory_math: 5 },
    });
    const unlocked: string[] = [];

    const newUnlocks = checkAchievements(stats, unlocked);

    const mathWhiz = newUnlocks.find((a) => a.id === 'math_whiz');
    expect(mathWhiz).toBeDefined();
  });

  it('should unlock pattern_pro with pattern level 5', () => {
    const stats = createTestStats({
      maxLevels: { pattern: 5 },
    });
    const unlocked: string[] = [];

    const newUnlocks = checkAchievements(stats, unlocked);

    const patternPro = newUnlocks.find((a) => a.id === 'pattern_pro');
    expect(patternPro).toBeDefined();
  });

  it('should unlock score_100 with 100 points', () => {
    const stats = createTestStats({ totalScore: 100 });
    const unlocked: string[] = [];

    const newUnlocks = checkAchievements(stats, unlocked);

    const score100 = newUnlocks.find((a) => a.id === 'score_100');
    expect(score100).toBeDefined();
  });

  it('should unlock score_500 with 500 points', () => {
    const stats = createTestStats({ totalScore: 500 });
    const unlocked: string[] = [];

    const newUnlocks = checkAchievements(stats, unlocked);

    const score500 = newUnlocks.find((a) => a.id === 'score_500');
    expect(score500).toBeDefined();
  });

  it('should unlock persistent with 10 games played', () => {
    const stats = createTestStats({ gamesPlayed: 10 });
    const unlocked: string[] = [];

    const newUnlocks = checkAchievements(stats, unlocked);

    const persistent = newUnlocks.find((a) => a.id === 'persistent');
    expect(persistent).toBeDefined();
  });

  it('should unlock all_games when all game types played', () => {
    const stats = createTestStats({
      gamesByType: {
        word_builder: 1,
        word_cascade: 1,
        memory_math: 1,
        sentence_logic: 1,
        balance_scale: 1,
        letter_match: 1,
        pattern: 1,
        robo_path: 1,
        syllable_builder: 1,
        time_match: 1,
        math_snake: 1,
        unit_conversion: 1,
        compare_sizes: 1,
        battlelearn: 1,
      },
    });
    const unlocked: string[] = [];

    const newUnlocks = checkAchievements(stats, unlocked);

    const allGames = newUnlocks.find((a) => a.id === 'all_games');
    expect(allGames).toBeDefined();
  });

  it('should not unlock all_games when missing one game type', () => {
    const stats = createTestStats({
      gamesByType: {
        word_builder: 1,
        memory_math: 1,
        sentence_logic: 1,
        balance_scale: 1,
        letter_match: 1,
        pattern: 1,
        robo_path: 1,
        syllable_builder: 1,
        // time_match missing
      },
    });
    const unlocked: string[] = [];

    const newUnlocks = checkAchievements(stats, unlocked);

    const allGames = newUnlocks.find((a) => a.id === 'all_games');
    expect(allGames).toBeUndefined();
  });

  it('should unlock star_collector_50 with 50 stars', () => {
    const stats = createTestStats({ collectedStars: 50 });
    const unlocked: string[] = [];

    const newUnlocks = checkAchievements(stats, unlocked);

    const starCollector = newUnlocks.find((a) => a.id === 'star_collector_50');
    expect(starCollector).toBeDefined();
  });

  it('should unlock star_collector_100 with 100 stars', () => {
    const stats = createTestStats({ collectedStars: 100 });
    const unlocked: string[] = [];

    const newUnlocks = checkAchievements(stats, unlocked);

    const starCollector = newUnlocks.find((a) => a.id === 'star_collector_100');
    expect(starCollector).toBeDefined();
  });

  it('should unlock star_collector_250 with 250 stars', () => {
    const stats = createTestStats({ collectedStars: 250 });
    const unlocked: string[] = [];

    const newUnlocks = checkAchievements(stats, unlocked);

    const starCollector = newUnlocks.find((a) => a.id === 'star_collector_250');
    expect(starCollector).toBeDefined();
  });

  it('should unlock multiple achievements at once', () => {
    const stats = createTestStats({
      gamesPlayed: 10,
      totalScore: 500,
      maxStreak: 5,
    });
    const unlocked: string[] = [];

    const newUnlocks = checkAchievements(stats, unlocked);

    expect(newUnlocks.length).toBeGreaterThan(1);
    expect(newUnlocks.find((a) => a.id === 'first_game')).toBeDefined();
    expect(newUnlocks.find((a) => a.id === 'persistent')).toBeDefined();
    expect(newUnlocks.find((a) => a.id === 'perfect_5')).toBeDefined();
    expect(newUnlocks.find((a) => a.id === 'score_500')).toBeDefined();
  });

  it('should unlock battlelearn_first_win at level 2', () => {
    const stats = createTestStats({ maxLevels: { battlelearn: 2 } });
    const unlocked: string[] = [];
    const newUnlocks = checkAchievements(stats, unlocked);
    expect(newUnlocks.find((a) => a.id === 'battlelearn_first_win')).toBeDefined();
  });

  it('should unlock battlelearn_captain at level 5', () => {
    const stats = createTestStats({ maxLevels: { battlelearn: 5 } });
    const unlocked: string[] = [];
    const newUnlocks = checkAchievements(stats, unlocked);
    expect(newUnlocks.find((a) => a.id === 'battlelearn_captain')).toBeDefined();
  });

  it('should unlock battlelearn_admiral at level 10', () => {
    const stats = createTestStats({ maxLevels: { battlelearn: 10 } });
    const unlocked: string[] = [];
    const newUnlocks = checkAchievements(stats, unlocked);
    expect(newUnlocks.find((a) => a.id === 'battlelearn_admiral')).toBeDefined();
  });

  it('should not re-unlock achievements', () => {
    const stats = createTestStats({
      gamesPlayed: 100,
      totalScore: 1000,
    });
    const unlocked = ['first_game', 'persistent', 'score_100', 'score_500'];

    const newUnlocks = checkAchievements(stats, unlocked);

    expect(newUnlocks.find((a) => a.id === 'first_game')).toBeUndefined();
    expect(newUnlocks.find((a) => a.id === 'persistent')).toBeUndefined();
    expect(newUnlocks.find((a) => a.id === 'score_100')).toBeUndefined();
    expect(newUnlocks.find((a) => a.id === 'score_500')).toBeUndefined();
  });
});

describe('achievement progress', () => {
  const everyGame = (value: number) =>
    Object.fromEntries(
      [...CORE_GAME_TYPES_FOR_ALL_GAMES, 'word_cascade_long'].map((type) => [type, value]),
    );
  const fixtures = {
    empty: createTestStats(),
    mid: createTestStats({
      gamesPlayed: 4,
      maxStreak: 3,
      totalScore: 250,
      collectedStars: 80,
      maxSnakeLength: 25,
      maxLevels: { word_builder: 5, battlelearn: 3, word_cascade_long: 6 },
      gamesByType: { word_builder: 2, word_cascade: 4 },
    }),
    maxed: createTestStats({
      gamesPlayed: 50,
      maxStreak: 20,
      totalScore: 1000,
      collectedStars: 300,
      maxSnakeLength: 49,
      maxLevels: everyGame(10),
      gamesByType: everyGame(10),
    }),
  };

  it.each(Object.entries(fixtures))(
    'unlocks exactly when progress reaches its target (%s)',
    (_, stats) => {
      for (const achievement of Object.values(ACHIEVEMENTS)) {
        const { current, target } = achievement.progress(stats);
        expect(achievement.check(stats), achievement.id).toBe(current >= target);
      }
    },
  );

  it('unlocks everything for the maxed fixture', () => {
    expect(checkAchievements(fixtures.maxed, [])).toHaveLength(Object.keys(ACHIEVEMENTS).length);
  });

  it('reports a level achievement against its level', () => {
    const stats = createTestStats({ maxLevels: { battlelearn: 1 } });

    expect(ACHIEVEMENTS.battlelearn_first_win!.progress(stats)).toEqual({ current: 1, target: 2 });
  });

  describe('game types with several bindings', () => {
    const unlockedIds = (stats: Parameters<typeof checkAchievements>[0]) =>
      checkAchievements(stats, []).map((a) => a.id);

    it('unlocks snake_master at level 5 in addition_snake', () => {
      expect(unlockedIds(createTestStats({ maxLevels: { addition_snake: 5 } }))).toContain(
        'snake_master',
      );
      expect(unlockedIds(createTestStats({ maxLevels: { addition_snake: 4 } }))).not.toContain(
        'snake_master',
      );
    });

    it('unlocks the three length badges at 11, 13 and 15 segments, the last a full round of six', () => {
      expect(unlockedIds(createTestStats({ maxSnakeLength: 10 }))).not.toContain('snake_growth_20');
      expect(unlockedIds(createTestStats({ maxSnakeLength: 11 }))).toContain('snake_growth_20');
      expect(unlockedIds(createTestStats({ maxSnakeLength: 12 }))).not.toContain('snake_growth_30');
      expect(unlockedIds(createTestStats({ maxSnakeLength: 13 }))).toContain('snake_growth_30');
      expect(unlockedIds(createTestStats({ maxSnakeLength: 14 }))).not.toContain(
        'snake_growth_max',
      );
      expect(unlockedIds(createTestStats({ maxSnakeLength: 15 }))).toEqual(
        expect.arrayContaining(['snake_growth_20', 'snake_growth_30', 'snake_growth_max']),
      );
    });

    it('gives a player who already met snake_master the badge on the next check', () => {
      const stats = createTestStats({ maxLevels: { multiplication_big_snake: 7 }, gamesPlayed: 3 });
      expect(checkAchievements(stats, ['first_game']).map((a) => a.id)).toContain('snake_master');
    });

    it('counts battlelearn_multiplication for the BattleLearn badges', () => {
      const ids = unlockedIds(createTestStats({ maxLevels: { battlelearn_multiplication: 5 } }));
      expect(ids).toContain('battlelearn_first_win');
      expect(ids).toContain('battlelearn_captain');
      expect(ids).not.toContain('battlelearn_admiral');
    });

    it('unlocks all_games with one binding of each type', () => {
      const stats = createTestStats({
        gamesByType: {
          word_builder: 1,
          word_cascade_long: 1,
          syllable_builder: 1,
          pattern: 1,
          sentence_logic: 1,
          memory_math: 1,
          robo_path: 1,
          subtraction_snake: 1,
          letter_match: 1,
          unit_conversion: 1,
          compare_sizes: 1,
          balance_scale: 1,
          time_match: 1,
          battlelearn_multiplication_1_5: 1,
        },
      });
      expect(unlockedIds(stats)).toContain('all_games');
    });
  });
});
