import { describe, expect, it } from 'vitest';
import { STAGE } from '../../learner';
import { pickPath } from '../../meta/path';
import { CATEGORIES, GAME_CONFIG } from '../data';
import { noteWebgl } from '../../utils/webgl';
import {
  FOCUS_SUBJECTS,
  focusSubjectsFor,
  PATH_CANDIDATES,
  pathCandidates,
} from '../pathCandidates';

describe('pathCandidates', () => {
  it('offers every game with its subject and skills', () => {
    const candidates = PATH_CANDIDATES;
    expect(candidates.map((c) => c.gameId).sort()).toEqual(Object.keys(GAME_CONFIG).sort());
    expect(candidates.find((c) => c.gameId === 'word_builder')).toMatchObject({
      subject: 'language',
      needsReading: true,
    });
  });

  it('leaves out a game in 3D where the device draws none', () => {
    const ids = () => pathCandidates().map((c) => c.gameId);
    expect(ids()).toContain('lallipall');
    noteWebgl(false);
    expect(ids()).not.toContain('lallipall');
    expect(ids()).toContain('word_builder');
    noteWebgl(true);
    expect(ids()).toContain('lallipall');
  });

  it('brings a child of any stage a day with one game of sums at most, and none first', () => {
    const sums = new Set(PATH_CANDIDATES.filter((c) => c.sums).map((c) => c.gameId));
    expect(sums).toContain('memory_math');
    for (const stage of [undefined, ...Object.values(STAGE)]) {
      const lastDays: Record<string, string> = {};
      const met = new Set<string>();
      for (let i = 1; i <= 31; i++) {
        const day = `2026-12-${String(i).padStart(2, '0')}`;
        const child = { id: 'mia', stage, skills: {}, focus: null, recent: [], sets: 0, lastDays };
        const path = pickPath(child, PATH_CANDIDATES, day);
        expect(new Set(path).size, `${stage} ${day}`).toBe(3);
        expect(sums.has(path[0]!), `${stage} ${day}`).toBe(false);
        expect(path.filter((id) => sums.has(id)).length).toBeLessThanOrEqual(1);
        for (const id of path) {
          lastDays[id] = day;
          met.add(id);
        }
      }
      // Those with sums still take their turn.
      expect([...met].some((id) => sums.has(id))).toBe(true);
    }
  });

  it('has Peitus for a child who does not read, and not the games that still need it', () => {
    const met = new Set<string>();
    const lastDays: Record<string, string> = {};
    for (let i = 1; i <= 31; i++) {
      const day = `2026-12-${String(i).padStart(2, '0')}`;
      const child = {
        id: 'mia',
        stage: STAGE.kindergarten,
        skills: {},
        focus: null,
        recent: [],
        sets: 0,
        lastDays,
      };
      for (const id of pickPath(child, PATH_CANDIDATES, day)) {
        met.add(id);
        lastDays[id] = day;
      }
    }
    expect(met).toContain('sentence_logic');
    expect(PATH_CANDIDATES.filter((c) => c.needsReading && met.has(c.gameId))).toEqual([]);
  });

  it('gives each subject the distinct skills of its games', () => {
    const subjects = FOCUS_SUBJECTS;
    expect(subjects.map((s) => s.subject)).toEqual(Object.keys(CATEGORIES));
    for (const { skillIds } of subjects) {
      expect(new Set(skillIds).size).toBe(skillIds.length);
    }
    expect(subjects.find((s) => s.subject === 'math')!.skillIds.length).toBeGreaterThan(3);
  });

  it('offers a learner who does not read only focuses with games that need no reading', () => {
    const young = focusSubjectsFor(0).flatMap((s) => s.skillIds);
    const all = FOCUS_SUBJECTS.flatMap((s) => s.skillIds);
    expect(young.length).toBeLessThan(all.length);
    expect(young).not.toContain('language.syllabification');
    expect(focusSubjectsFor(4).flatMap((s) => s.skillIds)).toEqual(all);
  });
});
