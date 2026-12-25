import React from 'react';

/** The bobble hat, the first one there is to win. */
export const HatIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="lalli-hat">
    <path className="lalli-hat-top" d="M4 16.500C4 9.500 7.500 6 12 6s8 3.500 8 10.500Z" />
    <circle cx="12" cy="4.500" r="2.800" />
    <rect x="2.500" y="15.500" width="19" height="5.500" rx="2.700" />
  </svg>
);
