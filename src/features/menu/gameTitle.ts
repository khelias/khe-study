import type { Translations } from '../../i18n';
import { GAME_CONFIG } from '../../games/data';
import { DEFAULT_LEARNER_NAME } from '../../stores/gameStoreHelpers';

/** A game's name as the menu shows it. */
export const gameTitle = (t: Translations, gameId: string): string =>
  t.games[gameId as keyof typeof t.games]?.title ?? GAME_CONFIG[gameId]?.title ?? gameId;

/** A learner's name, and the word for a learner while nobody has given one. */
export const learnerName = (t: Translations, name: string): string =>
  name === DEFAULT_LEARNER_NAME ? t.menuSpecific.learnersHeading : name;

/** A path sticker's name. */
export const stickerName = (t: Translations, id: string): string =>
  t.album.stickers[id as keyof typeof t.album.stickers] ?? id;

/** Days in a row with a finished path, as a line. */
export const streakText = (t: Translations, days: number): string =>
  (days === 1 ? t.path.streak_one : t.path.streak_other).replace('{count}', String(days));
