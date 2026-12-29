/** Three stars, so many of them lit. */
import React from 'react';
import { Star } from 'lucide-react';

export const StarRow: React.FC<{ lit: number; size: number; className?: string }> = ({
  lit,
  size,
  className = '',
}) => (
  <span role="img" aria-label={`Tärne: ${lit}`} className={`lalli-stars ${className}`}>
    {[1, 2, 3].map((one) => (
      <Star
        key={one}
        size={size}
        strokeWidth={2}
        aria-hidden
        className={one <= lit ? 'lalli-lit' : ''}
      />
    ))}
  </span>
);
