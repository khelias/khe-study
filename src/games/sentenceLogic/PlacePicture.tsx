/** A hiding place as a small picture: its thing, and who or which heap of leaves is by it. */
import React from 'react';
import { Animal } from '../../components/animals/Animal';
import { animalBox, type AnimalName } from '../../components/animals/pictures';
import { FlatPiece } from '../../components/world/FlatPiece';
import { HEAP, heapAt, meadowOf, THINGS, type Hiding } from '../../engine/hideAndSeek';
import { SIZE } from './layout';
import { THING_PICTURES } from './pictures';

/** Between two things in the picture, nearer to each other than on the meadow. */
const GAP = 152;
const PAD = 6;
/** An animal's width without its shadow, and how far its picture goes below where it stands. */
const BODY = 74;
const FEET = 10;
/** An animal in the picture is larger than on the meadow, and farther out from behind its thing. */
const CLEARER = { size: 1.2, out: 20 };
/** A thing's heap lies on the same side of it on every screen, so any meadow tells which. */
const MEADOW = meadowOf(390, 760);

interface PlacePictureProps {
  place: Hiding;
  who: AnimalName;
  height: number;
}

/** An animal by itself, as tall as `height`. */
export const Portrait: React.FC<{ name: AnimalName; height: number }> = ({ name, height }) => {
  const [left = 0, top = 0] = animalBox(name);
  const size = height / (FEET - top);
  return (
    <span
      className="relative inline-block shrink-0 overflow-clip"
      style={{ width: BODY * size, height }}
    >
      <Animal name={name} x={-left * size} y={-top * size} size={size} />
    </span>
  );
};

export const PlacePicture: React.FC<PlacePictureProps> = ({ place, who, height }) => {
  const { x, y } = MEADOW.things[place.thing];
  const found = heapAt(MEADOW, place);
  const living = who !== 'heap';
  /** Which side of its thing a heap lies on. */
  const out = Math.sign(found.x - x);
  const between = place.way === 'between';
  const side = between ? Math.sign(MEADOW.things[place.other].x - x) : 0;
  const by = between
    ? { x: (side * GAP) / 2, y: 6 }
    : { x: found.x - x + (living && found.back ? out * CLEARER.out : 0), y: found.y - y };
  const things = [
    { thing: place.thing, x: 0 },
    ...(between ? [{ thing: place.other, x: side * GAP }] : []),
  ];
  const edges = [
    ...things.map((one) => ({ x: one.x, half: THINGS[one.thing].w / 2 })),
    { x: by.x, half: HEAP / 2 },
  ];
  const left = Math.min(...edges.map((one) => one.x - one.half)) - PAD;
  const right = Math.max(...edges.map((one) => one.x + one.half)) + PAD;
  const top = Math.min(...things.map(({ thing }) => -THINGS[thing].h), by.y - HEAP) - PAD;
  const foot = Math.max(0, by.y) + 14 + PAD;
  const unit = height / (foot - top);
  return (
    <span
      data-place
      className="relative inline-block shrink-0 overflow-clip rounded-lg bg-paper"
      style={{ width: (right - left) * unit, height }}
    >
      {things.map(({ thing, x: at }) => {
        const { url, box, size } = THING_PICTURES[thing];
        return (
          <FlatPiece
            key={thing}
            url={url}
            box={box}
            x={(at - left) * unit}
            y={-top * unit}
            size={size * unit}
            style={{ zIndex: 1 }}
          />
        );
      })}
      <Animal
        name={who}
        x={(by.x - left) * unit}
        y={(by.y - top) * unit}
        size={(living ? SIZE.animal * CLEARER.size : SIZE.heap) * unit}
        style={{ zIndex: found.back ? 0 : 2 }}
      />
    </span>
  );
};
