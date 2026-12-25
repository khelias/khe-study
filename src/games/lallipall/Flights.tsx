/** Each crate that is gone flies to the counter, so that the child sees what the throw has won. */
import React from 'react';
import { CrateIcon } from './Counter';
import type { Flight } from './useFlights';

export const Flights: React.FC<{ flights: readonly Flight[]; onLand: (id: number) => void }> = ({
  flights,
  onLand,
}) =>
  flights.map(({ id, x, y, dx, dy }) => (
    <span
      key={id}
      aria-hidden
      className="lalli-flight"
      style={{ left: x, top: y, '--dx': `${dx}px`, '--dy': `${dy}px` } as React.CSSProperties}
      onAnimationEnd={() => onLand(id)}
    >
      <CrateIcon size={30} />
    </span>
  ));
