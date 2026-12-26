/** Lifts whoever sings `up` pixels on its note, about its feet. */
import React from 'react';

export const Hop: React.FC<{
  on: boolean;
  up: number;
  /** Which note it is: one who sings twice in a row hops twice. */
  note?: number | undefined;
  /** Its feet, where they are not at the corner it hangs from. */
  feet?: { x: number; y: number };
  className?: string;
  children: React.ReactNode;
}> = ({ on, up, note, feet, className = 'absolute left-0 top-0', children }) => (
  <span
    key={on ? note : undefined}
    className={`${className} ${on ? 'rider-sings' : ''}`}
    style={
      {
        '--up': `${-up}px`,
        transformOrigin: feet && `${feet.x}px ${feet.y}px`,
      } as React.CSSProperties
    }
  >
    {children}
  </span>
);
