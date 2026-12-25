/** Crates on their way to the counter, which they fly to from where they fell. */
import { useCallback, useRef, useState } from 'react';

export interface Flight {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
}

export function useFlights(calm: boolean) {
  const counterRef = useRef<HTMLParagraphElement>(null);
  const [flights, setFlights] = useState<readonly Flight[]>([]);
  const nextRef = useRef(0);
  const fly = useCallback(
    ({ x, y }: { x: number; y: number }) => {
      const counter = counterRef.current?.getBoundingClientRect();
      const field = counterRef.current
        ?.closest('[data-testid="lallipall"]')
        ?.getBoundingClientRect();
      if (calm || !counter || !field) return;
      const to = {
        x: counter.right - field.left - 24,
        y: counter.top - field.top + counter.height / 2,
      };
      const flight = { id: nextRef.current++, x, y, dx: to.x - x, dy: to.y - y };
      setFlights((all) => [...all, flight]);
    },
    [calm],
  );
  const land = useCallback(
    (id: number) => setFlights((all) => all.filter((flight) => flight.id !== id)),
    [],
  );
  return { flights, fly, land, counterRef };
}
