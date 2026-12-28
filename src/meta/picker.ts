/** What the picker of games shows a child first. Pure rules; `features/menu/menuItems.ts` has the cards. */

/** So many of the child's own games stand first, and none before it has played that many. */
const OWN_GAMES = 3;
/** Once no more than so many are left to try, they are marked: before that, a mark on most says nothing. */
const FEW_NEW = 6;

export interface Menu<Item> {
  /** The games the child plays the most. */
  own: readonly Item[];
  rest: readonly Item[];
  /** Those marked as not played yet. */
  fresh: ReadonlySet<Item>;
}

export function pickMenu<Item>(
  items: readonly Item[],
  playsOf: (item: Item) => number,
): Menu<Item> {
  const played = items.filter((item) => playsOf(item) > 0);
  const own =
    played.length < OWN_GAMES
      ? []
      : [...played].sort((a, b) => playsOf(b) - playsOf(a)).slice(0, OWN_GAMES);
  const unplayed = items.filter((item) => !played.includes(item));
  return {
    own,
    rest: items.filter((item) => !own.includes(item)),
    fresh: new Set(unplayed.length <= FEW_NEW ? unplayed : []),
  };
}

export interface Packs<Pack> {
  suited: readonly Pack[];
  others: readonly Pack[];
}

/** The packs that suit the child, and the others. When none does, they are all to choose from. */
export function splitPacks<Pack>(
  packs: readonly Pack[],
  suits: (pack: Pack) => boolean,
): Packs<Pack> {
  const suited = packs.filter(suits);
  return suited.length > 0
    ? { suited, others: packs.filter((pack) => !suits(pack)) }
    : { suited: packs, others: [] };
}
