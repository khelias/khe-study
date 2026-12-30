import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../../stores/gameStore';
import { en } from '../../i18n/locales/en';
import { et } from '../../i18n/locales/et';
import { getMechanicIdForGame, GAME_CONFIG } from '../data';
import { PATH_CANDIDATES, suitsGame } from '../pathCandidates';
import { pickPath } from '../../meta/path';
import { startLevel } from '../startLevels';
import { STAGE, stageOf } from '../../learner';
import { createRng } from '../../engine/rng';
import { withFamilies } from '../../engine/songTrain';
import { gameRegistry } from '../registry';
import '../registrations';
import type { BattleLearnProblem, Problem } from '../../types/game';

const store = () => useGameStore.getState();
const levels = (game: string) => store().getLevelProgress(game);

describe('where a child begins', () => {
  beforeEach(() => {
    store().resetGame();
    store().setActiveLearner(store().addLearner({ displayName: 'x' }));
  });

  it('is level 1 for the small ones and for whom no stage is known, and no lower as they grow', () => {
    for (const game of Object.keys(GAME_CONFIG)) {
      expect(([undefined, 0] as const).map((stage) => startLevel(game, stage))).toEqual([1, 1]);
      const starts = Object.values(STAGE).map((stage) => startLevel(game, stage));
      expect(starts).toEqual([...starts].sort((a, b) => a - b));
    }
  });

  it('raises games played so far and games not played yet, and lowers none', () => {
    store().recordMechanicLevelUp('unit_conversion', 2);
    store().recordMechanicLevelUp('pattern', 12);
    store().setSchoolStage(4);
    expect(levels('unit_conversion')).toMatchObject({ level: 13, highestLevel: 13 });
    expect(levels('time_match')).toMatchObject({ level: 13, highestLevel: 13 });
    expect(levels('pattern')).toMatchObject({ level: 12, highestLevel: 12 });
    // The six snakes are one mechanic.
    expect(levels('addition_big_snake').level).toBe(startLevel('math_snake', 4));
  });

  it('leaves every lower level open, and a lower pick keeps the highest', () => {
    store().setSchoolStage(4);
    store().setLevel('time_match', 2);
    expect(levels('time_match')).toMatchObject({ level: 2, highestLevel: 13 });
    store().setMechanicVariant('picture_pairs', 'emoji_only');
    expect(levels('picture_pairs').level).toBe(startLevel('picture_pairs', 4));
  });

  it('begins a game played before at a start that is raised later, once', () => {
    store().recordMechanicLevelUp('unit_conversion', 2);
    store().setSchoolStage(1);
    expect(levels('unit_conversion').level).toBe(3);
    store().setLevel('unit_conversion', 1);
    expect(levels('unit_conversion')).toMatchObject({ level: 1, highestLevel: 3 });
    store().setSchoolStage(2);
    expect(levels('unit_conversion')).toMatchObject({ level: 5, highestLevel: 5 });
  });

  it('lowers a level nobody earned, and keeps one that was', () => {
    // As a store has it from when only the age was asked, with the dialog closed and rounds played.
    const learner = { ...store().activeLearnerProfile, ageHint: 9 };
    useGameStore.setState({ activeLearnerProfile: learner });
    expect(levels('time_match').level).toBe(13);
    store().setLevel('time_match', 12);
    store().recordRoundResult('pattern', 7, true);
    store().recordMechanicLevelUp('balance_scale', 14);
    store().setSchoolStage(1);
    expect(levels('time_match')).toMatchObject({ level: 3, highestLevel: 3 });
    expect(levels('unit_conversion').level).toBe(3);
    expect(levels('balance_scale')).toMatchObject({ level: 14, highestLevel: 14 });
    expect(stageOf(store().activeLearnerProfile)).toBe(1);
  });

  it('keeps an earned level through a start raised later, and a level chosen at the same stage', () => {
    store().setSchoolStage(3);
    store().recordMechanicLevelUp('time_match', 11);
    store().setSchoolStage(4);
    store().recordRoundResult('time_match', 13, true);
    store().setSchoolStage(2);
    expect(levels('time_match')).toMatchObject({ level: 11, highestLevel: 11 });
    store().recordRoundResult('unit_conversion', 5, true);
    store().setLevel('unit_conversion', 3);
    store().setSchoolStage(2);
    expect(levels('unit_conversion')).toMatchObject({ level: 3, highestLevel: 5 });
  });

  it('leaves outgrown games out of the path, unless a parent asks for them', () => {
    const days = Array.from({ length: 60 }, (_, i) => `2026-01-${i}`);
    const learner = {
      id: 'x',
      stage: STAGE.grade3,
      skills: {},
      focus: null,
      recent: [],
      sets: 0,
      lastDays: {},
    };
    const picked = (more: object) =>
      new Set(days.flatMap((day) => pickPath({ ...learner, ...more }, PATH_CANDIDATES, day)));
    expect(picked({ stage: 3 })).toContain('addition_snake');
    expect(picked({})).not.toContain('addition_snake');
    const skillId = PATH_CANDIDATES.find((c) => c.gameId === 'addition_snake')!.skillIds[0]!;
    expect(picked({ focus: { kind: 'skill', skillId } })).toContain('addition_snake');
  });

  it('brings sums within 20 from grade 1 on', () => {
    const races = ['addition_fact_drill_within_20', 'subtraction_fact_drill_within_20'];
    for (const race of races) {
      expect(suitsGame(race, STAGE.kindergarten)).toBe(false);
      expect(suitsGame(race, STAGE.reader)).toBe(false);
      expect(suitsGame(race, STAGE.grade1)).toBe(true);
    }
  });

  it('has the same news in both languages, for games there are, in the order of levels', () => {
    // Their words are of the language, and so are their levels.
    const byLanguage = ['word_builder', 'syllable_builder'];
    // Only in Estonian does a word meet the same word in the other language.
    const estonianOnly: Record<string, string> = { picture_pairs: '16' };
    const shape = (news: object) =>
      Object.entries(news).map(([id, byLevel]) => [
        id,
        byLanguage.includes(id)
          ? null
          : Object.keys(byLevel as object).filter((level) => estonianOnly[id] !== level),
      ]);
    expect(shape(en.news)).toEqual(shape(et.news));
    expect(Object.keys(et.news.picture_pairs)).toContain('16');
    const games = Object.keys(GAME_CONFIG);
    const known = new Set([...games, ...games.map(getMechanicIdForGame)]);
    for (const [id = ''] of shape(et.news)) expect(known).toContain(String(id).split(':')[0]);
  });

  it('deals something else at every level that has news', () => {
    // What a leaf or a snake meets is not in the deal, nor what grows in the forest; their own tests
    // hold those levels.
    const onTheWay: Record<string, readonly number[]> = {
      word_cascade: [3, 4, 7, 8, 9, 11, 13, 15, 17, 19],
      word_cascade_long: [3, 4, 7, 8, 9, 11, 15, 17, 19],
      math_snake: [5, 6, 7, 9, 11, 19],
      own_forest: [4, 7, 10, 13],
    };
    // Laulurong's families are in every deal, but only the older ones meet them.
    const met = (deal: Problem, version?: string) =>
      deal.type === 'pattern'
        ? {
            ...deal,
            families: null,
            tasks:
              version === 'grade2' ? withFamilies(deal.tasks, deal.families ?? []) : deal.tasks,
          }
        : deal;
    const dealt = (game: string, level: number, version?: string) => {
      const context =
        version === 'kindergarten' ? { stage: STAGE.kindergarten } : { variant: version };
      const { generator, contentPackId } = gameRegistry.get(game)!;
      return Array.from({ length: 12 }, (_, seed) => {
        const deal = generator(level, createRng(seed * 7919 + 13), { contentPackId, ...context });
        return JSON.stringify({ ...met(deal, version), uid: 0, level: 0, pace: 0, seed: 0 });
      }).join();
    };
    const same: string[] = [];
    for (const [id, byLevel] of Object.entries(et.news)) {
      const [mechanic = '', version] = id.split(':');
      const game = Object.keys(GAME_CONFIG).find(
        (one) => one === mechanic || getMechanicIdForGame(one) === mechanic,
      )!;
      for (const level of Object.keys(byLevel).map(Number)) {
        if (onTheWay[id]?.includes(level)) continue;
        if (dealt(game, level, version) === dealt(game, level - 1, version))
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
