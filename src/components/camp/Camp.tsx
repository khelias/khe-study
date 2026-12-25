/** What stands in a camp and who lives there, laid over its scene. */
import React from 'react';
import {
  animalsIn,
  type CampAnimal,
  type CampPlace,
  type Camps,
  type CampThing,
} from '../../meta/camps';
import { Animal } from '../animals/Animal';
import type { AnimalName } from '../animals/pictures';
import { Piece } from '../oak/Piece';
import { SPOTS, thingLayer } from './pictures';

const LIVING: Record<CampAnimal, { name: AnimalName; size: number }> = {
  bear: { name: 'bear', size: 1 },
  hare: { name: 'rabbit', size: 0.8 },
  hedgehog: { name: 'hedgehog', size: 0.85 },
  owl: { name: 'owl', size: 0.82 },
  fox: { name: 'fox', size: 0.92 },
  frog: { name: 'frog', size: 0.75 },
};

interface CampProps {
  camps: Camps;
  place: CampPlace;
  /** Just picked: it drops into its place, and who comes with it moves in. */
  fresh?: CampThing | null;
}

export const Camp: React.FC<CampProps> = ({ camps, place, fresh = null }) => {
  const things = camps.things[place];
  const animals = animalsIn(camps, place);
  const newcomer = fresh !== null ? animals[things.indexOf(fresh)] : undefined;
  const pieces = [
    ...things.map((thing) => {
      const { url, foot, box } = thingLayer(place, thing);
      return {
        foot,
        piece: (
          <img
            key={thing}
            src={url}
            alt=""
            draggable={false}
            data-camp-thing={thing}
            className={`pointer-events-none absolute max-w-none select-none ${thing === fresh ? 'camp-drops' : ''}`}
            style={box}
          />
        ),
      };
    }),
    ...animals.map((who) => {
      const { x, y } = SPOTS[who];
      return {
        foot: y,
        piece: (
          <Animal
            key={who}
            {...LIVING[who]}
            x={x}
            y={y}
            act="idle"
            className={who === newcomer ? 'camp-moves-in' : ''}
          />
        ),
      };
    }),
    {
      foot: SPOTS.squirrel.y,
      piece: (
        <Piece
          key="squirrel"
          name="squirrel-happy-right"
          {...SPOTS.squirrel}
          size={1.15}
          act="idle"
        />
      ),
    },
  ];
  // What stands further down the picture is nearer.
  return <>{pieces.sort((a, b) => a.foot - b.foot).map(({ piece }) => piece)}</>;
};
