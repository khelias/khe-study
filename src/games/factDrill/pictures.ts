/** The race's track and posts (`art/race.py`), with the run's squirrel and the animals it runs against. */
import { animalUrl, type AnimalName } from '../../components/animals/pictures';
import { CLEARING } from '../../components/oak/pictures';
import { byName, pictureSet } from '../../components/world/pictureSet';
import { RIVALS, type RivalAnimal } from '../../engine/race';
import { pieceUrl } from '../shapeDash/pictures';

const URLS = byName(
  import.meta.glob<string>('./art/*.webp', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);

/** In units, as in `art/race.py`; the track repeats every `width`, and its middle is its picture's. */
export const TRACK = { url: URLS.track ?? '', width: 920, height: 200 };
/** From the middle of its foot. */
export const POST = { url: URLS.finish ?? '', box: [-60, -200, 120, 240] };

export const walkOf = (animal: RivalAnimal): AnimalName => `${animal}-walk-right`;
export const LEAP = ['run-1', 'run-2', 'run-3', 'run-4', 'run-5', 'run-6'] as const;

export const RACE_PICTURES = pictureSet([
  ...Object.values(URLS),
  CLEARING.url,
  ...RIVALS.map(({ animal }) => animalUrl(walkOf(animal))),
  ...[...LEAP, 'wait' as const, 'oops' as const].map(pieceUrl),
]);
