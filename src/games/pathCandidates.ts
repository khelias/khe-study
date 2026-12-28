/**
 * The games the path may pick (src/meta/path.ts), read from the game
 * configs and the skills each binding records.
 */

import { LEGACY_GAME_SKILL_IDS } from '../learner/legacyProgress';
import type { SchoolStage } from '../learner/schoolStage';
import { readableFor, suitsStage, type PathCandidate } from '../meta/path';
import { lacksWebgl } from '../utils/webgl';
import { CATEGORIES, GAME_CONFIG, getMechanicIdForGame } from './data';
import { OUTGROWN, SUITS_FROM } from './startLevels';

export const PATH_CANDIDATES: readonly PathCandidate[] = Object.entries(GAME_CONFIG).map(
  ([gameId, config]) => ({
    gameId,
    mechanicId: getMechanicIdForGame(gameId),
    subject: config.category,
    skillIds: LEGACY_GAME_SKILL_IDS[gameId] ?? [],
    needsReading: config.needsReading ?? false,
    sums: config.sums ?? false,
    suitsFrom: SUITS_FROM[gameId],
    outgrownAt: OUTGROWN[gameId],
  }),
);

/** Whether a game asks what a child of a stage learns; every one does while the stage is not known. */
export const suitsGame = (gameId: string, stage: SchoolStage | undefined): boolean =>
  stage === undefined || PATH_CANDIDATES.some((c) => c.gameId === gameId && suitsStage(c, stage));

/** Those this device can play. */
export const pathCandidates = (): readonly PathCandidate[] =>
  lacksWebgl()
    ? PATH_CANDIDATES.filter((c) => !GAME_CONFIG[c.gameId]?.needsWebgl)
    : PATH_CANDIDATES;

type FocusSubject = { subject: string; skillIds: readonly string[] };

const subjectsOf = (candidates: readonly PathCandidate[]): FocusSubject[] =>
  Object.keys(CATEGORIES).map((subject) => ({
    subject,
    skillIds: [
      ...new Set(candidates.filter((c) => c.subject === subject).flatMap((c) => c.skillIds)),
    ],
  }));

/** The subjects a parent can focus on, each with the skills its games practise. */
export const FOCUS_SUBJECTS: readonly FocusSubject[] = subjectsOf(PATH_CANDIDATES);

/** The focuses the path can serve for a learner of a stage. */
export const focusSubjectsFor = (stage: SchoolStage | undefined): FocusSubject[] =>
  subjectsOf(readableFor(PATH_CANDIDATES, stage)).filter((s) => s.skillIds.length > 0);

/** The subject whose games practise a skill. */
export const subjectOfSkill = (skillId: string): string | null =>
  FOCUS_SUBJECTS.find((s) => s.skillIds.includes(skillId))?.subject ?? null;
