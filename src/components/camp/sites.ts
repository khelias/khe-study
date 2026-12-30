/**
 * Where everybody and everything has its place in a camp. A site is two phones wide, and the child moves it by the
 * finger: the fire, the tent and the shore to the left, and to the right the big thing and what is round it. The row
 * before all of them is kept free: Lallipall goes there along with the child, and the basket of food beside him.
 */
import {
  animalsIn,
  type CampAnimal,
  type CampPlace,
  type Camps,
  type CampThing,
} from '../../meta/camps';
import { guestsIn, type Guests } from '../../meta/guests';
import { SCENE } from '../scenes/fit';
import drawn from './art/places.json';

export interface Spot {
  x: number;
  y: number;
}

interface Site {
  spots: Record<CampAnimal | 'squirrel', Spot>;
  /** How far a thing stands from where it was drawn. */
  moved: Partial<Record<CampThing, Spot>>;
}

const WIDE = 2 * SCENE.phone;

const DRAWN = Object.fromEntries(
  Object.entries(drawn.spots).map(([who, [x = 0, y = 0]]) => [who, { x, y }]),
) as Site['spots'];

const SPOTS: Site['spots'] = {
  ...DRAWN,
  hare: { x: 240, y: 512 },
  hedgehog: { x: 130, y: 572 },
  frog: { x: 198, y: 576 },
  owl: { x: 690, y: 542 },
  fox: { x: 590, y: 584 },
};

/** Where the guests stand, in the order they come. */
export const STANDS: readonly Spot[] = [
  { x: 434, y: 538 },
  { x: 750, y: 588 },
  { x: 346, y: 510 },
  { x: 352, y: 590 },
  { x: 524, y: 528 },
];

const SITES: Record<CampPlace, Site> = {
  summer: {
    spots: { ...SPOTS, squirrel: { x: 92, y: 522 } },
    moved: {
      treehouse: { x: 330, y: 72 },
      picnic: { x: 238, y: 30 },
      telescope: { x: 392, y: 40 },
    },
  },
  autumn: {
    spots: { ...SPOTS, owl: { x: 664, y: 556 } },
    moved: {
      windmill: { x: 330, y: 72 },
      barrow: { x: 224, y: 40 },
      scarecrow: { x: 400, y: 40 },
      'leaf-pile': { x: 95, y: 0 },
    },
  },
  winter: {
    spots: { ...SPOTS, owl: { x: 658, y: 556 } },
    moved: {
      'ice-slide': { x: 330, y: 72 },
      sledge: { x: 250, y: 38 },
      snowman: { x: 392, y: 42 },
      igloo: { x: 105, y: 8 },
    },
  },
  sea: {
    spots: SPOTS,
    moved: {
      lighthouse: { x: 340, y: 72 },
      parasol: { x: 395, y: 42 },
      treasure: { x: 270, y: 100 },
      hut: { x: 160, y: 50 },
      'beach-ball': { x: 20, y: 0 },
    },
  },
};

export const siteOf = (place: CampPlace): Site => SITES[place];

/** How wide a camp is now: no wider than the screen until something or somebody stands further off. */
export function wideOf(camps: Camps, guests: Guests, place: CampPlace): number {
  const { spots, moved } = siteOf(place);
  const further =
    camps.things[place].some((thing) => (moved[thing]?.x ?? 0) > SCENE.phone / 2) ||
    animalsIn(camps, place).some((who) => spots[who].x > SCENE.phone) ||
    guestsIn(guests, place).some((_, i) => STANDS[i]!.x > SCENE.phone);
  return further ? WIDE : SCENE.phone;
}
