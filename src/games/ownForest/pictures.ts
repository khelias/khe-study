/**
 * The pictures of Oma mets: the clearing and its things by season (`art/forest.py`), the helps' own
 * (`art/deeds.py`, `art/foods.py`, `art/own.py`), and everyone as they look in a season.
 */
import {
  animalBox,
  animalUrl,
  facingOf,
  flyingOf,
  goingOf,
  type AnimalName,
  type Way,
} from '../../components/animals/pictures';
import type { PieceBox } from '../../components/world/FlatPiece';
import { byName, usePictures } from '../../components/world/pictureSet';
import {
  FOREST_THINGS,
  type ForestAnimal,
  type ForestThing,
  type Season,
} from '../../engine/ownForest';
import { runs, type Food } from './foods';
import places from './art/places.json';
import piecePlaces from './art/pieces/places.json';

export interface Drawing {
  url: string;
  box: PieceBox;
}

const URLS = byName(
  import.meta.glob<string>('./art/*.webp', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);
const BOXES: Readonly<Record<string, PieceBox | undefined>> = places;

const own = (name: string): Drawing => ({ url: URLS[name] ?? '', box: BOXES[name] ?? [] });

/** What a thing is drawn as: with the woodpecker's hollow, or with the beaver's lodge. */
export type Shape = ForestThing | 'oldtree-hollow' | 'pond-lodge';

export const clearingUrl = (season: Season): string => URLS[`clearing-${season}`] ?? '';
export const thingDrawing = (shape: Shape, season: Season): Drawing => own(`${shape}-${season}`);

/** What an animal leaves behind besides its tracks. */
export const signDrawing = (id: ForestAnimal): Drawing => own(`sign-${id}`);

/** The ground a track is shown on. */
export const soilOf = (season: Season): string =>
  season === 'winter' ? 'forest-soil forest-soil-winter' : 'forest-soil';

export type Going = Way | null;
const GOINGS: readonly Going[] = [null, 'left', 'right'];

const PIECES = byName(
  import.meta.glob<string>('./art/pieces/*.webp', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);
export type Piece = keyof typeof piecePlaces;
export const piece = (name: Piece): Drawing => ({
  url: PIECES[name] ?? '',
  box: piecePlaces[name],
});

/** The hare and the stoat are white and the bull moose without his antlers while there is snow. */
function dressed(id: ForestAnimal, season: Season): string {
  const winter = season === 'winter';
  if (id === 'rabbit') return winter ? 'hare' : 'hare-brown';
  if (id === 'stoat' && winter) return 'stoat-white';
  return id === 'moose' && winter ? 'moose-bare' : id;
}

const animal = (name: AnimalName | null): Drawing | null =>
  name && { url: animalUrl(name), box: animalBox(name) };
const NONE: Drawing = { url: '', box: [] };
/** Going that way, on the wing if it can and else on its feet; one that is drawn neither way stands. */
const drawing = (name: string, going: Going): Drawing =>
  animal(going && (flyingOf(name, going) ?? goingOf(name, going))) ??
  animal(facingOf(name, 'left')) ??
  NONE;

/** One of them, standing or going. */
export const look = (id: ForestAnimal, season: Season, going: Going = null): Drawing =>
  drawing(dressed(id, season), going);

/** All of `look` for one that goes, to have them before it does. */
export const everyLook = (id: ForestAnimal, season: Season): Drawing[] =>
  GOINGS.map((going) => look(id, season, going));

/** Whether it is drawn on the wing. */
export const flies = (id: ForestAnimal): boolean => flyingOf(id, 'left') !== null;

/** One that sits where it came, looking the way it went. */
export const facing = (id: ForestAnimal, season: Season, left: boolean): Drawing =>
  animal(facingOf(dressed(id, season), left ? 'left' : 'right')) ?? look(id, season);

/** A food as it lies there, or an animal that is caught as it runs by. */
export const foodDrawing = (food: Food, season: Season, going: Going = null): Drawing =>
  runs(food) ? look(food, season, going) : piece(food === 'acorn' ? food : `food-${food}`);

const YOUNG: Readonly<Partial<Record<ForestAnimal, string>>> = {
  moose: 'moose-bare',
  rabbit: 'hare-brown',
};
const youngName = (id: ForestAnimal) => `young-${YOUNG[id] ?? id}`;
export const drawnYoung = (id: ForestAnimal): boolean => facingOf(youngName(id), 'left') !== null;
/** Its young one, standing or running. */
export const lookYoung = (id: ForestAnimal, going: Going = null): Drawing =>
  drawing(youngName(id), going);

/** Every picture the games and the book may show, in any season: a dam is always built in autumn. */
export const allUrls = (ids: readonly ForestAnimal[]): string[] => [
  ...new Set(
    [
      ...Object.values(URLS),
      ...Object.values(PIECES),
      ...ids.flatMap((id) =>
        [
          ...everyLook(id, 'winter'),
          ...everyLook(id, 'summer'),
          ...(drawnYoung(id) ? GOINGS.map((going) => lookYoung(id, going)) : []),
        ].map(({ url }) => url),
      ),
    ].filter(Boolean),
  ),
];

/** Whether all that a screen shows is in memory: the ground of these seasons, and what it draws besides. */
export function useLoaded(drawings: () => readonly Drawing[], seasons: readonly Season[]): boolean {
  return usePictures(
    [
      ...new Set([
        ...seasons.flatMap((season) => [
          clearingUrl(season),
          ...FOREST_THINGS.map((thing) => thingDrawing(thing, season).url),
        ]),
        ...drawings().map(({ url }) => url),
      ]),
    ].filter(Boolean),
  );
}
