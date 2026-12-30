/** The race's finish (`art/race.py`) and its stones, with the meadow and the animals that race on it. */
import { animalUrl, type AnimalName, SQUIRREL_URLS } from '../../components/animals/pictures';
import { byName, pictureSet } from '../../components/world/pictureSet';
import { RIVALS, type RivalAnimal } from '../../engine/race';
import { MEADOW, TREES } from '../mathSnake/pictures';
import { pieceBox, pieceUrl } from '../roboPath/pictures';

const URLS = byName(
  import.meta.glob<string>('./art/*.webp', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);

/** From the middle of its foot. */
export const POST = { url: URLS.finish ?? '', box: [-60, -200, 120, 240] };
/** Two of Roborada's slabs, by turns. */
export const stoneOf = (at: number) => {
  const name = at % 2 ? 'slab-2' : 'slab-1';
  return { url: pieceUrl(name), box: pieceBox(name) };
};

export const walkOf = (animal: RivalAnimal): AnimalName => `${animal}-walk-right`;

export const RACE_PICTURES = pictureSet('fact_drill', [
  ...Object.values(URLS),
  MEADOW.url,
  TREES.url,
  stoneOf(0).url,
  stoneOf(1).url,
  ...SQUIRREL_URLS,
  animalUrl('squirrel-right'),
  animalUrl('squirrel-walk'),
  animalUrl('squirrel-walk-right'),
  ...RIVALS.map(({ animal }) => animalUrl(walkOf(animal))),
]);
/** How the rival stands at the finish; the race does not wait for it. */
pictureSet(
  [],
  RIVALS.map(({ animal }) => animalUrl(`${animal}-right`)),
);
