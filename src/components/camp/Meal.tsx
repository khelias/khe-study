/** What one that eats has before it: in its paws or on the ground, less after every bite, with crumbs. */
import React, { useEffect, useState } from 'react';
import { BITES_AT } from '../../engine/alive';
import type { Food } from '../../games/ownForest/foods';
import type { AnimalName } from '../animals/pictures';
import { FlatPiece } from '../world/FlatPiece';
import drawn from './art/meals.json';
import { foodPiece } from './foodPiece';

/** Where its food is from the point it stands on, as `art/pack.py` read it from the frames. */
const PLACES: Readonly<Record<string, { at: number[]; held: boolean }>> = drawn;

/** What it eats is so much smaller than in the camp's own measure. */
const HELD = 0.66;
const LYING = 0.78;
const CRUMBS = [0, 1, 2, 3, 4];
const COLOURS: Readonly<Partial<Record<Food, string>>> = {
  acorn: '#a5602c',
  aphid: '#8fbf4a',
  bark: '#7b6248',
  beetle: '#2a6f73',
  berries: '#3a4a86',
  catkins: '#d9c06a',
  caterpillar: '#8fbf4a',
  cone: '#8a5a34',
  fish: '#8fa6b5',
  flower: '#e58fb0',
  grass: '#7fb53f',
  honey: '#e9a52c',
  leaves: '#6fae3a',
  mushroom: '#a5602c',
  needles: '#3f7a4a',
  nut: '#c98a55',
  root: '#c98a55',
  seeds: '#d9b06a',
  spider: '#3a2f2a',
  twig: '#7a4a35',
  waterweed: '#5f9a4a',
  worm: '#e5a2a4',
};

export const Meal: React.FC<{
  name: AnimalName;
  food: Food;
  x: number;
  y: number;
  size: number;
}> = ({ name, food, x, y, size }) => {
  const [eaten, setEaten] = useState(0);
  useEffect(() => {
    const timers = BITES_AT.map((at, i) => setTimeout(() => setEaten(i + 1), at));
    return () => timers.forEach(clearTimeout);
  }, []);
  const place = PLACES[name];
  if (!place) return null;
  const { at, held } = place;
  const [left, top] = [x + (at[0] ?? 0) * size, y + (at[1] ?? 0) * size];
  const piece = foodPiece(food);
  const share = held ? HELD : LYING;
  return (
    <>
      {eaten < BITES_AT.length && (
        <span className={`meal-food meal-food-${eaten} ${held ? 'meal-rises' : ''}`}>
          <FlatPiece
            {...piece.drawing}
            x={left - piece.middle.x * share}
            y={held ? top - piece.middle.y * share : top}
            size={piece.size * share}
          />
        </span>
      )}
      {eaten > 0 &&
        CRUMBS.map((i) => (
          <i
            key={`${eaten} ${i}`}
            className="meal-crumb"
            style={
              {
                left: left + (i - 2) * 3,
                top: top - (held ? 4 : 12),
                background: COLOURS[food],
                '--dx': `${(i - 2) * 9}px`,
                '--dy': `${held ? 30 + (i % 3) * 5 : 10 + (i % 3) * 4}px`,
              } as React.CSSProperties
            }
          />
        ))}
    </>
  );
};
