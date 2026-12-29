/**
 * The child's own best in three games, shown at a round's end (ADR 0005 point 4). The longest snake is
 * in the stats, where it was before the others came.
 */
import type { LearnerProfile } from '../learner/types';
import { isRecord } from '../utils/isRecord';

/** Links of the snake, leaps a minute in a won race, or animals in the longest song repeated. */
export type RecordKind = 'snake' | 'race' | 'echo';
/** What is kept: those, and the points of an endless game, which has an end of its own. */
export type KeptKind = RecordKind | 'climb';
export type Records = Readonly<Record<string, number>>;
export const NO_RECORDS: Records = {};

/** A race has a record in each of its games, since their sums are not as quick to work out. */
const keyOf = (kind: KeptKind, gameType: string): string =>
  kind === 'race' || kind === 'climb' ? `${kind}:${gameType}` : kind;

/** The learner's best so far; 0 for none. */
export const bestOf = (
  { records, meta }: Pick<LearnerProfile, 'records' | 'meta'>,
  kind: KeptKind,
  gameType: string,
): number =>
  kind === 'snake' ? meta.stats.maxSnakeLength || 0 : (records[keyOf(kind, gameType)] ?? 0);

/** The records after a game made `value`; the same ones when it is no better. */
export function withRecord(
  records: Records,
  kind: Exclude<KeptKind, 'snake'>,
  gameType: string,
  value: number,
): Records {
  const key = keyOf(kind, gameType);
  return value > (records[key] ?? 0) ? { ...records, [key]: value } : records;
}

/** The record as a round began, and the best made in it. */
export interface RoundBest {
  before: number;
  made: number | null;
}

export interface ShownRecord {
  kind: RecordKind;
  value: number;
  /** Broken in this round; `before` is what it was, null for the first one. */
  broken: boolean;
  before: number | null;
}

/**
 * What a round's end says of the record: that it was broken, else what it is; nothing before the first
 * one, nor after a lost round that did not break it. Another round may have broken it while this one
 * was left, so the record is this round's only if it made the best there is.
 */
export function shownRecord(
  kind: RecordKind,
  best: number,
  { before, made }: RoundBest,
  reached: boolean,
): ShownRecord | null {
  const broken = made !== null && made > before && made >= best;
  if (best <= 0 || !(broken || reached)) return null;
  return { kind, value: best, broken, before: before > 0 ? before : null };
}

export const normalizeRecords = (value: unknown): Records =>
  Object.fromEntries(
    Object.entries(isRecord(value) ? value : {}).filter(
      (one): one is [string, number] =>
        typeof one[1] === 'number' && Number.isFinite(one[1]) && one[1] > 0,
    ),
  );
