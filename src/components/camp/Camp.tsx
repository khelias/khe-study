/** What stands in a camp and who lives there, laid over its scene. */
import React from 'react';
import { animalsIn, type CampPlace, type Camps, type CampThing } from '../../meta/camps';
import type { MySong } from '../../engine/song';
import type { Food } from '../../games/ownForest/foods';
import { foodDrawing } from '../../games/ownForest/pictures';
import type { Guest, Guests } from '../../meta/guests';
import { Lallipall } from '../lallipall/Lallipall';
import { Thing } from '../pictures/Thing';
import { useTranslation } from '../../i18n/useTranslation';
import { Choir, CHOIR_FOOT } from './Choir';
import { Resident } from './Resident';
import { residentsOf } from './residents';
import type { Feeding } from './useFeeding';
import type { Diner } from '../../meta/food';
import { animalBox } from '../animals/pictures';
import { HIS_PLACE, thingLayers, type Layer } from './pictures';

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
  /** Who eats, and who would not. */
  feeding?: Pick<Feeding, 'visit' | 'no'> | null;
  /** Who asks for something to eat and for what, and whether its bubble shows that. */
  asks?: { who: Diner; food: Food; shown: boolean } | null;
  /** What stands beside Lallipall and goes along with the child. */
  beside?: React.ReactNode;
  /** Lallipall jumps for joy each time this changes to something. */
  cheers?: string | null;
  /** Where he stands, when not in his usual place, and how he feels. */
  him?: { x: number; y: number; size: number; mood?: 'glad' };
}

/** The bubble of one that asks, from its feet to the right and over its head. */
const ASKS = { right: 18, up: 22 };

export const Camp: React.FC<CampProps> = ({
  camps,
  place,
  guests,
  fresh = null,
  singing = null,
  onTouch,
  feeding = null,
  asks = null,
  beside,
  cheers = null,
  him = HIS_PLACE,
}) => {
  const t = useTranslation();
  /** Goes along with the child where the camp is moved. */
  const along = (piece: React.ReactNode, key: string) => (
    <span key={key} className="scene-follows">
      {piece}
    </span>
  );
  // While the choir sings, nobody calls over it.
  const touchOf = (who: string) => (onTouch && !singing ? () => onTouch(who) : undefined);
  const fed = (who: Diner) => ({
    visit: feeding?.visit?.who === who ? feeding.visit : null,
    no: feeding?.no?.who === who ? feeding.no.times : 0,
  });
  const things = camps.things[place];
  const animals = animalsIn(camps, place);
  const newcomer = fresh !== null ? animals[things.findIndex((one) => one === fresh)] : undefined;
  const layers = things.map((thing) => ({ thing, ...thingLayers(place, thing) }));
  const residents = residentsOf(camps, guests, place, t.camp);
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
        <Resident
          key={who}
          {...one}
          who={voice}
          comes={who === (guest ? fresh : newcomer)}
          asks={who === asks?.who}
          onTouch={touchOf(voice)}
          {...fed(who)}
        />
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
      foot: him.y,
      piece: along(
        <Lallipall
          {...him}
          arrives={onTouch !== undefined}
          cheers={fresh ?? cheers}
          onTouch={onTouch && (() => onTouch('him'))}
          label={t.menu.title}
        />,
        'lallipall',
      ),
    },
  ];
  const asking = asks && residents.find(({ who }) => who === asks.who);
  // What stands further down the picture is nearer.
  return (
    <>
      {layers.map(({ thing, shade }) => (
        <Laid key={shade.url} layer={shade} className={thing === fresh ? 'camp-shade-comes' : ''} />
      ))}
      {pieces.sort((a, b) => a.foot - b.foot).map(({ piece }) => piece)}
      {beside && along(beside, 'beside')}
      {asks && asking && (
        <span
          key={`${asks.who} ${asks.food} ${asks.shown}`}
          data-testid="camp-asks"
          data-food={asks.food}
          className="camp-asks"
          style={{
            left: asking.x + ASKS.right,
            top: asking.y + (animalBox(asking.name)[1] ?? 0) * asking.size - ASKS.up,
          }}
        >
          {asks.shown ? <img src={foodDrawing(asks.food, 'summer').url} alt="" /> : '?'}
        </span>
      )}
    </>
  );
};
