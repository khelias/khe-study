/** The grass to every edge of the screen and the trees over it, as `layMeadow` lays them. */
import React from 'react';
import type { MeadowLayout } from './layout';
import { MEADOW, TREES } from './pictures';

export const MeadowBackdrop: React.FC<Pick<MeadowLayout, 'grass' | 'trees'>> = ({
  grass,
  trees,
}) => (
  <>
    {[
      { url: MEADOW.url, at: grass },
      { url: TREES.url, at: trees },
    ].map(({ url, at }) => (
      <img
        key={url}
        src={url}
        alt=""
        draggable={false}
        className="pointer-events-none absolute max-w-none"
        style={{ ...at, height: 'auto' }}
      />
    ))}
  </>
);
