/** The pictures of Oma mets: the clearing and its things by season (`art/forest.py`), and what animals leave (`art/signs.py`). */
import { useEffect } from 'react';
import { animalBox, animalUrl, type AnimalName } from '../../components/animals/pictures';
import { pieceBox as oakBox, pieceUrl as oakUrl } from '../../components/oak/pictures';
import type { PieceBox } from '../../components/world/FlatPiece';
import { byName, pictureSet, type PictureSet } from '../../components/world/pictureSet';
import {
  FOREST_ANIMALS,
  FOREST_THINGS,
  isAbout,
  isAnimal,
  seasonOf,
  type ForestAnimal,
  type ForestOption,
  type ForestThing,
  type Season,
} from '../../engine/ownForest';
import { ANIMAL_ITEMS } from '../../curriculum/packs/nature/forest';
import places from './art/places.json';
import { DWELLINGS, GUEST_AT } from './layout';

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

/** What an animal leaves behind besides its tracks; the bat is seen in the evening sky itself. */
export const signDrawing = (animal: ForestAnimal): Drawing =>
  animal === 'bat' ? animalDrawing('bat') : own(`sign-${animal}`);

/** The ground a track is shown on. */
export const soilOf = (season: Season): string =>
  season === 'winter' ? 'forest-soil forest-soil-winter' : 'forest-soil';

export type Going = 'left' | 'right' | null;

/** The hare is white and the bull moose without his antlers while there is snow. */
function dressed(animal: ForestAnimal, season: Season): string {
  if (animal === 'rabbit') return season === 'winter' ? 'hare' : 'hare-brown';
  return animal === 'moose' && season === 'winter' ? 'moose-bare' : animal;
}

const drawn = (name: string): name is AnimalName => animalUrl(name as AnimalName) !== '';

function animalDrawing(name: string): Drawing {
  if (name === 'squirrel') return { url: oakUrl('squirrel-happy'), box: oakBox('squirrel-happy') };
  return drawn(name) ? { url: animalUrl(name), box: animalBox(name) } : { url: '', box: [] };
}

/** An animal standing, or walking to one side. */
export function figure(animal: ForestAnimal, season: Season, going: Going = null): Drawing {
  const name = dressed(animal, season);
  return animalDrawing(going ? `${name}-walk${going === 'right' ? '-right' : ''}` : name);
}

/** What an option looks like, on its card and where it is told. */
export const optionDrawing = (option: ForestOption, season: Season): Drawing =>
  isAnimal(option)
    ? figure(option, season)
    : thingDrawing(option === 'hollow' ? 'oldtree-hollow' : option, season);

const standing = (season: Season): Drawing[] => [
  ...FOREST_THINGS.map((thing) => thingDrawing(thing, season)),
  thingDrawing('oldtree-hollow', season),
  thingDrawing('pond-lodge', season),
  ...FOREST_ANIMALS.flatMap((animal) => [signDrawing(animal), figure(animal, season)]),
];

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

/** The steps of those who are about: both ways of one that roams, and the others' only way home. */
const walking = (season: Season): Drawing[] =>
  FOREST_ANIMALS.filter((animal) =>
    MONTHS.some((month) => seasonOf(month) === season && isAbout(ANIMAL_ITEMS[animal], month)),
  ).flatMap((animal) => {
    const { home, roam } = DWELLINGS[animal];
    const ways: Going[] = roam ? ['left', 'right'] : [home[0] < GUEST_AT[0] ? 'left' : 'right'];
    return ways.map((going) => figure(animal, season, going));
  });

const urlsOf = (drawings: Drawing[]): string[] =>
  [...new Set(drawings.map(({ url }) => url))].filter(Boolean);

const sets = new Map<Season, Pick<PictureSet, 'useReady'>>();

/** One season's pictures. The game waits for what stands there, and not for the steps. */
export function forestPictures(season: Season): Pick<PictureSet, 'useReady'> {
  let set = sets.get(season);
  if (!set) {
    const stands = pictureSet([clearingUrl(season), ...urlsOf(standing(season))]);
    const walks = pictureSet(urlsOf(walking(season)));
    set = {
      useReady: () => {
        const ready = stands.useReady();
        useEffect(() => {
          if (ready) walks.fetch();
        }, [ready]);
        return ready;
      },
    };
    sets.set(season, set);
  }
  return set;
}
// Known from the start, so that this season's come with the other games' pictures.
forestPictures(seasonOf(new Date().getMonth() + 1));
