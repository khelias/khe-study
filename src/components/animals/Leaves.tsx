import React from 'react';
import { Animal } from './Animal';

/** Where a heap's leaves fly, in units, and how far each turns. */
const FLIGHTS = [
  [-74, -58, -220],
  [-46, -96, 160],
  [-18, -72, -120],
  [14, -104, 240],
  [40, -64, -180],
  [72, -84, 200],
  [-88, -24, 140],
  [86, -30, -160],
] as const;

/** The leaves of a heap thrown off it, once. */
export const Leaves: React.FC<{ x: number; y: number; size: number }> = ({ x, y, size }) => (
  <>
    {FLIGHTS.map(([dx, dy, turn], i) => (
      <Animal
        key={i}
        name="leaf"
        x={x}
        y={y}
        size={size * 0.7}
        className="leaf-flies"
        style={
          {
            '--dx': `${dx * size}px`,
            '--dy': `${dy * size}px`,
            '--turn': `${turn}deg`,
          } as React.CSSProperties
        }
      />
    ))}
  </>
);
