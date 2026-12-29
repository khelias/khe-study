import type { Translations } from '../../i18n';
import { FULL_CAMPS_STARS, isBare, type Camps } from '../../meta/camps';
import { nextBrings, type Guests } from '../../meta/guests';
import { isOpenFree } from '../../meta/path';
import type { GamePath, PathSlot } from '../../meta/types';
import { GAME_CONFIG } from '../../games/data';
import { DEFAULT_LEARNER_NAME } from '../../stores/gameStoreHelpers';

/** A game's name as the menu shows it. */
export const gameTitle = (t: Translations, gameId: string): string =>
  t.games[gameId as keyof typeof t.games]?.title ?? GAME_CONFIG[gameId]?.title ?? gameId;

/** What a place of the path is called: its game, or that the child picks one. */
export const slotTitle = (t: Translations, slot: PathSlot): string =>
  isOpenFree(slot) ? t.path.free : gameTitle(t, slot.gameId);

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
export function setLine(t: Translations, path: GamePath, camps: Camps, guests: Guests): string {
  const left = path.slots.filter(({ done }) => !done).length;
  const brings = nextBrings(camps, guests);
  const { whole, left: more }: { whole: string; left: Record<number, string> } =
    t.path.brings[brings];
  if (brings === 'pick' && isBare(camps) && !(left in more)) return t.path.brings.first;
  return (more[left] ?? whole).replace('{count}', String(FULL_CAMPS_STARS));
}

/** What the button that plays a game says. */
export const playLabel = (t: Translations, gameId: string): string =>
  t.path.playGame.replace('{game}', gameTitle(t, gameId));
