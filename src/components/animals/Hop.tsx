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
  style?: React.CSSProperties | undefined;
  children: React.ReactNode;
}> = ({ on, up, note = 0, feet, className = 'absolute left-0 top-0', style, children }) => (
  <span
    className={`${className} ${on ? 'rider-sings' : ''}`}
    // By another name the hop starts anew, and the animal need not be drawn again, which blinks.
    data-again={note % 2 === 1 || undefined}
    style={
      {
        '--up': `${-up}px`,
        transformOrigin: feet && `${feet.x}px ${feet.y}px`,
        ...style,
      } as React.CSSProperties
    }
  >
    {children}
  </span>
);
