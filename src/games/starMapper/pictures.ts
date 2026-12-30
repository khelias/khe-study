/** The night camp and the figures (`art/stars.py`); a figure's box is in the units of its stars' plane. */
import HAND from '../../components/pictures/hand.webp';
import { byName, pictureSet } from '../../components/world/pictureSet';
import camp from './art/camp.json';
import places from './art/places.json';

const URLS = byName(
  import.meta.glob<string>('./art/*.{webp,avif}', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);

type Piece = keyof typeof places;
/** Left, top, width, height and how many frames. */
type Place = readonly [number, number, number, number, number];

export const CAMP = { url: URLS.camp!, width: 1860, height: 924, ...camp };
export const OWL = { url: URLS.owl!, box: places.owl };
export const HAND_URL = HAND;
/** Where in the hand's picture the fingertip is, as a share of its width. */
export const FINGERTIP = { x: 0.42, y: 0.04 };

function placeOf(name: Piece): Place {
  const [left = 0, top = 0, width = 0, height = 0, frames = 1] = places[name];
  return [left, top, width, height, frames];
}

export interface FigurePicture {
  url: string;
  place: Place;
}

const FIGURES = new Map(
  (Object.keys(places) as Piece[]).map((name) => [
    name as string,
    { url: URLS[name]!, place: placeOf(name) },
  ]),
);

/** Alive, or as glass while it is not home yet; none for a figure that has no picture. */
export const figurePicture = (id: string, glass = false): FigurePicture | undefined =>
  FIGURES.get(glass ? `${id}-glass` : id);

export const STAR_PICTURES = pictureSet('star_mapper', [...Object.values(URLS), HAND]);

/** Its frames are at rest, halfway, all the way and a blink (`art/stars.py`). */
const [REST, HALF, FULL, BLINK] = [0, 1, 2, 3];
const BEAT = [REST, HALF, FULL, FULL, HALF, REST, HALF, FULL, FULL, HALF];
const BEAT_MS = 130;
const TURN_MS = 3400;
const BLINK_AT = 2500;

/** A figure moves twice, rests and blinks. */
export function figureFrame(ms: number, still: boolean): number {
  if (still) return REST;
  const at = ms % TURN_MS;
  if (at >= BLINK_AT && at < BLINK_AT + BEAT_MS) return BLINK;
  return BEAT[Math.floor(at / BEAT_MS)] ?? REST;
}
