/** What stands in a camp and who lives there, laid over its scene. */
import React from 'react';
import { animalsIn, type CampPlace, type Camps, type CampThing } from '../../meta/camps';
import type { MySong } from '../../engine/song';
import { guestsIn, type Guest, type Guests } from '../../meta/guests';
import { Lallipall } from '../lallipall/Lallipall';
import { Thing } from '../pictures/Thing';
import { useTranslation } from '../../i18n/useTranslation';
import { Choir, CHOIR_FOOT } from './Choir';
import { Resident } from './Resident';
import {
  GUEST_SIZES,
  GUEST_SPOTS,
  HIS_PLACE,
  LIVING,
  SPOTS,
  thingLayers,
  type Layer,
} from './pictures';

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

/** Told who was touched, by the name of its voice; Lallipall is `him`. */
export type CampTouch = (who: string) => void;

interface CampProps {
  camps: Camps;
  place: CampPlace;
  guests: Guests;
  /** Just picked: a thing drops into its place, and who comes with it, or a guest asked over, moves in. */
  fresh?: CampThing | Guest | null;
  /** The child's song, sung before the camp, and the place in it that sounds now. */
  singing?: { song: MySong; at: number } | null;
  /** Who is touched hops and calls, and Lallipall comes bouncing; without it the camp is only looked at. */
  onTouch?: CampTouch;
}

export const Camp: React.FC<CampProps> = ({
  camps,
  place,
  guests,
  fresh = null,
  singing = null,
  onTouch,
}) => {
  const t = useTranslation();
  // While the choir sings, nobody calls over it.
  const touchOf = (who: string) => (onTouch && !singing ? () => onTouch(who) : undefined);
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
          <Resident
            key={who}
            {...LIVING[who]}
            x={x}
            y={y}
            comes={who === newcomer}
            onTouch={touchOf(LIVING[who].name)}
            label={t.camp.animals[who]}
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
              <Resident
                name={who}
                x={x}
                y={y}
                size={GUEST_SIZES[who]}
                comes={who === fresh}
                onTouch={touchOf(who)}
                label={t.camp.guests[who]}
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
          arrives={onTouch !== undefined}
          cheers={fresh}
          onTouch={onTouch && (() => onTouch('him'))}
          label={t.menu.title}
        />
      ),
    },
    {
      foot: SPOTS.squirrel.y,
      piece: (
        <Resident
          key="squirrel"
          name="squirrel-right"
          who="squirrel"
          {...SPOTS.squirrel}
          size={1.15}
          onTouch={touchOf('squirrel')}
          label={t.camp.animals.squirrel}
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
