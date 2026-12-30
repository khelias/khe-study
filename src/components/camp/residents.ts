/** Who lives in a camp and who visits it, each with its picture, its voice, its name and its place. */
import { animalsIn, type CampAnimal, type CampPlace, type Camps } from '../../meta/camps';
import type { Diner } from '../../meta/food';
import { guestsIn, type Guest, type Guests } from '../../meta/guests';
import type { AnimalName } from '../animals/pictures';
import { GUEST_SIZES, LIVING } from './pictures';
import { siteOf, STANDS, type Spot } from './sites';

export interface Living extends Spot {
  who: Diner;
  name: AnimalName;
  /** Its voice goes by this name. */
  voice: string;
  guest: boolean;
  size: number;
  label: string;
}

interface Names {
  animals: Readonly<Record<CampAnimal | 'squirrel', string>>;
  guests: Readonly<Record<Guest, string>>;
}

export function residentsOf(
  camps: Camps,
  guests: Guests,
  place: CampPlace,
  names: Names,
): readonly Living[] {
  const { spots } = siteOf(place);
  return [
    {
      who: 'squirrel',
      name: 'squirrel-right',
      voice: 'squirrel',
      guest: false,
      size: 1.15,
      ...spots.squirrel,
      label: names.animals.squirrel,
    },
    ...animalsIn(camps, place).map((who) => ({
      who,
      voice: LIVING[who].name,
      guest: false,
      ...LIVING[who],
      ...spots[who],
      label: names.animals[who],
    })),
    ...guestsIn(guests, place).map((who, i) => ({
      who,
      name: who,
      voice: who,
      guest: true,
      size: GUEST_SIZES[who],
      ...STANDS[i]!,
      label: names.guests[who],
    })),
  ];
}
