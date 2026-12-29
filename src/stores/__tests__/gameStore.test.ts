import { afterEach, describe, it, expect, beforeEach, vi } from 'vitest';
import { STAR_PURCHASE_AMOUNT, useGameStore } from '../gameStore';
import { APP_KEY } from '../../games/data';
import type { LearnerProfile } from '../../learner/types';
import { MATH_ADDITION_WITHIN_20_SKILL } from '../../curriculum/skills/math';
import { LANGUAGE_VOCABULARY_SKILL } from '../../curriculum/skills/language';
import { createLearnerProfileFromLegacyProgress } from '../../learner';
import { learnerMeta, setLearnerMeta } from '../../test/utils';

describe('gameStore', () => {
  beforeEach(() => {
    const learner = createLearnerProfileFromLegacyProgress({
      id: 'test-learner',
      displayName: 'Test learner',
      legacyProfileId: '__active__',
      levelsByProfile: { __active__: {} },
      locale: 'et',
      now: 0,
    });
    // Reset store to initial state
    useGameStore.setState({
      learners: [learner],
      activeLearnerId: learner.id,
      activeLearnerProfile: learner,
      soundEnabled: true,
      hasSeenTutorial: false,
      demoStarsEnabled: true,
    });
  });

  describe('Answer Recording', () => {
    it('should record correct answer', () => {
      const { recordAnswer } = useGameStore.getState();
      recordAnswer(true, 10);

      const state = useGameStore.getState();
      expect(state.activeLearnerProfile.meta.stats.correctAnswers).toBe(1);
      expect(state.activeLearnerProfile.meta.stats.wrongAnswers).toBe(0);
      expect(state.activeLearnerProfile.meta.stats.totalScore).toBe(10);
      expect(state.activeLearnerProfile.meta.stats.maxStreak).toBe(1);
    });

    it('should record wrong answer', () => {
      const { recordAnswer } = useGameStore.getState();
      recordAnswer(false);

      const state = useGameStore.getState();
      expect(state.activeLearnerProfile.meta.stats.correctAnswers).toBe(0);
      expect(state.activeLearnerProfile.meta.stats.wrongAnswers).toBe(1);
      expect(state.activeLearnerProfile.meta.stats.currentStreak).toBe(0);
    });

    it('should track streak correctly', () => {
      const { recordAnswer } = useGameStore.getState();

      recordAnswer(true, 10);
      recordAnswer(true, 10);
      recordAnswer(true, 10);

      const state = useGameStore.getState();
      expect(state.activeLearnerProfile.meta.stats.maxStreak).toBe(3);
      expect(state.activeLearnerProfile.meta.stats.currentStreak).toBe(3);
    });

    it('should reset streak on wrong answer', () => {
      const { recordAnswer } = useGameStore.getState();

      recordAnswer(true, 10);
      recordAnswer(true, 10);
      recordAnswer(false);

      const state = useGameStore.getState();
      expect(state.activeLearnerProfile.meta.stats.maxStreak).toBe(2);
      expect(state.activeLearnerProfile.meta.stats.currentStreak).toBe(0);
    });
  });

  describe('Skill Attempt Recording', () => {
    it('accumulates rolling stats into the active learner profile', () => {
      const { recordSkillAttempt } = useGameStore.getState();

      recordSkillAttempt('word_cascade', true, 1000);
      recordSkillAttempt('word_cascade', false, 2000);

      const mastery =
        useGameStore.getState().activeLearnerProfile.skillMastery[LANGUAGE_VOCABULARY_SKILL.id];
      expect(mastery?.rollingStats.attempts).toBe(2);
      expect(mastery?.rollingStats.correct).toBe(1);
      expect(mastery?.rollingStats.avgResponseMs).toBe(1500);
    });

    it('does not change learner state when gameType has no skill mapping', () => {
      const before = useGameStore.getState().activeLearnerProfile;
      useGameStore.getState().recordSkillAttempt('not_a_real_game', true, 500);
      expect(useGameStore.getState().activeLearnerProfile).toBe(before);
    });
  });

  describe('Level Management', () => {
    const reachRounds = (gameType: string, level: number, count: number) => {
      for (let i = 0; i < count; i++) {
        useGameStore.getState().recordRoundResult(gameType, level, true);
      }
    };

    it('the third round that reaches its goal raises the mechanic level (not skill mastery)', () => {
      reachRounds('word_builder', 1, 2);
      expect(useGameStore.getState().getLevelForGame('word_builder')).toBe(1);

      const record = useGameStore.getState().recordRoundResult('word_builder', 1, true);

      const state = useGameStore.getState();
      expect(record.leveledUp).toBe(true);
      expect(state.activeLearnerProfile.mechanicPreference.word_builder).toMatchObject({
        difficulty: 2,
        highestLevel: 2,
        roundsReached: 0,
      });
      expect(state.getLevelForGame('word_builder')).toBe(2);
      // Stats still track max level per gameType for achievements.
      expect(state.activeLearnerProfile.meta.stats.maxLevels['word_builder']).toBe(2);
      expect(
        state.activeLearnerProfile.skillMastery[LANGUAGE_VOCABULARY_SKILL.id]?.level ?? null,
      ).toBeNull();
    });

    it('a lost round does not count toward the next level', () => {
      reachRounds('word_builder', 1, 2);
      const record = useGameStore.getState().recordRoundResult('word_builder', 1, false);
      expect(record).toMatchObject({ counted: false, leveledUp: false, roundsReached: 2 });
      expect(useGameStore.getState().getLevelProgress('word_builder').roundsReached).toBe(2);
    });

    it('keeps two of three rounds after leaving the game', () => {
      reachRounds('word_builder', 1, 2);
      // Leaving ends the play session; the progress lives in the persisted learner.
      const persisted = JSON.parse(localStorage.getItem(APP_KEY) ?? '{}') as {
        state?: { activeLearnerProfile?: LearnerProfile };
      };
      expect(
        persisted.state?.activeLearnerProfile?.mechanicPreference.word_builder?.roundsReached,
      ).toBe(2);
      expect(useGameStore.getState().getLevelProgress('word_builder')).toEqual({
        level: 1,
        highestLevel: 1,
        roundsReached: 2,
      });
    });

    it('a round below the highest level counts nothing', () => {
      useGameStore.getState().recordMechanicLevelUp('word_builder', 3);
      useGameStore.getState().setLevel('word_builder', 1);

      const record = useGameStore.getState().recordRoundResult('word_builder', 1, true);

      expect(record.counted).toBe(false);
      expect(useGameStore.getState().getLevelProgress('word_builder')).toEqual({
        level: 1,
        highestLevel: 3,
        roundsReached: 0,
      });
    });

    it('should track max level correctly', () => {
      reachRounds('word_builder', 1, 3);
      reachRounds('word_builder', 2, 3);
      useGameStore.getState().setLevel('word_builder', 1);

      expect(learnerMeta().stats.maxLevels['word_builder']).toBe(3);
    });

    it('Phase 5b: levelling up a snake binding shares the level with siblings via mechanic preference', () => {
      const { getLevelForGame } = useGameStore.getState();

      // All snake bindings share mechanic `math_snake`, so levelling up
      // Liitmismadu raises the level of Lahutusmadu and Korrutusmadu too.
      reachRounds('addition_snake', 1, 3);

      expect(
        useGameStore.getState().activeLearnerProfile.mechanicPreference.math_snake?.difficulty,
      ).toBe(2);
      expect(getLevelForGame('subtraction_snake')).toBe(2);
      expect(getLevelForGame('multiplication_snake')).toBe(2);
    });

    it('recordMechanicLevelUp writes the mechanic axis directly', () => {
      const { recordMechanicLevelUp } = useGameStore.getState();

      recordMechanicLevelUp('math_snake', 6);

      const learner = useGameStore.getState().activeLearnerProfile;
      expect(learner.mechanicPreference.math_snake?.difficulty).toBe(6);
      expect(learner.skillMastery[MATH_ADDITION_WITHIN_20_SKILL.id]?.level ?? null).toBeNull();
    });

    it('Phase 5f: setLevel writes mechanic preference only', () => {
      const { setLevel, getLevelForGame } = useGameStore.getState();
      useGameStore.getState().recordMechanicLevelUp('math_snake', 9);

      setLevel('addition_snake', 8);

      const learner = useGameStore.getState().activeLearnerProfile;
      expect(learner.mechanicPreference.math_snake?.difficulty).toBe(8);
      expect(learner.mechanicPreference.math_snake?.highestLevel).toBe(9);
      expect(getLevelForGame('subtraction_snake')).toBe(8);
      // Skill mastery untouched.
      expect(learner.skillMastery[MATH_ADDITION_WITHIN_20_SKILL.id]?.level ?? null).toBeNull();
    });

    it('setLevel refuses a level above the highest reached', () => {
      useGameStore.getState().setLevel('word_builder', 4);
      expect(useGameStore.getState().getLevelForGame('word_builder')).toBe(1);
    });

    it('Phase 5f: getLevelForGame returns 1 for cold-start learner', () => {
      const { getLevelForGame } = useGameStore.getState();
      expect(getLevelForGame('addition_snake')).toBe(1);
      expect(getLevelForGame('word_builder')).toBe(1);
    });
  });

  describe('setMechanicVariant (Phase 5d)', () => {
    it('writes variant to mechanicPreference', () => {
      const { setMechanicVariant } = useGameStore.getState();

      setMechanicVariant('picture_pairs', 'emoji_word');

      const pref = useGameStore.getState().activeLearnerProfile.mechanicPreference.picture_pairs;
      expect(pref?.variant).toBe('emoji_word');
      expect(pref?.mechanicId).toBe('picture_pairs');
    });

    it('clears variant when set to null', () => {
      const { setMechanicVariant } = useGameStore.getState();

      setMechanicVariant('picture_pairs', 'emoji_only');
      setMechanicVariant('picture_pairs', null);

      const pref = useGameStore.getState().activeLearnerProfile.mechanicPreference.picture_pairs;
      expect(pref?.variant).toBeUndefined();
    });
  });

  describe('Multi-learner support (Phase 6)', () => {
    it('starts with the seeded learner active and in the list', () => {
      const state = useGameStore.getState();
      expect(state.learners).toHaveLength(1);
      expect(state.activeLearnerId).toBe(state.activeLearnerProfile.id);
      expect(state.learners[0]?.id).toBe(state.activeLearnerId);
    });

    it('addLearner appends without changing the active one', () => {
      const before = useGameStore.getState().activeLearnerId;
      const id = useGameStore.getState().addLearner({ displayName: 'Sibling', schoolStage: 0 });

      const state = useGameStore.getState();
      expect(state.learners).toHaveLength(2);
      expect(state.activeLearnerId).toBe(before);
      expect(state.learners.some((l) => l.id === id && l.displayName === 'Sibling')).toBe(true);
    });

    it('setActiveLearner switches the active learner', () => {
      const newId = useGameStore.getState().addLearner({ displayName: 'Sibling' });
      useGameStore.getState().setActiveLearner(newId);

      const state = useGameStore.getState();
      expect(state.activeLearnerId).toBe(newId);
      expect(state.activeLearnerProfile.id).toBe(newId);
      expect(state.activeLearnerProfile.displayName).toBe('Sibling');
    });

    it('setActiveLearner is a no-op for unknown ids', () => {
      const before = useGameStore.getState().activeLearnerId;
      useGameStore.getState().setActiveLearner('does-not-exist');
      expect(useGameStore.getState().activeLearnerId).toBe(before);
    });

    it('renameLearner changes only the name, of the active learner and of another', () => {
      const { addLearner, renameLearner } = useGameStore.getState();
      const other = addLearner({ displayName: 'Sibling' });
      const before = useGameStore.getState().activeLearnerProfile;
      renameLearner(other, 'Mia');
      expect(useGameStore.getState().activeLearnerProfile).toBe(before);
      renameLearner(before.id, 'Mari');
      const { activeLearnerProfile, learners } = useGameStore.getState();
      expect(learners.map((l) => l.displayName)).toEqual(['Mari', 'Mia']);
      expect(learners[0]).toBe(activeLearnerProfile);
      expect(activeLearnerProfile).toEqual({
        ...before,
        displayName: 'Mari',
        updatedAt: activeLearnerProfile.updatedAt,
      });
    });

    it('removeLearner falls back to the first remaining when the active one goes', () => {
      const id = useGameStore.getState().addLearner({ displayName: 'Sibling' });
      useGameStore.getState().setActiveLearner(id);
      useGameStore.getState().removeLearner(id);

      const state = useGameStore.getState();
      expect(state.learners).toHaveLength(1);
      expect(state.activeLearnerId).toBe(state.learners[0]!.id);
    });

    const draftKeyOf = (learner: string) => `lallipall_draft:${learner}`;

    it('removeLearner takes what the draft kept of the learner too, and of nobody else', () => {
      const first = useGameStore.getState().activeLearnerId;
      const id = useGameStore.getState().addLearner({ displayName: 'Sibling' });
      localStorage.setItem(draftKeyOf(first), '{}');
      localStorage.setItem(draftKeyOf(id), '{}');
      useGameStore.getState().removeLearner(id);
      expect(localStorage.getItem(draftKeyOf(id))).toBeNull();
      expect(localStorage.getItem(draftKeyOf(first))).toBe('{}');
      useGameStore.getState().resetGame();
      expect(localStorage.getItem(draftKeyOf(first))).toBeNull();
    });

    it('removeLearner refuses to delete the last learner', () => {
      const id = useGameStore.getState().activeLearnerId;
      useGameStore.getState().removeLearner(id);
      expect(useGameStore.getState().learners).toHaveLength(1);
    });

    it('per-learner mechanic preference is isolated', () => {
      const newId = useGameStore.getState().addLearner({ displayName: 'Sibling' });
      // Learner A levels up the snake mechanic.
      useGameStore.getState().recordMechanicLevelUp('math_snake', 5);
      // Switch to learner B and check their mechanic preference is empty.
      useGameStore.getState().setActiveLearner(newId);
      expect(
        useGameStore.getState().activeLearnerProfile.mechanicPreference.math_snake?.difficulty ??
          null,
      ).toBeNull();
      // Switch back, check the original still has level 5.
      const all = useGameStore.getState().learners;
      const original = all.find((l) => l.id !== newId)!;
      useGameStore.getState().setActiveLearner(original.id);
      expect(
        useGameStore.getState().activeLearnerProfile.mechanicPreference.math_snake?.difficulty,
      ).toBe(5);
    });
  });

  describe('Themes', () => {
    it('buyTheme debits stars, grants the theme and applies it', () => {
      setLearnerMeta({ stars: 45 });
      expect(useGameStore.getState().buyTheme('sea')).toBe(true);

      const state = useGameStore.getState();
      expect(state.activeLearnerProfile.meta.stars).toBe(15);
      expect(state.activeLearnerProfile.meta.ownedThemeIds).toEqual(['sea']);
      expect(state.activeLearnerProfile.preferences.theme).toBe('sea');
      expect(state.learners[0]?.preferences.theme).toBe('sea');
    });

    it('buyTheme leaves state untouched without enough stars', () => {
      setLearnerMeta({ stars: 29 });
      const before = useGameStore.getState();
      expect(before.buyTheme('sea')).toBe(false);

      const after = useGameStore.getState();
      expect(after.activeLearnerProfile.meta.stars).toBe(29);
      expect(after.activeLearnerProfile).toBe(before.activeLearnerProfile);
    });

    it('buyTheme refuses a theme already owned', () => {
      setLearnerMeta({ stars: 100, ownedThemeIds: ['sea'] });
      expect(useGameStore.getState().buyTheme('sea')).toBe(false);
      expect(learnerMeta().stars).toBe(100);
    });

    it('applyTheme refuses a theme that is not owned', () => {
      expect(useGameStore.getState().applyTheme('space')).toBe(false);
      expect(useGameStore.getState().activeLearnerProfile.preferences.theme).toBeUndefined();
    });

    it('applyTheme switches between owned themes and back to the default', () => {
      setLearnerMeta({ ownedThemeIds: ['sea', 'space'] });
      const { applyTheme } = useGameStore.getState();
      expect(applyTheme('space')).toBe(true);
      expect(useGameStore.getState().activeLearnerProfile.preferences.theme).toBe('space');
      expect(applyTheme('classic')).toBe(true);
      expect(useGameStore.getState().activeLearnerProfile.preferences.theme).toBe('classic');
      expect(useGameStore.getState().activeLearnerProfile.updatedAt).toBeGreaterThan(0);
    });

    it('applyTheme fills in preferences missing from a persisted learner', () => {
      const learner = useGameStore.getState().activeLearnerProfile;
      const bare = { ...learner, preferences: undefined } as unknown as typeof learner;
      useGameStore.setState({ learners: [bare], activeLearnerProfile: bare });
      expect(useGameStore.getState().applyTheme('classic')).toBe(true);
      expect(useGameStore.getState().activeLearnerProfile.preferences).toEqual({
        locale: 'et',
        theme: 'classic',
      });
    });

    it('the applied theme follows the active learner', () => {
      setLearnerMeta({ stars: 30 });
      const firstId = useGameStore.getState().activeLearnerId;
      useGameStore.getState().buyTheme('sea');
      const siblingId = useGameStore.getState().addLearner({ displayName: 'Sibling' });

      useGameStore.getState().setActiveLearner(siblingId);
      expect(useGameStore.getState().activeLearnerProfile.preferences.theme).toBeUndefined();
      // Ownership is the learner's, so the sibling has to buy it first.
      expect(useGameStore.getState().applyTheme('sea')).toBe(false);

      useGameStore.getState().setActiveLearner(firstId);
      expect(useGameStore.getState().activeLearnerProfile.preferences.theme).toBe('sea');
    });

    it('each learner keeps their own stars, stats, achievements and records', () => {
      const firstId = useGameStore.getState().activeLearnerId;
      useGameStore.getState().earnStars(7);
      useGameStore.getState().recordGameStart('word_builder');
      useGameStore.getState().updateHighScore('word_builder', 40);
      const siblingId = useGameStore.getState().addLearner({ displayName: 'Sibling' });

      useGameStore.getState().setActiveLearner(siblingId);
      expect(learnerMeta()).toMatchObject({ stars: 0, achievements: [], highScores: {} });
      expect(learnerMeta().stats.gamesPlayed).toBe(0);
      useGameStore.getState().earnStars(2);

      useGameStore.getState().setActiveLearner(firstId);
      expect(learnerMeta().stars).toBe(7);
      expect(learnerMeta().stats.gamesPlayed).toBe(1);
      expect(learnerMeta().achievements).toContain('first_game');
      expect(learnerMeta().highScores.word_builder).toBe(40);
      const sibling = useGameStore.getState().learners.find((l) => l.id === siblingId);
      expect(sibling?.meta.stars).toBe(2);
    });

    it('resetGame clears theme ownership', () => {
      setLearnerMeta({ ownedThemeIds: ['sea'] });
      useGameStore.getState().resetGame();
      expect(learnerMeta().ownedThemeIds).toEqual([]);
      vi.unstubAllGlobals();
    });
  });

  describe('Stars (Spendable Balance + Lifetime Earnings)', () => {
    beforeEach(() => {
      // Reset stars to 0 for each test
      const { spendStars } = useGameStore.getState();
      const currentStars = learnerMeta().stars;
      if (currentStars > 0) {
        spendStars(currentStars); // Reset to 0
      }
    });

    it('should earn stars', () => {
      const { earnStars } = useGameStore.getState();
      earnStars(5);

      const state = useGameStore.getState();
      expect(state.activeLearnerProfile.meta.stars).toBe(5);
      expect(state.activeLearnerProfile.meta.stats.collectedStars).toBe(5);
    });

    it('should accumulate stars', () => {
      const { earnStars } = useGameStore.getState();
      earnStars(3);
      earnStars(2);

      const state = useGameStore.getState();
      expect(state.activeLearnerProfile.meta.stars).toBe(5);
    });

    it('should spend stars', () => {
      const { earnStars, spendStars } = useGameStore.getState();
      earnStars(10);

      const success = spendStars(3);
      expect(success).toBe(true);

      const state = useGameStore.getState();
      expect(state.activeLearnerProfile.meta.stars).toBe(7);
      expect(state.activeLearnerProfile.meta.stats.collectedStars).toBe(10);
    });

    it('should not spend stars if insufficient', () => {
      const { earnStars, spendStars } = useGameStore.getState();
      earnStars(5);

      const success = spendStars(10); // Try to spend more than available
      expect(success).toBe(false);

      const state = useGameStore.getState();
      expect(state.activeLearnerProfile.meta.stars).toBe(5); // Unchanged
      expect(state.activeLearnerProfile.meta.stats.collectedStars).toBe(5);
    });

    it('should buy stars into spendable balance without changing lifetime earned stars', () => {
      const { buyStars } = useGameStore.getState();

      const success = buyStars(STAR_PURCHASE_AMOUNT);

      expect(success).toBe(true);
      expect(learnerMeta().stars).toBe(STAR_PURCHASE_AMOUNT);
      expect(learnerMeta().stats.collectedStars).toBe(0);
    });

    it('refuses free stars while the demo switch is off', () => {
      const { buyStars, setDemoStarsEnabled } = useGameStore.getState();
      setDemoStarsEnabled(false);

      expect(buyStars(STAR_PURCHASE_AMOUNT)).toBe(false);
      expect(learnerMeta().stars).toBe(0);
    });

    it('should not convert bought stars into lifetime earned stars later', () => {
      const { buyStars, earnStars } = useGameStore.getState();

      buyStars(STAR_PURCHASE_AMOUNT);
      earnStars(3);

      expect(learnerMeta().stars).toBe(STAR_PURCHASE_AMOUNT + 3);
      expect(learnerMeta().stats.collectedStars).toBe(3);
    });
  });

  describe('Sound Settings', () => {
    it('should toggle sound', () => {
      const { toggleSound } = useGameStore.getState();

      expect(useGameStore.getState().soundEnabled).toBe(true);
      toggleSound();
      expect(useGameStore.getState().soundEnabled).toBe(false);
      toggleSound();
      expect(useGameStore.getState().soundEnabled).toBe(true);
    });
  });

  describe('Achievement Management', () => {
    it('should unlock achievement', () => {
      const { unlockAchievement } = useGameStore.getState();
      unlockAchievement('first_game');

      expect(learnerMeta().achievements).toContain('first_game');
    });

    it('should not duplicate achievements', () => {
      const { unlockAchievement } = useGameStore.getState();
      unlockAchievement('first_game');
      unlockAchievement('first_game');

      const achievements = learnerMeta().achievements.filter((a) => a === 'first_game');
      expect(achievements.length).toBe(1);
    });
  });

  describe('Tutorial', () => {
    it('should mark tutorial as seen', () => {
      const { markTutorialSeen } = useGameStore.getState();

      expect(useGameStore.getState().hasSeenTutorial).toBe(false);
      markTutorialSeen();
      expect(useGameStore.getState().hasSeenTutorial).toBe(true);
    });
  });

  describe('what a learner has met', () => {
    afterEach(() => vi.useRealTimers());

    it('is their own, for each game', () => {
      const { addLearner, noteAsked, restedFor, setActiveLearner } = useGameStore.getState();
      noteAsked('word_builder', ['KASS']);
      expect(restedFor('word_builder').rankOf('kass')).toBeGreaterThan(0);
      expect(restedFor('word_cascade').rankOf('kass')).toBe(0);
      setActiveLearner(addLearner({ displayName: 'Mia' }));
      expect(restedFor('word_builder').rankOf('kass')).toBe(0);
    });

    it('brings a missed one first the next day, until it goes right', () => {
      const { noteAnswer, noteAsked, restedFor } = useGameStore.getState();
      const rank = (item: string) => restedFor('word_builder').rankOf(item);
      vi.useFakeTimers({ now: new Date(2026, 0, 5, 20) });
      noteAsked('word_builder', ['kass']);
      vi.advanceTimersByTime(1000);
      noteAnswer('word_builder', 'kass', false);
      // The same word put right does not take it back.
      noteAnswer('word_builder', 'kass', true);
      expect(rank('kass')).toBeGreaterThan(0);
      expect(restedFor('word_builder').anyDue).toBe(false);

      vi.setSystemTime(new Date(2026, 0, 6, 7));
      expect(rank('kass')).toBeLessThan(0);
      expect(restedFor('word_builder').anyDue).toBe(true);
      noteAsked('word_builder', ['kass']);
      expect(rank('kass')).toBeGreaterThan(0);
      vi.advanceTimersByTime(1000);
      noteAnswer('word_builder', 'kass', true);
      vi.setSystemTime(new Date(2026, 0, 7, 7));
      expect(rank('kass')).toBeGreaterThan(0);
    });
  });
});
