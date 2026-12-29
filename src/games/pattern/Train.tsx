/** The train on its rails: an engine and eight cars drawn from every side, with who rides on them. */
import React from 'react';
import { Animal } from '../../components/animals/Animal';
import { Hop } from '../../components/animals/Hop';
import { Leaves } from '../../components/animals/Leaves';
import { markFirst } from '../../components/markFirst';
import { CARS, SINGERS, type Singer } from '../../engine/songTrain';
import { onRails, RAILS, type TrainLayout } from './layout';
import { ASIDE, COLUMNS } from './paintTrain';
import { carBox, pictureUrl, type CarName } from './pictures';

/** Where a singer stands in its car, from the drawing's middle, and its size. */
const RIDER = { x: -ASIDE, y: -9, size: 0.92 };
/** The part of a car that can be tapped. */
const TOUCH = { left: -50, top: -84, width: 92, height: 108 };

const Side: React.FC<{ name: CarName; size: number }> = ({ name, size }) => {
  const [left = 0, top = 0, width = 0, height = 0, ways = 1] = carBox(name);
  return (
    <span
      aria-hidden
      className="absolute"
      style={{
        left: left * size,
        top: top * size,
        width: width * size,
        height: height * size,
        backgroundImage: `url(${pictureUrl(name)})`,
        backgroundSize: `${COLUMNS * 100}% ${Math.ceil(ways / COLUMNS) * 100}%`,
      }}
    />
  );
};

/** Who sits in a car, drawn both ways: `paintTrain` says which way the car goes. */
const Rider: React.FC<{
  who: Singer;
  size: number;
  scale: number;
  sings: boolean;
  leaves: boolean;
}> = ({ who, size, scale, sings, leaves }) => (
  <span
    aria-hidden
    className={`absolute left-0 top-0 ${leaves ? 'rider-leaves' : 'hide-pops'}`}
    style={{ transformOrigin: `${RIDER.x * size}px ${RIDER.y * size}px` }}
  >
    {/* The higher the note, the higher the hop. */}
    <Hop
      on={sings}
      className="block"
      up={(12 + SINGERS.indexOf(who) * 4) * size}
      feet={{ x: RIDER.x * size, y: RIDER.y * size }}
    >
      {([who, `${who}-right`] as const).map((name) => (
        <span key={name} className={name === who ? 'rider-left' : 'rider-right'}>
          <Animal
            name={name}
            x={RIDER.x * size}
            y={RIDER.y * size}
            size={RIDER.size * size * scale}
            act={sings ? 'sing' : undefined}
          />
        </span>
      ))}
    </Hop>
  </span>
);

export interface CarState {
  who: Singer | null;
  /** Its size beside the usual one: in a family some are large and some small. */
  scale?: number;
  label: string;
  /** Waits for a singer. */
  empty: boolean;
  sings: boolean;
  leaves: boolean;
  /** The hint says that its singer is right. */
  known: boolean;
  /** The hand shows a new child to fill this one. */
  first: boolean;
  covered: boolean;
  /** Whoever is under its leaves sings now. */
  stirs: boolean;
  /** Its leaves fly off. */
  blown: boolean;
}

export const Train: React.FC<{
  trainRef: React.RefObject<HTMLDivElement | null>;
  layout: TrainLayout;
  turn: string;
  cars: CarState[];
  onCar: (car: number) => void;
}> = ({ trainRef, layout: { size }, turn, cars, onCar }) => (
  <div ref={trainRef}>
    <div data-car={-1} className="absolute left-0 top-0 will-change-transform">
      <Side name="engine" size={size} />
    </div>
    {Array.from({ length: CARS }, (_, i) => {
      const {
        who,
        scale = 1,
        label,
        empty,
        sings,
        leaves,
        known,
        first,
        covered,
        stirs,
        blown,
      } = cars[i]!;
      return (
        <div
          key={i}
          data-car={i}
          data-testid={`train-car-${i}`}
          className="absolute left-0 top-0 will-change-transform"
        >
          <Side name="wagon" size={size} />
          {empty && (
            <span
              className="car-waits absolute rounded-full"
              style={{ left: -32 * size, top: -36 * size, width: 54 * size, height: 34 * size }}
            />
          )}
          {who && !covered && (
            <span className={known ? 'opacity-40' : ''}>
              <Rider key={`${turn} ${who} ${scale}`} {...{ who, size, scale, sings, leaves }} />
            </span>
          )}
          {covered && (
            <span className="hide-pops absolute left-0 top-0">
              <Hop
                on={stirs}
                className="block"
                up={8 * size}
                feet={{ x: RIDER.x * size, y: 4 * size }}
              >
                <Animal name="heap" x={RIDER.x * size} y={4 * size} size={size * 1.15} />
              </Hop>
            </span>
          )}
          {blown && <Leaves x={0} y={-20 * size} size={size * 0.8} />}
          <button
            type="button"
            data-testid="train-car"
            aria-label={label}
            {...markFirst(first, 'to')}
            onClick={() => onCar(i)}
            className="absolute rounded-lg"
            style={{
              left: TOUCH.left * size,
              top: TOUCH.top * size,
              width: TOUCH.width * size,
              height: TOUCH.height * size,
            }}
          />
        </div>
      );
    })}
  </div>
);

/** The steam the engine let off, left where it was. */
export const Steam: React.FC<{ layout: TrainLayout; puffs: readonly number[] }> = ({
  layout,
  puffs,
}) =>
  puffs.map((share) => {
    const { size, loop } = layout;
    const { park, round } = RAILS[loop];
    const { x, y, turn } = onRails(layout, park + share * round);
    const wide = 26 * size;
    return (
      <span
        key={share}
        aria-hidden
        className="steam-rises pointer-events-none absolute z-[1100] rounded-full bg-white"
        style={{
          left: x + Math.cos(turn) * 26 * size - wide / 2,
          top: y - 62 * size - Math.sin(turn) * 20 * size - wide / 2,
          width: wide,
          height: wide,
        }}
      />
    );
  });
