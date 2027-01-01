import { joinClimbs, type Climb } from '../engine/lallipall';
import { APP_KEY, LOCALE_KEY } from '../games/appKey';
import type { LearnerProfile } from '../learner';
import { savedState, takeNewerSave, useGameStore, type SavedState } from '../stores/gameStore';
import { setLocale } from '../i18n';
import { createActiveLearnerProfile, DEFAULT_LEARNER_NAME } from '../stores/gameStoreHelpers';
import { migrateGameStoreState } from '../stores/gameStoreMigration';
import { ARRIVAL, ASKED_KEY } from './arrival';
import { readSave } from './readSave';

const roundsPlayed = (learner: LearnerProfile) => learner.meta.stats.gamesPlayed;

/** What the games without answers keep, to tell whether anything was done in them. */
const kept = ({ ladder, forest, songs }: LearnerProfile) => JSON.stringify([ladder, forest, songs]);

/**
 * The learner a device makes for itself, with nothing answered or won. Opening a game is not
 * enough: a deep link does that by itself.
 */
function isUntouched(learner: LearnerProfile): boolean {
  const { stats, stars } = learner.meta;
  return (
    learner.displayName === DEFAULT_LEARNER_NAME &&
    stars === 0 &&
    stats.collectedStars === 0 &&
    stats.correctAnswers + stats.wrongAnswers === 0 &&
    kept(learner) === kept(createActiveLearnerProfile())
  );
}

const afterFirst = (tracks: Climb['won']) =>
  Object.fromEntries(Object.entries(tracks).filter(([at]) => at !== '0'));

/** Has done no more than the first throw, which comes before the old progress is fetched. */
const hasOnlyThrown = (learner: LearnerProfile): boolean => {
  const { won, missed } = learner.ladder;
  const ladder = { ...learner.ladder, won: afterFirst(won), missed: afterFirst(missed) };
  return isUntouched({ ...learner, ladder });
};

/**
 * Two devices' saves as one, learner by learner: the same learner is kept once, as the one with more
 * rounds played but with the map of Lallipall from both, and an untouched default learner gives way. So does
 * one who has only thrown, to someone who has played, where nobody here has done more. Merging the same
 * save again changes nothing.
 */
export function mergeSaves(here: SavedState, arriving: SavedState): SavedState {
  const byId = new Map(here.learners.map((learner) => [learner.id, learner]));
  for (const learner of arriving.learners) {
    const own = byId.get(learner.id);
    if (!own) {
      byId.set(learner.id, learner);
      continue;
    }
    const [more, less] =
      roundsPlayed(learner) > roundsPlayed(own) ? [learner, own] : [own, learner];
    byId.set(learner.id, { ...more, ladder: joinClimbs(more.ladder, less.ladder) });
  }
  const all = [...byId.values()];
  const arrives = new Set(arriving.learners.map(({ id }) => id));
  const isNewDevice =
    here.learners.every(isUntouched) ||
    (here.learners.every(hasOnlyThrown) && !arriving.learners.every(isUntouched));
  const touched = all.filter(
    (learner) => !isUntouched(learner) && (!isNewDevice || arrives.has(learner.id)),
  );
  const learners = touched.length > 0 ? touched : all.slice(0, 1);
  // A device nobody has played on takes the arriving settings.
  const base = isNewDevice ? arriving : here;
  const find = (id: string) => learners.find((learner) => learner.id === id);
  const active = find(base.activeLearnerId) ?? find(arriving.activeLearnerId) ?? learners[0]!;
  return {
    ...base,
    learners,
    activeLearnerId: active.id,
    activeLearnerProfile: active,
    hasSeenTutorial: here.hasSeenTutorial || arriving.hasSeenTutorial,
    // No save carries a parent's consent.
    sharesPlay: here.sharesPlay,
  };
}

/** Joins a stored save, of this or an older version, with the one here. False when it cannot be read. */
function takeStore(stored: string): boolean {
  try {
    const { state, version } = JSON.parse(stored) as { state: unknown; version: number };
    const arriving = migrateGameStoreState(state, version) as SavedState;
    takeNewerSave();
    useGameStore.setState(mergeSaves(savedState(useGameStore.getState()), arriving));
    return true;
  } catch {
    return false;
  }
}

/** The progress here for `takePasted` on another device or in the installed app; null when nothing was played. */
export function copyableSave(): string | null {
  const stored = localStorage.getItem(APP_KEY);
  if (!stored || useGameStore.getState().learners.every(isUntouched)) return null;
  return JSON.stringify({ s: stored, l: localStorage.getItem(LOCALE_KEY) });
}

/** The save the parent pasted; the old address's page or `copyableSave` made it. */
export function takePasted(text: string): boolean {
  const save = readSave(text);
  if (!save?.store || !takeStore(save.store)) return false;
  if (save.locale && !localStorage.getItem(LOCALE_KEY)) setLocale(save.locale);
  localStorage.setItem(ASKED_KEY, 'asked');
  return true;
}

/** What the arrival script could not store itself, since this device had a save. */
export function takeWaitingArrival(): void {
  const waiting = sessionStorage.getItem(ARRIVAL);
  if (waiting === null) return;
  takeStore(waiting);
  sessionStorage.removeItem(ARRIVAL);
}
