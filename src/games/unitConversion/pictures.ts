/** The bridge's pictures, drawn by `art/bridge.py`; a unit is the oak's. */
import { animalUrl } from '../../components/animals/pictures';
import { pieceUrl as oakUrl } from '../../components/oak/pictures';
import { BACKGROUND } from '../../components/world/pictures';
import { byName, pictureSet } from '../../components/world/pictureSet';
import { HERD, TRAVELLERS } from '../../engine/bridge';
import { pieceUrl as runUrl } from '../shapeDash/pictures';
import places from './art/places.json';

export type PieceName = keyof typeof places;

const URLS = byName(
  import.meta.glob<string>('./art/*.webp', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);

export const pieceUrl = (name: PieceName): string => URLS[name] ?? '';
export const pieceBox = (name: PieceName): readonly number[] => places[name];

export const BRIDGE = pictureSet([
  BACKGROUND.url,
  ...Object.values(URLS),
  runUrl('pool-left'),
  runUrl('pool-right'),
  oakUrl('squirrel-happy'),
  oakUrl('squirrel-oops'),
  ...[...new Set([...TRAVELLERS, ...HERD])].flatMap((who) => [
    animalUrl(`${who}-right`),
    animalUrl(`${who}-walk-right`),
  ]),
]);
