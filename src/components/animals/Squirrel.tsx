import React from 'react';
import { Animal } from './Animal';

/** The squirrel as an answer leaves it: a wrong one gives it a fright, and at a right one it cheers. */
export const Squirrel: React.FC<
  Omit<React.ComponentProps<typeof Animal>, 'name' | 'act'> & { wrong?: boolean; cheers?: boolean }
> = ({ wrong = false, cheers = false, className = '', ...at }) => (
  <Animal
    name={wrong ? 'squirrel-oops' : 'squirrel'}
    act={cheers ? 'sing' : undefined}
    className={cheers ? 'world-cheers' : className}
    {...at}
  />
);
