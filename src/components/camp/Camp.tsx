/** What stands in a camp and who lives there, laid over its scene. */
import React, { useContext } from 'react';
import { PanContext } from '../scenes/pan';
import { siteOf, STANDS } from './sites';
import { animalsIn, type CampPlace, type Camps, type CampThing } from '../../meta/camps';
import type { MySong } from '../../engine/song';
import type { Food } from '../../games/ownForest/foods';
import { guestsIn, type Guest, type Guests } from '../../meta/guests';
import { Lallipall } from '../lallipall/Lallipall';
import { Thing } from '../pictures/Thing';
import { useTranslation } from '../../i18n/useTranslation';
import { Choir, CHOIR_FOOT } from './Choir';
import { CampFood } from './CampFood';
import { Resident } from './Resident';
import type { Feeding } from './useFeeding';
import type { Diner } from '../../meta/food';
import { animalBox, type AnimalName } from '../animals/pictures';
import { GUEST_SIZES, HIS_PLACE, LIVING, thingLayers, type Layer } from './pictures';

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

/** One who lives there or visits. */
interface Living {
  who: Diner;
  name: AnimalName;
  /** Its voice goes by this name. */
  voice: string;
  guest?: boolean;
  size: number;
  x: number;
  y: number;
  comes?: boolean;
  label: string;
}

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
  /** What lies there for the animals. */
  feeding?: Feeding | null;
}

/** An animal takes what is let go so near its middle. */
const REACH = 58;

export const Camp: React.FC<CampProps> = ({
  camps,
  place,
  guests,
  fresh = null,
  singing = null,
  onTouch,
  feeding = null,
}) => {
  const t = useTranslation();
  const pan = useContext(PanContext);
  const { spots } = siteOf(place);
  /** Goes along with the child where the camp is moved. */
  const along = (piece: React.ReactNode, key: string) => (
    <span key={key} className="scene-follows">
      {piece}
    </span>
  );
  // While the choir sings, nobody calls over it.
  const touchOf = (who: string, diner: Diner) =>
    onTouch && !singing
      ? () => {
          if (feeding?.chosen) feeding.give(feeding.chosen, diner, pan?.at);
          else onTouch(who);
        }
      : undefined;
  const fed = (who: Diner) => ({
    visit: feeding?.visit?.who === who ? feeding.visit : null,
    no: feeding?.no?.who === who ? feeding.no.times : 0,
  });
  const things = camps.things[place];
  const animals = animalsIn(camps, place);
  const newcomer = fresh !== null ? animals[things.findIndex((one) => one === fresh)] : undefined;
  const layers = things.map((thing) => ({ thing, ...thingLayers(place, thing) }));
  const residents: Living[] = [
    {
      who: 'squirrel',
      name: 'squirrel-right',
      voice: 'squirrel',
      size: 1.15,
      ...spots.squirrel,
      label: t.camp.animals.squirrel,
    },
    ...animals.map((who) => ({
      who,
      voice: LIVING[who].name,
      ...LIVING[who],
      ...spots[who],
      comes: who === newcomer,
      label: t.camp.animals[who],
    })),
    ...guestsIn(guests, place).map((who, i) => ({
      who,
      name: who,
      voice: who,
      guest: true,
      size: GUEST_SIZES[who],
      ...STANDS[i]!,
      comes: who === fresh,
      label: t.camp.guests[who],
    })),
  ];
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
    ...residents.map(({ who, voice, guest, ...one }) => {
      const resident = (
        <Resident key={who} {...one} who={voice} onTouch={touchOf(voice, who)} {...fed(who)} />
      );
      return {
        foot: one.y,
        piece: guest ? (
          <span key={who} data-camp-guest={who}>
            {resident}
          </span>
        ) : (
          resident
        ),
      };
    }),
    ...(singing ? [{ foot: CHOIR_FOOT, piece: along(<Choir {...singing} />, 'choir') }] : []),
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
      piece: along(
        <Lallipall
          {...HIS_PLACE}
          arrives={onTouch !== undefined}
          cheers={fresh}
          onTouch={onTouch && (() => onTouch('him'))}
          label={t.menu.title}
        />,
        'lallipall',
      ),
    },
  ];
  const seats = residents.map(({ who, name, size, x, y }) => ({
    who,
    x,
    y: y + ((animalBox(name)[1] ?? 0) * size) / 2,
  }));
  const drop = (food: Food, x: number, y: number) => {
    const far = (seat: { x: number; y: number }) => Math.hypot(seat.x - x, seat.y - y);
    const [near] = seats.sort((a, b) => far(a) - far(b));
    if (near && far(near) < REACH) feeding?.give(food, near.who, pan?.at);
  };
  // What stands further down the picture is nearer.
  return (
    <>
      {layers.map(({ thing, shade }) => (
        <Laid key={shade.url} layer={shade} className={thing === fresh ? 'camp-shade-comes' : ''} />
      ))}
      {pieces.sort((a, b) => a.foot - b.foot).map(({ piece }) => piece)}
      {feeding && !feeding.visit && feeding.next && (
        <span className="scene-follows">
          <CampFood
            key={feeding.next}
            food={feeding.next}
            chosen={feeding.chosen === feeding.next}
            onTouch={() => feeding.choose(feeding.chosen ? null : feeding.next)}
            onDrop={(x, y) => drop(feeding.next!, x + (pan?.at ?? 0), y)}
          />
        </span>
      )}
    </>
  );
};
