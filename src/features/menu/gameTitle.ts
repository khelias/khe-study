import type { Translations } from '../../i18n';
import { GAME_CONFIG } from '../../games/data';
import { DEFAULT_LEARNER_NAME } from '../../stores/gameStoreHelpers';

/** A game's name as the menu shows it. */
export const gameTitle = (t: Translations, gameId: string): string =>
  t.games[gameId as keyof typeof t.games]?.title ?? GAME_CONFIG[gameId]?.title ?? gameId;

/** A name with the places where a narrow column may break it. */
export const breakable = (t: Translations, name: string): string =>
  name.replace(new RegExp(`(\\p{L})(${t.tileBreaks})`, 'gu'), '$1\u00AD$2');

/** A learner's name, and the word for a learner while nobody has given one. */
export const learnerName = (t: Translations, name: string): string =>
  name === DEFAULT_LEARNER_NAME ? t.menuSpecific.learnersHeading : name;

/** A path sticker's name. */
export const stickerName = (t: Translations, id: string): string =>
  t.album.stickers[id as keyof typeof t.album.stickers] ?? id;

/** Days in a row with a finished path, as a line. */
export const streakText = (t: Translations, days: number): string =>
  (days === 1 ? t.path.streak_one : t.path.streak_other).replace('{count}', String(days));
