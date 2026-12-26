/** What stands in a camp and who lives there, laid over its scene. */
import React from 'react';
import {
  animalsIn,
  type CampAnimal,
  type CampPlace,
  type Camps,
  type CampThing,
} from '../../meta/camps';
import type { MySong } from '../../engine/song';
import { guestsIn, type Guest, type Guests } from '../../meta/guests';
import { Animal } from '../animals/Animal';
import type { AnimalName } from '../animals/pictures';
import { Lallipall } from '../lallipall/Lallipall';
import { Thing } from '../pictures/Thing';
import { Piece } from '../oak/Piece';
import { useTranslation } from '../../i18n/useTranslation';
import { Choir, CHOIR_FOOT } from './Choir';
import { GUEST_SIZES, GUEST_SPOTS, HIS_PLACE, SPOTS, thingLayers, type Layer } from './pictures';

const LIVING: Record<CampAnimal, { name: AnimalName; size: number }> = {
  bear: { name: 'bear', size: 1 },
  hare: { name: 'rabbit', size: 0.8 },
  hedgehog: { name: 'hedgehog', size: 0.85 },
  owl: { name: 'owl', size: 0.82 },
  fox: { name: 'fox', size: 0.92 },
  frog: { name: 'frog', size: 0.75 },
};

/** A guest who stands lower than this is in the choir's way. */
const CHOIR_ROW = 590;

/** Where the scenes' fire burns, in every camp. */
const FIRE = { x: 176.5, y: 503, size: 80 };

/** A picture of a thing, or of its shadow, in its place. */
const Laid: React.FC<{ layer: Layer; className: string; thing?: CampThing | undefined }> = ({
  layer: { url, box },
  className,
  thing,
}) => (
  <img
    src={url}
    alt=""
    draggable={false}
    data-camp-thing={thing}
    className={`pointer-events-none absolute max-w-none select-none ${className}`}
    style={box}
  />
);

interface CampProps {
  camps: Camps;
  place: CampPlace;
  guests: Guests;
  /** Just picked: a thing drops into its place, and who comes with it, or a guest asked over, moves in. */
  fresh?: CampThing | Guest | null;
  /** The child's song, sung before the camp, and the place in it that sounds now. */
  singing?: { song: MySong; at: number } | null;
  /** He comes bouncing, and jumps when he is touched; without it the camp is only looked at. */
  onTouchHim?: () => void;
}

export const Camp: React.FC<CampProps> = ({
  camps,
  place,
  guests,
  fresh = null,
  singing = null,
  onTouchHim,
}) => {
  const t = useTranslation();
  const things = camps.things[place];
  const animals = animalsIn(camps, place);
  const newcomer = fresh !== null ? animals[things.findIndex((one) => one === fresh)] : undefined;
  const layers = things.map((thing) => ({ thing, ...thingLayers(place, thing) }));
  const pieces = [
    ...layers.flatMap(({ thing, parts }) =>
      parts.map((part, i) => ({
        foot: part.foot,
        piece: (
          <Laid
            key={part.url}
            layer={part}
            thing={i === 0 ? thing : undefined}
            className={thing === fresh ? 'camp-drops' : ''}
          />
        ),
      })),
    ),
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
    ...guestsIn(guests, place).flatMap((who, i) => {
      const { x, y } = GUEST_SPOTS[i]!;
      if (singing && y > CHOIR_ROW) return [];
      return [
        {
          foot: y,
          piece: (
            <span key={who} data-camp-guest={who}>
              <Animal
                name={who}
                x={x}
                y={y}
                size={GUEST_SIZES[who]}
                act="idle"
                className={who === fresh ? 'camp-moves-in' : ''}
              />
            </span>
          ),
        },
      ];
    }),
    ...(singing ? [{ foot: CHOIR_FOOT, piece: <Choir key="choir" {...singing} /> }] : []),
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
  return (
    <>
      {layers.map(({ thing, shade }) => (
        <Laid key={shade.url} layer={shade} className={thing === fresh ? 'camp-shade-comes' : ''} />
      ))}
      {pieces.sort((a, b) => a.foot - b.foot).map(({ piece }) => piece)}
    </>
  );
};
