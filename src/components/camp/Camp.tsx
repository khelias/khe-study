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
import { Lallipall } from '../lallipall/Lallipall';
import { Thing } from '../pictures/Thing';
import { Piece } from '../oak/Piece';
import { useTranslation } from '../../i18n/useTranslation';
import { HIS_PLACE, SPOTS, thingLayer } from './pictures';

const LIVING: Record<CampAnimal, { name: AnimalName; size: number }> = {
  bear: { name: 'bear', size: 1 },
  hare: { name: 'rabbit', size: 0.8 },
  hedgehog: { name: 'hedgehog', size: 0.85 },
  owl: { name: 'owl', size: 0.82 },
  fox: { name: 'fox', size: 0.92 },
  frog: { name: 'frog', size: 0.75 },
};

/** Where the scenes' fire burns, in every camp. */
const FIRE = { x: 176.5, y: 503, size: 80 };

interface CampProps {
  camps: Camps;
  place: CampPlace;
  /** Just picked: it drops into its place, and who comes with it moves in. */
  fresh?: CampThing | null;
  /** He comes bouncing, and jumps when he is touched; without it the camp is only looked at. */
  onTouchHim?: () => void;
}

export const Camp: React.FC<CampProps> = ({ camps, place, fresh = null, onTouchHim }) => {
  const t = useTranslation();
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
      foot: FIRE.y,
      piece: (
        <Thing
          key="fire"
          name="flame"
          size={FIRE.size}
          className="camp-fire absolute"
          style={{ left: FIRE.x - FIRE.size / 2, top: FIRE.y - FIRE.size * 0.81 }}
        />
      ),
    },
    {
      foot: HIS_PLACE.y,
      piece: (
        <Lallipall
          key="lallipall"
          {...HIS_PLACE}
          arrives={onTouchHim !== undefined}
          cheers={fresh}
          onTouch={onTouchHim}
          label={t.menu.title}
        />
      ),
    },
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
