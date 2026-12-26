/** The four camps along the river and the map of it, drawn by `art/camp.py` and `art/map.py`. */
import type { CampAnimal, CampPlace, CampThing } from '../../meta/camps';
import type { Guest } from '../../meta/guests';
import { byName } from '../world/pictureSet';
import drawn from './art/places.json';
import river from './art/map.json';

const URLS = byName(
  import.meta.glob<string>('./art/*.webp', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);

/** Each thing by itself, without its shadow, to pick from. */
const CARDS = byName(
  import.meta.glob<string>('./cards/*.webp', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);

/** A thing over its camp's scene, in the scene's units. */
interface Layer {
  url: string;
  box: { left: number; top: number; width: number; height: number };
  /** How far down it stands: what stands lower is before the others. */
  foot: number;
}

const BOXES: Record<string, number[]> = { ...drawn.things, ...river.things };

function layer(name: string): Layer {
  const [left = 0, top = 0, width = 0, height = 0, foot = 0] = BOXES[name] ?? [];
  return { url: URLS[name] ?? '', box: { left, top, width, height }, foot };
}

export const sceneUrl = (name: CampPlace | 'map'): string => URLS[name] ?? '';
export const thingLayer = (place: CampPlace, thing: CampThing): Layer => layer(`${place}-${thing}`);
export const cardUrl = (place: CampPlace, thing: CampThing): string =>
  CARDS[`${place}-${thing}`] ?? '';
export const mapLayer = (name: CampPlace | 'raft'): Layer => layer(`map-${name}`);

/** Where the squirrel and the animals stand in every camp. */
export const SPOTS = Object.fromEntries(
  Object.entries(drawn.spots).map(([who, [x = 0, y = 0]]) => [who, { x, y }]),
) as Record<CampAnimal | 'squirrel', { x: number; y: number }>;

/** Lallipall's place in every camp, before everything a child has put there. */
export const HIS_PLACE = { x: 254, y: 626, size: 0.86 };

/** Where a camp's guests stand, in the order they come, among all that a full camp holds. */
export const GUEST_SPOTS: readonly { x: number; y: number }[] = [
  { x: 345, y: 500 },
  { x: 368, y: 622 },
  { x: 108, y: 622 },
  { x: 62, y: 560 },
  { x: 212, y: 598 },
];
export const GUEST_SIZES: Record<Guest, number> = {
  moose: 0.95,
  lynx: 0.85,
  badger: 0.8,
  'roe-deer': 0.9,
  mole: 0.7,
  boar: 0.85,
  beaver: 0.8,
  marten: 0.8,
  otter: 0.8,
  'raccoon-dog': 0.8,
  'red-deer': 0.9,
  stoat: 0.8,
  wolf: 0.95,
  capercaillie: 0.8,
  woodpecker: 0.75,
  raven: 0.75,
  jay: 0.75,
  duck: 0.7,
  rooster: 0.75,
  mouse: 0.7,
};

/** A point of the map, and how large things are there beside the first landing. */
export interface MapPoint {
  x: number;
  y: number;
  size: number;
}

const point = ([x = 0, y = 0, size = 1]: number[]): MapPoint => ({ x, y, size });

/** The camps on the map, and the raft's way from each to the next. */
export const STOPS: readonly MapPoint[] = river.stops.map(point);
export const LEGS: readonly (readonly MapPoint[])[] = river.legs.map((leg) => leg.map(point));
