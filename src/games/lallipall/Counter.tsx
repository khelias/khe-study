/** How many throws are left and how many crates still stand, as pictures; and a crate on its way there. */
import React from 'react';
import { useTranslation } from '../../i18n/useTranslation';
import { fill } from '../../utils/fill';

export const CrateIcon: React.FC<{ size: number; golden?: boolean }> = ({ size, golden }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    aria-hidden
    className={`lalli-crate shrink-0 ${golden ? 'lalli-golden' : ''}`}
  >
    <rect x="2" y="2" width="20" height="20" rx="3" />
    <path d="M6 18 18 6" />
    <rect x="4" y="4" width="16" height="16" rx="1.5" fill="none" />
  </svg>
);

export type Side = 'green' | 'red';
/** A throw: his face, or for one of two players the side's own shape in its colour. */
const ThrowIcon: React.FC<{ left: boolean; side?: Side; golden?: boolean }> = ({
  left,
  side,
  golden,
}) => (
  <svg
    width={22}
    height={22}
    viewBox="0 0 24 24"
    aria-hidden
    className={`lalli-throw shrink-0 ${side ? `lalli-${side}` : ''} ${left ? '' : 'lalli-spent'} ${golden ? 'lalli-counts' : ''}`}
  >
    {side === 'red' ? <path d="M12 2.500 22.500 21h-21Z" /> : <circle cx="12" cy="12" r="10" />}
    {!side && <path className="lalli-grin" d="M7 13.500q5 5 10 0M8.700 9v.1M15.300 9v.1" />}
  </svg>
);

export const Throws: React.FC<{
  left: number;
  all: number;
  side?: Side;
  /** So many of the first ones bring a golden crate. */
  gold?: number;
  /** The last ones go first, and those that stay are full. */
  fades?: boolean;
  large?: boolean;
  /** What they count, where that is not the throws left. */
  label?: string;
}> = ({ left, all, side, gold = 0, fades, large, label }) => {
  const { throws } = useTranslation().games.lallipall;
  return (
    <span
      role="img"
      aria-label={fill(label ?? throws, { count: left })}
      data-testid="lalli-throws"
      data-left={left}
      className={`inline-flex gap-1 ${large ? 'lalli-large' : ''}`}
    >
      {Array.from({ length: all }, (_, i) => (
        <ThrowIcon
          key={i}
          left={fades ? i < left : i >= all - left}
          side={side}
          golden={i < gold}
        />
      ))}
    </span>
  );
};

export const Crates: React.FC<{ left: number }> = ({ left }) => (
  <span
    role="img"
    aria-label={fill(useTranslation().games.lallipall.crates, { count: left })}
    data-testid="lalli-crates"
    data-left={left}
    className="inline-flex items-center gap-1.5 tabular-nums"
  >
    <CrateIcon size={22} />
    <span aria-hidden>{left}</span>
  </span>
);

/** What is to be done, as a picture: a crate goes into the water, or off its block onto the ice. */
export const Goal: React.FC<{ ice: boolean }> = ({ ice }) => (
  <svg width={52} height={36} viewBox="0 0 52 36" aria-hidden className="lalli-goal shrink-0">
    {ice ? (
      <>
        <rect className="lalli-block" x="2" y="18" width="20" height="15" rx="2" />
        <path className="lalli-ground" d="M2 34h48" />
      </>
    ) : (
      <path
        className="lalli-ground"
        d="M2 29q4-4 8 0t8 0 8 0 8 0 8 0 8 0M10 34q4-4 8 0t8 0 8 0 8 0"
      />
    )}
    <path className="lalli-arrow" d="M20 7q13-3 17 9m-5-3 5 4 3-6" />
    <g className="lalli-crate">
      <rect x="4" y={ice ? 4 : 5} width="13" height="13" rx="2" />
      <path d={ice ? 'm7 14 7-7' : 'm7 15 7-7'} />
    </g>
  </svg>
);
