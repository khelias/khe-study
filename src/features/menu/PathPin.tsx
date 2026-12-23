import React from 'react';
import { Check } from 'lucide-react';

export type SlotState = 'done' | 'next' | 'later';

/** The number over a place on today's path: the next one in the sun's colour, a done one ticked. */
export const PathPin: React.FC<{ n: number; state: SlotState }> = ({ n, state }) => (
  <span className={`relative block h-[52px] w-11 ${state === 'next' ? 'path-pin-next' : ''}`}>
    <svg viewBox="0 0 44 52" width={44} height={52} aria-hidden className="absolute inset-0">
      <path
        d="M22 51C17 42 2 36 2 20A20 19 0 0 1 42 20C42 36 27 42 22 51Z"
        className={state === 'next' ? 'fill-sun' : state === 'done' ? 'fill-study' : 'fill-surface'}
      />
    </svg>
    <span
      className={`absolute inset-x-0 top-1.5 flex h-7 items-center justify-center font-display text-[22px] leading-none ${state === 'done' ? 'text-white' : 'text-ink'}`}
    >
      {state === 'done' ? <Check size={22} strokeWidth={4} aria-hidden /> : n}
    </span>
  </span>
);
