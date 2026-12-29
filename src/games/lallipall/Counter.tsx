/** How many throws are left, and a crate, as pictures. */
import React from 'react';
import { useTranslation } from '../../i18n/useTranslation';
import { fill } from '../../utils/fill';

export const CrateIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="lalli-crate shrink-0">
    <rect x="2" y="2" width="20" height="20" rx="3" />
    <path d="M6 18 18 6" />
    <rect x="4" y="4" width="16" height="16" rx="1.5" fill="none" />
  </svg>
);

export type Side = 'green' | 'red';
/** A throw of one of two players: the side's own shape in its colour. */
const ThrowIcon: React.FC<{ left: boolean; side: Side }> = ({ left, side }) => (
  <svg
    width={22}
    height={22}
    viewBox="0 0 24 24"
    aria-hidden
    className={`lalli-throw shrink-0 lalli-${side} ${left ? '' : 'lalli-spent'}`}
  >
    {side === 'red' ? <path d="M12 2.500 22.500 21h-21Z" /> : <circle cx="12" cy="12" r="10" />}
  </svg>
);

export const Throws: React.FC<{
  left: number;
  all: number;
  side: Side;
}> = ({ left, all, side }) => {
  const { throws } = useTranslation().games.lallipall;
  return (
    <span
      role="img"
      aria-label={fill(throws, { count: left })}
      data-testid="lalli-throws"
      data-left={left}
      className="inline-flex gap-1"
    >
      {Array.from({ length: all }, (_, i) => (
        <ThrowIcon key={i} left={i >= all - left} side={side} />
      ))}
    </span>
  );
};
