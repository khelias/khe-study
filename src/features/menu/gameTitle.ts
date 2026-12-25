import type { Translations } from '../../i18n';
import { GAME_CONFIG } from '../../games/data';
import { DEFAULT_LEARNER_NAME } from '../../stores/gameStoreHelpers';

/** A game's name as the menu shows it. */
export const gameTitle = (t: Translations, gameId: string): string =>
  t.games[gameId as keyof typeof t.games]?.title ?? GAME_CONFIG[gameId]?.title ?? gameId;

/** A name with the places where a narrow column may break it. */
export const breakable = (t: Translations, name: string): string =>
  name.replace(new RegExp(`(\\p{L})(${t.tileBreaks})`, 'gu'), '$1\u00AD$2');

/** The name somebody gave a learner, empty while nobody has. */
export const givenName = (name: string): string => (name === DEFAULT_LEARNER_NAME ? '' : name);

/** A learner's name, and the word for a learner while nobody has given one. */
export const learnerName = (t: Translations, name: string): string =>
  givenName(name) || t.menuSpecific.learnersHeading;

/** A sticker's name. */
export const stickerName = (t: Translations, id: string): string =>
  t.album.stickers[id as keyof typeof t.album.stickers] ?? id;

/** What the button that plays a game says. */
export const playLabel = (t: Translations, gameId: string): string =>
  t.path.playGame.replace('{game}', gameTitle(t, gameId));
