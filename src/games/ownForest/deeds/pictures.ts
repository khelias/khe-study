/** Draft: the deeds' own pictures (`art/deeds.py`), and everyone of the cast as they look in a season. */
import { animalBox, animalUrl, type AnimalName } from '../../../components/animals/pictures';
import { byName, pictureSet, type PictureSet } from '../../../components/world/pictureSet';
import { FOREST_THINGS, isAnimal, type Season } from '../../../engine/ownForest';
import { clearingUrl, figure, thingDrawing, type Drawing, type Going } from '../pictures';
import { runs, type Food } from './foods';
import places from './art/places.json';

const URLS = byName(
  import.meta.glob<string>('./art/*.webp', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);
export type DeedPiece = keyof typeof places;
export const piece = (name: DeedPiece): Drawing => ({ url: URLS[name] ?? '', box: places[name] });

/** One of the cast, standing or going; without steps of its own it only stands. */
export function look(id: string, season: Season, going: Going = null): Drawing {
  if (isAnimal(id)) {
    const drawing = figure(id, season, going);
    return drawing.url ? drawing : figure(id, season);
  }
  const name = id === 'stoat' && season === 'winter' ? 'stoat-white' : id;
  const named = (one: string) => ({
    url: animalUrl(one as AnimalName),
    box: animalUrl(one as AnimalName) ? animalBox(one as AnimalName) : [],
  });
  const steps = going && named(`${name}-walk${going === 'right' ? '-right' : ''}`);
  return steps && steps.url ? steps : named(name);
}

/** A food as it lies there, or an animal that is caught as it runs by. */
export const foodDrawing = (food: Food, season: Season, going: Going = null): Drawing =>
  runs(food)
    ? look(food, season, going)
    : piece(food === 'acorn' ? 'acorn' : (`food-${food}` as DeedPiece));

const YOUNG: Readonly<Record<string, string>> = { moose: 'moose-bare', rabbit: 'hare-brown' };
const youngName = (id: string, going: Going = null) =>
  `young-${YOUNG[id] ?? id}${going ? `-walk${going === 'right' ? '-right' : ''}` : ''}` as AnimalName;
export const drawnYoung = (id: string): boolean => animalUrl(youngName(id)) !== '';
/** Its young one, standing or running. */
export function lookYoung(id: string, going: Going = null): Drawing {
  const name = animalUrl(youngName(id, going)) ? youngName(id, going) : youngName(id);
  return { url: animalUrl(name), box: animalBox(name) };
}

const sets = new Map<string, PictureSet>();
/** What a deed shows, kept in memory by its key; it starts when all of it is there. */
export function useLoaded(
  key: string,
  drawings: () => readonly Drawing[],
  seasons: readonly Season[],
) {
  let set = sets.get(key);
  if (!set) {
    const urls = [
      ...seasons.flatMap((season) => [
        clearingUrl(season),
        ...FOREST_THINGS.map((thing) => thingDrawing(thing, season).url),
      ]),
      ...drawings().map(({ url }) => url),
    ];
    set = pictureSet([...new Set(urls)].filter(Boolean));
    sets.set(key, set);
  }
  return set.useReady();
}
