import type { Translations } from '../../i18n';
import { FULL_CAMPS_STARS, isBare, roomForPick, type Camps } from '../../meta/camps';
import type { GamePath } from '../../meta/types';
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

/** How many games are left of a set, and what they bring. */
export function setLine(t: Translations, path: GamePath, camps: Camps): string {
  const left = path.slots.filter(({ done }) => !done).length;
  const { first, whole, left: more, starsWhole, starsLeft } = t.path.brings;
  const picks = roomForPick(camps);
  if (picks && isBare(camps) && !(left in more)) return first;
  const some: Record<number, string> = picks ? more : starsLeft;
  return (some[left] ?? (picks ? whole : starsWhole)).replace('{count}', String(FULL_CAMPS_STARS));
}

/** What the button that plays a game says. */
export const playLabel = (t: Translations, gameId: string): string =>
  t.path.playGame.replace('{game}', gameTitle(t, gameId));
