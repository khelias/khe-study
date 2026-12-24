import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../../stores/gameStore';
import { en } from '../../i18n/locales/en';
import { et } from '../../i18n/locales/et';
import { getMechanicIdForGame, GAME_CONFIG } from '../data';
import { PATH_CANDIDATES } from '../pathCandidates';
import { pickPath } from '../../meta/path';
import { startLevel } from '../startLevels';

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
    const learner = { id: 'x', ageHint: 9, skills: {}, focus: null };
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
    for (const [id] of shape(et.news)) expect(known).toContain(id);
  });
});
