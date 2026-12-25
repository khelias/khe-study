/**
 * The pictures of Oma mets: the clearing and its things by season (`art/forest.py`), the helps' own
 * (`art/deeds.py`, `art/foods.py`, `art/own.py`), and everyone as they look in a season.
 */
import { animalBox, animalUrl, type AnimalName } from '../../components/animals/pictures';
import { pieceBox as oakBox, pieceUrl as oakUrl } from '../../components/oak/pictures';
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

export type Going = 'left' | 'right' | null;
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

function animal(name: string): Drawing | null {
  if (name === 'squirrel') return { url: oakUrl('squirrel-happy'), box: oakBox('squirrel-happy') };
  const url = animalUrl(name as AnimalName);
  return url ? { url, box: animalBox(name as AnimalName) } : null;
}
const NONE: Drawing = { url: '', box: [] };
const stepsOf = (name: string, going: Going) =>
  going && animal(`${name}-walk${going === 'right' ? '-right' : ''}`);

/** One of them, standing or going; without steps of its own it only stands. */
export function look(id: ForestAnimal, season: Season, going: Going = null): Drawing {
  const name = dressed(id, season);
  return stepsOf(name, going) ?? animal(name) ?? NONE;
}

/** A food as it lies there, or an animal that is caught as it runs by. */
export const foodDrawing = (food: Food, season: Season, going: Going = null): Drawing =>
  runs(food) ? look(food, season, going) : piece(food === 'acorn' ? food : `food-${food}`);

const YOUNG: Readonly<Partial<Record<ForestAnimal, string>>> = {
  moose: 'moose-bare',
  rabbit: 'hare-brown',
};
const youngName = (id: ForestAnimal) => `young-${YOUNG[id] ?? id}`;
export const drawnYoung = (id: ForestAnimal): boolean => animal(youngName(id)) !== null;
/** Its young one, standing or running. */
export const lookYoung = (id: ForestAnimal, going: Going = null): Drawing =>
  stepsOf(youngName(id), going) ?? animal(youngName(id)) ?? NONE;

/** Every picture the games and the book may show, in any season: a dam is always built in autumn. */
export const allUrls = (ids: readonly ForestAnimal[]): string[] => [
  ...new Set(
    [
      ...Object.values(URLS),
      ...Object.values(PIECES),
      ...ids.flatMap((id) =>
        GOINGS.flatMap((going) => [
          look(id, 'winter', going).url,
          look(id, 'summer', going).url,
          drawnYoung(id) ? lookYoung(id, going).url : '',
        ]),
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
